import { mapPointToGeoString } from '../data/soundscapes';
import { navigateTo } from '../router';
import { showToast } from '../components/toast';
import { appStore } from '../store/state';

const MAX_RECORD_SEC = 45;
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB

const COLLECT_TEMPLATES = [
  {
    label: '🌧️ 窗外雨声',
    title: '窗外夜雨声',
    location: '卧室北窗 · 铝制窗台',
    weather: '微雨傍晚',
    memory: '细密雨滴打在窗檐与空调外机上，室内暖灯亮着，很适合安稳入眠。',
  },
  {
    label: '☕ 街角咖啡',
    title: '街角手冲咖啡馆',
    location: '梧桐街拐角 · 靠窗木桌',
    weather: '晴朗午后',
    memory: '磨豆机、瓷杯轻碰与低声谈笑交织，带来恰到好处的专注背景音。',
  },
  {
    label: '🐈 猫咪呼噜',
    title: '午后猫咪呼噜声',
    location: '客厅布艺沙发 · 阳光毯子',
    weather: '寒夜室内',
    memory: '缩成一团的小猫发出均匀低频呼噜声，瞬间卸下全天的疲惫。',
  },
  {
    label: '🌳 公园树影',
    title: '林荫道风吹树叶',
    location: '城南公园 · 银杏长椅',
    weather: '清晨薄雾',
    memory: '微风穿过枝叶沙沙作响，夹杂几声远处清脆鸟鸣，空气格外清冽。',
  },
];

export function renderCollectPage(root: HTMLElement, params: URLSearchParams): () => void {
  let pinX = Math.max(40, Math.min(920, Number(params.get('x')) || 480));
  let pinY = Math.max(40, Math.min(520, Number(params.get('y')) || 280));

  let captureMode: 'mic' | 'upload' = 'mic';
  let capturedBlob: Blob | null = null;
  let previewUrl: string | null = null;

  let mediaRecorder: MediaRecorder | null = null;
  let mediaStream: MediaStream | null = null;
  let micCtx: AudioContext | null = null;
  let micRaf = 0;
  let recTimer = 0;
  let recStartTs = 0;

  const now = new Date();
  const defaultTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  root.innerHTML = `
    <div class="page-head-row">
      <div>
        <h2 class="page-title">收录你的专属角落声景</h2>
        <p class="page-desc">用麦克风录下窗外的雨声、街角风铃，或上传一段本地短音频；音频二进制将安全存入 IndexedDB 并立即钉上地图参与多轨混音。</p>
      </div>
      <button id="collect-back-map" class="btn btn-outline btn-sm" type="button">← 返回声景地图</button>
    </div>

    <div class="collect-grid">
      <!-- 左栏：声音采集工作台 -->
      <section class="surface-card collect-panel" aria-label="声音采集">
        <div class="segmented-switch" style="margin-bottom:16px;" role="tablist">
          <button id="tab-mic" class="seg-btn is-active" type="button" role="tab" aria-selected="true">🎙️ 麦克风录制 (≤45s)</button>
          <button id="tab-upload" class="seg-btn" type="button" role="tab" aria-selected="false">📁 上传本地音频</button>
        </div>

        <!-- 麦克风录制面板 -->
        <div id="panel-mic" class="capture-box">
          <div class="rec-header">
            <span class="rec-status-wrap">
              <span id="rec-dot" class="status-led"></span>
              <span id="rec-status">准备就绪 · 点击开始采集环境声</span>
            </span>
            <span id="rec-clock" class="mono-num">00.0s / 45.0s</span>
          </div>

          <div class="level-meter-track" aria-hidden="true">
            <div id="mic-meter-fill" class="level-meter-fill"></div>
          </div>

          <div class="rec-btn-row">
            <button id="btn-rec-start" class="btn btn-primary" type="button">● 开始录音</button>
            <button id="btn-rec-stop" class="btn btn-outline" type="button" disabled>■ 停止录制</button>
            <button id="btn-rec-reset" class="btn btn-ghost btn-sm" type="button" hidden>重录</button>
          </div>

          <div id="rec-error-banner" class="error-banner" hidden></div>
        </div>

        <!-- 本地音频上传面板 -->
        <div id="panel-upload" class="capture-box" hidden>
          <label id="audio-dropzone" class="dropzone-box" for="audio-file-input">
            <input id="audio-file-input" type="file" accept="audio/*" hidden />
            <div style="font-size:1.8rem; margin-bottom:6px;">🎵</div>
            <div style="font-weight:700;">点击选择或拖入一段生活录音</div>
            <div class="page-desc" style="margin-top:4px;">支持 MP3 / WAV / OGG / M4A / WebM（单文件 ≤ 20 MB）</div>
            <div id="upload-file-label" class="mono-num" style="margin-top:10px; color:var(--accent);">尚未选择文件</div>
          </label>
          <div id="upload-error-banner" class="error-banner" hidden></div>
        </div>

        <!-- 试听区 -->
        <div id="preview-box" class="preview-strip" hidden>
          <div class="bus-label-row" style="margin-bottom:8px;">
            <span class="mono-tag">声样波形预览 · 可循环入轨</span>
            <div class="preview-head-actions">
              <button id="preview-loop-toggle" class="filter-pill is-active" type="button" title="开启或关闭循环试听">🔁 循环试听</button>
              <span id="preview-duration" class="mono-num"></span>
            </div>
          </div>
          <canvas id="collect-waveform-canvas" class="collect-waveform-canvas" height="60"></canvas>
          <audio id="preview-audio" controls loop style="width:100%;"></audio>
        </div>

        <!-- 地图落点微调 -->
        <div class="mini-pin-picker">
          <div class="bus-label-row" style="margin-bottom:8px;">
            <span style="font-weight:700; font-size:0.86rem;">📍 地图落点位置（点击微调）</span>
            <span id="collect-coords-text" class="mono-num">${mapPointToGeoString(pinX, pinY)}</span>
          </div>
          <svg id="mini-map-picker" class="mini-map-svg" viewBox="0 0 960 560" role="img" aria-label="点击选择地图标注坐标">
            <rect x="0" y="0" width="960" height="560" fill="var(--map-terrain)" />
            <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="var(--map-water)" />
            <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="var(--map-park)" />
            <path d="M 24 246 L 936 246 M 304 24 L 304 426 M 594 24 L 594 468" stroke="var(--map-road)" stroke-width="10" fill="none" />
            <g id="mini-pin-marker" transform="translate(${pinX}, ${pinY})">
              <circle r="22" fill="var(--accent-soft)" />
              <circle r="11" fill="var(--accent)" stroke="#ffffff" stroke-width="3" />
            </g>
          </svg>
        </div>
      </section>

      <!-- 右栏：声音故事元数据表单 -->
      <section class="surface-card collect-panel" aria-label="声景档案信息">
        <h3 style="margin:0 0 10px; font-size:1.05rem; font-weight:800;">✍️ 写下这段声音的城市记忆</h3>
        <div id="collect-quick-tags" class="collect-quick-tags" role="group" aria-label="一键填充常用场景档案">
          ${COLLECT_TEMPLATES.map(
            (tpl, idx) => `<button class="filter-pill" type="button" data-tpl-idx="${idx}">${tpl.label}</button>`
          ).join('')}
        </div>
        <form id="collect-meta-form" class="collect-form">
          <div class="form-field">
            <label for="f-title">声音标题 *</label>
            <input id="f-title" class="studio-input" type="text" placeholder="如：修车铺的打气声 / 巷口卖花铃" maxlength="18" required />
          </div>
          <div class="form-field">
            <label for="f-location">角落地点 *</label>
            <input id="f-location" class="studio-input" type="text" placeholder="如：梧桐巷口 · 东侧屋檐" maxlength="24" required />
          </div>

          <div class="form-two-col">
            <div class="form-field">
              <label for="f-weather">天气与氛围</label>
              <select id="f-weather" class="studio-input">
                <option value="微雨傍晚">微雨傍晚</option>
                <option value="晴朗午后">晴朗午后</option>
                <option value="清晨薄雾">清晨薄雾</option>
                <option value="深夜微风">深夜微风</option>
                <option value="寒夜室内">寒夜室内</option>
                <option value="市井黄昏">市井黄昏</option>
              </select>
            </div>
            <div class="form-field">
              <label for="f-time">收录时刻</label>
              <input id="f-time" class="studio-input mono-num" type="text" value="${defaultTime}" maxlength="12" />
            </div>
          </div>

          <div class="form-field">
            <label for="f-memory">一句话记忆</label>
            <textarea id="f-memory" class="studio-textarea" rows="4" maxlength="120" placeholder="写下这段声音让你想起的画面、温度或心情..."></textarea>
          </div>

          <div id="form-error-banner" class="error-banner" hidden></div>

          <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap; margin-top:6px;">
            <button id="btn-cancel-collect" class="btn btn-outline" type="button">取消</button>
            <button id="btn-submit-collect" class="btn btn-primary" type="submit" disabled>
              📍 钉上地图并加入混音
            </button>
          </div>
        </form>
      </section>
    </div>
  `;

  const tabMic = root.querySelector<HTMLButtonElement>('#tab-mic')!;
  const tabUpload = root.querySelector<HTMLButtonElement>('#tab-upload')!;
  const panelMic = root.querySelector<HTMLDivElement>('#panel-mic')!;
  const panelUpload = root.querySelector<HTMLDivElement>('#panel-upload')!;
  const recDot = root.querySelector<HTMLSpanElement>('#rec-dot')!;
  const recStatus = root.querySelector<HTMLSpanElement>('#rec-status')!;
  const recClock = root.querySelector<HTMLSpanElement>('#rec-clock')!;
  const micMeterFill = root.querySelector<HTMLDivElement>('#mic-meter-fill')!;
  const btnRecStart = root.querySelector<HTMLButtonElement>('#btn-rec-start')!;
  const btnRecStop = root.querySelector<HTMLButtonElement>('#btn-rec-stop')!;
  const btnRecReset = root.querySelector<HTMLButtonElement>('#btn-rec-reset')!;
  const recError = root.querySelector<HTMLDivElement>('#rec-error-banner')!;
  const uploadError = root.querySelector<HTMLDivElement>('#upload-error-banner')!;
  const fileInput = root.querySelector<HTMLInputElement>('#audio-file-input')!;
  const fileLabel = root.querySelector<HTMLDivElement>('#upload-file-label')!;
  const dropzone = root.querySelector<HTMLLabelElement>('#audio-dropzone')!;
  const previewBox = root.querySelector<HTMLDivElement>('#preview-box')!;
  const previewAudio = root.querySelector<HTMLAudioElement>('#preview-audio')!;
  const previewLoopBtn = root.querySelector<HTMLButtonElement>('#preview-loop-toggle')!;
  const previewDuration = root.querySelector<HTMLSpanElement>('#preview-duration')!;
  const waveformCanvas = root.querySelector<HTMLCanvasElement>('#collect-waveform-canvas')!;
  const submitBtn = root.querySelector<HTMLButtonElement>('#btn-submit-collect')!;
  const formError = root.querySelector<HTMLDivElement>('#form-error-banner')!;
  const miniSvg = root.querySelector<SVGSVGElement>('#mini-map-picker')!;
  const miniMarker = root.querySelector<SVGGElement>('#mini-pin-marker')!;
  const coordsText = root.querySelector<HTMLSpanElement>('#collect-coords-text')!;

  const drawWaveformPreview = async (blob: Blob) => {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const decodeCtx = new AudioCtx();
    try {
      const arrayBuf = await blob.arrayBuffer();
      const audioBuf = await decodeCtx.decodeAudioData(arrayBuf);
      previewDuration.textContent = `${audioBuf.duration.toFixed(1)}s · ${audioBuf.sampleRate / 1000}kHz`;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = waveformCanvas.clientWidth || 380;
      const cssH = 60;
      waveformCanvas.width = Math.floor(cssW * dpr);
      waveformCanvas.height = Math.floor(cssH * dpr);
      const ctx = waveformCanvas.getContext('2d')!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const channel = audioBuf.getChannelData(0);
      const bars = 68;
      const step = Math.max(1, Math.floor(channel.length / bars));
      const barW = Math.max(2, (cssW - (bars - 1) * 2) / bars);
      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#0f766e';

      for (let i = 0; i < bars; i++) {
        let peak = 0;
        const start = i * step;
        const end = Math.min(channel.length, start + step);
        for (let j = start; j < end; j++) {
          const v = Math.abs(channel[j]);
          if (v > peak) peak = v;
        }
        const h = Math.max(4, Math.min(cssH - 6, peak * (cssH - 6) * 1.15));
        const x = i * (barW + 2);
        const y = (cssH - h) / 2;
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.4 + Math.min(0.6, peak * 0.9);
        ctx.fillRect(x, y, barW, h);
      }
      ctx.globalAlpha = 1;
    } catch {
      previewDuration.textContent = '已就绪';
    } finally {
      void decodeCtx.close();
    }
  };

  const setCapturedAudio = (blob: Blob | null) => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    capturedBlob = blob;
    if (blob) {
      previewUrl = URL.createObjectURL(blob);
      previewAudio.src = previewUrl;
      previewBox.hidden = false;
      submitBtn.disabled = false;
      void drawWaveformPreview(blob);
    } else {
      previewAudio.removeAttribute('src');
      previewDuration.textContent = '';
      previewBox.hidden = true;
      submitBtn.disabled = true;
    }
  };

  const cleanupMic = () => {
    if (recTimer) {
      window.clearInterval(recTimer);
      recTimer = 0;
    }
    if (micRaf) {
      window.cancelAnimationFrame(micRaf);
      micRaf = 0;
    }
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      try {
        mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    mediaStream?.getTracks().forEach((t) => t.stop());
    mediaStream = null;
    if (micCtx) {
      void micCtx.close();
      micCtx = null;
    }
    micMeterFill.style.width = '0%';
    recDot.classList.remove('is-recording');
  };

  const switchMode = (mode: 'mic' | 'upload') => {
    captureMode = mode;
    tabMic.classList.toggle('is-active', mode === 'mic');
    tabUpload.classList.toggle('is-active', mode === 'upload');
    tabMic.setAttribute('aria-selected', String(mode === 'mic'));
    tabUpload.setAttribute('aria-selected', String(mode === 'upload'));
    panelMic.hidden = mode !== 'mic';
    panelUpload.hidden = mode !== 'upload';
    if (mode === 'upload') cleanupMic();
  };

  tabMic.addEventListener('click', () => switchMode('mic'));
  tabUpload.addEventListener('click', () => switchMode('upload'));

  root.querySelector('#collect-back-map')!.addEventListener('click', () => navigateTo('map'));
  root.querySelector('#btn-cancel-collect')!.addEventListener('click', () => navigateTo('map'));

  // 麦克风录音逻辑（含完整权限与设备错误提示）
  btnRecStart.addEventListener('click', async () => {
    recError.hidden = true;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      recError.hidden = false;
      recError.textContent = '当前浏览器或非 HTTPS 环境不支持麦克风录制，请切换至右侧「上传本地音频」。';
      return;
    }
    try {
      cleanupMic();
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      mediaRecorder = new MediaRecorder(mediaStream);
      mediaRecorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: mediaRecorder?.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          setCapturedAudio(blob);
          recStatus.textContent = '录制完成 · 可在下方试听或填写档案';
          btnRecReset.hidden = false;
        }
        cleanupMic();
        btnRecStart.disabled = false;
        btnRecStop.disabled = true;
      };

      // 实时电平表
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      micCtx = new AudioCtx();
      const src = micCtx.createMediaStreamSource(mediaStream);
      const analyser = micCtx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      const buf = new Uint8Array(analyser.frequencyBinCount);
      const pumpMeter = () => {
        analyser.getByteFrequencyData(buf);
        const avg = buf.reduce((a, b) => a + b, 0) / buf.length;
        micMeterFill.style.width = `${Math.min(100, Math.round((avg / 120) * 100))}%`;
        micRaf = window.requestAnimationFrame(pumpMeter);
      };
      pumpMeter();

      mediaRecorder.start();
      recStartTs = Date.now();
      recDot.classList.add('is-recording');
      recStatus.textContent = '正在采集现场环境声…';
      btnRecStart.disabled = true;
      btnRecStop.disabled = false;
      btnRecReset.hidden = true;

      recTimer = window.setInterval(() => {
        const elapsed = (Date.now() - recStartTs) / 1000;
        recClock.textContent = `${Math.min(MAX_RECORD_SEC, elapsed).toFixed(1)}s / ${MAX_RECORD_SEC.toFixed(1)}s`;
        if (elapsed >= MAX_RECORD_SEC) {
          mediaRecorder?.stop();
        }
      }, 100);
    } catch (err) {
      cleanupMic();
      recError.hidden = false;
      recError.textContent =
        err instanceof DOMException && err.name === 'NotAllowedError'
          ? '麦克风权限被拒绝。请在浏览器地址栏允许麦克风权限，或直接切换「上传本地音频」。'
          : '未检测到可用麦克风设备，建议切换「上传本地音频」导入已有录音。';
    }
  });

  btnRecStop.addEventListener('click', () => {
    if (mediaRecorder && mediaRecorder.state === 'recording') {
      mediaRecorder.stop();
    }
  });

  btnRecReset.addEventListener('click', () => {
    setCapturedAudio(null);
    recClock.textContent = `00.0s / ${MAX_RECORD_SEC.toFixed(1)}s`;
    recStatus.textContent = '准备就绪 · 点击开始采集环境声';
    btnRecReset.hidden = true;
  });

  previewLoopBtn.addEventListener('click', () => {
    previewAudio.loop = !previewAudio.loop;
    previewLoopBtn.classList.toggle('is-active', previewAudio.loop);
    previewLoopBtn.textContent = previewAudio.loop ? '🔁 循环试听' : '▶️ 单次试听';
  });

  root.querySelector('#collect-quick-tags')!.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-tpl-idx]');
    if (!btn) return;
    const tpl = COLLECT_TEMPLATES[Number(btn.dataset.tplIdx)];
    if (!tpl) return;
    root.querySelector<HTMLInputElement>('#f-title')!.value = tpl.title;
    root.querySelector<HTMLInputElement>('#f-location')!.value = tpl.location;
    root.querySelector<HTMLSelectElement>('#f-weather')!.value = tpl.weather;
    root.querySelector<HTMLTextAreaElement>('#f-memory')!.value = tpl.memory;
    showToast(`已填充「${tpl.title}」场景档案模板`, 'success');
  });

  // 本地音频上传（含格式与大小错误状态校验）
  const handleAudioFile = (file: File | undefined) => {
    uploadError.hidden = true;
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      uploadError.hidden = false;
      uploadError.textContent = `不支持的文件类型（${file.name}），请选择 MP3 / WAV / OGG / M4A / WebM 音频文件。`;
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      uploadError.hidden = false;
      uploadError.textContent = `音频文件超过 20 MB 上限（当前 ${(file.size / 1024 / 1024).toFixed(1)} MB），请裁剪为短循环音频片段。`;
      return;
    }
    fileLabel.textContent = `已载入：${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
    setCapturedAudio(file);
    showToast('音频载入成功，可先试听再钉上地图', 'success');
  };

  fileInput.addEventListener('change', () => {
    handleAudioFile(fileInput.files?.[0]);
    fileInput.value = '';
  });
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('is-drag');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-drag'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-drag');
    handleAudioFile(e.dataTransfer?.files?.[0]);
  });

  // 地图落点微调
  miniSvg.addEventListener('click', (e) => {
    const rect = miniSvg.getBoundingClientRect();
    pinX = Math.max(40, Math.min(920, Math.round(((e.clientX - rect.left) / rect.width) * 960)));
    pinY = Math.max(40, Math.min(520, Math.round(((e.clientY - rect.top) / rect.height) * 560)));
    miniMarker.setAttribute('transform', `translate(${pinX}, ${pinY})`);
    coordsText.textContent = mapPointToGeoString(pinX, pinY);
  });

  // 表单提交
  root.querySelector<HTMLFormElement>('#collect-meta-form')!.addEventListener('submit', async (e) => {
    e.preventDefault();
    formError.hidden = true;
    if (!capturedBlob) {
      formError.hidden = false;
      formError.textContent = '请先完成麦克风录音或上传一段音频文件。';
      return;
    }
    const title = root.querySelector<HTMLInputElement>('#f-title')!.value.trim();
    const location = root.querySelector<HTMLInputElement>('#f-location')!.value.trim();
    const weather = root.querySelector<HTMLSelectElement>('#f-weather')!.value;
    const timeOfDay = root.querySelector<HTMLInputElement>('#f-time')!.value.trim() || defaultTime;
    const story =
      root.querySelector<HTMLTextAreaElement>('#f-memory')!.value.trim() ||
      `收录于 ${location} 的一段城市生活声景记忆。`;

    submitBtn.disabled = true;
    submitBtn.textContent = '正在写入声景档案…';
    try {
      await appStore.addCustomTrack(
        {
          name: title,
          shortName: title.slice(0, 6),
          location,
          weather,
          timeOfDay,
          story,
          mapX: pinX,
          mapY: pinY,
        },
        capturedBlob
      );
      showToast(`已将「${title}」钉上声景地图并加入混音！`, 'success');
      navigateTo('map');
    } catch (err) {
      formError.hidden = false;
      formError.textContent = err instanceof Error ? err.message : '保存失败，请检查浏览器存储权限。';
      submitBtn.disabled = false;
      submitBtn.textContent = '📍 钉上地图并加入混音';
    }
  });

  void captureMode;
  return () => {
    cleanupMic();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  };
}
