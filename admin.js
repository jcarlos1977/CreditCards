// admin.js — Panel de administrador: crear cuentas, dar o quitar acceso
//
// Colección "autorizados": un documento por cliente, con el correo (en minúsculas) como ID.
//   { nombre, rol: 'admin' | 'usuario', activo: true/false, creado, creadoPor }
// El administrador NO puede ver los gastos de los clientes, solo esta lista.

let desuscribirAdmin = null;
let listaAutorizados = [];
let appSecundaria = null;

function iniciarAdmin(alCambiar) {
  detenerAdmin();
  desuscribirAdmin = db.collection('autorizados').onSnapshot(snap => {
    listaAutorizados = snap.docs
      .map(d => Object.assign({ email: d.id }, d.data()))
      .sort((a, b) => (a.nombre || a.email).localeCompare(b.nombre || b.email));
    alCambiar();
  }, err => console.error('Autorizados:', err));
}

function detenerAdmin() {
  if (desuscribirAdmin) desuscribirAdmin();
  desuscribirAdmin = null;
  listaAutorizados = [];
}

// Una segunda conexión a Firebase solo para crear cuentas,
// así no se cierra la sesión del administrador.
function authSecundaria() {
  if (!appSecundaria) appSecundaria = firebase.initializeApp(firebaseConfig, 'Secundaria');
  return appSecundaria.auth();
}

async function crearCuentaCliente(nombre, correo, pass, rol) {
  const email = correo.trim().toLowerCase();
  const a2 = authSecundaria();
  let yaExistia = false;

  await a2.setPersistence(firebase.auth.Auth.Persistence.NONE);
  try {
    const cred = await a2.createUserWithEmailAndPassword(email, pass);
    if (nombre) await cred.user.updateProfile({ displayName: nombre });
  } catch (err) {
    // Si la cuenta ya existía (por ejemplo, creada antes), solo se autoriza
    if (err.code === 'auth/email-already-in-use') yaExistia = true;
    else throw err;
  } finally {
    await a2.signOut().catch(() => {});
  }

  await db.collection('autorizados').doc(email).set({
    nombre: nombre || '',
    rol: rol === 'admin' ? 'admin' : 'usuario',
    activo: true,
    creado: firebase.firestore.FieldValue.serverTimestamp(),
    creadoPor: correoDe(auth.currentUser)
  });

  return { yaExistia };
}

function cambiarAcceso(email, activo) {
  return db.collection('autorizados').doc(email).update({ activo });
}

function eliminarAutorizado(email) {
  return db.collection('autorizados').doc(email).delete();
}

function enviarEnlaceContrasena(email) {
  return auth.sendPasswordResetEmail(email);
}

function generarContrasena() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const numeros = new Uint32Array(10);
  crypto.getRandomValues(numeros);
  return Array.from(numeros, n => letras[n % letras.length]).join('');
}