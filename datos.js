// datos.js — Guardar y leer la información en Firebase (cada usuario ve solo lo suyo)
//
// Estructura en Firestore:
//   usuarios/{uid}                     -> { nombre, correo, config: {...} }
//   usuarios/{uid}/movimientos/{id}    -> { tipo, fecha, monto, categoria, descripcion, creadoMs }

const CLAVE_LOCAL_VIEJA = 'tarjetaBestBuy_v1';   // datos de la versión sin Firebase

const CATEGORIAS = ['comida', 'gasolina', 'electronicos', 'licores', 'seven', 'otros', 'intereses'];

// Nombres de la versión anterior -> clave nueva
const CATEGORIAS_VIEJAS = {
  'Comida': 'comida',
  'Gasolina': 'gasolina',
  'Electrónicos': 'electronicos',
  'Licores': 'licores',
  '7-Eleven': 'seven',
  'Otros': 'otros',
  'Intereses cobrados': 'intereses'
};

function fechaAISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function hoyISO() {
  return fechaAISO(new Date());
}

function configInicial() {
  return {
    apr: 29.9,
    limite: 4000,
    fechaCorteRef: '',
    diasHastaPago: null,
    saldoInicial: 0,
    pagoPlaneado: 0
  };
}

function datosIniciales() {
  return { config: configInicial(), movimientos: [] };
}

function normalizarMovimiento(m) {
  const mov = Object.assign({}, m);
  mov.tipo = mov.tipo === 'pago' ? 'pago' : 'gasto';
  mov.monto = Number(mov.monto) || 0;
  if (mov.tipo === 'gasto') {
    const c = CATEGORIAS_VIEJAS[mov.categoria] || mov.categoria;
    mov.categoria = CATEGORIAS.includes(c) ? c : 'otros';
  } else {
    mov.categoria = '';
  }
  mov.descripcion = mov.descripcion || '';
  mov.creadoMs = Number(mov.creadoMs) || 0;
  return mov;
}

// ----- Estado en memoria -----
let estado = datosIniciales();
let usuarioActual = null;
let desuscripciones = [];
let nombrePendiente = '';   // nombre escrito al registrarse

function refUsuario() {
  return db.collection('usuarios').doc(usuarioActual.uid);
}

function refMovimientos() {
  return refUsuario().collection('movimientos');
}

// Escucha los cambios en tiempo real: lo que cambias en un aparato se ve en el otro al instante
function iniciarDatos(user, alCambiar) {
  detenerDatos();
  usuarioActual = user;
  estado = datosIniciales();

  let listoConfig = false;
  let listoMovs = false;
  let avisado = false;
  const avisar = () => {
    if (listoConfig && listoMovs) {
      alCambiar(!avisado);
      avisado = true;
    }
  };

  desuscripciones.push(
    refUsuario().onSnapshot(doc => {
      if (!doc.exists) {
        refUsuario().set({
          nombre: user.displayName || nombrePendiente || '',
          correo: user.email || '',
          config: configInicial(),
          creado: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        estado.config = configInicial();
      } else {
        estado.config = Object.assign(configInicial(), doc.data().config || {});
      }
      listoConfig = true;
      avisar();
    }, err => console.error('Config:', err))
  );

  desuscripciones.push(
    refMovimientos().onSnapshot(snap => {
      estado.movimientos = snap.docs.map(d => normalizarMovimiento(Object.assign({ id: d.id }, d.data())));
      listoMovs = true;
      avisar();
    }, err => console.error('Movimientos:', err))
  );
}

function detenerDatos() {
  desuscripciones.forEach(fn => fn());
  desuscripciones = [];
  usuarioActual = null;
  estado = datosIniciales();
}

// ----- Movimientos -----
function agregarMovimiento(mov) {
  const datos = {
    tipo: mov.tipo,
    fecha: mov.fecha,
    monto: mov.monto,
    categoria: mov.categoria || '',
    descripcion: mov.descripcion || '',
    creadoMs: Date.now()
  };
  return refMovimientos().add(datos);
}

function eliminarMovimiento(id) {
  return refMovimientos().doc(id).delete();
}

// ----- Configuración -----
function actualizarConfig(cambios) {
  Object.assign(estado.config, cambios);
  return refUsuario().set({ config: estado.config }, { merge: true });
}

let temporizadorPago = null;
function actualizarPagoPlaneado(valor) {
  estado.config.pagoPlaneado = valor;
  clearTimeout(temporizadorPago);
  temporizadorPago = setTimeout(() => {
    refUsuario().set({ config: { pagoPlaneado: valor } }, { merge: true });
  }, 600);
}

function guardarNombre(nombre) {
  return Promise.all([
    auth.currentUser.updateProfile({ displayName: nombre }),
    refUsuario().set({ nombre }, { merge: true })
  ]);
}

// ----- Borrar / importar en grupos (Firestore permite 500 por lote) -----
async function borrarTodosLosMovimientos() {
  const snap = await refMovimientos().get();
  const docs = snap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const lote = db.batch();
    docs.slice(i, i + 400).forEach(d => lote.delete(d.ref));
    await lote.commit();
  }
}

async function subirMovimientos(lista) {
  for (let i = 0; i < lista.length; i += 400) {
    const lote = db.batch();
    lista.slice(i, i + 400).forEach((m, j) => {
      const mov = normalizarMovimiento(m);
      lote.set(refMovimientos().doc(), {
        tipo: mov.tipo,
        fecha: mov.fecha,
        monto: mov.monto,
        categoria: mov.categoria,
        descripcion: mov.descripcion,
        creadoMs: mov.creadoMs || (Date.now() + i + j)
      });
    });
    await lote.commit();
  }
}

async function borrarTodo() {
  await borrarTodosLosMovimientos();
  await refUsuario().set({ config: configInicial() }, { merge: true });
}

function exportarDatos() {
  const copia = {
    config: estado.config,
    movimientos: estado.movimientos.map(({ id, ...resto }) => resto)
  };
  const blob = new Blob([JSON.stringify(copia, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mi-tarjeta-${hoyISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function leerArchivo(archivo) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const d = JSON.parse(lector.result);
        if (!d || typeof d !== 'object' || !Array.isArray(d.movimientos)) {
          throw new Error('formato');
        }
        resolver(d);
      } catch (e) {
        rechazar(e);
      }
    };
    lector.onerror = () => rechazar(lector.error);
    lector.readAsText(archivo);
  });
}

async function importarDatos(archivo) {
  const d = await leerArchivo(archivo);
  await borrarTodosLosMovimientos();
  await subirMovimientos(d.movimientos);
  await refUsuario().set({ config: Object.assign(configInicial(), d.config || {}) }, { merge: true });
}

// ----- Datos de la versión anterior (sin Firebase) -----
// Se borran del aparato y NUNCA se ofrecen a ninguna cuenta,
// porque en un aparato compartido podrían ser de otra persona.
function borrarDatosLocalesViejos() {
  try {
    localStorage.removeItem(CLAVE_LOCAL_VIEJA);
  } catch (e) {}
}