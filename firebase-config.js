// firebase-config.js — Conexión con Firebase

const firebaseConfig = {
  apiKey: "AIzaSyD3Z5I3CXxrb0YG7KuIG6eTtGr9gznrrCY",
  authDomain: "credit-card-10228.firebaseapp.com",
  projectId: "credit-card-10228",
  storageBucket: "credit-card-10228.firebasestorage.app",
  messagingSenderId: "255739611517",
  appId: "1:255739611517:web:4afd397a28b56fea412414"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

// Guarda una copia en el aparato para que funcione aunque se vaya el internet
// (cuando regresa la conexión, sube los cambios solo).
db.enablePersistence({ synchronizeTabs: true }).catch(() => {});