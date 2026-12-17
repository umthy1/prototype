const activities = [
  ["Trampoline Spel", "Korte uitleg..."],
  ["Kleurenzoektocht", "Korte uitleg..."],
  ["Rolstoelschommel", "Korte uitleg..."],
  ["Spiegel in de natuur", "Korte uitleg..."],
  ["Bimmen in de buitenlucht", "Korte uitleg..."],
  ["Geurwandeling", "Korte uitleg..."],
  ["Kabouterbos", "Korte uitleg..."],
  ["Bellenblaaswandeling", "Korte uitleg..."],
  ["Groen ★ (te invullen)", "Heb jij een leuke buitenactiviteit idee?", "Laat ons even weten!"],
  ["Sensorische speelpad", "Korte uitleg..."],
  ["Kruidentuin Snuiftocht", "Korte uitleg..."],
  ["Parachute Spel", "Korte uitleg..."],
  ["Geel ● (te invullen)", "Heb jij een leuke buitenactiviteit idee?", "Laat ons even weten!"],
  ["Blauw ▲ (te invullen)", "Heb jij een leuke buitenactiviteit idee?", "Laat ons even weten!"],
  ["Oranje ■ (te invullen)", "Heb jij een leuke buitenactiviteit idee?", "Laat ons even weten!"],
  ["Roze ◆ (te invullen)", "Heb jij een leuke buitenactiviteit idee?", "Laat ons even weten!"],
  ["Dieren Luisterbezoek", "Korte uitleg..."]
];

const SEGMENTS = activities.length;
const POINTER_OFFSET = 90;
const wheel = document.querySelector('#wheel');
const pivot = document.querySelector('#wheelPivot');
const result = document.querySelector('#result');
let angle = 0, spinning = false;

wheel.addEventListener('click', () => {
  if (spinning) return;
  spinning = true;

  const seg = 360 / SEGMENTS;
  const pick = Math.floor(Math.random() * SEGMENTS);
  const jitter = (Math.random() - 0.5) * seg * 0.7;
  const desired = (pick + 0.5) * seg + jitter + POINTER_OFFSET;

  const current = ((angle % 360) + 360) % 360;
  const delta = ((desired - current) % 360 + 360) % 360;
  const spins = 4 + Math.floor(Math.random() * 3);
  const target = angle + spins * 360 + delta;

  result.setAttribute('value', 'Spinning...');
  const start = angle, t0 = performance.now();
  const dur = 4000 + Math.random() * 2500;

  (function step(t) {
    const p = Math.min((t - t0) / dur, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    angle = start + (target - start) * eased;
    pivot.setAttribute('rotation', {x: 0, y: 0, z: angle});
    if (p < 1) requestAnimationFrame(step);
    else {
      spinning = false;
      result.setAttribute('value', activities[pick][0] + '\n' + activities[pick][1]);
    }
  })(t0);
});
