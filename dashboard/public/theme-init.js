/* Theme avant le premier rendu, sans flash. Fichier a part : la CSP refuse les scripts en ligne. */
(function () {
  try {
    var p = localStorage.getItem('dashboard:theme') || 'auto';
    var d = p === 'sombre' || (p === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (d) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
