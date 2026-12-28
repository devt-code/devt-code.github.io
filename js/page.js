// The page around the tiny me: the menu, the text under the drawings, night mode and sound.
// All the words and drawings are in index.html. This only decides which ones to show.

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('.menu');
const rows = $$('.menu button');
const scenes = $$('.scene');
const drawings = $$('.prop');
const log = $('.log');
const lines = $$('.log p');

const stage = new Stage($('.stage'));
const tiny = new Tiny(stage);
const game = new Game(tiny);

let scene = 'built'; // the menu item that's open
let line = 'exchange'; // the text that's showing: a drawing's name, or "playing" and "over" for the game
let arrow = 0; // the row the menu's arrow points at
let pokes = 0;
let firstRound; // timers
let afterSwipe;
let afterCopy;

const rowOf = (name) => rows.findIndex((el) => el.dataset.scene === name);
const drawingsIn = (name) => $$(`.scene[data-scene=${name}] .prop`).map((el) => el.dataset.key);

function show(name) {
  if (name !== line) log.classList.add('fresh'); // the first line is simply there, and the others slide in
  line = name;
  rows.forEach((el) => el.setAttribute('aria-pressed', el.dataset.scene === scene));
  drawings.forEach((el) => el.setAttribute('aria-pressed', el.dataset.key === line));
  lines.forEach((el) => (el.hidden = el.dataset.line !== line));
  // The drawings make room for the game.
  root.classList.toggle('playing', line === 'playing');
  scenes.forEach((el) => el.classList.toggle('on', el.dataset.scene === scene && line !== 'playing'));
}

function pointAt(row) {
  arrow = row;
  menu.style.setProperty('--arrow', row);
}

// The first round plays by itself. Screen readers only hear about it once someone picks something.
function speakUp() {
  log.setAttribute('aria-live', 'polite');
}

// How many seconds it takes to read a line.
function readingTime(name) {
  const count = (el) => el.textContent.trim().split(/\s+/).length;
  const el = lines.find((el) => el.dataset.line === name);
  return (count(el) - count(el.querySelector('.name'))) / 3.6 + 1;
}

// Everything new starts by dropping whatever was going on.
function interrupt() {
  clearTimeout(firstRound);
  clearTimeout(afterSwipe);
  game.quit();
  tiny.stop();
}

// Sends the tiny me to some drawings, one after another.
async function visit(keys) {
  if (calm.matches) {
    show(keys[0]);
    standBy(keys[0]);
    return;
  }
  for (const key of keys) {
    interrupt();
    stage.measure();
    show(key);
    const started = tiny.clock;
    const it = stage.find(key);
    await tiny.run(it.x - ACTS[key].from * it.scale);
    tiny.face = 1;
    await ACTS[key].play(tiny, it);
    tiny.tidy();
    await tiny.do('stand', Math.max(0.7, readingTime(key) - (tiny.clock - started)));
  }
}

// With reduced motion, it's simply there.
function standBy(key) {
  const { x, scale } = stage.find(key);
  const { from } = ACTS[key];
  tiny.x = x - (from < 30 ? from + 50 : from + 6) * scale;
  stage.lead();
  stage.follow(tiny.x, 1);
  tiny.draw();
}

// Opens a menu item, then goes through its drawings.
function pick(name, keys = drawingsIn(name)) {
  const same = name === scene;
  beep(520, 0.05, 0.03, { wave: 'square' });
  beep(780, 0.08, 0.03, { wave: 'square', later: 0.06 });
  interrupt();
  if (!same) {
    tiny.x -= stage.view;
    stage.open(name);
  }
  scene = name;
  show(keys[0]);
  pointAt(rowOf(name));
  speakUp();
  if (same || calm.matches) visit(keys);
  else tiny.do('hop', 0.46).then(() => visit(keys));
}

// After the first round, it points out that there's more.
async function hint() {
  pointAt(rowOf('side'));
  tiny.face = -1;
  tiny.say('six more up there', 2.1);
  await tiny.do('show', 2.1);
  pointAt(rowOf(scene));
}

function play() {
  const count = (score) => $$('.score').forEach((el) => (el.textContent = score));
  interrupt();
  stage.measure();
  count(0);
  show('playing');
  speakUp();
  stage.el.focus({ preventScroll: true });
  game.start({ onFix: count, onOver: () => show('over') });
}

// The menu.

rows.forEach((el, row) => {
  const aim = () => {
    if (row === arrow) return;
    beep(440, 0.04, 0.02, { wave: 'square' });
    pointAt(row);
  };
  el.addEventListener('mouseenter', aim);
  el.addEventListener('focus', aim);
  el.addEventListener('click', () => pick(el.dataset.scene));
});

menu.addEventListener('mouseleave', () => pointAt(rowOf(scene)));

menu.addEventListener('keydown', (event) => {
  const row = rows.indexOf(document.activeElement);
  const to = { ArrowDown: row + 1, ArrowUp: row - 1, Home: 0, End: rows.length - 1 }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  rows.at(to % rows.length).focus();
});

// Email. The links open a mail app, but plenty of people read their mail in the browser, where such a link
// may do nothing. So a click copies the address too, and everything with data-copied says so for a while.

function swapWords() {
  $$('[data-copied]').forEach((el) => {
    [el.textContent, el.dataset.copied] = [el.dataset.copied, el.textContent];
  });
}

function swapBack() {
  if (document.hidden) {
    afterCopy = setTimeout(swapBack, 5000); // nobody's looking, so it waits
    return;
  }
  swapWords();
  afterCopy = null;
}

async function copyAddress() {
  try {
    await navigator.clipboard.writeText($('#email').href.replace('mailto:', ''));
  } catch {
    return; // the address is still there to read
  }
  if (!afterCopy) swapWords();
  clearTimeout(afterCopy);
  afterCopy = setTimeout(swapBack, 5000);
}

$$('[href^="mailto:"], [data-key=mail]').forEach((el) => el.addEventListener('click', copyAddress));
$('#email').addEventListener('click', () => pick('hi', ['mail']));

// The stage.

drawings.forEach((el) => {
  el.addEventListener('click', () => {
    speakUp();
    visit([el.dataset.key]);
  });
});

// Click the ground, and it runs there.
stage.el.addEventListener('click', (event) => {
  if (tiny.game || event.target.closest('.prop, .hit')) return;
  const x = event.clientX - stage.el.getBoundingClientRect().left + stage.view;
  const goal = clamp(x, 18, stage.length - 18);
  if (calm.matches) {
    tiny.x = goal;
    tiny.draw();
    return;
  }
  interrupt();
  tiny.run(goal).then(() => tiny.do('hop', 0.5));
});

// Click the tiny me, but not too often.
$('.hit').addEventListener('click', () => {
  if (tiny.game || calm.matches) return;
  interrupt();
  const reply = ['hey', 'again?', 'I’m working here'][pokes++ % 4];
  if (!reply) {
    tiny.fall('fine.');
    return;
  }
  tiny.say(reply, 1.3);
  tiny.do('hop', 0.5);
});

// After a swipe through the side quests, it runs to the one in the middle.
stage.road.addEventListener('scroll', () => {
  if (!stage.swiped()) return;
  tiny.draw();
  clearTimeout(afterSwipe);
  if (calm.matches) return;
  afterSwipe = setTimeout(() => {
    const middle = stage.view + stage.width / 2;
    const distance = (key) => Math.abs(stage.find(key).x - middle);
    const [nearest] = drawingsIn('side').sort((a, b) => distance(a) - distance(b));
    if (nearest !== line) visit([nearest]);
  }, 180);
});

addEventListener('resize', () => {
  const before = stage.length;
  stage.measure();
  const growth = before ? stage.length / before : 1;
  tiny.x *= growth;
  if (tiny.goal !== null) tiny.goal *= growth;
  tiny.draw();
});

// The game.

$$('.play').forEach((el) => el.addEventListener('click', play));

document.addEventListener('pointerdown', (event) => {
  if (tiny.game && !event.target.closest('a, button')) game.jump();
});

stage.el.addEventListener('keydown', (event) => {
  if (!tiny.game || ![' ', 'ArrowUp', 'Enter'].includes(event.key)) return;
  event.preventDefault();
  game.jump();
});

// Night and sound.

function label(button, text) {
  button.title = text;
  button.setAttribute('aria-label', text);
}

function setNight(night) {
  root.classList.toggle('night', night);
  label($('#night'), night ? 'Switch to day' : 'Switch to night');
  $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--paper').trim();
  tiny.night = night;
}

$('#night').addEventListener('click', () => {
  setNight(!tiny.night);
  try {
    if (tiny.night) localStorage.night = 'yes';
    else localStorage.removeItem('night');
  } catch {} // private windows can refuse to remember
  if (tiny.idle !== 'stand') {
    tiny.idle = tiny.night ? 'sleep' : 'sit';
    tiny.still = 0;
    tiny.wake();
  }
});

$('#sound').addEventListener('click', async () => {
  const ready = sound.toggle();
  root.classList.toggle('loud', sound.on);
  label($('#sound'), sound.on ? 'Turn sound off' : 'Turn sound on');
  if (!sound.on) return;

  // If the round is already over, it plays again. Otherwise there would be nothing left to hear.
  const quiet = tiny.clock && !tiny.game && !tiny.step && tiny.goal === null && !calm.matches;
  if (quiet) {
    const again = line !== 'over';
    interrupt();
    tiny.say('hear that?', 1.1, stage.scale < 1.3 ? 33 : 0);
    tiny
      .do('hop', 0.5)
      .then(() => tiny.do('stand', 0.6))
      .then(() => again && visit(drawingsIn(scene)));
  }

  await ready;
  [523, 659, 784].forEach((pitch, i) => beep(pitch, i < 2 ? 0.14 : 0.32, 0.06, { later: 0.03 + i * 0.1 }));
});

// And off it goes, as soon as there's something to see.

function begin() {
  if (!stage.visible) {
    addEventListener('resize', begin, { once: true });
    return;
  }
  tiny.x = stage.width * 0.05;
  tiny.draw();
  if (calm.matches) {
    standBy('exchange');
    return;
  }
  firstRound = setTimeout(() => {
    if (stage.visible) visit(drawingsIn('built')).then(hint);
    else begin();
  }, 900);
}

setNight(root.classList.contains('night'));
begin();
