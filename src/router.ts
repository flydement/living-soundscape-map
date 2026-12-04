import type { RouteMatch, RouteName } from './types';

const VALID_ROUTES = new Set<RouteName>(['map', 'mixer', 'scenes', 'focus', 'collect']);

export function parseHashRoute(hash: string = window.location.hash): RouteMatch {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  const [rawPath, rawQuery = ''] = cleaned.split('?');
  const candidate = (rawPath || 'map').toLowerCase() as RouteName;
  const route: RouteName = VALID_ROUTES.has(candidate) ? candidate : 'map';
  return {
    route,
    params: new URLSearchParams(rawQuery),
  };
}

export function navigateTo(route: RouteName, params?: Record<string, string | number>): void {
  const query = new URLSearchParams();
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      query.set(k, String(v));
    });
  }
  const qs = query.toString();
  const nextHash = `#/${route}${qs ? `?${qs}` : ''}`;
  if (window.location.hash !== nextHash) {
    window.location.hash = nextHash;
  } else {
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  }
}

export function buildRouteUrl(route: RouteName, params?: Record<string, string>): string {
  const url = new URL(window.location.href);
  url.search = '';
  const qs = params ? new URLSearchParams(params).toString() : '';
  url.hash = `#/${route}${qs ? `?${qs}` : ''}`;
  return url.toString();
}
