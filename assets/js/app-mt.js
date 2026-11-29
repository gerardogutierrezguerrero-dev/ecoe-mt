/* ECOE-MT (sitio aparte): router y vistas.
   Plantilla: sync.py inserta el bloque de ECOE-MT de Estudiotron/assets/js/app.js en la marca BLOQUE_MT. */
(() => {
  const app = document.getElementById("app");
  const ESTUDIOTRON = "https://github.com/gerardogutierrezguerrero-dev/estudiotron";

  document.querySelector(".brand-ico").innerHTML = Icon.svg("target");

  /* ---------- Tema ---------- */
  const root = document.documentElement;
  const tema = U.load("tema", null);
  if (tema) root.dataset.theme = tema;
  document.getElementById("themeBtn").onclick = () => {
    const oscuro = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = oscuro ? "light" : "dark";
    U.save("tema", root.dataset.theme);
  };

  /* ---------- Lightbox y saltos internos ---------- */
  const lb = document.getElementById("lightbox");
  document.addEventListener("click", e => {
    const z = e.target.closest("[data-zoom]");
    if (z) {
      lb.querySelector("img").src = z.dataset.zoom;
      lb.querySelector(".lightbox-cap").textContent = z.dataset.cap || "";
      lb.hidden = false;
      return;
    }
    if (e.target.closest(".lightbox")) lb.hidden = true;
    const j = e.target.closest("[data-jump]");
    if (j) document.getElementById(j.dataset.jump)?.scrollIntoView({ behavior: "smooth" });
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") lb.hidden = true; });

  /* ---------- Utilidades de vista ---------- */
  const crumbs = items => `<div class="crumbs">${items.map(([t, h]) => (h ? `<a href="${h}">${t}</a>` : t)).join(" › ")}</div>`;
  const bestChip = key => {
    const b = U.load(key, null);
    return b ? `<span class="chip ${b.pct >= 80 ? "ok" : ""}">Mejor: ${b.pct}%</span>` : "";
  };
  const tituloSistema = id => (ECOE.sistemasInfo.find(s => s.id === id) || {}).titulo || "";
  const cardCaso = c => `<a class="card" href="#/ecoe/caso/${c.id}">
      ${Icon.tile("patient")}<h3>${c.titulo}</h3><p class="muted small">${c.resumen}</p>
      <span class="chip">${tituloSistema(c.sistema)}</span><span class="chip">${c.dificultad}</span>${bestChip("caso." + c.id)}</a>`;
  const pie = `<p class="foot-src">Contenido tomado de <a href="${ESTUDIOTRON}" target="_blank" rel="noopener">Estudiotron</a>, la plataforma completa
    (sistemas, síndromes, exámenes diferenciales y casos).</p>`;

  /* ---------- ECOE de Media Trayectoria ---------- */
  const itemChip = id => `<span class="item-chip d-${id[0]}" title="${(ECOE.mt.dominios.find(d => d.id === id[0])?.items.find(i => i.id === id) || {}).t || ""}">${id}</span>`;

  /* Técnica de higiene de manos con práctica cronometrada. */
  function lavadoHTML(L) {
    const metodo = (k, m) => {
      let acum = 0;
      return `<div class="box lavado" data-metodo="${k}">
        <div class="lav-head"><h3>${m.titulo}</h3><span class="chip accent">${m.total}</span></div>
        <p class="muted small">${m.cuando}</p>
        <ol class="lav-pasos">${m.pasos.map((p, i) => {
          acum += p.s;
          return `<li data-i="${i}"><span class="lav-n">${p.n}</span><span class="lav-t">${p.t}</span>
            <span class="lav-s">${p.s ? `${p.s} s` : "—"}<small>${p.s ? `${acum} s` : ""}</small></span></li>`;
        }).join("")}</ol>
        <div class="lav-bar"><div></div></div>
        <div class="btn-row"><button class="btn" data-lavar="${k}">${Icon.svg("timer")} Practicar con cronómetro</button>
          <span class="lav-reloj muted small"></span></div>
      </div>`;
    };
    return `<section class="section" id="lavado"><h2 class="h-ico">${Icon.svg("check")} Técnica de higiene de manos (OMS)</h2>
      <p>Es el ítem <b>A1</b> de la rúbrica y lo primero que haces al entrar a la estación. La columna derecha muestra el tiempo de cada movimiento
      y, debajo, el tiempo acumulado.</p>
      <div class="cols2">${metodo("alcohol", L.alcohol)}${metodo("agua", L.agua)}</div>
      <div class="callout">${C.list(L.notas)}</div>
      <p class="foot-src">${L.fuente}</p></section>`;
  }

  // Recorre los pasos con cuenta regresiva, resaltando el movimiento actual.
  function wireLavado() {
    document.querySelectorAll("[data-lavar]").forEach(btn => btn.onclick = () => {
      const box = btn.closest(".lavado"), m = ECOE.mt.lavado[btn.dataset.lavar];
      const lis = box.querySelectorAll(".lav-pasos li"), bar = box.querySelector(".lav-bar > div"), reloj = box.querySelector(".lav-reloj");
      const total = m.pasos.reduce((a, p) => a + p.s, 0);
      if (box._t) { clearInterval(box._t); box._t = null; }
      let i = 0, resta = m.pasos[0].s, pasado = 0;
      const pinta = () => {
        lis.forEach((li, k) => { li.classList.toggle("now", k === i); li.classList.toggle("done", k < i); });
        bar.style.width = `${(pasado / total) * 100}%`;
        reloj.textContent = i < m.pasos.length ? `Paso ${m.pasos[i].n}: ${resta} s · total ${pasado}/${total} s` : `Terminado: ${total} s`;
      };
      btn.textContent = "Reiniciar";
      pinta();
      box._t = setInterval(() => {
        if (!document.body.contains(box)) return clearInterval(box._t);
        resta--; pasado++;
        while (i < m.pasos.length && resta <= 0) { i++; resta = i < m.pasos.length ? m.pasos[i].s : 0; }
        if (i >= m.pasos.length) { clearInterval(box._t); box._t = null; lis.forEach(li => { li.classList.remove("now"); li.classList.add("done"); }); }
        pinta();
      }, 1000);
    });
  }

  // Casos en orden cefalocaudal: primero por sistema, luego por su propio orden.
  function casosOrdenados() {
    const pos = {}; ECOE.sistemasInfo.forEach((x, i) => { pos[x.id] = i; });
    return ECOE.list("casos").slice().sort((a, b) => ((pos[a.sistema] ?? 99) - (pos[b.sistema] ?? 99)) || ((a.orden ?? 0) - (b.orden ?? 0)));
  }

  function mediaTrayectoria() {
    const mt = ECOE.mt, L = mt.logistica;
    const casos = casosOrdenados().filter(c => c.estacion);
    // Primer paso de la secuencia donde se cumple cada ítem.
    const paso = id => {
      const k = mt.secuencia.findIndex(p => p.items.includes(id));
      return k > -1 ? `<a href="#/ecoe/mt#paso-${k + 1}" class="small">Paso ${k + 1}</a>` : "";
    };
    return `
      <div class="callout warn"><b>30 de noviembre · 8:00 am · CLAMPS</b>Llega 30 minutos antes. Estaciones de 10 minutos, sin dispositivos electrónicos.</div>
      <div class="cols2">
        <div class="box"><h3>¿Qué es?</h3><p>${L.queEs}</p>${C.list(L.formato)}</div>
        <div class="box"><h3>Lo que esperan de ti</h3>${C.list(L.esperan)}
          <h3>Solo puedes llevar</h3>${C.list(L.materiales)}<p class="muted small">Si el escenario requiere equipo especial, lo proporciona la Facultad.</p></div>
      </div>

      ${lavadoHTML(mt.lavado)}

      <section class="section" id="secuencia"><h2 class="h-ico">${Icon.svg("timer")} La rúbrica, en el orden en que se hace</h2>
        <p>La rúbrica oficial agrupa los 20 ítems por dominio, no por el orden en que ocurren. Aquí están en <b>secuencia de estación</b>,
        con el minuto aproximado de 10. Los chips indican qué ítem cumples en cada paso.
        ${mt.transversales.map(itemChip).join(" ")} se evalúan <b>durante toda la estación</b>.</p>
        <ol class="timeline">${mt.secuencia.map((p, k) => `<li id="paso-${k + 1}">
          <div class="tl-time">${p.min}<span>${p.fase}</span></div>
          <div class="tl-body"><h3>${k + 1}. ${p.titulo} ${p.items.map(itemChip).join(" ")}</h3>
            ${C.list(p.haz)}
            ${p.di ? `<div class="tl-say">${Icon.svg("message")} <span>${p.di}</span></div>` : ""}
            ${p.cuaderno ? `<div class="small muted">Criterio del taller: ${p.cuaderno}</div>` : ""}</div></li>`).join("")}</ol>
      </section>

      <section class="section" id="rubrica"><h2 class="h-ico">${Icon.svg("clipboard")} Rúbrica oficial (20 ítems)</h2>
        <div class="cols2">${mt.dominios.map(d => `<div class="box rub-dom"><h3><span class="item-chip d-${d.id}">${d.id}</span> ${d.titulo}</h3>
          <ul class="rub-list">${d.items.map(i => `<li><span><b>${i.id}</b> ${i.t} ${mt.transversales.includes(i.id) ? `<span class="small muted">Toda la estación</span>` : paso(i.id)}</span></li>`).join("")}</ul></div>`).join("")}</div>
      </section>

      <section class="section" id="practica"><h2 class="h-ico">${Icon.svg("patient")} Practica una estación</h2>
        <p>Casos que se califican con los 20 ítems de la rúbrica. El tiempo corre en segundo plano y al final ves cuánto tardaste (la estación real dura 10 minutos). Antes, repasa
        <a href="#/ecoe/sistema/exploracion-general">Exploración general</a>: protocolo, signos vitales, habitus exterior y estado mental.</p>
        <div class="grid">${casos.map(cardCaso).join("")}</div>
      </section>

      <section class="section"><h2>El día del examen</h2><div class="box">${C.list(L.dia)}</div></section>`;
  }

  /* ---------- Vistas ---------- */
  function inicio() {
    app.innerHTML = `<div class="hero"><h1 class="h-ico">${Icon.svg("target")} ECOE de Media Trayectoria</h1>
        <p class="muted">Logística, higiene de manos, la rúbrica de 20 ítems en el orden en que se hace y estaciones de práctica
        calificadas con esa rúbrica.</p></div>
      ${mediaTrayectoria()}${pie}`;
    wireLavado();
  }

  function sistema(id) {
    const s = ECOE.sistemas[id];
    if (!s) return inicio();
    const titulos = ["Mapa mental", ...s.secciones.map(x => x.titulo), "Examen rápido"];
    app.innerHTML = `${crumbs([["ECOE-MT", "#/ecoe/mt"], [s.titulo]])}
      <div class="page-head">${Icon.tile(Icon.sistema(s.id), "lg")}<div><h1>${s.titulo}</h1>
        <span class="chip accent">${s.capitulo}</span></div></div>
      <p>${s.intro}</p>${C.toc(titulos)}
      <section class="section" id="mapa-mental"><h2>Mapa mental</h2>${C.mapa(s.mapa)}</section>
      ${s.secciones.map(C.seccion).join("")}
      <section class="section" id="examen-rapido"><h2>Examen rápido</h2><div id="quiz"></div></section>${pie}`;
    Q.mount(document.getElementById("quiz"), "sis-" + id, s.quiz, "Examen rápido · " + s.titulo);
  }

  function caso(id) {
    const c = ECOE.casos[id];
    if (!c) return inicio();
    app.innerHTML = `${crumbs([["ECOE-MT", "#/ecoe/mt"], ["Estaciones", "#/ecoe/mt#practica"], [c.titulo]])}
      <div class="page-head">${Icon.tile("patient", "lg")}<div><h1>${c.titulo}</h1><span class="chip">${c.dificultad}</span>
      <span class="chip">${tituloSistema(c.sistema)}</span></div></div><div id="caso"></div>`;
    Caso.mount(document.getElementById("caso"), c);
  }

  /* ---------- Router ---------- */
  // Mismas rutas que Estudiotron (#/ecoe/...), para que el motor de casos funcione sin cambios.
  function route() {
    const [ruta, ancla] = (location.hash.replace(/^#\/?/, "") || "").split("#");
    const [, a, b] = ruta.split("/").filter(Boolean);
    document.querySelectorAll("#topnav a").forEach(x => x.classList.toggle("active", x.dataset.sec === (a === "sistema" ? "sistema" : a === "caso" ? "" : "mt")));
    window.scrollTo(0, 0);
    if (a === "sistema") sistema(b);
    else if (a === "caso") caso(b);
    else inicio();
    if (ancla) document.getElementById(ancla)?.scrollIntoView();
  }
  addEventListener("hashchange", route);
  route();
})();
