import archiveDeskImg from '../../assets/images/wwii_hub_archive_desk_1796582403721.jpg';
import trenchFortificationImg from '../../assets/images/wwii_trench_fortification_plate_1796582403546.jpg';
import pacificNavalFleetImg from '../../assets/images/wwii_pacific_naval_fleet_1796582405560.jpg';
import airfieldHangarImg from '../../assets/images/wwii_european_airfield_hangar_1796582404876.jpg';
import aftermathHallImg from '../../assets/images/wwii_aftermath_memorial_hall_1796582404829.jpg';
import { WwiiArchivalPlateId } from './types';

export const WWII_ARCHIVAL_PLATES: Record<
  WwiiArchivalPlateId,
  { src: string; caption: string; creditNote: string }
> = {
  'archive-desk': {
    src: archiveDeskImg,
    caption: 'Operational planning charts, dividers, and theatre intelligence dossiers (1939–1945).',
    creditNote: 'Chronos Curatorial Reconstruction Plate · Archival Cartography Desk',
  },
  'trench-coastal': {
    src: trenchFortificationImg,
    caption: 'Timber-revetted infantry trench and reinforced concrete coastal casemate under overcast skies.',
    creditNote: 'Chronos Architectural Reconstruction Plate · Coastal & Field Fortifications',
  },
  'pacific-fleet': {
    src: pacificNavalFleetImg,
    caption: 'Fast carrier task force steaming with cruiser and destroyer screens in open oceanic waters.',
    creditNote: 'Chronos Maritime Exhibition Plate · Carrier Aviation Era',
  },
  'airfield-hangar': {
    src: airfieldHangarImg,
    caption: 'Dispersal hangar maintenance bay showing elliptical-wing monoplane airframe inspection.',
    creditNote: 'Chronos Aviation Exhibition Plate · Airfield Logistics',
  },
  'aftermath-hall': {
    src: aftermathHallImg,
    caption: 'Postwar charter exhibition hall reflecting diplomacy, reconstruction, and remembrance.',
    creditNote: 'Chronos Memorial Exhibition Plate · 1945 Postwar Settlement',
  },
};

/**
 * Generates an offline-safe, high-contrast archival portrait medallion SVG data URI
 * for WWII historical figures so zero external image hosts can ever 404.
 */
export function buildWwiiFigurePortraitDataUri(
  monogram: string,
  subtitle: string,
  accentHex: string,
  bgHex: string
): string {
  const safeMono = monogram.replace(/[<>&"]/g, '');
  const safeSub = subtitle.replace(/[<>&"]/g, '').slice(0, 18);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
  <defs>
    <radialGradient id="g" cx="50%" cy="35%" r="70%">
      <stop offset="0%" stop-color="${accentHex}" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="${bgHex}" stop-opacity="1"/>
    </radialGradient>
  </defs>
  <rect width="240" height="240" fill="${bgHex}"/>
  <rect width="240" height="240" fill="url(#g)"/>
  <circle cx="120" cy="120" r="104" fill="none" stroke="${accentHex}" stroke-width="2" stroke-opacity="0.55"/>
  <circle cx="120" cy="120" r="95" fill="none" stroke="${accentHex}" stroke-width="1" stroke-dasharray="4 4" stroke-opacity="0.35"/>
  <path d="M88 182 C88 148, 152 148, 152 182" fill="${accentHex}" fill-opacity="0.16" stroke="${accentHex}" stroke-opacity="0.45" stroke-width="1.5"/>
  <circle cx="120" cy="84" r="24" fill="${accentHex}" fill-opacity="0.16" stroke="${accentHex}" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="120" y="132" text-anchor="middle" font-family="Georgia, serif" font-size="42" font-weight="700" fill="#f5efe4" letter-spacing="3">${safeMono}</text>
  <text x="120" y="206" text-anchor="middle" font-family="ui-monospace, monospace" font-size="11" fill="${accentHex}" letter-spacing="2">${safeSub}</text>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
