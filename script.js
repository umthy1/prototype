const activities = [
  ["Trampoline Spel",
   "Samen springen of wiebelen op de trampoline.",
   "Een kind kan ook liggen of zitten terwijl anderen zachtjes bewegen,",
   "zodat het de beweging voelt zonder zelf te hoeven springen."
  ],
  ["Kleurenzoektocht",
   "Kies samen één kleur en zoek die tijdens een korte wandeling:",
   "groene bladeren, een rode auto, een gele bloem. Laat het",
   "kind kijken, wijzen of een gevonden voorwerp vasthouden."
  ],
  ["(Rolstoel)Schommel",
   "Schommel rustig met het kind (in de rolstoel).",
   "Begin zacht en kijk hoe het kind reageert; stop of",
   "vertraag bij spanning en bied een korte pauze aan."
  ],
  ["Spiegel in de natuur",
   "Laat het kind via een handspiegel blaadjes, de lucht",
   "of het eigen gezicht zien. Beweeg de spiegel langzaam",
   "en volg waar het kind naar kijkt."
  ],
  ["Bimmen in de buitenlucht",
   "Doe samen bekende Bim momenten buiten: liedjes, beweging",
   "en contact. Houd het rustig en herkenbaar, met de",
   "buitenlucht en natuurlijke geluiden erbij."
  ],
  ["Geurwandeling",
   "Wandel langs bloemen, kruiden, gras of natte aarde en",
   "bied geuren één voor één aan. Vraag niet om te ruiken,",
   "maar houd het voorzichtig bij de neus en kijk naar de reactie."
  ],
  ["Kabouterbos",
   "Loop of rol een kort, afgebakend pad met natuurlijke materialen,",
   "bomen en kleine details. Stop regelmatig om te kijken, te",
   "luisteren en te voelen."
  ],
  ["Bellenblaaswandeling",
   "Blaas tijdens een korte wandeling af en toe bellen. Laat het",
   "kind kijken, volgen, reiken of bellen laten stukgaan;",
   "wissel grote en kleine bellen af."
  ],
  [
    "Groen ★ (te invullen)",
    "Heb jij een leuke buitenactiviteit idee?",
    "Laat ons even weten!"
  ],
  ["Sensorische speelpad",
   "Maak een kort pad met verschillende veilige oppervlakken: gras,",
   "zand, matten, doek of grote ballen. Het kind gaat er met ondersteuning",
   "over, of de materialen worden bij het kind gebracht."
  ],
  ["Kruidentuin Snuiftocht",
   "Bezoek een kruidentuin of plantenbak en ruik samen aan munt, rozemarijn,",
   "basilicum of lavendel. Wrijf eventueel zachtjes een blaadje",
   "fijn voor meer geur."
  ],
  ["Parachute Spel",
   "Samen een parachute of groot doek vasthouden en rustig omhoog,",
   "omlaag of golvend bewegen. Leg lichte ballen erop of laat een",
   "kind voelen aan de rand."
  ],
  [
    "Geel ● (te invullen)",
    "Heb jij een leuke buitenactiviteit idee?",
    "Laat ons even weten!"
  ],
  [
    "Blauw ▲ (te invullen)",
    "Heb jij een leuke buitenactiviteit idee?",
    "Laat ons even weten!"
  ],
  [
    "Oranje ■ (te invullen)",
    "Heb jij een leuke buitenactiviteit idee?",
    "Laat ons even weten!"
  ],
  [
    "Roze ◆ (te invullen)",
    "Heb jij een leuke buitenactiviteit idee?",
    "Laat ons even weten!"
  ],
  ["Dieren Luisterbezoek",
   "Bezoek geiten, kippen of andere dieren en luister samen naar",
   "hun geluiden. Kijk ook hoe ze bewegen en bied waar",
   "veilig is een aanraakmoment of voer aan."
  ]
];

const SEGMENTS = activities.length;
const POINTER_OFFSET = 90;

// Sound controls.
const SOUND_ENABLED = false;
const SOUND_VOLUME = 0.3; // 0 = silent; 1 = loud.

const wheel = document.querySelector('#wheel');
const pivot = document.querySelector('#wheelPivot');
const result = document.querySelector('#result');

function readableText(text) {
  return String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function wrapDescription(text, maxCharacters = 45) {
  const words = text.trim().split(/\s+/);
  const lines = [];
  let line = '';

  words.forEach(word => {
    const candidate = line ? `${line} ${word}` : word;

    if (line && candidate.length > maxCharacters) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  });

  if (line) lines.push(line);

  return lines.join('\n');
}

function formatActivity(activity) {
  const title = readableText(activity[0]);

  // Combine the description fragments before wrapping.
  const description = readableText(
    activity.slice(1).join(' ')
  );

  return title + '\n' + wrapDescription(description);
}

let angle = 0;
let spinning = false;

let audioContext = null;
let clickBuffer = null;
let soundOutput = null;

// Create a short, synthetic mechanical tick.
// The fast noise burst creates the click.
// The decaying tones add a little wooden/plastic resonance.
function createClickBuffer(context) {
  const duration = 0.035;
  const length = Math.ceil(context.sampleRate * duration);
  const buffer = context.createBuffer(
    1,
    length,
    context.sampleRate
  );

  const data = buffer.getChannelData(0);

  for (let i = 0; i < length; i++) {
    const t = i / context.sampleRate;

    const attack = Math.min(1, t / 0.0007);

    const noise =
      (Math.random() * 2 - 1) *
      Math.exp(-t * 420);

    const body =
      Math.sin(2 * Math.PI * 850 * t) *
      Math.exp(-t * 190);

    const sharpness =
      Math.sin(2 * Math.PI * 2300 * t) *
      Math.exp(-t * 340);

    data[i] = attack * (
      noise * 0.5 +
      body * 0.32 +
      sharpness * 0.18
    );
  }

  return buffer;
}

// Called from the wheel click so the browser can enable audio.
async function enableSound() {
  if (!SOUND_ENABLED) return false;

  try {
    if (!audioContext) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContextClass) return false;

      audioContext = new AudioContextClass();

      soundOutput = audioContext.createGain();
      soundOutput.gain.value = Math.max(
        0,
        Math.min(1, SOUND_VOLUME)
      );

      soundOutput.connect(audioContext.destination);

      clickBuffer = createClickBuffer(audioContext);
    }

    if (audioContext.state !== 'running') {
      await audioContext.resume();
    }

    return audioContext.state === 'running';
  } catch (error) {
    console.warn('Wheel sound unavailable:', error);
    return false;
  }
}

function scheduleClick(time, strength) {
  const source = audioContext.createBufferSource();
  const gain = audioContext.createGain();

  source.buffer = clickBuffer;
  gain.gain.value = strength;

  source.connect(gain);
  gain.connect(soundOutput);

  source.onended = () => {
    source.disconnect();
    gain.disconnect();
  };

  source.start(time);
}

// Calculate exactly when each segment boundary crosses
// the pointer using the inverse of the spin easing curve.
function scheduleSpinClicks(start, target, duration, audioStart) {
  const segmentAngle = 360 / SEGMENTS;
  const travel = target - start;

  const firstBoundary =
    Math.floor(
      (start - POINTER_OFFSET) / segmentAngle
    ) + 1;

  for (let n = firstBoundary; ; n++) {
    const boundary =
      POINTER_OFFSET + n * segmentAngle;

    if (boundary > target) break;

    const progress = Math.max(
      0,
      Math.min(1, (boundary - start) / travel)
    );

    // Spin easing: progress = 1 - (1 - time)^3.
    // Inverse: time = 1 - cubeRoot(1 - progress).
    const timeFraction =
      1 - Math.cbrt(1 - progress);

    // Slightly softer clicks towards the end.
    const strength = 0.65 + 0.35 * (1 - timeFraction);

    scheduleClick(
      audioStart + timeFraction * duration,
      strength
    );
  }
}

wheel.addEventListener('click', async () => {
  if (spinning || window.tourArrowEditing) return;

  spinning = true;

  const seg = 360 / SEGMENTS;
  const pick = Math.floor(Math.random() * SEGMENTS);
  const jitter = (Math.random() - 0.5) * seg * 0.7;

  const desired =
    (pick + 0.5) * seg + jitter + POINTER_OFFSET;

  const current = ((angle % 360) + 360) % 360;
  const delta = ((desired - current) % 360 + 360) % 360;
  const spins = 4 + Math.floor(Math.random() * 3);
  const target = angle + spins * 360 + delta;

  result.setAttribute('value', 'Spinning...');

  const soundReady = await enableSound();

  const start = angle;
  const duration = 4 + Math.random() * 2.5;
  const leadIn = 0.04;

  // Use the audio clock for the animation too, when available.
  const audioStart = soundReady
    ? audioContext.currentTime + leadIn
    : 0;

  const visualStart =
    performance.now() + leadIn * 1000;

  if (soundReady) {
    scheduleSpinClicks(
      start,
      target,
      duration,
      audioStart
    );
  }

  function step(now) {
    const elapsed = soundReady
      ? audioContext.currentTime - audioStart
      : (now - visualStart) / 1000;

    const p = Math.max(
      0,
      Math.min(elapsed / duration, 1)
    );

    const eased = 1 - Math.pow(1 - p, 3);

    angle = start + (target - start) * eased;

    pivot.setAttribute('rotation', {
      x: 0,
      y: 0,
      z: angle
    });

    if (p < 1) {
      requestAnimationFrame(step);
    } else {
      spinning = false;

      result.setAttribute(
  'value',
  formatActivity(activities[pick])
    );
    }
  }

  requestAnimationFrame(step);
});
