// Proceso de fondo de la extensión.
//
// Los datos se guardan así en chrome.storage.local:
//   { sitios: { "www.ejemplo.com": true, "otra.web.es": false, ... } }
//   true  = modo oscuro encendido en esa web
//   false = en la lista, pero apagado de momento
//
// Su trabajo:
//  1. Mantener registrado content.js SOLO en las webs encendidas.
//  2. Cuando das permiso a una web nueva, apuntarla en la lista.
//  3. Cuando enciendes una web, aplicarla ya en las pestañas abiertas.

const ID_SCRIPT = "modo-oscuro";

// "*://www.ejemplo.com/*"  ->  "www.ejemplo.com"
function hostDe(patron) {
  const m = /^[^:]+:\/\/([^/]+)\//.exec(patron);
  return m ? m[1] : null;
}

function patronDe(host) {
  return `*://${host}/*`;
}

async function leerSitios() {
  const { sitios = {} } = await chrome.storage.local.get("sitios");
  return sitios;
}

// Registra content.js en las webs encendidas (y con permiso concedido).
async function registrarScripts() {
  const sitios = await leerSitios();
  const patrones = [];
  for (const [host, encendido] of Object.entries(sitios)) {
    if (!encendido) continue;
    const tienePermiso = await chrome.permissions.contains({ origins: [patronDe(host)] });
    if (tienePermiso) patrones.push(patronDe(host));
  }

  const ya = await chrome.scripting.getRegisteredContentScripts({ ids: [ID_SCRIPT] });
  if (ya.length) await chrome.scripting.unregisterContentScripts({ ids: [ID_SCRIPT] });

  if (patrones.length === 0) return;
  await chrome.scripting.registerContentScripts([{
    id: ID_SCRIPT,
    matches: patrones,
    js: ["content.js"],
    runAt: "document_start", // lo antes posible, para que no haya destello blanco
    allFrames: false
  }]);
}

// Pone las actualizaciones en fila para que no se pisen entre sí.
let cola = Promise.resolve();
function sincronizar() {
  cola = cola.then(registrarScripts).catch((e) => console.error("[Modo Oscuro]", e));
}

// Aplica el modo oscuro en las pestañas ya abiertas de una web.
async function inyectarEnPestanas(host) {
  const pestanas = await chrome.tabs.query({ url: patronDe(host) });
  for (const p of pestanas) {
    chrome.scripting.executeScript({ target: { tabId: p.id }, files: ["content.js"] })
      .catch(() => {}); // p. ej. pestaña cargando o página especial: no pasa nada
  }
}

chrome.runtime.onInstalled.addListener(sincronizar);
chrome.runtime.onStartup.addListener(sincronizar);

// Algo cambió en la lista (desde el menú).
chrome.storage.onChanged.addListener((cambios, zona) => {
  if (zona !== "local" || !cambios.sitios) return;
  sincronizar();
  const antes = cambios.sitios.oldValue || {};
  const ahora = cambios.sitios.newValue || {};
  for (const host of Object.keys(ahora)) {
    if (ahora[host] && !antes[host]) inyectarEnPestanas(host);
  }
  // Apagar no necesita nada aquí: content.js escucha el cambio y se quita solo.
});

// Has dado permiso a una web nueva -> se añade a la lista, encendida.
// (Se hace aquí y no en el menú porque el menú a veces se cierra al salir el aviso de permiso.)
chrome.permissions.onAdded.addListener(async ({ origins = [] }) => {
  const sitios = await leerSitios();
  let cambiado = false;
  for (const o of origins) {
    const h = hostDe(o);
    if (h && !h.includes("*") && !(h in sitios)) {
      sitios[h] = true;
      cambiado = true;
    }
  }
  if (cambiado) await chrome.storage.local.set({ sitios });
});

// Se retiró el permiso (desde el menú o desde los ajustes de Brave) -> fuera de la lista.
chrome.permissions.onRemoved.addListener(async ({ origins = [] }) => {
  const sitios = await leerSitios();
  let cambiado = false;
  for (const o of origins) {
    const h = hostDe(o);
    if (h && h in sitios) {
      delete sitios[h];
      cambiado = true;
    }
  }
  if (cambiado) await chrome.storage.local.set({ sitios });
});
