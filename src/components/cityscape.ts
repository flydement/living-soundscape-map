import type { SoundscapeTrack } from '../types';

// A small paper-cut skyline above the field notes, lit by the local recording time.
export function cityscape(track: SoundscapeTrack): string {
  const hour = Number.parseInt(track.timeOfDay, 10);
  const night = hour >= 20 || hour < 5;
  const [sky, horizon, distant, near, ink] = night
    ? ['#183550', '#6ca6aa', '#42748a', '#24485f', '#102d40']
    : hour >= 17 || hour < 8
      ? ['#aa878e', '#ffda9a', '#c58369', '#854f54', '#432f42']
      : ['#75bec7', '#fff2c8', '#77a99f', '#367774', '#154450'];
  const rain = track.weather.includes('雨');
  const skyline = Array.from({ length: 22 }, (_, i) => {
    const h = 14 + (i * 37) % 43;
    return `<rect x="${i * 20}" y="${96 - h}" width="18" height="${h}"/>`;
  }).join('');
  return `<svg class="cityscape" viewBox="0 0 420 112" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x2="0" y2="1">
        <stop stop-color="${sky}"/><stop offset="1" stop-color="${horizon}"/>
      </linearGradient>
      <pattern id="drizzle" width="39" height="32" patternUnits="userSpaceOnUse">
        <path d="M6 3l-3 8M27 18l-4 11M37 7l-2 5" stroke="white" opacity=".33"/>
      </pattern>
    </defs>
    <path fill="url(#sky)" d="M0 0H420V112H0z"/>
    <circle cx="302" cy="32" r="26" fill="#fff7ce" opacity=".12"/>
    <circle cx="302" cy="32" r="15" fill="#fff7ce"/>
    <g fill="${distant}">${skyline}</g>
    <path fill="${near}" d="M0 60L51 41 94 62V78H122V66H160V87H220V64H253V76H275L307 52 338 71V48H420V112H0Z"/>
    <path stroke="#ffdd97" stroke-width="7" stroke-dasharray="5 5 4 13" d="M5 71H92M128 76H153M228 73H250M294 78H358"/>
    <g fill="${ink}">
      <path d="M0 76L62 53 129 79H118V112H0ZM146 112V95H196V112M238 112V88H309V112M322 112V66H309L380 37 439 62V112Z"/>
      <path d="M80 70V39H92V70M344 60V27H354V60"/>
    </g>
    <path stroke="#ffcb79" stroke-width="15" stroke-dasharray="8 3 8 15" d="M18 90H103M342 83H401"/>
    <path fill="none" stroke="${ink}" stroke-width="2" d="M0 9Q120 57 208 24Q300 68 420 11M0 18Q120 60 208 29Q300 79 420 20M208 17V112M191 24H225M197 30H219"/>
    ${rain ? '<rect width="420" height="112" fill="url(#drizzle)"/>' : ''}
  </svg>`;
}
