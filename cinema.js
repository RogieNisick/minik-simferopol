(() => {
 const film = document.querySelector('#film');
 const demo = document.querySelector('#demo');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 const saveData = navigator.connection?.saveData;
 const choices = [...document.querySelectorAll('.modes button')];
 const description = document.querySelector('#description');
 const calculate = document.querySelector('#calculate');
 const notes = [
  description.textContent,
  'Под котлован или яму подберём ковш по размерам выемки. Для расчёта нужны длина, ширина и глубина.',
  'Для выравнивания площадки есть планировочный ковш шириной 120 см. Укажите длину и ширину участка.',
  'Так ковш формирует ступени на склоне. Возможность работ и стоимость уточните по фото участка.',
  'Для столбов забора есть гидробур диаметром 15 или 30 см. Максимальная глубина лунки — 1,5 м.'
 ];
 let selected = choices[0];
 const ext = demo.canPlayType('video/webm; codecs="vp9"') && !navigator.vendor?.includes('Apple') ? 'webm' : 'mp4';
 function loadDemo() {
  if (!demo.hasAttribute('src')) demo.src = 'media/' + selected.dataset.film + '.' + ext;
 }
 function player(video, name) {
  const button = video.parentElement.querySelector('.toggle');
  let inView = false;
  let manual = null;
  const sync = () => {
   button.setAttribute('aria-label', (video.paused ? 'Воспроизвести ' : 'Приостановить ') + name);
   button.querySelector('use').setAttribute('href',video.paused ? '#play' : '#pause');
  };
  const refresh = () => {
   const auto = !reduced.matches && !saveData;
   if ((inView || document.fullscreenElement === video) && !document.hidden && (manual ?? auto)) {
    if (video === demo) loadDemo();
    video.play().catch(sync);
   } else video.pause();
  };
  function toggle() {
   manual = video.paused;
   refresh();
  }
  video.addEventListener('play',sync);
  video.addEventListener('pause',sync);
  video.addEventListener('emptied',sync);
  video.addEventListener('click',() => { if (!video.controls) toggle() });
  button.addEventListener('click',toggle);
  const observer = new IntersectionObserver(entries => {
   inView = entries[entries.length - 1].isIntersecting;
   refresh();
  });
  observer.observe(video);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',() => {manual = null;refresh()});
  return refresh;
 }
 // Keep the excavator in the centre of a portrait crop as it comes off the truck.
 const framing = [[0,70],[3,70],[6,28],[11,27],[17,59],[28,84],[47,83],[56,93],[67,92],[77,86],[91,82],[100,80],[120,78]];
 function frameFilm() {
  const t = film.currentTime;
  const i = framing.findIndex(([end]) => end > t);
  if(i<1) return;
  const [a,x] = framing[i-1], [b,y] = framing[i];
  film.style.setProperty('--focus', (x + (y-x)*(t-a)/(b-a))+'%');
 }
 film.addEventListener('timeupdate',frameFilm);
 film.muted = true;
 const resume = () => {
  if (!document.hidden && film.paused) film.play().catch(()=>{});
 };
 document.addEventListener('visibilitychange',resume);
 window.addEventListener('pageshow',resume);
 document.addEventListener('pointerdown',resume,{passive:true});
 resume();
 const refreshDemo = player(demo,'анимацию');
 demo.addEventListener('error',() => {
  if (demo.getAttribute('src')?.endsWith('.webm')) demo.src = 'media/' + selected.dataset.film + '.mp4';
 });
 choices.forEach((item,i) => item.addEventListener('click',() => {
  if (item === selected) return;
  selected.setAttribute('aria-pressed','false');
  selected = item;
  selected.setAttribute('aria-pressed','true');
  document.querySelector('.counter b').textContent = String(i+1).padStart(2,'0');
  description.textContent = notes[i];
  const confirm = item.dataset.film === 'terracing';
  calculate.firstChild.textContent = confirm ? 'Обсудить участок ' : 'Рассчитать стоимость ';
  calculate.href = confirm ? '#contact' : '#estimate';
  demo.setAttribute('aria-label', item.textContent);
  demo.poster = 'media/' + item.dataset.film + '.webp';
  demo.removeAttribute('src');
  demo.load();
  refreshDemo();
 }));
 calculate.addEventListener('click',() => {
  if (calculate.hash !== '#estimate') return;
  const radio = document.querySelector('#jobs input[value="'+selected.dataset.job+'"]');
  radio.checked = true;
  radio.dispatchEvent(new Event('change',{bubbles:true}));
 });
})();
