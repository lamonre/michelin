/* global d3, scrollama */

// ─────────────────────────────────────────────────────────────
// Paràmetres per afinar
// ─────────────────────────────────────────────────────────────
const CONFIG = {
  colors: {
    dona: "#CB0028",        
    home: "#B8B8B8",        
    desconegut: "#E4E1DA"   // files sense dades de qui hi va pujar
  },
  ompliment: 0.9,             // espai entre flors quan hi ha + 1 estrella
  estil: "contorn",           // a escollir "ple" o "contorn", segons com vull q siguin les estrelles
  gruixContorn: 1.5,            // gruix contorn, en píxels (només x l'estil "contorn")
  anyInici: 2000,
  anyFi: 2027,
  anyBuit: 2016,            // any a partir del qual no hi ha cap dona
  retardPerAny: 60,         // ms entre any i any quan apareix el camp
  dones: [                  // per poder posar noms a les dones del recompte
    "Carme Ruscalleda", "Mey Hofmann", "Montse Estruch", "Fina Puigdevall",
    "Zaraida Cotonat", "Isabel Juncà", "Kyoko Ii"
  ]
};

// ─────────────────────────────────────────────────────────────
// Dades
// ─────────────────────────────────────────────────────────────
// Llegeix una fila del CSV. Les columnes persHomes i percDones no calen:
// la proporció es calcula a partir de homes i dones.
function llegeixFila(d) {
  const num = s => (s === undefined || s.trim() === "" ? null : +s);
  const homes = num(d.homes);
  const dones = num(d.dones);
  const conegut = homes !== null && dones !== null && homes + dones > 0;
  return {
    any: +d.anyGuia,
    restaurant: d.restaurant.trim(),
    lloc: d.lloc.trim(),
    cuiners: [d.cuiner1, d.cuiner2, d.cuiner3].map(s => (s || "").trim()).filter(Boolean),
    estrelles: +d.estrelles,
    homes, dones, conegut,
    propDones: conegut ? dones / (homes + dones) : 0
  };
}

d3.csv("dades.csv", llegeixFila).then(inici);

// Tot el que ve a continuació s'executa quan el CSV ja s'ha llegit
function inici(dades) {

  const anys = d3.range(CONFIG.anyInici, CONFIG.anyFi + 1);
  const coneguts = dades.filter(d => d.conegut);
  const recents = coneguts.filter(d => d.any >= CONFIG.anyBuit);
  const nomsDones = Array.from(new Set(
    dades.slice().sort((a, b) => a.any - b.any).flatMap(d => d.cuiners).filter(n => CONFIG.dones.includes(n))
  ));

  const stats = {
    files: dades.length,
    persones: d3.sum(coneguts, d => d.homes + d.dones),
    homes: d3.sum(coneguts, d => d.homes),
    dones: d3.sum(coneguts, d => d.dones),
    anyBuit: CONFIG.anyBuit,
    homesRecents: d3.sum(recents, d => d.homes),
    donesRecents: d3.sum(recents, d => d.dones),
    homesUnicsRecents: new Set(
      recents.flatMap(d => d.cuiners).filter(n => !CONFIG.dones.includes(n))
    ).size,
    nombreDones: nomsDones.length,
    nomsDones: new Intl.ListFormat("ca", { type: "conjunction" }).format(nomsDones)
  };
  stats.pct = Math.round(100 * stats.dones / stats.persones);

  // omple els números dels textos de l'HTML (els elements amb data-dada)
  document.querySelectorAll("[data-dada]").forEach(el => {
    el.textContent = stats[el.dataset.dada];
  });


  // ─────────────────────────────────────────────────────────────
  // La forma: flor de vuit lòbuls (dibuixada en un quadrat de 256 × 256)
  //  codi: té x fer estrelles no+ amb contorn o estrelles plenes
  // ─────────────────────────────────────────────────────────────
  const FORMA = "M 128 0 C 147.68 0 164.04 14.213 167.377 32.934 C 182.974 22.055 204.594 23.574 218.51 37.49 C 232.426 51.406 233.944 73.025 223.066 88.622 C 241.787 91.96 256 108.32 256 128 C 256 147.68 241.787 164.04 223.065 167.377 C 233.944 182.974 232.426 204.594 218.51 218.51 C 204.594 232.426 182.974 233.944 167.377 223.065 C 164.04 241.787 147.68 256 128 256 C 108.32 256 91.959 241.787 88.622 223.065 C 73.025 233.944 51.406 232.426 37.49 218.51 C 23.574 204.594 22.055 182.974 32.934 167.377 C 14.213 164.04 0 147.68 0 128 C 0 108.32 14.213 91.96 32.934 88.622 C 22.056 73.025 23.574 51.406 37.49 37.49 C 51.406 23.574 73.025 22.055 88.622 32.934 C 91.96 14.213 108.32 0 128 0 Z";
  let comptadorTalls = 0;

    // dibuixa una flor dins d'un grup <g>, amb radi R
  function dibuixaEstrella(g, d, R) {
    const f = g.append("g").attr("transform", `scale(${R / 128}) translate(-128,-128)`);
    const color = !d.conegut ? CONFIG.colors.desconegut
      : d.propDones >= 1 ? CONFIG.colors.dona
      : CONFIG.colors.home;

    // pinta la forma segons l'estil: plena (fill) o només el contorn (stroke)
    const pinta = (path, c) => CONFIG.estil === "ple"
      ? path.attr("fill", c)
      : path.attr("fill", "none")
          .attr("stroke", c)
          .attr("stroke-width", CONFIG.gruixContorn)
          .attr("vector-effect", "non-scaling-stroke");

    pinta(f.append("path").attr("d", FORMA), color);

    // equips mixtos: la meitat de baix del color de les dones (a les dades només hi ha casos del 50%)
    if (d.conegut && d.propDones > 0 && d.propDones < 1) {
      const id = `tall-${comptadorTalls++}`;
      f.append("clipPath").attr("id", id).append("rect")
        .attr("x", -20).attr("y", 256 * (1 - d.propDones))
        .attr("width", 300).attr("height", 300);
      pinta(f.append("path").attr("d", FORMA).attr("clip-path", `url(#${id})`), CONFIG.colors.dona);
    }
  }

  // ─────────────────────────────────────────────────────────────
  // El camp
  // ─────────────────────────────────────────────────────────────
  const svg = d3.select("#camp");
  const contenidor = document.querySelector(".grafic");
  const tooltip = d3.select("#tooltip");
  let estatActual = 0;

  function dibuixaCamp() {
    const W = svg.node().clientWidth;
    const H = svg.node().clientHeight;
    svg.attr("viewBox", [0, 0, W, H]);
    svg.selectAll("*").remove();

    const m = { top: 8, right: 150, bottom: 40, left: 60 };
    const y = d3.scaleBand().domain(anys).range([m.top, H - m.bottom]);
    const perAny = d3.group(dades, d => d.any);
    const maxPerAny = d3.max(perAny.values(), v => v.length);
    const cel = Math.min(y.bandwidth(), (W - m.left - m.right) / maxPerAny);
    const r = d3.scaleSqrt().domain([0, 3]).range([0, (cel / 2) * CONFIG.ompliment]);

    // posició de cada flor: una fila per any, d'esquerra a dreta
    const glifs = [];
    for (const [any, files] of perAny) {
      files.slice()
        //.sort((a, b) => d3.ascending(a.estrelles, b.estrelles))          // si es canvia ascending x descending, les flors amb + estrelles queden a l'esquerra
        .sort((a, b) => d3.descending(a.propDones, b.propDones) || d3.ascending(a.estrelles, b.estrelles))    // així, l'ordre de les estrelles/any és x dones i x núm estrelles alhora
        .forEach((d, i) => glifs.push({
          ...d,
          cx: m.left + cel * (i + 0.5),
          cy: y(any) + y.bandwidth() / 2
        }));
    }

    // eix d'anys, a l'esquerra
    const eix = svg.append("g").attr("class", "eix");
    eix.append("line")
      .attr("x1", m.left - 10).attr("x2", m.left - 10)
      .attr("y1", m.top).attr("y2", H - m.bottom);
    eix.selectAll("text")
      .data(anys.filter(a => a % 5 === 0 || a === CONFIG.anyFi))
      .join("text")
      .attr("x", m.left - 18)
      .attr("y", a => y(a) + y.bandwidth() / 2)
      .attr("text-anchor", "end")
      .attr("dominant-baseline", "middle")
      .text(a => a);

    // anotació del buit, a la dreta de les files
    const yb0 = y(CONFIG.anyBuit), yb1 = y(CONFIG.anyFi) + y.bandwidth();
    const xb = m.left + cel * maxPerAny + 12;
    const anot = svg.append("g").attr("class", "anotacio-buit");
    anot.append("line").attr("x1", xb).attr("x2", xb).attr("y1", yb0).attr("y2", yb1);
    anot.append("line").attr("x1", xb - 6).attr("x2", xb).attr("y1", yb0).attr("y2", yb0);
    anot.append("line").attr("x1", xb - 6).attr("x2", xb).attr("y1", yb1).attr("y2", yb1);
    anot.append("text").attr("x", xb + 10).attr("y", (yb0 + yb1) / 2 - 8)
      .text(`${CONFIG.anyBuit}–${CONFIG.anyFi}`);
    anot.append("text").attr("x", xb + 10).attr("y", (yb0 + yb1) / 2 + 10)
      .text(`${stats.homesUnicsRecents} homes (alguns més d'un cop)`);
    anot.append("text").attr("x", xb + 10).attr("y", (yb0 + yb1) / 2 + 28)
      .text(`i cap dona`);

    // flors
    const sel = svg.append("g").selectAll("g.glif")
      .data(glifs)
      .join("g")
      .attr("class", d => [
        "glif",
        !d.conegut ? "desconegut" : d.dones > 0 ? "amb-dones" : "sense-dones",
        d.any >= CONFIG.anyBuit ? "recent" : ""
      ].join(" "))
      .attr("transform", d => `translate(${d.cx},${d.cy})`)
      .style("transition-delay", d => `${(d.any - CONFIG.anyInici) * CONFIG.retardPerAny}ms`);

    sel.each(function (d) {
      dibuixaEstrella(d3.select(this).append("g").attr("class", "cos"), d, r(d.estrelles));
    });

    // tooltip en passar el ratolí per sobre d'una flor
    sel
      .on("mouseenter", (ev, d) => {
        const persones = d.cuiners.length ? d.cuiners.join(", ") : "Sense dades";
        tooltip.attr("hidden", null).html(
          `<strong>${d.restaurant}</strong> <span class="suau"> (${d.lloc})</span><br>` +
          `${d.any} · ${d.estrelles} ${d.estrelles === 1 ? "estrella" : "estrelles"}<br>` +
          `<span class="suau">${persones}</span>`
        );
      })
      .on("mousemove", ev => {
        const [mx, my] = d3.pointer(ev, contenidor);
        const esquerra = mx > contenidor.clientWidth * 0.6;
        tooltip
          .style("left", esquerra ? null : `${mx + 14}px`)
          .style("right", esquerra ? `${contenidor.clientWidth - mx + 14}px` : null)
          .style("top", `${my + 14}px`);
      })
      .on("mouseleave", () => tooltip.attr("hidden", true));

    svg.attr("class", `estat-${estatActual}`);
  }

  // ─────────────────────────────────────────────────────────────
  // Llegenda (entre el text inicial i el gràfic)
  // ─────────────────────────────────────────────────────────────
  function dibuixaLlegenda() {
    const R = 14;
    const r = d3.scaleSqrt().domain([0, 3]).range([0, R]);
    const ll = d3.select("#llegenda").append("svg")
      .attr("viewBox", [0, 0, 390, 60])
      .attr("width", "100%")
      .style("max-width", "390px");

    [1, 2, 3].forEach((e, i) => {
      const g = ll.append("g").attr("transform", `translate(${34 + i * 50},${R + 4})`);
      dibuixaEstrella(g, { conegut: true, propDones: 0 }, r(e));
      g.append("text").attr("class", "llegenda-text").attr("y", R + 24)
        .attr("text-anchor", "middle").text(e === 1 ? "1 estrella" : e);
    });

    [
      { etiqueta: "homes", propDones: 0 },
      { etiqueta: "dones", propDones: 1 },
      { etiqueta: "mixt", propDones: 0.5 }
    ].forEach((c, i) => {
      const g = ll.append("g").attr("transform", `translate(${230 + i * 70},${R + 4})`);
      dibuixaEstrella(g, { conegut: true, propDones: c.propDones }, R * 0.8);
      g.append("text").attr("class", "llegenda-text").attr("y", R + 24)
        .attr("text-anchor", "middle").text(c.etiqueta);
    });
  }

  // ─────────────────────────────────────────────────────────────
  // Scrollytelling
  // ─────────────────────────────────────────────────────────────
  function activaPas(element) {
    estatActual = +element.dataset.pas;
    document.querySelectorAll(".pas").forEach(p => p.classList.toggle("actiu", p === element));
    svg.attr("class", `estat-${estatActual}`);
  }

  dibuixaLlegenda();
  dibuixaCamp();

  const scroller = scrollama();
  scroller
    .setup({ step: ".pas", offset: 0.6 })
    .onStepEnter(({ element }) => activaPas(element));

  // redibuixa el gràfic quan canvia la mida de la finestra
  let temps;
  window.addEventListener("resize", () => {
    clearTimeout(temps);
    temps = setTimeout(() => { dibuixaCamp(); scroller.resize(); }, 150);
  });
}