// Analyst Octo: the site's AI mascot. An original octopus SOC analyst with a headset:
// one arm for each part of the security stack, two of them holding a shield and a magnifier.
// Pure SVG; moods, blinking, gaze and talking are driven by CSS (data-emotion, --kv-lx/ly, .kv-talking).
let n = 0;
const tag = Math.random().toString(36).slice(2, 6);
// Arms: [path, delay]. Each curls outward from under the head.
const arms = [
    ['M34 74c-10 6-18 14-22 26c-2 7 4 10 8 5', 0],
    ['M44 80c-6 10-10 20-10 30c0 6 6 7 8 2', -0.6],
    ['M55 83c-2 12-2 22 0 32c1 5 7 4 7-1', -1.2],
    ['M65 83c2 12 2 22 0 32c-1 5 5 6 7 1', -0.3],
    ['M76 80c6 10 10 20 10 30c0 6-6 7-8 2', -0.9],
    ['M86 74c10 6 18 14 22 26c2 7-4 10-8 5', -1.5],
];
/** Returns the mascot's SVG markup. `size` is the rendered width in px. */
export function botSvg(cls = '', size = 96) {
    const p = `mc${tag}${n++}`;
    const h = Math.round(size * 1.08);
    return `<svg class="bot octo ${cls}" viewBox="0 0 120 130" width="${size}" height="${h}" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="${p}h" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#fb7185"/><stop offset=".55" stop-color="#e11d48"/><stop offset="1" stop-color="#9f1239"/></radialGradient>
    <linearGradient id="${p}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e11d48"/><stop offset="1" stop-color="#be123c"/></linearGradient>
  </defs>
  <g class="bot-float">
    <g class="octo-arms" fill="none" stroke="url(#${p}a)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round">
      ${arms.map(([d, delay]) => `<path class="octo-arm" d="${d}" style="--d:${delay}s"/>`).join('')}
    </g>
    <g class="octo-suckers" fill="#fda4af" opacity=".75">
      <circle cx="20" cy="96" r="1.4"/><circle cx="36" cy="104" r="1.4"/><circle cx="56" cy="106" r="1.4"/><circle cx="64" cy="106" r="1.4"/><circle cx="84" cy="104" r="1.4"/><circle cx="100" cy="96" r="1.4"/>
    </g>
    <path class="bot-shield" d="M14 100l7 2.8v5c0 3.7-3 6.2-7 7.4-4-1.2-7-3.7-7-7.4v-5Z" fill="#fbbf24" stroke="#78350f" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M11 107.5l2.2 2.2 4-4" fill="none" stroke="#78350f" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="108" cy="104" r="5.5" fill="#0b1220" stroke="#e4e4e7" stroke-width="2"/>
    <path d="M112 108l5 5" stroke="#e4e4e7" stroke-width="2.6" stroke-linecap="round"/>
    <ellipse cx="60" cy="48" rx="37" ry="35" fill="url(#${p}h)"/>
    <path d="M36 26c7-7 17-10 26-9" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".45" fill="none"/>
    <circle cx="80" cy="30" r="3" fill="#fda4af" opacity=".6"/><circle cx="88" cy="38" r="2" fill="#fda4af" opacity=".6"/><circle cx="31" cy="36" r="2.2" fill="#fda4af" opacity=".5"/>
    <path class="bot-band" d="M22 48C20 4 100 4 98 48" fill="none" stroke="#18181b" stroke-width="5" stroke-linecap="round"/>
    <g class="bot-eyes">
      <g class="bot-eyes-open">
        <ellipse cx="46" cy="50" rx="10" ry="11" fill="#fff"/><ellipse cx="74" cy="50" rx="10" ry="11" fill="#fff"/>
        <rect x="43" y="45" width="7" height="11" rx="3.5" class="bot-eye"/>
        <rect x="71" y="45" width="7" height="11" rx="3.5" class="bot-eye"/>
        <circle cx="48.5" cy="47" r="1.6" fill="#fff"/><circle cx="76.5" cy="47" r="1.6" fill="#fff"/>
      </g>
      <g class="bot-eyes-happy" fill="none" stroke-width="3.6" stroke-linecap="round">
        <path d="M38 53q8-10 16 0" class="bot-eye-s"/><path d="M66 53q8-10 16 0" class="bot-eye-s"/>
      </g>
      <g class="bot-eyes-sleep" fill="none" stroke-width="3.2" stroke-linecap="round">
        <path d="M38 51q8 6 16 0" class="bot-eye-s"/><path d="M66 51q8 6 16 0" class="bot-eye-s"/>
      </g>
    </g>
    <path class="bot-tear" d="M52 59c-2 4-3.5 6.5-3.5 8.2a3.5 3.5 0 0 0 7 0c0-1.7-1.5-4.2-3.5-8.2Z" fill="#7dd3fc"/>
    <g class="bot-zzz" fill="#e4e4e7"><text x="88" y="22" class="bot-z">z</text><text x="98" y="12" class="bot-z">z</text><text x="108" y="4" class="bot-z">Z</text></g>
    <path class="bot-mouth" d="M53 68q7 5 14 0" fill="none" stroke-width="3" stroke-linecap="round"/>
    <g class="bot-talk">
      <rect x="51" y="66" width="3" height="5" rx="1.5"/><rect x="55.5" y="64.5" width="3" height="8" rx="1.5"/><rect x="60" y="65" width="3" height="7" rx="1.5"/><rect x="64.5" y="64" width="3" height="9" rx="1.5"/>
    </g>
    <ellipse class="bot-cheek" cx="35" cy="63" rx="5.5" ry="3"/><ellipse class="bot-cheek" cx="85" cy="63" rx="5.5" ry="3"/>
    <circle cx="22" cy="50" r="8.5" fill="#18181b"/><circle cx="98" cy="50" r="8.5" fill="#18181b"/>
    <circle cx="22" cy="50" r="3.2" fill="#f43f5e"/><circle cx="98" cy="50" r="3.2" fill="#f43f5e"/>
    <circle class="bot-signal" cx="98" cy="39.5" r="2.6"/>
    <path d="M20 58q2 14 22 13" fill="none" stroke="#18181b" stroke-width="3.2" stroke-linecap="round"/>
    <rect x="40" y="68" width="8" height="6" rx="3" fill="#18181b"/>
  </g>
</svg>`;
}
/** Just the face, for small spots such as the ask bar. */
export function octoHeadSvg(size = 26) {
    return `<svg class="octo-head" viewBox="0 0 48 44" width="${size}" height="${Math.round(size * 44 / 48)}" focusable="false"><ellipse cx="24" cy="24" rx="17.500" ry="16.500" fill="#f43f5e"/><path d="M5.500 25C5 1.500 43 1.500 42.500 25" fill="none" stroke="#a1a1aa" stroke-width="3" stroke-linecap="round"/><rect x="2" y="20" width="7" height="12" rx="3.500" fill="#d4d4d8"/><rect x="39" y="20" width="7" height="12" rx="3.500" fill="#d4d4d8"/><ellipse cx="17.500" cy="24" rx="4.600" ry="5.200" fill="#fff"/><ellipse cx="30.500" cy="24" rx="4.600" ry="5.200" fill="#fff"/><circle cx="18.300" cy="24.500" r="2.300" fill="#18181b"/><circle cx="31.300" cy="24.500" r="2.300" fill="#18181b"/><path d="M20.500 33q3.500 2.600 7 0" fill="none" stroke="#18181b" stroke-width="2" stroke-linecap="round"/></svg>`;
}
