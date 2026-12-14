/*
  TODO EL CONTENIDO DEL SITIO SE EDITA AQUÍ.
  - Para agregar una iglesia: copiá un bloque de "iglesias" y cambiá los datos.
  - Video: "youtube" con el ID del video (lo que va después de v= en el link)
    o "video" con la ruta a un archivo local, ej: "assets/videos/orosi.mp4".
  - Portada: "portada": "assets/img/orosi.jpg". Vacío = portada genérica.
  - Fotos extra de una iglesia: "fotos": ["assets/img/orosi-1.jpg", ...] (se ven en su vitrina).
  - Maqueta de la vitrina (iglesia 3D): "maqueta": { tipo, color }. tipo: "colonial" (una torre),
    "dos-torres", "cupula" o "ruinas"; color: color de los muros, ej. "#b3352a". Vacío = colonial blanca.
  - En Naturaleza, fotos y videos se muestran en blanco y negro automáticamente.
*/
window.SITE = {
  nombre: "Allan Madriz",
  rollo: "AM 400", // el "rollo" de la marca: aparece en bordes de película y etiquetas

  // Dron 3D del inicio: vacío = dron modelado en código. Con un .glb propio, ej: "assets/3d/dron.glb"
  modelo3d: "",

  // Proyección: clips cortos (8 s, sin audio). Se eligen desde la tira debajo de la pantalla.
  proyeccion: [
    { src: "assets/videos/beneficio.mp4", poster: "assets/videos/beneficio.jpg", titulo: "Beneficio de café" },
    { src: "assets/videos/acantilado.mp4", poster: "assets/videos/acantilado.jpg", titulo: "Acantilado" },
    { src: "assets/videos/desembocadura.mp4", poster: "assets/videos/desembocadura.jpg", titulo: "Desembocadura" },
    { src: "assets/videos/luz-mar.mp4", poster: "assets/videos/luz-mar.jpg", titulo: "Luz sobre el mar" },
    { src: "assets/videos/montana.mp4", poster: "assets/videos/montana.jpg", titulo: "Montaña" },
    { src: "assets/videos/finca.mp4", poster: "assets/videos/finca.jpg", titulo: "Camino entre fincas" },
    { src: "assets/videos/olas.mp4", poster: "assets/videos/olas.jpg", titulo: "Olas contra la pared" }
  ],

  // Hoja de contacto: fotos sueltas del dron. "marcada" = encerrada en lápiz rojo.
  // Completá "lugar" con el sitio real de cada toma.
  galeria: [
    { src: "assets/img/aereas/aereo-0035.jpg", titulo: "Punta y desembocadura", lugar: "", marcada: true },
    { src: "assets/img/aereas/aereo-0004.jpg", titulo: "Cafetal", lugar: "" },
    { src: "assets/img/aereas/aereo-0071.jpg", titulo: "Luz sobre el mar", lugar: "", marcada: true },
    { src: "assets/img/aereas/aereo-0011.jpg", titulo: "Camino de lastre", lugar: "" },
    { src: "assets/img/aereas/aereo-0076.jpg", titulo: "Acantilado", lugar: "" },
    { src: "assets/img/aereas/aereo-0010.jpg", titulo: "Montaña", lugar: "" },
    { src: "assets/img/aereas/aereo-0067.jpg", titulo: "Olas", lugar: "" },
    { src: "assets/img/aereas/aereo-0003.jpg", titulo: "Entre cafetales", lugar: "", marcada: true },
    { src: "assets/img/aereas/aereo-0069.jpg", titulo: "Playa", lugar: "" },
    { src: "assets/img/aereas/aereo-0080.jpg", titulo: "Punta rocosa", lugar: "" },
    { src: "assets/img/aereas/aereo-0001.jpg", titulo: "Valle", lugar: "" },
    { src: "assets/img/aereas/aereo-0053.jpg", titulo: "Rompiente", lugar: "" }
  ],

  // Video de apertura del portfolio (videos.html), a color
  reel: { src: "assets/videos/reel.mp4", poster: "assets/videos/reel.jpg", titulo: "Reel · Costa Rica 2026" },

  // Blog personal (videos.html): agregá entradas así, la más nueva primero:
  // { titulo: "Mi primer vuelo", fecha: "Diciembre 2026", resumen: "Una línea.", texto: "Párrafo uno.\n\nPárrafo dos." }
  blog: [],

  sobreMi: [
    "Soy Allan Madriz. De día escribo software; el resto del tiempo vuelo un dron por Costa Rica.",
    "Este sitio es mi archivo personal: cada proyecto es un vuelo nuevo. El primero recorre las iglesias del país, grabando cada templo y contando un poco de su historia.",
    "Poco a poco se irán sumando más vuelos. Si tenés una idea, un lugar o un proyecto en mente, escribime."
  ],
  foto: "assets/img/allan.webp",
  fotoSobreMi: "assets/img/allan-sobre-mi.jpg",
  pieFoto: "Allan M. — rollo 01",

  redes: [
    { nombre: "Instagram", usuario: "@allanmadrizzu", url: "https://www.instagram.com/allanmadrizzu/" },
    { nombre: "TikTok", usuario: "@allanmadrizz", url: "https://www.tiktok.com/@allanmadrizz" },
    { nombre: "Facebook", usuario: "Allan Madriz", url: "https://www.facebook.com/allanalberto.madrizzuniga.1" }
  ],

  // Cada proyecto es un "vuelo". "pagina" es su sección propia con su estética.
  proyectos: [
    {
      titulo: "Iglesias de Costa Rica",
      estado: "En vuelo",
      descripcion: "Un recorrido aéreo por los templos de las siete provincias: arquitectura, pueblo e historia.",
      pagina: "iglesias.html",
      clave: "iglesias",
      portada: "assets/img/vuelos/iglesias.jpg"
    },
    {
      titulo: "Naturaleza",
      estado: "Preparando despegue",
      descripcion: "Volcanes, playas, bosque y montaña: una ruta en carro por la Costa Rica salvaje.",
      pagina: "naturaleza.html",
      clave: "volcanes",
      portada: "assets/img/vuelos/volcanes.jpg"
    },
    {
      titulo: "Sin título",
      estado: "En tierra",
      descripcion: "El próximo vuelo todavía está en planificación."
    }
  ],

  // Vuelo Naturaleza: la ruta 3D lleva a tres destinos, cada uno con su lista. Vacía = "Próximamente".
  // Cada lugar puede tener varios videos: videos: [{ titulo: "Cráter al amanecer", youtube: "ID" },
  //                                              { titulo: "Laguna", video: "assets/videos/poas.mp4" }]
  // Volcanes: cada uno es un cerro en el mirador 3D, de izquierda a derecha en este orden.
  //   forma: "cono" (como el Arenal), "ancho", "crater" (cráter grande) o "cordillera" (varias cimas).
  //   humo: true = echa fumarola. Alturas aproximadas: verificalas antes de publicar.
  volcanes: [
    { nombre: "Rincón de la Vieja", lugar: "Parque Nacional Rincón de la Vieja", provincia: "Guanacaste", altura: "1916 m",
      forma: "cordillera", humo: true, resumen: "Fumarolas, pailas de barro y bosque seco a sus pies.", texto: "", videos: [] },
    { nombre: "Miravalles", lugar: "Bagaces", provincia: "Guanacaste", altura: "2028 m",
      forma: "ancho", resumen: "El más alto de Guanacaste, rodeado de aguas termales.", texto: "", videos: [] },
    { nombre: "Tenorio", lugar: "Parque Nacional Volcán Tenorio", provincia: "Guanacaste", altura: "1916 m",
      forma: "ancho", resumen: "Bosque nuboso y el agua celeste del río que nace en sus faldas.", texto: "", videos: [] },
    { nombre: "Arenal", lugar: "La Fortuna", provincia: "Alajuela", altura: "1670 m",
      forma: "cono", resumen: "Su cono casi perfecto domina la llanura y el lago.", texto: "", videos: [] },
    { nombre: "Poás", lugar: "Parque Nacional Volcán Poás", provincia: "Alajuela", altura: "2708 m",
      forma: "crater", humo: true, resumen: "Un cráter enorme con una laguna ácida que cambia de color.", texto: "", videos: [] },
    { nombre: "Barva", lugar: "Parque Nacional Braulio Carrillo", provincia: "Heredia", altura: "2906 m",
      forma: "ancho", resumen: "Lagunas escondidas entre bosque nuboso.", texto: "", videos: [] },
    { nombre: "Irazú", lugar: "Parque Nacional Volcán Irazú", provincia: "Cartago", altura: "3432 m",
      forma: "crater", resumen: "El más alto del país, con cráteres grises sobre las nubes.", texto: "", videos: [] },
    { nombre: "Turrialba", lugar: "Parque Nacional Volcán Turrialba", provincia: "Cartago", altura: "3340 m",
      forma: "ancho", humo: true, resumen: "Despertó en la última década con columnas de ceniza.", texto: "", videos: [] }
  ],
  playas: [],
  bosque: [],

  // Textos de ejemplo: revisalos y reemplazalos con tu propia investigación.
  iglesias: [
    {
      nombre: "Basílica de Nuestra Señora de los Ángeles",
      lugar: "Cartago",
      provincia: "Cartago",
      maqueta: { tipo: "cupula", color: "#d9d6cf" },
      resumen: "Centro de la romería del 2 de agosto y hogar de La Negrita, patrona de Costa Rica.",
      texto: "Cada año miles de personas caminan hasta este templo. Desde el aire se aprecia su fachada blanca y la escala de la plaza que la rodea.",
      youtube: "", video: "", portada: "", fotos: []
    },
    {
      nombre: "Iglesia de San José de Orosi",
      lugar: "Orosi, Paraíso",
      provincia: "Cartago",
      maqueta: { tipo: "colonial", color: "#efe9dc" },
      resumen: "De la época colonial y todavía en uso, rodeada por el valle de Orosi.",
      texto: "Muros de adobe, techo de teja y un valle verde alrededor. Una de las iglesias más antiguas del país que sigue abierta.",
      youtube: "", video: "", portada: "", fotos: []
    },
    {
      nombre: "Ruinas de Santiago Apóstol",
      lugar: "Cartago centro",
      provincia: "Cartago",
      maqueta: { tipo: "ruinas", color: "#a39a8c" },
      resumen: "El templo que nunca se terminó; hoy un jardín entre muros de piedra.",
      texto: "Los terremotos marcaron su historia. Desde arriba se ve el contorno completo del templo y el jardín que ocupa su interior.",
      youtube: "", video: "", portada: "", fotos: []
    },
    {
      nombre: "Iglesia de Nuestra Señora de las Mercedes",
      lugar: "Grecia",
      provincia: "Alajuela",
      maqueta: { tipo: "dos-torres", color: "#a8322a" },
      resumen: "La famosa iglesia roja de metal, armada con láminas traídas de Europa.",
      texto: "Su color resalta entre los techos de Grecia. Una de las estructuras más curiosas del país.",
      youtube: "", video: "", portada: "", fotos: []
    },
    {
      nombre: "Catedral Metropolitana",
      lugar: "San José centro",
      provincia: "San José",
      maqueta: { tipo: "cupula", color: "#ece8de" },
      resumen: "Frente al Parque Central, la sede de la arquidiócesis de San José.",
      texto: "En medio del movimiento de la capital, su cúpula y columnas se ven distintas desde arriba.",
      youtube: "", video: "", portada: "", fotos: []
    },
    {
      nombre: "Iglesia Colonial de San Blas",
      lugar: "Nicoya",
      provincia: "Guanacaste",
      maqueta: { tipo: "colonial", color: "#f4f1ea" },
      resumen: "Templo colonial en el corazón de Nicoya, con muros blancos y techo de teja.",
      texto: "Sencilla y blanca, rodeada por el parque de Nicoya. Un pedazo de historia de la península.",
      youtube: "", video: "", portada: "", fotos: []
    }
  ]
};
