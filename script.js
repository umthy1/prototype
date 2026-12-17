const activities = [
  ["Trampoline Spel", "Korte uitleg..."],
  ["Kleurenzoektocht", "Korte uitleg..."],
  ["Rolstoelschommel", "Korte uitleg..."],
  ["Spiegel in de natuur", "Korte uitleg..."],
  ["Bimmen in de buitenlucht", "Korte uitleg..."],
  ["Geurwandeling", "Korte uitleg..."],
  ["Kabouterbos", "Korte uitleg..."],
  ["Bellenblaaswandeling", "Korte uitleg..."],
  ["Groen ★ (naam invullen)", "Korte uitleg..."],
  ["Sensorische speelpad", "Korte uitleg..."],
  ["Kruidentuin Snuiftocht", "Korte uitleg..."],
  ["Parachute Spel", "Korte uitleg..."],
  ["Geel ● (naam invullen)", "Korte uitleg..."],
  ["Blauw ▲ (naam invullen)", "Korte uitleg..."],
  ["Oranje ■ (naam invullen)", "Korte uitleg..."],
  ["Roze ◆ (naam invullen)", "Korte uitleg..."],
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


const face = document.querySelector('#wheelFace');
const rig = document.querySelector('#wheelRig');
const cal = { rigYaw: -50, yaw: -13, pitch: 0, roll: 0, y: 1.86, scale: 1 };

const hud = document.createElement('div');
hud.style.cssText = 'position:fixed;top:8px;left:8px;background:rgba(0,0,0,.65);color:#fff;font:13px monospace;padding:6px 8px;z-index:9999;white-space:pre';
document.body.appendChild(hud);

function applyCal() {
  rig.setAttribute('rotation', {x: 0, y: cal.rigYaw, z: 0});
  face.setAttribute('rotation', {x: cal.pitch, y: cal.yaw, z: cal.roll});
  face.setAttribute('position', {x: 0, y: cal.y, z: -3});
  face.setAttribute('scale', {x: cal.scale, y: cal.scale, z: cal.scale});
  hud.textContent =
    'wheelRig rotation:  0 ' + cal.rigYaw + ' 0\n' +
    'wheelFace rotation: ' + cal.pitch + ' ' + cal.yaw + ' ' + cal.roll + '\n' +
    'wheelFace position: 0 ' + cal.y.toFixed(2) + ' -3\n' +
    'wheelFace scale:    ' + cal.scale.toFixed(2);
}

window.addEventListener('keydown', e => {
  const keys = {
    ArrowLeft:  () => cal.rigYaw -= 1,
    ArrowRight: () => cal.rigYaw += 1,
    ArrowUp:    () => cal.y += 0.02,
    ArrowDown:  () => cal.y -= 0.02,
    a: () => cal.yaw -= 1,
    d: () => cal.yaw += 1,
    w: () => cal.pitch += 1,
    s: () => cal.pitch -= 1,
    q: () => cal.roll += 1,
    e: () => cal.roll -= 1,
    '+': () => cal.scale += 0.02,
    '-': () => cal.scale -= 0.02
  };
  const fn = keys[e.key];
  if (fn) { e.preventDefault(); fn(); applyCal(); }
});
applyCal();
