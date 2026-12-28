// app.js — Arranque de la app y botones

document.addEventListener('DOMContentLoaded', () => {
  aplicarIdioma();
  mostrarPantalla('carga');
  conectarLogin();
  conectarApp();

  vigilarSesion(entrarApp, salirApp);
});

async function entrarApp(user) {
  mostrarPantalla('carga');

  // 1) ¿Está en la lista de autorizados?
  const ficha = await revisarAutorizacion(user);
  if (!ficha) {
    mensajeLogin = t('noAutorizado');
    await cerrarSesion();
    return;
  }

  // 2) Abrir la app (y borrar del aparato los datos de la versión vieja)
  borrarDatosLocalesViejos();
  mostrarPantalla('app');
  mostrarUsuario(user);
  llenarCategorias();
  $('movFecha').value = hoyISO();
  mostrarVista('inicio');
  aplicarRol(ficha.rol);

  // 3) Si le quitan el acceso mientras la usa, se cierra la sesión
  vigilarAutorizacion(user, () => {
    mensajeLogin = t('accesoQuitado');
    cerrarSesion();
  }, d => aplicarRol(d.rol));

  // 4) Sus datos en tiempo real
  iniciarDatos(user, primeraVez => {
    if (!$('formConfig').contains(document.activeElement)) llenarConfig();
    renderTodo();
  });
}

function salirApp() {
  rolActual = '';
  detenerAutorizacion();
  detenerAdmin();
  detenerDatos();
  mostrarPantalla('login');
  mostrarFormAuth('entrar');
  if (mensajeLogin) {
    $('errorEntrar').textContent = mensajeLogin;
    mensajeLogin = '';
  }
}

let rolActual = '';
function aplicarRol(rol) {
  const esAdmin = rol === 'admin';
  if (rolActual === rol) return;
  rolActual = rol;
  mostrarMenuAdmin(esAdmin);
  if (esAdmin) iniciarAdmin(renderUsuarios);
  else detenerAdmin();
}

// ===================== LOGIN =====================
function conectarLogin() {
  // Cambiar entre Entrar / Olvidé
  document.querySelectorAll('[data-ir]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      const destino = a.dataset.ir;
      const correo = $('entrarCorreo').value;
      mostrarFormAuth(destino);
      if (destino === 'olvido' && correo) $('olvCorreo').value = correo;
    });
  });

  // Mostrar / ocultar contraseña
  document.querySelectorAll('[data-ver]').forEach(b => {
    b.addEventListener('click', () => {
      const input = $(b.dataset.ver);
      input.type = input.type === 'password' ? 'text' : 'password';
      b.classList.toggle('activo', input.type === 'text');
    });
  });

  // Entrar
  $('formEntrar').addEventListener('submit', async e => {
    e.preventDefault();
    const correo = $('entrarCorreo').value.trim();
    const pass = $('entrarPass').value;
    if (!correo || !pass) { $('errorEntrar').textContent = t('faltanCampos'); return; }
    await conCarga(e.submitter || e.target.querySelector('[type=submit]'), async () => {
      try {
        $('errorEntrar').textContent = '';
        await entrarConCorreo(correo, pass);
        $('entrarPass').value = '';
      } catch (err) {
        $('errorEntrar').textContent = mensajeError(err);
      }
    });
  });

  // Recuperar contraseña
  $('formOlvido').addEventListener('submit', async e => {
    e.preventDefault();
    const correo = $('olvCorreo').value.trim();
    if (!correo) { $('errorOlvido').textContent = t('faltanCampos'); return; }
    await conCarga(e.submitter || e.target.querySelector('[type=submit]'), async () => {
      try {
        $('errorOlvido').textContent = '';
        await recuperarContrasena(correo);
        $('okOlvido').textContent = t('enlaceEnviado');
      } catch (err) {
        $('okOlvido').textContent = '';
        $('errorOlvido').textContent = mensajeError(err);
      }
    });
  });
}

// Desactiva el botón mientras espera
async function conCarga(boton, fn) {
  if (boton) {
    boton.disabled = true;
    boton.classList.add('cargando');
  }
  try {
    await fn();
  } finally {
    if (boton) {
      boton.disabled = false;
      boton.classList.remove('cargando');
    }
  }
}

// ===================== APP =====================
function conectarApp() {
  // Idioma
  document.querySelectorAll('[data-accion="idioma"]').forEach(b => {
    b.addEventListener('click', () => { cambiarIdioma(); refrescarIdioma(); });
  });
  document.querySelectorAll('[data-idioma]').forEach(b => {
    b.addEventListener('click', () => { ponerIdioma(b.dataset.idioma); refrescarIdioma(); });
  });

  // Menú
  document.querySelectorAll('.nav-btn[data-vista]').forEach(b => {
    b.addEventListener('click', () => mostrarVista(b.dataset.vista));
  });
  $('linkVerTodos').addEventListener('click', e => {
    e.preventDefault();
    mostrarVista('movimientos');
  });
  $('btnIrConfig').addEventListener('click', () => {
    mostrarVista('config');
    setTimeout(() => $('cfgCorte').focus(), 200);
  });

  // Cerrar sesión
  document.querySelectorAll('[data-accion="salir"]').forEach(b => {
    b.addEventListener('click', () => cerrarSesion());
  });

  // Gasto / Pago
  document.querySelectorAll('input[name="tipo"]').forEach(radio => {
    radio.addEventListener('change', actualizarTipo);
  });

  // Guardar movimiento
  $('formMovimiento').addEventListener('submit', e => {
    e.preventDefault();
    const monto = parseFloat($('movMonto').value);
    if (!(monto > 0)) {
      mostrarAviso(t('cantidadInvalida'));
      return;
    }
    const tipo = tipoSeleccionado();
    agregarMovimiento({
      tipo,
      fecha: $('movFecha').value || hoyISO(),
      monto: Math.round(monto * 100) / 100,
      categoria: tipo === 'gasto' ? $('movCategoria').value : '',
      descripcion: $('movDescripcion').value.trim(),
      estado: $('movPendiente').checked ? 'pendiente' : 'publicado'
    }).catch(() => mostrarAviso(t('errorGuardar')));
    $('movMonto').value = '';
    $('movDescripcion').value = '';
    $('movMonto').blur();
    mostrarAviso(tipo === 'gasto' ? t('gastoGuardado') : t('pagoGuardado'));
  });

  // Marcar como procesado / borrar (en Inicio y en Movimientos)
  ['listaRecientes', 'listaMovimientos'].forEach(id => {
    $(id).addEventListener('click', e => {
      const procesar = e.target.closest('[data-procesar]');
      if (procesar) {
        cambiarEstadoMovimiento(procesar.dataset.procesar, 'publicado')
          .then(() => mostrarAviso(t('marcadoProcesado')))
          .catch(() => mostrarAviso(t('errorGuardar')));
        return;
      }
      const boton = e.target.closest('[data-borrar]');
      if (!boton) return;
      if (confirm(t('borrarConfirm'))) {
        eliminarMovimiento(boton.dataset.borrar)
          .then(() => mostrarAviso(t('movBorrado')))
          .catch(() => mostrarAviso(t('errorGuardar')));
      }
    });
  });

  // Movimientos en proceso: ir a revisarlos y marcar todos
  $('btnRevisarPend').addEventListener('click', () => {
    filtros.categoria = '__pendiente';
    mostrarVista('movimientos');
    llenarFiltros();
    renderMovimientos();
  });

  $('btnTodosProcesados').addEventListener('click', async () => {
    const n = estado.movimientos.filter(m => m.estado === 'pendiente').length;
    if (!n || !confirm(t('confirmTodos', { n }))) return;
    try {
      await marcarTodosProcesados();
      mostrarAviso(t('todosProcesados'));
    } catch (err) {
      mostrarAviso(t('errorGuardar'));
    }
  });

  // Filtros
  $('filtroTexto').addEventListener('input', e => { filtros.texto = e.target.value; renderMovimientos(); });
  $('filtroCategoria').addEventListener('change', e => { filtros.categoria = e.target.value; renderMovimientos(); });
  $('filtroMes').addEventListener('change', e => { filtros.mes = e.target.value; renderMovimientos(); });

  // Pago planeado (se recalcula mientras escribes)
  $('pagoPlaneado').addEventListener('input', () => {
    const v = parseFloat($('pagoPlaneado').value);
    actualizarPagoPlaneado(v > 0 ? v : 0);
    renderPlan(calcularResumen());
  });

  // Configuración de la tarjeta
  $('formConfig').addEventListener('submit', e => {
    e.preventDefault();
    const corte = $('cfgCorte').value;
    const pago = $('cfgPago').value;
    let diasHastaPago = null;
    if (corte && pago) {
      diasHastaPago = diasEntre(isoAFecha(corte), isoAFecha(pago));
      if (diasHastaPago <= 0) {
        mostrarAviso(t('pagoDespuesCorte'));
        return;
      }
    }
    actualizarConfig({
      apr: parseFloat($('cfgApr').value) || 0,
      limite: parseFloat($('cfgLimite').value) || 0,
      fechaCorteRef: corte,
      diasHastaPago,
      saldoInicial: parseFloat($('cfgSaldoInicial').value) || 0
    }).catch(() => mostrarAviso(t('errorGuardar')));
    document.activeElement.blur();
    renderTodo();
    mostrarAviso(t('configGuardada'));
  });

  // Nombre
  $('formNombre').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('cfgNombre').value.trim();
    if (!nombre) return;
    try {
      await guardarNombre(nombre);
      mostrarUsuario(auth.currentUser);
      mostrarAviso(t('nombreGuardado'));
    } catch (err) {
      mostrarAviso(t('errorGuardar'));
    }
  });

  // Respaldo
  $('btnExportar').addEventListener('click', async e => {
    await conCarga(e.currentTarget, async () => {
      try {
        const resultado = await exportarExcel();
        if (resultado !== 'cancelado') mostrarAviso(t('excelListo'));
      } catch (err) {
        console.error(err);
        mostrarAviso(t('err_general'));
      }
    });
  });

  $('btnBorrarTodo').addEventListener('click', async () => {
    if (!confirm(t('borrarTodo1'))) return;
    if (!confirm(t('borrarTodo2'))) return;
    try {
      await borrarTodo();
      mostrarAviso(t('todoBorrado'));
    } catch (err) {
      mostrarAviso(t('errorGuardar'));
    }
  });

  // Administrador: generar contraseña
  $('btnGenerarPass').addEventListener('click', () => {
    $('nuevoPass').value = generarContrasena();
  });

  // Administrador: crear cuenta de cliente
  $('formNuevoUsuario').addEventListener('submit', async e => {
    e.preventDefault();
    const nombre = $('nuevoNombre').value.trim();
    const correo = $('nuevoCorreo').value.trim();
    const pass = $('nuevoPass').value;
    const rol = $('nuevoRol').value;
    if (!nombre || !correo || !pass) { $('errorNuevo').textContent = t('faltanCampos'); return; }
    if (pass.length < 6) { $('errorNuevo').textContent = t('err_auth/weak-password'); return; }
    await conCarga(e.submitter || e.target.querySelector('[type=submit]'), async () => {
      try {
        $('errorNuevo').textContent = '';
        const r = await crearCuentaCliente(nombre, correo, pass, rol);
        mostrarAviso(r.yaExistia ? t('cuentaYaExistia') : t('cuentaCreada'));
        if (!r.yaExistia) {
          alert(t('datosParaCliente', { c: correo.toLowerCase(), p: pass }));
        }
        e.target.reset();
      } catch (err) {
        $('errorNuevo').textContent = mensajeError(err);
      }
    });
  });

  // Administrador: botones de cada cuenta
  $('listaUsuarios').addEventListener('click', async e => {
    const b = e.target.closest('[data-usr-accion]');
    if (!b) return;
    const email = b.dataset.email;
    const accion = b.dataset.usrAccion;
    try {
      if (accion === 'quitar') {
        if (!confirm(t('confirmQuitar', { c: email }))) return;
        await cambiarAcceso(email, false);
        mostrarAviso(t('accesoQuitadoOk'));
      } else if (accion === 'dar') {
        await cambiarAcceso(email, true);
        mostrarAviso(t('accesoDadoOk'));
      } else if (accion === 'enlace') {
        await enviarEnlaceContrasena(email);
        mostrarAviso(t('enlaceEnviadoA', { c: email }));
      } else if (accion === 'eliminar') {
        if (!confirm(t('confirmEliminar', { c: email }))) return;
        await eliminarAutorizado(email);
        mostrarAviso(t('eliminadoOk'));
      }
    } catch (err) {
      mostrarAviso(mensajeError(err));
    }
  });

  // Conexión
  window.addEventListener('online', mostrarConexion);
  window.addEventListener('offline', mostrarConexion);
}

function refrescarIdioma() {
  const seleccion = $('movCategoria').value;
  llenarCategorias();
  if (seleccion) $('movCategoria').value = seleccion;
  if (auth.currentUser) {
    mostrarUsuario(auth.currentUser);
    renderTodo();
    if (rolActual === 'admin') renderUsuarios();
  }
}

function tipoSeleccionado() {
  const r = document.querySelector('input[name="tipo"]:checked');
  return r ? r.value : 'gasto';
}

function actualizarTipo() {
  const tipo = tipoSeleccionado();
  // Los gastos casi siempre empiezan "En proceso"; los pagos se pueden marcar si hace falta
  $('movPendiente').checked = tipo === 'gasto';
  $('campoCategoria').classList.toggle('oculto', tipo === 'pago');
  document.querySelectorAll('.tipo-toggle label').forEach(label => {
    label.classList.toggle('activo', label.querySelector('input').checked);
  });
}