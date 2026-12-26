// Carga de los archivos de datos. Cada archivo se pide una sola vez y solo cuando una vista lo necesita.
const cache = {};
const pedir = (n) => (cache[n] ??= fetch(`datos/${n}.json`).then((r) => {
  if (!r.ok) throw new Error(`No se pudo abrir datos/${n}.json`);
  return r.json();
}).catch((e) => { delete cache[n]; throw e; }));
export const cargar = (...nombres) => Promise.all(nombres.map(pedir));

/** Comunas o personas con las que calza una búsqueda. */
export async function indice() {
  const { plano, militancia } = await import("./util.js");
  const [D, S, C, R, G] = await cargar("diputados", "senadores", "comunas", "regiones", "gobierno");
  const reg = Object.fromEntries(R.map((r) => [r.id, r]));
  const x = [];
  const mas = (t, sub, href, orden, tipo) => x.push({ t, sub, href, orden, tipo, k: plano(t) });
  mas(G.presidente.n, "Presidente de la República", "#gobierno", 1, "persona");
  for (const c of C) mas(c.n, `Comuna, ${reg[c.r].largo}`, `#comuna-${c.id}`, 0, "comuna");
  for (const r of R) mas(r.largo, "Región", `#region-${r.id}`, 1, "comuna");
  for (const d of D) if (!d.hasta) mas(d.n, `Diputación, distrito ${d.d}. ${militancia(d.p, d.c)}`, `#diputado-${d.id}`, 1, "persona");
  for (const s of S) mas(s.n, `Senado, ${reg[s.r].largo}. ${militancia(s.p, s.c)}`, `#senador-${s.id}`, 1, "persona");
  for (const r of R) mas(r.gob, `Gobernador regional, ${r.largo}`, `#region-${r.id}`, 2, "persona");
  for (const m of G.ministros) mas(m[1], `Ministerio de ${m[0]}`, "#gobierno", 2, "persona");
  for (const c of C) {
    if (c.alc) mas(c.alc, `Alcaldía de ${c.n}`, `#comuna-${c.id}`, 2, "persona");
    for (const k of c.con || []) mas(k[0], `Concejo municipal de ${c.n}`, `#comuna-${c.id}`, 3, "persona");
  }
  for (const r of R) for (const k of r.cores) mas(k[0], `Consejo regional, ${r.largo}`, `#region-${r.id}`, 3, "persona");
  return x;
}
