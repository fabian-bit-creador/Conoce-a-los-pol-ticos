#!/usr/bin/env python3
"""Descarga los datos abiertos de la Cámara de Diputadas y Diputados (opendata.camara.cl).

Uso:  python3 scripts/descargar_camara.py CARPETA_DESTINO

Guarda cada respuesta XML en la carpeta de destino. Lo que ya no cambia (votos y asistencia
de sesiones pasadas) no se vuelve a pedir; los listados, proyectos y comisiones se
refrescan si tienen más de 12 horas. Se puede cortar y retomar. Usa pocas conexiones
simultáneas para no recargar el servidor público.
"""
import datetime, re, sys, time, urllib.request, xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

BASE = "https://opendata.camara.cl/camaradiputados/WServices"
NS = {"c": "http://opendata.camara.cl/camaradiputados/v1"}
INICIO_PERIODO = "2026-03-11"
CONEXIONES = 8
VIGENCIA = 12 * 3600  # segundos antes de volver a pedir lo que sí cambia


def bajar(tarea):
    destino, ruta = tarea
    if destino.exists() and destino.stat().st_size > 200:
        fijo = destino.parent.name in ("votos", "asistencia")
        if fijo or time.time() - destino.stat().st_mtime < VIGENCIA:
            return True
    destino.parent.mkdir(parents=True, exist_ok=True)
    for intento in range(4):
        try:
            with urllib.request.urlopen(f"{BASE}/{ruta}", timeout=90) as r:
                cuerpo = r.read()
            ET.fromstring(cuerpo)  # descarta respuestas cortadas
            destino.write_bytes(cuerpo)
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
            for i, _ in ids(out / f"sesiones{a}.xml", "Sesion", "FechaInicio"):
                tareas.append((out / "asistencia" / f"{i}.xml", f"WSSala.asmx/retornarSesionAsistencia?prmSesionId={i}"))
            for i, n in ids(out / f"votaciones{a}.xml", "Votacion", "Fecha"):
                tareas.append((out / "votos" / f"{i}.xml", f"WSLegislativo.asmx/retornarVotacionDetalle?prmVotacionId={i}"))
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
        ok = 0
        for n, r in enumerate(ex.map(bajar, tareas), 1):
            ok += r
            if n % 200 == 0:
                print(n, "listos", flush=True)
    print(f"Terminado: {ok}/{len(tareas)}")


if __name__ == "__main__":
    main()
