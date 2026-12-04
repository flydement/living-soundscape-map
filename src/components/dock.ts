import { navigateTo } from '../router';
import { appStore } from '../store/state';

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * 全局底部常驻播放坞（跨路由无缝保持声景运行）
 */
export function mountGlobalDock(container: HTMLElement): () => void {
  container.innerHTML = `
    <div class="dock-inner">
      <div class="dock-left">
        <button id="dock-play-btn" class="dock-play-btn" type="button" title="播放 / 静音 (快捷键 Space)" aria-label="播放或静音">
          <span id="dock-play-icon">▶</span>
        </button>
        <div class="dock-status-meta">
          <div class="dock-status-row">
            <span id="dock-led" class="status-led"></span>
            <strong id="dock-title" class="dock-title">声场待机中</strong>
          </div>
          <div id="dock-active-pills" class="dock-pills">点选地图地标或按 Space 一键启声</div>
        </div>
      </div>

      <div class="dock-right">
        <button id="dock-timer-pill" class="dock-timer-pill" type="button" hidden title="前往专注与助眠计时">
          ⏱ <span id="dock-timer-text">00:00</span>
        </button>
        <div class="dock-vol-wrap">
          <label for="dock-vol-slider" class="sr-only">主输出音量</label>
          <span class="dock-vol-icon" aria-hidden="true">🔊</span>
          <input id="dock-vol-slider" class="studio-slider" type="range" min="0" max="100" value="80" />
          <span id="dock-vol-readout" class="mono-num">80%</span>
        </div>
        <button id="dock-mixer-btn" class="btn btn-soft btn-sm" type="button">🎚️ 精调</button>
        <button id="dock-clear-btn" class="btn btn-ghost btn-sm" type="button" title="清空所有声轨">清空</button>
      </div>
    </div>
  `;

  const playBtn = container.querySelector<HTMLButtonElement>('#dock-play-btn')!;
  const playIcon = container.querySelector<HTMLSpanElement>('#dock-play-icon')!;
  const led = container.querySelector<HTMLSpanElement>('#dock-led')!;
  const titleEl = container.querySelector<HTMLElement>('#dock-title')!;
  const pillsEl = container.querySelector<HTMLDivElement>('#dock-active-pills')!;
  const volSlider = container.querySelector<HTMLInputElement>('#dock-vol-slider')!;
  const volReadout = container.querySelector<HTMLSpanElement>('#dock-vol-readout')!;
  const timerPill = container.querySelector<HTMLButtonElement>('#dock-timer-pill')!;
  const timerText = container.querySelector<HTMLSpanElement>('#dock-timer-text')!;
  const mixerBtn = container.querySelector<HTMLButtonElement>('#dock-mixer-btn')!;
  const clearBtn = container.querySelector<HTMLButtonElement>('#dock-clear-btn')!;

  playBtn.addEventListener('click', () => {
    void appStore.toggleMuteOrStartDefault();
  });
  volSlider.addEventListener('input', () => {
    appStore.setMasterVolume(Number(volSlider.value) / 100);
  });
  timerPill.addEventListener('click', () => navigateTo('focus'));
  mixerBtn.addEventListener('click', () => navigateTo('mixer'));
  clearBtn.addEventListener('click', () => appStore.clearAllTracks());

  const sync = () => {
    const active = appStore.getActiveTracks();
    const isPlaying = active.length > 0 && !appStore.isMuted;

    led.classList.toggle('is-live', isPlaying);
    playBtn.classList.toggle('is-live', isPlaying);
    playIcon.textContent = isPlaying ? '❚❚' : '▶';

    if (active.length === 0) {
      titleEl.textContent = '声场待机中';
      pillsEl.textContent = '点选地图地标、场景配方或按 Space 一键启声';
    } else if (appStore.isMuted) {
      titleEl.textContent = `已静音 · ${active.length} 轨待命`;
      pillsEl.textContent = active.map((t) => t.shortName).join(' · ');
    } else {
      titleEl.textContent = `正在混音 · ${active.length} 轨运行`;
      pillsEl.textContent = active.map((t) => t.shortName).join(' · ');
    }

    const volPct = Math.round(appStore.masterVolume * 100);
    volSlider.value = String(volPct);
    volReadout.textContent = `${volPct}%`;
    clearBtn.disabled = active.length === 0;

    if (appStore.timer.running) {
      timerPill.hidden = false;
      timerText.textContent = appStore.timer.fading
        ? '淡出中…'
        : formatClock(appStore.timer.remainingSeconds);
    } else {
      timerPill.hidden = true;
    }
  };

  sync();
  return appStore.subscribe(sync);
}
