// interfaz.js — Mostrar la información en pantalla

const formatoDinero = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

let vistaActual = 'inicio';
const filtros = { texto: '', categoria: '', mes: '' };

function $(id) {
  return document.getElementById(id);
}

function dinero(n) {
  return formatoDinero.format(Math.abs(n) < 0.005 ? 0 : n);
}

function fechaCorta(f) {
  const d = typeof f === 'string' ? isoAFecha(f) : f;
  return d.toLocaleDateString(localeFechas(), { day: 'numeric', month: 'short', year: 'numeric' });
}

function nombreCategoria(c) {
  return t('cat_' + c);
}

function escaparHTML(texto) {
  return String(texto).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function mostrarAviso(mensaje) {
  const el = $('toast');
  el.textContent = mensaje;
  el.classList.add('visible');
  clearTimeout(mostrarAviso._timer);
  mostrarAviso._timer = setTimeout(() => el.classList.remove('visible'), 2400);
}

// ----- Pantallas -----
function mostrarPantalla(cual) {
  $('pantallaCarga').classList.toggle('oculto', cual !== 'carga');
  $('pantallaLogin').classList.toggle('oculto', cual !== 'login');
  $('pantallaApp').classList.toggle('oculto', cual !== 'app');
}

function mostrarFormAuth(cual) {
  ['Entrar', 'Olvido'].forEach(n => {
    $('form' + n).classList.toggle('oculto', n.toLowerCase() !== cual);
  });
  ['errorEntrar', 'errorOlvido', 'okOlvido'].forEach(id => { $(id).textContent = ''; });
}

function mostrarVista(vista) {
  if (vista === 'admin' && $('navAdmin').classList.contains('oculto')) vista = 'inicio';
  vistaActual = vista;
  $('vistaInicio').classList.toggle('oculto', vista !== 'inicio');
  $('vistaMovimientos').classList.toggle('oculto', vista !== 'movimientos');
  $('vistaConfig').classList.toggle('oculto', vista !== 'config');
  $('vistaAdmin').classList.toggle('oculto', vista !== 'admin');
  document.querySelectorAll('.nav-btn[data-vista]').forEach(b => {
    b.classList.toggle('activo', b.dataset.vista === vista);
  });
  actualizarTituloVista();
  window.scrollTo({ top: 0 });
}

function actualizarTituloVista() {
  const claves = { inicio: 'navInicio', movimientos: 'navMovimientos', config: 'navConfig', admin: 'navAdmin' };
  $('tituloVista').textContent = t(claves[vistaActual]);
}

function mostrarMenuAdmin(esAdmin) {
  $('navAdmin').classList.toggle('oculto', !esAdmin);
  $('enlaceCiti').classList.toggle('oculto', !esAdmin);
  if (!esAdmin && vistaActual === 'admin') mostrarVista('inicio');
}

// ----- Usuario -----
function mostrarUsuario(user) {
  const nombre = (user && user.displayName) || nombrePendiente || (user && user.email ? user.email.split('@')[0] : '');
  const inicial = (nombre || '?').trim().charAt(0).toUpperCase() || '?';
  $('nombreUsuario').textContent = nombre;
  $('avatar').textContent = inicial;
  $('avatarGrande').textContent = inicial;
  $('cuentaNombre').textContent = nombre;
  $('cuentaCorreo').textContent = user && user.email ? user.email : '';
  $('cfgNombre').value = nombre;
}

function mostrarConexion() {
  const el = $('estadoSync');
  const enLinea = navigator.onLine;
  el.textContent = enLinea ? t('enLinea') : t('sinConexion');
  el.classList.toggle('desconectado', !enLinea);
}

// ----- Formularios -----
function llenarCategorias() {
  $('movCategoria').innerHTML = CATEGORIAS
    .map(c => `<option value="${c}">${escaparHTML(nombreCategoria(c))}</option>`)
    .join('');
}

function llenarFiltros() {
  const cat = $('filtroCategoria');
  cat.innerHTML = `<option value="">${escaparHTML(t('todasCat'))}</option>` +
    `<option value="__pendiente">${escaparHTML(t('filtroPendientes'))}</option>` +
    `<option value="__pago">${escaparHTML(t('totalPagos'))}</option>` +
    CATEGORIAS.map(c => `<option value="${c}">${escaparHTML(nombreCategoria(c))}</option>`).join('');
  cat.value = filtros.categoria;

  const meses = [...new Set(estado.movimientos.map(m => m.fecha.slice(0, 7)))].sort().reverse();
  const mes = $('filtroMes');
  mes.innerHTML = `<option value="">${escaparHTML(t('todosMeses'))}</option>` +
    meses.map(ym => {
      const [y, m] = ym.split('-').map(Number);
      const nombre = new Date(y, m - 1, 1).toLocaleDateString(localeFechas(), { month: 'long', year: 'numeric' });
      return `<option value="${ym}">${escaparHTML(nombre.charAt(0).toUpperCase() + nombre.slice(1))}</option>`;
    }).join('');
  if (filtros.mes && !meses.includes(filtros.mes)) filtros.mes = '';
  mes.value = filtros.mes;
}

function llenarConfig() {
  const c = estado.config;
  $('cfgApr').value = c.apr;
  $('cfgLimite').value = c.limite;
  $('cfgCorte').value = c.fechaCorteRef || '';
  $('cfgPago').value = (c.fechaCorteRef && c.diasHastaPago !== null && c.diasHastaPago !== '')
    ? fechaAISO(sumarDias(isoAFecha(c.fechaCorteRef), Number(c.diasHastaPago)))
    : '';
  $('cfgSaldoInicial').value = c.saldoInicial ? c.saldoInicial : '';
  // No se toca el campo mientras lo estás escribiendo
  if (document.activeElement !== $('pagoPlaneado')) {
    $('pagoPlaneado').value = c.pagoPlaneado ? c.pagoPlaneado : '';
  }
}

// ----- Resumen -----
function renderResumen(r) {
  // Saldo como lo muestra la tarjeta real (sin lo que está en proceso)
  $('resSaldo').textContent = dinero(r.saldoPublicado);
  // Tarjeta aparte: saldo contando lo que está en proceso
  const hayPend = r.pendCantidad > 0;
  const neto = r.pendGastos - r.pendPagos;
  $('resSaldoTotal').textContent = dinero(r.saldo);
  $('tarjetaPendiente').classList.toggle('activa', hayPend);
  $('resPendiente').textContent = hayPend
    ? t('resPendiente', { x: (neto < 0 ? '−' : '+') + dinero(Math.abs(neto)), n: r.pendCantidad })
    : t('nadaEnProceso');
  renderAlertaPendientes(r);

  $('resDisponible').textContent = dinero(r.disponible);
  $('resDisponible').classList.toggle('rojo', r.disponible < 0);

  $('resInteres').textContent = dinero(r.interesCiclo);
  $('resInteresNota').textContent = r.ciclo ? t('porDia', { x: dinero(r.interesDiario) }) : t('aprox1Mes');

  if (r.ciclo) {
    $('resCorte').textContent = fechaCorta(r.ciclo.fin);
    $('resCorteNota').textContent = r.diasRestantes === 0
      ? t('esHoy')
      : r.diasRestantes === 1 ? t('faltaDia') : t('faltanDias', { n: r.diasRestantes });
  } else {
    $('resCorte').textContent = '—';
    $('resCorteNota').textContent = t('sinCorte');
  }

  $('avisoCorte').classList.toggle('oculto', !!r.ciclo);

  const porc = Math.max(0, Math.min(100, r.usoPorc));
  const barra = $('usoBarra');
  barra.style.width = porc + '%';
  barra.style.background = porc < 30 ? '#4ade80' : porc < 70 ? '#fbbf24' : '#f87171';
  $('usoPorc').textContent = Math.round(r.usoPorc) + '%';
  $('usoNota').textContent = t('deLimite', { a: dinero(Math.max(0, r.limite - r.disponible)), b: dinero(r.limite) });
}

// ----- Movimientos en proceso -----
function textoPendientes(r) {
  const neto = r.pendGastos - r.pendPagos;
  return t(r.pendCantidad === 1 ? 'pendTitulo1' : 'pendTituloN', {
    n: r.pendCantidad,
    x: dinero(Math.abs(neto))
  });
}

function renderAlertaPendientes(r) {
  const hay = r.pendCantidad > 0;
  $('avisoPendientes').classList.toggle('oculto', !hay);
  $('barraPendientes').classList.toggle('oculto', !hay);
  $('navPendientes').classList.toggle('oculto', !hay);
  if (!hay) return;
  $('pendTitulo').textContent = textoPendientes(r);
  $('pendResumen').textContent = textoPendientes(r);
  $('navPendientes').textContent = r.pendCantidad > 9 ? '9+' : r.pendCantidad;
}

function textoDiasPendiente(m) {
  const dias = Math.max(0, diasEntre(isoAFecha(m.fecha), hoySinHora()));
  if (dias === 0) return t('pendHoy');
  if (dias === 1) return t('pendDia');
  return t('pendDias', { n: dias });
}

// ----- Plan de pago -----
function fila(etiqueta, valor, clase = '', claseValor = '') {
  return `<div class="fila ${clase}"><span>${escaparHTML(etiqueta)}</span><span class="${claseValor}">${escaparHTML(valor)}</span></div>`;
}

function renderPlan(r) {
  let html = '';
  html += fila(r.ciclo ? t('saldoAlCorte', { f: fechaCorta(r.ciclo.fin) }) : t('saldoHoy'), dinero(r.saldoAlCorte));
  html += fila(t('interesEstimado'), dinero(r.interesCiclo), '', 'rojo');
  html += fila(t('totalEstado'), dinero(r.estadoCuenta), 'fuerte');
  if (r.fechaPago) html += fila(t('fechaLimite'), fechaCorta(r.fechaPago));
  html += fila(t('tuPago'), '−' + dinero(r.pago), '', 'verde');
  html += fila(t('teQueda'), dinero(r.saldoDespues), 'total');
  html += fila(t('interesSiguiente'), dinero(r.interesSiguiente), '', 'rojo');
  $('planResultados').innerHTML = html;

  let mensaje = '';
  if (r.estadoCuenta <= 0.005) mensaje = t('msgNoDebes');
  else if (r.pago <= 0) mensaje = t('msgEscribePago');
  else if (r.pago >= r.estadoCuenta - 0.005) mensaje = t('msgLiquidas');
  $('planMensaje').textContent = mensaje;
}

// ----- Categorías -----
function renderCategorias(r) {
  const vars = { a: fechaCorta(r.periodoDesde), b: fechaCorta(r.periodoHasta) };
  $('catPeriodo').textContent = r.ciclo ? t('cicloActual', vars) : t('esteMes', vars);

  const { totales, total } = r.categorias;
  if (total <= 0) {
    $('listaCategorias').innerHTML = `<p class="vacio">${escaparHTML(t('sinGastos'))}</p>`;
    return;
  }

  const lista = Object.entries(totales).sort((a, b) => b[1] - a[1]);
  let html = lista.map(([cat, monto]) => {
    const porc = (monto / total) * 100;
    return `
      <div class="cat">
        <div class="cat-top">
          <span><span class="punto cat-${cat}"></span>${escaparHTML(nombreCategoria(cat))}</span>
          <span><strong>${dinero(monto)}</strong> · ${Math.round(porc)}%</span>
        </div>
        <div class="barra"><div class="barra-relleno cat-${cat}" style="width:${porc}%"></div></div>
      </div>`;
  }).join('');
  html += fila(t('totalGastado'), dinero(total), 'total');
  $('listaCategorias').innerHTML = html;
}

// ----- Movimientos -----
function ordenarMovimientos(lista) {
  return [...lista].sort((a, b) => {
    if (a.fecha !== b.fecha) return a.fecha < b.fecha ? 1 : -1;
    return (b.creadoMs || 0) - (a.creadoMs || 0);
  });
}

function tablaMovimientos(movs) {
  const filas = movs.map(m => {
    const esPago = m.tipo === 'pago';
    const titulo = m.descripcion || (esPago ? t('pago') : nombreCategoria(m.categoria));
    const cat = esPago
      ? `<span class="etiqueta pago">${escaparHTML(t('pago'))}</span>`
      : `<span class="etiqueta"><span class="punto cat-${m.categoria}"></span>${escaparHTML(nombreCategoria(m.categoria))}</span>`;
    const monto = esPago ? '−' + dinero(m.monto) : dinero(m.monto);
    const pendiente = m.estado === 'pendiente';
    const insignia = pendiente
      ? `<span class="insignia pendiente">${escaparHTML(textoDiasPendiente(m))}</span>`
      : '';
    // En proceso: botón verde ✓ para marcarlo procesado.
    // Procesado: botón de reloj para regresarlo a "En proceso".
    const botonProcesar = pendiente
      ? `<button type="button" class="btn-procesar" data-procesar="${escaparHTML(m.id)}" title="${escaparHTML(t('marcarProcesado'))}" aria-label="${escaparHTML(t('marcarProcesado'))}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
        </button>`
      : `<button type="button" class="btn-en-proceso" data-en-proceso="${escaparHTML(m.id)}" title="${escaparHTML(t('marcarEnProceso'))}" aria-label="${escaparHTML(t('marcarEnProceso'))}">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
        </button>`;
    return `
      <tr class="${pendiente ? 'fila-pendiente' : ''}">
        <td class="c-fecha">${escaparHTML(fechaCorta(m.fecha))}</td>
        <td class="c-desc"><span class="desc-texto">${escaparHTML(titulo)}</span>${insignia}</td>
        <td class="c-cat">${cat}</td>
        <td class="c-monto ${esPago ? 'verde' : ''}">${monto}</td>
        <td class="c-borrar">${botonProcesar}<button type="button" class="btn-borrar" data-borrar="${escaparHTML(m.id)}" aria-label="×">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>
        </button></td>
      </tr>`;
  }).join('');

  return `
    <table class="tabla-movs">
      <thead><tr>
        <th>${escaparHTML(t('fecha'))}</th>
        <th>${escaparHTML(t('descripcion'))}</th>
        <th>${escaparHTML(t('categoria'))}</th>
        <th class="der">${escaparHTML(t('monto'))}</th>
        <th></th>
      </tr></thead>
      <tbody>${filas}</tbody>
    </table>`;
}

function renderRecientes() {
  const movs = ordenarMovimientos(estado.movimientos).slice(0, 5);
  $('listaRecientes').innerHTML = movs.length
    ? tablaMovimientos(movs)
    : `<p class="vacio">${escaparHTML(t('sinMovs'))}</p>`;
}

function renderMovimientos() {
  const texto = filtros.texto.trim().toLowerCase();
  const movs = ordenarMovimientos(estado.movimientos).filter(m => {
    if (filtros.mes && m.fecha.slice(0, 7) !== filtros.mes) return false;
    if (filtros.categoria === '__pago' && m.tipo !== 'pago') return false;
    if (filtros.categoria === '__pendiente' && m.estado !== 'pendiente') return false;
    if (filtros.categoria && !filtros.categoria.startsWith('__') && m.categoria !== filtros.categoria) return false;
    if (texto) {
      const donde = `${m.descripcion} ${m.tipo === 'pago' ? t('pago') : nombreCategoria(m.categoria)}`.toLowerCase();
      if (!donde.includes(texto)) return false;
    }
    return true;
  });

  const gastos = movs.filter(m => m.tipo === 'gasto').reduce((s, m) => s + m.monto, 0);
  const pagos = movs.filter(m => m.tipo === 'pago').reduce((s, m) => s + m.monto, 0);
  $('totalesFiltro').innerHTML = `
    <span>${escaparHTML(t('totalGastos'))}: <strong>${dinero(gastos)}</strong></span>
    <span>${escaparHTML(t('totalPagos'))}: <strong class="verde">${dinero(pagos)}</strong></span>`;

  if (estado.movimientos.length === 0) {
    $('listaMovimientos').innerHTML = `<p class="vacio">${escaparHTML(t('sinMovs'))}</p>`;
  } else if (movs.length === 0) {
    $('listaMovimientos').innerHTML = `<p class="vacio">${escaparHTML(t('sinResultados'))}</p>`;
  } else {
    $('listaMovimientos').innerHTML = tablaMovimientos(movs);
  }
}

// ----- Administrador: lista de cuentas -----
function renderUsuarios() {
  const yo = correoDe(auth.currentUser);
  if (listaAutorizados.length === 0) {
    $('listaUsuarios').innerHTML = `<p class="vacio">${escaparHTML(t('sinUsuarios'))}</p>`;
    return;
  }
  $('listaUsuarios').innerHTML = listaAutorizados.map(u => {
    const nombre = u.nombre || u.email.split('@')[0];
    const inicial = nombre.charAt(0).toUpperCase();
    const esYo = u.email === yo;
    const activo = u.activo === true;
    const etiquetas = `
      <span class="insignia ${u.rol === 'admin' ? 'admin' : ''}">${escaparHTML(u.rol === 'admin' ? t('rolAdmin') : t('rolUsuario'))}</span>
      <span class="insignia ${activo ? 'activo' : 'inactivo'}">${escaparHTML(activo ? t('estadoActivo') : t('estadoSinAcceso'))}</span>
      ${esYo ? `<span class="insignia">${escaparHTML(t('tu'))}</span>` : ''}`;
    const acciones = esYo ? '' : `
      <div class="usr-acciones">
        <button type="button" class="btn btn-mini ${activo ? 'btn-peligro' : 'btn-sec'}" data-usr-accion="${activo ? 'quitar' : 'dar'}" data-email="${escaparHTML(u.email)}">${escaparHTML(activo ? t('quitarAcceso') : t('darAcceso'))}</button>
        <button type="button" class="btn btn-mini btn-sec" data-usr-accion="enlace" data-email="${escaparHTML(u.email)}">${escaparHTML(t('enviarEnlace'))}</button>
        <button type="button" class="btn btn-mini btn-peligro" data-usr-accion="eliminar" data-email="${escaparHTML(u.email)}">${escaparHTML(t('eliminar'))}</button>
      </div>`;
    return `
      <div class="usr ${activo ? '' : 'usr-inactivo'}">
        <div class="usr-top">
          <span class="avatar">${escaparHTML(inicial)}</span>
          <div class="usr-info">
            <div class="usr-nombre">${escaparHTML(nombre)}</div>
            <div class="nota">${escaparHTML(u.email)}</div>
            <div class="usr-insignias">${etiquetas}</div>
          </div>
        </div>
        ${acciones}
      </div>`;
  }).join('');
}

// ----- Todo junto -----
function renderTodo() {
  const r = calcularResumen();
  renderResumen(r);
  renderPlan(r);
  renderCategorias(r);
  renderRecientes();
  llenarFiltros();
  renderMovimientos();
  actualizarTituloVista();
  mostrarConexion();
}
