import { h, marca, num, pct, pesos, millones, fecha, militancia, enlace, fuentes, mediana, asistencia } from "../util.js";
import { cargar } from "../datos.js";
import { barra, barras, franja } from "../graficos.js";

const FNM = ["Fundación Nueva Mente, 24 de noviembre de 2026", "https://fnmchile.substack.com/p/casi-600-millones-al-mes-en-telefonia"];
const BIO = ["BioBioChile, 23 de noviembre de 2026", "https://www.biobiochile.cl/noticias/nacional/chile/2026/11/23/la-otra-billetera-del-congreso-1-418-millones-en-un-mes-para-los-asesores-de-diputados.shtml"];

export async function gastos() {
  const [D, R] = await cargar("diputados", "regiones");
  const V = D.filter((d) => d.g), tot = V.reduce((a, d) => a + d.g[0], 0), s = (i) => V.reduce((a, d) => a + d.g[i], 0);
  const cat = [["Traslados", s(1), "Combustible, peajes, arriendo de vehículos y pasajes"], ["Difusión", s(2), "Folletos, videos, medios locales y redes sociales"], ["Arriendo de oficinas", s(3), "Sedes en el distrito"], ["Servicios menores", s(4), "Se informan como un monto global, sin detalle"], ["Telefonía", s(5), "Equipos, planes y datos"]];
  cat.push(["Otros", tot - cat.reduce((a, c) => a + c[1], 0), "Materiales de oficina, consumos básicos, correspondencia y otros"]);
  const mas = [...V].sort((a, b) => b.g[0] - a.g[0]), nreg = Object.fromEntries(R.map((r) => [r.id, r.n]));
  const fila = (d, i) => barra(h("span", {}, h("a", { href: `#diputado-${d.id}` }, d.n), h("span", { class: "nota" }, ` ${militancia(d.p, d.c)}. Distrito ${d.d}, ${nreg[d.r]}`)), pesos(d.g[0]), d.g[0] / mas[0].g[0], { i });
  const porReg = R.map((r) => { const l = V.filter((d) => d.r === r.id); return [r, l.reduce((a, d) => a + d.g[0], 0) / l.length, l.length]; }).sort((a, b) => b[1] - a[1]);
  const tr = R.map((r) => { const l = V.filter((d) => d.r === r.id); return [r, l.reduce((a, d) => a + d.g[1], 0) / l.length]; }).sort((a, b) => b[1] - a[1]);
  const nodo = h("div", {},
    h("div", { class: "caja portada" }, h("h1", {}, "En qué gastan"), h("p", { class: "entrada" }, "Además del sueldo, cada integrante de la Cámara dispone de plata para su equipo, sus oficinas, sus traslados y la difusión de su trabajo.")),
    h("section", { class: "seccion papel" }, h("div", { class: "caja" }, h("div", { class: "cifras cuatro" },
      h("div", {}, h("b", {}, "$8,2 millones"), h("span", {}, "sueldo bruto mensual aproximado de cada parlamentario")), h("div", {}, h("b", {}, "$8,1 millones"), h("span", {}, "asignación mensual para contratar a su equipo")), h("div", {}, h("b", {}, millones(tot / V.length / 3)), h("span", {}, "gasto operacional promedio por mes")), h("div", {}, h("b", {}, "$11,3 millones"), h("span", {}, "sueldo bruto mensual aproximado de la Presidencia"))),
      fuentes([["BioBioChile, 21 de septiembre de 2026, sobre sueldos, citando a El Mercurio", "https://www.biobiochile.cl/noticias/nacional/chile/2026/09/21/quienes-tienen-los-mayores-sueldos-en-el-congreso-de-chile-reciben-hasta-198-millones.shtml"], BIO, FNM]))),
    h("section", { class: "seccion" }, h("div", { class: "caja dos izq" }, h("div", { class: "enc", style: "margin:0" }, h("h2", {}, "Gastos operacionales de la Cámara"), h("p", {}, `Entre marzo y mayo de 2026 sumaron ${pesos(tot)}. Casi la mitad se fue en traslados.`), h("p", {}, `La distancia al Congreso no lo explica todo. En promedio, ${tr[0][0].n} es la región donde más se gasta en traslados (${millones(tr[0][1])} por persona) y ${tr[15][0].n}, donde menos (${millones(tr[15][1])}). La Cámara publica los pasajes aéreos en un registro aparte que aún no incorporamos, y eso puede explicar parte de la diferencia.`)),
      h("div", {}, barras(cat.map(([t, v, e], i) => barra(t, `${millones(v)} (${pct((100 * v) / tot)})`, v / cat[0][1], { i, extra: e }))), h("p", { class: "nota", style: "margin-top:16px" }, "La Fundación Nueva Mente sumó los registros que publica la Cámara. Es un centro de estudios que propone eliminar esta asignación; aquí usamos solo sus cifras."), fuentes([FNM])))),
    h("section", { class: "seccion" }, h("div", { class: "caja" }, h("div", { class: "enc" }, h("h2", {}, "La diferencia entre quien más y quien menos gastó"), h("p", {}, "Cada raya es una persona. La línea punteada marca la mitad de la Cámara.")), franja(V.map((d) => d.g[0]), null, { f: millones, min: 0 }),
      h("div", { class: "dos", style: "margin-top:36px" }, h("div", { class: "pila" }, h("h3", {}, "Los diez gastos más altos"), barras(mas.slice(0, 10).map(fila))), h("div", { class: "pila" }, h("h3", {}, "Los diez gastos más bajos"), barras(mas.slice(-10).reverse().map(fila)))),
      h("p", { style: "margin-top:26px" }, h("a", { href: "#diputados" }, "Ver a todas las personas, ordenadas por gasto")))),
    h("section", { class: "seccion" }, h("div", { class: "caja dos" }, h("div", { class: "pila" }, h("h2", {}, "Promedio según la región"), h("p", { class: "nota" }, "Gasto por persona en los tres meses."), barras(porReg.map(([r, v, n], i) => barra(h("a", { href: `#region-${r.id}` }, r.n), millones(v), v / porReg[0][1], { i })))),
      h("div", { class: "pila" }, h("h2", {}, "La plata para asesorías"), h("p", {}, "En octubre de 2026 la Cámara pagó $1.418.177.990 en personal de apoyo, con 1.098 registros. Los montos por persona van desde $4,1 millones hasta $12,5 millones en el mes."), h("p", {}, "El monto más alto incluye $2 millones para una persona que asiste a una diputada o diputado con discapacidad, un apoyo al que tiene derecho."), fuentes([BIO]),
        h("h2", { style: "margin-top:26px" }, "Y el Senado"), h("p", {}, "Tiene más de 400 asesores y gasta cerca de $700 millones al mes en ellos, según la Fundación Nueva Mente. No encontramos el detalle por persona en un formato que se pueda revisar."), fuentes([["Fundación Nueva Mente", "https://fnmchile.substack.com/p/legisladores-o-influencers-el-congreso"]]))))); 
  return { titulo: "Gastos", nodo };
}

const EST = { curso: ["En curso", "Todavía no hay una decisión final."], sancion: ["Con sanción", "Un tribunal aplicó una sanción. Indicamos si fue apelada."], favor: ["Resuelto a favor de la autoridad", "El tribunal o la Cámara rechazó la acusación."] };
const caso = (c, conNombre = true) => h("details", { class: "promesa" }, h("summary", {}, conNombre ? [`${c.n}, ${c.cargo[0].toLowerCase() + c.cargo.slice(1)}`, h("small", {}, c.tipo)] : `${c.tipo}: ${{ curso: "en curso", sancion: "con sanción", favor: "se resolvió a su favor" }[c.e]}`), h("div", { class: "cont" }, h("p", {}, c.d), h("p", {}, h("strong", {}, "Qué significa: "), c.que),
  conNombre && c.ref && h("p", {}, h("a", { href: c.ref === "comuna" ? `#comuna-${c.idr}` : `#${c.ref}-${c.idr}` }, c.ref === "comuna" ? "Ver la comuna" : "Ver su ficha")), h("p", { class: "fuente" }, `Información al ${fecha(c.fecha)}. `, c.f.length > 1 ? "Fuentes: " : "Fuente: ", c.f.map(([a, u], i) => [i ? ", " : "", enlace(u, a)]))));

/** Casos que se muestran dentro de una ficha o comuna. */
export async function casosDe(ref, id) {
  const [J] = await cargar("probidad"), l = J.casos.filter((c) => c.ref === ref && c.idr === id);
  return l.length ? h("section", { class: "seccion" }, h("div", { class: "caja dos izq" }, h("div", { class: "pila" }, h("h2", {}, "Causas y procesos"), h("p", { class: "nota" }, "Toda persona es inocente mientras un tribunal no diga lo contrario en una sentencia firme."), h("p", {}, h("a", { href: "#probidad" }, "Cómo elegimos estos casos"))), h("div", {}, l.map((c) => caso(c, ref === "comuna"))))) : null;
}

export async function probidad() {
  const [J] = await cargar("probidad");
  const G = [["Denuncia o querella", "Alguien avisa a la justicia de un posible delito. Cualquiera puede hacerlo y no prueba nada."], ["Formalización", "La fiscalía comunica a una persona, ante un juez, que la está investigando."], ["Desafuero", "Una corte permite acusar a un parlamentario en una causa penal. Sin ese paso no se le puede juzgar, porque su cargo le da fuero."], ["Condena", "Un tribunal decide que la persona es culpable. Es firme cuando ya no se puede apelar."]];
  const nodo = h("div", {},
    h("div", { class: "caja portada" }, h("h1", {}, "Probidad y justicia"), h("p", { class: "entrada" }, "Procesos contra autoridades en los que ya intervino un tribunal, la fiscalía o el Congreso.")),
    h("section", { class: "seccion papel" }, h("div", { class: "caja" }, h("div", { class: "enc" }, h("h2", {}, "Denunciar no es condenar"), h("p", {}, "Estas palabras parecen similares y significan cosas muy distintas.")), h("dl", { class: "glos" }, G.map(([t, d]) => h("div", {}, h("dt", {}, t), h("dd", {}, d)))))),
    h("section", { class: "caja seccion pila-g" }, Object.entries(EST).map(([e, [t, x]]) => { const l = J.casos.filter((c) => c.e === e); return h("div", { class: "estado" }, h("h2", { style: "font-size:1.5rem" }, `${t}: ${l.length}`), h("p", {}, x), l.map((c) => caso(c))); })),
    h("section", { class: "seccion" }, h("div", { class: "caja dos" },
      h("div", { class: "pila" }, h("h2", {}, "Cómo elegimos estos casos"), h("p", {}, "Incluimos solo hechos de 2026 en los que hubo una formalización, una decisión de una corte o de un tribunal electoral, o una votación de acusación constitucional. También mostramos los que terminaron a favor de la autoridad."), h("p", {}, "No publicamos denuncias, querellas ni reportajes que no llegaron a esa etapa. Los medios han informado de más personas del Congreso vinculadas a investigaciones; si un tribunal o la fiscalía da ese paso, el caso se puede sumar.")),
      h("div", { class: "pila" }, h("h2", {}, "Esta lista no está completa"), h("p", {}, "No existe un registro público único de causas contra autoridades. Reunimos lo que informaron medios y tribunales, y puede faltar gente. No aparecer aquí no certifica nada."), h("p", {}, "Para revisar intereses y patrimonio, consulta el sitio oficial de declaraciones: ", enlace("https://www.infoprobidad.cl", "InfoProbidad"), ". Para reuniones con autoridades, ", enlace("https://www.infolobby.cl", "InfoLobby"), "."), h("p", { class: "nota" }, `Información revisada el ${fecha(J.corte)}.`))))) ;
  return { titulo: "Probidad y justicia", nodo };
}
