document.addEventListener('DOMContentLoaded', () => {
  const btnEntrer = document.querySelector('#btn-entrer');
  const transition = document.querySelector('#transition-ecran');

  if (btnEntrer && transition) {
    btnEntrer.addEventListener('click', (e) => {
      e.preventDefault();
      const cible = btnEntrer.getAttribute('href');

      transition.classList.add('actif');

      setTimeout(() => {
        window.location.href = cible;
      }, 800);
    });
  }

  window.addEventListener('pageshow', () => {
    if (transition) {
      transition.classList.remove('actif');
    }
  });
});