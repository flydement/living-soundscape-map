import type { ThemeMode } from '../types';

export interface PostcardPayload {
  title: string;
  subtitle: string;
  coords: string;
  quote: string;
  badge: string;
  tracks: Array<{ name: string; volumePct: number }>;
  theme: ThemeMode;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 3): string[] {
  const chars = Array.from(String(text || ''));
  const lines: string[] = [];
  let line = '';
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = ch;
      if (lines.length >= maxLines) break;
    } else {
      line = test;
    }
  }
  if (line && lines.length < maxLines) lines.push(line);
  return lines;
}

/**
 * 生成 900 × 1200 高清「角落留声机 · 声景明信片 PNG」
 */
export function generateSoundscapePostcard(payload: PostcardPayload): string {
  const W = 900;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const isSleep = payload.theme === 'sleep';
  const isDark = payload.theme === 'dark';
  const pal = isSleep
    ? {
        bg1: '#0C0907',
        bg2: '#1A120A',
        card: '#16110D',
        cardSub: '#221A14',
        ink: '#F2E5D3',
        muted: '#A68D73',
        accent: '#E5933A',
        accentSoft: 'rgba(229, 147, 58, 0.16)',
        live: '#F59E0B',
        border: 'rgba(242, 229, 211, 0.12)',
        waveBg: '#120C07',
        waveBar: '#F5B056',
        badgeText: '#1C1005',
      }
    : isDark
    ? {
        bg1: '#0B1117',
        bg2: '#102029',
        card: '#131B24',
        cardSub: '#1B2633',
        ink: '#F1F5F9',
        muted: '#94A3B8',
        accent: '#2DD4BF',
        accentSoft: 'rgba(45, 212, 191, 0.15)',
        live: '#FB923C',
        border: 'rgba(255, 255, 255, 0.1)',
        waveBg: '#0D1720',
        waveBar: '#2DD4BF',
        badgeText: '#062825',
      }
    : {
        bg1: '#E6F5F3',
        bg2: '#EEF4FA',
        card: '#FFFFFF',
        cardSub: '#F4F7FA',
        ink: '#0F172A',
        muted: '#64748B',
        accent: '#0F766E',
        accentSoft: '#E6F7F5',
        live: '#EA580C',
        border: '#E2E8F0',
        waveBg: '#0D1720',
        waveBar: '#2DD4BF',
        badgeText: '#FFFFFF',
      };

  // 背景
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, pal.bg1);
  bg.addColorStop(1, pal.bg2);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 主卡片
  ctx.save();
  ctx.shadowColor = isDark || isSleep ? 'rgba(0,0,0,0.5)' : 'rgba(15,23,42,0.10)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, 44, 44, W - 88, H - 88, 30);
  ctx.fillStyle = pal.card;
  ctx.fill();
  ctx.restore();

  // 顶栏邮戳
  roundRect(ctx, 84, 84, 240, 40, 20);
  ctx.fillStyle = pal.accent;
  ctx.fill();
  ctx.fillStyle = pal.badgeText;
  ctx.font = '700 18px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText('🎧 角落留声机 · 声景明信片', 102, 110);

  ctx.fillStyle = pal.muted;
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(payload.coords, W - 84, 110);
  ctx.textAlign = 'left';

  // 程序化声波黑胶艺术视窗
  roundRect(ctx, 84, 152, W - 168, 310, 22);
  ctx.fillStyle = pal.waveBg;
  ctx.fill();

  // 绘制艺术声波条
  const bars = 46;
  const barStep = (W - 228) / bars;
  const seedBase = payload.title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  for (let i = 0; i < bars; i++) {
    const wave =
      Math.sin((i / bars) * Math.PI) *
      (0.35 + 0.65 * Math.abs(Math.sin(i * 0.42 + seedBase * 0.07) * Math.cos(i * 0.19)));
    const bh = Math.max(14, wave * 180);
    const bx = 114 + i * barStep;
    const by = 152 + (310 - bh) / 2;
    ctx.fillStyle = i % 7 === 0 ? pal.live : pal.waveBar;
    roundRect(ctx, bx, by, Math.max(4, barStep - 6), bh, 4);
    ctx.fill();
  }

  // 视窗左下徽章
  roundRect(ctx, 106, 406, 178, 34, 17);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 16px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(`✦ ${payload.badge}`, 124, 429);

  // 标题与地点
  ctx.fillStyle = pal.ink;
  ctx.font = '800 38px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(wrapText(ctx, payload.title, W - 168, 1)[0] || payload.title, 84, 530);

  ctx.fillStyle = pal.muted;
  ctx.font = '600 22px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText(wrapText(ctx, payload.subtitle, W - 168, 1)[0] || payload.subtitle, 84, 568);

  // 记忆引言框
  roundRect(ctx, 84, 598, W - 168, 134, 18);
  ctx.fillStyle = pal.accentSoft;
  ctx.fill();
  ctx.fillStyle = pal.ink;
  ctx.font = '500 22px "PingFang SC", "Noto Sans SC", sans-serif';
  const qLines = wrapText(ctx, `“${payload.quote}”`, W - 216, 3);
  qLines.forEach((l, i) => ctx.fillText(l, 108, 642 + i * 34));

  // 声轨配比条
  let y = 782;
  ctx.fillStyle = pal.accent;
  ctx.font = '700 22px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText('🎚️ 声场配比配方', 84, y);
  y += 34;

  payload.tracks.slice(0, 5).forEach((t) => {
    roundRect(ctx, 84, y, W - 168, 46, 12);
    ctx.fillStyle = pal.cardSub;
    ctx.fill();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 19px "PingFang SC", "Noto Sans SC", sans-serif';
    ctx.fillText(t.name, 104, y + 30);

    // 进度条
    const trackX = 330;
    const trackW = 380;
    roundRect(ctx, trackX, y + 18, trackW, 10, 5);
    ctx.fillStyle = pal.border;
    ctx.fill();
    roundRect(ctx, trackX, y + 18, Math.max(12, (trackW * t.volumePct) / 100), 10, 5);
    ctx.fillStyle = pal.accent;
    ctx.fill();

    ctx.fillStyle = pal.muted;
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${t.volumePct}%`, W - 104, y + 30);
    ctx.textAlign = 'left';

    y += 58;
  });

  // 底部印记
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(84, H - 108);
  ctx.lineTo(W - 84, H - 108);
  ctx.stroke();

  ctx.fillStyle = pal.muted;
  ctx.font = '500 19px "PingFang SC", "Noto Sans SC", sans-serif';
  ctx.fillText('Living Soundscape Map · 纯 Web Audio 实时声景工作室', 84, H - 68);

  ctx.fillStyle = pal.accent;
  ctx.font = '700 19px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(new Date().toISOString().slice(0, 10), W - 84, H - 68);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}

export function downloadPostcardPng(payload: PostcardPayload): void {
  const dataUrl = generateSoundscapePostcard(payload);
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `声景明信片-${payload.title.slice(0, 12)}.png`;
  a.click();
}
