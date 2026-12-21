// auth.js — Entrar, recuperar contraseña, cerrar sesión y revisar si la cuenta está autorizada
//
// Solo pueden usar la app los correos que están en la colección "autorizados"
// (los agrega el administrador). Las reglas de Firestore hacen cumplir esto.

let mensajeLogin = '';            // mensaje para mostrar en el login después de sacar a alguien
let desuscribirAutorizacion = null;

function mensajeError(err) {
  const codigo = err && err.code ? 'err_' + err.code : '';
  const texto = codigo ? t(codigo) : codigo;
  return texto && texto !== codigo ? texto : t('err_general');
}

function entrarConCorreo(correo, pass) {
  return auth.signInWithEmailAndPassword(correo, pass);
}

function recuperarContrasena(correo) {
  return auth.sendPasswordResetEmail(correo);
}

function correoDe(user) {
  return (user && user.email ? user.email : '').trim().toLowerCase();
}

// Regresa la ficha de autorización ({ email, nombre, rol, activo }) o null si no tiene acceso
async function revisarAutorizacion(user) {
  const email = correoDe(user);
  if (!email) return null;
  try {
    const doc = await db.collection('autorizados').doc(email).get();
    if (!doc.exists) return null;
    const d = doc.data();
    if (d.activo !== true) return null;
    return Object.assign({ email }, d);
  } catch (err) {
    if (err.code === 'permission-denied') return null;
    // Sin internet y sin copia guardada: se deja entrar como usuario normal.
    // Las reglas de Firestore siguen protegiendo los datos.
    return { email, rol: 'usuario', activo: true };
  }
}

// Si el administrador le quita el acceso mientras está usando la app, lo saca
function vigilarAutorizacion(user, alPerder, alCambiar) {
  detenerAutorizacion();
  desuscribirAutorizacion = db.collection('autorizados').doc(correoDe(user)).onSnapshot(doc => {
    if (!doc.exists || doc.data().activo !== true) alPerder();
    else alCambiar(doc.data());
  }, () => {});
}

function detenerAutorizacion() {
  if (desuscribirAutorizacion) desuscribirAutorizacion();
  desuscribirAutorizacion = null;
}

function cerrarSesion() {
  detenerAutorizacion();
  if (typeof detenerAdmin === 'function') detenerAdmin();
  detenerDatos();
  return auth.signOut();
}

function vigilarSesion(alEntrar, alSalir) {
  auth.onAuthStateChanged(user => {
    if (user) alEntrar(user);
    else alSalir();
  });
}