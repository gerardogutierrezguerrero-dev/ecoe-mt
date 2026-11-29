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

/*@BLOQUE_MT@*/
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
