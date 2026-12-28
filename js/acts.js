// What the tiny me does at each drawing. The drawings are in index.html, under the same names.
//
// from is how far to the left of the drawing's middle it stands, in drawing units.
// play gets me (the tiny me) and it (the drawing), and is a list of steps to wait on.

// Short ways to write animation frames.
const shift = (x, y = 0) => ({ transform: `translate(${x}px, ${y}px)` });
const turn = (degrees) => ({ transform: `rotate(${degrees}deg)` });
const HOME = { transform: 'none' };

const shake = (px) => [0, px, -px, px, -px, 0].map((x) => shift(x));
const rattle = (degrees) => [0, degrees, -degrees, degrees, -degrees, 0].map(turn);

// Something thrown home from (x, y). high is how far up it goes on the way.
const thrown = (x, y, high, degrees = 0) =>
  [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((s) => ({
    transform: `translate(${x * (1 - s)}px, ${y * (1 - s) - 4 * high * s * (1 - s)}px) rotate(${degrees * s}deg)`,
  }));

const ACTS = {
  // Things I built

  // It kicks the whole chart over, and the chart gets back up.
  exchange: {
    from: 75,
    async play(me, it) {
      const candles = it.all('candle');
      const fallen = [58, 61, 64, 68, 76, 89]; // each one leans on the next
      await me.do('kick', 0.55, {
        hit: 0.42,
        then() {
          beep(190, 0.1, 0.09, { to: 70 });
          candles.forEach((el, i) => {
            beep(900 - i * 70, 0.03, 0.05, { wave: 'square', to: 300, later: 0.12 + i * 0.078 });
            me.move(el, [turn(0), turn(fallen[i])], {
              duration: 230,
              delay: i * 78,
              easing: 'cubic-bezier(.5,0,.9,.6)',
            });
          });
        },
      });
      me.say('oops');
      await me.do('think', 1.2);

      tune([392, 440, 494, 587, 659, 784], 0.085);
      candles.forEach((el, i) => {
        me.move(el, [turn(fallen[i]), turn(0)], { duration: 460, delay: i * 85, easing: 'cubic-bezier(.3,1.5,.4,1)' });
      });
      await me.do('stand', 0.55);
      me.say('again!');
      await me.do('cheer', 0.95);
    },
  },

  // The door is locked, so it walks around it.
  guard: {
    from: 39,
    async play(me, it) {
      const hand = [18.5, -39];
      await me.do('reach', 0.3, { hand });
      tune([300, 260, 300, 260], 0.08, 0.05, 'square');
      me.move(it.one('door'), shake(1.6), { duration: 380 });
      me.say('locked');
      await me.do('reach', 0.7, { hand });
      await me.do('think', 0.9);

      it.el.classList.add('front');
      await me.run(it.x + 60 * it.scale);
      it.el.classList.remove('front');
      me.face = -1;
      me.say('or not', 1.3);
      tune([659, 880], 0.09);
      await me.do('cheer', 0.95);
    },
  },

  // One key, and the answer nearly blows it away.
  server: {
    from: 73,
    async play(me, it) {
      await me.do('reach', 0.35, { hand: [18, -14] });
      beep(600, 0.04, 0.05, { wave: 'square' });
      me.move(it.one('dots'), { opacity: [1, 0] }, { duration: 60 });
      it.all('line').forEach((el, i) => {
        const typed = [
          { opacity: 1, transform: 'scaleX(0.05)' },
          { opacity: 1, transform: 'none' },
        ];
        // Just under 9 times. After exactly 9, Chrome can round it back to the start, and the lines shrink to dots.
        me.move(el, typed, { duration: 120, delay: i * 40, iterations: 8.999, easing: 'linear' });
      });
      me.move(it.one('bubble'), shake(1.2), { duration: 150, iterations: 8 });
      for (let i = 0; i < 20; i++) beep(500 + ((i * 397) % 900), 0.03, 0.02, { wave: 'square', later: i * 0.055 });
      me.say('whoa', 1.2);
      await me.do('blown', 1.25);

      tune([659, 880], 0.09);
      await me.do('cheer', 0.95);
    },
  },

  // Side quests

  // It dives into a box of papers, and comes up with the right page.
  files: {
    from: 66,
    async play(me, it) {
      const box = it.one('box');
      const page = it.one('page');
      const place = (x, y, degrees, opacity = 1) => ({
        opacity,
        transform: `translate(${x}px, ${y}px) rotate(${degrees}deg)`,
      });
      await me.do('think', 0.6);
      it.el.classList.add('front');
      await me.leap(it.x, 26, 0.5, 44);
      beep(130, 0.08, 0.08, { to: 70 });
      const squash = [1, 0.9, 1.04, 1].map((s) => ({ transform: `scale(${2 - s}, ${s})` }));
      me.move(box, squash, { duration: 300 });

      it.all('fly').forEach((el, i) => {
        const x = [-66, 60, -36, 78, -84][i];
        const high = [52, 60, 70, 44, 40][i];
        const path = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((s) => {
          return place(x * s, -50 + 38 * s - 4 * high * s * (1 - s), Math.sign(x) * 240 * s, s > 0.9 ? 0 : 1);
        });
        beep(900 + i * 130, 0.09, 0.03, { wave: 'sawtooth', to: 300, later: 0.12 + i * 0.19 });
        me.move(el, path, { duration: 850, delay: 120 + i * 190, easing: 'linear', fill: 'forwards' });
      });
      me.move(box, shake(1.4), { duration: 210, delay: 300, iterations: 5 });
      await me.do('dig', 1.35);

      me.move(page, [place(13, -76, 0), place(13, -98, 5)], { duration: 200, easing: 'cubic-bezier(.3,1.6,.5,1)' });
      tune([659, 880], 0.09);
      me.say('it’s on page 12', 1.6, 23);
      await me.do('show', 1.6);
      const back = [place(13, -98, 5), { ...place(5, -36, -24), offset: 0.95 }, place(5, -34, -24, 0)];
      me.move(page, back, { duration: 280, easing: 'ease-in' });
      await me.leap(it.x - 68 * it.scale, 0, 0.5, 30);
      me.face = 1;
      it.el.classList.remove('front');
      await me.do('stand', 0.5);
    },
  },

  // The notes go on and on, but all of it comes down to one code.
  notes: {
    from: 66,
    async play(me, it) {
      const roll = it.one('roll');
      const tail = it.one('tail');
      const code = it.one('code');
      const rolled = [HOME, { transform: 'translateX(-52px) rotate(-460deg)' }];
      const pulled = [HOME, { transform: 'scaleX(7.5)' }];
      await me.do('reach', 0.4, {
        hand: [18, -14],
        hit: 0.7,
        then() {
          beep(500, 0.5, 0.035, { wave: 'sawtooth', to: 160 });
          me.move(roll, rolled, { duration: 640, easing: 'cubic-bezier(.4,0,.5,1)' });
          me.move(tail, pulled, { duration: 640, easing: 'cubic-bezier(.4,0,.5,1)' });
          it.all('line').forEach((el, i) => {
            const scroll = [
              { opacity: 1, transform: 'none' },
              { opacity: i === 4 ? 0 : 1, transform: 'translateY(12px)' },
            ];
            me.move(el, scroll, { duration: 110, iterations: 19, easing: 'linear' });
          });
        },
      });
      await me.do('hop', 0.5);
      me.say('there’s more?', 1.3, 23);
      for (let i = 0; i < 12; i++) beep(420 + (i % 3) * 60, 0.03, 0.018, { wave: 'square', later: i * 0.11 });
      await me.do('think', 1.4);

      const stamp = [
        { opacity: 0, transform: 'scale(1.9) rotate(-14deg)' },
        { opacity: 1, transform: 'scale(0.92) rotate(-7deg)', offset: 0.65 },
        { opacity: 1, transform: 'rotate(-7deg)' },
      ];
      beep(110, 0.12, 0.1, { to: 60, later: 0.12 });
      me.move(code, stamp, { duration: 230 });
      me.say('got it', 1.2);
      await me.do('cheer', 0.95);
      await me.do('stand', 0.7);

      beep(200, 0.25, 0.03, { wave: 'sawtooth', to: 700 });
      me.move(roll, [...rolled].reverse(), { duration: 280, easing: 'ease-in' });
      me.move(tail, [...pulled].reverse(), { duration: 280, easing: 'ease-in' });
      me.move(code, { opacity: [1, 0], transform: ['rotate(-7deg)', 'rotate(-7deg)'] }, { duration: 260 });
      await me.do('hop', 0.36, { low: true });
    },
  },

  // One broken gear holds up the other two. Out it goes.
  fix: {
    from: 66,
    async play(me, it) {
      const broken = it.one('bad');
      const gears = [it.one('gear1'), it.one('gear2'), it.one('gear3')];
      gears.forEach((el, i) => me.move(el, rattle(i === 1 ? -2 : 1.5), { duration: 260, iterations: 6 }));
      for (let i = 0; i < 6; i++) beep(92, 0.1, 0.05, { wave: 'sawtooth', to: 70, later: i * 0.26 });
      me.say('ugh', 1.1, 3);
      await me.do('think', 1.25);
      await me.do('reach', 0.28, { hand: [18, -21] });
      beep(180, 0.12, 0.07, { wave: 'square', to: 420, later: 0.05 });
      me.move(broken, [HOME, shift(-15)], { duration: 170, easing: 'cubic-bezier(.1,.7,.3,1)' });
      await me.do('pull', 0.32, { slide: -15 });

      await me.do('chuck', 0.24, {
        hit: 0.35,
        then() {
          const away = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((s) => ({
            opacity: s < 1 ? 1 : 0,
            ...shift(-15 - 62 * s, -4 * 74 * s * (1 - s)),
          }));
          me.move(broken, away, { duration: 700, easing: 'linear' });
          me.move(gears[2], [turn(0), turn(-540)], { duration: 700, easing: 'linear' });
          beep(500, 0.4, 0.035, { wave: 'sine', to: 180 });
          beep(100, 0.09, 0.09, { to: 55, later: 0.66 });

          const smooth = { duration: 2900, delay: 120, easing: 'cubic-bezier(.35,0,.75,1)' };
          me.move(gears[0], [turn(0), turn(270)], smooth);
          me.move(gears[1], [turn(0), turn(-360)], smooth);
          for (let i = 0; i < 11; i++) beep(i % 2 ? 520 : 440, 0.03, 0.025, { wave: 'square', later: 0.4 + i * 0.22 });
        },
      });
      await me.do('chuck', 0.34);
      await me.do('stand', 0.35);
      me.say('better', 1.4);
      tune([523, 659, 784], 0.09);
      await me.do('cheer', 0.95);
      await me.do('stand', 0.75);

      // Back in place, ready to be thrown out again.
      me.move(gears[2], [turn(0), turn(0)], { duration: 1 });
      me.move(
        broken,
        [
          { opacity: 0, ...shift(-9) },
          { opacity: 1, ...HOME },
        ],
        { duration: 320 },
      );
      beep(300, 0.05, 0.05, { wave: 'square', to: 500, later: 0.2 });
      await me.do('stand', 0.4);
    },
  },

  // Nothing rhymes with orange. Then something does, and the mic gets dropped.
  lyrics: {
    from: 50,
    async play(me, it) {
      const mic = it.one('mic');
      const notes = it.all('note');
      const boom = (times) => {
        const pump = [{ transform: 'scale(1)' }, { transform: 'scale(1.17)', offset: 0.25 }, { transform: 'scale(1)' }];
        me.move(it.one('cone'), pump, { duration: 230, iterations: times });
      };
      const float = (el, delay) => {
        const rise = [
          { opacity: 0, ...shift(0, 8) },
          { opacity: 1, offset: 0.25 },
          { opacity: 0, ...shift(0, -24) },
        ];
        me.move(el, rise, { duration: 900, delay, easing: 'ease-out' });
      };
      await me.do('sing', 0.35);
      boom(2);
      float(notes[0], 0);
      beep(330, 0.22, 0.06);
      beep(294, 0.4, 0.06, { later: 0.24 });
      me.say('orange');
      await me.do('sing', 1.1);
      me.say('hmm', 1);
      await me.do('think', 1.15);

      boom(4);
      float(notes[0], 0);
      float(notes[1], 220);
      beep(440, 0.2, 0.06);
      beep(523, 0.5, 0.06, { later: 0.22 });
      me.say('door hinge!', 1.5, 9);
      await me.do('belt', 1.25);

      await me.do('reach', 0.26, { hand: [20, -43] });
      me.move(mic, [HOME, shift(-3, -5)], { duration: 160 });
      await me.do('reach', 0.45, { hand: [18, -47] });
      const drop = [
        { transform: 'translate(-3px, -5px) rotate(0deg)', easing: 'ease-in' },
        { transform: 'translate(-3px, 36px) rotate(-40deg)', easing: 'ease-out', offset: 0.5 },
        { transform: 'translate(-3px, 27px) rotate(-62deg)', easing: 'ease-out', offset: 0.68 },
        { transform: 'translate(-3px, 36.5px) rotate(-48deg)', easing: 'ease-out', offset: 0.9 },
        { transform: 'translate(-3px, 36px) rotate(-48deg)' },
      ];
      me.move(mic, drop, { duration: 520 });
      beep(90, 0.3, 0.12, { to: 40, later: 0.26 });
      beep(2100, 0.35, 0.012, { wave: 'sine', to: 2300, later: 0.3 });
      const jolt = [0, 0, -5, 0, -2, 0].map((y) => shift(0, y));
      me.move(it.one('amp'), jolt, { duration: 560 });
      await me.do('reach', 0.5, { hand: [18, -47] });
      await me.do('bow', 0.9);

      // The mic is back on its stand for the next singer.
      const back = [
        { opacity: 1, transform: 'translate(-3px, 36px) rotate(-48deg)' },
        { opacity: 0, transform: 'translate(-3px, 36px) rotate(-48deg)', offset: 0.5 },
        { opacity: 0, transform: 'none', offset: 0.51 },
        { opacity: 1, transform: 'none' },
      ];
      me.move(mic, back, { duration: 440 });
      await me.do('stand', 0.5);
    },
  },

  // It waits and waits for a free slot. Then one comes, and so does the needle.
  vaccine: {
    from: 68,
    async play(me, it) {
      const hand = it.one('hand');
      const needle = it.one('needle');
      const words = ['any slots?', 'now?', 'now?'];
      for (const [i, word] of words.entries()) {
        beep(1700, 0.02, 0.05, { wave: 'square' });
        const tick = [turn(i * 60), turn(i * 60 + 60)];
        me.move(hand, tick, { duration: 170, easing: 'cubic-bezier(.3,1.9,.5,1)' });
        me.say(word, 0.65);
        await me.do('think', 0.8);
      }

      for (let i = 0; i < 16; i++) beep(i % 2 ? 1319 : 1568, 0.05, 0.04, { wave: 'square', later: i * 0.055 });
      me.move(it.one('hammer'), rattle(17), { duration: 130, iterations: 7 });
      me.move(it.one('clock'), shake(1.8), { duration: 150, iterations: 6 });
      me.say('finally!');
      await me.do('cheer', 0.95);

      beep(170, 0.3, 0.06, { wave: 'sine', to: 640 });
      me.move(needle, [HOME, shift(-33)], { duration: 330, easing: 'cubic-bezier(.3,1.7,.5,1)' });
      await me.do('hop', 0.36, { low: true, slide: -4 });
      me.move(needle, [shift(-33), HOME], { duration: 300, delay: 2650 }); // gone by the time it gets up
      me.move(hand, [turn(180), turn(360)], { duration: 300, delay: 2650 });
      await me.fall('a needle?', 10);
    },
  },

  // Monday, Monday again, then Friday. And then it's Monday.
  diary: {
    from: 58,
    async play(me, it) {
      const rip = (el) => {
        const fly = [
          [0, 0, 0, 1],
          [-26, -26, -14, 0.96],
          [-58, -44, -40, 0.86],
          [-84, -40, -78, 0.74],
          [-98, -18, -120, 0.62],
          [-104, 14, -150, 0.55],
        ].map(([x, y, degrees, size], i) => ({
          opacity: i < 5 ? 1 : 0,
          transform: `translate(${x}px, ${y}px) rotate(${degrees}deg) scale(${size})`,
        }));
        beep(1500, 0.16, 0.05, { wave: 'sawtooth', to: 260 });
        me.move(el, fly, { duration: 620, easing: 'linear' });
      };
      const hand = [20, -49];
      await me.do('reach', 0.32, { hand });
      rip(it.one('mon1'));
      await me.do('pull', 0.5, { slide: -5 });
      await me.do('think', 0.2);
      me.say('again?', 1, 6);
      await me.do('think', 1);

      await me.do('reach', 0.28, { hand });
      rip(it.one('mon2'));
      await me.do('pull', 0.5);
      await me.do('stand', 0.15);
      me.say('finally', 1.1, 6);
      tune([523, 659, 784, 1047], 0.08);
      await me.do('cheer', 0.95);
      await me.do('stand', 0.3);

      const flop = [
        { opacity: 1, transform: 'scaleY(0.03)' },
        { opacity: 1, transform: 'none' },
      ];
      beep(300, 0.09, 0.07, { to: 120, later: 0.12 });
      me.move(it.one('mon1'), flop, { duration: 260, easing: 'cubic-bezier(.4,0,.6,1.3)' });
      await me.do('stand', 0.3);
      me.say('already?', 1.5, 17);
      await me.do('shrug', 1.4);
    },
  },

  // Where I worked

  // It pulls a server out from under another one, and nothing goes down.
  oracle: {
    from: 55,
    async play(me, it) {
      const middle = it.one('mid');
      const thrownOne = it.one('toss');
      await me.do('reach', 0.4, { hand: [20, -36] });
      beep(260, 0.2, 0.05, { wave: 'sine', to: 900 });
      me.move(middle, [HOME, shift(-68)], { duration: 260, easing: 'cubic-bezier(.1,.7,.3,1)' });
      const settle = [0, 23, 20.5, 23].map((y) => shift(0, y));
      me.move(it.one('top'), settle, { duration: 330, delay: 130, easing: 'ease-in' });
      beep(110, 0.09, 0.09, { to: 60, later: 0.24 });
      await me.do('pull', 0.75, { slide: -60 });
      me.say('still running', 1.3);
      await me.do('pull', 0.6);

      await me.do('toss', 0.3, {
        hit: 0.6,
        then() {
          me.hide(middle);
          me.reveal(thrownOne);
          me.move(thrownOne, thrown(-68, 23, 44), { duration: 520, easing: 'linear' });
          beep(300, 0.25, 0.04, { wave: 'sine', to: 700 });
          beep(110, 0.09, 0.09, { to: 60, later: 0.52 });
        },
      });
      await me.do('toss', 0.5);
      tune([659, 880], 0.09);
      await me.do('cheer', 0.95);
    },
  },

  // It borrows one cent, and the robot stops everything until it's back.
  bank: {
    from: 61,
    async play(me, it) {
      const [arms, head, eyes, off] = [it.all('arm'), it.one('head'), it.one('eyes'), it.one('off')];
      const cent = it.one('cent');
      const pile = it.one('flat'); // the top coin of the pile
      const place = (x, y, opacity = 1) => ({ opacity, ...shift(x, y) });
      const work = arms.map((el, i) => {
        const pump = {
          duration: 260,
          delay: i * 260,
          direction: 'alternate',
          iterations: Infinity,
          easing: 'ease-in-out',
        };
        return me.move(el, [turn(0), turn(i ? -75 : 75)], pump);
      });
      await me.do('stand', 0.8);
      await me.do('reach', 0.3, { hand: [17, -27] });

      tune([1175, 1568], 0.07, 0.035, 'square');
      beep(420, 0.5, 0.05, { wave: 'sawtooth', to: 60, later: 0.18 });
      me.hide(pile);
      me.move(cent, [place(-42, -31), place(-48, -72)], { duration: 260 });
      work.forEach((arm) => arm.pause());
      me.hide(eyes);
      me.reveal(off);
      me.move(head, [turn(0), turn(11)], { duration: 260, delay: 160, easing: 'cubic-bezier(.3,1.8,.5,1)' });
      me.say('it’s one cent!', 1.5, 15);
      await me.do('show', 1.6);

      const back = [place(-48, -72), { ...place(-40, -30), offset: 0.98 }, place(-40, -30, 0)];
      me.move(cent, back, { duration: 260 });
      await me.do('reach', 0.28, { hand: [17, -27] });
      tune([784, 988, 1175], 0.07, 0.035, 'square');
      me.reveal(pile);
      me.reveal(eyes);
      me.hide(off);
      me.move(head, [turn(11), turn(0)], { duration: 200 });
      const jump = [0, -9, 0, -5, 0].map((y) => shift(0, y));
      me.move(it.one('bot'), jump, { duration: 620 });
      work.forEach((arm) => arm.play());
      await me.do('stand', 1.4);
    },
  },

  // Where I study

  // Not yet. Not yet. Nearly.
  neu: {
    from: 49,
    async play(me, it) {
      const jump = (high, swing = 0) => {
        beep(250, 0.12, 0.04, { wave: 'square', to: 480 });
        return me.do('grab', 0.52, {
          high,
          then() {
            if (swing) me.move(it.one('tassel'), rattle(swing), { duration: 520 });
          },
        });
      };
      await jump(13);
      await jump(16, 6);
      me.say('almost');
      await jump(19, 24);
      await me.do('stand', 0.35, { slide: -16 });
      me.say('2027, then', 1.5);
      await me.do('think', 1.6);
    },
  },

  // This one it has earned.
  cvr: {
    from: 49,
    async play(me, it) {
      await me.do('reach', 0.32, { hand: [16, -38] });
      me.say('got this one', 1.4);
      tune([523, 659, 784, 1047], 0.09);
      me.move(it.one('cap'), thrown(0, 0, 62, 360), { duration: 950, easing: 'linear' });
      await me.do('cheer', 0.95);
      beep(120, 0.07, 0.07, { to: 60 });
      await me.do('stand', 0.5);
    },
  },

  // Off duty

  music: {
    from: 0,
    async play(me, it) {
      const beat = 436;
      const pump = [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.2 }, { transform: 'scale(1)' }];
      const float = [
        { opacity: 0, ...shift(0, 6) },
        { opacity: 1, offset: 0.25 },
        { opacity: 0, ...shift(0, -26) },
      ];
      it.all('cup').forEach((el) => me.move(el, pump, { duration: beat, iterations: 7 }));
      it.all('note').forEach((el, i) => {
        me.move(el, float, { duration: 1150, delay: i * 340, iterations: 2, easing: 'ease-out' });
      });
      [262, 392, 330, 392, 262, 440, 349].forEach((pitch, i) => {
        const later = (i * beat) / 1000;
        beep(pitch, 0.2, 0.05, { later });
        beep(90, 0.09, 0.09, { wave: 'sine', to: 45, later });
      });
      await me.do('dance', 3.05);
    },
  },

  // It plays the controller itself.
  games: {
    from: 78,
    async play(me, it) {
      const press = async (part, x, secs, high) => {
        await me.leap(it.x + x * it.scale, 32, secs, high);
        me.move(it.one(part), [shift(0, 0), shift(0, 4), shift(0, 0)], { duration: 190 });
        beep(740, 0.09, 0.04, { wave: 'square' });
        me.say('+1', 0.5);
        await me.do('stand', 0.1);
      };
      await press('b1', -34, 0.44, 24);
      await press('b2', -1, 0.36, 18);
      await press('b1', -34, 0.36, 18);
      await press('b2', -1, 0.36, 18);

      await me.leap(it.x + 38 * it.scale, 69, 0.44, 22);
      me.move(it.one('stick'), rattle(9), { duration: 420 });
      beep(988, 0.09, 0.04, { wave: 'square', to: 1480 });
      me.say('+10', 0.5);
      await me.do('stand', 0.25);

      await me.leap(it.x + 84 * it.scale, 0, 0.5, 16);
      me.say('new record', 1.2);
      tune([659, 880, 1175], 0.09);
      await me.do('cheer', 0.95);
    },
  },

  // And, action.
  films: {
    from: 76,
    async play(me, it) {
      const clap = [turn(-20), { ...turn(-34), offset: 0.55 }, { ...turn(0), offset: 0.8 }, turn(-20)];
      me.move(it.one('clap'), clap, { duration: 520 });
      beep(1400, 0.04, 0.09, { wave: 'square', to: 200, later: 0.41 });
      await me.do('stand', 0.6);
      await me.fall('goodbye, world');
    },
  },

  // Say hi?

  flag: {
    from: 17,
    async play(me, it) {
      const cloth = it.one('cloth');
      me.move(cloth, [shift(0, 0), shift(0, 58)], { duration: 240, easing: 'ease-in' });
      await me.do('stand', 0.5);
      tune([330, 392, 494, 587], 0.32, 0.05);
      const hoist = [58, 44, 42, 28, 26, 13, 12, 0].map((y) => shift(0, y));
      me.move(cloth, hoist, { duration: 1350, easing: 'linear' });
      await me.do('haul', 1.4);
      await me.do('hop', 0.36, { slide: -30, low: true });
      me.say('soon!', 1.5);
      await me.do('cheer', 0.95);
    },
  },

  mail: {
    from: 66,
    async play(me, it) {
      const flag = it.one('up');
      me.move(flag, [turn(0), turn(90)], { duration: 200 });
      await me.do('toss', 0.3, {
        then() {
          const post = [
            [-54, -46, 0, 1],
            [-48, -78, 120, 1],
            [-38, -88, 200, 0.8],
            [-28, -76, 300, 0.5],
            [-22, -64, 360, 0.2],
          ].map(([x, y, degrees, size], i) => ({
            opacity: i < 4 ? 1 : 0,
            transform: `translate(${x}px, ${y}px) rotate(${degrees}deg) scale(${size})`,
          }));
          beep(300, 0.3, 0.04, { wave: 'sine', to: 800 });
          me.move(it.one('letter'), post, { duration: 520, easing: 'linear' });
        },
      });
      await me.do('toss', 0.45);
      tune([784, 1175], 0.08);
      me.move(flag, [turn(90), turn(0)], { duration: 380, easing: 'cubic-bezier(.3,1.8,.5,1)' });
      me.say('hi!', 1.6);
      await me.do('wave', 1.9);
    },
  },
};
