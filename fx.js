(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Headline words rise one by one
const h1 = document.querySelector('h1');
h1.innerHTML = h1.textContent.trim().split(' ').map((w, i) => `<span class="w"><span style="--i:${i}">${w}</span></span>`).join(' ');

// Loading screen: full length on the first visit of a session, brief afterwards
let seen = false;
try { seen = sessionStorage.getItem('seen'); sessionStorage.setItem('seen', '1'); } catch {}
setTimeout(() => {
  $('loader').classList.add('out');
  document.documentElement.classList.add('ready');
  setTimeout(() => $('loader').remove(), 800);
}, calm || seen ? 0 : 500);

// Staggered entrances as content scrolls into view
[...wave.children].forEach((b, i) => b.style.setProperty('--i', i));
const seer = new IntersectionObserver(entries => entries.filter(e => e.isIntersecting).forEach(e => {
  e.target.classList.add('in');
  seer.unobserve(e.target);
}), { threshold: .15 });
document.querySelectorAll('#home p, #home .btn, main h2, .list li, .moves button, .note, .sleeve, .after li').forEach(el => {
  el.classList.add('rv');
  el.style.setProperty('--d', [...el.parentNode.children].indexOf(el) * 90 + 'ms');
  seer.observe(el);
});
seer.observe(wave);

// Manifesto lights up word by word with the scroll
const big = document.querySelector('.big');
big.innerHTML = big.innerHTML.split('<br>').map(line => line.trim().split(' ').map(w => `<span>${w}</span>`).join(' ')).join('<br>');
const words = big.querySelectorAll('span');
function light() {
  const box = big.getBoundingClientRect();
  const done = (innerHeight * .85 - box.top) / (box.height + innerHeight * .2) * words.length;
  words.forEach((w, i) => w.classList.toggle('lit', i < done));
}
addEventListener('scroll', light, { passive: true });
light();

// Download buttons lean towards the pointer
if (!calm && matchMedia('(pointer: fine)').matches) document.querySelectorAll('.js-download').forEach(btn => {
  btn.onpointermove = e => {
    const r = btn.getBoundingClientRect();
    btn.style.translate = `${(e.clientX - r.x - r.width / 2) * .15}px ${(e.clientY - r.y - r.height / 2) * .3}px`;
  };
  btn.onpointerleave = () => btn.style.translate = '';
});

// Ambient loop synthesised in the browser, driving the visualiser
let audio, beat, frame;
function sound(on) {
  if (on === !!audio) return;
  $('sound').setAttribute('aria-pressed', on);
  $('sound').firstElementChild.className = `bi bi-volume-${on ? 'up' : 'mute'}-fill`;
  document.body.classList.toggle('sounding', on);
  if (!on) {
    clearInterval(beat); cancelAnimationFrame(frame); audio.close(); audio = null;
    [...bars.children, ...wave.children].forEach(b => b.style.height = b.dataset.h || '');
    swell(-99);
    return;
  }
  audio = new AudioContext();
  const out = audio.createAnalyser(); out.fftSize = 64; out.connect(audio.destination);
  const note = (freq, length, volume) => {
    const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
    osc.type = 'triangle'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + .03);
    gain.gain.exponentialRampToValueAtTime(.0001, t + length);
    osc.connect(gain).connect(out); osc.start(t); osc.stop(t + length);
  };
  let step = 0;
  beat = setInterval(() => {
    if (step % 8 === 0) note([110, 87.3, 130.8, 98][step / 8 % 4], 2.6, .12);
    note([220, 261.6, 329.6, 392, 440, 523.3][[0, 2, 4, 1, 3, 5, 2, 4][step % 8]], 1.1, .06);
    step++;
  }, 320);
  const data = new Uint8Array(out.frequencyBinCount);
  (function draw() {
    out.getByteFrequencyData(data);
    [...bars.children].forEach((b, i) => b.style.height = 15 + data[i + 1] / 3 + '%');
    [...wave.children].forEach((b, i) => b.style.transform = `scaleY(${.6 + data[i % 24] / 300})`);
    frame = requestAnimationFrame(draw);
  })();
}
[...wave.children].forEach(b => b.dataset.h = b.style.height);
$('sound').onclick = () => sound(!audio);
document.addEventListener('visibilitychange', () => document.hidden && sound(false));

// Command palette (Ctrl or Cmd + K)
const to = id => () => $(id).scrollIntoView();
const commands = [
  ['Download for Windows', () => document.querySelector('.js-download').click()],
  ['Features', to('features')], ['How it plays', to('how')], ['Why LYRIX', to('why')],
  ['Get the installer', to('download')], ['Back to the top', to('home')],
  ['Play or stop the ambient sound', () => sound(!audio)],
  ['Copy link to this page', () => $('copy').click()],
  ['Keyboard shortcuts', () => $('keys').showModal()]
];
window.lyrixCommands = commands;
const cmd = $('cmd'), input = cmd.querySelector('input'), list = cmd.querySelector('ul');
let found = [], sel = 0;
const run = c => { if (!c) return; cmd.close(); c[1](); };
function render() {
  const want = input.value.toLowerCase().replace(/ /g, '');
  found = commands.filter(c => { let i = 0; for (const ch of c[0].toLowerCase()) if (ch === want[i]) i++; return i === want.length; });
  list.replaceChildren(...found.map((c, i) => {
    const li = document.createElement('li'), b = document.createElement('button');
    b.textContent = c[0]; b.className = i === sel ? 'sel' : ''; b.onclick = () => run(c);
    li.append(b); return li;
  }));
  if (!found.length) list.textContent = 'No match. Try “download”.';
}
function open() {
  if (document.querySelector('dialog[open]')) return;
  input.value = ''; sel = 0; render(); cmd.showModal();
}
input.oninput = () => { sel = 0; render(); };
input.onkeydown = e => {
  e.stopPropagation();
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    sel = (sel + (e.key === 'ArrowDown' ? 1 : found.length - 1)) % (found.length || 1);
    render();
  }
  if (e.key === 'Enter') { e.preventDefault(); run(found[sel]); }
};
$('find').onclick = open;
cmd.onclick = e => e.target === cmd && cmd.close();
addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
});
})();
