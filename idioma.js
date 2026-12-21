// idioma.js — Textos en español e inglés

const TEXTOS = {
  es: {
    appNombre: 'Mi Tarjeta',
    loginLema: 'Controla tus gastos, tus pagos y el interés de tu tarjeta de crédito, en el teléfono o en la computadora.',
    feat1: 'Anota tus gastos por categoría',
    feat2: 'Calcula el interés de cada ciclo',
    feat3: 'Planea cuánto pagar cada mes',
    feat4: 'Tus datos seguros y en todos tus aparatos',

    entrarTitulo: 'Bienvenido de nuevo',
    entrarSub: 'Entra para ver tu tarjeta',
    correo: 'Correo electrónico',
    contrasena: 'Contraseña',
    olvide: '¿Olvidaste tu contraseña?',
    btnEntrar: 'Entrar',
    o: 'o',
    btnGoogle: 'Continuar con Google',
    noCuenta: '¿No tienes cuenta?',
    crearCuenta: 'Crear cuenta',
    registroTitulo: 'Crea tu cuenta',
    registroSub: 'Solo toma un minuto',
    nombre: 'Nombre',
    confirmar: 'Confirmar contraseña',
    passMin: 'Mínimo 6 caracteres',
    btnRegistrar: 'Crear cuenta',
    yaCuenta: '¿Ya tienes cuenta?',
    entrarLink: 'Entrar',
    olvidoTitulo: 'Recupera tu contraseña',
    olvidoSub: 'Te mandamos un enlace a tu correo para crear una nueva.',
    btnEnviarEnlace: 'Enviar enlace',
    volverEntrar: '← Volver a entrar',
    enlaceEnviado: 'Listo. Revisa tu correo (y la carpeta de spam).',
    passNoCoinciden: 'Las contraseñas no coinciden.',
    faltanCampos: 'Llena todos los campos.',

    'err_auth/invalid-email': 'El correo no es válido.',
    'err_auth/user-not-found': 'Correo o contraseña incorrectos.',
    'err_auth/wrong-password': 'Correo o contraseña incorrectos.',
    'err_auth/invalid-credential': 'Correo o contraseña incorrectos.',
    'err_auth/invalid-login-credentials': 'Correo o contraseña incorrectos.',
    'err_auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
    'err_auth/weak-password': 'La contraseña debe tener mínimo 6 caracteres.',
    'err_auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
    'err_auth/network-request-failed': 'Sin conexión a internet.',
    'err_auth/operation-not-allowed': 'Este método de entrada no está activado en Firebase.',
    'err_auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase (Authentication → Settings → Authorized domains).',
    'err_auth/popup-closed-by-user': 'Se cerró la ventana de Google.',
    err_general: 'Algo salió mal. Intenta de nuevo.',

    navInicio: 'Inicio',
    navMovimientos: 'Movimientos',
    navConfig: 'Ajustes',
    salir: 'Cerrar sesión',
    enLinea: 'En línea',
    sinConexion: 'Sin conexión',

    avisoCorteTitulo: 'Falta la fecha de corte.',
    avisoCorteTexto: 'Ponla en Ajustes para calcular el interés del ciclo exacto. Mientras tanto se usa un cálculo aproximado de un mes.',
    btnPonerCorte: 'Poner fecha de corte',

    saldoActual: 'Saldo actual',
    disponible: 'Disponible',
    interesCiclo: 'Interés estimado del ciclo',
    proximoCorte: 'Próximo corte',
    porDia: '{x} por día',
    aprox1Mes: 'Aprox. 1 mes',
    esHoy: 'Es hoy',
    faltanDias: 'Faltan {n} días',
    faltaDia: 'Falta 1 día',
    sinCorte: 'Sin fecha de corte',
    creditoUsado: 'Crédito usado',
    deLimite: '{a} de {b}',

    agregarMov: 'Agregar movimiento',
    gasto: 'Gasto',
    pago: 'Pago',
    fecha: 'Fecha',
    cantidad: 'Cantidad ($)',
    categoria: 'Categoría',
    descripcion: 'Descripción',
    descPh: 'Ej. Gasolina Shell',
    guardar: 'Guardar',
    gastoGuardado: 'Gasto guardado',
    pagoGuardado: 'Pago guardado',
    cantidadInvalida: 'Escribe una cantidad válida',
    errorGuardar: 'No se pudo guardar. Revisa tu conexión.',

    planPago: 'Plan de pago',
    cuantoPagar: '¿Cuánto vas a pagar? ($)',
    planNota: 'El cálculo supone que no haces más gastos; cada gasto nuevo actualiza los números. Si pagas el total del estado de cuenta antes de la fecha límite, normalmente el banco no cobra interés.',
    saldoAlCorte: 'Saldo al corte ({f})',
    saldoHoy: 'Saldo actual',
    interesEstimado: 'Interés estimado',
    totalEstado: 'Total del estado de cuenta',
    fechaLimite: 'Fecha límite de pago (aprox.)',
    tuPago: 'Tu pago',
    teQueda: 'Te queda para el siguiente mes',
    interesSiguiente: 'Interés aprox. del siguiente mes',
    msgNoDebes: 'No debes nada por ahora.',
    msgEscribePago: 'Escribe cuánto piensas pagar para ver lo que te queda.',
    msgLiquidas: 'Con este pago liquidas todo el saldo.',

    porCategoria: 'Por categoría',
    cicloActual: 'Ciclo actual: {a} – {b}',
    esteMes: 'Este mes: {a} – {b}',
    sinGastos: 'Sin gastos en este periodo.',
    totalGastado: 'Total gastado',

    recientes: 'Movimientos recientes',
    verTodos: 'Ver todos',
    sinMovs: 'Todavía no hay movimientos.',
    sinResultados: 'No hay movimientos con estos filtros.',
    buscar: 'Buscar…',
    todasCat: 'Todas las categorías',
    todosMeses: 'Todos los meses',
    totalGastos: 'Gastos',
    totalPagos: 'Pagos',
    monto: 'Monto',
    borrarConfirm: '¿Borrar este movimiento?',
    movBorrado: 'Movimiento borrado',

    cfgTarjeta: 'Tarjeta',
    apr: 'Interés anual (APR %)',
    limite: 'Límite de crédito ($)',
    fechaCorte: 'Fecha de corte (de cualquier estado de cuenta)',
    fechaPago: 'Fecha límite de pago (opcional)',
    saldoInicial: 'Saldo inicial ($) — lo que ya debías antes de empezar a anotar',
    guardarConfig: 'Guardar configuración',
    configGuardada: 'Configuración guardada',
    pagoDespuesCorte: 'La fecha de pago debe ser después del corte',

    cfgCuenta: 'Mi cuenta',
    idiomaLabel: 'Idioma',
    btnGuardarNombre: 'Guardar nombre',
    nombreGuardado: 'Nombre guardado',

    respaldo: 'Respaldo',
    respaldoNota: 'Tus datos se guardan en la nube y se ven en todos tus aparatos. Si quieres, también puedes descargar una copia.',
    exportar: 'Exportar',
    importar: 'Importar',
    borrarTodo: 'Borrar todo',
    importarConfirm: 'Esto reemplaza todos tus datos con los del archivo. ¿Continuar?',
    importados: 'Datos importados',
    archivoInvalido: 'El archivo no es válido',
    borrarTodo1: '¿Borrar TODOS los gastos, pagos y la configuración?',
    borrarTodo2: 'No se puede deshacer. ¿Seguro?',
    todoBorrado: 'Todo borrado',
    respaldoDescargado: 'Respaldo descargado',

    migrarConfirm: 'Encontré datos guardados en este aparato ({n} movimientos). ¿Quieres subirlos a tu cuenta?',
    migrados: 'Datos subidos a tu cuenta',

    pideAcceso: '¿No tienes cuenta? Pídele acceso al administrador.',
    noAutorizado: 'Tu cuenta no está autorizada. Pídele acceso al administrador.',
    accesoQuitado: 'Tu acceso fue desactivado. Habla con el administrador.',
    navAdmin: 'Clientes',
    adminNuevo: 'Crear cuenta de cliente',
    passTemporal: 'Contraseña temporal',
    generar: 'Generar',
    rol: 'Tipo de cuenta',
    rolUsuario: 'Cliente',
    rolAdmin: 'Administrador',
    btnCrearCliente: 'Crear cuenta',
    adminNota: 'Dale al cliente su correo y su contraseña temporal. Después él puede cambiarla con "¿Olvidaste tu contraseña?" o con el botón "Enviar enlace". Tú solo ves esta lista, nunca los gastos de tus clientes.',
    adminLista: 'Cuentas autorizadas',
    sinUsuarios: 'Todavía no hay cuentas.',
    estadoActivo: 'Activo',
    estadoSinAcceso: 'Sin acceso',
    tu: 'Tú',
    quitarAcceso: 'Quitar acceso',
    darAcceso: 'Dar acceso',
    enviarEnlace: 'Enviar enlace de contraseña',
    eliminar: 'Eliminar',
    cuentaCreada: 'Cuenta creada',
    cuentaYaExistia: 'Esa cuenta ya existía; ahora está autorizada con su contraseña actual',
    datosParaCliente: 'Cuenta creada. Datos para el cliente:\n\nCorreo: {c}\nContraseña: {p}',
    confirmQuitar: '¿Quitarle el acceso a {c}? Sus datos no se borran.',
    accesoQuitadoOk: 'Acceso quitado',
    accesoDadoOk: 'Acceso activado',
    enlaceEnviadoA: 'Enlace enviado a {c}',
    confirmEliminar: '¿Eliminar a {c} de la lista? Ya no podrá entrar. Sus datos no se borran.',
    eliminadoOk: 'Eliminado de la lista',

    actTitulo: 'Hay una nueva versión',
    actTexto: 'Se agregaron mejoras a la app. Actualiza para seguir usándola; tus datos no se pierden.',
    actBoton: 'Actualizar ahora',

    cat_comida: 'Comida',
    cat_gasolina: 'Gasolina',
    cat_electronicos: 'Electrónicos',
    cat_licores: 'Licores',
    cat_seven: '7-Eleven',
    cat_otros: 'Otros',
    cat_intereses: 'Intereses cobrados'
  },

  en: {
    appNombre: 'My Card',
    loginLema: 'Track your purchases, payments and credit card interest, on your phone or your computer.',
    feat1: 'Log purchases by category',
    feat2: 'See the interest for each cycle',
    feat3: 'Plan how much to pay each month',
    feat4: 'Your data secure and on all your devices',

    entrarTitulo: 'Welcome back',
    entrarSub: 'Sign in to see your card',
    correo: 'Email',
    contrasena: 'Password',
    olvide: 'Forgot your password?',
    btnEntrar: 'Sign in',
    o: 'or',
    btnGoogle: 'Continue with Google',
    noCuenta: "Don't have an account?",
    crearCuenta: 'Create account',
    registroTitulo: 'Create your account',
    registroSub: 'It only takes a minute',
    nombre: 'Name',
    confirmar: 'Confirm password',
    passMin: 'At least 6 characters',
    btnRegistrar: 'Create account',
    yaCuenta: 'Already have an account?',
    entrarLink: 'Sign in',
    olvidoTitulo: 'Reset your password',
    olvidoSub: "We'll email you a link to create a new one.",
    btnEnviarEnlace: 'Send link',
    volverEntrar: '← Back to sign in',
    enlaceEnviado: 'Done. Check your email (and your spam folder).',
    passNoCoinciden: "Passwords don't match.",
    faltanCampos: 'Please fill in all fields.',

    'err_auth/invalid-email': 'That email is not valid.',
    'err_auth/user-not-found': 'Wrong email or password.',
    'err_auth/wrong-password': 'Wrong email or password.',
    'err_auth/invalid-credential': 'Wrong email or password.',
    'err_auth/invalid-login-credentials': 'Wrong email or password.',
    'err_auth/email-already-in-use': 'An account with that email already exists.',
    'err_auth/weak-password': 'Password must be at least 6 characters.',
    'err_auth/too-many-requests': 'Too many attempts. Wait a few minutes.',
    'err_auth/network-request-failed': 'No internet connection.',
    'err_auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase.',
    'err_auth/unauthorized-domain': 'This domain is not authorized in Firebase (Authentication → Settings → Authorized domains).',
    'err_auth/popup-closed-by-user': 'The Google window was closed.',
    err_general: 'Something went wrong. Please try again.',

    navInicio: 'Home',
    navMovimientos: 'Transactions',
    navConfig: 'Settings',
    salir: 'Sign out',
    enLinea: 'Online',
    sinConexion: 'Offline',

    avisoCorteTitulo: 'Closing date missing.',
    avisoCorteTexto: 'Add it in Settings to get the exact interest for the cycle. Until then an approximate one-month estimate is used.',
    btnPonerCorte: 'Add closing date',

    saldoActual: 'Current balance',
    disponible: 'Available',
    interesCiclo: 'Estimated interest this cycle',
    proximoCorte: 'Next closing date',
    porDia: '{x} per day',
    aprox1Mes: 'Approx. 1 month',
    esHoy: 'Today',
    faltanDias: '{n} days left',
    faltaDia: '1 day left',
    sinCorte: 'No closing date',
    creditoUsado: 'Credit used',
    deLimite: '{a} of {b}',

    agregarMov: 'Add transaction',
    gasto: 'Purchase',
    pago: 'Payment',
    fecha: 'Date',
    cantidad: 'Amount ($)',
    categoria: 'Category',
    descripcion: 'Description',
    descPh: 'e.g. Shell gas',
    guardar: 'Save',
    gastoGuardado: 'Purchase saved',
    pagoGuardado: 'Payment saved',
    cantidadInvalida: 'Enter a valid amount',
    errorGuardar: "Couldn't save. Check your connection.",

    planPago: 'Payment plan',
    cuantoPagar: 'How much will you pay? ($)',
    planNota: 'This assumes no more purchases; each new purchase updates the numbers. If you pay the full statement balance by the due date, the bank usually charges no interest.',
    saldoAlCorte: 'Balance at closing ({f})',
    saldoHoy: 'Current balance',
    interesEstimado: 'Estimated interest',
    totalEstado: 'Statement total',
    fechaLimite: 'Payment due date (approx.)',
    tuPago: 'Your payment',
    teQueda: 'Left for next month',
    interesSiguiente: 'Approx. interest next month',
    msgNoDebes: "You don't owe anything right now.",
    msgEscribePago: 'Enter how much you plan to pay to see what is left.',
    msgLiquidas: 'This payment pays off the full balance.',

    porCategoria: 'By category',
    cicloActual: 'Current cycle: {a} – {b}',
    esteMes: 'This month: {a} – {b}',
    sinGastos: 'No purchases in this period.',
    totalGastado: 'Total spent',

    recientes: 'Recent transactions',
    verTodos: 'See all',
    sinMovs: 'No transactions yet.',
    sinResultados: 'No transactions match these filters.',
    buscar: 'Search…',
    todasCat: 'All categories',
    todosMeses: 'All months',
    totalGastos: 'Purchases',
    totalPagos: 'Payments',
    monto: 'Amount',
    borrarConfirm: 'Delete this transaction?',
    movBorrado: 'Transaction deleted',

    cfgTarjeta: 'Card',
    apr: 'Annual interest (APR %)',
    limite: 'Credit limit ($)',
    fechaCorte: 'Closing date (from any statement)',
    fechaPago: 'Payment due date (optional)',
    saldoInicial: 'Starting balance ($) — what you owed before you started tracking',
    guardarConfig: 'Save settings',
    configGuardada: 'Settings saved',
    pagoDespuesCorte: 'The due date must be after the closing date',

    cfgCuenta: 'My account',
    idiomaLabel: 'Language',
    btnGuardarNombre: 'Save name',
    nombreGuardado: 'Name saved',

    respaldo: 'Backup',
    respaldoNota: 'Your data is stored in the cloud and shows on all your devices. You can also download a copy.',
    exportar: 'Export',
    importar: 'Import',
    borrarTodo: 'Delete everything',
    importarConfirm: 'This replaces all your data with the file. Continue?',
    importados: 'Data imported',
    archivoInvalido: 'The file is not valid',
    borrarTodo1: 'Delete ALL purchases, payments and settings?',
    borrarTodo2: 'This cannot be undone. Are you sure?',
    todoBorrado: 'Everything deleted',
    respaldoDescargado: 'Backup downloaded',

    migrarConfirm: 'Found data saved on this device ({n} transactions). Upload it to your account?',
    migrados: 'Data uploaded to your account',

    pideAcceso: "Don't have an account? Ask the administrator for access.",
    noAutorizado: 'Your account is not authorized. Ask the administrator for access.',
    accesoQuitado: 'Your access was turned off. Talk to the administrator.',
    navAdmin: 'Clients',
    adminNuevo: 'Create a client account',
    passTemporal: 'Temporary password',
    generar: 'Generate',
    rol: 'Account type',
    rolUsuario: 'Client',
    rolAdmin: 'Administrator',
    btnCrearCliente: 'Create account',
    adminNota: 'Give the client their email and temporary password. They can change it later with "Forgot your password?" or the "Send link" button. You only see this list, never your clients\' purchases.',
    adminLista: 'Authorized accounts',
    sinUsuarios: 'No accounts yet.',
    estadoActivo: 'Active',
    estadoSinAcceso: 'No access',
    tu: 'You',
    quitarAcceso: 'Remove access',
    darAcceso: 'Give access',
    enviarEnlace: 'Send password link',
    eliminar: 'Delete',
    cuentaCreada: 'Account created',
    cuentaYaExistia: 'That account already existed; it is now authorized with its current password',
    datosParaCliente: 'Account created. Details for the client:\n\nEmail: {c}\nPassword: {p}',
    confirmQuitar: 'Remove access for {c}? Their data is not deleted.',
    accesoQuitadoOk: 'Access removed',
    accesoDadoOk: 'Access turned on',
    enlaceEnviadoA: 'Link sent to {c}',
    confirmEliminar: 'Remove {c} from the list? They will no longer be able to sign in. Their data is not deleted.',
    eliminadoOk: 'Removed from the list',

    actTitulo: 'A new version is available',
    actTexto: 'The app has been improved. Update to keep using it; your data is safe.',
    actBoton: 'Update now',

    cat_comida: 'Food',
    cat_gasolina: 'Gas',
    cat_electronicos: 'Electronics',
    cat_licores: 'Liquor',
    cat_seven: '7-Eleven',
    cat_otros: 'Other',
    cat_intereses: 'Interest charged'
  }
};

const CLAVE_IDIOMA = 'tarjeta_idioma';
let idioma = localStorage.getItem(CLAVE_IDIOMA) || 'es';

function t(clave, vars) {
  let s = (TEXTOS[idioma] && TEXTOS[idioma][clave]);
  if (s === undefined) s = TEXTOS.es[clave];
  if (s === undefined) s = clave;
  if (vars) {
    for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  }
  return s;
}

function localeFechas() {
  return idioma === 'es' ? 'es-MX' : 'en-US';
}

function aplicarIdioma() {
  document.documentElement.lang = idioma;
  document.title = t('appNombre');
  document.querySelectorAll('[data-i18n]').forEach(el => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  // El botón muestra el idioma al que vas a cambiar
  document.querySelectorAll('.idioma-txt').forEach(el => {
    el.textContent = idioma === 'es' ? 'EN' : 'ES';
  });
  document.querySelectorAll('[data-idioma]').forEach(b => {
    b.classList.toggle('activo', b.dataset.idioma === idioma);
  });
  if (typeof auth !== 'undefined') auth.languageCode = idioma;
}

function ponerIdioma(nuevo) {
  idioma = nuevo === 'en' ? 'en' : 'es';
  localStorage.setItem(CLAVE_IDIOMA, idioma);
  aplicarIdioma();
}

function cambiarIdioma() {
  ponerIdioma(idioma === 'es' ? 'en' : 'es');
}