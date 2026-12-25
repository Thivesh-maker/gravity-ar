// ---------------------------------------------------------------
// Gravity AR - dummy prototype
// Physics: Newton's law of gravitation  F = G * m1 * m2 / r^2
// ---------------------------------------------------------------

const G = 6.674e-11;        // N m^2 kg^-2
const SUN_MASS = 1.989e30;  // kg
const EARTH_MASS = 5.972e24; // kg
const AU = 1.496e11;        // metres
const SCENE_PER_AU = 0.3;   // 1 AU = 0.3 units in the AR scene (marker is 1 unit wide)

// Force at 1 AU with 1 Earth mass, used to scale the arrow length
const BASE_FORCE = (G * SUN_MASS * EARTH_MASS) / (AU * AU);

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
const forceValue = $('force-value');
const note = $('note');

const planet = $('planet');
const planetBody = $('planet-body');
const arrow = $('arrow');
const arrowShaft = $('arrow-shaft');
const arrowHead = $('arrow-head');
const ring = $('orbit-ring');
const pivot = $('pivot');

let orbitRunning = true;
let arrowVisible = true;

// Format a number like 3.54 x 10^22
function formatScientific(value) {
  const exponent = Math.floor(Math.log10(value));
  const mantissa = value / Math.pow(10, exponent);
  const sup = String(exponent).split('').map((c) => (c === '-' ? '\u207B' : '\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079'[Number(c)])).join('');
  return mantissa.toFixed(2) + ' \u00D7 10' + sup + ' N';
}

function updatePhysics() {
  const distanceAU = parseFloat(distanceInput.value);
  const massMultiple = parseFloat(massInput.value);

  // --- Physics ---
  const r = distanceAU * AU;
  const m2 = massMultiple * EARTH_MASS;
  const force = (G * SUN_MASS * m2) / (r * r);
  const ratio = force / BASE_FORCE;

  // --- Text ---
  distanceValue.textContent = distanceAU.toFixed(1) + ' AU';
  massValue.textContent = massMultiple + (massMultiple === 1 ? ' Earth mass' : ' Earth masses');
  forceValue.textContent = formatScientific(force);
  note.textContent =
    'Compared with Earth: ' + ratio.toFixed(2) + '\u00D7 the force. ' +
    'Double the distance and the force becomes one quarter.';

  // --- 3D scene ---
  const x = distanceAU * SCENE_PER_AU;
  planet.setAttribute('position', x + ' 0 0');
  ring.setAttribute('radius-inner', x - 0.002);
  ring.setAttribute('radius-outer', x + 0.002);

  // Planet grows slightly with mass
  planetBody.setAttribute('radius', 0.03 + 0.008 * Math.cbrt(massMultiple));

  // Arrow length grows with force, but never reaches the Sun
  const headLength = 0.035;
  const startGap = 0.05;
  let length = 0.1 * Math.pow(ratio, 0.4);
  const maxLength = x - startGap - 0.1; // Sun radius 0.08 plus a small gap
  length = Math.max(headLength + 0.02, Math.min(length, maxLength));

  const shaftLength = length - headLength;
  arrow.setAttribute('position', -startGap + ' 0 0');
  arrowShaft.setAttribute('height', shaftLength);
  arrowShaft.setAttribute('position', -shaftLength / 2 + ' 0 0');
  arrowHead.setAttribute('position', -(shaftLength + headLength / 2) + ' 0 0');
}

// ---------------- Events ----------------

distanceInput.addEventListener('input', updatePhysics);
massInput.addEventListener('input', updatePhysics);

$('toggle-orbit').addEventListener('click', (e) => {
  orbitRunning = !orbitRunning;
  pivot.setAttribute('animation', 'enabled', orbitRunning);
  e.target.textContent = orbitRunning ? 'Pause orbit' : 'Play orbit';
});

$('toggle-arrow').addEventListener('click', (e) => {
  arrowVisible = !arrowVisible;
  arrow.setAttribute('visible', arrowVisible);
  e.target.textContent = arrowVisible ? 'Hide arrow' : 'Show arrow';
});

// Camera and tracker are ready
scene.addEventListener('arReady', () => {
  loading.classList.add('hidden');
  hint.classList.remove('hidden');
});

// Marker found / lost
target.addEventListener('targetFound', () => {
  hint.classList.add('hidden');
  ui.classList.remove('hidden');
});

target.addEventListener('targetLost', () => {
  hint.classList.remove('hidden');
  ui.classList.add('hidden');
});

// MindAR could not start (usually camera permission or http instead of https)
scene.addEventListener('arError', () => {
  loading.innerHTML =
    '<p>Camera could not start.</p>' +
    '<p class="small">Open this page in Safari over https and allow camera access.</p>';
  loading.classList.remove('hidden');
});

updatePhysics();
