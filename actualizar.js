// actualizar.js — Instalar como app y avisar cuando hay una versión nueva
//
// Cómo funciona:
//   - Al abrir, la app lee version.json y recuerda ese número.
//   - Cada 5 minutos, y cada vez que regresas a la app, lo vuelve a leer.
//   - Si el número cambió, aparece una pantalla que no deja seguir
//     hasta que le das "Actualizar ahora".
//
// Cada vez que subas cambios, solo sube el número en version.json (ej. 1.0.0 → 1.0.1).

let versionCargada = null;
let avisoMostrado = false;

async function leerVersion() {
  try {
    const resp = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!resp.ok) return null;
    const d = await resp.json();
    return d && d.version ? String(d.version) : null;
  } catch (e) {
    return null;   // sin internet: no pasa nada
  }
}

async function revisarActualizacion() {
  if (avisoMostrado) return;
  const v = await leerVersion();
  if (!v) return;
  if (versionCargada === null) {
    versionCargada = v;
    const el = document.getElementById('versionApp');
    if (el) el.textContent = 'v' + v;
    return;
  }
  if (v !== versionCargada) mostrarAvisoActualizacion(v);
}

function mostrarAvisoActualizacion(v) {
  avisoMostrado = true;
  document.getElementById('nuevaVersion').textContent = 'v' + v;
  document.getElementById('avisoActualizacion').classList.remove('oculto');
  document.activeElement && document.activeElement.blur();
}

async function actualizarAhora() {
  const boton = document.getElementById('btnActualizar');
  boton.disabled = true;
  boton.classList.add('cargando');
  try {
    // Borra las copias guardadas para traer todo nuevo
    if (window.caches) {
      const nombres = await caches.keys();
      await Promise.all(nombres.map(n => caches.delete(n)));
    }
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) await reg.update();
    }
  } catch (e) {}
  // Recarga la app con la versión nueva
  const url = new URL(location.href);
  url.searchParams.set('v', Date.now());
  location.replace(url.toString());
}

function iniciarActualizaciones() {
  // Registrar el service worker (necesario para instalar la app)
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  document.getElementById('btnActualizar').addEventListener('click', actualizarAhora);

  revisarActualizacion();
  setInterval(revisarActualizacion, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') revisarActualizacion();
  });
  window.addEventListener('online', revisarActualizacion);

  // Quita el ?v= de la dirección después de actualizar
  if (location.search.includes('v=')) {
    const url = new URL(location.href);
    url.searchParams.delete('v');
    history.replaceState(null, '', url.toString());
  }
}

document.addEventListener('DOMContentLoaded', iniciarActualizaciones);