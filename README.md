# ECOE-MT

Sitio de estudio para el ECOE de Media Trayectoria. Incluye la logística del examen, la higiene de manos con tiempos y la rúbrica de 20 ítems en el orden en que se hace. También trae las estaciones de práctica (2 por sistema), calificadas con esa rúbrica.

**En línea:** https://gerardogutierrezguerrero-dev.github.io/ecoe-mt/

**Local:** abre `index.html` en el navegador. No necesita instalación.

## Actualizar desde Estudiotron

El contenido sale de [Estudiotron](https://github.com/gerardogutierrezguerrero-dev/estudiotron), que debe estar en la carpeta hermana `../Estudiotron`. Para regenerar el sitio:

```
python sync.py
```

`sync.py` solo lee Estudiotron, nunca lo modifica. Hace tres cosas:

- Copia el motor, el contenido de ECOE-MT y los casos que tienen `estacion`.
- Genera `index.html` y `assets/js/app-mt.js` a partir de las plantillas de `tools/`.
- Al generar `app-mt.js`, toma el bloque de ECOE-MT de `app.js`.
