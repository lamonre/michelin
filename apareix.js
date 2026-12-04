// ─────────────────────────────────────────────────────────────
// Aparició suau dels elements marcats amb data-apareix
// quan entren a la pantalla
// ─────────────────────────────────────────────────────────────
(function () {
  const elements = document.querySelectorAll("[data-apareix]");

  // els amaguem des del JavaScript: si el JS fallés, el text continuaria visible
  elements.forEach(el => el.classList.add("amagat"));

  const observador = new IntersectionObserver(entrades => {
    entrades.forEach(entrada => {
      if (entrada.isIntersecting) {
        entrada.target.classList.remove("amagat");
        observador.unobserve(entrada.target);   // ja s'ha vist: no cal vigilar-lo més
      }
    });
  }, { threshold: 0 });                   // l'element apareix quan se'n veu el 20%

  elements.forEach(el => observador.observe(el));
})();