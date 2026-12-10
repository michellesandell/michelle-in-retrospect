/* Hover is a temporary preview. A deliberate selection always wins. */
const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)');
document.querySelectorAll('.photo-pair').forEach((figure) => {
  const toggle = figure.querySelector('.photo-toggle');
  const stage = figure.querySelector('.photo-stage');
  const clearPreview = () => figure.classList.remove('photo-preview');
  stage.addEventListener('pointerenter', (event) => {
    if (hoverCapable.matches && event.pointerType !== 'touch' && !toggle.checked) {
      figure.classList.add('photo-preview');
    }
  });
  stage.addEventListener('pointerleave', clearPreview);
  stage.addEventListener('pointercancel', clearPreview);
  toggle.addEventListener('change', clearPreview);
  hoverCapable.addEventListener('change', clearPreview);
});
