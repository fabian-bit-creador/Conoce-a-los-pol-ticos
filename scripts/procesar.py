#!/usr/bin/env python3
"""Convierte los datos bajados de la Cámara y las planillas de datos/fuente en los JSON del sitio.

Uso:  python3 scripts/procesar.py CARPETA_CAMARA

Requiere numpy (solo para el mapa de votaciones).
"""
import csv, datetime, html, json, re, sys, unicodedata
import xml.etree.ElementTree as ET
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

RAIZ = Path(__file__).resolve().parent.parent
FUENTE, SALIDA = RAIZ / "datos/fuente", RAIZ / "datos"
if len(sys.argv) != 2 or sys.argv[1].startswith("-"):
    sys.exit(__doc__)
CAM = Path(sys.argv[1])
NS = {"c": "http://opendata.camara.cl/camaradiputados/v1"}
INICIO = "2026-03-11"
HOY = datetime.date.today().isoformat()

PARTIDO_CAMARA = {"PREP": "REP", "IND": "IND", "PCCH": "PCR", "PAH": "AH"}  # siglas de la Cámara -> siglas del sitio
MINUSCULAS = {"de", "del", "la", "las", "los", "y", "e", "o", "u", "von", "van", "da", "al", "en", "el"}
# El reporte de la BCN trae dos participaciones mal digitadas. O'Higgins dice 0,60% con 458 votos de 794
# inscritos (57,7%); Alto del Carmen dice que votaron los 4.863 inscritos, así que se deja sin dato.
PARTICIPACION = {"11302": 57.7, "3302": None}
# Nombre completo para no confundir al diputado con el Presidente, su padre.
NOMBRE = {1218: "José Antonio Kast Adriasola"}


def plano(s):
    s = unicodedata.normalize("NFD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", s)).strip()


def titulo(s):
    pal = re.sub(r"\s+", " ", (s or "").strip()).lower().split(" ")
    return " ".join(p if i and p in MINUSCULAS else "-".join(x[:1].upper() + x[1:] for x in p.split("-"))
                    for i, p in enumerate(pal))


def txt(n, ruta):
    return (n.findtext("/".join("c:" + p for p in ruta.split("/")), "", NS) or "").strip()


def val(n, ruta):
    e = n.find("/".join("c:" + p for p in ruta.split("/")), NS)
    return e.get("Valor", "") if e is not None else ""


def leer(ruta):
    return ET.parse(CAM / ruta).getroot()


def leer_annos(prefijo, nodo):
    """Junta los listados anuales (votaciones2026.xml, votaciones2027.xml...)."""
    return [n for f in sorted(CAM.glob(f"{prefijo}20??.xml")) for n in ET.parse(f).getroot().findall(f"c:{nodo}", NS)]


def planilla(nombre):
    with open(FUENTE / nombre, encoding="utf-8") as f:
        return list(csv.DictReader(f))


def numero(x):
    if x in ("", None):
        return None
    v = float(x)
    return int(v) if v == int(v) else v


def guardar(nombre, dato):
    """Una línea por registro cuando es una lista, para que los cambios se vean bien en git."""
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    if isinstance(dato, list):
        t = "[\n" + ",\n".join(map(j, dato)) + "\n]\n"
    else:
        t = "{\n" + ",\n".join(f"{j(k)}:{j(v)}" for k, v in dato.items()) + "\n}\n"
    (SALIDA / nombre).write_text(t, encoding="utf-8")
    print(f"{nombre:18} {len(t) // 1024:5} KB  {len(dato)} registros")


# ------------------------------------------------------------------ diputados
dip = {}
for n in leer("diputados.xml").findall("c:DiputadoPeriodo", NS):
    d = n.find("c:Diputado", NS)
    mil = [(txt(m, "FechaInicio")[:10], txt(m, "FechaTermino")[:10], txt(m, "Partido/Id"))
           for m in d.findall("c:Militancias/c:Militancia", NS)]
    mil = sorted((a, b, PARTIDO_CAMARA.get(p, p)) for a, b, p in mil if b >= INICIO)
    fin = txt(n, "FechaInicio")[:10]  # el servicio entrega aquí la fecha de término
    dip[txt(d, "Id")] = dict(
        id=int(txt(d, "Id")), completo=titulo(" ".join(txt(d, k) for k in ("Nombre", "Nombre2", "ApellidoPaterno", "ApellidoMaterno"))),
        nombre=titulo(txt(d, "Nombre").split(" ")[0] + " " + txt(d, "ApellidoPaterno")),
        ap=plano(txt(d, "ApellidoPaterno")), am=plano(txt(d, "ApellidoMaterno")), distrito=int(txt(n, "Distrito/Numero")), mil=mil,
        hasta=fin if fin < "2030" else None, comunas=[txt(c, "Nombre") for c in n.findall("c:Distrito/c:Comunas/c:Comuna", NS)])


def partido_en(d, fecha):
    for a, b, p in d["mil"]:
        if a <= fecha <= b:
            return p
    return d["mil"][-1][2] if d["mil"] else "IND"


# resultado electoral: nombre conocido, pacto y cupo
eleccion = planilla("diputados_eleccion_2025.csv")
for e in eleccion:
    n = plano(e["nombre"])
    cand = [d for d in dip.values() if d["distrito"] == int(e["distrito"]) and "voto" not in d]
    pts = lambda d: (d["ap"] in n) * 3 + (d["am"] in n and bool(d["am"])) + any(x in n.split() for x in plano(d["completo"]).split()[:2]) * 2
    m = max(cand, key=pts)
    if pts(m) < 3:
        sys.exit(f"Sin calce para {e}")
    m.update(nombre=e["nombre"], pacto=e["pacto"], cupo=e["cupo"] or e["partido"], voto=(numero(e["votos"]), numero(e["porcentaje"])))
for d in dip.values():
    if "voto" not in d:  # reemplazantes: no fueron electos en 2025
        # el partido de quien deja el cargo nombra a quien lo reemplaza, así que hereda su pacto
        p = partido_en(d, HOY)
        salen = [x for x in dip.values() if x["hasta"] and x["distrito"] == d["distrito"] and x.get("pacto")]
        mismos = [x for x in salen if p in (partido_en(x, x["hasta"]), x["cupo"])] or salen
        if len({x["pacto"] for x in mismos}) != 1:
            sys.exit(f"No se puede deducir el pacto de {d['nombre']} (distrito {d['distrito']}): revisar a mano")
        d.update(pacto=mismos[0]["pacto"], cupo=p if p != "IND" else mismos[0]["cupo"], voto=(None, None), reemplazo=True)

# ------------------------------------------------------------------ asistencia
ses = [s for s in leer_annos("sesiones", "Sesion") if txt(s, "FechaInicio")[:10] >= INICIO]
fecha_ses = {txt(s, "Id"): txt(s, "FechaInicio") for s in ses}
asis = defaultdict(Counter)
motivos = Counter()
por_sesion = []
for i in sorted(fecha_ses, key=fecha_ses.get):
    pres = tot = 0
    for a in leer(f"asistencia/{i}.xml").iter(f"{{{NS['c']}}}Asistencia"):
        did = txt(a, "Diputado/Id")
        if did not in dip:
            continue
        tot += 1
        if val(a, "TipoAsistencia") == "1":
            pres += 1
            asis[did]["pres"] += 1
            continue
        j = txt(a, "Justificacion/Nombre")
        motivos[re.sub(r"\s*\(.*\)", "", j) or "Sin justificación registrada"] += 1
        asis[did]["just" if j else "injust"] += 1
    if tot:
        por_sesion.append([fecha_ses[i][:10], pres, tot])

# ------------------------------------------------------------------ votaciones
proy = {}
tipo_vot = {}
for f in sorted((CAM / "proyectos").glob("*.xml")):
    r = ET.parse(f).getroot()
    b = txt(r, "NumeroBoletin") or f.stem
    vs = []
    for v in r.findall("c:Votaciones/c:VotacionProyectoLey", NS):
        k = dict(id=txt(v, "Id"), fecha=txt(v, "Fecha")[:10], res=val(v, "Resultado") == "1", tipo=txt(v, "TipoVotacionProyectoLey"),
                 art=re.sub(r"\s+", " ", txt(v, "Articulo")), tram=txt(v, "TramiteConstitucional"),
                 si=int(txt(v, "TotalSi") or 0), no=int(txt(v, "TotalNo") or 0), ab=int(txt(v, "TotalAbstencion") or 0))
        vs.append(k)
        tipo_vot[k["id"]] = k
    proy[b] = dict(b=b, n=re.sub(r"\s+", " ", html.unescape(txt(r, "Nombre"))), f=txt(r, "FechaIngreso")[:10], ini=txt(r, "TipoIniciativa"),
                   origen="Cámara" if val(r, "CamaraOrigen") == "1" else "Senado", vs=sorted(vs, key=lambda v: (v["fecha"], v["id"])),
                   au=[int(txt(a, "Diputado/Id")) for a in r.findall("c:Autores/c:ParlamentarioAutor", NS) if txt(a, "Diputado/Id")])

listado = sorted((v for v in leer_annos("votaciones", "Votacion") if txt(v, "Fecha")[:10] >= INICIO), key=lambda v: (txt(v, "Fecha"), int(txt(v, "Id"))))
votos = []           # ficha de cada votación
orden = sorted(dip, key=int)
M = np.full((len(listado), len(orden)), -9, dtype=np.int8)  # -9: no estaba en el cargo
col = {d: k for k, d in enumerate(orden)}
for k, v in enumerate(listado):
    i = txt(v, "Id")
    desc = txt(v, "Descripcion")
    b = re.findall(r"\d+-\d+", desc) if val(v, "Tipo") == "1" else []
    t = tipo_vot.get(i, {})
    votos.append(dict(id=int(i), f=txt(v, "Fecha")[:10], b=b[0] if b else None, tipo=txt(v, "Tipo"), t=t.get("tipo", ""),
                      d=(t.get("art") or re.sub(r"^\d+-", "", desc))[:180], ok=val(v, "Resultado") == "1",
                      si=int(txt(v, "TotalSi")), no=int(txt(v, "TotalNo")), ab=int(txt(v, "TotalAbstencion"))))
    for w in leer(f"votos/{i}.xml").findall("c:Votos/c:Voto", NS):
        did = txt(w, "Diputado/Id")
        if did in col:
            M[k, col[did]] = int(val(w, "OpcionVoto"))
fechas = [v["f"] for v in votos]
for d in orden:  # marca fuera del cargo antes del primer registro o después del término
    c = col[d]
    if dip[d]["hasta"]:
        M[[k for k, f in enumerate(fechas) if f > dip[d]["hasta"]], c] = -9
sig = np.where(M == 1, 1, np.where(M == 0, -1, 0)).astype(np.int8)
emitido = (M >= 0) & (M <= 2)
si, no = (M == 1).sum(1), (M == 0).sum(1)
dividida = np.minimum(si, no) >= 0.10 * np.maximum(si + no, 1)

part_fecha = [[partido_en(dip[d], f) for d in orden] for f in fechas]
grupo = [[(dip[d]["cupo"] if p == "IND" else p) for d, p in zip(orden, fila)] for fila in part_fecha]  # independientes: partido de su cupo
partidos_hoy = Counter(partido_en(d, HOY) for d in dip.values() if not d["hasta"])
grandes = [p for p, n in partidos_hoy.most_common() if p != "IND" and n >= 2]


def mayoria(fila, idx, minimo=2):
    """Posición mayoritaria (1 a favor, -1 en contra) entre los votos emitidos por esos diputados."""
    a, b = int((fila[idx] == 1).sum()), int((fila[idx] == 0).sum())
    return 0 if a + b < minimo or a == b else (1 if a > b else -1)


mil = np.array(part_fecha)
grp = np.array(grupo)
pos = {p: np.array([mayoria(M[k], np.where(mil[k] == p)[0]) for k in range(len(votos))]) for p in grandes}

leal, conrep = {}, {}
for d in orden:
    c = col[d]
    a = b = r = q = 0
    for k in np.where(dividida & np.isin(M[:, c], (0, 1)))[0]:
        yo = sig[k, c]
        otros = np.where((grp[k] == grp[k, c]) & (np.arange(len(orden)) != c))[0]
        m = mayoria(M[k], otros)
        if m:
            b += 1
            a += m == yo
        otros = np.where((mil[k] == "REP") & (np.arange(len(orden)) != c))[0]
        m = mayoria(M[k], otros)
        if m:
            q += 1
            r += m == yo
    leal[d] = round(100 * a / b, 1) if b >= 50 else None
    conrep[d] = round(100 * r / q, 1) if q >= 50 else None

# mapa: dos ejes que resumen mejor las diferencias de voto (componentes principales)
act = [d for d in orden if (np.isin(M[:, col[d]], (0, 1)) & dividida).sum() >= 100]
filas = M[dividida][:, [col[d] for d in act]].T
voto_ok = np.isin(filas, (0, 1))
X = np.where(filas == 1, 1.0, -1.0)
media = np.where(voto_ok, X, 0).sum(0) / np.maximum(voto_ok.sum(0), 1)
X = np.where(voto_ok, X - media, 0)  # donde no voto_ok no se supone nada: queda en el promedio
U, S, _ = np.linalg.svd(X, full_matrices=False)
xy = U[:, :2] * S[:2] / voto_ok.mean(1, keepdims=True)  # compensa las votaciones en que no participó
rep = [k for k, d in enumerate(act) if partido_en(dip[d], HOY) == "REP"]
if xy[rep, 0].mean() < 0:
    xy[:, 0] *= -1
pdg = [k for k, d in enumerate(act) if partido_en(dip[d], HOY) == "PDG"]
if xy[pdg, 1].mean() < 0:
    xy[:, 1] *= -1
xy /= np.abs(xy).max(0)
mapa = {d: [round(float(a), 3), round(float(b), 3)] for d, (a, b) in zip(act, xy)}
varianza = [round(float(100 * s * s / (S * S).sum()), 1) for s in S[:2]]

# ------------------------------------------------------------------ comisiones
com = []
for n in leer("comisiones.xml").findall("c:Comision", NS):
    r = leer(f"comisiones/{txt(n, 'Id')}.xml")
    ig = [int(txt(x, "Diputado/Id")) for x in r.findall("c:Integrantes/c:DiputadoIntegrante", NS)
          if (txt(x, "FechaTermino") or "9999")[:10] >= fechas[-1]]
    com.append(dict(id=int(txt(n, "Id")), n=txt(n, "Nombre"), t=txt(n, "Tipo"), pres=int(txt(n, "Presidente/Id") or 0) or None,
                    ig=sorted(set(i for i in ig if str(i) in dip))))

# ------------------------------------------------------------------ proyectos


def estado(p):
    ult = [v for v in p["vs"] if v["tipo"] in ("General", "Única")]
    if not ult:
        return "sin_votar"
    return "aprobado" if ult[-1]["res"] else "rechazado"


mociones = defaultdict(Counter)
lista_proy = []
for p in proy.values():
    p["e"] = estado(p)
    nuevo = p["f"] >= INICIO
    if nuevo and p["ini"] == "Moción" and p["origen"] == "Cámara":
        for a in set(p["au"]):
            mociones[str(a)][p["e"]] += 1
    lista_proy.append(dict(b=p["b"], n=p["n"], f=p["f"], i="M" if p["ini"] == "Mensaje" else "m", o=p["origen"][0], e=p["e"],
                           u=p["vs"][-1]["fecha"] if p["vs"] else None, nv=len(p["vs"]), au=sorted(set(p["au"]))))
lista_proy.sort(key=lambda p: p["f"], reverse=True)

# ------------------------------------------------------------------ salida diputados
gasto = {r["id_camara"]: r for r in planilla("gastos_operacionales_mar_may_2026.csv")}
regiones = {}
comunas_csv = planilla("comunas.csv")
region_distrito = {int(c["distrito"]): int(c["region_id"]) for c in comunas_csv}
sal = []
for d in orden:
    x, c = dip[d], col[d]
    enc = M[:, c] != -9
    a = asis[d]
    disp = int((M[:, c] == 3).sum())
    tot = int(enc.sum())
    g = gasto.get(d)
    camb = [[m[0], m[2]] for m in x["mil"]]
    camb = [q for k, q in enumerate(camb) if k == 0 or q[1] != camb[k - 1][1]]
    sal.append(dict(
        id=x["id"], n=NOMBRE.get(x["id"], x["nombre"]), nc=x["completo"], d=x["distrito"], r=region_distrito[x["distrito"]],
        p=partido_en(x, HOY) if not x["hasta"] else partido_en(x, x["hasta"]), c=x["cupo"], pa=x["pacto"], hasta=x["hasta"],
        reemplazo=x.get("reemplazo", False), asumio=next((f for f, z in zip(fechas, M[:, c]) if z != -9), None) if x.get("reemplazo") else None, v=x["voto"][0], vp=x["voto"][1], cambios=camb if len(camb) > 1 else None,
        a=[a["pres"], a["just"], a["injust"]],
        vt=[tot, int((M[:, c] == 1).sum()), int((M[:, c] == 0).sum()), int((M[:, c] == 2).sum()), disp, int((M[:, c] == 4).sum())],
        leal=leal[d], rep=conrep[d], xy=mapa.get(d),
        m=[mociones[d]["aprobado"], mociones[d]["rechazado"], mociones[d]["sin_votar"]],
        g=[int(g[k]) for k in ("total", "traslacion", "difusion", "arriendo", "servicios_menores", "telefonia")] if g else None))
guardar("diputados.json", sal)
guardar("proyectos.json", lista_proy)
guardar("comisiones.json", com)

# matriz completa de votos: un texto por diputado, un carácter por votación (· = no estaba en el cargo)
SIM = {1: "s", 0: "n", 2: "a", 3: "d", 4: "-", -9: "."}
guardar("votos.json", dict(votaciones=[[v["id"], v["f"], v["b"], v["tipo"][0], v["t"], v["d"], int(v["ok"]), v["si"], v["no"], v["ab"]] for v in votos],
                           matriz={d: "".join(SIM[int(z)] for z in M[:, col[d]]) for d in orden}))

# ------------------------------------------------------------------ partidos
vig = [s for s in sal if not s["hasta"]]
sen = planilla("senadores.csv")
for s in sen:
    s["slug"] = plano(s["nombre"]).replace(" ", "-")
guardar("senadores.json", [dict(id=s["slug"], n=s["nombre"], ci=int(s["circunscripcion"]), r=int(s["region_id"]), pa=s["pacto"], p=s["partido"], c=s["cupo"] or s["partido"],
                                desde=int(s["desde"]), hasta=int(s["hasta"]), v=numero(s["votos"]), vp=numero(s["porcentaje"])) for s in sen])

coh = {}
for p in grandes:
    f = e = 0
    for k in np.where(dividida)[0]:
        idx = np.where(mil[k] == p)[0]
        a, b = int((M[k][idx] == 1).sum()), int((M[k][idx] == 0).sum())
        if a + b >= 2:
            f += max(a, b)
            e += a + b
    coh[p] = round(100 * f / e, 1) if e else None
acuerdo = [[None] * len(grandes) for _ in grandes]
for i, p in enumerate(grandes):
    for j, q in enumerate(grandes):
        amb = dividida & (pos[p] != 0) & (pos[q] != 0)
        acuerdo[i][j] = [round(100 * float((pos[p][amb] == pos[q][amb]).mean()), 1), int(amb.sum())]

destacadas = []
for v in json.loads((FUENTE / "votaciones_destacadas.json").read_text(encoding="utf-8")):
    k = next(i for i, w in enumerate(votos) if w["id"] == v["id"])
    w = votos[k]
    pp = {p: [int(((M[k] == z) & (mil[k] == p)).sum()) for z in (1, 0, 2)] + [int(((M[k] >= 3) & (mil[k] == p)).sum())] for p in sorted(set(mil[k]))}
    destacadas.append({**v, "k": k, "f": w["f"], "ok": w["ok"], "si": w["si"], "no": w["no"], "ab": w["ab"], "b": w["b"], "partidos": pp})

meses = Counter(f[:7] for f in fechas)
por_boletin = Counter(v["b"] for v in votos if v["b"])
guardar("congreso.json", dict(
    corte=fechas[-1], sesiones=len(por_sesion), votaciones=len(votos), aprobadas=sum(v["ok"] for v in votos), divididas=int(dividida.sum()),
    votaciones_presupuesto=por_boletin.get("18702-05", 0), por_mes=sorted(meses.items()), presupuesto_mes=dict(Counter(v["f"][:7] for v in votos if v["b"] == "18702-05")), sesion=por_sesion,
    motivos=motivos.most_common(), partidos_orden=grandes, acuerdo=acuerdo, cohesion=coh, varianza=varianza,
    mas_votados=[[b, proy[b]["n"], n] for b, n in por_boletin.most_common(8)],
    proyectos=dict(mociones_camara=sum(p["ini"] == "Moción" and p["origen"] == "Cámara" and p["f"] >= INICIO for p in proy.values()),
                   mociones_senado=sum(p["ini"] == "Moción" and p["origen"] == "Senado" and p["f"] >= INICIO for p in proy.values()),
                   mensajes=sum(p["ini"] == "Mensaje" and p["f"] >= INICIO for p in proy.values()),
                   estado_mociones=Counter(p["e"] for p in proy.values() if p["ini"] == "Moción" and p["origen"] == "Cámara" and p["f"] >= INICIO),
                   estado_mensajes=Counter(p["e"] for p in proy.values() if p["ini"] == "Mensaje" and p["f"] >= INICIO)),
    destacadas=destacadas))

# ------------------------------------------------------------------ territorio
conc = defaultdict(list)
for c in planilla("concejales.csv"):
    conc[c["codigo"]].append([c["nombre"], c["partido"], c["cupo"]])
SERIES = ["ingreso", "gasto", "disp_hab", "pct_propios", "pct_fcm", "g_interna", "g_comunidad", "g_social", "g_actividades", "g_cultura", "g_recreacion", "g_representacion"]
guardar("comunas.json", [dict(id=int(c["codigo"]), n=c["comuna"], r=int(c["region_id"]), d=int(c["distrito"]), ci=int(c["circunscripcion"]), ge=c["gentilicio"],
                              pob=numero(c["poblacion_2024"]), alc=c["alcalde"], p=c["partido"], c=c["cupo"], nota=c["nota"] or None, notaf=c["nota_fuente"] or None,
                              part=PARTICIPACION.get(c["codigo"], numero(c["participacion_2025"])), plad=numero(c["pladeco_2025"]), con=conc.get(c["codigo"]),
                              fin={s: [numero(c[f"{s}_{y}"]) for y in (2023, 2024, 2025)] for s in SERIES}) for c in comunas_csv])
cores = defaultdict(list)
for c in planilla("consejeros_regionales.csv"):
    cores[int(c["region_id"])].append([c["nombre"], c["partido"], c["cupo"], c["circunscripcion_provincial"], int(c["desde"])])
guardar("regiones.json", [dict(id=int(g["region_id"]), n=g["region"], largo=g["nombre_oficial"], ci=int(g["circunscripcion"]), gob=g["gobernador"], p=g["partido"], c=g["cupo"],
                               desde=int(g["desde"]), f=g["fuente"], distritos=sorted({int(c["distrito"]) for c in comunas_csv if c["region_id"] == g["region_id"]}),
                               cores=cores[int(g["region_id"])]) for g in planilla("gobernadores.csv")])

# ------------------------------------------------------------------ controles
assert 150 <= len(vig) <= 155, len(vig)  # puede haber cupos vacantes por unos días
assert len(sen) == 50 and len(comunas_csv) == 345 and sum(map(len, cores.values())) == 302
print("Divididas:", int(dividida.sum()), "| varianza del mapa:", varianza, "| cohesión:", coh)
print("Partidos hoy:", dict(partidos_hoy))
