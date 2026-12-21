(() => {
  'use strict';

  const HOME = 'home';
  const SHOW_HELPER = true;

  const SCENES = {
    home: {
      files: ['location.jpg'],
      name: 'Start'
    },
    shed: {
      files: ['exit by shed.jpg', 'exit-by-shed.jpg'],
      name: 'Uitgang bij de schuur'
    },
    sandpit: {
      files: ['sandpit.jpg'],
      name: 'Zandbak'
    },
    hommels: {
      files: ['outsidehommels.jpg'],
      name: 'Buiten Hommels'
    },
    bikepath: {
      files: ['center bikepath.jpg', 'center-bikepath.jpg'],
      name: 'Fietspad midden'
    },
    slide: {
      files: ['swings&slide.jpg', 'swings-slide.jpg'],
      name: 'Glijbaan en schommels'
    },
    trampolines: {
      files: ['trampolines.jpg'],
      name: 'Trampolines'
    },
    turny: {
      files: ['turnthingy.jpg'],
      name: 'Draaiding'
    },
    xylophone: {
      files: ['xylophone.jpg'],
      name: 'Xylofoon'
    },
    drums: {
      files: ['drums.jpg'],
      name: 'Drums'
    },
    bijtjes: {
      files: ['outsidebijtjes.jpg'],
      name: 'Buiten Bijtjes'
    },
    vlinder: {
    files: ['vlindersandpit.jpg'],
    name: 'Vlinder zandbak'
    },
    buitenvlinder: {
    files: ['buiten vlinder.jpg'],
    name: 'Buiten Vlinder'
    },
    bigswing: {
      files: ['bigswing.jpg'],
      name: 'Grote schommel'
    },
    krekel: {
      files: ['outsidekrekel.jpg'],
      name: 'Buiten Krekel'
    },
    wheelchair: {
      files: ['wheelchairswing.jpg'],
      name: 'Rolstoelschommel'
    },
    swingskrekel: {
      files: ['krekelswing.jpg'],
      name: 'Schommels Krekel'
    },
    bsand: {
      files: ['belevingsand.jpg'],
      name: 'Belevingstuin zand'
    },
    tunnel: {
      files: ['belevingtunnel.jpg'],
      name: 'Belevingstunnel'
    },
    kever: {
      files: ['outsidekever.jpg'],
      name: 'Buiten Kever'
    },
    vuurvliegjes: {
      files: ['outsidevuurvliegjes2.jpg'],
      name: 'Buiten groep Vuurvliegjes'
    }
  };

// Each pair creates navigation in BOTH directions.
const LINKS = [
  // Start and the main playground entrance.
  ['home', 'shed'],
  ['shed', 'sandpit'],

  // Playground sandpit connections.
  ['sandpit', 'hommels'],
  ['sandpit', 'bikepath'],
  ['sandpit', 'drums'],
  ['sandpit', 'xylophone'],

  // Additional Hommels connections.
  ['hommels', 'drums'],
  ['hommels', 'shed'],

  // Central bike path connections.
  ['bikepath', 'slide'],
  ['bikepath', 'trampolines'],
  ['bikepath', 'turny'],
  ['bikepath', 'xylophone'],
  ['bikepath', 'drums'],

  // Additional direct playground connections.
  ['slide', 'trampolines'],
  ['turny', 'trampolines'],

  // Route towards Bijtjes and the NEW Buiten Vlinder scene.
  ['turny', 'bijtjes'],
  ['bijtjes', 'buitenvlinder'],

  // Buiten Vlinder connections.
  ['buitenvlinder', 'krekel'],
  ['buitenvlinder', 'bigswing'],
  ['buitenvlinder', 'vlinder'],
  ['buitenvlinder', 'wheelchair'],

  // Krekel and wheelchair swing connections.
  ['krekel', 'wheelchair'],
  ['krekel', 'swingskrekel'],
  ['wheelchair', 'swingskrekel'],

  // Belevingstuin: enter directly at the sandpit.
  ['home', 'bsand'],
  ['bsand', 'tunnel'],
  ['bsand', 'kever'],
  ['tunnel', 'kever'],

  // Vuurvliegjes.
  ['home', 'vuurvliegjes']
];
  
const HOME_OFFSETS = {
  shed: 90,
  bsand: 120,
  vuurvliegjes: 45
};

const HOME_LABELS = {
  shed: 'Grote speeltuin',
  bsand: 'Belevingstuin en groep Kever',
  vuurvliegjes: 'Buiten groep Vuurvliegjes'
};

  // Add calibrated directions here.
  // Each direction is independent of its return direction.
  const YAWS = {
    // 'sandpit>bikepath': 135,
    // 'bikepath>sandpit': -45
  };

  const neighbours = {};

  LINKS.forEach(([a, b]) => {
    (neighbours[a] ||= []).push(b);
    (neighbours[b] ||= []).push(a);
  });

  function boot() {
    const scene = document.querySelector('a-scene');

    if (!scene) {
      console.error('Tour: no a-scene found.');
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
    if (scene.dataset.tourReady) return;
    scene.dataset.tourReady = 'true';

    const sky = scene.querySelector('a-sky');
    const camera = scene.camera && scene.camera.el;
    const wheelRig = document.getElementById('wheelRig');

    if (!sky || !camera || !wheelRig) {
      console.error(
        'Tour needs an a-sky, an active camera, and #wheelRig.'
      );
      return;
    }

    let current = HOME;
    let busy = false;
    let status = '';

    const originalSkyRotation = {
      ...sky.getAttribute('rotation')
    };

    const originalWheelVisibility =
      wheelRig.getAttribute('visible');

    const imageLoads = new Map();

    const hotspots = document.createElement('a-entity');
    hotspots.id = 'tourHotspots';
    scene.appendChild(hotspots);

    const homeButton = document.createElement('button');
    homeButton.type = 'button';
    homeButton.textContent = '⌂ Start';
    homeButton.setAttribute('aria-label', 'Terug naar Start');

    homeButton.style.cssText = `
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 10000;
      padding: 12px 18px;
      border: 0;
      border-radius: 10px;
      background: white;
      color: #17212b;
      font: 600 16px sans-serif;
      box-shadow: 0 2px 12px #0005;
      cursor: pointer;
    `;

    homeButton.addEventListener('click', () => goTo(HOME));
    document.body.appendChild(homeButton);

    const helper = document.createElement('div');

    helper.style.cssText = `
      position: fixed;
      bottom: 12px;
      left: 12px;
      z-index: 9999;
      max-width: 85vw;
      padding: 8px 12px;
      border-radius: 6px;
      background: #000b;
      color: white;
      font: 13px monospace;
      white-space: pre-wrap;
      pointer-events: none;
    `;

    document.body.appendChild(helper);

    // Independent mouse/touch interaction for tour buttons.
    const mouseCursor = document.createElement('a-entity');
    mouseCursor.setAttribute(
      'cursor',
      'rayOrigin: mouse; fuse: false'
    );
    mouseCursor.setAttribute(
      'raycaster',
      'objects: .tour-target'
    );
    scene.appendChild(mouseCursor);

    // Make existing gaze/controller raycasters include tour buttons.
    scene.querySelectorAll('[raycaster]').forEach(el => {
      if (el === mouseCursor) return;

      const data = el.getAttribute('raycaster');
      const selector = data && data.objects;

      if (selector && !selector.includes('.tour-target')) {
        el.setAttribute(
          'raycaster',
          'objects',
          `${selector}, .tour-target`
        );
      }
    });

    // A headset-visible Home button, fixed relative to the camera.
    const vrHome = document.createElement('a-plane');

    vrHome.setAttribute('position', '0.65 0.42 -1.5');
    vrHome.setAttribute('width', '0.44');
    vrHome.setAttribute('height', '0.18');
    vrHome.setAttribute('class', 'tour-target');
    vrHome.setAttribute(
      'material',
      'shader: flat; color: #ffffff; depthTest: false'
    );
    vrHome.setAttribute('visible', false);

    const vrHomeText = document.createElement('a-text');
    vrHomeText.setAttribute('value', 'START');
    vrHomeText.setAttribute('align', 'center');
    vrHomeText.setAttribute('color', '#17212b');
    vrHomeText.setAttribute('width', '1');
    vrHomeText.setAttribute('position', '0 0 0.01');

    vrHome.appendChild(vrHomeText);
    camera.appendChild(vrHome);

    vrHome.addEventListener('click', () => goTo(HOME));

    scene.addEventListener('enter-vr', () => {
      vrHome.setAttribute('visible', true);
      homeButton.style.display = 'none';
    });

    scene.addEventListener('exit-vr', () => {
      vrHome.setAttribute('visible', false);
      homeButton.style.display = '';
    });

    function loadPhoto(id) {
      if (imageLoads.has(id)) return imageLoads.get(id);

      const promise = new Promise((resolve, reject) => {
        const candidates = SCENES[id].files;
        let index = 0;

        function attempt() {
          if (index >= candidates.length) {
            reject(
              new Error(
                `Could not load: ${candidates.join(' or ')}`
              )
            );
            return;
          }

          const filename = candidates[index++];
          const image = new Image();

          image.onload = () => resolve({
            image,
            url: image.src
          });

          image.onerror = attempt;

          image.src = new URL(
            encodeURIComponent(filename),
            document.baseURI
          ).href;
        }

        attempt();
      });

      imageLoads.set(id, promise);

      promise.catch(() => {
        imageLoads.delete(id);
      });

      return promise;
    }

    function getWheelYaw() {
      const position = new THREE.Vector3();
      const cameraPosition = new THREE.Vector3();

      const face =
        document.getElementById('wheelFace') || wheelRig;

      face.object3D.getWorldPosition(position);
      camera.object3D.getWorldPosition(cameraPosition);

      position.sub(cameraPosition);

      return THREE.MathUtils.radToDeg(
        Math.atan2(-position.x, -position.z)
      );
    }

    function getYaw(to, index, count) {
      const key = `${current}>${to}`;

      if (Object.prototype.hasOwnProperty.call(YAWS, key)) {
        return YAWS[key];
      }

      if (current === HOME) {
        return getWheelYaw() + HOME_OFFSETS[to];
      }

      return index * (360 / count);
    }

    function refreshRaycasters() {
      scene.querySelectorAll('[raycaster]').forEach(el => {
        const component = el.components.raycaster;
        if (component) component.refreshObjects();
      });
    }

   function buildHotspots() {
  hotspots.dataset.scene = current;
  hotspots.replaceChildren();

      const destinations = neighbours[current] || [];

      destinations.forEach((to, index) => {
        const yaw = getYaw(to, index, destinations.length);

        const holder = document.createElement('a-entity');
holder.dataset.destination = to;
holder.setAttribute('rotation', `0 ${yaw} 0`);

        const arrow = document.createElement('a-triangle');
        arrow.setAttribute('position', '0 0.08 -2.6');
        arrow.setAttribute('rotation', '-90 0 0');
        arrow.setAttribute('scale', '0.7 0.7 0.7');
        arrow.setAttribute('class', 'clickable tour-target');
        arrow.setAttribute(
          'material',
          'shader: flat; color: #ffffff; side: double'
        );

        const labelPanel = document.createElement('a-plane');
        labelPanel.setAttribute('position', '0 0.55 -2.6');
        labelPanel.setAttribute('width', '2');
        labelPanel.setAttribute('height', '0.4');
        labelPanel.setAttribute(
          'class',
          'clickable tour-target'
        );
        labelPanel.setAttribute(
          'material',
          'shader: flat; color: #17212b; opacity: 0.88; side: double'
        );

        const label = document.createElement('a-text');
        label.setAttribute(
          'value',
          current === HOME
            ? HOME_LABELS[to]
            : SCENES[to].name
        );
        label.setAttribute('align', 'center');
        label.setAttribute('anchor', 'center');
        label.setAttribute('width', '1.85');
        label.setAttribute('wrap-count', '28');
        label.setAttribute('position', '0 0 0.015');
        label.setAttribute('color', '#ffffff');

        const activate = event => {
  event.stopPropagation();

  if (window.tourArrowEditing) return;

  goTo(to);
};

        arrow.addEventListener('click', activate);
        labelPanel.addEventListener('click', activate);

        labelPanel.appendChild(label);
        holder.appendChild(arrow);
        holder.appendChild(labelPanel);
        hotspots.appendChild(holder);
      });

      requestAnimationFrame(refreshRaycasters);
    }

    function updateSceneObjects() {
      wheelRig.setAttribute(
        'visible',
        current === HOME ? originalWheelVisibility : false
      );

      buildHotspots();

      // Preload only directly connected locations.
      (neighbours[current] || []).forEach(id => {
        loadPhoto(id).catch(() => {});
      });
    }

    async function goTo(id) {
      if (busy || id === current || !SCENES[id]) return;

      busy = true;
      status = `Loading: ${SCENES[id].name}…`;
      homeButton.disabled = true;

      try {
        const photo = await loadPhoto(id);

        sky.setAttribute('src', photo.url);

        sky.setAttribute(
          'rotation',
          id === HOME
            ? originalSkyRotation
            : { x: 0, y: 0, z: 0 }
        );

        current = id;
        updateSceneObjects();
        status = '';
      } catch (error) {
        status = error.message;
        console.error('Tour:', error);
      } finally {
        busy = false;
        homeButton.disabled = false;
        updateHelper();
      }
    }

    function updateHelper() {
      helper.style.display =
        SHOW_HELPER || status ? 'block' : 'none';

      if (status) {
        helper.textContent = status;
        return;
      }

      const direction = new THREE.Vector3();

      camera.object3D.getWorldDirection(direction);
      direction.negate();

      const yaw = Math.round(
        THREE.MathUtils.radToDeg(
          Math.atan2(-direction.x, -direction.z)
        )
      );

      helper.textContent =
        `Scene: ${current}\n` +
        `View yaw: ${yaw}°`;
    }

    setInterval(updateHelper, 250);

    updateSceneObjects();
    updateHelper();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {
      once: true
    });
  } else {
    boot();
  }
})();
