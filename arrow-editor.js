(() => {
  'use strict';

  const STORAGE_KEY =
    `tour-arrow-positions-v1:${location.pathname}`;

  window.tourArrowEditing = false;

  function boot() {
    const scene = document.querySelector('a-scene');
    const root = document.getElementById('tourHotspots');

    if (!scene || !scene.camera || !scene.canvas || !root) {
      setTimeout(boot, 200);
      return;
    }

    init(scene, root);
  }

  function init(scene, root) {
    if (root.dataset.editorReady) return;
    root.dataset.editorReady = 'true';

    let saved = {};

    try {
      saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '{}'
      );
    } catch (error) {
      console.warn('Arrow editor: storage unavailable.', error);
    }

    const positions = {
      ...(window.TOUR_ARROW_POSITIONS || {}),
      ...saved
    };

    // Reuse the old Belevingstuin entrance position.
if (
  !positions['home>bsand'] &&
  positions['home>hill']
) {
  positions['home>bsand'] = {
    ...positions['home>hill']
  };
}

// Remove obsolete positions involving the deleted hill.
Object.keys(positions).forEach(key => {
  const [from, to] = key.split('>');

  if (from === 'hill' || to === 'hill') {
    delete positions[key];
  }
});

    let selected = null;
    let dragging = false;
    let activePointer = null;
    let previousLookEnabled = true;

    const canvas = scene.canvas;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const ground = new THREE.Plane(
      new THREE.Vector3(0, 1, 0),
      -0.08
    );

    const panel = document.createElement('div');

    panel.style.cssText = `
      position: fixed;
      top: 12px;
      left: 12px;
      z-index: 20000;
      width: 290px;
      max-width: calc(100vw - 48px);
      max-height: 75vh;
      overflow: auto;
      padding: 12px;
      border-radius: 10px;
      background: rgba(15, 23, 32, 0.94);
      color: white;
      font: 14px/1.45 sans-serif;
      box-shadow: 0 3px 16px #0005;
    `;

    panel.innerHTML = `
      <button id="arrowEditToggle" type="button">
        Edit arrows: OFF
      </button>

      <div id="arrowEditBody" hidden>
        <p>
          Choose a destination, then click the ground to place
          its arrow. You can also drag an arrow or its label.
        </p>

        <select id="arrowEditSelect"
          style="width:100%;padding:7px"></select>

        <p id="arrowEditInfo"></p>

        <button id="arrowEditExport" type="button">
          Export all positions
        </button>

        <textarea id="arrowEditOutput" readonly hidden
          style="box-sizing:border-box;width:100%;height:160px;
          margin-top:10px;font:11px monospace"></textarea>

        <p>
          Turn editing OFF to look around or travel.
          Return to editing to adjust another arrow.
        </p>
      </div>
    `;

    document.body.appendChild(panel);
    // make below panel.stlye command into comment to toggle editor display
    panel.style.display = 'none';

    const toggle = panel.querySelector('#arrowEditToggle');
    const body = panel.querySelector('#arrowEditBody');
    const select = panel.querySelector('#arrowEditSelect');
    const info = panel.querySelector('#arrowEditInfo');
    const output = panel.querySelector('#arrowEditOutput');

    function keyFor(holder) {
      return `${root.dataset.scene}>${holder.dataset.destination}`;
    }

    function holders() {
      return [...root.children].filter(
        el => el.dataset.destination
      );
    }

    function round(value) {
      return Math.round(value * 1000) / 1000;
    }

    function validPosition(value) {
      return value &&
        Number.isFinite(value.yaw) &&
        Number.isFinite(value.distance) &&
        value.distance >= 0.6 &&
        value.distance <= 20;
    }

    function applyPosition(holder, value) {
      if (!validPosition(value)) return;

      holder.setAttribute('rotation', {
        x: 0,
        y: value.yaw,
        z: 0
      });

      const arrow = holder.querySelector('a-triangle');
      const label = holder.querySelector('a-plane');

      if (arrow) {
        arrow.setAttribute('position', {
          x: 0,
          y: 0.08,
          z: -value.distance
        });
      }

      if (label) {
        label.setAttribute('position', {
          x: 0,
          y: 0.55,
          z: -value.distance
        });
      }
    }

    function refreshRaycasters() {
      scene.querySelectorAll('[raycaster]').forEach(el => {
        const component = el.components.raycaster;
        if (component) component.refreshObjects();
      });
    }

    function updateInfo(message) {
      if (message) {
        info.textContent = message;
        return;
      }

      if (!selected) {
        info.textContent = 'No arrow selected.';
        return;
      }

      const key = keyFor(selected);
      const value = positions[key];

      info.textContent = value
        ? `${key}\nYaw: ${value.yaw}° | Distance: ${value.distance} m`
        : `${key}\nNot adjusted yet.`;

      info.style.whiteSpace = 'pre-wrap';
    }

    function highlight() {
      holders().forEach(holder => {
        const arrow = holder.querySelector('a-triangle');

        if (arrow) {
          arrow.setAttribute(
            'material',
            'color',
            window.tourArrowEditing && holder === selected
              ? '#ffd54f'
              : '#ffffff'
          );
        }
      });
    }

    function choose(holder) {
      selected = holder || null;

      if (selected) {
        select.value = selected.dataset.destination;
      }

      highlight();
      updateInfo();
    }

    function syncScene() {
      dragging = false;
      activePointer = null;
      select.replaceChildren();

      const list = holders();

      list.forEach(holder => {
        const value = positions[keyFor(holder)];

        if (value) applyPosition(holder, value);

        const option = document.createElement('option');
        option.value = holder.dataset.destination;

        const label = holder.querySelector('a-text');

        option.textContent = label
          ? label.getAttribute('value')
          : holder.dataset.destination;

        select.appendChild(option);
      });

      choose(list[0]);
      requestAnimationFrame(refreshRaycasters);
    }

    select.addEventListener('change', () => {
      choose(
        holders().find(
          holder =>
            holder.dataset.destination === select.value
        )
      );
    });

    function setEditing(enabled) {
      if (enabled && scene.is('vr-mode')) {
        updateInfo('Exit VR before editing arrows.');
        return;
      }

      const cameraEl = scene.camera.el;
      const look = cameraEl.components['look-controls'];

      if (enabled) {
        previousLookEnabled = look ? look.data.enabled : true;
      }

      window.tourArrowEditing = enabled;

      if (look) {
        cameraEl.setAttribute(
          'look-controls',
          'enabled',
          enabled ? false : previousLookEnabled
        );
      }

      dragging = false;
      activePointer = null;

      body.hidden = !enabled;
      toggle.textContent =
        `Edit arrows: ${enabled ? 'ON' : 'OFF'}`;

      canvas.style.cursor = enabled ? 'crosshair' : '';

      highlight();
    }

    toggle.addEventListener('click', () => {
      setEditing(!window.tourArrowEditing);
    });

    scene.addEventListener('enter-vr', () => {
      if (window.tourArrowEditing) setEditing(false);
      panel.style.display = 'none';
    });

    scene.addEventListener('exit-vr', () => {
      panel.style.display = '';
    });

    function setRay(event) {
      const rect = canvas.getBoundingClientRect();

      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1
      );

      scene.object3D.updateMatrixWorld(true);
      scene.camera.updateMatrixWorld(true);

      raycaster.setFromCamera(pointer, scene.camera);
    }

    function holderUnderPointer() {
      const hits = raycaster.intersectObjects(
        holders().map(holder => holder.object3D),
        true
      );

      for (const hit of hits) {
        let object = hit.object;

        while (object) {
          const el = object.el;

          if (el && el.dataset && el.dataset.destination) {
            return el;
          }

          object = object.parent;
        }
      }

      return null;
    }

    function placeSelected() {
      if (!selected) return;

      const point = new THREE.Vector3();

      if (!raycaster.ray.intersectPlane(ground, point)) {
        updateInfo('Point lower down, towards the ground.');
        return;
      }

      root.object3D.worldToLocal(point);

      const distance = Math.hypot(point.x, point.z);

      if (distance < 0.6 || distance > 20) {
        updateInfo(
          'Choose a ground position between 0.6 and 20 metres away.'
        );
        return;
      }

      const value = {
        yaw: round(
          THREE.MathUtils.radToDeg(
            Math.atan2(-point.x, -point.z)
          )
        ),
        distance: round(distance)
      };

      positions[keyFor(selected)] = value;
      applyPosition(selected, value);

      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(positions)
        );

        updateInfo();
      } catch (error) {
        updateInfo(
          'Position changed, but browser saving failed. Export before leaving.'
        );
      }

      output.hidden = true;
    }

    canvas.addEventListener('pointerdown', event => {
      if (!window.tourArrowEditing || event.button !== 0) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      setRay(event);

      const hit = holderUnderPointer();

      if (hit) {
        choose(hit);
      } else {
        placeSelected();
      }

      dragging = true;
      activePointer = event.pointerId;
      canvas.setPointerCapture(event.pointerId);
    }, true);

    canvas.addEventListener('pointermove', event => {
      if (
        !window.tourArrowEditing ||
        !dragging ||
        event.pointerId !== activePointer
      ) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      setRay(event);
      placeSelected();
    }, true);

    function stopDrag(event) {
      if (!dragging || event.pointerId !== activePointer) {
        return;
      }

      event.preventDefault();
      event.stopImmediatePropagation();

      dragging = false;
      activePointer = null;

      if (canvas.hasPointerCapture(event.pointerId)) {
        canvas.releasePointerCapture(event.pointerId);
      }

      refreshRaycasters();
    }

    canvas.addEventListener('pointerup', stopDrag, true);
    canvas.addEventListener('pointercancel', stopDrag, true);

    canvas.addEventListener('click', event => {
      if (!window.tourArrowEditing) return;

      event.preventDefault();
      event.stopImmediatePropagation();
    }, true);

    panel.querySelector('#arrowEditExport')
      .addEventListener('click', () => {
        const sorted = {};

        Object.keys(positions).sort().forEach(key => {
          if (validPosition(positions[key])) {
            sorted[key] = positions[key];
          }
        });

        output.value =
          'window.TOUR_ARROW_POSITIONS = ' +
          JSON.stringify(sorted, null, 2) +
          ';\n';

        output.hidden = false;
        output.focus();
        output.select();

        updateInfo(
          'Copy ALL the text below into arrow-positions.js and commit it in GitHub.'
        );
      });

    const observer = new MutationObserver(syncScene);

    observer.observe(root, {
      childList: true
    });

    syncScene();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {
      once: true
    });
  } else {
    boot();
  }
})();
