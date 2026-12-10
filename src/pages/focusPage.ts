import { BINAURAL_META, BREATH_PATTERNS, BUILTIN_PRESETS } from '../data/soundscapes';
import { startFocusOrbLoop } from '../components/visualizer';
import { showToast } from '../components/toast';
import { appStore } from '../store/state';
import type { BinauralMode, BreathPatternId } from '../types';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const BINAURAL_MODES: BinauralMode[] = ['off', 'delta', 'theta', 'alpha', 'beta'];
const BREATH_IDS: BreathPatternId[] = ['4-4-6', '4-7-8', 'box'];
const FADE_OPTIONS = [7, 30, 60] as const;

export function renderFocusPage(root: HTMLElement): () => void {
  let selectedMode: 'focus' | 'sleep' = appStore.timer.mode || 'focus';
  let breathEnabled = false;
  let breathPattern: BreathPatternId = '4-4-6';
  let breathTimer = 0;
  let breathStartTs = 0;

  root.innerHTML = `
    <div class="page-head-row">
      <div>
        <h2 class="page-title">专注与助眠声场室</h2>
        <p class="page-desc">极简呼吸空间：集成双耳脑波、4-4-6 呼吸引导、琥珀低蓝光护眼与 7–60 秒温柔渐隐。</p>
      </div>
      <div class="page-head-actions">
        <span id="focus-today-stat" class="focus-today-stat mono-num">今日已沉淀 0 分钟</span>
        <div class="segmented-switch" role="group" aria-label="定时模式">
          <button id="mode-focus-btn" class="seg-btn ${selectedMode === 'focus' ? 'is-active' : ''}" type="button">🍅 番茄专注</button>
          <button id="mode-sleep-btn" class="seg-btn ${selectedMode === 'sleep' ? 'is-active' : ''}" type="button">🌙 助眠渐隐</button>
        </div>
      </div>
    </div>

    <div class="surface-card focus-sanctuary">
      <div class="focus-utility-row">
        <button id="focus-breath-btn" class="filter-pill" type="button">🫁 4-4-6 呼吸</button>
        <button id="focus-drift-btn" class="filter-pill" type="button">🌿 动态呼吸</button>
        <button id="focus-sleep-theme-btn" class="filter-pill" type="button">🕯️ 琥珀护眼</button>
        <button id="focus-chime-btn" class="filter-pill" type="button">🔔 结束提示</button>
        <button id="focus-wakelock-btn" class="filter-pill" type="button">☀️ 屏幕常亮</button>
        <button id="focus-fullscreen-btn" class="filter-pill" type="button">⛶ 沉浸全屏</button>
      </div>

      <div class="focus-orb-stage">
        <canvas id="focus-orb-canvas" width="260" height="260" aria-label="声场呼吸光环"></canvas>
        <div class="focus-clock-overlay">
          <div id="focus-clock-digits" class="focus-digits">00:00</div>
          <div id="focus-clock-state" class="focus-substate">选择时长开始计时</div>
        </div>
      </div>

      <div id="breath-guide-wrap" class="breath-guide-wrap" hidden>
        <div id="breath-guide-pill" class="breath-guide-pill">
          <span id="breath-phase-dot" class="status-led is-live"></span>
          <span id="breath-phase-text">缓缓吸气 Inhale · 4s</span>
        </div>
        <div id="breath-pattern-pills" class="pill-group" style="justify-content:center;" role="group" aria-label="呼吸节奏选择"></div>
      </div>

      <div class="focus-presets-row" role="group" aria-label="快捷计时">
        <button class="timer-pill" data-mins="15" type="button">15 min</button>
        <button class="timer-pill" data-mins="25" type="button">25 min</button>
        <button class="timer-pill" data-mins="45" type="button">45 min</button>
        <button class="timer-pill" data-mins="60" type="button">60 min</button>
      </div>

      <form id="focus-custom-form" class="focus-custom-row">
        <label for="focus-custom-mins" class="sr-only">自定义分钟数</label>
        <input id="focus-custom-mins" class="studio-input" style="max-width:120px; text-align:center;" type="number" min="1" max="180" value="30" />
        <span class="mono-num">分钟</span>
        <button class="btn btn-primary btn-sm" type="submit">开始自定义</button>
        <button id="focus-pause-btn" class="btn btn-soft btn-sm" type="button" disabled>⏸ 暂停</button>
        <button id="focus-stop-btn" class="btn btn-outline btn-sm" type="button" disabled>停止</button>
      </form>

      <div class="fade-select-row" role="group" aria-label="尾声渐隐时长">
        <span class="mono-tag">尾声渐隐时长</span>
        <div id="focus-fade-pills" class="pill-group" style="justify-content:center;"></div>
      </div>

      <div class="focus-quick-scenes">
        <span class="mono-tag">🎧 双耳脑波辅助（佩戴耳机效果最佳）</span>
        <div id="focus-binaural-chips" class="pill-group" style="justify-content:center;"></div>
      </div>

      <div class="focus-quick-scenes">
        <span class="mono-tag">快速切换背景声景</span>
        <div id="focus-scene-chips" class="pill-group" style="justify-content:center;"></div>
      </div>

      <div class="focus-quick-scenes focus-week-panel">
        <div class="focus-week-head">
          <span class="mono-tag">📊 近 7 日沉淀趋势</span>
          <span id="focus-week-total" class="mono-num">7日累计 0 分钟</span>
        </div>
        <div id="focus-week-chart" class="focus-week-chart" aria-label="近7日专注分钟柱状图"></div>
      </div>
    </div>
  `;

  const orbCanvas = root.querySelector<HTMLCanvasElement>('#focus-orb-canvas')!;
  const digitsEl = root.querySelector<HTMLDivElement>('#focus-clock-digits')!;
  const stateEl = root.querySelector<HTMLDivElement>('#focus-clock-state')!;
  const pauseBtn = root.querySelector<HTMLButtonElement>('#focus-pause-btn')!;
  const stopBtn = root.querySelector<HTMLButtonElement>('#focus-stop-btn')!;
  const modeFocusBtn = root.querySelector<HTMLButtonElement>('#mode-focus-btn')!;
  const modeSleepBtn = root.querySelector<HTMLButtonElement>('#mode-sleep-btn')!;
  const sceneChipsEl = root.querySelector<HTMLDivElement>('#focus-scene-chips')!;
  const binauralChipsEl = root.querySelector<HTMLDivElement>('#focus-binaural-chips')!;
  const fadePillsEl = root.querySelector<HTMLDivElement>('#focus-fade-pills')!;
  const todayStatEl = root.querySelector<HTMLSpanElement>('#focus-today-stat')!;
  const weekTotalEl = root.querySelector<HTMLSpanElement>('#focus-week-total')!;
  const weekChartEl = root.querySelector<HTMLDivElement>('#focus-week-chart')!;
  const breathBtn = root.querySelector<HTMLButtonElement>('#focus-breath-btn')!;
  const driftBtn = root.querySelector<HTMLButtonElement>('#focus-drift-btn')!;
  const sleepThemeBtn = root.querySelector<HTMLButtonElement>('#focus-sleep-theme-btn')!;
  const chimeBtn = root.querySelector<HTMLButtonElement>('#focus-chime-btn')!;
  const breathWrap = root.querySelector<HTMLDivElement>('#breath-guide-wrap')!;
  const breathPatternPills = root.querySelector<HTMLDivElement>('#breath-pattern-pills')!;
  const breathText = root.querySelector<HTMLSpanElement>('#breath-phase-text')!;
  const fullscreenBtn = root.querySelector<HTMLButtonElement>('#focus-fullscreen-btn')!;
  const wakeLockBtn = root.querySelector<HTMLButtonElement>('#focus-wakelock-btn')!;

  const stopOrb = startFocusOrbLoop(orbCanvas);

  // 屏幕常亮（Screen Wake Lock API）
  type WakeLockSentinelLike = { release: () => Promise<void> };
  const navWithWakeLock = navigator as Navigator & {
    wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
  };
  let wakeLockEnabled = false;
  let wakeLockSentinel: WakeLockSentinelLike | null = null;

  const acquireWakeLock = async (silent = false) => {
    if (!navWithWakeLock.wakeLock) {
      if (!silent) showToast('当前浏览器不支持屏幕常亮接口', 'error');
      wakeLockEnabled = false;
      wakeLockBtn.classList.remove('is-active');
      return;
    }
    try {
      wakeLockSentinel = await navWithWakeLock.wakeLock.request('screen');
      wakeLockBtn.classList.add('is-active');
      wakeLockBtn.textContent = '☀️ 屏幕常亮中';
      if (!silent) showToast('已开启屏幕常亮，专注计时不息屏 ☀️');
    } catch {
      wakeLockEnabled = false;
      wakeLockBtn.classList.remove('is-active');
      wakeLockBtn.textContent = '☀️ 屏幕常亮';
      if (!silent) showToast('屏幕常亮请求被系统拒绝', 'error');
    }
  };

  const releaseWakeLock = async (silent = false) => {
    if (wakeLockSentinel) {
      try {
        await wakeLockSentinel.release();
      } catch {
        // ignore
      }
      wakeLockSentinel = null;
    }
    wakeLockBtn.classList.remove('is-active');
    wakeLockBtn.textContent = '☀️ 屏幕常亮';
    if (!silent) showToast('已关闭屏幕常亮');
  };

  if (!navWithWakeLock.wakeLock) {
    wakeLockBtn.hidden = true;
  }

  wakeLockBtn.addEventListener('click', () => {
    wakeLockEnabled = !wakeLockEnabled;
    if (wakeLockEnabled) {
      void acquireWakeLock(false);
    } else {
      void releaseWakeLock(false);
    }
  });

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible' && wakeLockEnabled) {
      void acquireWakeLock(true);
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  // 多节奏呼吸引导（4-4-6 放松 / 4-7-8 助眠 / 4-4-4-4 箱式专注）
  const renderBreathPatterns = () => {
    breathPatternPills.innerHTML = BREATH_IDS.map(
      (id) => `
        <button
          class="filter-pill ${breathPattern === id ? 'is-active' : ''}"
          data-breath-pattern="${id}"
          type="button"
        >${BREATH_PATTERNS[id].short}</button>
      `
    ).join('');
  };

  const updateBreathPrompt = () => {
    const cfg = BREATH_PATTERNS[breathPattern];
    const cycleSec = cfg.phases.reduce((sum, p) => sum + p.seconds, 0);
    let elapsed = ((Date.now() - breathStartTs) / 1000) % cycleSec;
    for (const phase of cfg.phases) {
      if (elapsed < phase.seconds) {
        const rem = Math.max(1, Math.ceil(phase.seconds - elapsed));
        breathText.textContent = `${phase.name} · ${rem}s`;
        return;
      }
      elapsed -= phase.seconds;
    }
  };

  breathPatternPills.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-breath-pattern]');
    if (!btn) return;
    breathPattern = btn.dataset.breathPattern as BreathPatternId;
    breathStartTs = Date.now();
    renderBreathPatterns();
    updateBreathPrompt();
    showToast(`已切换呼吸节奏：${BREATH_PATTERNS[breathPattern].label} 🫁`);
  });

  breathBtn.addEventListener('click', () => {
    breathEnabled = !breathEnabled;
    breathBtn.classList.toggle('is-active', breathEnabled);
    breathWrap.hidden = !breathEnabled;
    if (breathEnabled) {
      breathStartTs = Date.now();
      renderBreathPatterns();
      updateBreathPrompt();
      breathTimer = window.setInterval(updateBreathPrompt, 200);
      showToast(`已开启 ${BREATH_PATTERNS[breathPattern].label} 呼吸节拍 🫁`);
    } else if (breathTimer) {
      window.clearInterval(breathTimer);
      breathTimer = 0;
    }
  });

  driftBtn.addEventListener('click', () => {
    appStore.setOrganicDrift(!appStore.organicDrift);
  });

  sleepThemeBtn.addEventListener('click', () => {
    appStore.applyTheme(appStore.theme === 'sleep' ? 'dark' : 'sleep');
  });

  chimeBtn.addEventListener('click', () => {
    appStore.setFocusChime(!appStore.focusChime);
  });

  let fallbackImmersive = false;

  const syncFullscreenBtn = () => {
    const isFs = Boolean(document.fullscreenElement) || fallbackImmersive;
    document.body.classList.toggle('is-immersive-focus', fallbackImmersive);
    fullscreenBtn.classList.toggle('is-active', isFs);
    fullscreenBtn.textContent = isFs ? '✕ 退出沉浸' : '⛶ 沉浸全屏';
  };

  fullscreenBtn.addEventListener('click', async () => {
    if (fallbackImmersive) {
      fallbackImmersive = false;
      syncFullscreenBtn();
      return;
    }
    try {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        fallbackImmersive = true;
        syncFullscreenBtn();
        showToast('已进入移动端沉浸专注模式 ✨');
      }
    } catch {
      fallbackImmersive = !fallbackImmersive;
      syncFullscreenBtn();
      showToast(fallbackImmersive ? '已进入沉浸专注模式 ✨' : '已退出沉浸模式');
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreenBtn);

  modeFocusBtn.addEventListener('click', () => {
    selectedMode = 'focus';
    modeFocusBtn.classList.add('is-active');
    modeSleepBtn.classList.remove('is-active');
    if (appStore.timer.running) {
      appStore.timer.mode = 'focus';
    }
    appStore.setWarmth(0.15);
    showToast('已切换至番茄专注模式（清澈通透声场）🍅');
  });

  modeSleepBtn.addEventListener('click', () => {
    selectedMode = 'sleep';
    modeSleepBtn.classList.add('is-active');
    modeFocusBtn.classList.remove('is-active');
    if (appStore.timer.running) {
      appStore.timer.mode = 'sleep';
    }
    appStore.setWarmth(0.62);
    appStore.setReverb(0.32);
    if (appStore.timerFadeSeconds < 30) {
      appStore.setTimerFadeSeconds(30);
    }
    showToast('已切至助眠模式（暖绒滤镜 62% · 30s 温柔渐隐）🌙');
  });

  const presetBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-mins]'));
  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      appStore.startTimer(Number(btn.dataset.mins), selectedMode);
    });
  });

  root.querySelector<HTMLFormElement>('#focus-custom-form')!.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = root.querySelector<HTMLInputElement>('#focus-custom-mins')!;
    const mins = Math.max(1, Math.min(180, Number(input.value) || 25));
    appStore.startTimer(mins, selectedMode);
  });

  pauseBtn.addEventListener('click', () => appStore.toggleTimerPause());
  stopBtn.addEventListener('click', () => appStore.cancelTimer(true));

  fadePillsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-fade-sec]');
    if (!btn) return;
    const sec = Number(btn.dataset.fadeSec);
    appStore.setTimerFadeSeconds(sec);
    showToast(`尾声渐隐时长已设为 ${sec} 秒`);
  });

  binauralChipsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-focus-binaural]');
    if (!btn) return;
    void appStore.setBinauralMode(btn.dataset.focusBinaural as BinauralMode);
  });

  sceneChipsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-quick-preset]');
    if (!btn) return;
    const preset = BUILTIN_PRESETS.find((p) => p.id === btn.dataset.quickPreset);
    if (preset) {
      void appStore.applyRecipe(preset);
      showToast(`已切换声景「${preset.name}」`);
    }
  });

  const sync = () => {
    const t = appStore.timer;
    digitsEl.textContent = t.running ? formatClock(t.remainingSeconds) : '00:00';
    pauseBtn.disabled = !t.running || t.fading;
    pauseBtn.textContent = t.paused ? '▶ 继续' : '⏸ 暂停';
    stopBtn.disabled = !t.running;
    const sessSuffix = appStore.focusSessionsToday > 0 ? ` · 完成 ${appStore.focusSessionsToday} 轮` : '';
    todayStatEl.textContent = `今日已沉淀 ${appStore.focusMinutesToday} 分钟${sessSuffix}`;

    const week = appStore.getLast7DaysFocusStats();
    const weekSum = week.reduce((s, d) => s + d.minutes, 0);
    const maxMin = Math.max(25, ...week.map((d) => d.minutes));
    weekTotalEl.textContent = `7日累计 ${weekSum} 分钟`;
    weekChartEl.innerHTML = week
      .map((d) => {
        const hPct = d.minutes > 0 ? Math.max(12, Math.round((d.minutes / maxMin) * 100)) : 6;
        return `
          <div class="week-bar-col ${d.isToday ? 'is-today' : ''}" title="${d.date}：${d.minutes} 分钟">
            <span class="week-bar-val mono-num">${d.minutes > 0 ? d.minutes : ''}</span>
            <div class="week-bar-track"><div class="week-bar-fill" style="height:${hPct}%"></div></div>
            <span class="week-bar-day">${d.label}</span>
          </div>
        `;
      })
      .join('');

    driftBtn.classList.toggle('is-active', appStore.organicDrift);
    sleepThemeBtn.classList.toggle('is-active', appStore.theme === 'sleep');
    chimeBtn.classList.toggle('is-active', appStore.focusChime);
    chimeBtn.textContent = appStore.focusChime ? '🔔 结束提示' : '🔕 静音收尾';

    presetBtns.forEach((btn) => {
      const mins = Number(btn.dataset.mins);
      btn.classList.toggle('is-active', t.running && t.totalSeconds === mins * 60);
    });

    if (t.fading) {
      stateEl.textContent = `尾声 ${t.fadeSeconds}s · 声景正在温柔淡出…`;
    } else if (t.paused) {
      stateEl.textContent = '计时已暂停 · 声景继续陪伴';
    } else if (t.running) {
      stateEl.textContent =
        t.mode === 'sleep' ? '助眠声场运行中 · 安心闭眼' : '深度专注中 · 保持呼吸节奏';
    } else {
      const count = appStore.getActiveTracks().length;
      stateEl.textContent =
        count > 0 ? `${count} 轨播放中 · 选时长定时` : '选择下方时长开启声场定时';
    }

    fadePillsEl.innerHTML = FADE_OPTIONS.map(
      (sec) => `
        <button
          class="filter-pill ${appStore.timerFadeSeconds === sec ? 'is-active' : ''}"
          data-fade-sec="${sec}"
          type="button"
        >${sec} 秒淡出</button>
      `
    ).join('');

    binauralChipsEl.innerHTML = BINAURAL_MODES.map(
      (mode) => `
        <button
          class="filter-pill ${appStore.binauralMode === mode ? 'is-active' : ''}"
          data-focus-binaural="${mode}"
          type="button"
        >${BINAURAL_META[mode].label}${mode !== 'off' ? ` (${BINAURAL_META[mode].hz})` : ''}</button>
      `
    ).join('');

    const targetTag = selectedMode === 'sleep' ? '助眠小憩' : '深度专注';
    const orderedPresets = [...BUILTIN_PRESETS].sort((a, b) => {
      const aFav = appStore.isFavoriteRecipe(a.id) ? 0 : 1;
      const bFav = appStore.isFavoriteRecipe(b.id) ? 0 : 1;
      if (aFav !== bFav) return aFav - bFav;
      const aMatch = a.tag === targetTag ? 0 : 1;
      const bMatch = b.tag === targetTag ? 0 : 1;
      return aMatch - bMatch;
    });

    sceneChipsEl.innerHTML = orderedPresets
      .map(
        (p) => `
      <button
        class="filter-pill ${appStore.activePresetId === p.id ? 'is-active' : ''}"
        data-quick-preset="${p.id}"
        type="button"
      >${appStore.isFavoriteRecipe(p.id) ? '★ ' : p.tag === '助眠小憩' ? '🌙 ' : ''}${p.name}</button>
    `
      )
      .join('');
  };

  sync();
  syncFullscreenBtn();
  const unsub = appStore.subscribe(sync);
  return () => {
    stopOrb();
    unsub();
    if (breathTimer) window.clearInterval(breathTimer);
    wakeLockEnabled = false;
    void releaseWakeLock(true);
    document.body.classList.remove('is-immersive-focus');
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    document.removeEventListener('fullscreenchange', syncFullscreenBtn);
  };
}
