(() => {
  'use strict';

  function boot() {
    const scene = document.querySelector('a-scene');
    const navigation = document.getElementById('tourHotspots');

    if (!scene || !scene.camera || !navigation) {
      setTimeout(boot, 200);
      return;
    }

    init(scene, navigation);
  }

  function init(scene, navigation) {
    if (scene.dataset.infoReady) return;
    scene.dataset.infoReady = 'true';

    const points = window.TOUR_INFO_POINTS || [];
    const cameraEl = scene.camera.el;

    const icons = document.createElement('a-entity');
    icons.id = 'tourInfoIcons';
    scene.appendChild(icons);

    function entity(tag, attributes = {}) {
      const el = document.createElement(tag);

      Object.entries(attributes).forEach(([name, value]) => {
        el.setAttribute(name, value);
      });

      return el;
    }

    function refreshRaycasters() {
      scene.querySelectorAll('[raycaster]').forEach(el => {
        const component = el.components.raycaster;
        if (component) component.refreshObjects();
      });
    }

    // Browser description box.
    const overlay = document.createElement('div');

    overlay.style.cssText = `
      display: none;
      position: fixed;
      inset: 0;
      z-index: 30000;
      background: rgba(0,0,0,.55);
      align-items: center;
      justify-content: center;
      padding: 20px;
      box-sizing: border-box;
    `;

    const dialog = document.createElement('section');

    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'tourInfoHeading');

    dialog.style.cssText = `
      width: 520px;
      max-width: 100%;
      max-height: 80vh;
      overflow: auto;
      box-sizing: border-box;
      padding: 24px;
      border-radius: 14px;
      background: white;
      color: #17212b;
      font: 17px/1.6 sans-serif;
      box-shadow: 0 8px 40px #0005;
    `;

    const closeButton = document.createElement('button');
    closeButton.type = 'button';
    closeButton.textContent = 'Sluiten ×';

    closeButton.style.cssText = `
      float: right;
      padding: 8px 12px;
      border: 0;
      border-radius: 6px;
      cursor: pointer;
    `;

    const heading = document.createElement('h2');
    heading.id = 'tourInfoHeading';
    heading.style.cssText =
      'margin:0 0 16px;font-size:24px;padding-right:90px';

    const description = document.createElement('div');
    description.style.whiteSpace = 'pre-wrap';

    dialog.append(closeButton, heading, description);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    let activePoint = null;
    let previousFocus = null;
    let pages = [];
    let page = 0;

    // Headset description panel.
    const vrPanel = entity('a-plane', {
      position: '0 0 -2',
      width: 1.75,
      height: 1.3,
      visible: false,
      material:
        'shader: flat; color: #17212b; side: double'
    });

    cameraEl.appendChild(vrPanel);

    const vrTitle = entity('a-text', {
      position: '-0.76 0.48 0.015',
      width: 1.5,
      color: '#ffffff',
      'wrap-count': 32,
      baseline: 'top'
    });

    const vrBody = entity('a-text', {
      position: '-0.76 0.27 0.015',
      width: 1.5,
      color: '#ffffff',
      'wrap-count': 42,
      baseline: 'top'
    });

    const vrCounter = entity('a-text', {
      position: '0 -0.5 0.02',
      align: 'center',
      width: 1.2,
      color: '#ffffff'
    });

    vrPanel.append(vrTitle, vrBody, vrCounter);

    function vrButton(label, x, y, width, action) {
      const button = entity('a-plane', {
        position: `${x} ${y} 0.025`,
        width,
        height: 0.15,
        class: 'clickable tour-target',
        material: 'shader: flat; color: #ffffff'
      });

      const text = entity('a-text', {
        value: label,
        align: 'center',
        color: '#17212b',
        width: width * 3,
        position: '0 0 0.01'
      });

      button.appendChild(text);

      button.addEventListener('click', event => {
        event.stopPropagation();
        action();
      });

      vrPanel.appendChild(button);

      return button;
    }

    vrButton('Sluiten', 0.59, 0.52, 0.35, close);

    const previousButton = vrButton(
      'Vorige',
      -0.56,
      -0.5,
      0.35,
      () => {
        if (page > 0) {
          page--;
          renderPage();
        }
      }
    );

    const nextButton = vrButton(
      'Volgende',
      0.56,
      -0.5,
      0.4,
      () => {
        if (page < pages.length - 1) {
          page++;
          renderPage();
        }
      }
    );

    function makePages(text) {
      const lines = [];

      String(text).split('\n').forEach(paragraph => {
        let line = '';

        paragraph.split(/\s+/).filter(Boolean).forEach(word => {
          if (line && `${line} ${word}`.length > 40) {
            lines.push(line);
            line = '';
          }

          while (word.length > 40) {
            if (line) {
              lines.push(line);
              line = '';
            }

            lines.push(word.slice(0, 40));
            word = word.slice(40);
          }

          line = line ? `${line} ${word}` : word;
        });

        lines.push(line);
      });

      const result = [];

      for (let i = 0; i < lines.length; i += 8) {
        result.push(lines.slice(i, i + 8).join('\n'));
      }

      return result.length ? result : [''];
    }

    function renderPage() {
      vrBody.setAttribute('value', pages[page] || '');
      vrCounter.setAttribute(
        'value',
        `${page + 1} / ${pages.length}`
      );

      previousButton.setAttribute('visible', page > 0);
      nextButton.setAttribute(
        'visible',
        page < pages.length - 1
      );

      requestAnimationFrame(refreshRaycasters);
    }

    function open(point) {
      if (window.tourArrowEditing) return;

      previousFocus = document.activeElement;
      activePoint = point;
      page = 0;
      pages = makePages(point.description || '');

      heading.textContent = point.title || 'Informatie';
      description.textContent = point.description || '';

      vrTitle.setAttribute(
        'value',
        String(point.title || 'Informatie').slice(0, 32)
      );

      renderPage();

      if (scene.is('vr-mode')) {
        vrPanel.setAttribute('visible', true);
      } else {
        overlay.style.display = 'flex';
        closeButton.focus();
      }
    }

    function close() {
      activePoint = null;
      overlay.style.display = 'none';
      vrPanel.setAttribute('visible', false);

      if (previousFocus && previousFocus.isConnected) {
        previousFocus.focus();
      }
    }

    closeButton.addEventListener('click', close);

    overlay.addEventListener('click', event => {
      if (event.target === overlay) close();
    });

    document.addEventListener('keydown', event => {
      if (!activePoint) return;

      if (event.key === 'Escape') close();

      if (event.key === 'Tab' && !scene.is('vr-mode')) {
        event.preventDefault();
        closeButton.focus();
      }
    });

    scene.addEventListener('enter-vr', close);
    scene.addEventListener('exit-vr', close);

    function buildIcons() {
      close();
      icons.replaceChildren();

      const current = navigation.dataset.scene || 'home';

      points.filter(point => point.scene === current)
        .forEach(point => {
          const yaw = THREE.MathUtils.degToRad(
            Number(point.yaw) || 0
          );

          const distance = Math.max(
            0.5,
            Number(point.distance) || 3
          );

          const height = Number.isFinite(point.height)
            ? point.height
            : 1.6;

          const holder = entity('a-entity', {
            position: {
              x: -Math.sin(yaw) * distance,
              y: height,
              z: -Math.cos(yaw) * distance
            },
            rotation: `0 ${Number(point.yaw) || 0} 0`
          });

          const icon = entity('a-circle', {
            radius: 0.16,
            class: 'clickable tour-target',
            material:
              'shader: flat; color: #087fca; side: double'
          });

          const letter = entity('a-text', {
            value: 'i',
            align: 'center',
            color: '#ffffff',
            width: 2,
            position: '0 -0.005 0.015'
          });

          icon.appendChild(letter);

          icon.addEventListener('click', event => {
            event.stopPropagation();
            open(point);
          });

          holder.appendChild(icon);
          icons.appendChild(holder);
        });

      requestAnimationFrame(refreshRaycasters);
    }

    new MutationObserver(buildIcons).observe(navigation, {
      attributes: true,
      attributeFilter: ['data-scene']
    });

    // Desktop helper: aim at an object, then read its direction.
    const helper = document.createElement('button');
    helper.type = 'button';
    helper.textContent = 'Info: meet kijkrichting';

    helper.style.cssText = `
      position: fixed;
      bottom: 16px;
      right: 16px;
      z-index: 15000;
      padding: 10px 14px;
      border: 0;
      border-radius: 8px;
      background: #087fca;
      color: white;
      cursor: pointer;
    `;

    helper.addEventListener('click', () => {
      const direction = new THREE.Vector3();
      const position = new THREE.Vector3();

      scene.camera.getWorldDirection(direction);
      scene.camera.getWorldPosition(position);

      const yaw = THREE.MathUtils.radToDeg(
        Math.atan2(-direction.x, -direction.z)
      );

      const horizontal = Math.hypot(
        direction.x,
        direction.z
      );

      const distance = 3;

      const height = horizontal > 0.01
        ? position.y + direction.y * distance / horizontal
        : position.y;

      const data = {
        scene: navigation.dataset.scene || 'home',
        yaw: Math.round(yaw * 100) / 100,
        height: Math.round(height * 100) / 100,
        distance
      };

      window.prompt(
        'Copy these position fields into your information point:',
        JSON.stringify(data, null, 2)
      );
    });

    document.body.appendChild(helper);

    scene.addEventListener('enter-vr', () => {
      helper.style.display = 'none';
    });

    scene.addEventListener('exit-vr', () => {
      helper.style.display = '';
    });

    buildIcons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {
      once: true
    });
  } else {
    boot();
  }
})();
