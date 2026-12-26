import { h, marca, alVer, num, pct, fecha, mes, plano, militancia, nomPartido, asistencia, conJustificacion, recienLlega, asumio, participa, mediana, colorPacto, ordenPacto, PACTOS, pesos, plural, enlace, fuentes, listar } from "../util.js";
import { cargar } from "../datos.js";
import { buscador } from "../buscador.js";
import { hemiciclo, leyendaPactos, gruposAsistencia, mapaVotos, columnas, barra, barras, tramosVoto, porPartido, leyendaVotos, OPCION, comoVoto } from "../graficos.js";
import { subnav } from "./gobierno.js";

const NAV = [["congreso", "Resumen"], ["diputados", "Diputadas y diputados"], ["senado", "Senado"], ["votaciones", "Votaciones"], ["proyectos", "Proyectos de ley"], ["comisiones", "Comisiones"], ["comparar", "Comparar"]];
const cab = (t, e) => h("div", { class: "caja portada" }, h("h1", {}, t), h("p", { class: "entrada" }, e));
const CAMARA = ["Cámara de Diputadas y Diputados, datos abiertos", "https://opendata.camara.cl/"];
export const urlBoletin = (b) => `https://tramitacion.senado.cl/appsenado/templates/tramitacion/index.php?boletin_ini=${b}`;
export const urlVotacion = (id) => `https://www.camara.cl/legislacion/sala_sesiones/votacion_detalle.aspx?prmIdVotacion=${id}`;
/** Nombres de los trámites tal como los escribe la Cámara, corregidos. */
export const tramite = (t) => ({ "Otros": "Votación de procedimiento", "": "Votación de sala", "Creacion Comision Investigadora": "Creación de una comisión investigadora", "Informe Comision Investigadora": "Informe de una comisión investigadora", "Acusacion Constitucional": "Acusación constitucional", "Cambio de Trámite": "Cambio de trámite de un proyecto" })[t || ""] || t;
const campo = (t, e) => h("label", {}, t, e);
const ordenP = (C) => (p) => { const o = ["PC", "FA", "AH", "PS", "PR", "PPD", "DC", "PL", "FRVS", "IND", "PDG", "DEM", "PSC", "PCR", "EVOP", "RN", "UDI", "PNL", "REP"].indexOf(p); return o < 0 ? 99 : o; };

/** Lista larga que se muestra por partes. */
export function porPartes(items, fila, { paso = 40, clase = "", vacio = "No hay resultados con esos filtros." } = {}) {
  const ul = h("ul", { class: clase }), mas = h("button", { type: "button", class: "btn sec", style: "margin-top:20px", hidden: true });
  let n = 0;
  const agregar = () => { ul.append(...items.slice(n, n + paso).map(fila)); n = Math.min(items.length, n + paso); mas.hidden = n >= items.length; mas.textContent = `Mostrar más (quedan ${num(items.length - n)})`; };
  mas.addEventListener("click", agregar);
  const poner = (l) => { items = l; n = 0; ul.replaceChildren(); l.length ? agregar() : (ul.append(h("li", { class: "nota", style: "padding:18px 0" }, vacio)), (mas.hidden = true)); };
  poner(items);
  return { nodo: h("div", {}, ul, mas), poner };
}

export async function resumen() {
  const [D, S, C] = await cargar("diputados", "senadores", "congreso");
  const V = D.filter((d) => !d.hasta), con = V.filter((d) => !recienLlega(d));
  let pd = [], ps = [];
  const mapa = mapaVotos(V), asis = gruposAsistencia(con);
  const pr = C.proyectos, maxV = C.mas_votados[0][2];
  const aus = C.motivos, tot = aus.reduce((a, x) => a + x[1], 0);
  const nodo = h("div", {}, subnav(NAV, "congreso"),
    cab("El Congreso", "Aprueba, cambia o rechaza las leyes y fiscaliza al Gobierno. Lo forman 155 diputadas y diputados y 50 senadoras y senadores."),
    h("section", { class: "caja seccion", style: "padding-top:10px" }, h("div", { class: "dos" },
      h("div", {}, h("h2", { style: "font-size:1.5rem;margin-bottom:14px" }, "Cámara de Diputadas y Diputados"), hemiciclo(V, { titulo: "Cámara", bajo: "personas", onListo: (p) => { pd = p; } })),
      h("div", {}, h("h2", { style: "font-size:1.5rem;margin-bottom:14px" }, "Senado"), hemiciclo(S, { titulo: "Senado", bajo: "personas", filas: 4, onListo: (p) => { ps = p; } }))),
      leyendaPactos([...V, ...S], (fn) => [...pd, ...ps].forEach((p) => p.e.classList.toggle("off", !fn(p.d)))),
      h("p", { class: "nota", style: "margin-top:12px" }, "El color muestra el pacto con que cada persona fue electa y el número suma ambas cámaras. No representa el puesto físico en la sala.")),

    h("section", { class: "seccion" }, h("div", { class: "caja" },
      h("div", { class: "enc" }, h("h2", {}, "Quiénes votan parecido"), h("p", {}, "Si dos personas están cerca, votaron casi siempre igual. El mapa se calcula solo con sus votos en las votaciones que dividieron a la sala, sin mirar su partido.")),
      mapa.nodo, leyendaPactos(V.filter((d) => d.xy), mapa.filtrar),
      h("p", { class: "nota", style: "margin-top:14px" }, `El eje horizontal explica el ${pct(C.varianza[0])} de las diferencias entre las personas; el vertical, un ${pct(C.varianza[1])} más, y separa sobre todo al Partido de la Gente. Faltan cuatro personas con muy pocas votaciones.`))),

    h("section", { class: "seccion papel" }, h("div", { class: "caja dos izq" },
      h("div", { class: "enc", style: "margin:0" }, h("h2", {}, "Asistencia a la sala"), h("p", {}, `Sobre ${C.sesiones} sesiones entre el 11 de marzo y el ${fecha(C.corte)}.`), h("p", {}, h("a", { href: "#diputados" }, "Ver la lista con filtros"))),
      h("div", {}, asis.nodo, leyendaPactos(con, asis.filtrar)))),

    h("section", { class: "seccion" }, h("div", { class: "caja dos" },
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "Por qué faltan"), h("p", {}, `Motivos registrados para las ${num(tot)} inasistencias de toda la Cámara. No los mostramos por persona porque pueden revelar datos de salud.`)),
        barras(aus.slice(0, 7).map(([t, n], i) => barra(t.replace("Permiso por motivos particulares sin goce de Dieta", "Permiso sin sueldo por motivos particulares").replace("Permiso especial Comités Parlamentarios", "Permiso especial de los comités").replace("Misión oficial con aviso de salida del país", "Misión oficial en el extranjero").replace("Parental", "parental"), num(n), n / aus[0][1], { i })))),
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "Votaciones por mes"), h("p", {}, `La sala votó ${num(C.votaciones)} veces. En gris, las ${num(C.votaciones_presupuesto)} votaciones del Presupuesto 2027, que se revisa partida por partida.${C.por_mes.length > 12 ? " El gráfico muestra los últimos 12 meses." : ""}`)),
        columnas(C.por_mes.slice(-12), { parte: C.presupuesto_mes, etiqueta: (m, w) => (w < 46 ? mes(m).slice(0, 3) : mes(m).slice(0, 3)), texto: (d) => [h("b", {}, `${mes(d[0])} de ${d[0].slice(0, 4)}`), `${num(d[1])} votaciones`, C.presupuesto_mes?.[d[0]] ? h("span", {}, h("br"), `${num(C.presupuesto_mes[d[0]])} del Presupuesto`) : ""] }), fuentes([CAMARA])))),

    h("section", { class: "seccion" }, h("div", { class: "caja dos" },
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "Presentar no es aprobar"), h("p", {}, "Una moción es un proyecto que presentan parlamentarios. Un mensaje es un proyecto que envía la Presidencia, que además maneja las urgencias.")),
        barras(barra("Mociones de la Cámara ya votadas en sala", `${pr.estado_mociones.aprobado} de ${num(pr.mociones_camara)}`, pr.estado_mociones.aprobado / pr.mociones_camara), barra("Mensajes del Gobierno ya votados en la Cámara", `${pr.mensajes - pr.estado_mensajes.sin_votar} de ${pr.mensajes}`, (pr.mensajes - pr.estado_mensajes.sin_votar) / pr.mensajes, { i: 1 })),
        h("p", { class: "nota", style: "margin-top:16px" }, "Cuenta los proyectos ingresados desde el 11 de marzo de 2026. Que la sala los apruebe no significa que ya sean ley.")),
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "En qué se concentró la sala"), h("p", {}, "Proyectos con más votaciones.")), barras(C.mas_votados.slice(0, 6).map(([b, t, n], i) => barra(enlace(urlBoletin(b), t.length > 74 ? t.slice(0, t.lastIndexOf(" ", 72)) + "…" : t), num(n), n / maxV, { i })))))));
  return { titulo: "Congreso", nodo };
}

const FD = { q: "", pa: "", r: "", o: "n" };
export async function diputados() {
  const [D, R] = await cargar("diputados", "regiones");
  const V = D.filter((d) => !d.hasta);
  const ORD = { n: ["Nombre", (a, b) => a.n.localeCompare(b.n)], d: ["Distrito", (a, b) => a.d - b.d || a.n.localeCompare(b.n)], amas: ["Mayor asistencia", (a, b) => asistencia(b) - asistencia(a)], amen: ["Menor asistencia", (a, b) => asistencia(a) - asistencia(b)], inj: ["Más ausencias sin justificar", (a, b) => b.a[2] - a.a[2]], g: ["Mayor gasto", (a, b) => (b.g?.[0] || 0) - (a.g?.[0] || 0)], m: ["Más proyectos presentados", (a, b) => suma(b.m) - suma(a.m)] };
  const suma = (m) => m[0] + m[1] + m[2];
  const cuenta = h("p", { class: "nota", role: "status" });
  const l = porPartes([], (d) => h("li", {}, h("a", { class: "item", href: `#diputado-${d.id}` }, h("i", { class: "punto", style: { "--c": colorPacto(d.pa) } }),
    h("span", { class: "q" }, h("strong", {}, d.n), h("small", {}, `${militancia(d.p, d.c)}. Distrito ${d.d}`)),
    h("span", { class: "v" }, recienLlega(d) ? "sin dato" : pct(asistencia(d)), h("small", {}, recienLlega(d) ? asumio(d).toLowerCase() : conJustificacion(d) ? "asistencia, con justificación" : "asistencia")), h("span", { class: "v" }, num(suma(d.m)), h("small", {}, "proyectos")), h("span", { class: "v" }, d.g ? pesos(d.g[0]) : "sin dato", h("small", {}, "gasto en 3 meses")))), { clase: "lista" });
  const ver = () => {
    const q = plano(FD.q), x = V.filter((d) => (!q || plano(d.nc + " " + d.n).includes(q)) && (!FD.pa || d.pa === FD.pa) && (!FD.r || d.r === +FD.r)).sort(ORD[FD.o][1]);
    cuenta.textContent = plural(x.length, "persona", "personas"); l.poner(x);
  };
  const sel = (k, ops) => h("select", { onchange: (e) => { FD[k] = e.target.value; ver(); } }, ops.map(([v, t]) => h("option", { value: v, selected: String(FD[k]) === String(v) }, t)));
  const nodo = h("div", {}, subnav(NAV, "diputados"), cab("Diputadas y diputados", "Representan a los 28 distritos del país por cuatro años. Abre una ficha para ver su asistencia, sus votos, sus proyectos y sus gastos."),
    h("section", { class: "caja", style: "padding-bottom:60px" }, h("div", { class: "filtros" }, campo("Nombre", h("input", { type: "search", value: FD.q, oninput: (e) => { FD.q = e.target.value; ver(); } })), campo("Pacto", sel("pa", [["", "Todos"], ...ordenPacto.map((p) => [p, p])])),
      campo("Región", sel("r", [["", "Todas"], ...R.map((r) => [r.id, r.n])])), campo("Ordenar por", sel("o", Object.entries(ORD).map(([k, v]) => [k, v[0]])))), cuenta, l.nodo,
      h("p", { class: "nota", style: "margin-top:26px" }, "Estar arriba o abajo en una lista no dice por sí solo si alguien trabaja bien. Una licencia médica cambia mucho la asistencia, y el gasto depende también del distrito y de cuántas oficinas atiende."), fuentes([CAMARA, ["Fundación Nueva Mente, gastos operacionales", "https://fnmchile.substack.com/p/casi-600-millones-al-mes-en-telefonia"]])));
  ver();
  return { titulo: "Diputadas y diputados", nodo };
}

export async function senado() {
  const [S, R] = await cargar("senadores", "regiones");
  const nodo = h("div", {}, subnav(NAV, "senado"), cab("Senado", "Cincuenta senadoras y senadores representan a las regiones por ocho años. La mitad se renueva cada cuatro."),
    h("section", { class: "caja dos der-ch", style: "padding-bottom:60px" },
      alVer(h("div", { class: "papeleta" }, R.map((r) => [h("h3", {}, r.largo), h("ul", { class: "compacta" }, S.filter((x) => x.r === r.id).map((x, i) => h("li", { style: { "--i": i } }, h("a", { class: "boleta", href: `#senador-${x.id}` }, marca(), h("span", {}, h("strong", {}, x.n), h("small", {}, militancia(x.p, x.c)), h("small", {}, `Hasta marzo de ${x.hasta}`))))))]))),
      h("div", { class: "pila" }, hemiciclo(S, { titulo: "Senado", bajo: "personas", filas: 4 }), leyendaPactos(S),
        h("div", { class: "aviso" }, h("h2", { style: "font-size:1.2rem;margin-bottom:6px" }, "Por qué hay menos datos"), h("p", {}, "El sitio del Senado bloquea las consultas automáticas, así que no pudimos reunir la asistencia ni los votos de cada persona. Preferimos decirlo antes que completar con estimaciones."), h("p", { style: "margin-top:8px" }, enlace("https://www.senado.cl", "Ir al sitio del Senado"))), fuentes([["Wikipedia, elecciones parlamentarias de 2021 y 2025", "https://es.wikipedia.org/wiki/Elecciones_parlamentarias_de_Chile_de_2025"]]))));
  return { titulo: "Senado", nodo };
}

const FV = { q: "", t: "" };
export async function votaciones() {
  const [C, D, P, W] = await cargar("congreso", "diputados", "proyectos", "votos");
  const nomP = Object.fromEntries(P.map((p) => [p.b, p.n])), ord = ordenP(C);
  const detalle = (k) => {
    const g = { s: [], n: [], a: [], x: [] };
    for (const d of D) { const o = W.matriz[d.id][k]; if (o !== ".") g[g[o] ? o : "x"].push(d); }
    if (!g.s.length && !g.n.length && !g.a.length) return h("p", { class: "nota" }, "La Cámara no publicó el voto de cada persona en esta votación.");
    return h("div", { class: "dos", style: "margin-top:12px" }, [["s", "A favor"], ["n", "En contra"], ["a", "Se abstuvieron"], ["x", "No votaron"]].filter(([z]) => g[z].length).map(([z, t]) => h("div", {}, h("h4", {}, `${t}: ${g[z].length}`), h("p", { style: "font-size:1rem" }, g[z].sort((a, b) => a.n.localeCompare(b.n)).map((d, i) => [i ? ", " : "", h("a", { href: `#diputado-${d.id}` }, d.n)])))));
  };
  const abrible = (k, t = "Ver quién votó qué") => { const c = h("div", {}); return h("details", { class: "promesa", style: "border:0", ontoggle: (e) => { if (e.target.open && !c.firstChild) c.append(detalle(k)); } }, h("summary", { style: "font-size:1rem;padding-block:10px;width:fit-content" }, t), c); };
  const cuenta = h("p", { class: "nota", role: "status" });
  const l = porPartes([], (k) => { const v = W.votaciones[k]; return h("li", {}, h("strong", {}, v[2] ? nomP[v[2]] || tramite(v[5]) : tramite(v[5])), v[2] && v[5] && v[5] !== nomP[v[2]] ? h("span", { class: "nota" }, v[5].length > 160 ? v[5].slice(0, 158) + "…" : v[5]) : null,
    h("span", { class: "nota" }, `${fecha(v[1])}. ${v[6] ? "Aprobado" : "Rechazado"}: ${v[7]} a favor, ${v[8]} en contra, ${plural(v[9], "abstención", "abstenciones")}. `, enlace(urlVotacion(v[0]), "Ver en la Cámara")), abrible(k)); }, { clase: "lista-s", paso: 20 });
  const base = W.votaciones.map((v, k) => k).reverse();
  const ver = () => { const q = plano(FV.q).split(/\s+/).filter(Boolean); const x = base.filter((k) => { const v = W.votaciones[k]; if (FV.t === "sinp" && v[2] === "18702-05") return false; if (FV.t === "r" && v[6]) return false; if (FV.t === "p" && Math.abs(v[7] - v[8]) > 5) return false; const t = plano(`${v[2] || ""} ${nomP[v[2]] || ""} ${v[5]}`); return q.every((z) => t.includes(z)); }); cuenta.textContent = plural(x.length, "votación", "votaciones"); l.poner(x); };
  const nodo = h("div", {}, subnav(NAV, "votaciones"), cab("Votaciones de la Cámara", "Qué se votó, cuál fue el resultado y cómo votó cada persona."),
    h("section", { class: "caja", style: "padding-bottom:56px" }, h("div", { class: "enc" }, h("h2", {}, "Las que más se discutieron"), h("p", {}, "Elegimos votaciones en general de proyectos conocidos. Abre una para ver partido por partido.")), leyendaVotos(),
      alVer(h("div", { style: "margin-top:24px" }, C.destacadas.map((v) => h("div", { class: "vota" }, h("h3", {}, v.titulo), h("p", {}, `${v.que} ${fecha(v.f)}, ${v.ok ? "aprobado" : "rechazado"}.`), tramosVoto([v.si, v.no, v.ab, Object.values(v.partidos).reduce((a, x) => a + x[3], 0)], { nombre: v.titulo }),
        h("details", { class: "promesa", style: "border:0" }, h("summary", { style: "font-size:1rem;padding-block:10px;width:fit-content" }, "Ver por partido y por persona"), porPartido(v.partidos, ord), detalle(v.k))))))),
    h("section", { class: "seccion", style: "border-top:1px solid var(--linea)" }, h("div", { class: "caja" }, h("div", { class: "enc" }, h("h2", {}, "Todas las votaciones"), h("p", {}, "Desde que asumió la Cámara actual, el 11 de marzo de 2026.")),
      h("div", { class: "filtros" }, campo("Palabra o número de boletín", h("input", { type: "search", placeholder: "Ej.: pesca, 18702-05", value: FV.q, oninput: (e) => { FV.q = e.target.value; ver(); } })), campo("Mostrar", h("select", { onchange: (e) => { FV.t = e.target.value; ver(); } }, [["", "Todas"], ["sinp", "Sin las del Presupuesto 2027"], ["r", "Solo rechazadas"], ["p", "Las más estrechas (5 votos o menos)"]].map(([v, t]) => h("option", { value: v, selected: FV.t === v }, t))))), cuenta, l.nodo, fuentes([CAMARA]))));
  ver();
  return { titulo: "Votaciones", nodo };
}

export const ESTADO_P = { aprobado: "Aprobado en la sala de la Cámara", rechazado: "Rechazado en la sala de la Cámara", sin_votar: "Sin votación en la sala de la Cámara" };
export const filaProyecto = (p, D) => h("li", {}, h("strong", {}, p.n), h("span", { class: "nota" }, `${p.i === "M" ? "Mensaje del Gobierno" : `Moción de ${p.o === "C" ? "la Cámara" : "el Senado"}`.replace("de el", "del")}. Ingresó el ${fecha(p.f)}. ${ESTADO_P[p.e]}${p.u ? `, última votación el ${fecha(p.u)}` : ""}. `, enlace(urlBoletin(p.b), `Boletín ${p.b}`)),
  D && p.au.length ? h("span", { class: "nota" }, "Presentado por ", p.au.map((a) => D[a]).filter(Boolean).map((d, i) => [i ? ", " : "", h("a", { href: `#diputado-${d.id}` }, d.n)])) : null);

const FP = { q: "", i: "", e: "" };
export async function proyectos() {
  const [P, D] = await cargar("proyectos", "diputados");
  const porId = Object.fromEntries(D.map((d) => [d.id, d])), cuenta = h("p", { class: "nota", role: "status" });
  const l = porPartes([], (p) => filaProyecto(p, porId), { clase: "lista-s", paso: 25 });
  const ver = () => { const q = plano(FP.q).split(/\s+/).filter(Boolean); const x = P.filter((p) => { if (FP.i && (p.i === "M" ? "M" : p.o) !== FP.i) return false; if (FP.e && p.e !== FP.e) return false; const t = plano(p.b + " " + p.n); return q.every((z) => t.includes(z)); }); cuenta.textContent = plural(x.length, "proyecto", "proyectos"); l.poner(x); };
  const sel = (k, o) => h("select", { onchange: (e) => { FP[k] = e.target.value; ver(); } }, o.map(([v, t]) => h("option", { value: v, selected: FP[k] === v }, t)));
  const nodo = h("div", {}, subnav(NAV, "proyectos"), cab("Proyectos de ley", "Los que ingresaron desde el 11 de marzo de 2026 y los anteriores que la Cámara ha votado desde entonces."),
    h("section", { class: "caja", style: "padding-bottom:60px" }, h("div", { class: "filtros" }, campo("Palabra o boletín", h("input", { type: "search", placeholder: "Ej.: educación, agua", value: FP.q, oninput: (e) => { FP.q = e.target.value; ver(); } })),
      campo("Quién lo presentó", sel("i", [["", "Todos"], ["M", "El Gobierno"], ["C", "Diputadas y diputados"], ["S", "Senadoras y senadores"]])), campo("En qué está", sel("e", [["", "Todos"], ["aprobado", "Aprobado en la sala"], ["rechazado", "Rechazado en la sala"], ["sin_votar", "Sin votación en la sala"]]))), cuenta, l.nodo,
      h("p", { class: "nota", style: "margin-top:24px" }, "El estado corresponde a la sala de la Cámara. Para saber si ya es ley, abre el boletín en el sitio del Congreso."), fuentes([CAMARA])));
  ver();
  return { titulo: "Proyectos de ley", nodo };
}

export async function comisiones() {
  const [K, D] = await cargar("comisiones", "diputados");
  const m = Object.fromEntries(D.map((d) => [d.id, d]));
  const lim = (n) => { const t = n.replace(/["”]\.?$/, ""); return t[0].toUpperCase() + t.slice(1); };
  const bloque = (t, exp, tipo) => h("section", { class: "seccion", style: "padding-top:10px;border:0" }, h("div", { class: "enc", style: "margin-bottom:12px" }, h("h2", {}, t), h("p", {}, exp)),
    K.filter((k) => k.t === tipo).sort((a, b) => a.n.localeCompare(b.n)).map((k) => h("details", { class: "promesa" }, h("summary", {}, lim(k.n)), h("div", { class: "cont" }, m[k.pres] && h("p", {}, "Preside ", h("a", { href: `#diputado-${k.pres}` }, m[k.pres].n)), h("p", {}, `Integrantes (${k.ig.length}): `, k.ig.map((i) => m[i]).filter(Boolean).sort((a, b) => a.n.localeCompare(b.n)).map((d, i) => [i ? ", " : "", h("a", { href: `#diputado-${d.id}` }, d.n)]))))));
  const nodo = h("div", {}, subnav(NAV, "comisiones"), cab("Comisiones de la Cámara", "Grupos de trabajo donde se estudian los proyectos en detalle antes de que lleguen a la sala."),
    h("div", { class: "caja" }, bloque("Permanentes", "Funcionan siempre y cada una ve un tema.", "Permanente"), bloque("Investigadoras", "Se crean para fiscalizar actos del Gobierno y terminan con un informe.", "Especial Investigadora"), h("p", { class: "nota" }, "La Cámara no publica en sus datos abiertos la asistencia de cada persona a las comisiones."), fuentes([CAMARA]), h("div", { style: "height:50px" })));
  return { titulo: "Comisiones", nodo };
}

export async function comparar(a, b) {
  const [D, C] = await cargar("diputados", "congreso");
  const m = Object.fromEntries(D.map((d) => [d.id, d])), A = m[a], B = m[b];
  const e = [A, B], unicos = (i) => (o) => o.href.startsWith("#diputado-") && o.href !== `#diputado-${e[1 - i]?.id}`;
  const ir = () => { if (e[0] && e[1]) location.hash = `comparar-${e[0].id}-${e[1].id}`; };
  const caja = (i, t) => { const x = buscador({ etiqueta: t, ejemplo: "Escribe un nombre o apellido", solo: unicos(i), alElegir: (o) => { e[i] = m[o.href.slice(10)]; ir(); } }); if (e[i]) x.escribir(e[i].n); return x; };
  let res = null;
  if (A && B) {
    const [W] = await cargar("votos");
    const x = W.matriz[A.id], y = W.matriz[B.id]; let ig = 0, n = 0; const dif = [];
    W.votaciones.forEach((v, k) => { if ("sn".includes(x[k]) && "sn".includes(y[k])) { n++; if (x[k] === y[k]) ig++; } });
    const fila = (t, f) => h("tr", {}, h("th", { scope: "row" }, t), h("td", {}, f(A)), h("td", {}, f(B)));
    res = h("div", {}, h("div", { class: "cifras", style: "margin:34px 0" }, h("div", {}, h("b", {}, n ? pct((100 * ig) / n) : "sin dato"), h("span", {}, `de las veces votaron igual (${num(ig)} de ${num(n)} votaciones en que ambos votaron a favor o en contra)`))),
      h("div", { class: "desliza" }, h("table", { style: "min-width:520px" }, h("thead", {}, h("tr", {}, h("td", {}), [A, B].map((d) => h("th", { scope: "col" }, h("a", { href: `#diputado-${d.id}`, style: "font:700 1.2rem/1.2 Gabarito,sans-serif" }, d.n))))),
        h("tbody", {}, fila("Partido", (d) => militancia(d.p, d.c)), fila("Pacto", (d) => d.pa), fila("Distrito", (d) => String(d.d)), fila("Asistencia", (d) => `${pct(asistencia(d))} (${d.a[1]} ausencias justificadas, ${d.a[2]} sin justificar)`), fila("Participó en votaciones", (d) => pct(participa(d))), fila("Votó como el Partido Republicano en votaciones divididas", (d) => pct(d.rep)), fila("Proyectos presentados desde marzo", (d) => num(d.m[0] + d.m[1] + d.m[2])), fila("Gasto operacional, marzo a mayo", (d) => (d.g ? pesos(d.g[0]) : "sin dato"))))),
      h("h2", { style: "margin:44px 0 16px" }, "En los temas más discutidos"), h("div", { class: "desliza" }, h("table", { style: "min-width:520px" }, h("tbody", {}, C.destacadas.map((v) => h("tr", {}, h("th", { scope: "row" }, v.titulo), h("td", {}, comoVoto(x[v.k])), h("td", {}, comoVoto(y[v.k]))))))));
  }
  const nodo = h("div", {}, subnav(NAV, "comparar"), cab("Comparar", "Elige a dos personas de la Cámara y mira en qué se parecen y en qué no."), h("section", { class: "caja", style: "padding-bottom:70px" }, h("div", { class: "dos" }, caja(0, "Primera persona"), caja(1, "Segunda persona")), res || h("p", { class: "ejemplos", style: "margin-top:24px" }, "Por ejemplo,", h("a", { href: "#comparar-1009-1116" }, "Jorge Alessandri y Felipe Camaño"), "o", h("a", { href: "#comparar-1009-1059" }, "Jorge Alessandri y Ximena Ossandón"), "que integran la mesa directiva")));
  return { titulo: A && B ? `${A.n} y ${B.n}` : "Comparar", nodo };
}
