import { appStore } from '../store/state';

/**
 * 60fps High-DPI 实时声场示波器与频谱渲染器（支持三主题配色）
 */
export function startOscilloscopeLoop(
  canvas: HTMLCanvasElement,
  onDbUpdate?: (dbText: string) => void
): () => void {
  let rafId = 0;
  let running = true;

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const schedule = () => {
    if (!running || document.hidden || rafId) return;
    rafId = window.requestAnimationFrame(render);
  };

  const render = () => {
    rafId = 0;
    if (!running || document.hidden) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width));
    const h = Math.max(88, Math.floor(rect.height));

    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isSleep = appStore.theme === 'sleep';
    const isDark = appStore.theme === 'dark';
    const bgColor = isSleep ? '#110C08' : isDark ? '#0B1218' : '#0F1A22';
    const gridColor = isSleep ? 'rgba(229, 147, 58, 0.14)' : 'rgba(45, 212, 191, 0.12)';
    const waveColor = isSleep ? '#F5B056' : '#2DD4BF';
    const accentColor = isSleep ? '#F97316' : '#FB923C';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    for (let x = w / 6; x < w; x += w / 6) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }
    ctx.stroke();

    const { timeDomain, frequency, db } = appStore.engine.getVisualizerData();
    const activeCount = appStore.getActiveTracks().length;

    if (onDbUpdate) {
      const dbText = activeCount === 0 || !Number.isFinite(db) ? '-∞ dB' : `${db.toFixed(1)} dB`;
      onDbUpdate(dbText);
    }

    if (activeCount === 0 || appStore.isMuted || !timeDomain || !frequency) {
      ctx.strokeStyle = isSleep ? 'rgba(245, 176, 86, 0.35)' : 'rgba(45, 212, 191, 0.35)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    } else if (appStore.vizMode === 'wave') {
      ctx.strokeStyle = waveColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      const step = Math.max(1, Math.floor(timeDomain.length / w));
      let x = 0;
      for (let i = 0; i < timeDomain.length; i += step) {
        const v = (timeDomain[i] - 128) / 128;
        const y = h / 2 + v * (h * 0.42);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += w / (timeDomain.length / step);
      }
      ctx.stroke();
    } else if (appStore.vizMode === 'spectrum') {
      const bars = 44;
      const barW = (w - 24) / bars;
      const usableBins = Math.floor(frequency.length * 0.48);
      for (let i = 0; i < bars; i++) {
        const bin = Math.floor((i / bars) * usableBins);
        const val = frequency[bin] / 255;
        const barH = Math.max(3, val * (h - 22));
        const bx = 12 + i * barW;
        const by = h - 10 - barH;
        ctx.fillStyle = val > 0.72 ? accentColor : waveColor;
        ctx.fillRect(bx + 1, by, Math.max(2, barW - 3), barH);
      }
    } else {
      // 星环极坐标频谱（Radial Spectrum）
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.22;
      const maxLen = Math.min(w, h) * 0.24;
      const rays = 48;
      const usableBins = Math.floor(frequency.length * 0.42);
      ctx.beginPath();
      ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
      ctx.strokeStyle = isSleep ? 'rgba(245, 176, 86, 0.35)' : 'rgba(45, 212, 191, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (let i = 0; i < rays; i++) {
        const angle = (i / rays) * Math.PI * 2 - Math.PI / 2;
        const bin = Math.floor((i / rays) * usableBins);
        const val = frequency[bin] / 255;
        const len = Math.max(3, val * maxLen);
        const x1 = cx + Math.cos(angle) * (baseR + 2);
        const y1 = cy + Math.sin(angle) * (baseR + 2);
        const x2 = cx + Math.cos(angle) * (baseR + 2 + len);
        const y2 = cy + Math.sin(angle) * (baseR + 2 + len);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = val > 0.68 ? accentColor : waveColor;
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }

    schedule();
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      schedule();
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  schedule();
  return () => {
    running = false;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}

/**
 * 专注页呼吸光环动画（实时响应 Web Audio RMS 声能与主题色）
 */
export function startFocusOrbLoop(canvas: HTMLCanvasElement): () => void {
  let rafId = 0;
  let running = true;
  let phase = 0;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const schedule = () => {
    if (!running || document.hidden || rafId) return;
    rafId = window.requestAnimationFrame(draw);
  };

  const draw = () => {
    rafId = 0;
    if (!running || document.hidden) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const size = Math.max(160, Math.round(rect.width || 260));
    const pixelSize = Math.round(size * dpr);
    if (canvas.width !== pixelSize || canvas.height !== pixelSize) {
      canvas.width = pixelSize;
      canvas.height = pixelSize;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const { rms } = appStore.engine.getVisualizerData();
    const active = appStore.getActiveTracks().length > 0 && !appStore.isMuted;
    phase += active ? 0.018 : 0.008;

    const isSleep = appStore.theme === 'sleep';
    const scale = size / 260;
    const cx = size / 2;
    const cy = size / 2;
    const energy = active ? Math.min(1, rms * 5.2) : 0;
    const breath = Math.sin(phase) * 7 * scale;

    for (let rIdx = 2; rIdx >= 0; rIdx--) {
      const radius = (58 + rIdx * 24) * scale + breath * (rIdx * 0.45 + 0.5) + energy * 18 * scale;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(8, radius), 0, Math.PI * 2);
      ctx.fillStyle = isSleep
        ? rIdx === 0
          ? 'rgba(229, 147, 58, 0.24)'
          : rIdx === 1
          ? 'rgba(229, 147, 58, 0.12)'
          : 'rgba(229, 147, 58, 0.06)'
        : rIdx === 0
        ? 'rgba(20, 184, 166, 0.24)'
        : rIdx === 1
        ? 'rgba(20, 184, 166, 0.12)'
        : 'rgba(20, 184, 166, 0.06)';
      ctx.fill();
    }

    if (appStore.timer.running && appStore.timer.totalSeconds > 0) {
      const progress = appStore.timer.remainingSeconds / appStore.timer.totalSeconds;
      ctx.beginPath();
      ctx.arc(cx, cy, 108 * scale, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
      ctx.strokeStyle = appStore.timer.fading
        ? '#FB923C'
        : isSleep
        ? '#F5B056'
        : '#14B8A6';
      ctx.lineWidth = 4.5 * scale;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    schedule();
  };

  const onVisibilityChange = () => {
    if (document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      schedule();
    }
  };

  document.addEventListener('visibilitychange', onVisibilityChange);
  schedule();
  return () => {
    running = false;
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}
