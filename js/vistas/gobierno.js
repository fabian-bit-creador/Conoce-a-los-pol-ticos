import { h, s, marca, alVer, num, fecha, fuentes, militancia, enlace, pct, plural } from "../util.js";
import { cargar } from "../datos.js";
import { barra, barras } from "../graficos.js";

export const ESTADOS = {
  ley: ["Ya es ley", "La norma se publicó. Que funcione bien es otra pregunta."],
  camino: ["Avanza, pero falta", "Hay pasos comprobables y todavía no termina."],
  presentado: ["Presentado, sin votación", "El proyecto está en la Cámara y su sala no lo ha votado."],
  sin: ["Anunciado, sin avance visible", "Buscamos un paso concreto y no lo encontramos."],
  lejos: ["Lejos de la meta", "La última cifra oficial está lejos de lo prometido o va en sentido contrario."],
};
const ICONO = { ley: ["M4 12h16", "M13.5 3c-1.2 6-1.4 12-2.2 18"], camino: ["M4 12h16", "M13 6v6"], presentado: ["M4 12h16"], sin: ["M4 12h4M10 12h4M16 12h4"], lejos: ["M4 12h16", "M8 7l-4 5 4 5"] };
export const iconoEstado = (e) => s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }, ICONO[e].map((d, i) => s("path", { d: d, stroke: i ? "var(--azul)" : "currentColor", "stroke-width": i ? 3.6 : 2.4 })));

export const subnav = (ls, act) => h("nav", { class: "subnav", "aria-label": "Dentro de esta sección" }, h("div", { class: "caja" }, ls.map(([id, t]) => h("a", { href: "#" + id, "aria-current": id === act ? "page" : null }, t))));
const NAV = [["gobierno", "Presidencia y ministerios"], ["promesas", "Promesas y avances"]];

export async function gabinete() {
  const [G, V] = await cargar("gobierno", "congreso");
  const p = G.presidente, porP = {};
  for (const m of G.ministros) porP[m[2]] = (porP[m[2]] || new Set()).add(m[1]);
  const pers = new Set(G.ministros.map((m) => m[1])).size;
  const orden = Object.entries(porP).map(([k, v]) => [k, v.size]).sort((a, b) => b[1] - a[1]);
  const nodo = h("div", {}, subnav(NAV, "gobierno"),
    h("div", { class: "caja portada" }, h("h1", {}, "El Gobierno"), h("p", { class: "entrada" }, "El Poder Ejecutivo administra el Estado, propone leyes y maneja el presupuesto. Lo encabeza la Presidencia y lo integran 25 ministerios.")),
    h("section", { class: "caja seccion dos der-ch", style: "padding-top:10px" },
      alVer(h("div", { class: "papeleta" }, h("h3", {}, "Presidente de la República"),
        h("div", { class: "boleta" }, marca(), h("span", {}, h("strong", {}, p.n), h("small", {}, `${militancia(p.p)}. Del ${fecha(p.desde)} al ${fecha(p.hasta)}`)), h("span", { class: "dato" }, h("b", {}, pct(p.pct, 2)), "segunda vuelta")),
        h("h3", {}, "Ministras y ministros", h("small", {}, `${pers} personas para 25 carteras`)),
        h("ul", {}, G.ministros.map((m, i) => h("li", { style: { "--i": i % 8 } }, h("div", { class: "boleta" }, marca(), h("span", {}, h("strong", {}, m[0]), h("small", {}, `${m[1]}. ${militancia(m[2])}`), h("small", {}, m[4])), h("span", { class: "dato" }, "desde el", h("br"), fecha(m[3], false)))))))),
      h("div", { class: "pila-g" },
        h("div", {}, h("h2", { style: "font-size:1.5rem;margin-bottom:16px" }, "De qué partidos vienen"), barras(orden.map(([k, n], i) => barra(k === "IND" ? "Independientes" : militancia(k), String(n), n / pers, { i })))),
        h("div", {}, h("h2", { style: "font-size:1.5rem;margin-bottom:18px" }, "Cambios de gabinete"), h("ol", { class: "linea-t" }, G.cambios.map((c) => h("li", {}, h("time", { datetime: c[0] }, fecha(c[0])), h("h4", {}, c[1]), h("p", { class: "nota" }, c[2]))))),
        fuentes([...G.fuentes_ministros, ...p.f]))));
  return { titulo: "Gobierno", nodo };
}

export async function promesas() {
  const [G, C] = await cargar("gobierno", "congreso");
  const nodo = h("div", {}, subnav(NAV, "promesas"),
    h("div", { class: "caja portada" }, h("h1", {}, "Promesas y avances"), h("p", { class: "entrada" }, "Qué comprometió el Gobierno en la campaña y en la Cuenta Pública, y qué se puede comprobar hoy.")),
    h("section", { class: "caja seccion pila-g", style: "padding-top:10px" },
      Object.entries(ESTADOS).map(([e, [t, exp]]) => {
        const l = G.promesas.filter((p) => p.e === e);
        return l.length ? h("div", { class: "estado" }, h("h2", { class: "chapa", style: "font-size:1.5rem;gap:10px" }, iconoEstado(e), `${t}: ${l.length}`), h("p", {}, exp),
          l.map((p) => h("details", { class: "promesa" }, h("summary", {}, p.t), h("div", { class: "cont" },
            h("p", {}, p.d),
            p.medidor && h("div", { class: "medidor" }, barras(barra(p.medidor[2] === "km" ? "Avance hacia la meta de marzo de 2027" : "Avance hacia la meta", `${num(p.medidor[0])} de ${num(p.medidor[1])} ${p.medidor[2]}`, p.medidor[0] / p.medidor[1]))),
            p.vot && C.destacadas.some((d) => d.id === p.vot) && h("p", {}, h("a", { href: "#votaciones" }, "Ver cómo votó la Cámara")),
            h("p", { class: "fuente" }, `Revisado con información al ${fecha(p.fecha)}. `, p.f.length > 1 ? "Fuentes: " : "Fuente: ", p.f.map(([a, u], i) => [i ? ", " : "", enlace(u, a)])))))) : null;
      })),
    h("section", { class: "seccion papel" }, h("div", { class: "caja dos" },
      h("div", { class: "pila" }, h("h2", {}, "Cómo decidimos el estado"), h("p", {}, "Usamos solo hechos con fecha: una ley publicada, un proyecto ingresado, una votación o una cifra oficial. No calificamos si la promesa es buena o mala."), h("p", {}, "La lista es una selección, no el programa completo. El punto de partida es el recuento de anuncios de la Cuenta Pública del 1 de junio de 2026."), fuentes([G.fuente_promesas])),
      h("div", { class: "pila" }, h("h2", {}, "Otros balances"), h("ul", { class: "lista-s" }, G.otros_balances.map((b) => h("li", {}, h("p", {}, b[0]), h("p", { class: "fuente", style: "margin:0" }, "Fuente: ", enlace(b[2], b[1])))))))));
  return { titulo: "Promesas y avances", nodo };
}
