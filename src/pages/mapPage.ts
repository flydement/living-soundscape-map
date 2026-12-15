import { cityscape } from '../components/cityscape';
import { CATEGORY_META, mapPointToGeoString, TRACK_ICONS } from '../data/soundscapes';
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
    <div class="page-head-row map-heading">
      <div>
        <h2 class="page-title">南岸旧城 · 声景地图</h2>
        <p class="page-desc">点选地标，听听街角的声音。可叠加混音，点击地图空白处收录新声音。</p>
      </div>
      <div class="page-head-actions">
        <button id="map-random-mix" class="btn btn-soft btn-sm" type="button"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h3c5 0 7 12 12 12h3m-4-4 4 4-4 4M3 18h3q2 0 4-3m4-7q2-2 4-2h3m-4-4 4 4-4 4"/></svg> 随机混音</button>
        <button id="map-go-collect" class="btn btn-primary btn-sm" type="button">＋ 收录新声景</button>
      </div>
    </div>

    <div class="map-page-grid">
      <!-- 左侧：互动矢量社区地图 -->
      <div class="surface-card map-card">
        <div class="map-card-bar">
          <div id="map-cat-pills" class="pill-group" role="group" aria-label="按声景类别筛选"></div>
          <input id="map-search" class="inline-search-input map-search-input" type="search" placeholder="搜索地标、天气、地点" aria-label="搜索地图声景地标" />
        </div>
        <div class="map-bar-tools">
          <button id="map-active-only" class="filter-pill" type="button" aria-pressed="false">仅看已开启</button>
          <span id="map-count" aria-live="polite"></span>
          <span class="map-instruction">左右滑动地图</span>
          <span id="map-coords-readout" class="mono-num">31°14′12″N · 121°28′40″E</span>
          <button id="map-zoom" class="filter-pill" type="button" aria-controls="city-map-svg">查看全图</button>
        </div>
        <div class="map-svg-stage">
          <svg id="city-map-svg" class="city-map-svg" viewBox="0 0 960 560" role="group" aria-label="南岸旧城生活声景矢量地图">
            <defs>
              <pattern id="pat-water" width="18" height="12" patternUnits="userSpaceOnUse">
                <path d="M0 6 Q4.5 3.5 9 6 T18 6" fill="none" stroke="var(--map-water-stroke)" stroke-width="0.9" opacity="0.35" />
              </pattern>
              <pattern id="lots" width="112" height="86" patternUnits="userSpaceOnUse" patternTransform="rotate(-12)">
                <g fill="var(--map-block)" stroke="var(--map-block-stroke)" stroke-width=".6">
                  <path d="M4 4h62v14H19v19H4zM74 4h32v32H74zM4 46h28v34H4zM40 46h66v34H91V60H40z"/>
                </g>
              </pattern>
              <pattern id="grove" width="41" height="38" patternUnits="userSpaceOnUse">
                <g fill="var(--map-park-stroke)" opacity=".32">
                  <circle cx="11" cy="9" r="7"/><circle cx="30" cy="28" r="9"/>
                </g>
              </pattern>
            </defs>

            <!-- 基底画布 -->
            <rect x="0" y="0" width="960" height="560" fill="var(--map-terrain)" />

            <rect width="960" height="560" fill="url(#lots)" opacity=".65"/>
            <defs><path id="hills" d="M0 0H400Q314 94 145 84T0 177ZM687 0H960V79Q823 31 687 0M0 291Q64 346 211 371T521 409L482 488H0Z"/></defs>
            <use href="#hills" fill="var(--map-park)"/>
            <use href="#hills" fill="url(#grove)" opacity=".36"/>

            <!-- 清溪江水域 -->
            <g>
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="var(--map-water)" />
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488 L 970 570 L -10 570 Z" fill="url(#pat-water)" />
              <path d="M -10 392 C 125 402, 230 434, 348 458 C 462 480, 575 462, 698 494 C 792 520, 875 510, 970 488" fill="none" stroke="var(--map-water-stroke)" stroke-width="2.2" />
            </g>

            <!-- 槐荫小园绿地 -->
            <g>
              <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="var(--map-park)" stroke="var(--map-park-stroke)" stroke-width="1.3" stroke-opacity="0.4" />
              <path d="M 374 220 C 425 202, 515 200, 558 232 C 590 258, 584 328, 540 350 C 488 378, 408 368, 372 330 C 344 300, 346 234, 374 220 Z" fill="url(#grove)" />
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
              <path d="M0 160L304 96 594 96 960 164M0 334L304 324M734 125L732 462M46 0L137 404M304 395L594 346 960 456M854 0L931 495" stroke="var(--map-road)" stroke-width="7"/>
              <path d="M 20 112 Q 250 76 470 74 T 940 106" stroke="var(--map-road)" stroke-width="9"/>
              <!-- 地铁高架线 -->
              <path d="M 20 112 Q 250 76 470 74 T 940 106" stroke="var(--accent)" stroke-width="2.4" stroke-dasharray="9 6" opacity="0.72" />
            </g>

            <!-- 区域地名水墨标注 -->
            <g fill="var(--map-label)" font-size="12" font-weight="600" letter-spacing="1.5">
              <text x="174" y="121">梧桐老巷</text>
              <text x="632" y="144">南岸旧书馆</text>
              <text x="804" y="416">十字街角</text>
              <text x="82" y="490" fill="var(--map-water-stroke)">清溪江 · QINGXI RIVER</text>
              <text x="396" y="36" fill="var(--accent)">一号线高架弯道</text>
            </g>
            <g transform="translate(46 51)" fill="var(--map-label)">
              <text y="-18" text-anchor="middle" font-size="14" font-weight="700">N</text>
              <path d="M0 -12L9 15 0 9 -9 15Z"/><path fill="white" d="M0 -5V8L6 12Z"/>
            </g>
            <g transform="translate(374 502)" fill="var(--map-road)" stroke="var(--map-water-stroke)" stroke-width="1.5">
              <path d="M-18 0H20L13 7H-11ZM-10 0V-8H8V0M-4-8V-14H0V-8M-28 5H-19M-40 1H-25"/>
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
    sync(true);
  });
  mapSearchInput.addEventListener('input', () => {
    searchQuery = mapSearchInput.value.trim().toLowerCase();
    sync();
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

  const stage = root.querySelector<HTMLElement>('.map-svg-stage')!;
  const zoom = root.querySelector<HTMLButtonElement>('#map-zoom')!;
  const countEl = root.querySelector<HTMLElement>('#map-count')!;
  const revealTrack = (track: SoundscapeTrack) => {
    stage.scrollLeft = track.mapX / 960 * svg.clientWidth - stage.clientWidth / 2;
  };
  zoom.addEventListener('click', () => {
    const overview = stage.classList.toggle('overview');
    zoom.textContent = overview ? '放大地图' : '查看全图';
    if (!overview && selected) revealTrack(selected);
  });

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
            class="filter-pill"
            data-map-cat="${c}"
            type="button"
          >${c === 'all' ? '全部' : `<span style="--dot:${CATEGORY_META[c].color}"></span>${CATEGORY_META[c].label}`} ${count}</button>
        `;
      })
      .join('');
  };

  const renderPins = (tracks: SoundscapeTrack[]) => {
    pinsLayer.innerHTML = tracks
      .map((t) => {
        const iconPath = TRACK_ICONS[t.id] || TRACK_ICONS.custom;
        return `
          <g
            class="map-pin-group"
            transform="translate(${t.mapX}, ${t.mapY})"
            style="--pin:${CATEGORY_META[t.category].color}"
            data-pin-id="${esc(t.id)}"
            role="button"
            tabindex="0"
            aria-label="${esc(t.name)}"
          >
            <circle class="pin-ripple" r="18" /><circle class="pin-ripple pin-ripple-2" r="18" />
            <circle class="pin-hit-area" r="28" fill="transparent" />
            <circle class="pin-body" r="20" />
            <g transform="translate(-11, -11) scale(1.22)" class="pin-svg-icon">${iconPath}</g>
            <g transform="translate(0, 33)">
              <rect class="pin-label-bg" x="-43" y="-11" width="86" height="22" rx="7" />
              <text class="pin-label-txt" text-anchor="middle" y="5">${esc(t.shortName)}</text>
            </g>
          </g>
        `;
      })
      .join('');
  };

  let renderedInspectorTrackId: string | null = null;

  let emptyMessage = '';
  let selected: SoundscapeTrack | undefined;
  const renderInspector = (selected: SoundscapeTrack | undefined) => {
    if (!selected) {
      renderedInspectorTrackId = null;
      const noRecordings = categoryFilter === 'custom' && !appStore.getAllTracks().some(t => t.isCustom);
      const noneActive = activeOnly && !appStore.getActiveTracks().length;
      const message = noRecordings ? '还没有自己的录音' : noneActive ? '当前没有开启的声景' : '没有匹配的地标';
      if (message === emptyMessage) return;
      emptyMessage = message;
      quickStripEl.innerHTML = `<span>${message}</span><button class="btn btn-soft btn-sm" id="reset-map">清除筛选</button>`;
      quickStripEl.querySelector('#reset-map')!.addEventListener('click', () => {
        categoryFilter = 'all';
        searchQuery = mapSearchInput.value = '';
        activeOnly = false;
        sync();
        mapSearchInput.focus();
      });
      inspectorEl.innerHTML = `
        <div class="empty-block">
          <h3>${message}</h3>
          <p>${noRecordings ? '录下身边的声音，在地图上留下第一个坐标。' : '清除筛选后，从全部地标中选择想听的声音。'}</p>
          <a class="btn btn-primary btn-sm" href="#/collect">收录新声景</a>
        </div>`;
      return;
    }

    emptyMessage = '';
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
      ${cityscape(selected)}
      <div class="inspector-top">
        <span class="badge-pill">${catMeta.label}</span>
        <span class="mono-num">${esc(selected.timeOfDay)} · ${esc(selected.weather)}</span>
      </div>

      <h3 class="inspector-title">${esc(selected.name)}</h3>
      <div class="inspector-loc">${esc(selected.location)}</div>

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

    `;

    const currentTrack = selected;
    const trackId = selected.id;
    inspectorEl.querySelector<HTMLButtonElement>('#insp-toggle-btn')!.addEventListener('click', () => {
      appStore.selectedMapTrackId = trackId;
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
        subtitle: `${currentTrack.location} · ${currentTrack.timeOfDay} ${currentTrack.weather}`,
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
    sync(true);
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

  const renderQuickStrip = (tracks: SoundscapeTrack[]) => {
    quickStripEl.innerHTML = tracks
      .map((t) => {
        return `
          <button
            class="map-quick-chip"
            data-quick-track="${esc(t.id)}"
            type="button"
          >
            <span class="status-led"></span>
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
    if (selected?.id === id) revealTrack(selected);
    void appStore.toggleTrack(id);
  });

  svg.addEventListener('keydown', (e) => {
    const pin = (e.target as Element).closest<SVGGElement>('[data-pin-id]');
    if (!pin || (e.key !== 'Enter' && e.code !== 'Space')) return;
    e.preventDefault();
    if (e.repeat) return;
    appStore.selectedMapTrackId = pin.dataset.pinId!;
    void appStore.toggleTrack(pin.dataset.pinId!);
  });

  let previous: SoundscapeTrack[] = [];
  let previousTotal = -1;
  let previousActive: boolean[] = [];
  const sync = (filterChanged = false) => {
    const tracks = getVisibleTracks();
    const total = appStore.getAllTracks().length;
    if (total !== previousTotal) {
      filterChanged = true;
      renderCategoryPills();
      previousTotal = total;
    }
    const changed = previous.length !== tracks.length || tracks.some((t, i) => previous[i] !== t);
    const activeFlags = tracks.map(t => appStore.getTrackState(t.id).active);
    const lastSelected = selected;
    selected = tracks.find(t => t.id === appStore.selectedMapTrackId)
      ?? tracks.find((_, i) => activeFlags[i]) ?? tracks[0];
    // 音量、声像和计时器更新时保留地标焦点与波纹动画。
    const samePlayback = activeFlags.every((v, i) => v === previousActive[i]);
    if (!filterChanged && selected && !changed && lastSelected === selected && samePlayback) {
      renderInspector(selected);
      return;
    }
    previousActive = activeFlags;
    for (const btn of catPillsEl.querySelectorAll<HTMLButtonElement>('button')) {
      const current = btn.dataset.mapCat === categoryFilter;
      btn.classList.toggle('is-active', current);
      btn.setAttribute('aria-pressed', String(current));
    }
    activeOnlyBtn.classList.toggle('is-active', activeOnly);
    activeOnlyBtn.setAttribute('aria-pressed', String(activeOnly));
    if (changed) {
      previous = tracks;
      renderPins(tracks);
      renderQuickStrip(tracks);
      quickStripEl.scrollLeft = 0;
    }
    if (selected && (changed || lastSelected !== selected)) revealTrack(selected);
    countEl.textContent = `${tracks.length} / ${total} 个地标`;
    if (selected) {
      tracks.forEach((track, i) => {
        const active = activeFlags[i];
        const pin = pinsLayer.children[i];
        const chip = quickStripEl.children[i];
        for (const el of [pin, chip]) {
          el.classList.toggle('is-active', active);
          el.classList.toggle('is-selected', track === selected);
          el.setAttribute('aria-pressed', String(active));
        }
        chip.firstElementChild!.classList.toggle('is-live', active);
      });
    }
    renderInspector(selected);
  };

  sync();
  return appStore.subscribe(sync);
}
