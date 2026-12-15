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
import type { RouteName, ThemeMode } from './types';

let currentUnmount: (() => void) | null = null;

const THEME_CYCLE: ThemeMode[] = ['light', 'dark', 'sleep'];
const THEME_META: Record<ThemeMode, { icon: string; title: string; color: string }> = {
  light: { icon: '☀️', title: '当前：晨雾亮色（点击切至夜幕暗色）', color: '#0f766e' },
  dark: { icon: '🌙', title: '当前：夜幕暗色（点击切至琥珀助眠护眼）', color: '#0b1117' },
  sleep: { icon: '🕯️', title: '当前：琥珀助眠护眼（点击切至晨雾亮色）', color: '#0c0907' },
};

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
  const meta = THEME_META[appStore.theme] || THEME_META.light;
  if (themeBtn) {
    themeBtn.textContent = meta.icon;
    themeBtn.title = meta.title;
    themeBtn.setAttribute('aria-label', meta.title);
  }
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.content = meta.color;
  }
}

async function bootstrap(): Promise<void> {
  await appStore.initAsync();

  const dockEl = document.getElementById('global-audio-dock');
  if (dockEl) mountGlobalDock(dockEl);

  appStore.subscribe(updateTopBadges);
  updateTopBadges();

  const cycleTheme = () => {
    const idx = THEME_CYCLE.indexOf(appStore.theme);
    const nextTheme = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
    appStore.applyTheme(nextTheme);
  };

  document.getElementById('btn-theme-toggle')?.addEventListener('click', cycleTheme);

  const shortcutModal = document.getElementById('shortcut-modal');
  const setShortcutModalOpen = (open: boolean) => {
    if (!shortcutModal) return;
    shortcutModal.hidden = !open;
  };
  document.getElementById('btn-shortcuts-help')?.addEventListener('click', () => {
    setShortcutModalOpen(Boolean(shortcutModal?.hidden));
  });
  document.getElementById('shortcut-modal-close')?.addEventListener('click', () => {
    setShortcutModalOpen(false);
  });
  shortcutModal?.addEventListener('click', (e) => {
    if (e.target === shortcutModal) setShortcutModalOpen(false);
  });

  window.addEventListener('hashchange', renderCurrentRoute);

  // 全局快捷键：Space 静音/启声，1-5 切页，T 切主题，D 动态呼吸，R 随机灵感，? 快捷键弹窗
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && shortcutModal && !shortcutModal.hidden) {
      setShortcutModalOpen(false);
      return;
    }

    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.defaultPrevented) return;
    if (e.code === 'Space') {
      if (tag === 'BUTTON' || e.repeat) return;
      e.preventDefault();
      void appStore.toggleMuteOrStartDefault();
      return;
    }

    if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
      e.preventDefault();
      setShortcutModalOpen(Boolean(shortcutModal?.hidden));
      return;
    }

    if (!e.metaKey && !e.ctrlKey && !e.altKey) {
      const lower = e.key.toLowerCase();
      if (lower === 't') {
        cycleTheme();
        return;
      }
      if (lower === 'd') {
        appStore.setOrganicDrift(!appStore.organicDrift);
        return;
      }
      if (lower === 'r') {
        void appStore.applyRandomInspirationMix();
        return;
      }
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

  // 注册离线 Service Worker（支持 PWA 安装与离线使用）
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    });
  }
}

void bootstrap();
