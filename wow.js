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
const icon = () => {
  if (!sounding() && !a) return link.href = 'assets/icon.ico';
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
// [32] Keeps working offline, and tells you when the connection drops
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('offline', () => toast('You’re offline. This page may keep playing from your cache.'));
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
[['L', 'Lights'], ['A', 'Accent colour'], ['P', 'Play the page'], ['1–8', 'Jump to a section'], ['Z–M', 'Play notes']].forEach(([k, t]) => $('keys').querySelector('form').insertAdjacentHTML('beforebegin', `<p><kbd>${k}</kbd> ${t}</p>`));
// [35] The command menu understands shorthand like dwnld and knows the new tricks
window.lyrixCommands?.push(['Toggle dark mode', lights], ['Change accent colour', shift], ['Play the page', tour]);
// Bonus: A hello for anyone who opens the developer console
console.log('%c LYRIX %c Music meets freedom. Try the Z to M keys.', 'background:#ccf95c;color:#15161a;font:900 24px sans-serif', 'font:14px sans-serif');
})();
