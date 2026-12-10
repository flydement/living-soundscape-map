import { BUILTIN_TRACKS, CATEGORY_META, mapPointToGeoString, TRACK_ICONS } from '../data/soundscapes';
import { downloadPostcardPng } from '../components/postcard';
import { showToast } from '../components/toast';
import { navigateTo } from '../router';
import { appStore } from '../store/state';
import type { SoundscapeTrack, TrackCategory } from '../types';

function esc(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function panLabel(pan: number): string {
  if (Math.abs(pan) < 0.08) return '居中 C';
  const pct = Math.round(Math.abs(pan) * 100);
  return pan < 0 ? `偏左 L${pct}` : `偏右 R${pct}`;
}

export function renderMapPage(root: HTMLElement): () => void {
  let categoryFilter: 'all' | TrackCategory = 'all';
  let activeOnly = false;
  let searchQuery = '';

  root.innerHTML = `
    <div class="page-head-row">
      <div>
        <h2 class="page-title">南岸旧城 · 角落声景地图</h2>
        <p class="page-desc">点击任意地标即可启停对应声景并查看城市记忆；点击地图空白处可标注并收录你的专属角落声音。</p>
      </div>
      <div class="page-head-actions">
        <div id="map-cat-pills" class="pill-group" role="group" aria-label="按声景类别筛选"></div>
        <button id="map-random-mix" class="btn btn-soft btn-sm" type="button">🎲 随机灵感</button>
        <button id="map-go-collect" class="btn btn-primary btn-sm" type="button">🎙️ 收录新声景</button>
      </div>
    </div>

    <div class="map-page-grid">
      <!-- 左侧：互动矢量社区地图 -->
      <div class="surface-card map-card">
        <div class="map-card-bar">
          <span class="mono-tag">ARCHIVE MAP · ${BUILTIN_TRACKS.length} 内置地标</span>
          <div class="map-bar-tools">
            <button id="map-active-only" class="filter-pill" type="button">仅看运行中</button>
            <input id="map-search" class="inline-search-input map-search-input" type="search" placeholder="🔍 搜地标 / 天气 / 地点..." aria-label="搜索地图声景地标" />
            <span id="map-coords-readout" class="mono-num">31°14′12″N · 121°28′40″E</span>
          </div>
        </div>

        <div class="map-svg-stage">
          <svg id="city-map-svg" class="city-map-svg" viewBox="0 0 960 560" role="img" aria-label="南岸旧城生活声景矢量地图">
            <defs>
              <pattern id="pat-park" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
                <line x1="0" y1="0" x2="0" y2="10" stroke="var(--map-park-stroke)" stroke-width="1" opacity="0.28" />
              </pattern>
              <pattern id="pat-water" width="18" height="12" patternUnits="userSpaceOnUse">
                <path d="M0 6 Q4.5 3.5 9 6 T18 6" fill="none" stroke="var(--map-water-stroke)" stroke-width="0.9" opacity="0.35" />
              </pattern>
            </defs>

            <!-- 基底画布 -->
            <rect x="0" y="0" width="960" height="560" fill="var(--map-terrain)" />

            <!-- 外框标尺刻度 -->
            <g stroke="var(--map-grid)" stroke-width="1" fill="none">
              <rect x="14" y="14" width="932" height="532" rx="8" />
              <line x1="240" y1="14" x2="240" y2="24" />
              <line x1="480" y1="14" x2="480" y2="24" />
              <line x1="720" y1="14" x2="720" y2="24" />
              <line x1="240" y1="536" x2="240" y2="546" />
              <line x1="480" y1="536" x2="480" y2="546" />
              <line x1="720" y1="536" x2="720" y2="546" />
            </g>

            <!-- 清溪江水域 -->
            <g>
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="var(--map-water)" />
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="url(#pat-water)" />
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488" fill="none" stroke="var(--map-water-stroke)" stroke-width="2.2" />
            </g>

            <!-- 槐荫小园绿地 -->
            <g>
              <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="var(--map-park)" stroke="var(--map-park-stroke)" stroke-width="1.3" stroke-opacity="0.4" />
              <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="url(#pat-park)" />
              <path d="M 55 344 C 120 342, 195 368, 232 396 C 172 392, 102 376, 48 372 Z" fill="var(--map-park)" opacity="0.85" />
            </g>

            <!-- 街区建筑轮廓 -->
            <g fill="var(--map-block)" stroke="var(--map-block-stroke)" stroke-width="1">
              <rect x="86" y="138" width="76" height="44" rx="4" />
              <rect x="172" y="138" width="54" height="34" rx="4" />
              <rect x="108" y="192" width="84" height="36" rx="4" />
              <rect x="100" y="264" width="66" height="38" rx="4" />
              <rect x="176" y="266" width="56" height="36" rx="4" />
              <rect x="242" y="264" width="48" height="48" rx="4" />
              <rect x="614" y="160" width="82" height="54" rx="4" />
              <rect x="758" y="144" width="76" height="34" rx="4" />
              <rect x="758" y="188" width="48" height="52" rx="4" />
              <rect x="814" y="188" width="56" height="44" rx="4" />
              <rect x="624" y="330" width="66" height="44" rx="4" />
              <rect x="704" y="328" width="76" height="50" rx="4" />
              <rect x="794" y="334" width="66" height="42" rx="4" />
              <rect x="572" y="388" width="76" height="40" rx="4" />
              <rect x="334" y="128" width="68" height="34" rx="4" />
              <rect x="414" y="128" width="62" height="34" rx="4" />
            </g>

            <!-- 道路与一号线高架弯道 -->
            <g fill="none">
              <path d="M 24 246 L 936 246" stroke="var(--map-road)" stroke-width="12" stroke-linecap="round" />
              <path d="M 304 24 L 304 426" stroke="var(--map-road)" stroke-width="11" stroke-linecap="round" />
              <path d="M 594 24 L 594 468" stroke="var(--map-road)" stroke-width="11" stroke-linecap="round" />
              <path d="M 24 324 L 936 324" stroke="var(--map-road)" stroke-width="7" stroke-linecap="round" opacity="0.85" />
              <!-- 地铁高架线 -->
              <path d="M 20 112 Q 250 76 470 74 T 940 106" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="9 6" opacity="0.72" />
            </g>

            <!-- 区域地名水墨标注 -->
            <g fill="var(--map-label)" font-size="12" font-weight="600" letter-spacing="1.5">
              <text x="90" y="128">梧桐老巷</text>
              <text x="104" y="258">早市路口</text>
              <text x="412" y="232">槐荫小园</text>
              <text x="616" y="150">南岸旧书馆</text>
              <text x="760" y="134">青砖旧院</text>
              <text x="708" y="320">十字街角</text>
              <text x="150" y="514" fill="var(--map-water-stroke)">清溪江 · QINGXI RIVER</text>
              <text x="394" y="58" fill="var(--accent)" font-size="11">一号线高架弯道</text>
            </g>

            <!-- 动态地标图层 -->
            <g id="map-pins-layer"></g>
          </svg>
        </div>

        <div id="map-quick-strip" class="map-quick-strip" aria-label="快捷地标选择"></div>
      </div>

      <!-- 右侧：地标声景故事与空间调节面板 -->
      <aside id="map-inspector" class="surface-card inspector-card" aria-label="声景故事详情"></aside>
    </div>
  `;

  const svg = root.querySelector<SVGSVGElement>('#city-map-svg')!;
  const pinsLayer = root.querySelector<SVGGElement>('#map-pins-layer')!;
  const quickStripEl = root.querySelector<HTMLDivElement>('#map-quick-strip')!;
  const coordsEl = root.querySelector<HTMLSpanElement>('#map-coords-readout')!;
  const catPillsEl = root.querySelector<HTMLDivElement>('#map-cat-pills')!;
  const activeOnlyBtn = root.querySelector<HTMLButtonElement>('#map-active-only')!;
  const mapSearchInput = root.querySelector<HTMLInputElement>('#map-search')!;
  const inspectorEl = root.querySelector<HTMLElement>('#map-inspector')!;

  root.querySelector<HTMLButtonElement>('#map-go-collect')!.addEventListener('click', () => {
    navigateTo('collect');
  });
  root.querySelector<HTMLButtonElement>('#map-random-mix')!.addEventListener('click', () => {
    void appStore.applyRandomInspirationMix();
  });
  activeOnlyBtn.addEventListener('click', () => {
    activeOnly = !activeOnly;
    activeOnlyBtn.classList.toggle('is-active', activeOnly);
    renderPins();
    renderQuickStrip();
    renderInspector();
  });
  mapSearchInput.addEventListener('input', () => {
    searchQuery = mapSearchInput.value.trim().toLowerCase();
    renderPins();
    renderQuickStrip();
    renderInspector();
  });

  const getVisibleTracks = (): SoundscapeTrack[] => {
    let list = appStore.getAllTracks();
    if (categoryFilter !== 'all') {
      list = list.filter((t) => t.category === categoryFilter);
    }
    if (activeOnly) {
      list = list.filter((t) => appStore.getTrackState(t.id).active);
    }
    if (searchQuery) {
      list = list.filter((t) =>
        `${t.name} ${t.shortName} ${t.location} ${t.weather} ${t.timeOfDay}`.toLowerCase().includes(searchQuery),
      );
    }
    return list;
  };

  const renderCategoryPills = () => {
    const cats: Array<'all' | TrackCategory> = ['all', 'nature', 'city', 'indoor', 'custom'];
    catPillsEl.innerHTML = cats
      .map((c) => {
        const count =
          c === 'all'
            ? appStore.getAllTracks().length
            : appStore.getAllTracks().filter((t) => t.category === c).length;
        return `
          <button
            class="filter-pill ${categoryFilter === c ? 'is-active' : ''}"
            data-map-cat="${c}"
            type="button"
          >${CATEGORY_META[c].label} (${count})</button>
        `;
      })
      .join('');
  };

  const renderPins = () => {
    const tracks = getVisibleTracks();
    pinsLayer.innerHTML = tracks
      .map((t) => {
        const st = appStore.getTrackState(t.id);
        const isSelected = appStore.selectedMapTrackId === t.id;
        const iconPath = TRACK_ICONS[t.id] || TRACK_ICONS.custom;
        return `
          <g
            class="map-pin-group ${st.active ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''} ${t.isCustom ? 'is-custom' : ''}"
            transform="translate(${t.mapX}, ${t.mapY})"
            data-pin-id="${esc(t.id)}"
            role="button"
            tabindex="0"
            aria-label="${esc(t.name)} · ${st.active ? '播放中' : '未开启'}"
          >
            ${
              st.active
                ? '<circle class="pin-ripple" r="18" /><circle class="pin-ripple pin-ripple-2" r="18" />'
                : ''
            }
            <circle class="pin-hit-area" r="28" fill="transparent" />
            <circle class="pin-body" r="17" />
            <g transform="translate(-9, -9)" class="pin-svg-icon">${iconPath}</g>
            <g transform="translate(0, 29)">
              <rect class="pin-label-bg" x="-42" y="-10" width="84" height="20" rx="10" />
              <text class="pin-label-txt" text-anchor="middle" y="4">${esc(t.shortName)}</text>
            </g>
          </g>
        `;
      })
      .join('');
  };

  let renderedInspectorTrackId: string | null = null;

  const renderInspector = () => {
    const tracks = getVisibleTracks();
    let selected = appStore.selectedMapTrackId
      ? appStore.getTrackById(appStore.selectedMapTrackId)
      : undefined;

    if (!selected) {
      selected = appStore.getActiveTracks()[0] || tracks[0];
    }

    if (!selected) {
      renderedInspectorTrackId = null;
      inspectorEl.innerHTML = `
        <div class="empty-block">
          <div class="empty-icon">🎙️</div>
          <h3>还没有自定义的角落收录</h3>
          <p>点击地图任意空白处，或前往收录台录制一段属于你的生活环境声。</p>
          <button id="empty-collect-btn" class="btn btn-primary btn-sm" type="button">前往收录新声景</button>
        </div>
      `;
      inspectorEl.querySelector('#empty-collect-btn')?.addEventListener('click', () => navigateTo('collect'));
      return;
    }

    const st = appStore.getTrackState(selected.id);
    const volPct = Math.round(st.volume * 100);
    const panVal = Math.round(st.pan * 100);
    const catMeta = CATEGORY_META[selected.category];

    // 同一地标原地更新控件，避免拖动音量/声像滑块时重建 DOM 中断触摸
    if (renderedInspectorTrackId === selected.id) {
      const volInput = inspectorEl.querySelector<HTMLInputElement>('#insp-vol');
      const volNum = inspectorEl.querySelector<HTMLSpanElement>('#insp-vol-num');
      const panInput = inspectorEl.querySelector<HTMLInputElement>('#insp-pan');
      const panNum = inspectorEl.querySelector<HTMLSpanElement>('#insp-pan-num');
      const toggleBtn = inspectorEl.querySelector<HTMLButtonElement>('#insp-toggle-btn');
      if (volInput && document.activeElement !== volInput) volInput.value = String(volPct);
      if (volNum) volNum.textContent = `${volPct}%`;
      if (panInput && document.activeElement !== panInput) panInput.value = String(panVal);
      if (panNum) panNum.textContent = panLabel(st.pan);
      if (toggleBtn) {
        toggleBtn.className = `btn ${st.active ? 'btn-accent-live' : 'btn-primary'}`;
        toggleBtn.textContent = st.active ? '❚❚ 暂停此声景' : '▶ 开启此声景';
      }
      return;
    }
    renderedInspectorTrackId = selected.id;

    inspectorEl.innerHTML = `
      <div class="inspector-top">
        <span class="badge-pill">${catMeta.label}</span>
        <span class="mono-num">${esc(selected.timeOfDay)} · ${esc(selected.weather)}</span>
      </div>

      <h3 class="inspector-title">${esc(selected.name)}</h3>
      <div class="inspector-loc">📍 ${esc(selected.location)}</div>

      <blockquote class="inspector-story">“${esc(selected.story)}”</blockquote>

      <div class="inspector-controls">
        <div class="control-line">
          <label for="insp-vol">轨道音量</label>
          <input id="insp-vol" class="studio-slider" type="range" min="0" max="100" value="${volPct}" />
          <span id="insp-vol-num" class="mono-num">${volPct}%</span>
        </div>
        <div class="control-line">
          <label for="insp-pan">立体声像</label>
          <input id="insp-pan" class="studio-slider" type="range" min="-100" max="100" value="${panVal}" />
          <span id="insp-pan-num" class="mono-num">${panLabel(st.pan)}</span>
        </div>
      </div>

      <div class="inspector-actions">
        <button id="insp-toggle-btn" class="btn ${st.active ? 'btn-accent-live' : 'btn-primary'}" type="button">
          ${st.active ? '❚❚ 暂停此声景' : '▶ 开启此声景'}
        </button>
        <button id="insp-mixer-btn" class="btn btn-soft" type="button">🎚️ 去混音台</button>
        <button id="insp-postcard-btn" class="btn btn-outline btn-sm" type="button">🖼️ 存明信片</button>
        ${
          selected.isCustom
            ? `<button id="insp-del-btn" class="btn btn-ghost btn-sm" type="button">🗑️ 移除地标</button>`
            : ''
        }
      </div>

      <div class="inspector-foot-hint">
        💡 提示：多个地标可同时点亮叠加混音，或在地图空白处点击直接钉入你的新录音。
      </div>
    `;

    const currentTrack = selected;
    const trackId = selected.id;
    inspectorEl.querySelector<HTMLButtonElement>('#insp-toggle-btn')!.addEventListener('click', () => {
      void appStore.toggleTrack(trackId);
    });
    inspectorEl.querySelector<HTMLButtonElement>('#insp-mixer-btn')!.addEventListener('click', () => {
      navigateTo('mixer');
    });
    inspectorEl.querySelector<HTMLButtonElement>('#insp-postcard-btn')!.addEventListener('click', () => {
      const activeList = appStore.getActiveTracks();
      const tracksForCard =
        activeList.length > 0
          ? activeList.map((t) => ({
              name: t.name,
              volumePct: Math.round(appStore.getTrackState(t.id).volume * 100),
            }))
          : [{ name: currentTrack.name, volumePct: Math.round(st.volume * 100) }];
      downloadPostcardPng({
        title: currentTrack.name,
        subtitle: `📍 ${currentTrack.location} · ${currentTrack.timeOfDay} ${currentTrack.weather}`,
        coords: mapPointToGeoString(currentTrack.mapX, currentTrack.mapY),
        quote: currentTrack.story,
        badge: CATEGORY_META[currentTrack.category].label,
        tracks: tracksForCard,
        theme: appStore.theme,
      });
      showToast(`已生成「${currentTrack.name}」高清声景明信片 PNG 🖼️`, 'success');
    });
    inspectorEl.querySelector<HTMLInputElement>('#insp-vol')!.addEventListener('input', (e) => {
      const val = Number((e.currentTarget as HTMLInputElement).value);
      inspectorEl.querySelector('#insp-vol-num')!.textContent = `${val}%`;
      void appStore.setTrackVolume(trackId, val / 100);
    });
    inspectorEl.querySelector<HTMLInputElement>('#insp-pan')!.addEventListener('input', (e) => {
      const p = Number((e.currentTarget as HTMLInputElement).value) / 100;
      inspectorEl.querySelector('#insp-pan-num')!.textContent = panLabel(p);
      appStore.setTrackPan(trackId, p);
    });
    inspectorEl.querySelector<HTMLButtonElement>('#insp-del-btn')?.addEventListener('click', () => {
      void appStore.removeCustomTrack(trackId);
    });
  };

  // Map interactions
  catPillsEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-map-cat]');
    if (!btn) return;
    categoryFilter = btn.dataset.mapCat as 'all' | TrackCategory;
    renderCategoryPills();
    renderPins();
    renderInspector();
  });

  svg.addEventListener('mousemove', (e) => {
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 960);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 560);
    coordsEl.textContent = mapPointToGeoString(x, y);
  });

  svg.addEventListener('click', (e) => {
    const pin = (e.target as HTMLElement).closest<SVGGElement>('[data-pin-id]');
    if (pin) {
      const id = pin.dataset.pinId!;
      appStore.selectedMapTrackId = id;
      void appStore.toggleTrack(id);
      return;
    }
    // 手机端窄屏避免误触空白地图直接跳走，可通过上方「收录新声景」按钮进入
    if (window.innerWidth <= 760) {
      return;
    }
    // Click blank area -> jump to collect page with pre-filled map coords
    const rect = svg.getBoundingClientRect();
    const x = Math.max(40, Math.min(920, Math.round(((e.clientX - rect.left) / rect.width) * 960)));
    const y = Math.max(40, Math.min(520, Math.round(((e.clientY - rect.top) / rect.height) * 560)));
    navigateTo('collect', { x, y });
  });

  const renderQuickStrip = () => {
    const tracks = getVisibleTracks();
    quickStripEl.innerHTML = tracks
      .map((t) => {
        const st = appStore.getTrackState(t.id);
        const isSelected = appStore.selectedMapTrackId === t.id;
        return `
          <button
            class="map-quick-chip ${st.active ? 'is-active' : ''} ${isSelected ? 'is-selected' : ''}"
            data-quick-track="${esc(t.id)}"
            type="button"
          >
            <span class="status-led ${st.active ? 'is-live' : ''}"></span>
            <span>${esc(t.shortName)}</span>
          </button>
        `;
      })
      .join('');
  };

  quickStripEl.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-quick-track]');
    if (!btn) return;
    const id = btn.dataset.quickTrack!;
    appStore.selectedMapTrackId = id;
    void appStore.toggleTrack(id);
  });

  const sync = () => {
    renderCategoryPills();
    renderPins();
    renderQuickStrip();
    renderInspector();
  };

  sync();
  return appStore.subscribe(sync);
}
