// Utilidades comunes: crear elementos (siempre con texto seguro), formatos y etiquetas.
const SVG = "http://www.w3.org/2000/svg";

function poner(e, attrs, hijos) {
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style" && typeof v === "object") for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...hijos.flat(Infinity).filter((x) => x != null && x !== false));
  return e;
}
export const h = (tag, attrs, ...hijos) => poner(document.createElement(tag), attrs, hijos);
export const s = (tag, attrs, ...hijos) => poner(document.createElementNS(SVG, tag), attrs, hijos);

const nf = new Intl.NumberFormat("es-CL");
export const num = (x) => nf.format(Math.round(x));
export const pct = (x, d = 0) => (x == null ? "sin dato" : x.toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%");
export const pesos = (x) => "$" + num(x);
export const millones = (x) => "$" + (x / 1e6).toLocaleString("es-CL", { maximumFractionDigits: x >= 1e8 ? 0 : 1 }) + " millones";
const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const fecha = (f, conAnio = true) => {
  const [a, m, d] = f.split("-").map(Number);
  return `${d} de ${MES[m - 1]}${conAnio ? " de " + a : ""}`;
};
export const mes = (f) => MES[Number(f.slice(5, 7)) - 1];
export const plano = (t) => (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
export const mediana = (l) => {
  const o = l.filter((x) => x != null).sort((a, b) => a - b), m = o.length >> 1;
  return o.length ? (o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2) : null;
};
export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;
export const listar = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + (/^h?i/i.test(l.at(-1)) ? " e " : " y ") + l.at(-1));

export const PARTIDOS = {
  REP: "Partido Republicano", UDI: "Unión Demócrata Independiente", RN: "Renovación Nacional", PNL: "Partido Nacional Libertario",
  PDG: "Partido de la Gente", FA: "Frente Amplio", PS: "Partido Socialista", PC: "Partido Comunista", DC: "Democracia Cristiana",
  PPD: "Partido por la Democracia", PL: "Partido Liberal", EVOP: "Evópoli", PR: "Partido Radical", FRVS: "Federación Regionalista Verde Social",
  AH: "Acción Humanista", PH: "Partido Humanista", PCR: "Partido Cristiano", PSC: "Partido Social Cristiano", DEM: "Demócratas",
  AMAR: "Amarillos por Chile", PAVP: "Alianza Verde Popular", PEV: "Partido Ecologista Verde", IND: "Independiente",
};
export const nomPartido = (p) => PARTIDOS[p] || p || "Sin información";
/** "Independiente, en cupo de Evópoli" o el nombre del partido */
export const militancia = (p, cupo) => (!p ? "Partido por confirmar" : p === "IND" && cupo && cupo !== "IND" ? `Independiente, en cupo ${/^(Partido|Frente)/.test(nomPartido(cupo)) ? "del" : /^(Unión|Democracia|Federación)/.test(nomPartido(cupo)) ? "de la" : "de"} ${nomPartido(cupo)}` : nomPartido(p));

export const PACTOS = {
  "Unidad por Chile": ["uxc", "Unidad por Chile"],
  "Verdes, Regionalistas y Humanistas": ["vrh", "Verdes, Regionalistas y Humanistas"],
  "Partido de la Gente": ["pdg", "Partido de la Gente"],
  "Chile Grande y Unido": ["cgu", "Chile Grande y Unido"],
  "Cambio por Chile": ["cpc", "Cambio por Chile"],
};
export const ordenPacto = Object.keys(PACTOS);
export const clasePacto = (pa) => (PACTOS[pa] ? PACTOS[pa][0] : "otro");
export const colorPacto = (pa) => `var(--${clasePacto(pa)})`;

export const asistencia = (d) => (d.a[0] + d.a[1] + d.a[2] ? (100 * d.a[0]) / (d.a[0] + d.a[1] + d.a[2]) : null);
/** Falta mucho, pero casi siempre con justificación: sus cifras no sirven para juzgar su trabajo. */
/** Reemplazó a alguien y aún lleva muy pocas sesiones para comparar su asistencia. */
export const recienLlega = (d) => d.reemplazo && d.a[0] + d.a[1] + d.a[2] < 20;
export const asumio = (d) => (d.asumio ? `Asumió en ${mes(d.asumio)}` : "Recién asumió");
export const conJustificacion = (d) => d.a[0] + d.a[1] + d.a[2] >= 20 && asistencia(d) < 80 && d.a[1] / (d.a[1] + d.a[2]) > 0.8;
export const participa = (d) => (100 * (d.vt[1] + d.vt[2] + d.vt[3])) / d.vt[0];

/** Raya sobre la línea, como se marca un voto en Chile. */
export const marca = (clase = "") =>
  s("svg", { class: "voto " + clase, viewBox: "0 0 40 40", "aria-hidden": "true" }, s("path", { class: "m-linea", d: "M3 21h34" }), s("path", { class: "m-raya", d: "M22.5 5c-2 9-2.3 20-3.6 31" }));

export const enlace = (href, texto) => h("a", { href, target: "_blank", rel: "noopener" }, texto);
export const fuentes = (lista) => h("p", { class: "fuente" }, lista.length > 1 ? "Fuentes: " : "Fuente: ", lista.map(([t, u], i) => [i ? ", " : "", enlace(u, t)]));

/** Avisa cuando el elemento entra en pantalla, para que sus datos se dibujen ahí. */
const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px" }) : null;
export const alVer = (e) => { e.classList.add("anima"); io ? io.observe(e) : e.classList.add("visto"); return e; };

/** Redibuja según el ancho disponible. */
export function adaptable(clase, dibujar) {
  const c = h("div", { class: clase });
  let ultimo = 0;
  new ResizeObserver(([e]) => {
    const w = Math.round(e.contentRect.width);
    if (w && Math.abs(w - ultimo) > 4) { ultimo = w; c.replaceChildren(...[dibujar(w)].flat()); }
  }).observe(c);
  return c;
}

// --- cuadro de ayuda
const tip = () => document.getElementById("tip");
export function mostrarTip(x, y, contenido) {
  const t = tip();
  t.replaceChildren(...[contenido].flat());
  t.hidden = false;
  const r = t.getBoundingClientRect(), m = 8;
  t.style.left = Math.max(m, Math.min(innerWidth - r.width - m, x - r.width / 2)) + "px";
  t.style.top = (y - r.height - 14 < m ? y + 18 : y - r.height - 14) + "px";
}
export const ocultarTip = () => { tip().hidden = true; };
export function conTip(e, contenido) {
  const ver = () => { const r = e.getBoundingClientRect(); mostrarTip(r.left + r.width / 2, r.top, contenido()); };
  e.addEventListener("pointerenter", ver);
  e.addEventListener("focus", ver);
  e.addEventListener("pointerleave", ocultarTip);
  e.addEventListener("blur", ocultarTip);
  return e;
}
