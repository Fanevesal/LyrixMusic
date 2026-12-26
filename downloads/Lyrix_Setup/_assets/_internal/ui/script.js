const STEPS = [
  { label: 'Downloading LYRIX',     look: 'scan'  },
  { label: 'Unzipping the package', look: 'think' },
  { label: 'Finding the app',       look: 'scan'  },
  { label: 'Creating the shortcut', look: 'write' },
];

// [time in seconds, x, y] within a 1.8s reading loop
const SCAN = [[0, 0, 0], [0.35, 8, 0], [0.55, 15, 0], [0.75, -15, 3], [1.15, -14, 3], [1.4, 0, 1]];

const intro = document.querySelector('#intro');
const card = document.querySelector('#progress');
const $ = (selector) => card.querySelector(selector);
const face = $('.face'), mouth = $('.mouth'), title = $('h1'), sub = $('.sub');
const eyes = card.querySelectorAll('.eye');

const bars = STEPS.map(() => $('.bar').appendChild(document.createElement('i')));
const rows = STEPS.map((step) => {
  const li = document.createElement('li');
  li.innerHTML = '<span aria-hidden="true"></span>';
  li.append(step.label);
  return $('ul').appendChild(li);
});

let start = null, last = 0, current = -1, finished = 0, from = 0;
let state = { step: 0, progress: 0, done: false, error: null, locked: false };
const pos = { x: 0, y: 0, r: 0 };

// Where the eyes want to be: [x, y, rotation]
function target(look, t) {
  if (look === 'think') return t < 1.2 ? [5, -11, -10] : [12, -9, -10];
  if (look === 'write') return [Math.sin(t * 4) * 3, 10, 0];
  const [, x, y] = SCAN.filter(([time]) => time <= t % 1.8).pop();
  return [x, y, 0];
}

function show(index) {
  const done = index === STEPS.length;
  card.classList.toggle('done', done);
  face.classList.toggle('writing', STEPS[index]?.look === 'write');

  [bars, rows].forEach((list) => list.forEach((el, n) => {
    el.className = n < index ? 'full' : n === index ? 'active' : '';
  }));

  title.textContent = done ? 'Done' : STEPS[index].label;
  // restart the title's entrance and shimmer
  title.style.animation = 'none';
  void title.offsetWidth;
  title.style.animation = '';
}

function frame(now) {
  if (state.error) return;
  start ??= now;
  const t = (now - start) / 1000;

  const index = state.done ? STEPS.length : state.step;
  if (index !== current) { show(current = index); from = t; }

  const done = state.done;
  if (done && !finished) finished = t;
  const secs = Math.floor(done ? finished : t);
  let text = done ? 'Shortcut added to your desktop' : `Step ${index + 1} of ${STEPS.length}`;
  if (!done && state.progress !== null) text += ` · ${Math.round(state.progress * 100)}%`;
  if (secs) text += ` · ${secs}s`;
  if (sub.textContent !== text) sub.textContent = text;
  if (bars[index]) bars[index].style.setProperty('--p', `${(state.progress ?? 0) * 100}%`);

  const [x, y, r] = done ? [0, -1, 0] : target(STEPS[index].look, t - from);
  const ease = 1 - Math.exp(-Math.min(now - last, 50) / 60);
  last = now;
  pos.x += (x - pos.x) * ease;
  pos.y += (y - pos.y) * ease;
  pos.r += (r - pos.r) * ease;

  eyes.forEach((eye, n) => {
    const side = n ? 1 : -1;
    // the eye on the far side of a head turn shrinks a little
    const scale = done ? 1 : 1 - Math.max(0, side * pos.x) / 70;
    eye.style.transform =
      `translate(${pos.x + side * (done ? 10 : 9.5)}px, ${pos.y}px) rotate(${pos.r}deg) scale(${scale})`;
  });
  mouth.style.transform = `translate(${pos.x}px, ${pos.y + 10}px)`;

  requestAnimationFrame(frame);
}

const retry = $('#retry'), cancel = $('.cancel');

// Python does the work; the page just asks where it has got to
async function poll() {
  state = await pywebview.api.state();
  cancel.disabled = state.locked;
  if (state.done) { cancel.textContent = 'Close'; return; }
  if (state.error) {
    card.classList.add('failed');
    title.textContent = 'Install stopped';
    sub.textContent = state.error;
    sub.classList.add('error');
    retry.hidden = false;
    cancel.textContent = 'Close';
    return;
  }
  setTimeout(poll, 150);
}

async function install() {
  intro.hidden = true;
  card.hidden = false;
  card.classList.remove('failed');
  sub.classList.remove('error');
  retry.hidden = true;
  cancel.textContent = 'Cancel';
  start = null; current = -1; finished = 0;
  state = { step: 0, progress: 0, done: false, error: null, locked: false };
  await pywebview.api.install();
  card.focus({ preventScroll: true });
  requestAnimationFrame(frame);
  poll();
}

const installButton = document.querySelector('#install');
installButton.disabled = true;  // until the Python bridge is up
const ready = () => { installButton.disabled = false; };
if (window.pywebview?.api?.install) ready();
else window.addEventListener('pywebviewready', ready);

installButton.addEventListener('click', install);
retry.addEventListener('click', install);
document.querySelectorAll('.cancel').forEach((b) =>
  b.addEventListener('click', () => pywebview.api.cancel()));
