// Original mascot drawings, one per design system.

const svg = (box, body, cls = 'turtle') => `<svg class="${cls}" viewBox="${box}" role="img" aria-label="Tyrtle mascot">${body}</svg>`;

const hex = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, i) => `${(cx + r * Math.cos((Math.PI / 3) * i)).toFixed(1)},${(cy + r * Math.sin((Math.PI / 3) * i) * 0.86).toFixed(1)}`).join(' ');

export const carapaceTurtle = () => svg('0 0 120 80', `
<g fill="#b7a36a"><path d="M24 58l-8 14h16l6-12zM82 58l6 14h15l-9-15zM16 52L3 57l15 3z"/><path d="M92 46c3-14 24-14 24-1 0 10-14 13-25 8z"/></g>
<circle cx="107" cy="42" r="2.6" fill="#22160f"/>
<path d="M12 58C14 22 36 8 56 8s42 14 44 50z" fill="#8a5a22"/>
<g fill="#e3a23a" stroke="#22160f" stroke-width="2"><polygon points="${hex(56, 28, 15)}"/><polygon points="${hex(34, 42, 13)}"/><polygon points="${hex(79, 42, 13)}"/><polygon points="${hex(56, 49, 11)}"/></g>
<rect x="10" y="55" width="92" height="7" rx="3.5" fill="#f0dcae"/>`);

export const sketchTurtle = () => svg('0 0 120 80', `
<g fill="none" stroke="#1f2f5c" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
<path d="M16 54C18 26 38 12 56 13s38 16 40 41c-26 6-54 6-80 0z"/><path d="M18 53c26 9 52 9 76 0"/>
<path d="M42 19l-8 16 10 15h24l10-15-8-16zM34 35L20 41M78 35l14 7M44 50l-5 8M68 50l5 8"/>
<path d="M95 50c2-13 20-15 22-3 1 9-11 12-21 8M28 59l-7 12h11l6-10M76 61l4 11h11l-6-13M16 54L4 60l15 1"/>
<circle cx="109" cy="45" r="1.4" fill="#1f2f5c"/>
<path d="M50 22l-6 10M56 22l-10 17M62 23L50 43M66 28L56 45" stroke-width=".8"/></g>`);

const PIXELS = [
  '.....kkkkkk.....', '...kkGgGGgGkk...', '..kGGgGGGGgGGk..', '.kGggggGGggggGk.', '.kGGgGGggGGgGGkkk',
  'kGGGgGGGGGGgGGkLLk', 'kggggggggggggggkLkk', 'kkkkkkkkkkkkkkkLLk', '.kLLk......kLLkkk.', '.kkkk......kkkk...',
];
export const pixelTurtle = (cls) => svg('0 0 19 10',
  PIXELS.flatMap((row, y) => [...row].map((ch, x) => ({ k: '#1c2a18', G: '#4f6b39', g: '#7c9559', L: '#a3b57e' }[ch]
    ? `<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${{ k: '#1c2a18', G: '#4f6b39', g: '#7c9559', L: '#a3b57e' }[ch]}"/>` : ''))).join(''), cls);

export const diverTurtle = () => svg('0 0 120 80', `
<g fill="#7fc4b0"><path d="M30 52C14 62 8 74 14 76s22-8 30-20zM74 54c4 14 14 24 20 21s-2-17-10-24zM18 42L4 44l13 7z"/><path d="M90 40c2-15 27-15 27 0 0 11-16 14-27 8z"/></g>
<ellipse cx="54" cy="40" rx="40" ry="24" fill="#2e8c86"/>
<g fill="none" stroke="#bfe8dc" stroke-width="1.8"><path d="M40 24h28l10 16-10 16H40L30 40zM40 24l-10-4M68 24l10-5M30 40H14M78 40h16M40 56l-8 6M68 56l8 6"/></g>
<rect x="99" y="31" width="17" height="11" rx="5.5" fill="#dff6ff" stroke="#ffcf33" stroke-width="3"/>
<g fill="none" stroke="#dff6ff" stroke-width="1.5"><circle cx="112" cy="18" r="3.5"/><circle cx="104" cy="8" r="2.2"/></g>`);

export const pondTurtle = (cls) => svg('0 0 120 88', `
<g fill="#8fce5a" stroke="#14463a" stroke-width="3"><ellipse cx="33" cy="70" rx="11" ry="9"/><ellipse cx="73" cy="70" rx="11" ry="9"/><circle cx="92" cy="40" r="22"/></g>
<path d="M10 64C10 30 30 16 50 16s38 16 38 48q-39 12-78 0z" fill="#2f9e63" stroke="#14463a" stroke-width="3"/>
<g fill="#ffcf5c" stroke="#14463a" stroke-width="2.5"><circle cx="48" cy="36" r="10"/><circle cx="30" cy="53" r="7"/><circle cx="67" cy="53" r="8"/></g>
<g fill="#14463a"><circle cx="90" cy="34" r="4"/><circle cx="104" cy="35" r="3.4"/></g><circle cx="91.4" cy="32.6" r="1.4" fill="#fff"/>
<path d="M90 48q8 7 16 0" fill="none" stroke="#14463a" stroke-width="3" stroke-linecap="round"/><circle cx="83" cy="46" r="4" fill="#ff8fa3"/>`, cls);
