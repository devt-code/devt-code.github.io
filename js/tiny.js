// The tiny me. It runs, does what it's told, and is drawn again on every frame.

const round = (n) => n.toFixed(1);

// An arm or a leg: two equal bones from a joint to a point, as an SVG path.
// bend says which way the knee or elbow goes, and end adds a foot.
function limb(x1, y1, x2, y2, bone, bend, end = '') {
  const far = Math.hypot(x2 - x1, y2 - y1) || 0.01;
  const reach = Math.min(far, 2 * bone - 0.05);
  const ux = (x2 - x1) / far;
  const uy = (y2 - y1) / far;
  const out = Math.sqrt(bone * bone - (reach * reach) / 4) * bend;
  const knee = [x1 + (ux * reach) / 2 - uy * out, y1 + (uy * reach) / 2 + ux * out];
  const tip = [x1 + ux * reach, y1 + uy * reach];
  return `M${round(x1)},${round(y1)}L${knee.map(round)}L${tip.map(round)}${end}`;
}

class Tiny {
  constructor(stage) {
    this.stage = stage;
    this.svg = stage.el.querySelector('.me');
    this.figure = this.svg.querySelector('.figure');
    this.word = this.svg.querySelector('.say');
    this.parts = {};
    for (const el of this.figure.querySelectorAll('[data-body]')) this.parts[el.dataset.body] = el;

    // Where it is.
    this.x = 0; // in px along the ground
    this.up = 0; // above the ground, in drawing units
    this.face = 1; // 1 looks right, -1 looks left
    this.speed = 0;
    this.strides = 0;

    // What it's up to.
    this.goal = null; // where it's running to
    this.step = null; // what it's doing
    this.idle = 'stand'; // what it does when there's nothing to do
    this.still = 0; // and for how many seconds it has
    this.night = false;
    this.game = null; // the game, while it's on
    this.moving = []; // the parts of drawings it has set in motion

    // How it looks.
    this.pose = { ...STAND };
    this.squash = 0; // landing squashes it, and a spring brings it back
    this.spring = 0;
    this.height = 0;
    this.talk = 0; // how many more seconds the word over its head stays
    this.lift = 0;
    this.room = 44; // how close to the edge of the screen that word may get

    this.clock = 0; // seconds since its first frame
  }

  // Everything it does is a list of steps to wait on. When something new comes up, the step it was on
  // never finishes, and the rest of that list is dropped with it.

  run(x) {
    this.stage.lead();
    this.step = null;
    this.goal = x;
    this.rouse();
    return new Promise((arrive) => (this.arrive = arrive));
  }

  // Holds a pose for some seconds. A step can also slide it sideways, or call then() once it's hit of the way through.
  do(pose, secs, more) {
    this.step = { pose, secs, t: 0, hit: 0.5, ...more };
    this.rouse();
    return new Promise((done) => (this.step.done = done));
  }

  // Jumps to x, and lands that far above the ground.
  leap(x, up, secs, high) {
    beep(250, 0.12, 0.04, { wave: 'square', to: 520 });
    this.face = x < this.x ? -1 : 1;
    return this.do('leap', secs, { from: { x: this.x, up: this.up }, to: { x, up }, high });
  }

  say(word, secs = 1.1, lift = 0) {
    this.word.textContent = word;
    this.room = Math.max(44, this.word.getComputedTextLength() / 2 + 4);
    this.talk = secs;
    this.lift = lift;
  }

  // It takes this badly, then gets up and bows.
  async fall(word, lift) {
    this.say(word, 1.5, lift);
    await this.do('swoon', 0.9);
    beep(700, 0.5, 0.05, { wave: 'sine', to: 110 });
    await this.do('faint', 0.55);
    this.puff(-3, -1, -5);
    beep(90, 0.1, 0.09, { to: 50 });
    await this.do('flat', 1.2);
    await this.do('rise', 0.45);
    await this.do('bow', 0.8);
  }

  // Drops whatever is going on. Anything in mid-air glides home.
  stop() {
    this.step = null;
    this.goal = null;
    this.talk = 0;
    const caught = new Map();
    for (const { effect } of this.moving) {
      const { transform, opacity } = getComputedStyle(effect.target);
      caught.set(effect.target, { transform, opacity });
    }
    this.tidy();
    caught.forEach((now, el) => el.animate([{ offset: 0, ...now }], { duration: 220, easing: 'ease' }));
    for (const el of this.stage.el.querySelectorAll('.front')) el.classList.remove('front');
  }

  // Moves a part of a drawing. It stays where it ends up until everything is tidied away.
  move(el, frames, options) {
    const animation = el.animate(frames, { fill: 'both', easing: 'ease', ...options });
    this.moving.push(animation);
    return animation;
  }

  hide(el) {
    this.move(el, { opacity: [0, 0] }, { duration: 1 });
  }

  reveal(el) {
    this.move(el, { opacity: [1, 1] }, { duration: 1 });
  }

  tidy() {
    for (const animation of this.moving) animation.cancel();
    this.moving = [];
  }

  // Little clouds at its feet, one for each number. The number is how far each one drifts.
  puff(...ways) {
    const { stage } = this;
    for (const way of ways) {
      const cloud = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      cloud.setAttribute('class', 'puff');
      cloud.setAttribute('r', 4);
      cloud.setAttribute('cx', round(this.x + way * 5 * stage.scale - stage.view));
      cloud.setAttribute('cy', round(stage.height - this.up * stage.scale - 4));
      this.figure.before(cloud);
      const drift = `translate(${round(way * 15 * stage.scale)}px, -5px) scale(1.3)`;
      cloud.animate(
        [
          { opacity: 1, transform: 'scale(0.5)' },
          { opacity: 0, transform: drift },
        ],
        { duration: 420, easing: 'ease-out', fill: 'forwards' },
      ).onfinish = () => cloud.remove();
    }
  }

  // From here on: what happens on every frame.

  rouse() {
    this.still = 0;
    this.idle = 'stand';
    this.wake();
  }

  wake() {
    clearTimeout(this.nap);
    if (!this.next) this.next = requestAnimationFrame((now) => this.frame(now));
  }

  frame(now) {
    // Frames stop in a hidden tab, and time stops on a page without a size. After that, it carries on from where it was.
    const dt = this.stage.visible ? clamp((now - this.then) / 1000, 0, 0.04) || 0 : 0;
    this.then = now;
    this.next = 0;
    this.clock += dt;

    if (this.goal !== null) this.keepRunning(dt);
    const { step } = this;
    if (step) this.keepDoing(step, dt);
    if (this.game) this.game.tick(dt);
    if (this.goal === null && !step) this.getBored(dt);

    this.stage.follow(this.goal ?? this.x, 1 - Math.exp(-dt * 5));
    this.bend(step, dt);
    this.talk -= dt;
    if (this.talk <= 0 && this.word.textContent) this.word.textContent = '';
    this.draw();

    // While it's sitting or asleep, a few frames a second are plenty.
    const resting = this.goal === null && !this.step && this.idle !== 'stand' && this.still > 1;
    if (resting) this.nap = setTimeout(() => this.wake(), 60);
    else this.wake();
  }

  keepRunning(dt) {
    const { scale } = this.stage;
    const gap = this.goal - this.x;
    const way = Math.sign(gap) || 1;

    // It gets up to speed quickly, and slows down in time to stop at the right spot.
    const top = Math.min(290 * Math.max(0.72, scale), Math.sqrt(3000 * Math.abs(gap)) + 12);
    this.speed += clamp(way * top - this.speed, -2600 * dt, 2600 * dt);
    this.x += this.speed * dt;
    if (Math.abs(gap) > 3) this.face = way;
    if (!this.game) this.up = Math.max(0, this.up - 190 * dt);

    const steps = Math.floor(this.strides * 2);
    this.strides += (Math.abs(this.speed) * dt) / (62 * scale);
    if (Math.floor(this.strides * 2) !== steps) beep(150, 0.03, 0.025, { to: 80 });

    const left = this.goal - this.x;
    if (Math.abs(left) >= 2.5 && Math.sign(left) === way) return;
    if (gap && Math.abs(this.speed) > 60) this.puff(way);
    this.x = this.goal;
    this.goal = null;
    this.speed = 0;
    this.arrive();
  }

  keepDoing(step, dt) {
    step.t += dt;
    const q = Math.min(1, step.t / step.secs);
    if (step.to) {
      this.x = mix(step.from.x, step.to.x, q);
      this.up = mix(step.from.up, step.to.up, q) + 4 * step.high * q * (1 - q);
    }
    if (step.slide) {
      const slid = 1 - (1 - q) ** 3;
      this.x += step.slide * this.stage.scale * (slid - (step.slid || 0));
      step.slid = slid;
    }
    if (step.then && q >= step.hit) {
      step.then();
      step.then = null;
    }
    if (q === 1) {
      this.step = null;
      step.done();
    }
  }

  // With nothing to do, it sits down and plays a game. At night it goes to sleep.
  getBored(dt) {
    this.still += dt;
    if (this.idle === 'stand' && this.still > 2.4) {
      this.do('hop', 0.32, { slide: -15 * this.face, low: true }).then(
        () => (this.idle = this.night ? 'sleep' : 'sit'),
      );
    }
    if (this.idle === 'sleep' && this.talk <= 0 && this.still > 1.2) {
      this.say('z', 1.4);
      this.still = 0;
    }
  }

  // Bends the body towards the pose it should be in.
  bend(step, dt) {
    const running = this.goal !== null;
    const pose = running ? 'run' : step ? step.pose : this.idle;
    const q = step ? Math.min(1, step.t / step.secs) : 0;
    const want = { ...STAND, ...POSES[pose](step ? step.t : this.still, q, running ? this : step) };
    const hurry = pose === 'run' || pose === 'kick' ? 38 : pose === 'sit' ? 11 : 20;
    const share = 1 - Math.exp(-dt * hurry);
    for (const key in STAND) {
      const keep = SHARP.has(pose) && (key === 'y' || key === 'spin');
      this.pose[key] += (want[key] - this.pose[key]) * (keep ? 1 : share);
    }

    // Coming down from a jump squashes it a little.
    const height = this.up - (this.pose.spin ? 0 : this.pose.y);
    const landed = step && this.step !== step && (this.height - height) / (dt || 1) > 60;
    if (landed && ['hop', 'leap', 'grab', 'cheer'].includes(step.pose)) {
      this.spring += 3.4;
      if (this.up < 1) this.puff(-1, 1);
      beep(120, 0.05, 0.05, { to: 60 });
    }
    this.height = height;
    this.spring += (-this.squash * 420 - this.spring * 22) * dt;
    this.squash = clamp(this.squash + this.spring * dt, -0.12, 0.26);
  }

  draw() {
    const { pose, parts, stage } = this;
    const scale = stage.scale * 1.08;

    // The back goes up from the hips, and the neck, head and shoulders follow from there.
    const back = { x: Math.sin(pose.lean), y: -Math.cos(pose.lean) };
    const neck = { x: pose.hx + back.x * 17, y: pose.hy + back.y * 17 };
    const shoulder = { x: neck.x - back.x * 2.5, y: neck.y - back.y * 2.5 };
    const tilt = pose.lean * 0.6 + pose.nod;
    const head = { x: neck.x + Math.sin(tilt) * 13, y: neck.y - Math.cos(tilt) * 13 };

    const leg = (x, y, a) => {
      const toes = `l${round(Math.cos(a) * 3)},${round(Math.sin(a) * 3)}`;
      return limb(pose.hx, pose.hy + 1, x, y - 2.2, 10.9, -1, toes);
    };
    const arm = (x, y, bend) => limb(shoulder.x, shoulder.y, x, y, 10.7, bend);
    const frontLeg = leg(pose.f1x, pose.f1y, pose.f1a);
    const frontArm = arm(pose.h1x, pose.h1y, 1);

    parts.torso.setAttribute('d', `M${round(neck.x)},${round(neck.y)}L${round(pose.hx)},${round(pose.hy)}`);
    parts.head.setAttribute('transform', `translate(${round(head.x)},${round(head.y)}) rotate(${round(tilt * 57.3)})`);
    parts.backLeg.setAttribute('d', leg(pose.f2x, pose.f2y, pose.f2a));
    parts.backArm.setAttribute('d', arm(pose.h2x, pose.h2y, pose.b2));
    parts.frontLeg.setAttribute('d', frontLeg);
    parts.frontLegGap.setAttribute('d', frontLeg);
    parts.frontArm.setAttribute('d', frontArm);
    parts.frontArmGap.setAttribute('d', frontArm);

    // The game pad comes out once it's properly sitting.
    const plays = this.idle === 'sit' && pose.hy > -9;
    const pad = `translate(${round(pose.h1x + 2.5)},${round((pose.h1y + pose.h2y) / 2)}) rotate(-24)`;
    parts.pad.setAttribute('opacity', plays ? 1 : 0);
    parts.pad.setAttribute('transform', pad);

    const x = this.x + pose.x * scale * this.face - stage.view;
    const y = stage.height - this.up * stage.scale + pose.y * scale;
    const wide = scale * this.face * (1 + this.squash * 0.7);
    const tall = scale * (1 - this.squash);
    this.figure.setAttribute(
      'transform',
      `translate(${round(x)},${round(y)}) scale(${wide.toFixed(3)},${tall.toFixed(3)}) rotate(${round(pose.spin)})`,
    );

    // The word stays over its head, even when it's lying down, and never leaves the screen.
    if (this.talk > 0) {
      const turn = pose.spin / 57.3;
      const headX = x + this.face * scale * (head.x * Math.cos(turn) - head.y * Math.sin(turn));
      const headY = y + scale * (head.x * Math.sin(turn) + head.y * Math.cos(turn));
      this.word.setAttribute('x', round(clamp(headX, this.room, stage.width - this.room)));
      this.word.setAttribute('y', round(headY - (15.5 + this.lift) * scale));
    }
  }
}
