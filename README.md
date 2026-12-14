# Allan Madriz — portfolio de drones

Sitio estático (HTML + CSS + JS, sin dependencias ni compilación). Estética de cámara de rollo:
blanco y negro, grano, rayones, interferencia y cuenta regresiva de proyector.

## Estructura
- `index.html` — inicio: identidad, rollos (proyectos), sobre mí, contacto.
- `iglesias.html` + `js/iglesias.js` — Vuelo Nº 01: iglesia 3D en un parque; adentro, una vitrina por templo.
- `js/data.js` — **todo el contenido** (textos, redes, proyectos, iglesias).
- `css/base.css` + `js/common.js` — lo compartido (grano, glitch, nav, footer).
- `js/film.js` — dibujos de rollos y tiras de película para decorar.

## Entrada: la cabaña del bosque
Al entrar (una vez por sesión del navegador) se abre `cabana.html` a pantalla completa: un mundo 3D
(three.js) con la cabaña, el lago, Lily y el dron, con ciclo de día y noche. Empieza con una nota de bienvenida.
"Ver portfolio" la cierra y muestra el inicio. También se puede abrir sola desde "La cabaña" en el menú.
Para verla de nuevo como entrada, abrí el sitio en una pestaña nueva. Sigue en construcción.

El contacto es solo por redes (`redes` en `js/data.js`); los botones "Sugerir" de los rollos abren la primera red.

## Agregar contenido
- **Iglesia nueva:** copiá un bloque en `iglesias` dentro de `js/data.js`. Aparece sola como vitrina nueva;
  `video`/`youtube`, `fotos` y `maqueta` (estilo de la miniatura) son opcionales.
- **Video de YouTube:** `youtube: "ABC123"` (de `youtube.com/watch?v=ABC123`). La portada sale sola.
- **Video propio:** `video: "assets/videos/archivo.mp4"`. **Portada propia:** `portada: "assets/img/archivo.jpg"`.
- **Inicio (dron 3D):** `js/drone3d.js` dibuja el dron con three.js y lo mueve con el scroll. Para usar un modelo real, poné un `.glb` con licencia en `assets/3d/` y su ruta en `modelo3d` (`js/data.js`).
- **Vuelos (control 3D):** la foto de cada vuelo en la pantalla del control es `portada` dentro de `proyectos` (`js/data.js`).
- **Revelados:** lista `galeria` (al abrir una foto se revela a color) en `js/data.js`; fotos en `assets/img/aereas/`. `marcada: true` la encierra en rojo. Esas mismas fotos se usan en las copias sueltas.
- **Proyección:** lista `proyeccion` en `js/data.js`; clips en `assets/videos/`.
- Fotos y videos se muestran en blanco y negro automáticamente.

## Preparar un clip nuevo (ffmpeg)
Recorte de 8 s, sin audio, blanco y negro, ~1–2 MB, más su portada:

```powershell
ffmpeg -ss 12 -t 8 -i "G:\DCIM\DJI_001\VIDEO.MP4" -an -vf "scale=960:-2,fps=30,hue=s=0" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart assets/videos/nombre.mp4
ffmpeg -ss 1 -i assets/videos/nombre.mp4 -frames:v 1 -q:v 5 assets/videos/nombre.jpg
```

## Vuelos (proyectos)
| Vuelo | Página | Estética | Datos en `data.js` |
|---|---|---|---|
| Nº 01 | `iglesias.html` | cine limpio, iglesia 3D (three.js) | `iglesias` |
| Nº 02 | `naturaleza.html` | ruta 3D en carro (three.js) + destinos | `volcanes`, `playas`, `bosque` |

`naturaleza.html` abre con `js/ruta3d.js`: la pickup gris en el claro de la selva y el rótulo con los tres
destinos. Al elegir uno el carro arranca, se va por el camino de lastre y la página baja a esa sección.
Sin WebGL los destinos quedan como lista; con movimiento reducido salta directo.
Volcanes es un mirador 3D (`js/mirador3d.js`): la vista desde el asiento del chofer, con los volcanes de
`volcanes` en `data.js` (forma, humo, altura). Al elegir uno la vista gira hacia él y se abre su panel con
sus `videos`. Los índices y el panel (`js/naturaleza.js`) usan el mismo diseño que Iglesias (`base.css`).
Playas y Bosque y montaña muestran "Próximamente" hasta que su lista tenga entradas.

`js/rollo.js` es el motor para vuelos nuevos (hoy ninguna página lo usa): animación de apertura (el dron vuela una ruta sobre un mapa topográfico
y aterriza en el marcador del rollo; las coordenadas son `coords` en `window.ROLLO` y el color de las
curvas de nivel es `--ri-tint` en el CSS de cada rollo), estadísticas,
filtros, tarjetas y visor de video. Cada página solo define `window.ROLLO` y su decoración propia.

### Vuelo nuevo
1. Agregalo en `proyectos` con `pagina` y `clave`, y creá su lista de lugares con esa clave.
2. Creá su página con `window.ROLLO` y `js/rollo.js` (la vieja `volcanes.html` del historial de git sirve de modelo), y dale su CSS (`css/nombre.css`) y decoración (`js/nombre.js`).

Los textos de las iglesias son de ejemplo: revisalos antes de publicar.

## Publicar gratis
GitHub Pages, Netlify o Cloudflare Pages. Para videos largos conviene YouTube.
