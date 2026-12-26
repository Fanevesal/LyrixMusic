const $ = id => document.getElementById(id);
const sections = [...document.querySelectorAll('section')];
const bars = document.querySelector('.bars');
const maxScroll = () => document.documentElement.scrollHeight - innerHeight;
let index = 0, idle;

// The bottom player follows the page: section name, position, and bouncing bars while scrolling
function update() {
  index = sections.reduce((found, s, i) => s.getBoundingClientRect().top < innerHeight * .45 ? i : found, 0);
  if (scrollY >= maxScroll() - 2) index = sections.length - 1;
  $('now').textContent = sections[index].dataset.title;
  $('seek').value = scrollY / maxScroll() * 1000;
}
addEventListener('scroll', () => {
  update();
  bars.classList.add('live');
  clearTimeout(idle);
  idle = setTimeout(() => bars.classList.remove('live'), 200);
}, { passive: true });
const go = step => sections[Math.max(0, Math.min(sections.length - 1, index + step))].scrollIntoView();
$('prev').onclick = () => go(-1);
$('next').onclick = () => go(1);
$('seek').oninput = e => scrollTo({ top: e.target.value / 1000 * maxScroll(), behavior: 'instant' });
update();

// Waveform: each movement lights up its third
const wave = $('wave');
for (let i = 0; i < 72; i++) {
  const bar = document.createElement('i');
  bar.style.height = 18 + Math.abs(Math.sin(i * .55) * Math.cos(i * .17)) * 82 + '%';
  wave.append(bar);
}
const moves = [...document.querySelectorAll('.moves button')];
function pick(n) {
  moves.forEach((m, i) => { m.classList.toggle('on', i === n); m.setAttribute('aria-pressed', i === n); });
  [...wave.children].forEach((b, i) => b.classList.toggle('hit', Math.floor(i / 24) === n));
}
moves.forEach((m, i) => m.onclick = () => pick(i));
pick(0);

// On a web server, warn visitors instead of sending them to a 404 if the installer is missing
if (location.protocol.startsWith('http')) {
  fetch('downloads/Lyrix_Setup.exe', { method: 'HEAD' }).then(res => {
    if (res.ok) return;
    document.querySelectorAll('.js-download').forEach(btn => btn.addEventListener('click', e => {
      e.preventDefault();
      $('status').textContent = 'The installer isn’t available yet. Please check back soon.';
      $('download').scrollIntoView();
    }));
  }).catch(() => {});
}

// Greeting that matches the visitor's clock
const hour = new Date().getHours();
$('hello').textContent = `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}.`;

// Sticky header and current-section link
function mark() {
  document.querySelector('.top').classList.toggle('stuck', scrollY > 20);
  document.querySelectorAll('.top nav a').forEach(a =>
    a.hash === '#' + sections[index].id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', mark, { passive: true });
mark();

// Keyboard shortcuts
$('help').onclick = () => $('keys').showModal();
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'j') go(1);
  if (e.key === 'k') go(-1);
  if (e.key === '?' && !document.querySelector('dialog[open]')) $('keys').showModal();
});

// Click the dashboard to enlarge it
$('dash').onclick = () => $('zoom').showModal();
$('dash').onkeydown = e => { if (e.key === 'Enter') $('zoom').showModal(); };
$('zoom').onclick = () => $('zoom').close();

// The waveform swells under the pointer and selects a movement on click
const ratio = e => (e.clientX - wave.getBoundingClientRect().left) / wave.clientWidth;
const swell = at => [...wave.children].forEach((b, i) =>
  b.style.transform = `scaleY(${1 + Math.max(0, .35 - Math.abs(i - at) * .06)})`);
wave.onpointermove = e => swell(ratio(e) * 72);
wave.onpointerleave = () => swell(-99);
wave.onclick = e => pick(Math.min(2, Math.floor(ratio(e) * 3)));

// Short confirmation messages
let toastTimer;
function toast(message) {
  $('toast').textContent = message;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 4000);
}
document.querySelectorAll('.js-download').forEach(btn => btn.addEventListener('click', e =>
  setTimeout(() => { if (!e.defaultPrevented) toast('Download requested. Open the file when it finishes.'); })));
$('copy').onclick = () => Promise.resolve(navigator.clipboard?.writeText(location.href) ?? Promise.reject())
  .then(() => toast('Link copied'), () => toast('Copy the address from your browser’s address bar.'));
$('notwin').hidden = /Windows/.test(navigator.userAgent);

// The tab says "Paused" while you are away
const pageTitle = document.title;
document.addEventListener('visibilitychange', () => document.title = document.hidden ? 'Paused | LYRIX' : pageTitle);
