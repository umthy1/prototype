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

// Set to false when calibration is finished.
const SHOW_TEXT_EDITOR = true;

// After calibrating, replace null with the exported object.
const TEXT_LAYOUT = null;

(() => {
  const SEGMENTS = activities.length;
  const POINTER_OFFSET = 90;

  const STORAGE_KEY =
    `wheel-text-layout-v1:${location.pathname}`;

  function boot() {
    const scene = document.querySelector('a-scene');

    if (!scene) {
      console.error('Wheel: no a-scene found.');
      return;
    }

    if (scene.hasLoaded) {
      init(scene);
    } else {
      scene.addEventListener('loaded', () => init(scene), {
        once: true
      });
    }
  }

  function init(scene) {
    const wheel = document.querySelector('#wheel');
    const pivot = document.querySelector('#wheelPivot');
    const result = document.querySelector('#result');
    const face = document.querySelector('#wheelFace');

    if (!wheel || !pivot || !result || !face) {
      console.error(
        'Wheel needs #wheel, #wheelPivot, #result and #wheelFace.'
      );
      return;
    }

    let angle = 0;
    let spinning = false;
    let preview = false;

    const initialText =
      result.getAttribute('text')?.value || '';

    let displayedText = initialText;

    // Put the result in the same coordinate system as the
    // wheel background, but NOT inside the spinning pivot.
    scene.object3D.updateMatrixWorld(true);

    const worldPosition = new THREE.Vector3();
    result.object3D.getWorldPosition(worldPosition);

    const localPosition =
      face.object3D.worldToLocal(worldPosition.clone());

    face.appendChild(result);

    const defaults = {
      x: localPosition.x,
      y: localPosition.y,
      z: localPosition.z,
      width: 2.4,
      wrapCount: 38,
      lineHeight: 50
    };

    let stored = {};

    // Published settings take priority. Local settings are
    // used only while no published layout has been supplied.
    if (!TEXT_LAYOUT) {
      try {
        stored = JSON.parse(
          localStorage.getItem(STORAGE_KEY) || '{}'
        );
      } catch (error) {
        console.warn('Could not read text settings.', error);
      }
    }

    const layout = {
      ...defaults,
      ...(TEXT_LAYOUT || stored)
    };

    Object.keys(defaults).forEach(key => {
      if (!Number.isFinite(layout[key])) {
        layout[key] = defaults[key];
      }
    });

    layout.width = Math.max(0.2, layout.width);
    layout.wrapCount = Math.max(8, layout.wrapCount);
    layout.lineHeight = Math.max(10, layout.lineHeight);

    function setTextProperty(name, value) {
      result.setAttribute('text', name, value);
    }

    function applyLayout() {
      result.setAttribute('position', {
        x: layout.x,
        y: layout.y,
        z: layout.z
      });

      // Inherit the wheelFace orientation so text follows
      // the same perspective as the wheel background.
      result.setAttribute('rotation', '0 0 0');
      result.setAttribute('scale', '1 1 1');

      setTextProperty('align', 'center');
      setTextProperty('anchor', 'center');
      setTextProperty('baseline', 'top');
      setTextProperty('color', '#ffffff');
      setTextProperty('width', layout.width);
      setTextProperty('wrapCount', layout.wrapCount);
      setTextProperty('wrapPixels', 0);
      setTextProperty('lineHeight', layout.lineHeight);
    }

    function saveLocal() {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(layout)
        );
      } catch (error) {
        console.warn('Could not save text settings.', error);
      }
    }

    function renderText() {
      setTextProperty(
        'value',
        preview
          ? [
              'Voorbeeld van een langere activiteit',
              'Dit is een langere uitleg die automatisch',
              'over meerdere regels kan doorlopen.',
              'De eerste regel blijft op dezelfde hoogte.'
            ].join('\n')
          : displayedText
      );
    }

    function showText(value) {
      displayedText = value;
      renderText();
    }

    applyLayout();
    renderText();

    wheel.addEventListener('click', () => {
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

      showText('Spinning...');

      const start = angle;
      const t0 = performance.now();
      const dur = 4000 + Math.random() * 2500;

      function step(t) {
        const p = Math.min((t - t0) / dur, 1);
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
          showText(activities[pick].join('\n'));
        }
      }

      requestAnimationFrame(step);
    });

    if (!SHOW_TEXT_EDITOR) return;

    const panel = document.createElement('div');

    panel.style.cssText = `
      position: fixed;
      right: 12px;
      top: 76px;
      z-index: 22000;
      width: 285px;
      max-width: calc(100vw - 48px);
      max-height: 65vh;
      overflow: auto;
      padding: 12px;
      border-radius: 10px;
      background: rgba(15,23,32,.94);
      color: white;
      font: 13px/1.5 sans-serif;
      box-shadow: 0 3px 16px #0005;
    `;

    const details = document.createElement('details');
    const summary = document.createElement('summary');

    summary.textContent = 'Wheel text calibration';
    summary.style.cursor = 'pointer';

    details.appendChild(summary);
    panel.appendChild(details);
    document.body.appendChild(panel);

    const instructions = document.createElement('p');
    instructions.textContent =
      'Coordinates are relative to the wheel background. ' +
      'Enable preview to adjust a longer text block.';

    details.appendChild(instructions);

    const previewLabel = document.createElement('label');
    const previewCheckbox = document.createElement('input');

    previewCheckbox.type = 'checkbox';

    previewLabel.append(
      previewCheckbox,
      document.createTextNode(' Show multiline preview')
    );

    details.appendChild(previewLabel);

    previewCheckbox.addEventListener('change', () => {
      preview = previewCheckbox.checked;
      renderText();
    });

    const controls = [
      ['x', 'Left / right', 0.02],
      ['y', 'Up / down', 0.02],
      ['z', 'Depth', 0.01],
      ['width', 'Text width / size', 0.05],
      ['wrapCount', 'Characters per line', 1],
      ['lineHeight', 'Line spacing', 1]
    ];

    controls.forEach(([key, labelText, step]) => {
      const row = document.createElement('label');

      row.style.cssText = `
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
        margin-top: 10px;
      `;

      const label = document.createElement('span');
      label.textContent = labelText;

      const input = document.createElement('input');

      input.type = 'number';
      input.step = String(step);
      input.value = String(
        Math.round(layout[key] * 1000) / 1000
      );

      input.style.cssText =
        'width:85px;padding:5px;box-sizing:border-box';

      if (key === 'width') input.min = '0.2';
      if (key === 'wrapCount') input.min = '8';
      if (key === 'lineHeight') input.min = '10';

      input.addEventListener('input', () => {
        if (input.value.trim() === '' || !input.validity.valid) {
          return;
        }

        const value = Number(input.value);
        if (!Number.isFinite(value)) return;

        layout[key] = value;

        applyLayout();
        saveLocal();
        output.hidden = true;
      });

      row.append(label, input);
      details.appendChild(row);
    });

    const note = document.createElement('p');

    note.textContent =
      'Larger width makes the text larger at the same wrap count. ' +
      'Higher characters-per-line makes text smaller at the same width.';

    details.appendChild(note);

    const exportButton = document.createElement('button');

    exportButton.type = 'button';
    exportButton.textContent = 'Export text settings';
    exportButton.style.cssText =
      'padding:8px 12px;cursor:pointer';

    const output = document.createElement('textarea');

    output.readOnly = true;
    output.hidden = true;

    output.style.cssText = `
      width: 100%;
      height: 180px;
      box-sizing: border-box;
      margin-top: 10px;
      font: 12px monospace;
    `;

    exportButton.addEventListener('click', () => {
      const rounded = {};

      Object.entries(layout).forEach(([key, value]) => {
        rounded[key] = Math.round(value * 1000) / 1000;
      });

      output.value =
        'const TEXT_LAYOUT = ' +
        JSON.stringify(rounded, null, 2) +
        ';';

      output.hidden = false;
      output.focus();
      output.select();
    });

    details.append(exportButton, output);

    scene.addEventListener('enter-vr', () => {
      panel.style.display = 'none';
    });

    scene.addEventListener('exit-vr', () => {
      panel.style.display = '';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {
      once: true
    });
  } else {
    boot();
  }
})();
