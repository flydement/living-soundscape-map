import { ACOUSTIC_PRESETS, BINAURAL_META, BUILTIN_TRACKS, CATEGORY_META, TRACK_ICONS } from '../data/soundscapes';
import { buildRouteUrl, navigateTo } from '../router';
import { startOscilloscopeLoop } from '../components/visualizer';
import { downloadPostcardPng } from '../components/postcard';
import { showToast } from '../components/toast';
import { appStore } from '../store/state';
import type { AcousticPresetId, BinauralMode } from '../types';

function esc(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatPan(pan: number): string {
  if (Math.abs(pan) < 0.08) return 'C';
  const pct = Math.round(Math.abs(pan) * 100);
  return pan < 0 ? `L${pct}` : `R${pct}`;
}

const BINAURAL_MODES: BinauralMode[] = ['off', 'delta', 'theta', 'alpha', 'beta'];
const ACOUSTIC_IDS: AcousticPresetId[] = ['studio', 'cozy', 'sleep', 'hall'];

export function renderMixerPage(root: HTMLElement, params: URLSearchParams): () => void {
  let activeOnly = false;
  let searchQuery = '';
  let recTimerId = 0;
  let recStartTs = 0;

  const sharedMix = params.get('mix');
  if (sharedMix) {
    void appStore.applyMixFromParam(sharedMix).then((ok) => {
      if (ok) showToast('已加载分享的专属声景混音配方 ✨', 'success');
    });
  }

  root.innerHTML = `
    <div class="page-head-row">
      <div>
        <h2 class="page-title">多轨声学混音台</h2>
        <p class="page-desc">实时调节 ${BUILTIN_TRACKS.length} 组程序化声景与自定义录音的音量、立体声像、空间均衡、双耳脑波，并支持一键录制离线混音下载。</p>
      </div>
      <div class="page-head-actions">
        <button id="mixer-record-btn" class="btn btn-outline btn-sm" type="button" title="实时录制当前混音输出并下载音频">⏺️ 录制导出</button>
        <button id="mixer-random-btn" class="btn btn-outline btn-sm" type="button">🎲 随机灵感</button>
        <button id="mixer-postcard-btn" class="btn btn-outline btn-sm" type="button">🖼️ 存明信片</button>
        <button id="mixer-share-btn" class="btn btn-soft btn-sm" type="button">🔗 复制链接</button>
        <button id="mixer-save-open" class="btn btn-primary btn-sm" type="button">＋ 保存配方</button>
      </div>
    </div>

    <!-- 保存配方抽屉 -->
    <form id="mixer-save-form" class="surface-card inline-save-bar" hidden>
      <input id="mixer-recipe-name" class="studio-input" type="text" placeholder="给这套混音起个名字，如：雨夜写代码..." maxlength="24" required />
      <input id="mixer-recipe-tag" class="studio-input" style="max-width:160px;" type="text" placeholder="标签（如：专注）" maxlength="10" />
      <button class="btn btn-primary btn-sm" type="submit">确认保存</button>
      <button id="mixer-save-cancel" class="btn btn-ghost btn-sm" type="button">取消</button>
    </form>

    <!-- 实时示波器与主控总线 -->
    <section class="surface-card monitor-deck" aria-label="实时声场监控与主控总线">
      <div class="monitor-top">
        <div class="monitor-meta">
          <span class="mono-tag">LIVE ANALYSER · 60FPS</span>
          <span id="mixer-db-readout" class="mono-num db-pill">-∞ dB</span>
          <span id="mixer-active-count" class="mono-num">0 轨运行</span>
        </div>
        <div class="monitor-tools">
          <button id="mixer-drift-btn" class="filter-pill" type="button" title="让激活声轨的音量与声像随时间自然起伏">🌿 动态呼吸</button>
          <button id="mixer-active-only-btn" class="filter-pill" type="button">仅看运行中</button>
          <div class="segmented-switch" role="group" aria-label="示波模式">
            <button id="viz-wave-btn" class="seg-btn is-active" type="button">波形 Wave</button>
            <button id="viz-spec-btn" class="seg-btn" type="button">频谱 Spec</button>
            <button id="viz-radial-btn" class="seg-btn" type="button">星环 Radial</button>
          </div>
        </div>
      </div>

      <div class="scope-frame">
        <canvas id="mixer-scope-canvas" class="scope-canvas"></canvas>
      </div>

      <div class="acoustic-preset-bar">
        <span class="mono-tag">🎛️ 空间声学 EQ</span>
        <div id="mixer-acoustic-pills" class="pill-group" role="group" aria-label="空间声学场景预设"></div>
      </div>

      <div class="master-bus-grid master-bus-grid-4">
        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-master-vol">主输出电平 Master</label>
            <span id="mixer-master-val" class="mono-num">80%</span>
          </div>
          <input id="mixer-master-vol" class="studio-slider" type="range" min="0" max="100" value="80" />
        </div>

        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-bass">低频厚度 Bass</label>
            <span id="mixer-bass-val" class="mono-num">0 dB</span>
          </div>
          <input id="mixer-bass" class="studio-slider" type="range" min="-60" max="60" step="5" value="0" />
        </div>

        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-warmth">空间暖度 Warmth</label>
            <span id="mixer-warmth-val" class="mono-num">通透</span>
          </div>
          <input id="mixer-warmth" class="studio-slider" type="range" min="0" max="100" value="0" />
        </div>

        <div class="bus-control">
          <div class="bus-label-row">
            <label for="mixer-reverb">空间混响 Reverb</label>
            <span id="mixer-reverb-val" class="mono-num">微润 18%</span>
          </div>
          <input id="mixer-reverb" class="studio-slider" type="range" min="0" max="100" value="18" />
        </div>

        <!-- 双耳脑波助眠/专注副引擎 -->
        <div class="binaural-deck-bar">
          <div class="binaural-head">
            <span class="mono-tag">🎧 双耳脑波 BINAURAL</span>
            <span id="mixer-binaural-desc" class="mono-num">仅播放环境声景</span>
          </div>
          <div id="mixer-binaural-pills" class="pill-group" role="group" aria-label="双耳脑波模式"></div>
          <div id="mixer-binaural-vol-wrap" class="binaural-vol-row" hidden>
            <label for="mixer-binaural-vol" class="fader-tag">脑波电平</label>
            <input id="mixer-binaural-vol" class="studio-slider" type="range" min="5" max="100" value="22" />
            <span id="mixer-binaural-vol-val" class="mono-num">22%</span>
          </div>
        </div>

        <div class="bus-actions">
          <button id="mixer-balance-btn" class="btn btn-outline btn-sm" type="button">⚖️ 均衡电平</button>
          <button id="mixer-center-pan-btn" class="btn btn-outline btn-sm" type="button">🎯 声像归中</button>
          <button id="mixer-mute-btn" class="btn btn-outline btn-sm" type="button">🔇 静音 / 恢复</button>
          <button id="mixer-clear-btn" class="btn btn-ghost btn-sm" type="button">清空全轨</button>
          <button id="mixer-focus-btn" class="btn btn-soft btn-sm" type="button">⏱️ 专注定时</button>
        </div>
      </div>
    </section>

    <!-- 分类筛选与搜索栏 -->
    <div class="mixer-toolbar-row">
      <div id="mixer-cat-bar" class="mixer-filter-bar pill-group" role="group" aria-label="按类别筛选声轨"></div>
      <input id="mixer-search" class="studio-input inline-search-input" type="search" placeholder="搜索声景名称、地点或天气…" aria-label="搜索声轨" />
    </div>

    <!-- 多轨推子矩阵 -->
    <section class="mixer-channels-grid" id="mixer-channels-grid" aria-label="多轨声景推子列表"></section>
  `;

  const canvas = root.querySelector<HTMLCanvasElement>('#mixer-scope-canvas')!;
  const dbEl = root.querySelector<HTMLSpanElement>('#mixer-db-readout')!;
  const activeCountEl = root.querySelector<HTMLSpanElement>('#mixer-active-count')!;
  const driftBtn = root.querySelector<HTMLButtonElement>('#mixer-drift-btn')!;
  const activeOnlyBtn = root.querySelector<HTMLButtonElement>('#mixer-active-only-btn')!;
  const waveBtn = root.querySelector<HTMLButtonElement>('#viz-wave-btn')!;
  const specBtn = root.querySelector<HTMLButtonElement>('#viz-spec-btn')!;
  const radialBtn = root.querySelector<HTMLButtonElement>('#viz-radial-btn')!;
  const recordBtn = root.querySelector<HTMLButtonElement>('#mixer-record-btn')!;
  const acousticPillsEl = root.querySelector<HTMLDivElement>('#mixer-acoustic-pills')!;
  const masterSlider = root.querySelector<HTMLInputElement>('#mixer-master-vol')!;
  const masterVal = root.querySelector<HTMLSpanElement>('#mixer-master-val')!;
  const bassSlider = root.querySelector<HTMLInputElement>('#mixer-bass')!;
  const bassVal = root.querySelector<HTMLSpanElement>('#mixer-bass-val')!;
  const warmthSlider = root.querySelector<HTMLInputElement>('#mixer-warmth')!;
  const warmthVal = root.querySelector<HTMLSpanElement>('#mixer-warmth-val')!;
  const reverbSlider = root.querySelector<HTMLInputElement>('#mixer-reverb')!;
  const reverbVal = root.querySelector<HTMLSpanElement>('#mixer-reverb-val')!;
  const binauralPillsEl = root.querySelector<HTMLDivElement>('#mixer-binaural-pills')!;
  const binauralDescEl = root.querySelector<HTMLSpanElement>('#mixer-binaural-desc')!;
  const binauralVolWrap = root.querySelector<HTMLDivElement>('#mixer-binaural-vol-wrap')!;
  const binauralVolSlider = root.querySelector<HTMLInputElement>('#mixer-binaural-vol')!;
  const binauralVolVal = root.querySelector<HTMLSpanElement>('#mixer-binaural-vol-val')!;
  const channelsGrid = root.querySelector<HTMLElement>('#mixer-channels-grid')!;
  const catBarEl = root.querySelector<HTMLDivElement>('#mixer-cat-bar')!;
  const searchInput = root.querySelector<HTMLInputElement>('#mixer-search')!;
  const saveForm = root.querySelector<HTMLFormElement>('#mixer-save-form')!;
  let categoryFilter: 'all' | 'nature' | 'city' | 'indoor' | 'custom' = 'all';

  const stopVisualizer = startOscilloscopeLoop(canvas, (dbText) => {
    dbEl.textContent = dbText;
  });

  const updateRecordBtnLabel = () => {
    if (!appStore.engine.isRecordingMix()) {
      recordBtn.className = 'btn btn-outline btn-sm';
      recordBtn.textContent = '⏺️ 录制导出';
      return;
    }
    const sec = Math.max(0, Math.floor((Date.now() - recStartTs) / 1000));
    const mm = String(Math.floor(sec / 60)).padStart(2, '0');
    const ss = String(sec % 60).padStart(2, '0');
    recordBtn.className = 'btn btn-accent-live btn-sm';
    recordBtn.textContent = `⏹ 停止下载 ${mm}:${ss}`;
  };

  recordBtn.addEventListener('click', async () => {
    if (appStore.engine.isRecordingMix()) {
      if (recTimerId) window.clearInterval(recTimerId);
      recTimerId = 0;
      const blob = await appStore.engine.stopMixRecording();
      updateRecordBtnLabel();
      if (blob && blob.size > 0) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `角落留声机混音-${new Date().toISOString().slice(0, 10)}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('🎧 离线声景混音已录制并开始下载', 'success');
      } else {
        showToast('未捕获到有效音频数据', 'error');
      }
      return;
    }
    if (appStore.getActiveTracks().length === 0) {
      showToast('请先开启至少 1 条声轨再开始录制导出', 'error');
      return;
    }
    try {
      await appStore.engine.startMixRecording();
      recStartTs = Date.now();
      updateRecordBtnLabel();
      recTimerId = window.setInterval(updateRecordBtnLabel, 500);
      showToast('⏺️ 正在实时录制当前多轨混音，再次点击即可停止下载', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : '录制启动失败', 'error');
    }
  });

  acousticPillsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-acoustic]');
    if (!btn) return;
    appStore.applyAcousticPreset(btn.dataset.acoustic as AcousticPresetId);
  });

  waveBtn.addEventListener('click', () => appStore.setVizMode('wave'));
  specBtn.addEventListener('click', () => appStore.setVizMode('spectrum'));
  radialBtn.addEventListener('click', () => appStore.setVizMode('radial'));
  driftBtn.addEventListener('click', () => appStore.setOrganicDrift(!appStore.organicDrift));

  masterSlider.addEventListener('input', () => {
    appStore.setMasterVolume(Number(masterSlider.value) / 100);
  });
  bassSlider.addEventListener('input', () => {
    appStore.setBassBoost(Number(bassSlider.value) / 10);
  });
  warmthSlider.addEventListener('input', () => {
    appStore.setWarmth(Number(warmthSlider.value) / 100);
  });
  reverbSlider.addEventListener('input', () => {
    appStore.setReverb(Number(reverbSlider.value) / 100);
  });
  binauralVolSlider.addEventListener('input', () => {
    appStore.setBinauralVolume(Number(binauralVolSlider.value) / 100);
  });

  binauralPillsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-binaural]');
    if (!btn) return;
    void appStore.setBinauralMode(btn.dataset.binaural as BinauralMode);
  });

  root.querySelector('#mixer-balance-btn')!.addEventListener('click', () => {
    void appStore.balanceActiveLevels();
  });
  root.querySelector('#mixer-center-pan-btn')!.addEventListener('click', () => {
    appStore.resetAllPans();
  });

  root.querySelector('#mixer-random-btn')!.addEventListener('click', () => {
    void appStore.applyRandomInspirationMix();
  });

  root.querySelector('#mixer-postcard-btn')!.addEventListener('click', () => {
    const active = appStore.getActiveTracks();
    if (active.length === 0) {
      showToast('请先开启至少 1 条声轨再生成混音明信片', 'error');
      return;
    }
    const primary = active[0];
    downloadPostcardPng({
      title: active.length === 1 ? primary.name : `${primary.shortName} · 多轨私享混音`,
      subtitle: `${active.length} 轨立体声场 · 混响 ${Math.round(appStore.reverb * 100)}%`,
      coords: 'LIVE MIX STUDIO · 60FPS',
      quote: primary.story,
      badge: '多轨混音配方',
      tracks: active.map((t) => ({
        name: t.shortName,
        volumePct: Math.round(appStore.getTrackState(t.id).volume * 100),
      })),
      theme: appStore.theme,
    });
    showToast('🖼️ 已生成并下载当前混音明信片 PNG', 'success');
  });

  root.querySelector('#mixer-mute-btn')!.addEventListener('click', () => {
    void appStore.toggleMuteOrStartDefault();
  });
  root.querySelector('#mixer-clear-btn')!.addEventListener('click', () => appStore.clearAllTracks());
  root.querySelector('#mixer-focus-btn')!.addEventListener('click', () => navigateTo('focus'));

  root.querySelector('#mixer-share-btn')!.addEventListener('click', async () => {
    const encoded = appStore.encodeCurrentMixParam();
    if (!encoded) {
      showToast('请先开启至少 1 条声轨再生成分享链接', 'error');
      return;
    }
    const url = buildRouteUrl('mixer', { mix: encoded });
    try {
      await navigator.clipboard.writeText(url);
      showToast('已复制当前混音直达链接，发给好友点开即听 🔗', 'success');
    } catch {
      showToast(url);
    }
  });

  root.querySelector('#mixer-save-open')!.addEventListener('click', () => {
    saveForm.hidden = !saveForm.hidden;
    if (!saveForm.hidden) {
      root.querySelector<HTMLInputElement>('#mixer-recipe-name')!.focus();
    }
  });
  root.querySelector('#mixer-save-cancel')!.addEventListener('click', () => {
    saveForm.hidden = true;
  });
  saveForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const nameInput = root.querySelector<HTMLInputElement>('#mixer-recipe-name')!;
    const tagInput = root.querySelector<HTMLInputElement>('#mixer-recipe-tag')!;
    const saved = appStore.saveCurrentMixAsRecipe(nameInput.value, tagInput.value);
    if (saved) {
      saveForm.reset();
      saveForm.hidden = true;
    }
  });

  let renderedTrackKey = '';

  const renderChannels = () => {
    const tracks = appStore.getAllTracks();
    const active = appStore.getActiveTracks();
    activeCountEl.textContent = `${active.length} / ${tracks.length} 轨运行`;
    activeOnlyBtn.classList.toggle('is-active', activeOnly);
    driftBtn.classList.toggle('is-active', appStore.organicDrift);

    waveBtn.classList.toggle('is-active', appStore.vizMode === 'wave');
    specBtn.classList.toggle('is-active', appStore.vizMode === 'spectrum');
    radialBtn.classList.toggle('is-active', appStore.vizMode === 'radial');

    acousticPillsEl.innerHTML = ACOUSTIC_IDS.map((id) => {
      const meta = ACOUSTIC_PRESETS[id];
      return `
        <button
          class="filter-pill ${appStore.activeAcousticPreset === id ? 'is-active' : ''}"
          data-acoustic="${id}"
          type="button"
          title="${meta.desc}"
        >${meta.icon} ${meta.label}</button>
      `;
    }).join('');

    const mPct = Math.round(appStore.masterVolume * 100);
    if (document.activeElement !== masterSlider) masterSlider.value = String(mPct);
    masterVal.textContent = `${mPct}%`;

    const bDb = appStore.bassBoost;
    if (document.activeElement !== bassSlider) bassSlider.value = String(Math.round(bDb * 10));
    bassVal.textContent = bDb === 0 ? '0 dB' : `${bDb > 0 ? '+' : ''}${bDb.toFixed(1)} dB`;

    const wPct = Math.round(appStore.warmth * 100);
    if (document.activeElement !== warmthSlider) warmthSlider.value = String(wPct);
    warmthVal.textContent = wPct < 15 ? '通透' : wPct < 60 ? `柔和 ${wPct}%` : `暖绒助眠 ${wPct}%`;

    const rPct = Math.round(appStore.reverb * 100);
    if (document.activeElement !== reverbSlider) reverbSlider.value = String(rPct);
    reverbVal.textContent = rPct < 6 ? '干声' : rPct < 45 ? `微润 ${rPct}%` : `大厅回响 ${rPct}%`;

    binauralPillsEl.innerHTML = BINAURAL_MODES.map(
      (mode) => `
        <button
          class="filter-pill ${appStore.binauralMode === mode ? 'is-active' : ''}"
          data-binaural="${mode}"
          type="button"
        >${BINAURAL_META[mode].label}</button>
      `
    ).join('');
    binauralDescEl.textContent = BINAURAL_META[appStore.binauralMode].desc;
    binauralVolWrap.hidden = appStore.binauralMode === 'off';
    const bPct = Math.round(appStore.binauralVolume * 100);
    if (document.activeElement !== binauralVolSlider) binauralVolSlider.value = String(bPct);
    binauralVolVal.textContent = `${bPct}%`;

    const cats: Array<'all' | 'nature' | 'city' | 'indoor' | 'custom'> = ['all', 'nature', 'city', 'indoor', 'custom'];
    catBarEl.innerHTML = cats
      .map((c) => {
        const count =
          c === 'all' ? tracks.length : tracks.filter((t) => t.category === c).length;
        return `
          <button
            class="filter-pill ${categoryFilter === c ? 'is-active' : ''}"
            data-mixer-cat="${c}"
            type="button"
          >${CATEGORY_META[c].label} (${count})</button>
        `;
      })
      .join('');

    const q = searchQuery.trim().toLowerCase();
    const byCat = categoryFilter === 'all' ? tracks : tracks.filter((t) => t.category === categoryFilter);
    const byQuery = q
      ? byCat.filter(
          (t) =>
            t.name.toLowerCase().includes(q) ||
            t.shortName.toLowerCase().includes(q) ||
            t.location.toLowerCase().includes(q) ||
            t.weather.toLowerCase().includes(q)
        )
      : byCat;
    const visibleTracks = activeOnly ? byQuery.filter((t) => appStore.getTrackState(t.id).active) : byQuery;

    if (visibleTracks.length === 0) {
      renderedTrackKey = '__empty__';
      channelsGrid.innerHTML = `
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0 0 12px;">当前筛选下没有匹配声轨。可以随机组合灵感，或重置筛选查看全部 ${tracks.length} 轨。</p>
          <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
            <button id="empty-random-mix" class="btn btn-primary btn-sm" type="button">🎲 随机灵感混音</button>
            <button id="empty-show-all" class="btn btn-outline btn-sm" type="button">显示全部声轨</button>
          </div>
        </div>
      `;
      return;
    }

    const nextTrackKey = visibleTracks.map((t) => t.id).join('|');
    if (nextTrackKey !== renderedTrackKey) {
      renderedTrackKey = nextTrackKey;
      channelsGrid.innerHTML = visibleTracks
        .map((t) => {
          const st = appStore.getTrackState(t.id);
          const isSolo = appStore.soloTrackId === t.id;
          const volPct = Math.round(st.volume * 100);
          const panPct = Math.round(st.pan * 100);
          const icon = TRACK_ICONS[t.id] || TRACK_ICONS.custom;

          return `
            <article class="surface-card channel-card ${st.active ? 'is-active' : ''}" data-channel-id="${esc(t.id)}">
              <div class="channel-top">
                <button class="channel-power-btn ${st.active ? 'is-on' : ''}" data-ch-toggle="${esc(t.id)}" type="button" title="开关此声轨">
                  <svg viewBox="0 0 18 18" width="18" height="18" fill="none">${icon}</svg>
                </button>
                <div class="channel-meta">
                  <div class="channel-name-row">
                    <strong class="channel-name">${esc(t.name)}</strong>
                    <span class="badge-pill badge-subtle">${CATEGORY_META[t.category].label}</span>
                  </div>
                  <div class="channel-sub">${esc(t.location)} · ${esc(t.weather)}</div>
                </div>
                <button
                  class="solo-btn ${isSolo ? 'is-solo' : ''}"
                  data-ch-solo="${esc(t.id)}"
                  type="button"
                  title="独奏试听 Solo"
                >S</button>
              </div>

              <div class="channel-faders">
                <div class="fader-row">
                  <span class="fader-tag">VOL</span>
                  <input class="studio-slider" data-ch-vol="${esc(t.id)}" type="range" min="0" max="100" value="${volPct}" />
                  <span class="mono-num fader-num" data-ch-vol-num="${esc(t.id)}">${st.active ? `${volPct}%` : 'OFF'}</span>
                </div>
                <div class="fader-row">
                  <span class="fader-tag">PAN</span>
                  <input class="studio-slider slider-pan" data-ch-pan="${esc(t.id)}" type="range" min="-100" max="100" value="${panPct}" />
                  <button
                    class="pan-reset-btn mono-num fader-num"
                    data-ch-pan-reset="${esc(t.id)}"
                    type="button"
                    title="点击将声像回中 (C)"
                  >${formatPan(st.pan)}</button>
                </div>
              </div>
            </article>
          `;
        })
        .join('');
      return;
    }

    // 原地更新状态与数值，避免拖动滑块时重建 DOM 中断手机端触摸手势
    visibleTracks.forEach((t) => {
      const card = channelsGrid.querySelector<HTMLElement>(`[data-channel-id="${t.id}"]`);
      if (!card) return;
      const st = appStore.getTrackState(t.id);
      const isSolo = appStore.soloTrackId === t.id;
      const volPct = Math.round(st.volume * 100);
      const panPct = Math.round(st.pan * 100);

      card.classList.toggle('is-active', st.active);
      card.querySelector<HTMLButtonElement>('[data-ch-toggle]')?.classList.toggle('is-on', st.active);
      card.querySelector<HTMLButtonElement>('[data-ch-solo]')?.classList.toggle('is-solo', isSolo);

      const volInput = card.querySelector<HTMLInputElement>('[data-ch-vol]');
      if (volInput && document.activeElement !== volInput) {
        volInput.value = String(volPct);
      }
      const volNum = card.querySelector<HTMLSpanElement>('[data-ch-vol-num]');
      if (volNum) volNum.textContent = st.active ? `${volPct}%` : 'OFF';

      const panInput = card.querySelector<HTMLInputElement>('[data-ch-pan]');
      if (panInput && document.activeElement !== panInput) {
        panInput.value = String(panPct);
      }
      const panReset = card.querySelector<HTMLButtonElement>('[data-ch-pan-reset]');
      if (panReset) panReset.textContent = formatPan(st.pan);
    });
  };

  catBarEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-mixer-cat]');
    if (!btn) return;
    categoryFilter = btn.dataset.mixerCat as 'all' | 'nature' | 'city' | 'indoor' | 'custom';
    renderChannels();
  });

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    renderChannels();
  });

  activeOnlyBtn.addEventListener('click', () => {
    activeOnly = !activeOnly;
    renderChannels();
  });

  channelsGrid.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (target.closest('#empty-random-mix')) {
      void appStore.applyRandomInspirationMix();
      return;
    }
    if (target.closest('#empty-show-all')) {
      activeOnly = false;
      categoryFilter = 'all';
      searchQuery = '';
      searchInput.value = '';
      renderChannels();
      return;
    }
    const toggleBtn = target.closest<HTMLButtonElement>('[data-ch-toggle]');
    if (toggleBtn) {
      void appStore.toggleTrack(toggleBtn.dataset.chToggle!);
      return;
    }
    const soloBtn = target.closest<HTMLButtonElement>('[data-ch-solo]');
    if (soloBtn) {
      void appStore.toggleSolo(soloBtn.dataset.chSolo!);
      return;
    }
    const panResetBtn = target.closest<HTMLButtonElement>('[data-ch-pan-reset]');
    if (panResetBtn) {
      appStore.setTrackPan(panResetBtn.dataset.chPanReset!, 0);
      showToast('立体声像已回中 (C)');
    }
  });

  channelsGrid.addEventListener('input', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.dataset.chVol) {
      void appStore.setTrackVolume(el.dataset.chVol, Number(el.value) / 100);
    } else if (el.dataset.chPan) {
      appStore.setTrackPan(el.dataset.chPan, Number(el.value) / 100);
    }
  });

  renderChannels();
  const unsub = appStore.subscribe(renderChannels);
  return () => {
    stopVisualizer();
    unsub();
    if (recTimerId) window.clearInterval(recTimerId);
    if (appStore.engine.isRecordingMix()) {
      void appStore.engine.stopMixRecording();
    }
  };
}
