// Writes what Google reads from js/data.js: head tags (canonical, share card, who Allan is),
// plain-text summaries in index.html and videos.html, sitemap.xml and robots.txt.
// Run after editing js/data.js:  node tools/seo.mjs
import fs from "node:fs";
import vm from "node:vm";

// change this if the site moves to its own domain (for example https://allanmadriz.com)
const SITE_URL = "https://allanmadriz.pages.dev";

const root = new URL("..", import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const write = (f, s) => fs.writeFileSync(new URL(f, root), s);
const ctx = { window: {} }; vm.runInNewContext(read("js/data.js"), ctx);
const S = ctx.window.SITE;
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nl = (s) => s.replace(/\r\n/g, "\n");

// replaces what sits between <!-- seo:NAME --> and <!-- /seo:NAME --> (keeps the file's line endings)
function fill(file, name, html) {
  const raw = read(file), crlf = raw.includes("\r\n");
  let s = nl(raw);
  const a = `<!-- seo:${name} -->`, b = `<!-- /seo:${name} -->`, i = s.indexOf(a), j = s.indexOf(b);
  if (i < 0 || j < i) throw new Error(`${file}: missing ${a} … ${b}`);
  s = s.slice(0, i + a.length) + "\n" + html.replace(/^\n+|\s+$/g, "") + "\n" + s.slice(j);
  write(file, crlf ? s.replace(/\n/g, "\r\n") : s);
}

const person = {
  "@type": "Person", "@id": `${SITE_URL}/#allan`, name: S.nombre, url: `${SITE_URL}/`,
  image: `${SITE_URL}/${S.foto}`, description: "Videos y fotografía con dron de lugares de Costa Rica.",
  address: { "@type": "PostalAddress", addressCountry: "CR" },
  sameAs: (S.redes || []).map((r) => r.url),
};
function head({ path, title, description, type = "website", extra = [] }) {
  const url = `${SITE_URL}${path}`, img = `${SITE_URL}/assets/img/og.jpg`;
  const ld = { "@context": "https://schema.org", "@graph": [person, { "@type": "WebSite", "@id": `${SITE_URL}/#site`, url: `${SITE_URL}/`, name: S.nombre, inLanguage: "es", publisher: { "@id": person["@id"] } }, ...extra] };
  return `
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="${type}">
  <meta property="og:site_name" content="${esc(S.nombre)}">
  <meta property="og:locale" content="es_CR">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${img}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Toma con dron de la costa de Costa Rica con el nombre Allan Madriz">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)}">
  <meta name="twitter:description" content="${esc(description)}">
  <meta name="twitter:image" content="${img}">
  <script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}

const iglesias = S.iglesias || [], lugares = [...(S.volcanes || []), ...(S.playas || []), ...(S.bosque || [])];
const where = (it) => [it.lugar, it.provincia].filter((v, k, a) => v && a.indexOf(v) === k).join(", ");

// ---------- index.html ----------
const indexTitle = "Allan Madriz — Videos con dron de Costa Rica";
const indexDesc = "Videos y fotografía con dron de iglesias, volcanes y paisajes de Costa Rica, dentro de un mundo 3D: una cabaña en el bosque llena de secretos.";
fill("index.html", "head", head({ path: "/", title: indexTitle, description: indexDesc }));
fill("index.html", "summary", `
    <h1>${esc(S.nombre)}: videos con dron de Costa Rica</h1>
    <p>Este es mi sitio personal, un pasatiempo donde comparto videos y fotos con dron de lugares de Costa Rica que me parecen especiales, y un blog que va creciendo poco a poco.</p>
    <p>La entrada es un mundo 3D interactivo: una cabaña en el bosque donde vivo con Lily, mi gata; una iglesia antigua con una vitrina por cada templo que grabé; y una torre de guardabosques con binoculares que abren los videos de naturaleza.</p>
    <p><a href="videos.html">Ver el portfolio de videos y fotografía</a></p>
    <h2>Iglesias de Costa Rica</h2>
    <ul>
${iglesias.map((it) => `      <li><a href="videos.html#iglesias">${esc(it.nombre)}</a> (${esc(where(it))}): ${esc(it.resumen)}</li>`).join("\n")}
    </ul>
    <h2>Naturaleza: volcanes, playas y bosque</h2>
    <ul>
${lugares.map((it) => `      <li><a href="videos.html#naturaleza">${esc(it.nombre)}</a> (${esc(where(it))}): ${esc(it.resumen)}</li>`).join("\n")}
    </ul>
    <h2>Redes sociales</h2>
    <ul>
${(S.redes || []).map((r) => `      <li><a href="${esc(r.url)}" rel="me">${esc(r.nombre)}: ${esc(r.usuario)}</a></li>`).join("\n")}
    </ul>`);

// ---------- videos.html: the same lists videos.js draws, as plain text first ----------
const videosTitle = "Portfolio de videos con dron — Allan Madriz | Costa Rica";
const videosDesc = `Videos y fotografía con dron de Costa Rica: ${iglesias.length} iglesias, ${lugares.length} volcanes y paisajes, fotos aéreas, blog personal y contacto.`;
fill("videos.html", "head", head({ path: "/videos", title: videosTitle, description: videosDesc, extra: [{ "@type": "CollectionPage", url: `${SITE_URL}/videos`, name: videosTitle, about: { "@id": person["@id"] }, inLanguage: "es" }] }));
const cell = (cat, it) => `<article class="cell"><div class="cell__meta"><span>${esc(cat)}</span></div><h3 class="cell__title">${esc(it.nombre)}</h3><p class="cell__text">${esc([where(it), it.resumen].filter(Boolean).join(" — "))}</p></article>`;
fill("videos.html", "iglesias", iglesias.map((it) => cell(it.provincia || "Iglesia", it)).join("\n"));
fill("videos.html", "naturaleza", lugares.map((it) => cell(it.provincia || "Naturaleza", it)).join("\n"));
fill("videos.html", "redes", (S.redes || []).map((r) => `<a class="row" href="${esc(r.url)}" rel="me"><strong>${esc(r.nombre)}</strong> <span>${esc(r.usuario)}</span></a>`).join("\n"));

// ---------- sitemap and robots ----------
const today = new Date().toISOString().slice(0, 10);
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><lastmod>${today}</lastmod></url>
  <url><loc>${SITE_URL}/videos</loc><lastmod>${today}</lastmod></url>
</urlset>
`);
write("robots.txt", `User-agent: *
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`);
console.log(`listo: ${iglesias.length} iglesias, ${lugares.length} lugares, ${(S.redes || []).length} redes · sitemap ${today}`);
