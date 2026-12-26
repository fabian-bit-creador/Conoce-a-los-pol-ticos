import { h, marca, alVer, num, pct, pesos, millones, plano, fecha, militancia, plural, enlace, fuentes, mediana, asistencia, conJustificacion, recienLlega, asumio } from "../util.js";
import { cargar } from "../datos.js";
import { buscador } from "../buscador.js";
import { metrica, barra, barras, columnas } from "../graficos.js";
import { casosDe } from "./gastos.js";

const boleta = (href, n, sub, dato, i = 0) => h("li", { style: { "--i": i % 9 } }, h(href ? "a" : "div", { class: "boleta", href }, marca(), h("span", {}, h("strong", {}, n), sub && h("small", {}, sub)), dato && h("span", { class: "dato" }, dato)));
const dDato = (d) => (recienLlega(d) ? asumio(d) : [h("b", {}, pct(asistencia(d))), conJustificacion(d) ? " de asistencia, con faltas justificadas" : " de asistencia"]);

export async function inicio() {
  const [R, C] = await cargar("regiones", "comunas");
  const nodo = h("div", {},
    h("div", { class: "caja portada" }, h("h1", {}, "Regiones y comunas"), h("p", { class: "entrada" }, "Los gobiernos regionales y las municipalidades deciden sobre lo que ves todos los días: plazas, basura, calles locales, consultorios y proyectos de la región."), h("div", { style: "margin-top:14px" }, buscador({ etiqueta: "Busca tu comuna o región", ejemplo: "Ej.: Coihueco" }))),
    h("section", { class: "caja seccion", style: "padding-top:14px" }, h("div", { class: "enc" }, h("h2", {}, "Las 16 regiones"), h("p", {}, "Cada una elige una gobernadora o un gobernador y un consejo regional.")),
      alVer(h("div", { class: "papeleta" }, h("ul", { class: "compacta" }, R.map((r, i) => boleta(`#region-${r.id}`, r.n, `${r.gob}. ${militancia(r.p, r.c)}`, `${C.filter((c) => c.r === r.id).length} comunas`, i))))), fuentes([["Wikipedia, gobernadores regionales", R[0].f]])));
  return { titulo: "Regiones y comunas", nodo };
}

export async function region(id) {
  const [R, C, D, S] = await cargar("regiones", "comunas", "diputados", "senadores");
  const r = R.find((x) => x.id === +id);
  if (!r) return null;
  const com = C.filter((c) => c.r === r.id).sort((a, b) => a.n.localeCompare(b.n)), dip = D.filter((d) => d.r === r.id && !d.hasta), sen = S.filter((s) => s.r === r.id);
  const prov = [...new Set(r.cores.map((c) => c[3]))];
  const nodo = h("div", {},
    h("div", { class: "caja ficha-cab" }, h("p", { class: "migas" }, h("a", { href: "#territorio" }, "Regiones y comunas")), h("h1", {}, r.largo), h("p", { class: "entrada" }, `${num(com.reduce((a, c) => a + (c.pob || 0), 0))} habitantes en ${com.length} comunas, según el Censo 2024.`)),
    h("section", { class: "caja dos der-ch", style: "padding-bottom:56px" },
      alVer(h("div", { class: "papeleta" }, h("h3", {}, "Gobierno regional"), h("ul", {}, boleta(null, r.gob, `Gobernador regional. ${militancia(r.p, r.c)}`, [`desde ${r.desde}`])),
        h("h3", {}, "Senado", h("small", {}, plural(sen.length, "persona", "personas"))), h("ul", { class: "compacta" }, sen.map((s, i) => boleta(`#senador-${s.id}`, s.n, militancia(s.p, s.c), null, i))),
        h("h3", {}, "Cámara", h("small", {}, `${dip.length} personas en ${plural(r.distritos.length, "distrito", "distritos")}`)), r.distritos.map((q) => [r.distritos.length > 1 && h("p", { style: "margin-top:14px;font-weight:700" }, `Distrito ${q}`), h("ul", { class: "compacta" }, dip.filter((d) => d.d === q).map((d, i) => boleta(`#diputado-${d.id}`, d.n, militancia(d.p, d.c), dDato(d), i)))]),
        h("h3", {}, "Consejo regional (CORE)", h("small", {}, plural(r.cores.length, "persona", "personas"))), prov.map((p) => [prov.length > 1 && h("p", { style: "margin-top:14px;font-weight:700" }, p), h("ul", { class: "compacta" }, r.cores.filter((c) => c[3] === p).map((c, i) => boleta(null, c[0], militancia(c[1], c[2]), null, i)))]))),
      h("div", { class: "pila-g" }, h("div", { class: "pila" }, h("h2", { style: "font-size:1.5rem" }, "Comunas"), h("ul", { class: "columnas", style: "columns:2 130px" }, com.map((c) => h("li", {}, h("a", { href: `#comuna-${c.id}`, style: "padding:0" }, c.n))))),
        h("div", { class: "pila" }, h("h2", { style: "font-size:1.5rem" }, "Qué hace el gobierno regional"), h("p", {}, "Decide en qué invertir el Fondo Nacional de Desarrollo Regional: caminos, cuarteles, consultorios, agua potable rural. La gobernadora o el gobernador propone y el CORE aprueba o rechaza."), h("p", {}, h("a", { href: "#como-funciona" }, "Más sobre cómo funciona"))),
        fuentes([["Wikipedia, gobernadores regionales", r.f], ["Wikipedia, consejeros regionales", "https://es.wikipedia.org/wiki/Consejo_regional_de_Chile"]]))));
  return { titulo: r.largo, nodo };
}

export async function comuna(id) {
  const [C, R, D, S, G] = await cargar("comunas", "regiones", "diputados", "senadores", "gobierno");
  const c = C.find((x) => x.id === +id);
  if (!c) return null;
  const r = R.find((x) => x.id === c.r), dip = D.filter((d) => d.d === c.d && !d.hasta), sen = S.filter((s) => s.ci === c.ci), f = c.fin, u = f.ingreso[2] != null ? 2 : 1, anio = 2023 + u, casos = await casosDe("comuna", c.id);
  const tiene = f.ingreso[u] != null, col = (k) => C.map((x) => x.fin[k][u]), mil = (v) => `$${num(v)} mil`;
  const gastos = [["Funcionamiento interno", f.g_interna[u], "Sueldos, edificios y administración"], ["Servicios a la comunidad", f.g_comunidad[u], "Basura, luz de las calles, plazas"], ["Programas sociales", f.g_social[u], "Ayudas y apoyo a familias"], ["Actividades municipales", f.g_actividades[u], "Fiestas, aniversarios y ceremonias"], ["Programas recreacionales", f.g_recreacion[u], "Deporte y recreación"], ["Programas culturales", f.g_cultura[u], ""]].filter((x) => x[1] != null).sort((a, b) => b[1] - a[1]);
  const nodo = h("div", {},
    h("div", { class: "caja ficha-cab" }, h("p", { class: "migas" }, h("a", { href: `#region-${r.id}` }, r.largo)), h("h1", {}, c.n), h("p", { class: "entrada" }, `${c.pob ? num(c.pob) + " habitantes. " : ""}Pertenece al distrito ${c.d} y a la circunscripción senatorial ${c.ci}.`)),
    h("section", { class: "caja dos der-ch", style: "padding-bottom:56px" },
      alVer(h("div", { class: "papeleta" }, h("h2", { style: "margin-bottom:26px" }, "Quienes te representan"),
        h("h3", {}, "Tu municipalidad", h("small", {}, "2024 a 2028")), h("ul", {}, boleta(null, c.alc || "Por confirmar", c.alc ? `Alcaldía. ${militancia(c.p, c.c)}` : "Alcaldía", null)), c.nota && h("p", { class: "nota", style: "margin-top:10px" }, `${c.nota}. `, c.notaf && enlace(c.notaf, "Fuente")),
        c.con ? [h("p", { style: "margin-top:18px;font-weight:700" }, `Concejo municipal, ${c.con.length} personas`), h("ul", { class: "compacta" }, c.con.map((k, i) => boleta(null, k[0], militancia(k[1], k[2]), null, i)))] : h("p", { style: "margin-top:16px" }, "Aún no tenemos una lista confiable de quienes integran el concejo municipal de esta comuna. La municipalidad debe publicarla en su portal de transparencia."),
        h("h3", {}, "Tu región"), h("ul", {}, boleta(`#region-${r.id}`, r.gob, `Gobernador regional. ${militancia(r.p, r.c)}`, `${r.cores.length} consejeros regionales`)),
        h("h3", {}, "Tu distrito en la Cámara", h("small", {}, `Distrito ${c.d}`)), h("ul", {}, dip.map((d, i) => boleta(`#diputado-${d.id}`, d.n, militancia(d.p, d.c), dDato(d), i))),
        h("h3", {}, "Tu región en el Senado"), h("ul", {}, sen.map((s, i) => boleta(`#senador-${s.id}`, s.n, militancia(s.p, s.c), `hasta ${s.hasta}`, i))),
        h("h3", {}, "La Presidencia"), h("ul", {}, boleta("#gobierno", G.presidente.n, militancia(G.presidente.p), "hasta 2030")))),
      h("div", { class: "pila-g" },
        h("div", { class: "pila" }, h("h2", { style: "font-size:1.5rem" }, "¿A quién acudir?"), h("p", {}, "Por basura, plazas, permisos o ayuda social, a la municipalidad. Por una inversión regional, al gobierno regional. Por una ley, a tus diputados y senadores."), h("p", {}, h("a", { href: "#como-funciona" }, "Ver la guía completa"))),
        h("div", { class: "pila" }, h("h2", { style: "font-size:1.5rem" }, "Cómo participar"), h("p", {}, "Las sesiones del concejo municipal son públicas: puedes asistir y leer sus actas. También puedes pedir información por la Ley de Transparencia, y deben responder en 20 días hábiles."), h("p", {}, enlace("https://www.portaltransparencia.cl", "Pedir información pública"))),
        c.part != null && h("div", { class: "pila" }, h("h2", { style: "font-size:1.5rem" }, "Participación electoral"), h("p", {}, `En noviembre de 2025 votó el ${pct(c.part, 1)} del padrón de la comuna. En el país fue el 85,4%.`)))),
    casos,
    h("section", { class: "seccion" }, h("div", { class: "caja" }, h("div", { class: "enc" }, h("h2", {}, "La plata de tu municipalidad"), h("p", {}, tiene ? `Cada raya gris es una comuna de Chile y la azul es la tuya. Datos de ${anio}.` : "La municipalidad no tiene datos financieros publicados para 2024 ni 2025.")),
      tiene && [h("div", { class: "metricas" },
        metrica({ titulo: "Dinero disponible por habitante", valor: mil(f.disp_hab[u]), chico: "al año", valores: col("disp_hab"), propio: f.disp_hab[u], op: { f: mil, min: 0, max: 3300, nombre: "Comuna del medio", quienes: "comunas" }, texto: "Las comunas con muy poca población quedan al extremo derecho." }),
        metrica({ titulo: "Ingresos que genera la propia comuna", valor: pct(f.pct_propios[u], 1), chico: "del total", valores: col("pct_propios"), propio: f.pct_propios[u], op: { f: pct, min: 0, max: 82, nombre: "Comuna del medio", quienes: "comunas" }, texto: "Patentes, permisos de circulación, contribuciones y derechos." }),
        metrica({ titulo: "Dependencia del Fondo Común Municipal", valor: pct(f.pct_fcm[u], 1), chico: "del total", valores: col("pct_fcm"), propio: f.pct_fcm[u], op: { f: pct, min: 0, max: 100, nombre: "Comuna del medio", quienes: "comunas" }, texto: "Es un fondo solidario: las comunas con más ingresos aportan a las que tienen menos." }),
        h("div", { class: "metrica" }, h("h3", {}, "Ingresos totales por año"), h("p", { class: "nota" }, "En millones de pesos de cada año."), columnas([["2023", Math.round(f.ingreso[0] / 1000)], ["2024", Math.round(f.ingreso[1] / 1000)], ["2025", Math.round(f.ingreso[2] / 1000)]].filter((x) => x[1]), { alto: 170, etiqueta: (a) => a, texto: (x) => [h("b", {}, x[0]), `$${num(x[1])} millones`] }))),
        h("div", { class: "dos izq", style: "margin-top:52px" }, h("div", { class: "pila" }, h("h3", { style: "font-size:1.5rem" }, "En qué la gasta"), h("p", {}, `El municipio informó un gasto total de ${millones(f.gasto[u] * 1000)} en ${anio}. Mostramos las áreas que publica la Biblioteca del Congreso; no suman todo el gasto.`), f.g_representacion[u] != null && h("p", {}, f.g_representacion[u] ? `En gastos de representación, protocolo y ceremonial fueron ${pesos(f.g_representacion[u] * 1000)}.` : "No informó gastos de representación, protocolo y ceremonial.")), barras(gastos.map(([t, v, e], i) => barra(t, millones(v * 1000), gastos[0][1] ? v / gastos[0][1] : 0, { i, extra: e }))))],
      fuentes([["Biblioteca del Congreso Nacional, reporte comunal 2026", `https://www.bcn.cl/siit/reportescomunales/comunas_v.html?anno=2026&idcom=${c.id}`], ["Wikipedia, para partidos y concejos", "https://es.wikipedia.org/wiki/Elecciones_municipales_de_Chile_de_2024"]]))));
  return { titulo: c.n, nodo };
}
