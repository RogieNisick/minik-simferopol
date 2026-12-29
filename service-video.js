(() => {
  const video = document.querySelector('.service-visual video');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;

  function syncPlayback() {
    if (inView && !document.hidden && !reducedMotion.matches) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  });
  observer.observe(video);
  reducedMotion.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
})();
