// The ground that the drawings stand on.
//
// Six side quests don't fit on a phone, so there the ground is longer than the screen.
// The view follows the tiny me along it, until someone swipes. Then the tiny me follows them.

class Stage {
  constructor(el) {
    this.el = el;
    this.road = el.querySelector('.road'); // the part that scrolls
    this.long = false; // are the side quests on?
    this.follows = true;
    this.aim = 0; // where the view should be. Browsers round it, so the real one can be a little off
    this.width = 0;
    this.height = 0;
    this.length = 0;
    this.scale = 1; // px per drawing unit
    this.measure();
  }

  // How far along the ground the left edge of the screen is, in px.
  get view() {
    return this.long ? this.road.scrollLeft : 0;
  }

  // A page can open without any size, or lose it for a while, like in a preview that's tucked away.
  // Then this keeps the last one.
  measure() {
    this.visible = this.el.clientWidth > 0;
    if (!this.visible) return;
    this.width = this.el.clientWidth;
    this.height = this.el.clientHeight;
    this.length = this.long ? Math.max(this.width, this.road.scrollWidth) : this.width;
    this.scale = this.el.querySelector('.prop').getBoundingClientRect().width / 140;
  }

  // Changes to another set of drawings.
  open(scene) {
    this.long = scene === 'side';
    this.aim = 0;
    if (this.long) this.road.scrollLeft = 0;
    this.measure();
  }

  // One drawing: where its middle is, and how to get hold of the parts that move.
  find(key) {
    const el = this.el.querySelector(`[data-key=${key}]`);
    const box = el.getBoundingClientRect();
    return {
      el,
      x: box.left - this.el.getBoundingClientRect().left + box.width / 2 + this.view,
      scale: this.scale,
      one: (part) => el.querySelector(`[data-part=${part}]`),
      all: (part) => [...el.querySelectorAll(`[data-part=${part}]`)],
    };
  }

  // Follows the tiny me again, starting from wherever the last swipe ended.
  lead() {
    this.follows = true;
    this.aim = this.view;
  }

  // Moves the view towards x. The share says how much of the way to go, from 0 to 1.
  follow(x, share) {
    if (this.length <= this.width) return;
    this.swiped();
    if (!this.follows) return;
    const middle = clamp(x + 34 * this.scale - this.width / 2, 0, this.length - this.width);
    this.aim += (middle - this.aim) * share;
    this.road.scrollLeft = this.aim;
  }

  // Did someone scroll, or was it the view following along?
  swiped() {
    if (Math.abs(this.view - this.aim) <= 2) return false;
    this.follows = false;
    this.aim = this.view;
    return true;
  }
}
