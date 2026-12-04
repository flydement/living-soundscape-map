import './styles/tokens.css';
import './styles/app.css';
import { mountGlobalDock } from './components/dock';
import { navigateTo, parseHashRoute } from './router';
import { appStore } from './store/state';
import { renderMapPage } from './pages/mapPage';
import { renderMixerPage } from './pages/mixerPage';
import { renderScenesPage } from './pages/scenesPage';
import { renderFocusPage } from './pages/focusPage';
import { renderCollectPage } from './pages/collectPage';
import type { RouteName } from './types';

let currentUnmount: (() => void) | null = null;

function renderCurrentRoute(): void {
  const { route, params } = parseHashRoute(window.location.hash);
  const outlet = document.getElementById('route-outlet');
  if (!outlet) return;

  if (currentUnmount) {
    currentUnmount();
    currentUnmount = null;
  }

  // Update top navigation active tab
  document.querySelectorAll<HTMLAnchorElement>('[data-route-link]').forEach((link) => {
    const isMatch = link.dataset.routeLink === route;
    link.classList.toggle('is-active', isMatch);
    link.setAttribute('aria-current', isMatch ? 'page' : 'false');
  });

  outlet.classList.remove('route-enter');
  void outlet.offsetWidth;
  outlet.classList.add('route-enter');

  switch (route) {
    case 'map':
      currentUnmount = renderMapPage(outlet);
      break;
    case 'mixer':
      currentUnmount = renderMixerPage(outlet, params);
      break;
    case 'scenes':
      currentUnmount = renderScenesPage(outlet);
      break;
    case 'focus':
      currentUnmount = renderFocusPage(outlet);
      break;
    case 'collect':
      currentUnmount = renderCollectPage(outlet, params);
      break;
  }

  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

function updateTopBadges(): void {
  const activeCount = appStore.getActiveTracks().length;
  const mixerBadge = document.getElementById('nav-mixer-badge');
  if (mixerBadge) {
    mixerBadge.textContent = String(activeCount);
    mixerBadge.hidden = activeCount === 0;
  }

  const themeBtn = document.getElementById('btn-theme-toggle');
  if (themeBtn) {
    themeBtn.textContent = appStore.theme === 'dark' ? '☀️' : '🌙';
    themeBtn.title = appStore.theme === 'dark' ? '切换至晨雾亮色主题' : '切换至夜幕暗色主题';
  }
}

async function bootstrap(): Promise<void> {
  await appStore.initAsync();

  const dockEl = document.getElementById('global-audio-dock');
  if (dockEl) mountGlobalDock(dockEl);

  appStore.subscribe(updateTopBadges);
  updateTopBadges();

  document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
    appStore.applyTheme(appStore.theme === 'dark' ? 'light' : 'dark');
  });

  window.addEventListener('hashchange', renderCurrentRoute);

  // 全局快捷键：Space 静音/启声，1-5 快速切换页面
  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      void appStore.toggleMuteOrStartDefault();
      return;
    }

    const numRoutes: Record<string, RouteName> = {
      '1': 'map',
      '2': 'mixer',
      '3': 'scenes',
      '4': 'focus',
      '5': 'collect',
    };
    if (numRoutes[e.key] && !e.metaKey && !e.ctrlKey && !e.altKey) {
      navigateTo(numRoutes[e.key]);
    }
  });

  if (!window.location.hash) {
    window.location.hash = '#/map';
  } else {
    renderCurrentRoute();
  }
}

void bootstrap();
