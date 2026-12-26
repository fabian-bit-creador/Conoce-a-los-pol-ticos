// Gráficos del sitio. Todos comparten una idea: cada raya o punto es una persona (o una comuna) que se puede abrir.
import { h, s, adaptable, mostrarTip, ocultarTip, conTip, alVer, colorPacto, ordenPacto, militancia, mediana, num, pct, asistencia, nomPartido } from "./util.js";

const ficha = (d) => (d.ci ? `#senador-${d.id}` : `#diputado-${d.id}`);

/** Busca el punto más cercano al puntero: facilita usar gráficos con puntos chicos. En pantallas táctiles, el primer toque muestra y el segundo abre. */
function cercano(svg, puntos, { texto, ir, radio = 40 }) {
  let act = null;
  const soltar = () => { act?.e.classList.remove("on"); act = null; ocultarTip(); };
  const hallar = (ev) => {
    const m = svg.getScreenCTM(); if (!m) return null;
    const x = (ev.clientX - m.e) / m.a, y = (ev.clientY - m.f) / m.d;
    let mejor = null, dm = (radio / m.a) ** 2;
    for (const p of puntos) if (!p.e.classList.contains("off")) { const q = (p.x - x) ** 2 + (p.y - y) ** 2; if (q < dm) { dm = q; mejor = p; } }
    return mejor;
  };
  const marcar = (p) => {
    if (p !== act) { soltar(); act = p; p?.e.classList.add("on"); }
    if (p) { const r = p.e.getBoundingClientRect(); mostrarTip(r.left + r.width / 2, r.top, texto(p.d)); }
  };
  svg.addEventListener("pointermove", (ev) => { if (ev.pointerType === "mouse") marcar(hallar(ev)); });
  svg.addEventListener("pointerleave", (ev) => { if (ev.pointerType === "mouse") soltar(); });
  svg.addEventListener("click", (ev) => {
    const p = hallar(ev), tactil = ev.pointerType && ev.pointerType !== "mouse";
    if (!p) return soltar();
    if (tactil && p !== act) return marcar(p);
    soltar(); location.hash = ir(p.d);
  });
}

/** Asientos en semicírculo, ordenados por pacto. No es la ubicación real en la sala. */
export function hemiciclo(personas, { titulo, bajo, filas = 7, onListo } = {}) {
  const pos = (d) => { const k = ordenPacto.indexOf(d.pa); return k < 0 ? 1.5 : k; };
  const gente = [...personas].sort((a, b) => pos(a) - pos(b) || (a.xy?.[0] ?? 0) - (b.xy?.[0] ?? 0) || a.p.localeCompare(b.p));
  const n = gente.length, R = 380, r0 = filas > 4 ? 158 : 196, radios = Array.from({ length: filas }, (_, i) => r0 + ((R - r0) * i) / (filas - 1));
  const suma = radios.reduce((a, b) => a + b, 0);
  const cupos = radios.map((r) => Math.round((n * r) / suma));
  cupos[filas - 1] += n - cupos.reduce((a, b) => a + b, 0);
  const as = radios.flatMap((r, i) => Array.from({ length: cupos[i] }, (_, k) => { const t = Math.PI - (Math.PI * k) / (cupos[i] - 1); return { x: 400 + r * Math.cos(t), y: 400 - r * Math.sin(t), t, r }; })).sort((a, b) => b.t - a.t || a.r - b.r);
  const rad = Math.min(15, ((R - r0) / (filas - 1)) * 0.42);
  const puntos = gente.map((d, i) => ({ d, x: as[i].x, y: as[i].y, e: s("circle", { class: "asiento", cx: as[i].x.toFixed(1), cy: as[i].y.toFixed(1), r: rad, style: { "--i": i, fill: colorPacto(d.pa) } }) }));
  const svg = s("svg", { viewBox: "0 0 800 424", role: "img", "aria-label": `${titulo}: ${n} escaños ordenados por pacto. La lista completa está en la sección Congreso.` },
    puntos.map((p) => p.e), s("text", { class: "hemi-n", x: 400, y: 372 }, String(n)), s("text", { class: "hemi-t", x: 400, y: 402 }, bajo || "escaños"));
  cercano(svg, puntos, { ir: ficha, texto: (d) => [h("b", {}, d.n), militancia(d.p, d.c), h("br"), d.d ? `Distrito ${d.d}` : `Circunscripción ${d.ci}`] });
  onListo?.(puntos);
  return alVer(h("div", { class: "hemi" }, svg));
}

/** Leyenda de pactos; si recibe filtrar, permite destacar uno. */
export function leyendaPactos(personas, filtrar) {
  const cuenta = {};
  for (const d of personas) { const k = ordenPacto.includes(d.pa) ? d.pa : "Fuera de pacto"; cuenta[k] = (cuenta[k] || 0) + 1; }
  let sel = null;
  const ul = h("ul", { class: "leyenda" }, [...ordenPacto, "Fuera de pacto"].filter((p) => cuenta[p]).map((p) => {
    const cont = [h("i", { class: "punto", style: { "--c": colorPacto(p) } }), `${p}, ${cuenta[p]}`];
    if (!filtrar) return h("li", {}, cont);
    return h("li", {}, h("button", { type: "button", "aria-pressed": "false", onclick: (e) => {
      const b = e.currentTarget, on = b.getAttribute("aria-pressed") !== "true";
      ul.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", String(on)); sel = on ? p : null;
      filtrar((d) => !sel || (ordenPacto.includes(d.pa) ? d.pa : "Fuera de pacto") === sel);
    } }, cont));
  }));
  return ul;
}

/** Franja: una raya por cada par y la propia en azul. */
export function franja(valores, propio, { min, max, f, nombre = "Mediana", quienes = "personas" }) {
  const v = valores.filter((x) => x != null), med = mediana(v);
  min ??= Math.min(...v); max ??= Math.max(...v);
  return alVer(h("div", { class: "franja" }, adaptable("", (w) => {
    const x = (z) => 4 + ((w - 8) * (Math.min(max, Math.max(min, z)) - min)) / (max - min);
    const xm = x(med), ancla = xm < 90 ? "start" : xm > w - 90 ? "end" : "middle";
    return s("svg", { viewBox: `0 0 ${w} 76`, height: 76, role: "img", "aria-label": `${propio == null ? "Sin dato propio" : "Valor " + f(propio)}. ${nombre} de ${num(v.length)} ${quienes}: ${f(med)}.` },
      v.map((z) => s("line", { class: "t", x1: x(z), x2: x(z), y1: 10, y2: 44 })),
      s("line", { class: "med", x1: xm, x2: xm, y1: 4, y2: 52 }),
      s("text", { x: ancla === "start" ? Math.max(0, xm - 4) : ancla === "end" ? Math.min(w, xm + 4) : xm, y: 70, "text-anchor": ancla }, `${nombre}: ${f(med)}`),
      propio != null && s("path", { class: "yo", d: `M${x(propio) + 1.5} 1C${x(propio)} 18 ${x(propio)} 34 ${x(propio) - 1.5} 53` }));
  })));
}

export function metrica({ titulo, valor, chico, valores, propio, op, texto }) {
  return h("div", { class: "metrica" }, h("h3", {}, titulo), h("p", { class: "valor", style: "color:var(--tinta)" }, valor, chico && h("small", {}, chico)), valores && franja(valores, propio, op), texto && h("p", {}, texto));
}

export const barra = (t, valor, frac, { i = 0, color, ref, extra } = {}) => h("div", { class: "barra", style: { "--i": i } },
  h("div", { class: "barra-t" }, h("span", {}, t, extra && h("span", { class: "nota" }, " ", extra)), h("b", {}, valor)),
  h("div", { class: "barra-r" }, h("i", { style: { "--w": frac > 0 ? `max(2px, ${Math.min(100, frac * 100)}%)` : "0", "--c": color || "var(--azul)" } }), ref != null && h("span", { class: "ref", style: { "--m": `${ref * 100}%` } })));
export const barras = (...hijos) => alVer(h("div", { class: "barras" }, hijos));

const VOTO = [["A favor", "var(--azul)"], ["En contra", "var(--contra)"], ["Abstención", "var(--neutro)"], ["No votó", "var(--vacio)"]];
export const leyendaVotos = () => h("ul", { class: "leyenda" }, VOTO.map(([t, c]) => h("li", {}, h("i", { class: "cuadro", style: { "--c": c } }), t)));
export const OPCION = { s: ["A favor", "var(--azul)"], n: ["En contra", "var(--contra)"], a: ["Se abstuvo", "var(--neutro)"], d: ["No votó (dispensado)", "var(--vacio)"], "-": ["No votó", "var(--vacio)"], ".": ["No estaba en el cargo", "var(--vacio)"] };
export const comoVoto = (o) => h("span", { class: "voto-p", style: { "--c": OPCION[o][1] } }, OPCION[o][0]);

export function tramosVoto(cuatro, { fino = false, nombre = "" } = {}) {
  const tot = cuatro.reduce((a, b) => a + b, 0);
  const e = h("div", { class: "tramos" + (fino ? " fino" : ""), role: "img", "aria-label": `${nombre} ${cuatro.map((v, i) => `${VOTO[i][0]}: ${v}`).join(", ")}`, tabindex: fino ? 0 : null },
    cuatro.map((v, i) => v > 0 && h("i", { style: { "--v": v, "--c": VOTO[i][1], color: i === 0 ? "var(--sobre-azul)" : i === 1 ? "#12183a" : "var(--tinta)" } }, !fino && v / tot > 0.08 ? String(v) : "")));
  return conTip(e, () => [nombre && h("b", {}, nombre), cuatro.map((v, i) => [i ? h("br") : null, `${VOTO[i][0]}: ${v}`])].filter(Boolean));
}

export function porPartido(partidos, orden) {
  const l = Object.entries(partidos).sort((a, b) => orden(a[0]) - orden(b[0]));
  return h("ul", { class: "por-partido" }, l.map(([p, v]) => h("li", {}, h("b", { title: nomPartido(p) }, p === "IND" ? "Indep." : p), tramosVoto(v, { fino: true, nombre: nomPartido(p) }))));
}

/** Personas agrupadas por tramo de asistencia. */
export function gruposAsistencia(D) {
  const T = [["Todas", 100, 101], ["95% a 99%", 95, 100], ["90% a 94%", 90, 95], ["80% a 89%", 80, 90], ["60% a 79%", 60, 80], ["Menos de 60%", 0, 60]];
  let i = 0; const nodos = [];
  const g = alVer(h("div", { class: "grupos" }, T.map(([t, a, b]) => {
    const l = D.filter((d) => { const x = asistencia(d); return x >= a && x < b; }).sort((x, y) => ordenPacto.indexOf(x.pa) - ordenPacto.indexOf(y.pa));
    return h("div", { class: "grupo" }, h("b", {}, t), h("div", { class: "bolitas" }, l.map((d) => {
      const e = conTip(h("a", { href: ficha(d), "aria-label": `${d.n}, ${pct(asistencia(d))}`, style: { "--c": colorPacto(d.pa), "--i": i++ } }),
        () => [h("b", {}, d.n), militancia(d.p, d.c), h("br"), `Asistió a ${d.a[0]} de ${d.a[0] + d.a[1] + d.a[2]} sesiones`, d.a[1] ? [h("br"), `${d.a[1]} ausencias justificadas`] : null, d.a[2] ? [h("br"), `${d.a[2]} sin justificar`] : null].flat(2).filter(Boolean));
      nodos.push({ d, e }); return e;
    })), h("span", {}, String(l.length)));
  })));
  return { nodo: g, filtrar: (fn) => nodos.forEach(({ d, e }) => e.classList.toggle("off", !fn(d))) };
}

/** Mapa de cercanía según votaciones divididas. */
export function mapaVotos(D, { destacar } = {}) {
  let filtro = () => true, puntos = [];
  const aplicar = () => puntos.forEach((p) => p.e.classList.toggle("off", !filtro(p.d)));
  const gente = D.filter((d) => d.xy);
  const c = alVer(h("div", { class: "mapa ejes" }, adaptable("", (w) => {
    const alto = Math.max(280, Math.min(460, w * 0.56)), m = 18, r = w < 520 ? 5.5 : 7.5;
    const X = (v) => m + ((v + 1.04) / 2.08) * (w - 2 * m), Y = (v) => m + ((1.04 - v) / 2.08) * (alto - 2 * m - 26);
    puntos = gente.map((d, i) => { const x = X(d.xy[0]), y = Y(d.xy[1]), yo = destacar === d.id; return { d, x, y, e: s("circle", { class: "mapa-p" + (yo ? " on" : ""), cx: x, cy: y, r: yo ? r + 4 : r, style: { "--i": i, fill: colorPacto(d.pa) } }) }; });
    if (destacar) puntos.sort((a, b) => (a.d.id === destacar) - (b.d.id === destacar));
    const svg = s("svg", { viewBox: `0 0 ${w} ${alto}`, height: alto, role: "img", "aria-label": "Mapa de votaciones: quienes están cerca votaron parecido." },
      s("line", { x1: 0, x2: w, y1: alto - 24, y2: alto - 24 }),
      s("text", { x: 0, y: alto - 5 }, w < 520 ? "Votan con la oposición" : "Votan más seguido con la oposición"), s("text", { x: w, y: alto - 5, "text-anchor": "end" }, w < 520 ? "Con el oficialismo" : "Votan más seguido con el oficialismo"), puntos.map((p) => p.e));
    cercano(svg, puntos, { ir: ficha, texto: (d) => [h("b", {}, d.n), militancia(d.p, d.c), h("br"), `Votó como la mayoría del Partido Republicano en ${pct(d.rep)} de las votaciones divididas`] });
    aplicar();
    return svg;
  })));
  return { nodo: c, filtrar: (fn) => { filtro = fn; aplicar(); } };
}

/** Columnas simples con valor sobre la barra. */
export function columnas(datos, { alto = 220, parte, etiqueta, texto }) {
  return alVer(h("div", { class: "ejes" }, adaptable("", (w) => {
    const mx = Math.max(...datos.map((d) => d[1])), paso = w / datos.length, an = Math.min(24, paso * 0.6), base = alto - 26;
    return s("svg", { viewBox: `0 0 ${w} ${alto}`, height: alto, role: "img", "aria-label": datos.map((d) => `${d[0]}: ${d[1]}`).join(", ") },
      s("line", { x1: 0, x2: w, y1: base, y2: base }),
      datos.map((d, i) => {
        const x = i * paso + (paso - an) / 2, H = ((base - 26) * d[1]) / mx, b = parte?.[d[0]] ? ((base - 26) * parte[d[0]]) / mx : 0;
        const barra = (y, al, cl, red) => s("path", { class: "col " + cl, style: { "--i": i }, d: red ? `M${x} ${y + al}V${y + Math.min(4, al)}Q${x} ${y} ${x + 4} ${y}H${x + an - 4}Q${x + an} ${y} ${x + an} ${y + Math.min(4, al)}V${y + al}Z` : `M${x} ${y}h${an}v${al}h${-an}Z` });
        return conTip(s("g", {}, s("rect", { x: i * paso, y: 0, width: paso, height: alto, fill: "transparent" }),
          b > 0 ? [barra(base - H + b + 2, Math.max(0, H - b - 2), "", false), barra(base - H, b, "b", true)] : barra(base - H, H, "", true),
          s("text", { class: "fuerte", x: x + an / 2, y: base - H - 8, "text-anchor": "middle" }, num(d[1])),
          s("text", { x: x + an / 2, y: alto - 6, "text-anchor": "middle" }, etiqueta(d[0], paso))), () => texto(d));
      }));
  })));
}
