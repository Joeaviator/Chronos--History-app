import { AppMode } from '../types';

export const LANDING_ROUTE = '/landing';
export const PASSPORT_CALLBACK_ROUTE = '/passport-login-success';

export const MODE_TO_ROUTE: Record<AppMode, string> = {
  home: '/dashboard',
  history: '/history',
  visualizer: '/visualizer',
  mission: '/missions',
  talk: '/comms',
  museum: '/museum',
  mythology: '/mythology',
  whatif: '/what-if',
  scholar: '/scholar',
  shop: '/shop',
  wwii: '/wwii',
};

export const MODE_TITLES: Record<AppMode, string> = {
  home: 'Dashboard — Chronos',
  history: 'Timeline — Chronos',
  visualizer: 'Time Visualizer — Chronos',
  mission: 'Missions — Chronos',
  talk: 'Comm-Link — Chronos',
  museum: 'Museum — Chronos',
  mythology: 'Mythology — Chronos',
  whatif: 'What-If Simulator — Chronos',
  scholar: 'ChronoLab 3D Studio PRO — Chronos',
  shop: 'Star Shop — Chronos',
  wwii: 'World War II (1939–1945) — Chronos',
};

const ROUTE_ALIASES: Record<string, AppMode> = {
  '/dashboard': 'home',
  '/home': 'home',
  '/history': 'history',
  '/timeline': 'history',
  '/visualizer': 'visualizer',
  '/atlas': 'visualizer',
  '/studio': 'visualizer',
  '/missions': 'mission',
  '/mission': 'mission',
  '/comms': 'talk',
  '/talk': 'talk',
  '/comm-link': 'talk',
  '/museum': 'museum',
  '/mythology': 'mythology',
  '/what-if': 'whatif',
  '/whatif': 'whatif',
  '/simulator': 'whatif',
  '/scholar': 'scholar',
  '/study': 'scholar',
  '/flashcards': 'scholar',
  '/quiz': 'scholar',
  '/shop': 'shop',
  '/store': 'shop',
  '/stars': 'shop',
  '/wwii': 'wwii',
  '/ww2': 'wwii',
  '/world-war-ii': 'wwii',
  '/world-war-2': 'wwii',
};

export function normalizePathname(pathname: string): string {
  const cleaned = pathname.trim().toLowerCase().replace(/\/+$/, '');
  return cleaned || '/';
}

export type ParsedRoute =
  | { kind: 'callback' }
  | { kind: 'landing' }
  | { kind: 'root' }
  | { kind: 'mode'; mode: AppMode; canonicalPath: string };

export function parseAppRoute(pathname: string, search = ''): ParsedRoute {
  const normalized = normalizePathname(pathname);
  const params = new URLSearchParams(search);

  if (normalized === PASSPORT_CALLBACK_ROUTE || params.has('auth_token')) {
    return { kind: 'callback' };
  }
  if (normalized === LANDING_ROUTE) {
    return { kind: 'landing' };
  }
  if (normalized === '/') {
    return { kind: 'root' };
  }

  const matchedMode = ROUTE_ALIASES[normalized];
  if (matchedMode) {
    return {
      kind: 'mode',
      mode: matchedMode,
      canonicalPath: MODE_TO_ROUTE[matchedMode],
    };
  }

  return { kind: 'root' };
}

export function navigateHistory(path: string, replace = false): void {
  if (typeof window === 'undefined') return;
  const current = normalizePathname(window.location.pathname);
  const target = normalizePathname(path);
  if (current === target && !window.location.search) return;

  if (replace) {
    window.history.replaceState({}, '', path);
  } else {
    window.history.pushState({}, '', path);
  }
}
