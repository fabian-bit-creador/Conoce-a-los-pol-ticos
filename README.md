# Conoce a los políticos

Sitio para que cualquier persona en Chile sepa quiénes la representan y cómo trabajan: asistencia, votaciones, proyectos, gastos, promesas, causas judiciales y una guía de cómo funciona el Estado.

Se busca por comuna o por nombre. No tiene base de datos ni servidor: son archivos HTML, CSS, JavaScript y JSON que se pueden publicar en cualquier alojamiento web.

## Verlo en tu computador

```bash
python3 -m http.server 8000
```

Después abre <http://localhost:8000>. No funciona si abres `index.html` con doble clic, porque el navegador bloquea la lectura de los datos.

## Qué contiene

| Sección | Contenido |
| --- | --- |
| Congreso | 155 diputadas y diputados con ficha completa, 50 senadoras y senadores con datos básicos, todas las votaciones y proyectos desde marzo de 2026, comisiones y comparador |
| Gobierno | Presidencia, ministerios y seguimiento de 15 compromisos |
| Regiones y comunas | 16 regiones y 345 comunas: alcaldía, concejo, CORE, gobernación, parlamentarios y finanzas municipales |
| Partidos | Pactos, coincidencia entre partidos y unidad al votar |
| Gastos | Gastos operacionales de la Cámara, por persona, categoría y región |
| Probidad | Causas con intervención de un tribunal, la fiscalía o el Congreso |
| Cómo funciona | Poderes del Estado, cómo se hace una ley y a quién reclamar |

## Actualizar los datos

Los datos de la Cámara se bajan de <https://opendata.camara.cl>. Se necesita Python 3 con `numpy`.

```bash
python3 scripts/descargar_camara.py /tmp/camara
python3 scripts/procesar.py /tmp/camara
```

### Actualización automática

`.github/workflows/actualizar-datos.yml` hace lo mismo todos los jueves y domingos en GitHub Actions. Baja los datos, los procesa y `scripts/verificar.py` los compara con los publicados. Si se perdió algo o los votos no suman, no publica y abre un aviso en la pestaña Issues; el sitio sigue mostrando los últimos datos correctos. Si todo cuadra, guarda los cambios en `main`.

También se puede iniciar a mano: pestaña Actions, «Actualizar datos», «Run workflow».

Solo cubre asistencia, votaciones, proyectos, comisiones y composición de la Cámara. Lo demás se sigue actualizando a mano.

### Origen de cada archivo

El segundo comando también lee las planillas de `datos/fuente/` (alcaldías, concejos, consejos regionales, gastos, resultados electorales) y vuelve a escribir los archivos de `datos/`.

Dos archivos se editan a mano, siempre con fuente y fecha: `datos/gobierno.json` (gabinete y promesas) y `datos/probidad.json` (causas).

## Reglas editoriales

- Cada cifra lleva su fuente y su fecha de corte. Lo que falta se dice, no se estima.
- No hay notas ni puntajes de personas.
- Los motivos de ausencia se publican solo sumados, porque los individuales revelan datos de salud.
- En Probidad entran formalizaciones, decisiones de cortes o tribunales electorales y acusaciones constitucionales votadas. También los casos que terminaron a favor de la autoridad. Las denuncias y reportajes sin ese paso no entran.

## Lo que falta

- Votos y asistencia del Senado: su sitio bloquea las consultas automáticas.
- 169 de los 345 concejos municipales.
- Puntualidad y asistencia a comisiones: no se publican en los datos abiertos.
- Gastos después de mayo de 2026.
- Desempeño de concejales y consejeros regionales.
- Declaraciones de patrimonio e intereses (InfoProbidad).

La página «Fuentes y límites» del sitio detalla cada origen.

## Estructura

```
index.html          portada y menú
css/estilo.css      diseño, con tema claro y oscuro
js/app.js           rutas y buscador
js/graficos.js      gráficos
js/vistas/          una vista por sección
datos/              datos listos para el sitio
datos/fuente/       planillas de origen
scripts/            descarga y proceso de datos
```
