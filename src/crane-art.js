// Original pixel cargo-yard art. The only deliveries shown are actual outputs.
// SVG contains no language-specific labels; the surrounding UI supplies them.
const escape = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const numericDock = value => /^-?\d{1,3}$/.test(String(value));
const START_X = 56, FLOOR_Y = 142, LIFT_Y = 54, DURATION = 1.8;
// Sky, containers, crane frame, loading platform and warning bay, drawn to the coordinates below.
const yard = new URL('../assets/cargo-yard.webp?v=scene-1', import.meta.url).href;
const time = value => Number(value.toFixed(3));

function crate(value, match) {
  const label = String(value).length <= 4 ? escape(value) : '!';
  const [light, body, rib, dark] = match ? ['#bfe9ef', '#5fa9b8', '#3b7f92', '#1f4f63'] : ['#ffd9a8', '#e0975a', '#b06a38', '#6f3d22'];
  return `<g class="crane-container" data-match="${match}"><rect x="-11" y="0" width="22" height="10" fill="${body}"/><path d="M-11 9h22v1h-22M10 1h1v8h-1" fill="${dark}"/><path d="M-9 2h1v6h-1M8 2h1v6h-1" fill="${rib}"/><path d="M-11 0h22v1h-22M-11 1h1v8h-1" fill="${light}"/><rect x="-6" y="1" width="12" height="8" fill="#0d2430"/><path d="M-6 1h12v1h-12" fill="${rib}"/><text x="0" y="7.4" text-anchor="middle" fill="#fff3d2" font-size="6" font-family="monospace">${label}</text></g>`;
}

// Trolley under the beam; the cable below it is drawn separately so it can lengthen.
const trolley = x => `<rect x="${x - 6}" y="30" width="12" height="7" fill="#d9912f"/><path d="M${x - 6} 30h12v1h-12" fill="#ffe2a0"/><path d="M${x - 6} 36h12v1h-12M${x + 5} 31h1v5h-1" fill="#8a4f1c"/><path d="M${x - 4} 32h3v2h-3M${x + 1} 32h3v2h-3" fill="#2b2a2c"/>`;

function rig(x, y) {
  return `${trolley(x)}<path d="M${x} 37V${y - 5}h4v4h-4" fill="none" stroke="#f3cf86" stroke-width="2"/>`;
}

function motion(route, index) {
  const {x, y, value, match} = route, begin = time(index * DURATION);
  const times = '0;.18;.58;.72;.86;1';
  const positions = `${START_X} ${FLOOR_Y};${START_X} ${LIFT_Y};${x} ${LIFT_Y};${x} ${y};${x} ${y};${x} ${y}`;
  // One finite, non-looping lift/travel/lower cycle per emitted signal.
  return `<g class="crane-motion" visibility="hidden" data-output-index="${index}" data-signal="${escape(value)}" data-target-x="${x}" data-target-y="${y}">
    <set attributeName="visibility" to="visible" begin="${begin}s" dur="${DURATION}s"/>
    <g><animateTransform attributeName="transform" type="translate" values="${START_X} 0;${START_X} 0;${x} 0;${x} 0;${x} 0;${START_X} 0" keyTimes="${times}" begin="${begin}s" dur="${DURATION}s" fill="freeze"/>
      ${trolley(0)}
      <path d="M0 37V137h4v4h-4" fill="none" stroke="#f3cf86" stroke-width="2"><animate attributeName="d" values="M0 37V137h4v4h-4;M0 37V49h4v4h-4;M0 37V49h4v4h-4;M0 37V${y - 5}h4v4h-4;M0 37V49h4v4h-4;M0 37V49h4v4h-4" keyTimes="${times}" begin="${begin}s" dur="${DURATION}s" fill="freeze"/></path>
    </g>
    <g transform="translate(${START_X} ${FLOOR_Y})"><set attributeName="visibility" to="hidden" begin="${time(begin + DURATION * .72)}s" fill="freeze"/><animateTransform attributeName="transform" type="translate" values="${positions}" keyTimes="${times}" begin="${begin}s" dur="${DURATION}s" fill="freeze"/>${crate(value, match)}</g>
  </g>`;
}

/**
 * A batch uses one crane, sequentially lifting each real output. Distinct
 * integer signals get distinct numbered berths; invalid/overflow signals go
 * to the warning bay. Expected values never create a fictitious delivery.
 */
export function craneBatchArt(signals = [], expected = [], {idle = false, animate = false, waiting = false} = {}) {
  const actual = idle ? [] : signals.slice(0, 8).map(String);
  const wanted = expected.slice(0, 8).map(String);
  const docks = [...new Set([...wanted, ...actual].filter(numericDock))].slice(0, 8);
  const positions = new Map(docks.map((value, i) => [value, docks.length === 1 ? 226 : Math.round(100 + i * 174 / (docks.length - 1))]));
  const piles = new Map();
  const routes = actual.map((value, i) => {
    const x = positions.get(value) ?? 302, layer = piles.get(x) || 0;
    piles.set(x, layer + 1);
    return {value, x, y: FLOOR_Y - layer * 11, match: value === wanted[i]};
  });
  const state = idle ? 'idle' : waiting ? 'waiting' : !actual.length ? 'empty' : actual.length === wanted.length && routes.every(route => route.match) ? 'delivered' : 'mismatch';
  const active = animate && routes.length > 0;
  const dockArt = docks.map(value => {
    const x = positions.get(value);
    return `<g class="crane-dock" data-dock="${escape(value)}" data-dock-x="${x}" data-expected="${wanted.includes(value)}"><rect x="${x - 12}" y="154" width="24" height="7" fill="#4b6f73"/><path d="M${x - 12} 154h24v1h-24" fill="#b9cdbb"/><path d="M${x - 12} 160h24v1h-24M${x + 11} 155h1v5h-1" fill="#1d3a42"/><path d="M${x - 9} 157h4v2h-4m7-2h4v2h-4m7-2h4v2h-4" fill="#ffe2a0"/><text x="${x}" y="174" text-anchor="middle" fill="#dce5df" font-family="monospace" font-size="8">${escape(value)}</text></g>`;
  }).join('');
  const deliveries = routes.map((route, i) => `<g class="crane-delivery" data-output-index="${i}" data-signal="${escape(route.value)}" data-expected="${escape(wanted[i] ?? '')}" data-match="${route.match}" data-target-x="${route.x}" data-target-y="${route.y}" transform="translate(${route.x} ${route.y})" visibility="${active ? 'hidden' : 'visible'}">${active ? `<set attributeName="visibility" to="visible" begin="${time((i + .72) * DURATION)}s" fill="freeze"/>` : ''}${crate(route.value, route.match)}${route.match ? '' : '<path d="M-3 -5h6v2h-6M-1 -9h2v3h-2" fill="#f0cb82"/>'}</g>`).join('');
  const missing = !idle && (wanted.length > actual.length || waiting);
  const rest = `<g class="crane-rest" visibility="${active ? 'hidden' : 'visible'}">${active ? `<set attributeName="visibility" to="visible" begin="${time(routes.length * DURATION)}s" fill="freeze"/>` : ''}${rig(START_X, routes.length ? LIFT_Y : FLOOR_Y)}</g>`;
  return `<svg class="crane-yard${active ? ' crane-is-animated' : ''}" viewBox="0 0 320 180" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true" focusable="false" data-state="${state}" data-deliveries="${routes.length}">
    <image href="${yard}" width="320" height="180" style="image-rendering:auto"/>
    ${dockArt}
    <g class="crane-warning-bay"><text x="302" y="174" text-anchor="middle" fill="#e6c987" font-family="monospace" font-size="9">!</text></g>
    ${idle ? `<g transform="translate(${START_X} ${FLOOR_Y})" opacity=".45">${crate('—', true)}</g>` : ''}
    ${missing ? '<g class="crane-unfilled" fill="none" stroke="#e0c285" stroke-width="1" stroke-dasharray="2 2"><rect x="45" y="142" width="22" height="10"/></g>' : ''}
    ${deliveries}${rest}${active ? routes.map(motion).join('') : ''}
  </svg>`;
}

/** Single-output counterpart, useful for cards and small previews. */
export function craneArt(signal, expected, options = {}) {
  return craneBatchArt(signal === null || signal === undefined ? [] : [signal], expected === null || expected === undefined ? [] : [expected], options);
}
