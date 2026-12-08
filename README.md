# Allan Madriz — portfolio de drones

Sitio estático (HTML + CSS + JS, sin dependencias ni compilación). Estética de cámara de rollo:
blanco y negro, grano, rayones, interferencia y cuenta regresiva de proyector.

## Estructura
- `index.html` — inicio: identidad, rollos (proyectos), sobre mí, contacto.
- `iglesias.html` + `js/iglesias.js` — Vuelo Nº 01: iglesia 3D en un parque; adentro, una vitrina por templo.
- `js/data.js` — **todo el contenido** (textos, redes, proyectos, iglesias).
- `css/base.css` + `js/common.js` — lo compartido (grano, glitch, nav, footer).
- `js/film.js` — dibujos de rollos y tiras de película para decorar.

## Entrada: despegue
Al entrar (una vez por sesión del navegador) aparece el dron sobre su plataforma con el HUD de vuelo.
La animación corre sola: se arman los motores, giran las hélices, despega, atraviesa las nubes y aparece
la página (unos 4 s). "Saltar" o un toque en cualquier parte la omite. El suelo es `fotoDespegue` en `js/data.js`.
Para verla de nuevo, abrí el sitio en una pestaña nueva.

El contacto es solo por redes (`redes` en `js/data.js`); los botones "Sugerir" de los rollos abren la primera red.

## Agregar contenido
- **Iglesia nueva:** copiá un bloque en `iglesias` dentro de `js/data.js`. Aparece sola como vitrina nueva;
  `video`/`youtube`, `fotos` y `maqueta` (estilo de la miniatura) son opcionales.
- **Video de YouTube:** `youtube: "ABC123"` (de `youtube.com/watch?v=ABC123`). La portada sale sola.
- **Video propio:** `video: "assets/videos/archivo.mp4"`. **Portada propia:** `portada: "assets/img/archivo.jpg"`.
- **Inicio (dron 3D):** `js/drone3d.js` dibuja el dron con three.js y lo mueve con el scroll. Para usar un modelo real, poné un `.glb` con licencia en `assets/3d/` y su ruta en `modelo3d` (`js/data.js`).
- **Showreel:** `showreel` en `js/data.js` (`assets/videos/showreel.mp4`). Al hacer scroll las barras de cine pasan de 16:9 a 2.39:1.
- **Revelados:** lista `galeria` (al abrir una foto se revela a color) en `js/data.js`; fotos en `assets/img/aereas/`. `marcada: true` la encierra en rojo. Esas mismas fotos se usan en las copias sueltas.
- **Proyección:** lista `proyeccion` en `js/data.js`; clips en `assets/videos/`.
- Fotos y videos se muestran en blanco y negro automáticamente.

## Preparar un clip nuevo (ffmpeg)
Recorte de 8 s, sin audio, blanco y negro, ~1–2 MB, más su portada:

```powershell
ffmpeg -ss 12 -t 8 -i "G:\DCIM\DJI_001\VIDEO.MP4" -an -vf "scale=960:-2,fps=30,hue=s=0" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart assets/videos/nombre.mp4
ffmpeg -ss 1 -i assets/videos/nombre.mp4 -frames:v 1 -q:v 5 assets/videos/nombre.jpg
```
El showreel usa 5 s de cada clip a 1280×720, unidos con fundidos.

## Vuelos (proyectos)
| Vuelo | Página | Estética | Datos en `data.js` |
|---|---|---|---|
| Nº 01 | `iglesias.html` | cine limpio, iglesia 3D (three.js) | `iglesias` |
| Nº 02 | `volcanes.html` | tropical volcánica | `volcanes` |
`js/rollo.js` es el motor de Volcanes (y de vuelos nuevos): animación de apertura (el dron vuela una ruta sobre un mapa topográfico
y aterriza en el marcador del rollo; las coordenadas son `coords` en `window.ROLLO` y el color de las
curvas de nivel es `--ri-tint` en el CSS de cada rollo), estadísticas,
filtros, tarjetas y visor de video. Cada página solo define `window.ROLLO` y su decoración propia.

### Vuelo nuevo
1. Agregalo en `proyectos` con `pagina` y `clave`, y creá su lista de lugares con esa clave.
2. Copiá una página de rollo, cambiá `window.ROLLO`, y dale su CSS (`css/nombre.css`) y decoración (`js/nombre.js`).

Los textos de las iglesias son de ejemplo: revisalos antes de publicar.

## Publicar gratis
GitHub Pages, Netlify o Cloudflare Pages. Para videos largos conviene YouTube.
