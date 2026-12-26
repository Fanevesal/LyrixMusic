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

(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const q = s => document.querySelector(s), now = $('now'), player = q('.player');
const el = (tag, cls, parent = document.body, html = '') => { const n = document.createElement(tag); n.className = cls; n.innerHTML = html; parent.append(n); return n; };
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const morph = f => document.startViewTransition && !calm ? document.startViewTransition(f) : (f(), null);
const sounding = () => document.body.classList.contains('sounding');
let ac;
const ctx = () => { ac ??= new AudioContext(); ac.resume(); return ac; };
const scale = [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
const tone = (f, v = .1) => { const c = ctx(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .7); o.connect(g).connect(c.destination); o.start(); o.stop(t + .7); };
const ripple = (x, y) => { if (calm) return; const r = el('i', 'ripple'); r.style.left = x + 'px'; r.style.top = y + 'px'; r.onanimationend = () => r.remove(); };

// [1] Lights off: dark mode opens as a circle from the button (or press L)
const lamp = document.createElement('button'); lamp.id = 'lamp'; lamp.setAttribute('aria-label', 'Toggle dark mode'); $('find').after(lamp);
// [2] Follows your system theme, then remembers your own choice
const prefers = matchMedia('(prefers-color-scheme: dark)');
// [3] Press A to change the accent colour across the whole site; it is remembered
const accents = ['#ccf95c', '#ffb4a2', '#9ee6ff', '#e2c6ff'];
let a = (+get('lyrix-accent') || 0) % 4;
// [5] The browser toolbar colour matches what is on screen
const chrome = () => q('meta[name=theme-color]').content = sections[index].id === 'why' ? accents[a] : root.dataset.bsTheme === 'dark' ? '#101114' : '#fbfcf8';
const paint = d => { root.dataset.bsTheme = d ? 'dark' : 'light'; lamp.innerHTML = `<i class="bi bi-${d ? 'sun' : 'moon'}-fill"></i>`; chrome(); };
const lights = () => {
  const d = root.dataset.bsTheme !== 'dark', r = lamp.getBoundingClientRect();
  root.style.setProperty('--lx', r.x + r.width / 2 + 'px'); root.style.setProperty('--ly', r.y + r.height / 2 + 'px');
  root.classList.add('iris'); set('lyrix-theme', d ? 'dark' : 'light');
  const t = morph(() => paint(d)); t ? t.finished.finally(() => root.classList.remove('iris')) : root.classList.remove('iris');
};
lamp.onclick = lights;
prefers.onchange = () => get('lyrix-theme') || paint(prefers.matches);

// [4] The tab icon takes your accent and dances as a live equaliser while sound plays
const link = q('link[rel=icon]'), cv = document.createElement('canvas'); cv.width = cv.height = 64;
const plain = link.href;
const icon = () => {
  if (!sounding() && !a) return link.href = plain;
  const c = cv.getContext('2d'); c.fillStyle = accents[a]; c.fillRect(0, 0, 64, 64); c.fillStyle = '#15161a';
  [18, 32, 48, 32, 18].forEach((h, i) => { if (sounding()) h = 12 + Math.random() * 42; c.fillRect(7 + i * 11, 32 - h / 2, 6, h); });
  link.href = cv.toDataURL();
};
new MutationObserver(icon).observe(document.body, { attributeFilter: ['class'] });
setInterval(() => sounding() && !document.hidden && icon(), 200);
const accent = () => { root.style.setProperty('--lime', accents[a]); icon(); chrome(); };
const shift = () => { a = (a + 1) % 4; set('lyrix-accent', a); accent(); };
paint(get('lyrix-theme') ? get('lyrix-theme') === 'dark' : prefers.matches); accent();

// [6] A giant wordmark whose letters swell towards your pointer
const giant = el('div', 'giant container', document.body, [...'LYRIX'].map(c => `<span>${c}</span>`).join(''));
giant.setAttribute('aria-hidden', 'true'); q('footer').before(giant);
giant.onpointermove = e => [...giant.children].forEach(s => { const r = s.getBoundingClientRect(), k = Math.max(0, 1 - Math.abs(e.clientX - r.x - r.width / 2) / 320); s.style.fontWeight = 200 + 700 * k; s.style.fontStretch = 65 + 60 * k + '%'; });
giant.onpointerleave = () => [...giant.children].forEach(s => s.removeAttribute('style'));
// [8] Studio-light glare follows the pointer across the dashboard
const shot = q('.shot');
shot.onpointermove = e => { const r = shot.getBoundingClientRect(); shot.style.setProperty('--x', e.clientX - r.x + 'px'); shot.style.setProperty('--y', e.clientY - r.y + 'px'); };
// [9] Headings and paragraphs balance their lines to avoid lonely words
document.querySelectorAll('h2,.note,main p').forEach(n => n.style.textWrap = 'balance');
// [10] The dashboard morphs into its enlarged view
const dash = $('dash'), zoom = $('zoom'), large = zoom.querySelector('img');
dash.onclick = () => { dash.style.viewTransitionName = 'dash'; const t = morph(() => { dash.style.viewTransitionName = ''; large.style.viewTransitionName = 'dash'; zoom.showModal(); }); t?.finished.finally(() => large.style.viewTransitionName = ''); };
dash.onkeydown = e => { if (e.key === 'Enter') dash.click(); };

// [12] The waveform is an instrument: drag across it, or hover with sound on
let lastNote = -1;
wave.addEventListener('pointermove', e => { const n = Math.max(0, Math.min(9, Math.floor(e.offsetX >= 0 ? (e.clientX - wave.getBoundingClientRect().x) / wave.clientWidth * 10 : 0))); if (n !== lastNote && (sounding() || e.buttons)) { tone(scale[n], .07); lastNote = n; } });
// [13] With sound on, each feature row plays its own note
document.querySelectorAll('.list li').forEach((li, i) => li.addEventListener('pointerenter', () => sounding() && tone(scale[i + 2], .07)));

// [14] Grab the record and spin it; it keeps its momentum
const disc = q('.disc');
let angle = 0, speed = 0, held = false, prev, spinning, noise;
const aim = e => { const r = disc.getBoundingClientRect(); return Math.atan2(e.clientY - r.y - r.height / 2, e.clientX - r.x - r.width / 2) * 180 / Math.PI; };
// [15] Scratching it makes a scratch sound that follows your speed
const scratch = v => {
  const c = ctx();
  if (!noise) { noise = c.createBuffer(1, c.sampleRate * .06, c.sampleRate); noise.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1); }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise; f.type = 'bandpass'; f.frequency.value = 400 + v * 120; g.gain.value = Math.min(.25, v / 60);
  s.connect(f).connect(g).connect(c.destination); s.start();
};
const turn = () => {
  if (!held) { angle += speed; speed *= .96; }
  disc.style.rotate = angle + 'deg';
  if (held || Math.abs(speed) > .1) spinning = requestAnimationFrame(turn);
  else { spinning = 0; disc.style.animation = disc.style.translate = disc.style.rotate = ''; }
};
disc.onpointerdown = e => { held = true; speed = 0; prev = aim(e); disc.setPointerCapture(e.pointerId); disc.style.animation = 'none'; disc.style.translate = '12%'; spinning ||= requestAnimationFrame(turn); };
disc.onpointermove = e => { if (!held) return; const n = aim(e); speed = ((n - prev + 540) % 360) - 180; angle += speed; prev = n; if (Math.abs(speed) > 2) scratch(Math.abs(speed)); };
disc.onpointerup = disc.onpointercancel = () => held = false;

// [16] Flip the sleeve to read side B, a tracklist built from your features
const cover = q('.cover'), front = cover.innerHTML + '<small>Flip for side B</small>';
const back = '<ol>' + [...document.querySelectorAll('.list h3')].map(h => `<li>${h.textContent}</li>`).join('') + '</ol><small>Flip to side A</small>';
let side = false;
cover.innerHTML = front; cover.tabIndex = 0; cover.setAttribute('role', 'button');
cover.onclick = () => { side = !side; cover.animate?.([{ transform: 'none' }, { transform: 'rotateY(90deg)' }, { transform: 'none' }], calm ? 0 : 500); setTimeout(() => cover.innerHTML = side ? back : front, calm ? 0 : 250); };
cover.onkeydown = e => { if (e.key === 'Enter') cover.click(); };
// [17] Clicking empty space sends out a sound-wave ripple
addEventListener('pointerdown', e => e.target.closest('a,button,input,dialog,.player,.disc,.cover,img') || ripple(e.clientX, e.clientY));
// [18] Click the logo five times quickly for a surprise
let taps = 0, tapTimer;
q('.brand').addEventListener('click', () => {
  clearTimeout(tapTimer); tapTimer = setTimeout(() => taps = 0, 1500);
  if (++taps < 5) return; taps = 0;
  for (let i = 0; i < 24; i++) { const d = el('i', 'rain'); d.style.left = Math.random() * 100 + 'vw'; d.style.animationDelay = Math.random() + 's'; d.onanimationend = () => d.remove(); }
});

// [20] Press play (or P) and the page plays itself; any touch stops it
const auto = document.createElement('button'); $('prev').before(auto);
let playing = 0;
const face = () => { auto.innerHTML = `<i class="bi bi-${playing ? 'pause' : 'play'}-fill"></i>`; auto.setAttribute('aria-label', playing ? 'Pause auto-scroll' : 'Play the page'); };
const stop = () => { cancelAnimationFrame(playing); playing = 0; face(); };
const tour = () => {
  if (playing) return stop();
  let pos = scrollY >= maxScroll() - 2 ? 0 : scrollY, last = performance.now();
  const step = t => { pos += Math.min(50, t - last) * .09; last = t; scrollTo({ top: pos, behavior: 'instant' }); if (pos < maxScroll()) playing = requestAnimationFrame(step); else stop(); };
  playing = requestAnimationFrame(step); face();
};
auto.onclick = tour; face();
['wheel', 'touchstart', 'pointerdown'].forEach(n => addEventListener(n, e => playing && !auto.contains(e.target) && stop(), { passive: true }));

// [21] Your scroll position reads like a track time
const seek = $('seek'), track = document.createElement('span'); track.className = 'track'; seek.before(track); track.append(seek);
const time = el('span', '', player); time.id = 'time';
const clock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const tick = () => time.textContent = clock(scrollY / 90) + ' / ' + clock(maxScroll() / 90);
// [22] Chapter marks on the seek bar
const marks = () => { track.querySelectorAll('i').forEach(i => i.remove()); sections.forEach(s => el('i', '', track).style.left = Math.min(99, s.offsetTop / maxScroll() * 100) + '%'); tick(); };
addEventListener('load', marks); addEventListener('resize', marks); marks();
// [23] Hover the seek bar to preview which section you will land in
const tip = el('output', '', track); tip.hidden = true;
seek.onpointermove = e => { const r = seek.getBoundingClientRect(), x = (e.clientX - r.x) / r.width; tip.textContent = sections.reduce((f, s) => s.offsetTop <= x * maxScroll() + innerHeight * .45 ? s : f, sections[0]).dataset.title; tip.style.left = x * 100 + '%'; tip.hidden = false; };
seek.onpointerleave = () => tip.hidden = true;
// [24] On phones, swipe the player to skip sections
let sx = null;
player.addEventListener('pointerdown', e => sx = e.target === seek ? null : e.clientX);
player.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 60) go(e.clientX < sx ? 1 : -1); sx = null; });

// [29] Returning visitors are offered the spot where they left off
const saved = +get('lyrix-at');
if (saved > 0 && sections[saved] && !location.hash) {
  const back2 = el('button', 'chip resume', document.body, `Resume at “${sections[saved].dataset.title}”`);
  back2.onclick = () => { sections[saved].scrollIntoView(); back2.remove(); };
  setTimeout(() => back2.remove(), 9000);
}
// [25] The section name rolls over like a track display
// [28] The address follows your section, so a copied link opens right there
let current = 0;
addEventListener('scroll', () => {
  tick(); if (index === current) return; current = index;
  history.replaceState(null, '', index ? '#' + sections[index].id : location.pathname + location.search);
  set('lyrix-at', index); chrome(); if (!calm) now.animate([{ translate: '0 80%', opacity: 0 }, { translate: '0', opacity: 1 }], 250);
}, { passive: true });
// [30] Night owls get their own greeting
if (new Date().getHours() < 5) $('hello').textContent = 'Up late.';
// [31] Visitors who are not on Windows can send the link to their PC
const send = el('button', 'btn btn-outline-dark btn-sm d-block mt-2', $('notwin'), 'Send it to my PC');
send.onclick = () => { const url = location.href.split('#')[0]; navigator.share ? navigator.share({ title: 'LYRIX', url }).catch(() => {}) : location.href = 'mailto:?subject=LYRIX&body=' + encodeURIComponent(url); };
// Removes the old offline worker, and tells you when the connection drops
navigator.serviceWorker?.getRegistrations().then(all => all.forEach(w => w.unregister())).catch(() => {});
addEventListener('offline', () => toast('You’re offline.'));
addEventListener('online', () => toast('Back online'));

// [33] Select any text and save it as a poster
const chip = el('button', 'chip', document.body, 'Save as poster'); chip.hidden = true;
let quote = '';
document.addEventListener('selectionchange', () => {
  const s = getSelection(), t = s.toString().trim();
  if (t.length < 4 || t.length > 140) return chip.hidden = true;
  quote = t; const r = s.getRangeAt(0).getBoundingClientRect();
  chip.style.left = Math.max(8, Math.min(r.x, innerWidth - 170)) + 'px'; chip.style.top = Math.max(8, r.y - 48) + 'px'; chip.hidden = false;
});
chip.onpointerdown = e => e.preventDefault();
chip.onclick = () => {
  const p = document.createElement('canvas'); p.width = 1080; p.height = 1350;
  const c = p.getContext('2d'); c.fillStyle = accents[a]; c.fillRect(0, 0, 1080, 1350);
  c.fillStyle = '#15161a'; c.font = '800 92px Archivo, sans-serif';
  let line = '', y = 220;
  quote.split(/\s+/).forEach(w => { if (line && c.measureText(line + ' ' + w).width > 900) { c.fillText(line, 90, y); y += 108; line = w; } else line = line ? line + ' ' + w : w; });
  c.fillText(line, 90, y, 900); c.font = '900 48px Archivo, sans-serif'; c.fillText('LYRIX', 90, 1260);
  const d = document.createElement('a'); d.href = p.toDataURL(); d.download = 'lyrix-poster.png'; d.click(); chip.hidden = true;
};

// [19] Leave it alone for 90 seconds and a spinning-record clock appears
const saver = el('div', 'saver', document.body, '<div class="rec"></div><time></time><p>Move to come back</p>'); saver.hidden = true;
let dozing;
const wake = () => { saver.hidden = true; clearTimeout(dozing); dozing = setTimeout(() => { if (document.hidden || sounding() || document.body.classList.contains('jamming') || playing || q('dialog[open]')) return; saver.querySelector('time').textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); saver.hidden = false; }, 90000); };
['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach(n => addEventListener(n, wake, { passive: true })); wake();

// [11] The Z to M keys are a playable piano
// [26] Keys 1 to 5 jump straight to a section
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || q('dialog[open]') || e.target.matches('input')) return;
  const k = e.key.toLowerCase(), n = k.length === 1 ? 'zxcvbnm'.indexOf(k) : -1;
  if (n >= 0) { tone(scale[n + 1]); ripple(innerWidth * (n + 1) / 8, innerHeight - 130); }
  if (k === 'p') return tour();
  stop();
  if (k === 'l') lights();
  if (k === 'a') shift();
  if (/^[1-9]$/.test(k)) sections[k - 1]?.scrollIntoView();
});
[['L', 'Lights'], ['A', 'Accent colour'], ['P', 'Play the page'], ['1–7', 'Jump to a section'], ['Z–M', 'Play notes']].forEach(([k, t]) => $('keys').querySelector('form').insertAdjacentHTML('beforebegin', `<p><kbd>${k}</kbd> ${t}</p>`));
// [35] The command menu understands shorthand like dwnld and knows the new tricks
window.lyrixCommands?.push(['Toggle dark mode', lights], ['Change accent colour', shift], ['Play the page', tour]);
// Bonus: A hello for anyone who opens the developer console
console.log('%c LYRIX %c Music meets freedom. Try the Z to M keys.', 'background:#ccf95c;color:#15161a;font:900 24px sans-serif', 'font:14px sans-serif');
})();

(() => {
const q = s => document.querySelector(s);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
addEventListener('pointermove', e => { document.body.style.setProperty('--mx', e.clientX + 'px'); document.body.style.setProperty('--my', e.clientY + 'px'); }, { passive: true });

// Beat maker: sounds are scheduled on the audio clock, so timing stays tight
const names = ['Bell', 'Hat', 'Snare', 'Bass', 'Kick'];
const presets = { Calm: ['1000001000100000', '0010001000100010', '0000000000000000', '1000000010000000', '1000000000000000'],
  Drive: ['0000001000000010', '1010101010101010', '0000100000001000', '1001001010010010', '1000100010001000'],
  'Late night': ['0010000001001000', '1000100010001001', '0000100000001000', '1000000100100000', '1000000000100000'] };
let grid = load('lyrix-beat', presets.Drive), ac, hiss, timer, step = 0, at = 0;
const cells = names.map((name, r) => {
  const row = document.createElement('div'); row.className = 'row16'; row.append(name); $('seq').append(row);
  return Array.from({ length: 16 }, (_, c) => {
    const b = document.createElement('button'); b.setAttribute('aria-label', `${name}, step ${c + 1}`); row.append(b);
    b.onclick = () => { const s = [...grid[r]]; s[c] = s[c] === '1' ? '0' : '1'; grid = grid.with(r, s.join('')); draw(); };
    return b;
  });
});
function draw() { cells.forEach((row, r) => row.forEach((b, c) => b.setAttribute('aria-pressed', grid[r][c] === '1'))); save('lyrix-beat', grid); }
const env = (node, t, vol, len) => { const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); node.connect(g).connect(ac.destination); node.start(t); node.stop(t + len); };
const hit = (r, c, t) => {
  if (r === 1 || r === 2) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = hiss; f.type = 'highpass'; f.frequency.value = r === 1 ? 7000 : 1500; s.connect(f); const g = ac.createGain(); g.gain.setValueAtTime(r === 1 ? .08 : .18, t); g.gain.exponentialRampToValueAtTime(.001, t + (r === 1 ? .05 : .18)); f.connect(g).connect(ac.destination); s.start(t); return; }
  const o = ac.createOscillator();
  o.type = r === 3 ? 'triangle' : 'sine';
  o.frequency.setValueAtTime(r === 0 ? [523, 659, 784, 880][c % 4] : r === 3 ? [55, 55, 65, 49][c >> 2] : 140, t);
  if (r === 4) o.frequency.exponentialRampToValueAtTime(40, t + .2);
  env(o, t, r === 4 ? .5 : r === 3 ? .2 : .07, r === 0 ? .5 : .25);
};
const stop = () => { clearInterval(timer); timer = 0; document.body.classList.remove('jamming'); $('beat').textContent = 'Play beat'; cells.flat().forEach(b => b.classList.remove('now')); };
const start = () => {
  if (!ac) { ac = new AudioContext(); hiss = ac.createBuffer(1, ac.sampleRate * .25, ac.sampleRate); hiss.getChannelData(0).forEach((_, i, d) => d[i] = Math.random() * 2 - 1); }
  ac.resume(); step = 0; at = ac.currentTime + .05; document.body.classList.add('jamming'); $('beat').textContent = 'Stop beat';
  timer = setInterval(() => {
    while (at < ac.currentTime + .12) {
      const c = step % 16;
      grid.forEach((line, r) => line[c] === '1' && hit(r, c, at));
      setTimeout(() => timer && cells.forEach(row => row.forEach((b, i) => b.classList.toggle('now', i === c))), (at - ac.currentTime) * 1000);
      at += 15 / $('bpm').value; step++;
    }
  }, 25);
};
$('beat').onclick = () => timer ? stop() : start();
Object.keys(presets).forEach(n => { const b = document.createElement('button'); b.className = 'btn btn-outline-dark'; b.textContent = n; b.onclick = () => { grid = presets[n]; draw(); }; $('presets').append(b); });
$('wipe').onclick = () => { grid = names.map(() => '0'.repeat(16)); draw(); };
draw();

// One quiet minute: breathe in for 4 seconds, out for 6, with a soft chord that follows
const quiet = $('quiet'), orb = q('.orb'), cue = $('cue');
let calm, loop, hum;
$('breathe').onclick = () => {
  stop(); quiet.showModal();
  hum = new AudioContext(); const g = hum.createGain(); g.gain.value = .005; g.connect(hum.destination);
  [220, 277.2, 329.6].forEach(f => { const o = hum.createOscillator(); o.frequency.value = f; o.connect(g); o.start(); });
  let n = 0;
  const cycle = () => {
    if (n++ === 6) { cue.textContent = 'That was your minute.'; clearInterval(loop); g.gain.setTargetAtTime(0, hum.currentTime, 1); return; }
    cue.textContent = 'Breathe in'; g.gain.linearRampToValueAtTime(.05, hum.currentTime + 4);
    orb.animate([{ scale: .5 }, { scale: 1, offset: .4 }, { scale: .5 }], { duration: 10000, easing: 'ease-in-out' });
    calm = setTimeout(() => { cue.textContent = 'Breathe out'; g.gain.linearRampToValueAtTime(.005, hum.currentTime + 6); }, 4000);
  };
  cycle(); loop = setInterval(cycle, 10000);
};
quiet.onclose = () => { clearInterval(loop); clearTimeout(calm); orb.getAnimations().forEach(a => a.cancel()); hum?.close(); };
document.addEventListener('visibilitychange', () => document.hidden && stop());
window.lyrixCommands?.push(['Make a beat', () => $('studio').scrollIntoView()], ['One quiet minute', () => $('breathe').click()]);
})();

// Custom cursor: a play-shaped pointer with a tiny record trailing behind it (mouse only)
if (matchMedia('(pointer: fine)').matches) (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
  const tip = document.createElement('div'), rec = document.createElement('div');
  tip.id = 'cur'; rec.id = 'cur-rec';
  tip.innerHTML = '<svg viewBox="0 0 22 22" width="24" height="24"><path d="M2 2 20 9 9 20Z"/></svg>';
  document.body.append(rec, tip);
  let x = 0, y = 0, rx = 0, ry = 0, angle = 0, over = false, down = false;
  const hide = () => root.classList.remove('cur');
  addEventListener('pointermove', e => {
    // Popups and text fields keep the normal cursor
    if (e.pointerType !== 'mouse' || e.target.closest?.('dialog, textarea, input:not([type=range])')) return hide();
    x = e.clientX; y = e.clientY;
    if (!root.classList.contains('cur')) { rx = x; ry = y; root.classList.add('cur'); }
    over = !!e.target.closest?.('a, button, label, input, [role=button], .disc, .wave');
    tip.style.translate = `${x}px ${y}px`; tip.classList.toggle('over', over); rec.classList.toggle('over', over);
  }, { passive: true });
  addEventListener('pointerdown', () => down = true);
  addEventListener('pointerup', () => down = false);
  root.addEventListener('mouseleave', hide);
  (function frame() {
    const k = calm ? 1 : .18, dx = (x + 22 - rx) * k, dy = (y + 24 - ry) * k;
    rx += dx; ry += dy;
    // Spins faster as you move or hover, and runs backwards while you press
    if (!calm) angle += down ? -14 : (over ? 8 : 2) + Math.hypot(dx, dy);
    rec.style.translate = `${rx}px ${ry}px`; rec.style.rotate = angle + 'deg';
    requestAnimationFrame(frame);
  })();
})();
