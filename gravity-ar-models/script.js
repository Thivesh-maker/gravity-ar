// ---------------------------------------------------------------
// Gravity AR - Sun, Earth and Moon
// Physics: Newton's law of gravitation  F = G * m1 * m2 / r^2
// ---------------------------------------------------------------

// ---------- Auto-size component ----------
// Blender models come in any size. This scales each model so its widest
// dimension equals the "size" you give in index.html (marker = 1 unit wide).
AFRAME.registerComponent('fit-size', {
  schema: { size: { type: 'number', default: 0.1 } },
  init: function () {
    this.el.addEventListener('model-loaded', () => this.fit());
  },
  fit: function () {
    const mesh = this.el.getObject3D('mesh');
    if (!mesh) return;
    this.el.object3D.scale.set(1, 1, 1);
    const box = new THREE.Box3().setFromObject(mesh);
    const size = box.getSize(new THREE.Vector3());
    const biggest = Math.max(size.x, size.y, size.z);
    if (!biggest) return;
    this.el.object3D.scale.setScalar(this.data.size / biggest);
  }
});

// ---------- Physics constants ----------
const G = 6.674e-11;          // N m^2 kg^-2
const SUN_MASS = 1.989e30;    // kg
const EARTH_MASS = 5.972e24;  // kg
const MOON_MASS = 7.342e22;   // kg
const AU = 1.496e11;          // m
const MOON_DISTANCE = 3.844e8; // m (fixed)

const SCENE_PER_AU = 0.3;     // 1 AU = 0.3 scene units
const SUN_RADIUS = 0.08;      // scene units (half of the Sun size in index.html)
const EARTH_RADIUS = 0.035;   // scene units at 1 Earth mass (half of the Earth size)

// Reference forces, used to scale the arrow lengths
const BASE_SUN_EARTH = (G * SUN_MASS * EARTH_MASS) / (AU * AU);
const BASE_EARTH_MOON = (G * EARTH_MASS * MOON_MASS) / (MOON_DISTANCE * MOON_DISTANCE);

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);

const scene = $('scene');
const target = $('target');
const loading = $('loading');
const hint = $('hint');
const ui = $('ui');

const distanceInput = $('distance');
const massInput = $('mass');
const distanceValue = $('distance-value');
const massValue = $('mass-value');
const forceSunEarth = $('force-sun-earth');
const forceEarthMoon = $('force-earth-moon');
const note = $('note');

const ring = $('orbit-ring');
const earthHolder = $('earth-holder');
const earthWrap = $('earth-wrap');
const earthPivot = $('earth-pivot');
const moonPivot = $('moon-pivot');
const moonHolder = $('moon-holder');

const earthArrow = { root: $('earth-arrow'), shaft: $('earth-arrow-shaft'), head: $('earth-arrow-head') };
const moonArrow = { root: $('moon-arrow'), shaft: $('moon-arrow-shaft'), head: $('moon-arrow-head') };

let orbitRunning = true;
let arrowsVisible = true;

// ---------- Helpers ----------
const SUPERSCRIPT = '\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079';

function formatScientific(value) {
  const exponent = Math.floor(Math.log10(value));
  const mantissa = value / Math.pow(10, exponent);
  const sup = String(exponent)
    .split('')
    .map((c) => (c === '-' ? '\u207B' : SUPERSCRIPT[Number(c)]))
    .join('');
  return mantissa.toFixed(2) + ' \u00D7 10' + sup + ' N';
}

// Draw an arrow pointing in the -x direction, starting "gap" away from its parent
function setArrow(arrow, length, gap, headLength) {
  const shaftLength = length - headLength;
  arrow.root.setAttribute('position', -gap + ' 0 0');
  arrow.shaft.setAttribute('height', shaftLength);
  arrow.shaft.setAttribute('position', -shaftLength / 2 + ' 0 0');
  arrow.head.setAttribute('position', -(shaftLength + headLength / 2) + ' 0 0');
}

// ---------- Main update ----------
function updatePhysics() {
  const distanceAU = parseFloat(distanceInput.value);
  const massMultiple = parseFloat(massInput.value);

  // Physics
  const earthMass = massMultiple * EARTH_MASS;
  const r = distanceAU * AU;
  const fSunEarth = (G * SUN_MASS * earthMass) / (r * r);
  const fEarthMoon = (G * earthMass * MOON_MASS) / (MOON_DISTANCE * MOON_DISTANCE);
  const ratioSE = fSunEarth / BASE_SUN_EARTH;
  const ratioEM = fEarthMoon / BASE_EARTH_MOON;

  // Text
  distanceValue.textContent = distanceAU.toFixed(1) + ' AU';
  massValue.textContent = massMultiple + (massMultiple === 1 ? ' Earth mass' : ' Earth masses');
  forceSunEarth.textContent = formatScientific(fSunEarth);
  forceEarthMoon.textContent = formatScientific(fEarthMoon);
  note.textContent =
    'Double the distance and the force becomes one quarter. ' +
    'The Moon is kept at its real distance of 384,400 km (drawn larger than to scale).';

  // 3D: Earth distance and size
  const x = distanceAU * SCENE_PER_AU;
  const earthScale = Math.cbrt(massMultiple);
  const earthRadius = EARTH_RADIUS * earthScale;

  earthHolder.setAttribute('position', x + ' 0 0');
  ring.setAttribute('radius-inner', x - 0.002);
  ring.setAttribute('radius-outer', x + 0.002);
  earthWrap.setAttribute('scale', earthScale + ' ' + earthScale + ' ' + earthScale);

  // 3D: Moon orbit radius (grows with Earth so they never overlap)
  const moonOrbit = earthRadius + 0.075;
  moonHolder.setAttribute('position', moonOrbit + ' 0 0');

  // 3D: Sun-Earth arrow, never reaches the Sun
  const headSE = 0.035;
  const gapSE = earthRadius + 0.01;
  const maxSE = x - gapSE - SUN_RADIUS - 0.02;
  let lengthSE = 0.1 * Math.pow(ratioSE, 0.4);
  lengthSE = Math.max(headSE + 0.02, Math.min(lengthSE, maxSE));
  setArrow(earthArrow, lengthSE, gapSE, headSE);

  // 3D: Moon-Earth arrow, never reaches the Earth
  const headEM = 0.02;
  const gapEM = 0.02;
  const maxEM = moonOrbit - gapEM - earthRadius - 0.01;
  let lengthEM = 0.035 * Math.pow(ratioEM, 0.4);
  lengthEM = Math.max(headEM + 0.012, Math.min(lengthEM, maxEM));
  setArrow(moonArrow, lengthEM, gapEM, headEM);
}

// ---------- Buttons and sliders ----------
distanceInput.addEventListener('input', updatePhysics);
massInput.addEventListener('input', updatePhysics);

$('toggle-orbit').addEventListener('click', (e) => {
  orbitRunning = !orbitRunning;
  earthPivot.setAttribute('animation', 'enabled', orbitRunning);
  moonPivot.setAttribute('animation', 'enabled', orbitRunning);
  e.target.textContent = orbitRunning ? 'Pause orbit' : 'Play orbit';
});

$('toggle-arrow').addEventListener('click', (e) => {
  arrowsVisible = !arrowsVisible;
  earthArrow.root.setAttribute('visible', arrowsVisible);
  moonArrow.root.setAttribute('visible', arrowsVisible);
  e.target.textContent = arrowsVisible ? 'Hide arrows' : 'Show arrows';
});

// ---------- Startup, marker events and error handling ----------
let started = false;
function hideLoading() {
  if (started) return;
  started = true;
  loading.classList.add('hidden');
  hint.classList.remove('hidden');
}

scene.addEventListener('arReady', hideLoading);

// Fallback 1: scene started rendering but arReady never came
scene.addEventListener('renderstart', () => setTimeout(hideLoading, 4000));

// Fallback 2: still nothing after 15 seconds, explain the likely causes
setTimeout(() => {
  if (started) return;
  loading.innerHTML =
    '<p>Still starting...</p>' +
    '<p class="small">Close other apps using the camera, allow camera access for this site, ' +
    'then reload. If you have just uploaded model files, they may be large and still loading.</p>';
}, 15000);

target.addEventListener('targetFound', () => {
  hint.classList.add('hidden');
  ui.classList.remove('hidden');
});

target.addEventListener('targetLost', () => {
  hint.classList.remove('hidden');
  ui.classList.add('hidden');
});

scene.addEventListener('arError', () => {
  started = true;
  loading.innerHTML =
    '<p>Camera could not start.</p>' +
    '<p class="small">Open this page over https and allow camera access.</p>';
  loading.classList.remove('hidden');
});

// Tell the user if a model file is missing or has the wrong name
['sun', 'earth', 'moon'].forEach((name) => {
  $(name).addEventListener('model-error', () => {
    note.textContent = 'Could not load models/' + name + '.glb. Check the file name (lowercase) and that it is uploaded.';
    ui.classList.remove('hidden');
  });
});

updatePhysics();
