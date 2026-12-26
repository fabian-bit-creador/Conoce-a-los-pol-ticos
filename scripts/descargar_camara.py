#!/usr/bin/env python3
"""Descarga los datos abiertos de la Cámara de Diputadas y Diputados (opendata.camara.cl).

Uso:  python3 scripts/descargar_camara.py CARPETA_DESTINO

Guarda cada respuesta XML en la carpeta de destino. Los votos y la asistencia dejan de
pedirse cuando se bajaron al menos 10 días después de la sesión, porque la Cámara los
corrige en los primeros días. Lo demás se refresca si tiene más de 12 horas. Se puede
cortar y retomar. Usa pocas conexiones simultáneas para no recargar el servidor público.
Termina con error si algo no se pudo bajar, para no publicar datos incompletos.
"""
import datetime, re, sys, time, urllib.request, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BASE = "https://opendata.camara.cl/camaradiputados/WServices"
NS = {"c": "http://opendata.camara.cl/camaradiputados/v1"}
INICIO_PERIODO = "2026-03-11"
CONEXIONES = 8
VIGENCIA = 12 * 3600  # segundos antes de volver a pedir lo que sí cambia
ASENTADO = 10 * 86400  # segundos tras la sesión en que sus votos y asistencia aún pueden corregirse


def bajar(tarea):
    destino, ruta, *dia = tarea  # dia: fecha de la sesión, solo en votos y asistencia
    if destino.exists() and destino.stat().st_size > 200:
        bajado = destino.stat().st_mtime
        fijo = dia and bajado - datetime.datetime.fromisoformat(dia[0]).timestamp() > ASENTADO
        if fijo or time.time() - bajado < VIGENCIA:
            return True
    destino.parent.mkdir(parents=True, exist_ok=True)
    for intento in range(4):
        try:
            with urllib.request.urlopen(f"{BASE}/{ruta}", timeout=90) as r:
                cuerpo = r.read()
            ET.fromstring(cuerpo)  # descarta respuestas cortadas
            parcial = destino.with_suffix(".parcial")
            parcial.write_bytes(cuerpo)
            parcial.replace(destino)
            return True
        except Exception as e:
            error = e
            time.sleep(2 * (intento + 1))
    print("FALLÓ", ruta, error, flush=True)
    return False


def ids(archivo, nodo, fecha):
    raiz = ET.parse(archivo).getroot()
    for n in raiz.findall(f"c:{nodo}", NS):
        if n.findtext(f"c:{fecha}", "", NS)[:10] >= INICIO_PERIODO:
            yield n.findtext("c:Id", "", NS), n


def main():
    if len(sys.argv) != 2 or sys.argv[1].startswith("-"):
        sys.exit(__doc__)
    out = Path(sys.argv[1])
    annos = range(int(INICIO_PERIODO[:4]), datetime.date.today().year + 1)
    listas = [
        (out / "diputados.xml", "WSDiputado.asmx/retornarDiputadosPeriodoActual"),
        (out / "comisiones.xml", "WSComision.asmx/retornarComisionesVigentes"),
        (out / "justificaciones.xml", "WSComun.asmx/retornarTiposJustificacionesInasistencia"),
    ]
    for a in annos:
        listas += [
            (out / f"sesiones{a}.xml", f"WSSala.asmx/retornarSesionesXAnno?prmAnno={a}"),
            (out / f"votaciones{a}.xml", f"WSLegislativo.asmx/retornarVotacionesXAnno?prmAnno={a}"),
            (out / f"mociones{a}.xml", f"WSLegislativo.asmx/retornarMocionesXAnno?prmAnno={a}"),
            (out / f"mensajes{a}.xml", f"WSLegislativo.asmx/retornarMensajesXAnno?prmAnno={a}"),
        ]
    with ThreadPoolExecutor(CONEXIONES) as ex:
        if not all(ex.map(bajar, listas)):
            sys.exit("No se pudieron bajar los listados base")
        tareas, boletines = [], set()
        for a in annos:
            for i, n in ids(out / f"sesiones{a}.xml", "Sesion", "FechaInicio"):
                dia = n.findtext("c:FechaInicio", "", NS)[:10]
                if dia > datetime.date.today().isoformat():
                    continue  # sesión citada que aún no ocurre
                tareas.append((out / "asistencia" / f"{i}.xml", f"WSSala.asmx/retornarSesionAsistencia?prmSesionId={i}", dia))
            for i, n in ids(out / f"votaciones{a}.xml", "Votacion", "Fecha"):
                tareas.append((out / "votos" / f"{i}.xml", f"WSLegislativo.asmx/retornarVotacionDetalle?prmVotacionId={i}",
                               n.findtext("c:Fecha", "", NS)[:10]))
                # proyectos de años anteriores que se votaron en este período
                boletines.update(re.findall(r"\d+-\d+", n.findtext("c:Descripcion", "", NS))
                                 if n.findtext("c:Tipo", "", NS) == "Proyecto de Ley" else [])
            for f in ("mociones", "mensajes"):
                for _, n in ids(out / f"{f}{a}.xml", "ProyectoLey", "FechaIngreso"):
                    boletines.add(n.findtext("c:NumeroBoletin", "", NS))
        for b in sorted(boletines):
            tareas.append((out / "proyectos" / f"{b}.xml", f"WSLegislativo.asmx/retornarProyectoLey?prmNumeroBoletin={b}"))
        for n in ET.parse(out / "comisiones.xml").getroot().findall("c:Comision", NS):
            i = n.findtext("c:Id", "", NS)
            tareas.append((out / "comisiones" / f"{i}.xml", f"WSComision.asmx/retornarComision?prmComisionId={i}"))
        print(len(tareas), "archivos de detalle", flush=True)
        fallidas = []
        for n, (t, r) in enumerate(zip(tareas, ex.map(bajar, tareas)), 1):
            if not r:
                fallidas.append(t)
            if n % 200 == 0:
                print(n, "listos", flush=True)
    fallidas = [t for t in fallidas if not bajar(t)]  # segunda oportunidad, de a una
    print(f"Terminado: {len(tareas) - len(fallidas)}/{len(tareas)}")
    if fallidas:
        sys.exit("Faltan archivos: " + ", ".join(str(t[1]) for t in fallidas[:10]))


if __name__ == "__main__":
    main()
