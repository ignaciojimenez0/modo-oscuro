// Se ejecuta dentro de las webs de tu lista que estén encendidas.
// Mete un <style> que invierte los colores de toda la página y vuelve a
// invertir fotos y vídeos para que se vean normales.

(() => {
  // Evita cargarse dos veces en la misma pestaña.
  if (window.__modoOscuroPropio) return;
  window.__modoOscuroPropio = true;

  const host = location.hostname;

  const CSS = `
    html {
      filter: invert(1) hue-rotate(180deg) !important;
      background-color: #fff !important; /* si la web no tiene fondo, que el blanco se vuelva negro */
    }
    img, video, canvas, iframe, embed, object, svg image {
      filter: invert(1) hue-rotate(180deg) !important; /* deshacer la inversión en fotos y vídeos */
    }
  `;

  let estilo = null;

  function aplicar(encendido) {
    if (encendido && !estilo) {
      estilo = document.createElement("style");
      estilo.id = "modo-oscuro-propio";
      estilo.textContent = CSS;
      (document.head || document.documentElement).appendChild(estilo);
    } else if (!encendido && estilo) {
      estilo.remove();
      estilo = null;
    }
  }

  // Este script solo se carga en webs encendidas, así que se aplica ya
  // (sin esperar) para evitar el destello blanco. Luego se confirma.
  aplicar(true);
  chrome.storage.local.get("sitios").then(({ sitios = {} }) => {
    aplicar(sitios[host] === true);
  });

  // Encender/apagar al momento cuando tocas el interruptor del menú.
  chrome.storage.onChanged.addListener((cambios, zona) => {
    if (zona !== "local" || !cambios.sitios) return;
    const sitios = cambios.sitios.newValue || {};
    aplicar(sitios[host] === true);
  });
})();
