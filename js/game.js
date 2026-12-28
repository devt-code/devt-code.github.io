// The tiny game under "Off duty". Bugs walk in from the right.
// Landing on one fixes it, and walking into one ends the game.

class Game {
  constructor(tiny) {
    this.tiny = tiny;
    this.model = tiny.svg.querySelector('.bug');
    this.bugs = [];
  }

  // Calls onFix with the new score after every fixed bug, and onOver when one gets through.
  async start({ onFix, onOver }) {
    const { tiny } = this;
    const { width } = tiny.stage;
    Object.assign(this, { onFix, onOver, score: 0, speed: 0, nextBug: 0, ready: false, over: false });
    tiny.game = this;
    await tiny.run(width * (width < 700 ? 0.18 : 0.2));
    tiny.face = 1;
    tiny.do('ready', Infinity);
    this.ready = true;
  }

  quit() {
    for (const bug of this.bugs) bug.el.remove();
    this.bugs = [];
    this.tiny.game = null;
  }

  jump() {
    if (!this.ready || this.over || this.tiny.up > 0) return;
    this.speed = 168;
    beep(250, 0.12, 0.04, { wave: 'square', to: 520 });
  }

  tick(dt) {
    const { tiny } = this;
    this.nextBug -= dt;
    if (this.nextBug <= 0 && !this.over) this.addBug();

    if (this.speed || tiny.up > 0) {
      this.speed -= 480 * dt;
      tiny.up += this.speed * dt;
      if (tiny.up <= 0) {
        tiny.up = 0;
        this.speed = 0;
        tiny.spring += 3;
        tiny.puff(-1, 1);
      }
    }
    if (tiny.step) tiny.step.air = tiny.up > 1;

    for (const bug of this.bugs) this.crawl(bug, dt);
    this.bugs = this.bugs.filter((bug) => bug.el.isConnected);
  }

  // The more bugs are fixed, the faster new ones come.
  addBug() {
    const { width } = this.tiny.stage;
    const el = this.model.cloneNode(true);
    el.setAttribute('opacity', 1);
    this.model.before(el);
    const speed = Math.max(140, width * 0.24) * Math.min(2, 1 + this.score * 0.05) * (0.9 + Math.random() * 0.2);
    this.bugs.push({ el, speed, x: width + 16, age: 0, fixed: false, linger: 0.4 });
    this.nextBug = Math.max(0.75, 1.9 - this.score * 0.07) * (0.75 + Math.random() * 0.6);
  }

  crawl(bug, dt) {
    const { tiny } = this;
    const { scale, height } = tiny.stage;
    bug.age += dt;
    if (bug.fixed) bug.linger -= dt;
    else bug.x -= bug.speed * dt;

    if (this.ready && !this.over && !bug.fixed) {
      const gap = Math.abs(bug.x - tiny.x) / scale;
      if (this.speed < 0 && gap < 16 && tiny.up < 14) this.fix(bug);
      else if (gap < 10 && tiny.up < 8) this.lose();
    }

    if (bug.x < -20 || bug.linger < 0) {
      bug.el.remove();
      return;
    }
    const size = scale * 1.05;
    const tall = bug.fixed ? scale * 0.26 : size;
    const legs = Math.floor(bug.age * 14) % 2 ? 'M-5,-3l-3,3M0,-2l0,2M5,-3l3,3' : 'M-5,-3l-1,3M0,-2l-2,2M5,-3l1,3';
    bug.el.setAttribute(
      'transform',
      `translate(${round(bug.x)},${height}) scale(${size.toFixed(2)},${tall.toFixed(2)})`,
    );
    bug.el.querySelector('.legs').setAttribute('d', legs);
  }

  fix(bug) {
    bug.fixed = true;
    this.speed = 125; // and it bounces off
    this.score++;
    this.onFix(this.score);
    this.tiny.say('+1', 0.5);
    beep(660, 0.09, 0.045, { wave: 'square', to: 990 });
  }

  async lose() {
    this.over = true;
    this.speed = 0;
    this.tiny.up = 0;
    await this.tiny.fall('it’s a feature');
    this.quit();
    this.onOver();
  }
}
