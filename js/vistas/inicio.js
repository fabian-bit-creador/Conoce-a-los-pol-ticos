import { h, marca, alVer, num, pct, fecha, asistencia, recienLlega, mediana, millones, fuentes, colorPacto } from "../util.js";
import { cargar } from "../datos.js";
import { buscador } from "../buscador.js";
import { hemiciclo, leyendaPactos, gruposAsistencia, tramosVoto, leyendaVotos } from "../graficos.js";
import { ESTADOS, iconoEstado } from "./gobierno.js";

export async function inicio() {
  const [D, C, G] = await cargar("diputados", "congreso", "gobierno");
  const V = D.filter((d) => !d.hasta), con = V.filter((d) => !recienLlega(d));
  let puntos = [];
  const hem = hemiciclo(V, { titulo: "Cámara de Diputadas y Diputados", bajo: "diputadas y diputados", onListo: (p) => { puntos = p; } });
  const asis = gruposAsistencia(con);
  const total = D.reduce((a, d) => a + (d.g?.[0] || 0), 0);
  const dest = C.destacadas.slice(0, 3);
  const estados = Object.keys(ESTADOS).map((e) => [e, G.promesas.filter((p) => p.e === e).length]);

  const nodo = h("div", {},
    h("section", { class: "caja heroe" },
      h("div", { class: "pila" },
        h("h1", {}, "¿Quién te representa y cómo trabaja?"),
        h("p", { class: "entrada" }, "Escribe tu comuna y mira quiénes son tus autoridades, cuánto asisten, cómo votan y cuánto gastan."),
        h("div", {}, buscador({ etiqueta: "Tu comuna, o el nombre de una autoridad" }),
          h("p", { class: "ejemplos" }, "Prueba con", h("a", { href: "#comuna-13119" }, "Maipú"), h("a", { href: "#comuna-8101" }, "Concepción"), h("a", { href: "#comuna-2101" }, "Antofagasta"), h("a", { href: "#comuna-9101" }, "Temuco")))),
      h("div", {}, hem, leyendaPactos(V, (fn) => puntos.forEach((p) => p.e.classList.toggle("off", !fn(p.d)))),
        h("p", { class: "fuente" }, "Cada punto es una persona y el color muestra el pacto con que fue electa. Toca uno para abrir su ficha."))),

    h("section", { class: "seccion papel" }, h("div", { class: "caja dos izq" },
      h("div", { class: "enc", style: "margin:0" }, h("h2", {}, "¿Van a trabajar?"),
        h("p", {}, `La mitad de la Cámara asistió al ${pct(mediana(con.map(asistencia)))} o más de las ${C.sesiones} sesiones de sala desde el 11 de marzo de 2026.`),
        h("p", {}, "Una inasistencia puede estar justificada por enfermedad, permiso parental o una misión oficial. Al tocar un punto ves cuántas lo están."),
        h("p", {}, h("a", { href: "#diputados" }, "Ver la lista completa de la Cámara"))),
      h("div", {}, asis.nodo, leyendaPactos(con, asis.filtrar)))),

    h("section", { class: "seccion" }, h("div", { class: "caja" },
      h("div", { class: "enc" }, h("h2", {}, "Cómo se decidieron tres temas importantes"), h("p", {}, "Resultado de la votación en general en la Cámara. Abre cada tema para ver qué hizo cada partido y cada persona.")),
      alVer(h("div", {}, dest.map((v) => h("div", { class: "vota" }, h("h3", {}, h("a", { href: `#votaciones` }, v.titulo)), h("p", {}, `${v.que} Se votó el ${fecha(v.f)}.`),
        tramosVoto([v.si, v.no, v.ab, Object.values(v.partidos).reduce((a, x) => a + x[3], 0)], { nombre: v.titulo }))))), leyendaVotos())),

    h("section", { class: "seccion" }, h("div", { class: "caja dos" },
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "Lo prometido y lo cumplido"), h("p", {}, `Seguimos ${G.promesas.length} compromisos del Gobierno con hechos que se pueden comprobar.`)),
        h("ul", { class: "lista-s" }, estados.map(([e, n]) => h("li", { style: "grid-template-columns:1fr auto;align-items:center" }, h("span", { class: "chapa" }, iconoEstado(e), ESTADOS[e][0]), h("b", { style: "font:800 1.6rem/1 Gabarito,sans-serif" }, String(n))))),
        h("p", { style: "margin-top:18px" }, h("a", { href: "#promesas" }, "Revisar cada compromiso"))),
      h("div", {}, h("div", { class: "enc" }, h("h2", {}, "En qué se va la plata"), h("p", {}, "Las diputadas y los diputados reciben una asignación para arriendos, difusión, traslados y otros gastos de su labor.")),
        h("div", { class: "cifras" }, h("div", {}, h("b", {}, millones(total)), h("span", {}, "gastó la Cámara en estos ítems entre marzo y mayo de 2026")),
          h("div", {}, h("b", {}, millones(total / 155)), h("span", {}, "en promedio por persona en esos meses"))),
        h("p", { style: "margin-top:22px" }, h("a", { href: "#gastos" }, "Ver quién gastó más y en qué"))))),

    h("section", { class: "seccion" }, h("div", { class: "caja dos der-ch" },
      h("div", { class: "enc", style: "margin:0" }, h("h2", {}, "¿A quién le corresponde arreglarlo?"), h("p", {}, "Un hoyo en la calle, una lista de espera o una ley injusta tienen responsables distintos. Aquí explicamos qué hace cada poder del Estado, cómo se hace una ley y a quién reclamar."),
        h("p", {}, h("a", { class: "btn", href: "#como-funciona" }, "Entender cómo funciona"))),
      h("div", { class: "pila" }, h("p", { class: "nota" }, `Datos de la Cámara al ${fecha(C.corte)}. Los registros tienen vacíos: por ejemplo, el Senado no permite consultar sus votaciones de forma automática.`), h("p", { class: "nota" }, h("a", { href: "#fuentes" }, "Conoce las fuentes y sus límites"))))));
  return { titulo: "", nodo };
}
