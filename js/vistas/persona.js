import { h, marca, alVer, num, pct, pesos, fecha, plano, militancia, nomPartido, asistencia, conJustificacion, recienLlega, participa, mediana, plural, enlace, fuentes, colorPacto, listar } from "../util.js";
import { cargar } from "../datos.js";
import { metrica, barra, barras, tramosVoto, mapaVotos, leyendaPactos, comoVoto } from "../graficos.js";
import { porPartes, filaProyecto, urlVotacion, tramite } from "./congreso.js";
import { casosDe } from "./gastos.js";

const cabecera = (miga, d, sub, extra) => h("div", { class: "caja ficha-cab" }, h("p", { class: "migas" }, miga), alVer(h("div", { class: "quienes" }, marca(), h("div", {}, h("h1", {}, d.n)))), h("p", { class: "entrada" }, sub), extra);

export async function diputado(id) {
  const [D, C, K, P, R, L] = await cargar("diputados", "comunas", "comisiones", "proyectos", "regiones", "congreso");
  const d = D.find((x) => x.id === +id);
  if (!d) return null;
  const V = D.filter((x) => !x.hasta && !recienLlega(x)), com = C.filter((c) => c.d === d.d), reg = R.find((r) => r.id === d.r);
  const pocos = d.a[0] + d.a[1] + d.a[2] < 20, ses = d.a[0] + d.a[1] + d.a[2], mios = P.filter((p) => p.f >= "2026-03-11" && p.au.includes(d.id));
  const muchasJust = conJustificacion(d);
  const conG = D.filter((x) => x.g), gm = [0, 1, 2, 3, 4, 5].map((i) => conG.reduce((a, x) => a + x.g[i], 0) / conG.length);
  const cat = [["Traslados", 1], ["Difusión", 2], ["Arriendo de oficinas", 3], ["Servicios menores", 4], ["Telefonía", 5]];
  const kk = K.filter((k) => k.ig.includes(d.id) && k.t === "Permanente"), ke = K.filter((k) => k.ig.includes(d.id) && k.t !== "Permanente");
  const casos = await casosDe("diputado", d.id);
  const mapa = d.xy && mapaVotos(D.filter((x) => !x.hasta || x.id === d.id), { destacar: d.id });
  const votos = h("div", {}, h("p", {}, h("button", { type: "button", class: "btn sec", onclick: async (e) => { e.currentTarget.disabled = true; votos.replaceChildren(await listaVotos(d, P)); } }, "Buscar en todas sus votaciones")));

  const nodo = h("div", {}, cabecera([h("a", { href: "#diputados" }, "Diputadas y diputados")], d, `${d.hasta ? "Integró la Cámara hasta el " + fecha(d.hasta) + ". " : ""}${militancia(d.p, d.c)}. Distrito ${d.d}, ${reg.largo}.`,
      h("div", { class: "fila-btn" }, !d.hasta && h("a", { class: "btn", href: `#comparar-${d.id}` }, "Comparar con otra persona"), h("a", { class: "btn sec", href: `https://www.camara.cl/diputados/detalle/biografia.aspx?prmID=${d.id}`, target: "_blank", rel: "noopener" }, "Ficha oficial en la Cámara"))),
    h("section", { class: "seccion papel" }, h("div", { class: "caja dos" },
      h("div", { class: "pila" }, h("h2", {}, "A quién representa"), h("p", {}, `Vota en la Cámara por ${plural(com.length, "comuna", "comunas")}, donde viven ${num(com.reduce((a, c) => a + (c.pob || 0), 0))} personas.`), h("p", {}, com.sort((a, b) => a.n.localeCompare(b.n)).map((c, i) => [i ? ", " : "", h("a", { href: `#comuna-${c.id}` }, c.n)]))),
      h("dl", { class: "datos", style: "align-content:start" }, h("div", {}, h("dt", {}, "Pacto"), h("dd", {}, d.pa)), d.v ? h("div", {}, h("dt", {}, "Votos en 2025"), h("dd", {}, `${num(d.v)} (${pct(d.vp, 1)})`)) : h("div", {}, h("dt", {}, "Cómo llegó"), h("dd", {}, "Reemplazo designado en diciembre de 2026")), h("div", {}, h("dt", {}, "Período"), h("dd", {}, "2026 a 2030")),
        d.cambios && h("div", {}, h("dt", {}, "Cambios de partido"), h("dd", {}, d.cambios.map((c, i) => [i ? h("br") : null, i ? `${nomPartido(c[1])}, desde el ${fecha(c[0], false)}` : `${nomPartido(c[1])} al asumir`])))))),

    casos,
    h("section", { class: "seccion" }, h("div", { class: "caja" }, h("div", { class: "enc" }, h("h2", {}, "Su trabajo en números"), h("p", {}, pocos ? "Asumió hace pocos días, así que todavía no hay datos suficientes para comparar." : "Cada raya gris es una persona de la Cámara. La raya azul es su posición."),
      muchasJust && h("div", { class: "aviso" }, h("p", {}, `Casi todas sus ausencias están justificadas (${d.a[1]} de ${d.a[1] + d.a[2]}). Una justificación puede ser una licencia médica, un permiso parental o una misión oficial, así que estas cifras no sirven para evaluar su trabajo.`))),
      h("div", { class: "metricas" },
        metrica({ titulo: "Asistencia a la sala", valor: pct(asistencia(d)), chico: `${d.a[0]} de ${ses} sesiones`, valores: V.map(asistencia), propio: asistencia(d), op: { f: pct, max: 100, min: 40 }, texto: `${plural(d.a[1], "ausencia justificada", "ausencias justificadas")} y ${d.a[2] || "ninguna"} sin justificar.` }),
        metrica({ titulo: "Participación en votaciones", valor: pct(participa(d)), chico: `de ${num(d.vt[0])}`, valores: V.map(participa), propio: participa(d), op: { f: pct, max: 100, min: 30 }, texto: "Veces que votó a favor, en contra o se abstuvo. Se puede asistir a una sesión y no votar todo." }),
        d.leal != null && metrica({ titulo: d.p === "IND" && d.c !== "IND" ? `Vota como el partido que le dio cupo (${nomPartido(d.c)})` : "Vota como su partido", valor: pct(d.leal), valores: V.map((x) => x.leal), propio: d.leal, op: { f: pct, max: 100, min: 60 }, texto: "En las votaciones que dividieron a la sala." }),
        d.rep != null && metrica({ titulo: "Vota como el partido del Presidente", valor: pct(d.rep), valores: V.map((x) => x.rep), propio: d.rep, op: { f: pct, max: 100, min: 0 }, texto: "Coincidencia con la mayoría del Partido Republicano en votaciones divididas." }))),
      ),

    h("section", { class: "seccion" }, h("div", { class: "caja dos izq" }, h("div", { class: "pila" }, h("h2", {}, "Hacia dónde se inclina"), h("p", {}, "Este mapa ubica a cada persona según sus votos, no según lo que declara. Quienes están cerca votaron parecido."), mapa ? h("p", {}, "El punto grande con borde es esta persona.") : h("p", {}, "Tiene muy pocas votaciones para ubicarla en el mapa.")), mapa && h("div", {}, mapa.nodo, leyendaPactos(D.filter((x) => !x.hasta && x.xy))))),

    h("section", { class: "seccion" }, h("div", { class: "caja" }, h("div", { class: "enc" }, h("h2", {}, "Cómo votó"), h("p", {}, "En los proyectos más conocidos de 2026.")), await (async () => {
      const [W] = await cargar("votos"); const m = W.matriz[d.id];
      return h("ul", { class: "lista-s" }, L.destacadas.map((v) => h("li", { style: "grid-template-columns:minmax(0,1fr) auto;gap:4px 20px;align-items:center" }, h("strong", {}, v.titulo), comoVoto(m[v.k]), h("span", { class: "nota", style: "grid-column:1/-1" }, v.que))));
    })(), h("div", { style: "margin-top:26px" }, votos))),

    h("section", { class: "seccion" }, h("div", { class: "caja dos" },
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "Proyectos que presentó"), h("p", {}, `${plural(d.m[0] + d.m[1] + d.m[2], "moción", "mociones")} desde el 11 de marzo de 2026; ${d.m[0] ? plural(d.m[0], "ya fue aprobada", "ya fueron aprobadas") + " en la sala" : "la sala aún no aprueba ninguna"}. Suelen firmarse en grupo.`)), porPartes(mios, (p) => filaProyecto(p), { clase: "lista-s", paso: 6, vacio: "No registra mociones en este período." }).nodo),
      h("div", { class: "pila" }, h("h2", {}, "Comisiones"), kk.length ? h("ul", { class: "lista-s" }, kk.map((k) => h("li", {}, h("strong", {}, k.n), k.pres === d.id && h("span", { class: "nota" }, "La preside")))) : h("p", {}, "No integra comisiones permanentes."), ke.length > 0 && h("p", { class: "nota" }, `También participa en ${plural(ke.length, "comisión investigadora o especial", "comisiones investigadoras o especiales")}.`), h("p", {}, h("a", { href: "#comisiones" }, "Ver todas las comisiones"))))),

    h("section", { class: "seccion" }, h("div", { class: "caja dos izq" },
      h("div", { class: "pila" }, h("h2", {}, "Cuánto gastó"), d.g ? [h("div", { class: "cifras" }, h("div", {}, h("b", {}, pesos(d.g[0])), h("span", {}, "en gastos operacionales entre marzo y mayo de 2026"))), h("p", {}, `El promedio de la Cámara fue ${pesos(gm[0])}. No incluye el sueldo ni el de su equipo.`)] : h("p", {}, "No hay gastos publicados para el período revisado, porque asumió después."), h("p", {}, h("a", { href: "#gastos" }, "Entender estos gastos"))),
      d.g && h("div", {}, barras([...cat.map(([t, i]) => [t, d.g[i], gm[i]]), ["Otros", d.g[0] - d.g.slice(1).reduce((a, b) => a + b, 0), gm[0] - gm.slice(1).reduce((a, b) => a + b, 0)]].map(([t, v, m], i, l) => { const mx = Math.max(...l.flatMap((x) => [x[1], x[2]])); return barra(t, pesos(v), v / mx, { i, ref: m / mx }); })), h("p", { class: "nota", style: "margin-top:14px" }, "La línea punteada es el promedio de la Cámara."), fuentes([["Fundación Nueva Mente, con documentos de la Cámara", "https://fnmchile.substack.com/p/casi-600-millones-al-mes-en-telefonia"]])))),
    h("div", { class: "caja" }, h("p", { class: "fuente" }, `Asistencia, votos, proyectos y comisiones: `, enlace("https://opendata.camara.cl/", "datos abiertos de la Cámara"), `, al ${fecha(L.corte)}. Resultado electoral: `, enlace("https://es.wikipedia.org/wiki/Elecciones_parlamentarias_de_Chile_de_2025", "Wikipedia, con datos del Servel"), ".")));
  return { titulo: d.n, nodo };
}

async function listaVotos(d, P) {
  const [W] = await cargar("votos"), nom = Object.fromEntries(P.map((p) => [p.b, p.n])), m = W.matriz[d.id];
  const base = W.votaciones.map((_, k) => k).filter((k) => m[k] !== ".").reverse(), f = { q: "", o: "" }, cuenta = h("p", { class: "nota", role: "status" });
  const l = porPartes([], (k) => { const v = W.votaciones[k]; return h("li", { style: "grid-template-columns:minmax(0,1fr) auto;gap:4px 20px" }, h("strong", {}, v[2] ? nom[v[2]] || tramite(v[5]) : tramite(v[5])), comoVoto(m[k]), h("span", { class: "nota", style: "grid-column:1/-1" }, v[2] && v[5] ? v[5].slice(0, 150) + ". " : "", `${fecha(v[1])}. ${v[6] ? "Se aprobó" : "Se rechazó"} por ${v[7]} a ${v[8]}. `, enlace(urlVotacion(v[0]), "Ver en la Cámara"))); }, { clase: "lista-s", paso: 15 });
  const ver = () => { const q = plano(f.q).split(/\s+/).filter(Boolean), x = base.filter((k) => { if (f.o && !f.o.includes(m[k])) return false; const v = W.votaciones[k], t = plano(`${v[2] || ""} ${nom[v[2]] || ""} ${v[5]}`); return q.every((z) => t.includes(z)); }); cuenta.textContent = plural(x.length, "votación", "votaciones"); l.poner(x); };
  ver();
  return h("div", {}, h("div", { class: "filtros" }, h("label", {}, "Tema o boletín", h("input", { type: "search", placeholder: "Ej.: pensiones, salud", oninput: (e) => { f.q = e.target.value; ver(); } })), h("label", {}, "Su voto", h("select", { onchange: (e) => { f.o = e.target.value; ver(); } }, [["", "Todos"], ["s", "A favor"], ["n", "En contra"], ["a", "Se abstuvo"], ["-d", "No votó"]].map(([v, t]) => h("option", { value: v }, t))))), cuenta, l.nodo);
}

export async function senador(id) {
  const [S, R, C] = await cargar("senadores", "regiones", "comunas");
  const x = S.find((z) => z.id === id);
  if (!x) return null;
  const reg = R.find((r) => r.id === x.r), otros = S.filter((z) => z.ci === x.ci && z.id !== x.id), casos = await casosDe("senador", x.id), com = C.filter((c) => c.r === x.r);
  const nodo = h("div", {}, cabecera([h("a", { href: "#senado" }, "Senado")], x, `${militancia(x.p, x.c)}. Circunscripción ${x.ci}, ${reg.largo}.`),
    h("section", { class: "seccion papel" }, h("div", { class: "caja dos" }, h("div", { class: "pila" }, h("h2", {}, "A quién representa"), h("p", {}, `A la ${reg.largo}, donde viven ${num(com.reduce((a, c) => a + (c.pob || 0), 0))} personas en ${com.length} comunas.`), h("p", {}, h("a", { href: `#region-${reg.id}` }, "Ver las autoridades de la región"))),
      h("dl", { class: "datos", style: "align-content:start" }, h("div", {}, h("dt", {}, "Pacto"), h("dd", {}, x.pa === "Independiente" ? "Fuera de pacto" : x.pa)), x.v && h("div", {}, h("dt", {}, "Votos en 2025"), h("dd", {}, `${num(x.v)}${x.vp ? ` (${pct(x.vp, 1)})` : ""}`)), h("div", {}, h("dt", {}, "Período"), h("dd", {}, `${x.desde} a ${x.hasta}`))))),
    casos,
    h("section", { class: "seccion" }, h("div", { class: "caja dos" }, h("div", { class: "pila" }, h("h2", {}, "Asistencia y votos"), h("p", {}, "Todavía no podemos mostrarlos. El Senado publica esta información en su sitio, pero bloquea las consultas automáticas que necesitamos para reunirla."), h("p", {}, enlace("https://www.senado.cl", "Consultar en el sitio del Senado"))),
      h("div", { class: "pila" }, h("h2", {}, otros.length > 1 ? "También representan a la región" : "También representa a la región"), alVer(h("div", { class: "papeleta" }, h("ul", {}, otros.map((o, i) => h("li", { style: { "--i": i } }, h("a", { class: "boleta", href: `#senador-${o.id}` }, marca(), h("span", {}, h("strong", {}, o.n), h("small", {}, militancia(o.p, o.c)))))))))))));
  return { titulo: x.n, nodo };
}
