// Cuadro de búsqueda con sugerencias (patrón combobox accesible).
import { h, s, plano } from "./util.js";
import { indice } from "./datos.js";
let n = 0;

function buscar(ix, q) {
  const p = plano(q).trim().split(/\s+/).filter(Boolean);
  if (!p.length) return [];
  const r = [];
  for (const x of ix) {
    const pal = x.k.split(/[\s-]+/);
    if (!p.every((t) => pal.some((w) => w.startsWith(t)))) continue;
    const exacto = x.k === p.join(" ") ? -10 : x.k.startsWith(p.join(" ")) ? -2 : 0;
    r.push([x.orden + exacto, x]);
  }
  return r.sort((a, b) => a[0] - b[0] || a[1].t.localeCompare(b[1].t)).slice(0, 9).map((x) => x[1]);
}

export function buscador({ etiqueta, ejemplo = "Ej.: Maipú, Valdivia o un apellido", alElegir, solo } = {}) {
  const id = "bus" + ++n;
  let ops = [], act = -1, ix = null;
  const lista = h("ul", { class: "opciones", id: id + "l", role: "listbox", "aria-label": "Resultados", hidden: true });
  const input = h("input", { id, type: "text", role: "combobox", "aria-expanded": "false", "aria-controls": id + "l", "aria-autocomplete": "list", autocomplete: "off", autocapitalize: "words", spellcheck: "false", enterkeyhint: "search", placeholder: ejemplo });
  const cerrar = () => { lista.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); act = -1; };
  const elegir = (x) => { cerrar(); input.value = solo ? x.t : ""; alElegir?.(x); if (!solo) location.hash = x.href; };
  const activar = (i) => {
    act = i;
    [...lista.children].forEach((li, k) => { li.setAttribute("aria-selected", String(k === i)); if (k === i) li.scrollIntoView({ block: "nearest" }); });
    i >= 0 ? input.setAttribute("aria-activedescendant", `${id}o${i}`) : input.removeAttribute("aria-activedescendant");
  };
  const pintar = async () => {
    const q = input.value;
    if (!q.trim()) return cerrar();
    ix ??= await indice();
    if (q !== input.value) return;
    ops = buscar(solo ? ix.filter(solo) : ix, q);
    lista.replaceChildren(...(ops.length ? ops.map((x, i) => h("li", { role: "option", id: `${id}o${i}`, "aria-selected": "false", onpointerdown: (e) => e.preventDefault(), onclick: () => elegir(x) }, x.t, h("small", {}, x.sub)))
      : [h("li", { class: "nada" }, "No encontramos ese nombre. Prueba con tu comuna o con un apellido.")]));
    lista.hidden = false; input.setAttribute("aria-expanded", "true"); activar(ops.length ? 0 : -1);
  };
  input.addEventListener("input", pintar);
  input.addEventListener("focus", () => { indice().then((x) => { ix = x; }).catch(() => {}); if (input.value && !solo) pintar(); });
  input.addEventListener("blur", cerrar);
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!ops.length || lista.hidden) return; e.preventDefault(); activar((act + (e.key === "ArrowDown" ? 1 : -1) + ops.length) % ops.length); }
    else if (e.key === "Enter" && !lista.hidden && ops[act]) { e.preventDefault(); elegir(ops[act]); }
    else if (e.key === "Escape" && !lista.hidden) { e.preventDefault(); e.stopPropagation(); cerrar(); }
  });
  const nodo = h("div", { class: "buscador" }, h("label", { for: id }, etiqueta),
    h("div", { class: "campo" }, s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, s("circle", { cx: 10.5, cy: 10.5, r: 6.5 }), s("path", { d: "m15.5 15.5 5 5" })), input, lista));
  nodo.enfocar = () => input.focus();
  nodo.escribir = (t) => { input.value = t; };
  return nodo;
}
