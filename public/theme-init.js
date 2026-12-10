/* Theme avant le premier rendu : voir index.html. */
(function () {
  try {
    var p = localStorage.getItem('muscu:theme') || 'auto';
    var d = p === 'sombre' || (p === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (d) {
      document.documentElement.classList.add('dark');
      // Barre d'etat iOS (style default) teintee par theme-color des le lancement.
      document.querySelector('meta[name="theme-color"]').setAttribute('content', '#000000');
    }
  } catch (e) {}
})();
