// Arranque y rutas. La dirección (#comuna-13119, #diputado-1141…) decide qué vista se muestra.
import { h, ocultarTip } from "./util.js";
import { buscador } from "./buscador.js";

const RUTAS = [
  [/^(?:inicio)?$/, "inicio", "inicio", ""],
  [/^congreso$/, "congreso", "resumen", "congreso"], [/^diputados$/, "congreso", "diputados", "congreso"], [/^senado$/, "congreso", "senado", "congreso"],
  [/^votaciones$/, "congreso", "votaciones", "congreso"], [/^proyectos$/, "congreso", "proyectos", "congreso"], [/^comisiones$/, "congreso", "comisiones", "congreso"],
  [/^comparar(?:-(\d+)(?:-(\d+))?)?$/, "congreso", "comparar", "congreso"],
  [/^diputado-(\d+)$/, "persona", "diputado", "congreso"], [/^senador-([a-z-]+)$/, "persona", "senador", "congreso"],
  [/^gobierno$/, "gobierno", "gabinete", "gobierno"], [/^promesas$/, "gobierno", "promesas", "gobierno"],
  [/^territorio$/, "territorio", "inicio", "territorio"], [/^region-(\d+)$/, "territorio", "region", "territorio"], [/^comuna-(\d+)$/, "territorio", "comuna", "territorio"],
  [/^partidos$/, "partidos", "todos", "partidos"], [/^partido-([A-Z]+)$/, "partidos", "uno", "partidos"],
  [/^gastos$/, "gastos", "gastos", "gastos"], [/^probidad$/, "gastos", "probidad", "probidad"],
  [/^como-funciona$/, "aprende", "aprende", "como-funciona"], [/^fuentes$/, "aprende", "fuentes", "fuentes"],
];
const main = document.getElementById("contenido"), menu = document.getElementById("menu"), btnMenu = document.getElementById("btn-menu");
let turno = 0, primera = true;

const abrirMenu = (v) => { menu.classList.toggle("abierto", v); btnMenu.setAttribute("aria-expanded", String(v)); };
btnMenu.addEventListener("click", () => abrirMenu(!menu.classList.contains("abierto")));
menu.addEventListener("click", () => abrirMenu(false));
document.getElementById("saltar").addEventListener("click", () => main.focus());

async function ir() {
  const mio = ++turno, ruta = decodeURIComponent(location.hash.slice(1));
  abrirMenu(false); ocultarTip();
  const dlg = document.getElementById("dlg-buscar"); if (dlg.open) dlg.close();
  const r = RUTAS.find(([re]) => re.test(ruta));
  try {
    let vista;
    if (r) {
      const mod = await import(`./vistas/${r[1]}.js`);
      vista = await mod[r[2]](...ruta.match(r[0]).slice(1));
    }
    if (mio !== turno) return;
    if (!vista) vista = { titulo: "No encontramos esta página", nodo: h("div", { class: "caja portada" }, h("h1", {}, "No encontramos esta página"), h("p", { class: "entrada" }, "Puede que la dirección esté mal escrita. Busca tu comuna o vuelve al inicio."), h("p", {}, h("a", { class: "btn", href: "#inicio" }, "Ir al inicio"))) };
    main.replaceChildren(vista.nodo);
    document.title = vista.titulo ? `${vista.titulo} | Conoce a los políticos` : "Conoce a los políticos";
  } catch (e) {
    if (mio !== turno) return;
    console.error(e);
    main.replaceChildren(h("div", { class: "caja portada" }, h("h1", {}, "No se pudo cargar la información"), h("p", { class: "entrada" }, "Revisa tu conexión e inténtalo otra vez."), h("p", {}, h("button", { class: "btn", type: "button", onclick: ir }, "Reintentar"))));
  }
  menu.querySelectorAll("a").forEach((a) => (r && a.dataset.sec === r[3] ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
  if (!primera) { scrollTo(0, 0); const t = main.querySelector("h1"); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } }
  primera = false;
}
addEventListener("hashchange", ir);
addEventListener("scroll", ocultarTip, { passive: true });

// buscador global
const dlg = document.getElementById("dlg-buscar"), bus = buscador({ etiqueta: "Busca una comuna o una autoridad", alElegir: () => dlg.close() });
dlg.append(h("div", { class: "dlg-cab" }, h("h2", { style: "font-size:1.4rem" }, "Buscar"), h("button", { type: "button", class: "enlace", onclick: () => dlg.close() }, "Cerrar")), bus);
const abrir = () => { dlg.showModal(); bus.enfocar(); };
document.getElementById("btn-buscar").addEventListener("click", abrir);
dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
addEventListener("keydown", (e) => { if (e.key === "/" && !/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) && !dlg.open) { e.preventDefault(); abrir(); } });

// tema claro u oscuro
const raiz = document.documentElement, btnTema = document.getElementById("btn-tema");
const guardado = (() => { try { return localStorage.getItem("tema"); } catch { return null; } })();
if (guardado) raiz.dataset.theme = guardado;
const oscuro = () => (raiz.dataset.theme ? raiz.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
const rotular = () => { btnTema.textContent = oscuro() ? "Cambiar a tema claro" : "Cambiar a tema oscuro"; };
btnTema.addEventListener("click", () => { const t = oscuro() ? "light" : "dark"; raiz.dataset.theme = t; try { localStorage.setItem("tema", t); } catch { /* sin almacenamiento */ } rotular(); });
rotular();
ir();
