# Modo Oscuro Propio

Extensión mínima para Brave/Chrome que pone en modo oscuro **solo las webs que tú elijas**, invirtiendo los colores (se mantiene el contraste; fotos y vídeos se ven normales).

## Privacidad
- Al instalarla **no tiene acceso a ninguna web**.
- Cuando pulsas "Añadir esta web", Brave te pide permiso **solo para esa web**. Al quitarla de la lista (✕), el permiso se devuelve.
- No se conecta a internet. Solo guarda la lista de webs, en tu navegador.
- Todo el código: `background.js`, `content.js`, `popup.html/js/css` (comentados).

## Instalar en Brave
1. Abre `brave://extensions`.
2. Activa **Modo de desarrollador** (arriba a la derecha).
3. Pulsa **Cargar descomprimida** y elige esta carpeta (`modo-oscuro`).
4. Fija el icono en la barra (pieza de puzle → chincheta) para tenerlo a mano.

## Uso
- Estás en una web → icono de la extensión → **Añadir esta web** → acepta el permiso. Se pone oscura al momento.
- En **Mis webs** tienes cada web con su **interruptor** (apagar/encender al momento) y una **✕** para quitarla del todo.
- Ojo: va por nombre exacto de web. `www.ejemplo.com` y `ejemplo.com` cuentan como webs distintas.

## Actualizar tras un cambio
En `brave://extensions`, pulsa el icono ↻ de la extensión y recarga la web.

## Limitaciones conocidas
- Imágenes puestas como *fondo* por CSS (no como foto normal) salen invertidas.
- Webs que ya tienen su propio modo oscuro: mejor usar el suyo y apagar el interruptor.
