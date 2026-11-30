"""Sincroniza ECOE-MT desde Estudiotron (solo lee ../Estudiotron; nunca lo modifica).

Uso:  python sync.py
Copia el motor, el contenido de ECOE-MT y los casos de estación, y genera
index.html y assets/js/app-mt.js a partir de las plantillas de tools/.
"""
import pathlib, re, shutil

AQUI = pathlib.Path(__file__).resolve().parent
SRC = AQUI.parent / "Estudiotron"

MOTOR = ["core.js", "icons.js", "components.js", "estacion.js", "quiz.js", "caso.js"]


def leer(p):
    return p.read_text(encoding="utf-8")


def escribir(p, texto):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(texto, encoding="utf-8", newline="\n")


def copiar(rel):
    destino = AQUI / rel
    destino.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(SRC / rel, destino)


def main():
    assert (SRC / "index.html").exists(), f"No encuentro Estudiotron en {SRC}"

    # Limpia lo generado para que no queden archivos viejos.
    for d in ("assets", "content"):
        shutil.rmtree(AQUI / d, ignore_errors=True)

    # 1. Motor y estilos
    for f in MOTOR:
        copiar(f"assets/js/{f}")
    copiar("assets/css/styles.css")

    # 2. Contenido de ECOE-MT
    copiar("content/taller/ecoe-mt.js")
    copiar("content/sistemas/exploracion-general.js")

    # 3. Casos de estación (los que tienen `estacion:`), en el orden de index.html de Estudiotron
    orden_index = re.findall(r'src="(content/casos/[^"]+\.js)"', leer(SRC / "index.html"))
    casos = [rel for rel in orden_index if re.search(r"^\s*estacion:\s*\{", leer(SRC / rel), re.M)]
    for rel in casos:
        copiar(rel)

    # 3b. Síndromes verdaderos (esSindrome) y validación: cada caso de estación debe
    #     ligarse (sxClave) al menos a uno.
    sx = {}
    for p in sorted((SRC / "content/sindromes").glob("*.js")):
        for bloque in leer(p).split('ECOE.register("sindromes"')[1:]:
            if re.search(r"^\s*esSindrome:\s*true", bloque, re.M):
                sid = re.search(r'^\s*id:\s*"([^"]+)"', bloque, re.M).group(1)
                sx[sid] = re.search(r'^\s*titulo:\s*"([^"]+)"', bloque, re.M).group(1)
    for rel in casos:
        m = re.search(r"^\s*sxClave:\s*\[([^\]]*)\]", leer(SRC / rel), re.M)
        ids = re.findall(r'"([^"]+)"', m.group(1)) if m else []
        assert ids and all(i in sx for i in ids), f"{rel}: sxClave vacío o con un síndrome que no es verdadero: {ids}"
    filas_sx = ",\n".join(f'  "{k}": "{v}"' for k, v in sx.items())
    escribir(AQUI / "content/sindromes-info.js",
             "/* Generado por sync.py: títulos de los síndromes verdaderos de «Por síndrome». */\n"
             f"ECOE.sindromesInfo = {{\n{filas_sx},\n}};\n")

    # 4. Nombre y orden (cefalocaudal) de cada sistema, para las tarjetas
    info = []
    for p in sorted((SRC / "content/sistemas").glob("*.js")):
        t = leer(p)
        sid = re.search(r'^\s*id:\s*"([^"]+)"', t, re.M).group(1)
        tit = re.search(r'^\s*titulo:\s*"([^"]+)"', t, re.M).group(1)
        ordn = int(re.search(r"^\s*orden:\s*(\d+)", t, re.M).group(1))
        info.append((ordn, sid, tit))
    info.sort()
    filas = ",\n".join(f'  {{ id: "{s}", titulo: "{t}", orden: {o} }}' for o, s, t in info)
    escribir(AQUI / "content/sistemas-info.js",
             "/* Generado por sync.py: nombre y orden cefalocaudal de los sistemas. */\n"
             f"ECOE.sistemasInfo = [\n{filas},\n];\n")

    # 5. app-mt.js: plantilla + bloque de ECOE-MT tomado tal cual de app.js
    app = leer(SRC / "assets/js/app.js")
    ini = app.index("  /* ---------- ECOE de Media Trayectoria ---------- */")
    fin = app.index("  function resetProgreso()")
    bloque = app[ini:fin].replace('ECOE.list("sistemas").forEach', "ECOE.sistemasInfo.forEach")
    plantilla = leer(AQUI / "tools/app-mt.template.js")
    assert "/*@BLOQUE_MT@*/" in plantilla
    escribir(AQUI / "assets/js/app-mt.js", plantilla.replace("/*@BLOQUE_MT@*/", bloque.rstrip() + "\n"))

    # 6. index.html
    scripts = "\n".join(f'  <script src="{rel}"></script>' for rel in casos)
    html = leer(AQUI / "tools/index.template.html").replace("<!--@CASOS@-->", scripts)
    escribir(AQUI / "index.html", html)

    print(f"Listo: {len(casos)} casos de estación, {len(info)} sistemas, {len(sx)} síndromes verdaderos.")


if __name__ == "__main__":
    main()
