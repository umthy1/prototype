const activities = [
  ["Activity 1", "Short explanation..."],
  ["Activity 2", "Short explanation..."],
  // add up to 12-16
];
const wheel = document.querySelector('#wheel');
const result = document.querySelector('#result');
let angle = 0, spinning = false;

wheel.addEventListener('click', () => {
  if (spinning) return;
  spinning = true;
  const n = activities.length;
  const pick = Math.floor(Math.random() * n);
  const seg = 360 / n;
  const target = angle + 360 * 5 + (360 - pick * seg) - (angle % 360);
  result.setAttribute('value', 'Spinning...');
  const start = angle, t0 = performance.now(), dur = 5000;
  (function step(t) {
    const p = Math.min((t - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    angle = start + (target - start) * eased;
    wheel.setAttribute('rotation', {x: 90, y: angle, z: 0});
    if (p < 1) requestAnimationFrame(step);
    else {
      spinning = false;
      result.setAttribute('value', activities[pick][0] + '\n' + activities[pick][1]);
    }
  })(t0);
});
