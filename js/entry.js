// Entry: the cabin world fills the screen; "Ver portfolio" goes to videos.html.
// The text underneath (index.html) is a plain summary for search engines and screen readers.
document.documentElement.classList.add("gate-open");
const world = document.querySelector("[data-world]");
world.addEventListener("load", () => world.focus()); // so the keyboard drives the character right away
world.src = "cabana.html";
