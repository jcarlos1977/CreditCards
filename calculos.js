// calculos.js — Fechas de corte, saldos e intereses

// ----- Fechas -----
function isoAFecha(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function hoySinHora() {
  const h = new Date();
  return new Date(h.getFullYear(), h.getMonth(), h.getDate());
}

function diasEnMes(y, m) {
  return new Date(y, m + 1, 0).getDate();
}

// Fecha de corte de un mes; si el día no existe (ej. 31 en noviembre) usa el último día
function fechaDeCorte(y, m, dia) {
  const f = new Date(y, m, 1);
  const anio = f.getFullYear();
  const mes = f.getMonth();
  return new Date(anio, mes, Math.min(dia, diasEnMes(anio, mes)));
}

function sumarDias(f, n) {
  const d = new Date(f.getFullYear(), f.getMonth(), f.getDate());
  d.setDate(d.getDate() + n);
  return d;
}

function diasEntre(a, b) {
  return Math.round((b - a) / 86400000);
}

function obtenerDiaCorte() {
  const ref = estado.config.fechaCorteRef;
  return ref ? isoAFecha(ref).getDate() : null;
}

// Ciclo actual: del día después del corte anterior hasta el próximo corte
function cicloActual(dia) {
  const hoy = hoySinHora();
  const y = hoy.getFullYear();
  const m = hoy.getMonth();
  const corteEsteMes = fechaDeCorte(y, m, dia);
  let anterior, fin;
  if (hoy <= corteEsteMes) {
    fin = corteEsteMes;
    anterior = fechaDeCorte(y, m - 1, dia);
  } else {
    anterior = corteEsteMes;
    fin = fechaDeCorte(y, m + 1, dia);
  }
  const inicio = sumarDias(anterior, 1);
  return { inicio, fin, dias: diasEntre(inicio, fin) + 1 };
}

// ----- Saldos -----
function efectoMovimiento(m) {
  return m.tipo === 'pago' ? -Number(m.monto) : Number(m.monto);
}

function saldoEnFecha(iso) {
  let s = Number(estado.config.saldoInicial) || 0;
  for (const m of estado.movimientos) {
    if (m.fecha <= iso) s += efectoMovimiento(m);
  }
  return s;
}

// ----- Movimientos en proceso -----
function esPendiente(m) {
  return m.estado === 'pendiente';
}

// Saldo como lo muestra la tarjeta real (sin lo que está en proceso)
function saldoPublicadoActual() {
  let s = Number(estado.config.saldoInicial) || 0;
  for (const m of estado.movimientos) {
    if (!esPendiente(m)) s += efectoMovimiento(m);
  }
  return s;
}

function totalesPendientes() {
  let gastos = 0, pagos = 0, cantidad = 0;
  for (const m of estado.movimientos) {
    if (!esPendiente(m)) continue;
    cantidad++;
    if (m.tipo === 'pago') pagos += Number(m.monto);
    else gastos += Number(m.monto);
  }
  return { gastos, pagos, cantidad };
}

// Saldo con todo, incluyendo lo que está en proceso
function saldoActual() {
  let s = Number(estado.config.saldoInicial) || 0;
  for (const m of estado.movimientos) s += efectoMovimiento(m);
  return s;
}

// ----- Categorías -----
function totalesPorCategoria(desdeISO, hastaISO) {
  const totales = {};
  let total = 0;
  for (const m of estado.movimientos) {
    if (m.tipo !== 'gasto') continue;
    if (m.fecha < desdeISO || m.fecha > hastaISO) continue;
    const c = m.categoria || 'Otros';
    totales[c] = (totales[c] || 0) + Number(m.monto);
    total += Number(m.monto);
  }
  return { totales, total };
}

// ----- Resumen completo -----
function calcularResumen() {
  const cfg = estado.config;
  const apr = Number(cfg.apr) || 0;
  const tasaDiaria = apr / 100 / 365;
  const tasaMensual = apr / 100 / 12;
  const limite = Number(cfg.limite) || 0;
  const saldo = saldoActual();

  const pend = totalesPendientes();
  const saldoPublicado = saldoPublicadoActual();
  // El crédito disponible ya descuenta los gastos en proceso (así lo hace el banco)
  const usado = saldoPublicado + pend.gastos;

  const r = {
    apr,
    saldo,                       // con todo (lo que vas a deber)
    saldoPublicado,              // lo que ya refleja la tarjeta
    pendGastos: pend.gastos,
    pendPagos: pend.pagos,
    pendCantidad: pend.cantidad,
    limite,
    disponible: limite - usado,
    usoPorc: limite > 0 ? (usado / limite) * 100 : 0,
    interesDiario: Math.max(0, saldo) * tasaDiaria,
    ciclo: null,
    fechaPago: null
  };

  const dia = obtenerDiaCorte();
  if (dia) {
    // Método del saldo promedio diario (el que usan los bancos).
    // Los días que faltan del ciclo se calculan con el saldo de hoy (sin más gastos).
    const c = cicloActual(dia);
    let suma = 0;
    for (let i = 0; i < c.dias; i++) {
      suma += Math.max(0, saldoEnFecha(fechaAISO(sumarDias(c.inicio, i))));
    }
    r.ciclo = c;
    r.saldoPromedio = suma / c.dias;
    r.interesCiclo = r.saldoPromedio * tasaDiaria * c.dias;
    r.saldoAlCorte = Math.max(0, saldoEnFecha(fechaAISO(c.fin)));
    r.diasRestantes = diasEntre(hoySinHora(), c.fin);
    if (cfg.diasHastaPago !== null && cfg.diasHastaPago !== '' && !isNaN(cfg.diasHastaPago)) {
      r.fechaPago = sumarDias(c.fin, Number(cfg.diasHastaPago));
    }
    r.periodoDesde = fechaAISO(c.inicio);
    r.periodoHasta = fechaAISO(c.fin);
  } else {
    // Sin fecha de corte: cálculo aproximado de un mes con el saldo de hoy
    r.interesCiclo = Math.max(0, saldo) * tasaMensual;
    r.saldoAlCorte = Math.max(0, saldo);
    const hoy = hoySinHora();
    r.periodoDesde = fechaAISO(new Date(hoy.getFullYear(), hoy.getMonth(), 1));
    r.periodoHasta = fechaAISO(new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0));
  }

  r.pago = Math.max(0, Number(cfg.pagoPlaneado) || 0);
  r.estadoCuenta = r.saldoAlCorte + r.interesCiclo;
  r.saldoDespues = Math.max(0, r.estadoCuenta - r.pago);
  r.interesSiguiente = r.saldoDespues * tasaMensual;
  r.categorias = totalesPorCategoria(r.periodoDesde, r.periodoHasta);

  return r;
}