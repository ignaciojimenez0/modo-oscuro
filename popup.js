// Menú que sale al pulsar el icono de la extensión.

const secActual = document.getElementById("actual");
const lista = document.getElementById("lista");
const vacia = document.getElementById("vacia");

let hostActual = null;

function patronDe(host) {
  return `*://${host}/*`;
}

async function leerSitios() {
  const { sitios = {} } = await chrome.storage.local.get("sitios");
  return sitios;
}

// Web de la pestaña actual (solo http/https; no sirve en brave://, etc.)
async function obtenerHostActual() {
  const [pestana] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const url = new URL(pestana.url);
    if (url.protocol === "http:" || url.protocol === "https:") return url.hostname;
  } catch {}
  return null;
}

function crearInterruptor(encendido, alCambiar) {
  const label = document.createElement("label");
  label.className = "interruptor";
  label.title = "Encender / apagar en esta web";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = encendido;
  input.addEventListener("change", () => alCambiar(input.checked));
  label.append(input, document.createElement("span"));
  return label;
}

async function cambiar(host, encendido) {
  const sitios = await leerSitios();
  if (!(host in sitios)) return;
  sitios[host] = encendido;
  await chrome.storage.local.set({ sitios });
}

async function quitar(host) {
  // Devuelve el permiso de esa web; el fondo la borra de la lista al enterarse.
  await chrome.permissions.remove({ origins: [patronDe(host)] }).catch(() => {});
  // Por si acaso, la borramos también aquí.
  const sitios = await leerSitios();
  delete sitios[host];
  await chrome.storage.local.set({ sitios });
}

// Muestra un aviso en rojo dentro del menú (para no fallar en silencio).
function mostrarError(texto) {
  let p = document.getElementById("error");
  if (!p) {
    p = document.createElement("p");
    p.id = "error";
    p.className = "error";
    secActual.after(p);
  }
  p.textContent = texto;
}

async function anadir(host) {
  // Brave pedirá permiso SOLO para esta web.
  let concedido;
  try {
    concedido = await chrome.permissions.request({ origins: [patronDe(host)] });
  } catch (e) {
    mostrarError("No se pudo pedir permiso: " + e.message);
    return;
  }
  if (!concedido) {
    mostrarError("Permiso no concedido.");
    return;
  }
  const sitios = await leerSitios();
  if (!(host in sitios)) {
    sitios[host] = true;
    await chrome.storage.local.set({ sitios });
  }
}

async function pintar() {
  const sitios = await leerSitios();

  // --- Web actual ---
  secActual.textContent = "";
  if (!hostActual) {
    const p = document.createElement("p");
    p.className = "nota";
    p.textContent = "Esta página no admite modo oscuro.";
    secActual.append(p);
  } else {
    const nombre = document.createElement("div");
    nombre.className = "host-actual";
    nombre.textContent = hostActual;
    secActual.append(nombre);

    if (hostActual in sitios) {
      const p = document.createElement("p");
      p.className = "nota";
      p.textContent = "Ya está en tu lista (abajo).";
      secActual.append(p);
    } else {
      const boton = document.createElement("button");
      boton.className = "anadir";
      boton.textContent = "Añadir esta web";
      boton.addEventListener("click", () => anadir(hostActual));
      secActual.append(boton);
    }
  }

  // --- Lista de webs ---
  lista.textContent = "";
  const hosts = Object.keys(sitios).sort();
  vacia.hidden = hosts.length > 0;

  for (const host of hosts) {
    const li = document.createElement("li");
    if (host === hostActual) li.classList.add("es-actual");

    const nombre = document.createElement("span");
    nombre.className = "host";
    nombre.textContent = host;

    const botonQuitar = document.createElement("button");
    botonQuitar.className = "quitar";
    botonQuitar.textContent = "✕";
    botonQuitar.title = "Quitar de la lista (y retirar el permiso)";
    botonQuitar.addEventListener("click", () => quitar(host));

    li.append(nombre, crearInterruptor(sitios[host], (v) => cambiar(host, v)), botonQuitar);
    lista.append(li);
  }
}

// Repintar si la lista cambia (por ejemplo, justo después de dar permiso).
chrome.storage.onChanged.addListener((cambios, zona) => {
  if (zona === "local" && cambios.sitios) pintar();
});

(async () => {
  hostActual = await obtenerHostActual();
  pintar();
})();
