#!/usr/bin/env python3
"""Compara los datos recién procesados con los últimos guardados en git y se niega si algo no cuadra.

Uso:  python3 scripts/verificar.py

Termina con error si se perdieron votaciones, sesiones, personas o proyectos, si los votos
de cada persona no suman los totales oficiales o si aparece un partido desconocido.
Si todo está bien, imprime un resumen de lo nuevo.
"""
import datetime, json, re, subprocess, sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def nuevo(nombre):
    return json.loads((RAIZ / "datos" / nombre).read_text(encoding="utf-8"))


def anterior(nombre):
    return json.loads(subprocess.run(["git", "show", f"HEAD:datos/{nombre}"], cwd=RAIZ, check=True, capture_output=True).stdout)


problemas = []


def exigir(condicion, mensaje):
    if not condicion:
        problemas.append(mensaje)


C0, C1 = anterior("congreso.json"), nuevo("congreso.json")
V0, V1 = anterior("votos.json"), nuevo("votos.json")
D0, D1 = anterior("diputados.json"), nuevo("diputados.json")
P0, P1 = anterior("proyectos.json"), nuevo("proyectos.json")
K0, K1 = anterior("comisiones.json"), nuevo("comisiones.json")

# fechas y cantidades
hoy = datetime.date.today().isoformat()
exigir(C0["corte"] <= C1["corte"] <= hoy, f"Fecha de corte fuera de rango: antes {C0['corte']}, ahora {C1['corte']}")
exigir(C1["sesiones"] >= C0["sesiones"], f"Hay menos sesiones: {C0['sesiones']} -> {C1['sesiones']}")
exigir(len(K1) >= 0.8 * len(K0), f"Hay muchas menos comisiones: {len(K0)} -> {len(K1)}")

# votaciones: no pueden desaparecer, y la Cámara corrige muy pocas
tot0, tot1 = ({v[0]: v[6:10] for v in V["votaciones"]} for V in (V0, V1))
exigir(not set(tot0) - set(tot1), f"Desaparecieron votaciones: {sorted(set(tot0) - set(tot1))[:5]}")
corregidas = [i for i in tot0 if i in tot1 and tot0[i] != tot1[i]]
exigir(len(corregidas) <= 10, f"Cambió el resultado de {len(corregidas)} votaciones ya publicadas")

# los votos de cada persona deben sumar el total oficial
largo = len(V1["votaciones"])
exigir(all(len(m) == largo for m in V1["matriz"].values()), "La matriz de votos no calza con la lista de votaciones")
if not problemas:
    malas = [v[0] for k, v in enumerate(V1["votaciones"])
             if [sum(m[k] == s for m in V1["matriz"].values()) for s in "sna"] != v[7:10]]
    exigir(len(malas) <= max(3, largo // 200), f"{len(malas)} votaciones no suman su total oficial, por ejemplo {malas[:5]}")

# personas
id0, id1 = ({d["id"]: d for d in D} for D in (D0, D1))
exigir(not set(id0) - set(id1), f"Desaparecieron personas: {[id0[i]['n'] for i in set(id0) - set(id1)][:5]}")
llegan = [id1[i]["n"] for i in id1 if i not in id0]
exigir(len(llegan) <= 5, f"Llegaron demasiadas personas de una vez: {llegan}")
siglas = re.search(r"PARTIDOS = \{(.*?)\n\};", (RAIZ / "js/util.js").read_text(encoding="utf-8"), re.S).group(1)
conocidos = set(re.findall(r"\b([A-Z]+): \"", siglas))
exigir(not {d["p"] for d in D1} - conocidos, f"Partidos que el sitio no conoce: {sorted({d['p'] for d in D1} - conocidos)}")
bajan = [d["n"] for i, d in id1.items() if i in id0 and sum(d["a"]) < sum(id0[i]["a"]) - 2]
exigir(not bajan, f"Se perdió asistencia de: {bajan[:5]}")

# proyectos
b0, b1 = {p["b"] for p in P0}, {p["b"] for p in P1}
exigir(len(b0 - b1) <= 5, f"Desaparecieron {len(b0 - b1)} proyectos, por ejemplo {sorted(b0 - b1)[:5]}")

if problemas:
    print("NO SE PUBLICA. Problemas encontrados:")
    print("\n".join(f"- {p}" for p in problemas))
    sys.exit(1)

print(f"Datos de la Cámara al {C1['corte']}: {len(set(tot1) - set(tot0))} votaciones, "
      f"{C1['sesiones'] - C0['sesiones']} sesiones y {len(b1 - b0)} proyectos nuevos")
if corregidas:
    print(f"La Cámara corrigió el resultado de {len(corregidas)} votaciones: {corregidas}")
if llegan:
    print("Asumieron:", ", ".join(llegan))
salen = [d["n"] for i, d in id1.items() if d["hasta"] and not id0.get(i, {}).get("hasta")]
if salen:
    print("Dejaron el cargo:", ", ".join(salen))
