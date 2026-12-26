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

// Record shelf: stays in this browser, and each title gets its own cover colours
let shelf = load('lyrix-shelf', []);
const show = () => {
  $('shelf').replaceChildren(...shelf.map((title, i) => {
    const h = [...title].reduce((n, c) => (n * 31 + c.codePointAt(0)) % 360, 7);
    const b = document.createElement('button'), s = document.createElement('span');
    b.className = 'lp'; b.style.background = `repeating-radial-gradient(circle at ${h % 100}% 30%,hsl(${h} 80% 70%) 0 12px,hsl(${(h + 60) % 360} 75% 60%) 13px 26px)`;
    s.textContent = title; b.append(s); b.title = 'Remove from shelf';
    b.onclick = () => { shelf.splice(i, 1); save('lyrix-shelf', shelf); show(); };
    return b;
  }));
  $('empty').hidden = shelf.length > 0;
};
$('add').onsubmit = e => { e.preventDefault(); const v = $('song').value.trim(); if (!v) return; shelf = [v, ...shelf].slice(0, 12); save('lyrix-shelf', shelf); $('song').value = ''; show(); };
$('song').onkeydown = e => e.stopPropagation();
show();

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
window.lyrixCommands?.push(['Make a beat', () => $('studio').scrollIntoView()], ['Open your record shelf', () => $('mine').scrollIntoView()], ['One quiet minute', () => $('breathe').click()]);
})();
