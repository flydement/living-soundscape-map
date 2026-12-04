import { BUILTIN_PRESETS } from '../data/soundscapes';
import { startFocusOrbLoop } from '../components/visualizer';
import { showToast } from '../components/toast';
import { appStore } from '../store/state';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function renderFocusPage(root: HTMLElement): () => void {
  let selectedMode: 'focus' | 'sleep' = appStore.timer.mode || 'focus';

  root.innerHTML = `
    <div class="page-head-row">
      <div>
        <h2 class="page-title">专注与助眠声场室</h2>
        <p class="page-desc">屏蔽多余控件的极简呼吸空间。定时结束前 7 秒自动执行平滑淡出，不惊扰你的心流或浅眠。</p>
      </div>
      <div class="segmented-switch" role="group" aria-label="定时模式">
        <button id="mode-focus-btn" class="seg-btn ${selectedMode === 'focus' ? 'is-active' : ''}" type="button">🍅 番茄专注</button>
        <button id="mode-sleep-btn" class="seg-btn ${selectedMode === 'sleep' ? 'is-active' : ''}" type="button">🌙 助眠渐隐</button>
      </div>
    </div>

    <div class="surface-card focus-sanctuary">
      <div class="focus-orb-stage">
        <canvas id="focus-orb-canvas" width="260" height="260" aria-label="声场呼吸光环"></canvas>
        <div class="focus-clock-overlay">
          <div id="focus-clock-digits" class="focus-digits">00:00</div>
          <div id="focus-clock-state" class="focus-substate">选择时长开始计时</div>
        </div>
      </div>

      <div class="focus-presets-row" role="group" aria-label="快捷计时">
        <button class="timer-pill" data-mins="15" type="button">15 min</button>
        <button class="timer-pill" data-mins="25" type="button">25 min</button>
        <button class="timer-pill" data-mins="45" type="button">45 min</button>
        <button class="timer-pill" data-mins="60" type="button">60 min</button>
      </div>

      <form id="focus-custom-form" class="focus-custom-row">
        <label for="focus-custom-mins" class="sr-only">自定义分钟数</label>
        <input id="focus-custom-mins" class="studio-input" style="max-width:130px; text-align:center;" type="number" min="1" max="180" value="30" />
        <span class="mono-num">分钟</span>
        <button class="btn btn-primary btn-sm" type="submit">开始自定义计时</button>
        <button id="focus-stop-btn" class="btn btn-outline btn-sm" type="button" disabled>停止计时</button>
      </form>

      <div class="focus-quick-scenes">
        <span class="mono-tag">快速切换背景声景</span>
        <div id="focus-scene-chips" class="pill-group" style="justify-content:center;"></div>
      </div>
    </div>
  `;

  const orbCanvas = root.querySelector<HTMLCanvasElement>('#focus-orb-canvas')!;
  const digitsEl = root.querySelector<HTMLDivElement>('#focus-clock-digits')!;
  const stateEl = root.querySelector<HTMLDivElement>('#focus-clock-state')!;
  const stopBtn = root.querySelector<HTMLButtonElement>('#focus-stop-btn')!;
  const modeFocusBtn = root.querySelector<HTMLButtonElement>('#mode-focus-btn')!;
  const modeSleepBtn = root.querySelector<HTMLButtonElement>('#mode-sleep-btn')!;
  const sceneChipsEl = root.querySelector<HTMLDivElement>('#focus-scene-chips')!;

  const stopOrb = startFocusOrbLoop(orbCanvas);

  modeFocusBtn.addEventListener('click', () => {
    selectedMode = 'focus';
    modeFocusBtn.classList.add('is-active');
    modeSleepBtn.classList.remove('is-active');
    appStore.setWarmth(0.15);
  });

  modeSleepBtn.addEventListener('click', () => {
    selectedMode = 'sleep';
    modeSleepBtn.classList.add('is-active');
    modeFocusBtn.classList.remove('is-active');
    // 助眠模式自动开启柔和空间暖度低通滤镜
    appStore.setWarmth(0.62);
    showToast('已自动柔化高频（暖绒助眠滤镜 62%）🌙');
  });

  root.querySelectorAll<HTMLButtonElement>('[data-mins]').forEach((btn) => {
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

  stopBtn.addEventListener('click', () => appStore.cancelTimer(true));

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
    stopBtn.disabled = !t.running;

    if (t.fading) {
      stateEl.textContent = '结束前 7 秒 · 声景正在温柔淡出…';
    } else if (t.running) {
      stateEl.textContent =
        t.mode === 'sleep' ? '助眠声场运行中 · 安心闭眼' : '深度专注中 · 保持呼吸节奏';
    } else {
      const count = appStore.getActiveTracks().length;
      stateEl.textContent =
        count > 0 ? `${count} 轨播放中 · 选时长定时` : '选择下方时长开启声场定时';
    }

    sceneChipsEl.innerHTML = BUILTIN_PRESETS.map(
      (p) => `
      <button
        class="filter-pill ${appStore.activePresetId === p.id ? 'is-active' : ''}"
        data-quick-preset="${p.id}"
        type="button"
      >${p.name}</button>
    `
    ).join('');
  };

  sync();
  const unsub = appStore.subscribe(sync);
  return () => {
    stopOrb();
    unsub();
  };
}
