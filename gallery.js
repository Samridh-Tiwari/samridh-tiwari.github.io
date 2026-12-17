(() => {
  const dialog = document.querySelector('#photo-dialog');
  if (!dialog || !dialog.showModal) return;
  const img = dialog.querySelector('img');
  let trigger;
  document.querySelectorAll('.gallery-image').forEach(link => link.addEventListener('click', e => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); trigger = link; img.src = link.href; img.alt = link.querySelector('img').alt;
    dialog.querySelector('p').textContent = link.closest('figure').querySelector('figcaption').textContent; dialog.showModal();
  }));
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => trigger?.focus());
})();
