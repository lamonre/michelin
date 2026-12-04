/* global d3, scrollama */

// ─────────────────────────────────────────────────────────────
// L'altra cuina: tres gràfics de pendent (2011 → 2024)
// Tot va dins d'una funció que s'executa sola, perquè els noms
// d'aquí no xoquin amb els de script.js (com CONFIG).
// ─────────────────────────────────────────────────────────────
(function () {

  // Format català: coma decimal, sense decimals
  const enter = d3.formatLocale({ decimal: ",", thousands: ".", grouping: [3], currency: ["", " €"] }).format(",.0f");

  // Tot el que no són dades: títols, unitats i com s'escriuen els números
  const MESURES = {
    participacio: { titol: "Qui s'ocupa de preparar els àpats a les llars?",                 unitat: "% de persones que cuinen sobre la població total", format: v => `${enter(v)} %` },
    durada:       { titol: "Qui cuina a les llars, quant de temps hi dedica?", unitat: "mitjana de minuts al dia",            format: v => `${enter(v)} min` },
    distribucio:  { titol: "Quant de temps dediquem a cuinar?",         unitat: "minuts al dia de tota la població",            format: v => `${enter(v)} min` }
  };
  const ANYS = [2011, 2024];
  const SEXES = ["homes", "dones"];   // les dones, les últimes: es dibuixen per sobre

  d3.csv("cuinaCasa.csv", d3.autoType).then(inici);

  function inici(dades) {
    // Accés directe a cada valor: valors.get("durada").get("dones").get(2024).valor
    const valors = d3.index(dades, d => d.mesura, d => d.sexe, d => d.any);

    // Els dos gràfics en minuts comparteixen escala, perquè són l'un al costat de l'altre
    const maxMinuts = d3.max(dades.filter(d => d.mesura !== "participacio"), d => d.valor);
    const maxEscala = { participacio: 100, durada: maxMinuts, distribucio: maxMinuts };

    const figures = d3.selectAll("#cuina .pendent");
    const passos = d3.selectAll("#cuina .pas-cuina");

    // Títol i unitat de cada gràfic, en HTML perquè el text es pugui partir en línies
    figures.each(function () {
      const mesura = MESURES[this.dataset.mesura];
      d3.select(this).insert("figcaption", "svg").html(
        `<span class="titol">${mesura.titol}</span><span class="unitat">${mesura.unitat}</span>`
      );
    });

    // ── Dibuix d'un gràfic de pendent ──────────────────────────
    function dibuixaPendent(figura) {
      const mesura = figura.dataset.mesura;
      const format = MESURES[mesura].format;
      const svg = d3.select(figura).select("svg");
      const W = svg.node().clientWidth;
      const H = svg.node().clientHeight;
      svg.attr("viewBox", [0, 0, W, H]).selectAll("*").remove();

      const m = { top: 16, right: 100, bottom: 32, left: 52 };
      const x = d3.scalePoint().domain(ANYS).range([m.left, W - m.right]);
      const y = d3.scaleLinear().domain([0, maxEscala[mesura]]).nice().range([H - m.bottom, m.top]);

      // eix: guies verticals als dos anys, línia del zero i etiquetes dels anys
      const eix = svg.append("g").attr("class", "eix");
      eix.selectAll(".guia").data(ANYS).join("line").attr("class", "guia")
        .attr("x1", d => x(d)).attr("x2", d => x(d))
        .attr("y1", m.top).attr("y2", H - m.bottom);
      eix.append("line").attr("class", "zero")
        .attr("x1", m.left).attr("x2", W - m.right)
        .attr("y1", y(0)).attr("y2", y(0));
      eix.selectAll("text").data(ANYS).join("text")
        .attr("x", d => x(d)).attr("y", H - m.bottom + 22)
        .attr("text-anchor", "middle")
        .text(d => d);

      // una sèrie (línia + dos punts + etiquetes) per a cada sexe
      for (const sexe of SEXES) {
        const [primer, darrer] = ANYS.map(any => valors.get(mesura).get(sexe).get(any));
        const g = svg.append("g").attr("class", `serie serie-${sexe}`);

        g.append("line")
          .attr("x1", x(primer.any)).attr("y1", y(primer.valor))
          .attr("x2", x(darrer.any)).attr("y2", y(darrer.valor));

        g.selectAll("circle").data([primer, darrer]).join("circle")
          .attr("cx", d => x(d.any)).attr("cy", d => y(d.valor)).attr("r", 5);

        // valor del 2011, a l'esquerra del punt
        g.append("text")
          .attr("x", x(primer.any) - 10).attr("y", y(primer.valor))
          .attr("text-anchor", "end").attr("dominant-baseline", "middle")
          .text(format(primer.valor));

        // valor del 2024 i nom del grup, a la dreta del punt
        const t = g.append("text")
          .attr("x", x(darrer.any) + 10).attr("y", y(darrer.valor))
          .attr("dominant-baseline", "middle");
        t.append("tspan").attr("class", "valor").text(format(darrer.valor));
        t.append("tspan").attr("class", "nom").attr("dx", 6).text(sexe);
      }
    }

    function dibuixaTot() {
      figures.each(function () { dibuixaPendent(this); });
    }

    // ── Scrollytelling ─────────────────────────────────────────
    // Pas n: a l'ordinador es veuen els gràfics 1..n (s'acumulen);
    // al mòbil, només el gràfic n (ho decideix el CSS amb .actiu).
    function activa(n) {
      figures
        .classed("visible", (d, i) => i < n)
        .classed("actiu", (d, i) => i === n - 1);
    }

    dibuixaTot();
    activa(0);

    const scroller = scrollama();
    scroller
      .setup({ step: "#cuina .pas-cuina", offset: 0.8 })            // el gràfic s'activa quan la marca arriba al 80% de l'alçada de la pantalla (0.8), és a dir, gairebé tan bon punt entra x baix
      .onStepEnter(({ element }) => activa(+element.dataset.pas))
      .onStepExit(({ index, direction }) => {
        if (index === 0 && direction === "up") activa(0);   // tornant enrere, abans del primer pas
      });

    // redibuixa quan canvia la mida de la finestra (esperant que l'usuària acabi)
    let temps;
    window.addEventListener("resize", () => {
      clearTimeout(temps);
      temps = setTimeout(() => { dibuixaTot(); scroller.resize(); }, 150);
    });
  }
})();