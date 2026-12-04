/**
 * 角落留声机 · 私人生活声景地图 (Living Soundscape Map)
 * Main Application Controller
 */

(function () {
  'use strict';

  const STORAGE_KEYS = {
    RECIPES: 'living_soundscape_recipes_v1',
    CUSTOM_TRACKS: 'living_soundscape_custom_tracks_v1'
  };

  /* --------------------------------------------------------------------------
     Minimalist Line-Art SVG Icons (Braun / Archival Cartography Style)
     -------------------------------------------------------------------------- */
  const TRACK_ICONS = {
    'balcony-rain':
      '<path d="M4.5 9.5a3.5 3.5 0 0 1 6.7-1.2A2.8 2.8 0 1 1 13 13.5H5.5a2.5 2.5 0 0 1-1-4Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M6.5 15.2l-1 1.8M10 15.2l-1 1.8M13.2 15.2l-1 1.8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
    'breakfast-steam':
      '<path d="M4 9.5h8.5v3.2a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 12.7V9.5Z" stroke="currentColor" stroke-width="1.35"/><path d="M12.5 10.5h1.5a1.5 1.5 0 0 1 0 3h-1.5" stroke="currentColor" stroke-width="1.35"/><path d="M6.8 6.8c0-1 .8-1.4.8-2.4M10 6.8c0-1 .8-1.4.8-2.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    'late-subway':
      '<rect x="4.5" y="3.5" width="9" height="10" rx="2" stroke="currentColor" stroke-width="1.35"/><path d="M4.5 8.5h9M7 11.2h.1M11 11.2h.1M6.5 13.5L5 16M11.5 13.5L13 16" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
    'afternoon-fan':
      '<circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.3"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="M9 3.6c1.5 1.2 1.8 3 0 5.4M14.2 9c-1.2 1.5-3 1.8-5.2 0M9 14.4c-1.5-1.2-1.8-3 0-5.4M3.8 9c1.2-1.5 3-1.8 5.2 0" stroke="currentColor" stroke-width="1.15"/>',
    'winter-hearth':
      '<path d="M9.4 3.2c.5 2.4-2.2 3.6-2.2 6.2 0 1.4 1 2.4 2.2 2.4s2.2-1 2.2-2.4c0-.8-.3-1.5-.8-2.1 1.8 1 2.8 2.6 2.8 4.4A4.6 4.6 0 0 1 9 16.3a4.6 4.6 0 0 1-4.6-4.6c0-3.2 2.6-5.2 5-8.5Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',
    'library-clock':
      '<circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.35"/><path d="M9 5.8V9l2.4 1.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>',
    'dusk-river':
      '<path d="M2.8 7.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3M2.8 11.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
    'midnight-konbini':
      '<path d="M3.5 7.2h11v7.3h-11V7.2Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M3 7.2l1.2-3h9.6l1.2 3M7.2 14.5v-4.2h3.6v4.2" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/>',
    custom:
      '<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="9" r="1.8" fill="currentColor"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>'
  };

  /* --------------------------------------------------------------------------
     8 Built-in Soundscape Landmarks
     -------------------------------------------------------------------------- */
  const BUILTIN_TRACKS = [
    {
      id: 'balcony-rain',
      name: '阳台雨打铁皮',
      shortName: '阳台雨声',
      location: '梧桐老巷 · 四楼东晒台',
      timeOfDay: '21:40',
      weather: '微雨傍晚',
      story: '雨点落上防盗网顶的镀锌铁皮，密密匝匝又带着金属的温柔回响，让人只想倒一杯热茶留在屋檐下。',
      mapX: 154,
      mapY: 164,
      defaultVolume: 0.65,
      isCustom: false
    },
    {
      id: 'breakfast-steam',
      name: '早餐店蒸汽与杯盏',
      shortName: '早餐蒸汽',
      location: '早市路口 · 阿婆豆浆铺',
      timeOfDay: '06:35',
      weather: '清晨薄雾',
      story: '竹笼屉掀起一团温热白雾，热豆浆冲进青花瓷碗，汤匙轻碰碗沿，是一整座旧城刚刚醒来的声音。',
      mapX: 196,
      mapY: 292,
      defaultVolume: 0.58,
      isCustom: false
    },
    {
      id: 'late-subway',
      name: '深夜末班地铁过弯',
      shortName: '末班地铁',
      location: '一号线 · 高架弯道',
      timeOfDay: '23:48',
      weather: '深夜微风',
      story: '空荡的车厢轻轻摇晃，铁轨接缝传来稳稳的“咔哒、咔哒”，窗外掠过稀疏的暖黄路灯，心里反而踏实下来。',
      mapX: 468,
      mapY: 74,
      defaultVolume: 0.6,
      isCustom: false
    },
    {
      id: 'afternoon-fan',
      name: '午后老式风扇与蝉鸣',
      shortName: '老风扇蝉鸣',
      location: '槐荫小园 · 老树屋檐',
      timeOfDay: '14:20',
      weather: '晴朗午后',
      story: '墨绿色摇头电扇慢悠悠地送来一阵又一阵风，窗外高枝上的蝉鸣隔着纱窗变得很轻，时光像被拉长了半拍。',
      mapX: 462,
      mapY: 264,
      defaultVolume: 0.56,
      isCustom: false
    },
    {
      id: 'winter-hearth',
      name: '冬夜炉火噼啪',
      shortName: '冬夜炉火',
      location: '青砖旧院 · 西厢暖炉',
      timeOfDay: '22:15',
      weather: '寒夜室内',
      story: '干透的松木在炉膛里偶尔爆出清脆的一星噼啪，橘红火光贴着青砖墙晃动，把窗外的冷风隔在门外。',
      mapX: 806,
      mapY: 184,
      defaultVolume: 0.55,
      isCustom: false
    },
    {
      id: 'library-clock',
      name: '图书馆翻书与旧钟',
      shortName: '旧馆钟摆',
      location: '南岸旧书馆 · 二楼阅览室',
      timeOfDay: '16:05',
      weather: '静谧室内',
      story: '斜阳落在长木桌上，墙角老座钟以每秒一次的沉稳木质滴答守着安静，偶尔有人轻轻翻过一页泛黄的纸。',
      mapX: 655,
      mapY: 188,
      defaultVolume: 0.52,
      isCustom: false
    },
    {
      id: 'dusk-river',
      name: '黄昏江边微浪',
      shortName: '黄昏江浪',
      location: '清溪江岸 · 石阶渡口',
      timeOfDay: '18:30',
      weather: '市井黄昏',
      story: '晚霞沉入江面，微浪一排排漫过潮湿的石阶又退去，风里带着淡淡的水汽与远岸归船的余波。',
      mapX: 266,
      mapY: 444,
      defaultVolume: 0.58,
      isCustom: false
    },
    {
      id: 'midnight-konbini',
      name: '凌晨便利店微鸣',
      shortName: '凌晨便利店',
      location: '十字街角 · 24H 便利店',
      timeOfDay: '02:15',
      weather: '凌晨微凉',
      story: '冰柜压缩机发出低沉温暖的嗡鸣，关东煮冒着细微热气，自动门偶尔轻响一声柔和风铃，迎进一位夜归人。',
      mapX: 742,
      mapY: 356,
      defaultVolume: 0.54,
      isCustom: false
    }
  ];

  /* --------------------------------------------------------------------------
     4 Curated Built-in Scene Recipes (场景配方预设)
     -------------------------------------------------------------------------- */
  const BUILTIN_PRESETS = [
    {
      id: 'rainy-writing',
      name: '雨夜写稿',
      desc: '阳台雨声 · 旧馆钟摆 · 微弱炉火',
      mix: {
        'balcony-rain': 0.68,
        'library-clock': 0.44,
        'winter-hearth': 0.28
      }
    },
    {
      id: 'sunday-morning',
      name: '周日赖床',
      desc: '早市蒸汽 · 老风扇 · 屋檐细雨',
      mix: {
        'breakfast-steam': 0.58,
        'afternoon-fan': 0.36,
        'balcony-rain': 0.24
      }
    },
    {
      id: 'midnight-commute',
      name: '深夜赶路',
      desc: '末班地铁 · 24H便利店 · 夜江微浪',
      mix: {
        'late-subway': 0.62,
        'midnight-konbini': 0.48,
        'dusk-river': 0.22
      }
    },
    {
      id: 'afternoon-drift',
      name: '午后发呆',
      desc: '老风扇蝉鸣 · 黄昏江浪 · 翻书旧钟',
      mix: {
        'afternoon-fan': 0.56,
        'dusk-river': 0.52,
        'library-clock': 0.30
      }
    }
  ];

  /* --------------------------------------------------------------------------
     Application State
     -------------------------------------------------------------------------- */
  const engine = new window.LivingSoundscapeEngine();

  const state = {
    customTracks: [],
    savedRecipes: [],
    trackStates: new Map(), // id -> { active: boolean, volume: number }
    selectedLandmarkId: null,
    activePresetId: null,
    visualizerMode: 'wave', // 'wave' | 'spec'
    masterVolume: 0.8,
    isMuted: false,

    // Focus/Sleep Timer
    timerTotalSec: 0,
    timerRemainingSec: 0,
    timerIntervalId: null,
    timerFading: false,

    // Record / Collect Modal
    pendingCoords: { x: 480, y: 310 },
    captureMode: 'mic', // 'mic' | 'file'
    capturedDataUrl: null,
    mediaRecorder: null,
    mediaStream: null,
    recordedChunks: [],
    recordStartTs: 0,
    recordTimerId: null,
    micAnalyserCtx: null,
    micMeterRafId: null
  };

  /* --------------------------------------------------------------------------
     DOM References
     -------------------------------------------------------------------------- */
  const dom = {
    statusLed: document.getElementById('audio-status-led'),
    statusText: document.getElementById('audio-status-text'),
    btnOpenRecordModal: document.getElementById('btn-open-record-modal'),

    mapSvg: document.getElementById('soundscape-map-svg'),
    mapLandmarksLayer: document.getElementById('map-landmarks-layer'),
    mapTempMarker: document.getElementById('map-temp-marker'),
    mapCursorCoords: document.getElementById('map-cursor-coords'),

    storyCard: document.getElementById('story-card'),
    storyWeatherTag: document.getElementById('story-weather-tag'),
    storyTimeTag: document.getElementById('story-time-tag'),
    storyTitle: document.getElementById('story-title'),
    storyLocation: document.getElementById('story-location'),
    storyMemory: document.getElementById('story-memory'),
    btnCloseStory: document.getElementById('btn-close-story'),
    btnStoryToggle: document.getElementById('btn-story-toggle'),
    storyVolumeSlider: document.getElementById('story-volume-slider'),
    storyVolValue: document.getElementById('story-vol-value'),
    btnStoryDelete: document.getElementById('btn-story-delete'),

    builtinPresetsList: document.getElementById('builtin-presets-list'),
    btnOpenSaveRecipe: document.getElementById('btn-open-save-recipe'),
    saveRecipeForm: document.getElementById('save-recipe-form'),
    recipeNameInput: document.getElementById('recipe-name-input'),
    btnCancelSaveRecipe: document.getElementById('btn-cancel-save-recipe'),
    savedRecipesSection: document.getElementById('saved-recipes-section'),
    savedRecipesList: document.getElementById('saved-recipes-list'),

    timerDisplay: document.getElementById('timer-display'),
    timerStatusCaption: document.getElementById('timer-status-caption'),
    timerProgressBar: document.getElementById('timer-progress-bar'),
    timerButtons: document.querySelectorAll('.timer-chip[data-minutes]'),
    timerBtnCancel: document.getElementById('timer-btn-cancel'),

    visualizerCanvas: document.getElementById('audio-visualizer-canvas'),
    masterDbReadout: document.getElementById('master-db-readout'),
    scopeActiveSummary: document.getElementById('scope-active-summary'),
    btnVizWave: document.getElementById('btn-viz-wave'),
    btnVizSpec: document.getElementById('btn-viz-spec'),

    btnMasterMute: document.getElementById('btn-master-mute'),
    iconVolumeOn: document.getElementById('icon-volume-on'),
    iconVolumeMuted: document.getElementById('icon-volume-muted'),
    masterMuteLabel: document.getElementById('master-mute-label'),
    masterVolumeSlider: document.getElementById('master-volume-slider'),
    masterVolValue: document.getElementById('master-vol-value'),
    btnClearMix: document.getElementById('btn-clear-mix'),

    mixerTrackCount: document.getElementById('mixer-track-count'),
    mixerChannelsList: document.getElementById('mixer-channels-list'),

    // Record Modal
    recordModalBackdrop: document.getElementById('record-modal-backdrop'),
    btnCloseRecordModal: document.getElementById('btn-close-record-modal'),
    btnCancelRecordModal: document.getElementById('btn-cancel-record-modal'),
    recordCoordsLabel: document.getElementById('record-coords-label'),
    tabMicCapture: document.getElementById('tab-mic-capture'),
    tabFileUpload: document.getElementById('tab-file-upload'),
    panelMicCapture: document.getElementById('panel-mic-capture'),
    panelFileUpload: document.getElementById('panel-file-upload'),
    recLed: document.getElementById('rec-led'),
    recStatusText: document.getElementById('rec-status-text'),
    recTimerReadout: document.getElementById('rec-timer-readout'),
    micLevelFill: document.getElementById('mic-level-fill'),
    btnStartRecording: document.getElementById('btn-start-recording'),
    btnStopRecording: document.getElementById('btn-stop-recording'),
    btnResetRecording: document.getElementById('btn-reset-recording'),
    recorderNotice: document.getElementById('recorder-notice'),

    fileDropzone: document.getElementById('file-dropzone'),
    customAudioFileInput: document.getElementById('custom-audio-file-input'),
    uploadFilenameDisplay: document.getElementById('upload-filename-display'),
    capturePreviewBox: document.getElementById('capture-preview-box'),
    capturePreviewAudio: document.getElementById('capture-preview-audio'),

    customSoundscapeForm: document.getElementById('custom-soundscape-form'),
    inputSoundTitle: document.getElementById('input-sound-title'),
    inputSoundLocation: document.getElementById('input-sound-location'),
    inputSoundWeather: document.getElementById('input-sound-weather'),
    inputSoundTime: document.getElementById('input-sound-time'),
    inputSoundMemory: document.getElementById('input-sound-memory'),
    btnSaveCustomSound: document.getElementById('btn-save-custom-sound'),

    toastContainer: document.getElementById('toast-container')
  };

  /* --------------------------------------------------------------------------
     Helpers & Persistence
     -------------------------------------------------------------------------- */
  function getAllTracks() {
    return [...BUILTIN_TRACKS, ...state.customTracks];
  }

  function findTrackById(id) {
    return getAllTracks().find((t) => t.id === id) || null;
  }

  function formatCoordsFromSvg(x, y) {
    // Map SVG (0..960, 0..560) to poetic archival coordinates near 31°14'N, 121°28'E
    const latSec = Math.round(58 - (y / 560) * 48);
    const lonSec = Math.round(12 + (x / 960) * 52);
    const pad = (n) => String(Math.max(0, Math.min(59, n))).padStart(2, '0');
    return `31°14′${pad(latSec)}″N · 121°28′${pad(lonSec)}″E`;
  }

  function updateSliderVisual(slider) {
    if (!slider) return;
    const min = Number(slider.min || 0);
    const max = Number(slider.max || 100);
    const val = Number(slider.value || 0);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    slider.style.setProperty('--val', `${pct}%`);
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = message;
    dom.toastContainer.appendChild(el);
    window.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.28s ease';
      window.setTimeout(() => el.remove(), 300);
    }, 3000);
  }

  function loadPersistedData() {
    try {
      const rawRecipes = localStorage.getItem(STORAGE_KEYS.RECIPES);
      if (rawRecipes) {
        const parsed = JSON.parse(rawRecipes);
        if (Array.isArray(parsed)) state.savedRecipes = parsed;
      }
    } catch (_) {
      state.savedRecipes = [];
    }

    try {
      const rawTracks = localStorage.getItem(STORAGE_KEYS.CUSTOM_TRACKS);
      if (rawTracks) {
        const parsed = JSON.parse(rawTracks);
        if (Array.isArray(parsed)) {
          state.customTracks = parsed.filter((t) => t && t.id && t.audioDataUrl);
          state.customTracks.forEach((t) => {
            engine.registerCustomAudio(t.id, t.audioDataUrl);
          });
        }
      }
    } catch (_) {
      state.customTracks = [];
    }
  }

  function saveRecipesToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.RECIPES, JSON.stringify(state.savedRecipes));
    } catch (_) {
      showToast('本地存储空间不足，配方仅在当前会话生效');
    }
  }

  function saveCustomTracksToStorage() {
    try {
      localStorage.setItem(STORAGE_KEYS.CUSTOM_TRACKS, JSON.stringify(state.customTracks));
      return true;
    } catch (_) {
      showToast('音频文件较大，已加入本次混音，但未能永久写入浏览器本地缓存');
      return false;
    }
  }

  function initTrackStates() {
    getAllTracks().forEach((track) => {
      if (!state.trackStates.has(track.id)) {
        state.trackStates.set(track.id, {
          active: false,
          volume: track.defaultVolume || 0.6
        });
      }
    });
  }

  /* --------------------------------------------------------------------------
     Core Audio Control Actions
     -------------------------------------------------------------------------- */
  async function setTrackActive(trackId, active, explicitVolume) {
    const track = findTrackById(trackId);
    if (!track) return;

    const current = state.trackStates.get(trackId) || {
      active: false,
      volume: track.defaultVolume || 0.6
    };

    const nextVol =
      typeof explicitVolume === 'number'
        ? Math.max(0, Math.min(1, explicitVolume))
        : current.volume > 0.02
          ? current.volume
          : track.defaultVolume || 0.6;

    const nextActive = Boolean(active) && nextVol > 0.005;

    state.trackStates.set(trackId, {
      active: nextActive,
      volume: nextVol
    });

    try {
      await engine.setTrackState(trackId, nextActive, nextVol);
    } catch (err) {
      state.trackStates.set(trackId, { active: false, volume: nextVol });
      showToast(`无法播放「${track.name}」：${err.message || '音频解码失败'}`);
    }

    state.activePresetId = null;
    syncAllUI();
  }

  async function toggleTrack(trackId) {
    const current = state.trackStates.get(trackId);
    const nextActive = !(current && current.active);
    await setTrackActive(trackId, nextActive);
  }

  async function updateTrackVolume(trackId, normalizedVol) {
    const vol = Math.max(0, Math.min(1, normalizedVol));
    const current = state.trackStates.get(trackId) || { active: false, volume: 0.6 };
    const shouldBeActive = vol > 0.005;

    state.trackStates.set(trackId, {
      active: shouldBeActive,
      volume: vol
    });

    try {
      await engine.setTrackState(trackId, shouldBeActive, vol);
    } catch (err) {
      showToast(`音量调节失败：${err.message || '音频引擎异常'}`);
    }

    state.activePresetId = null;
    syncAllUI();
  }

  async function applyMixPreset(presetId, mixMap, label) {
    // Stop tracks not included in mixMap, start/adjust tracks in mixMap
    const allTracks = getAllTracks();
    const tasks = allTracks.map(async (track) => {
      const targetVol = mixMap[track.id];
      if (typeof targetVol === 'number' && targetVol > 0.005) {
        state.trackStates.set(track.id, { active: true, volume: targetVol });
        await engine.setTrackState(track.id, true, targetVol);
      } else {
        const prev = state.trackStates.get(track.id) || {
          active: false,
          volume: track.defaultVolume || 0.6
        };
        state.trackStates.set(track.id, { active: false, volume: prev.volume });
        engine.stopTrack(track.id);
      }
    });

    await Promise.all(tasks);

    // If user was muted, unmute cleanly on preset selection
    if (state.isMuted) {
      state.isMuted = false;
      engine.setMuted(false);
    }

    state.activePresetId = presetId;
    syncAllUI();
    if (label) {
      showToast(`已切换场景配方「${label}」`);
    }
  }

  function clearAllMix() {
    engine.stopAll();
    state.trackStates.forEach((st, id) => {
      state.trackStates.set(id, { active: false, volume: st.volume });
    });
    state.activePresetId = null;
    syncAllUI();
  }

  function toggleMasterMute() {
    state.isMuted = !state.isMuted;
    engine.setMuted(state.isMuted);
    syncAllUI();
  }

  /* --------------------------------------------------------------------------
     Render: SVG Interactive Map Landmarks
     -------------------------------------------------------------------------- */
  function renderMapLandmarks() {
    const ns = 'http://www.w3.org/2000/svg';
    dom.mapLandmarksLayer.innerHTML = '';

    getAllTracks().forEach((track) => {
      const st = state.trackStates.get(track.id) || { active: false, volume: 0.6 };
      const isSelected = state.selectedLandmarkId === track.id;

      const g = document.createElementNS(ns, 'g');
      g.setAttribute('class', `landmark-pin${st.active ? ' is-active' : ''}${isSelected ? ' is-selected' : ''}${track.isCustom ? ' is-custom' : ''}`);
      g.setAttribute('transform', `translate(${track.mapX}, ${track.mapY})`);
      g.setAttribute('data-track-id', track.id);
      g.setAttribute('role', 'button');
      g.setAttribute('tabindex', '0');
      g.setAttribute('id', `map-pin-${track.id}`);
      g.setAttribute('aria-label', `${track.name}（${track.location}），${st.active ? '播放中，点击暂停并查看故事' : '点击播放并查看故事'}`);

      // Gentle concentric acoustic ripple rings (animated when .is-active)
      const ripple1 = document.createElementNS(ns, 'circle');
      ripple1.setAttribute('class', 'pin-ripple pin-ripple-1');
      ripple1.setAttribute('r', '17');

      const ripple2 = document.createElementNS(ns, 'circle');
      ripple2.setAttribute('class', 'pin-ripple pin-ripple-2');
      ripple2.setAttribute('r', '17');

      // Selection halo ring
      const selRing = document.createElementNS(ns, 'circle');
      selRing.setAttribute('class', 'pin-selection-ring');
      selRing.setAttribute('r', '21');
      selRing.setAttribute('fill', 'none');
      selRing.setAttribute('stroke', '#C46D3B');
      selRing.setAttribute('stroke-width', '1.5');
      selRing.setAttribute('stroke-dasharray', '3 2.5');

      // Pin body circle
      const body = document.createElementNS(ns, 'g');
      body.setAttribute('class', 'pin-body');
      body.setAttribute('filter', 'url(#pin-shadow)');

      const circle = document.createElementNS(ns, 'circle');
      circle.setAttribute('r', '16');
      const activeFill = track.isCustom ? '#C46D3B' : '#3B5E54';
      circle.setAttribute('fill', st.active ? activeFill : '#FCFBF8');
      circle.setAttribute('stroke', st.active ? activeFill : '#1A1F24');
      circle.setAttribute('stroke-width', st.active ? '1.6' : '1.25');

      // Minimal line-art icon centered inside the pin
      const iconG = document.createElementNS(ns, 'g');
      iconG.setAttribute('transform', 'translate(-9, -9)');
      iconG.setAttribute('fill', 'none');
      iconG.setAttribute('color', st.active ? '#FCFBF8' : '#1A1F24');
      iconG.innerHTML = TRACK_ICONS[track.id] || TRACK_ICONS.custom;

      body.appendChild(circle);
      body.appendChild(iconG);

      // Label pill below pin
      const labelTextStr = track.shortName || track.name;
      const pillWidth = Math.max(58, labelTextStr.length * 12 + 16);
      const pill = document.createElementNS(ns, 'rect');
      pill.setAttribute('class', 'pin-label-pill');
      pill.setAttribute('x', String(-pillWidth / 2));
      pill.setAttribute('y', '20');
      pill.setAttribute('width', String(pillWidth));
      pill.setAttribute('height', '20');
      pill.setAttribute('rx', '3');

      const text = document.createElementNS(ns, 'text');
      text.setAttribute('class', 'pin-label-text');
      text.setAttribute('x', '0');
      text.setAttribute('y', '33.8');
      text.setAttribute('text-anchor', 'middle');
      text.textContent = labelTextStr;

      g.appendChild(ripple1);
      g.appendChild(ripple2);
      g.appendChild(selRing);
      g.appendChild(body);
      g.appendChild(pill);
      g.appendChild(text);

      // Click & Keyboard interaction
      const handleActivate = (e) => {
        e.stopPropagation();
        state.selectedLandmarkId = track.id;
        toggleTrack(track.id);
      };

      g.addEventListener('click', handleActivate);
      g.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleActivate(e);
        }
      });

      dom.mapLandmarksLayer.appendChild(g);
    });
  }

  /* --------------------------------------------------------------------------
     Render: Story Card (声景故事卡片)
     -------------------------------------------------------------------------- */
  function renderStoryCard() {
    if (!state.selectedLandmarkId) {
      dom.storyCard.hidden = true;
      return;
    }

    const track = findTrackById(state.selectedLandmarkId);
    if (!track) {
      state.selectedLandmarkId = null;
      dom.storyCard.hidden = true;
      return;
    }

    const st = state.trackStates.get(track.id) || { active: false, volume: 0.6 };
    const pct = Math.round(st.volume * 100);

    dom.storyCard.hidden = false;
    dom.storyCard.classList.toggle('align-right', track.mapX < 480);
    dom.storyWeatherTag.textContent = track.isCustom ? `自收录 · ${track.weather}` : track.weather;
    dom.storyWeatherTag.classList.toggle('is-custom', Boolean(track.isCustom));
    dom.storyTimeTag.textContent = track.timeOfDay || '此刻';
    dom.storyTitle.textContent = track.name;
    dom.storyLocation.textContent = track.location;
    dom.storyMemory.textContent = track.story || '一段被悄悄留下的城市角落声景。';

    dom.btnStoryToggle.textContent = st.active ? '暂停此声景' : '播放此声景';
    dom.storyVolumeSlider.value = String(st.active ? pct : 0);
    updateSliderVisual(dom.storyVolumeSlider);
    dom.storyVolValue.textContent = `${st.active ? pct : 0}%`;

    dom.btnStoryDelete.hidden = !track.isCustom;
  }

  /* --------------------------------------------------------------------------
     Render: Multi-Track Mixer Console
     -------------------------------------------------------------------------- */
  function renderMixerChannels() {
    const tracks = getAllTracks();
    dom.mixerChannelsList.innerHTML = '';

    tracks.forEach((track) => {
      const st = state.trackStates.get(track.id) || { active: false, volume: 0.6 };
      const displayPct = st.active ? Math.round(st.volume * 100) : 0;

      const row = document.createElement('div');
      row.className = `mixer-channel${st.active ? ' is-active' : ''}${track.isCustom ? ' is-custom' : ''}`;
      row.setAttribute('role', 'listitem');
      row.dataset.trackId = track.id;

      // Circular toggle icon button
      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.id = `mixer-toggle-${track.id}`;
      toggleBtn.className = 'channel-toggle-btn';
      toggleBtn.setAttribute('aria-pressed', String(st.active));
      toggleBtn.setAttribute('aria-label', `${st.active ? '暂停' : '播放'} ${track.name}`);
      toggleBtn.innerHTML = `<svg viewBox="0 0 18 18" width="16" height="16" fill="none" aria-hidden="true">${TRACK_ICONS[track.id] || TRACK_ICONS.custom}</svg>`;
      toggleBtn.addEventListener('click', () => {
        toggleTrack(track.id);
      });

      // Channel title (click to focus on map & open story card)
      const headerRow = document.createElement('div');
      headerRow.className = 'channel-header-row';

      const nameBtn = document.createElement('button');
      nameBtn.type = 'button';
      nameBtn.id = `mixer-story-${track.id}`;
      nameBtn.className = 'channel-name-btn';
      nameBtn.textContent = track.name;
      nameBtn.title = '在地图上查看此声景故事';
      nameBtn.addEventListener('click', () => {
        state.selectedLandmarkId = track.id;
        syncAllUI();
      });
      headerRow.appendChild(nameBtn);

      if (track.isCustom) {
        const tag = document.createElement('span');
        tag.className = 'channel-tag-custom';
        tag.textContent = '收录';
        headerRow.appendChild(tag);
      }

      // Slider cell
      const sliderCell = document.createElement('div');
      sliderCell.className = 'channel-slider-cell';

      const slider = document.createElement('input');
      slider.type = 'range';
      slider.id = `mixer-slider-${track.id}`;
      slider.className = 'tactile-slider';
      slider.min = '0';
      slider.max = '100';
      slider.value = String(displayPct);
      slider.setAttribute('aria-label', `${track.name} 音量`);
      updateSliderVisual(slider);

      slider.addEventListener('input', (e) => {
        const val = Number(e.target.value);
        updateSliderVisual(e.target);
        updateTrackVolume(track.id, val / 100);
      });

      sliderCell.appendChild(slider);

      // Percentage readout
      const readout = document.createElement('span');
      readout.className = 'channel-vol-readout';
      readout.textContent = `${displayPct}%`;

      row.appendChild(toggleBtn);
      row.appendChild(headerRow);
      row.appendChild(sliderCell);
      row.appendChild(readout);

      dom.mixerChannelsList.appendChild(row);
    });
  }

  /* --------------------------------------------------------------------------
     Render: Built-in Presets & Saved User Recipes
     -------------------------------------------------------------------------- */
  function renderPresets() {
    dom.builtinPresetsList.innerHTML = '';
    BUILTIN_PRESETS.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = `preset-btn-${preset.id}`;
      btn.className = `preset-btn${state.activePresetId === preset.id ? ' is-active' : ''}`;

      btn.innerHTML = `
        <span class="preset-btn-top">
          <span class="preset-btn-name">${preset.name}</span>
          <span class="preset-btn-dot" aria-hidden="true"></span>
        </span>
        <span class="preset-btn-desc">${preset.desc}</span>
      `;

      btn.addEventListener('click', () => {
        applyMixPreset(preset.id, preset.mix, preset.name);
      });

      dom.builtinPresetsList.appendChild(btn);
    });

    // User Saved Recipes
    if (state.savedRecipes.length === 0) {
      dom.savedRecipesSection.hidden = true;
      dom.savedRecipesList.innerHTML = '';
      return;
    }

    dom.savedRecipesSection.hidden = false;
    dom.savedRecipesList.innerHTML = '';

    state.savedRecipes.forEach((recipe) => {
      const chip = document.createElement('div');
      chip.className = `saved-recipe-chip${state.activePresetId === recipe.id ? ' is-active' : ''}`;

      const applyBtn = document.createElement('button');
      applyBtn.type = 'button';
      applyBtn.id = `saved-recipe-apply-${recipe.id}`;
      applyBtn.className = 'saved-recipe-apply';
      applyBtn.textContent = recipe.name;
      applyBtn.addEventListener('click', () => {
        applyMixPreset(recipe.id, recipe.mix, recipe.name);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.id = `saved-recipe-delete-${recipe.id}`;
      delBtn.className = 'saved-recipe-delete';
      delBtn.setAttribute('aria-label', `删除配方 ${recipe.name}`);
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        state.savedRecipes = state.savedRecipes.filter((r) => r.id !== recipe.id);
        saveRecipesToStorage();
        renderPresets();
        showToast(`已移除配方「${recipe.name}」`);
      });

      chip.appendChild(applyBtn);
      chip.appendChild(delBtn);
      dom.savedRecipesList.appendChild(chip);
    });
  }

  /* --------------------------------------------------------------------------
     Global Status & Full UI Sync
     -------------------------------------------------------------------------- */
  function syncHeaderAndMaster() {
    const tracks = getAllTracks();
    let activeCount = 0;
    state.trackStates.forEach((st) => {
      if (st.active) activeCount++;
    });

    dom.mixerTrackCount.textContent = `${activeCount} / ${tracks.length} 激活`;
    dom.scopeActiveSummary.textContent = `${activeCount} 轨运行`;

    dom.statusLed.classList.remove('is-playing', 'is-muted');
    if (state.isMuted && activeCount > 0) {
      dom.statusLed.classList.add('is-muted');
      dom.statusText.textContent = `已静音 · ${activeCount} 条声轨待恢复`;
    } else if (activeCount > 0) {
      dom.statusLed.classList.add('is-playing');
      dom.statusText.textContent = `声景运行中 · 共 ${activeCount} 轨混音`;
    } else {
      dom.statusText.textContent = '待机 · 点击地标或预设启声';
    }

    dom.btnMasterMute.classList.toggle('is-muted', state.isMuted);
    dom.btnMasterMute.setAttribute('aria-pressed', String(state.isMuted));
    dom.iconVolumeOn.hidden = state.isMuted;
    dom.iconVolumeMuted.hidden = !state.isMuted;
    dom.masterMuteLabel.textContent = state.isMuted ? '恢复' : '静音';

    const masterPct = Math.round(state.masterVolume * 100);
    dom.masterVolumeSlider.value = String(masterPct);
    updateSliderVisual(dom.masterVolumeSlider);
    dom.masterVolValue.textContent = `${masterPct}%`;
  }

  function syncAllUI() {
    renderMapLandmarks();
    renderStoryCard();
    renderMixerChannels();
    renderPresets();
    syncHeaderAndMaster();
  }

  /* --------------------------------------------------------------------------
     Focus / Sleep Timer (with gentle 7s fade-out)
     -------------------------------------------------------------------------- */
  function formatTimer(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function updateTimerUI() {
    dom.timerDisplay.textContent = formatTimer(state.timerRemainingSec);
    const running = state.timerIntervalId !== null;
    dom.timerDisplay.classList.toggle('is-running', running);
    dom.timerBtnCancel.disabled = !running;

    if (running && state.timerTotalSec > 0) {
      const pct = ((state.timerTotalSec - state.timerRemainingSec) / state.timerTotalSec) * 100;
      dom.timerProgressBar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
      dom.timerStatusCaption.textContent = state.timerFading
        ? '正在温柔淡出声景...'
        : '定时运行中 · 结束前淡出';
    } else {
      dom.timerProgressBar.style.width = '0%';
      dom.timerStatusCaption.textContent = '结束前温柔淡出';
      dom.timerButtons.forEach((btn) => btn.classList.remove('is-active'));
    }
  }

  function startFocusTimer(minutes) {
    stopFocusTimer(false);
    state.timerTotalSec = minutes * 60;
    state.timerRemainingSec = state.timerTotalSec;
    state.timerFading = false;

    dom.timerButtons.forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.minutes) === minutes);
    });

    if (engine.getActiveCount() === 0) {
      showToast(`已设定 ${minutes} 分钟定时，点选任意地标或预设即可伴听`);
    } else {
      showToast(`已开启 ${minutes} 分钟专注/助眠定时`);
    }

    updateTimerUI();

    state.timerIntervalId = window.setInterval(() => {
      state.timerRemainingSec = Math.max(0, state.timerRemainingSec - 1);

      // Begin smooth 7-second fade-out near the end
      if (state.timerRemainingSec === 7 && !state.timerFading && engine.getActiveCount() > 0) {
        state.timerFading = true;
        engine.fadeOutAndStop(7, () => {
          state.trackStates.forEach((st, id) => {
            state.trackStates.set(id, { active: false, volume: st.volume });
          });
          state.activePresetId = null;
          syncAllUI();
        });
      }

      updateTimerUI();

      if (state.timerRemainingSec <= 0) {
        if (!state.timerFading) {
          clearAllMix();
        }
        stopFocusTimer(false);
        showToast('定时结束，声景已温柔淡出');
      }
    }, 1000);
  }

  function stopFocusTimer(showNotice = true) {
    if (state.timerIntervalId !== null) {
      window.clearInterval(state.timerIntervalId);
      state.timerIntervalId = null;
    }
    state.timerTotalSec = 0;
    state.timerRemainingSec = 0;
    state.timerFading = false;
    updateTimerUI();
    if (showNotice) {
      showToast('已停止定时');
    }
  }

  /* --------------------------------------------------------------------------
     Real-Time Canvas Oscilloscope & Spectrum Visualizer
     -------------------------------------------------------------------------- */
  function startVisualizerLoop() {
    const canvas = dom.visualizerCanvas;
    const ctx2d = canvas.getContext('2d');
    let idlePhase = 0;

    function renderFrame() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(200, Math.round(rect.width * dpr));
      const targetH = Math.max(70, Math.round(rect.height * dpr));

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const w = canvas.width;
      const h = canvas.height;

      // Clear recessed studio display
      ctx2d.fillStyle = '#1D2220';
      ctx2d.fillRect(0, 0, w, h);

      // Subtle hardware graticule ticks
      ctx2d.strokeStyle = 'rgba(239, 236, 228, 0.08)';
      ctx2d.lineWidth = Math.max(1, dpr * 0.75);
      ctx2d.beginPath();
      // Center horizon
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      // Vertical divisions
      const divisions = 8;
      for (let i = 1; i < divisions; i++) {
        const x = (w / divisions) * i;
        ctx2d.moveTo(x, h * 0.14);
        ctx2d.lineTo(x, h * 0.86);
      }
      ctx2d.stroke();

      const { timeDomain, frequency, db } = engine.getVisualizerData();
      const hasAudio = engine.getActiveCount() > 0 && !state.isMuted && timeDomain !== null;

      // Update live dB readout
      if (hasAudio && Number.isFinite(db)) {
        dom.masterDbReadout.textContent = `${db.toFixed(1)} dB`;
      } else {
        dom.masterDbReadout.textContent = '-∞ dB';
      }

      if (state.visualizerMode === 'wave') {
        ctx2d.beginPath();
        ctx2d.lineWidth = 1.65 * dpr;
        ctx2d.strokeStyle = hasAudio ? '#E3A06A' : 'rgba(227, 160, 106, 0.36)';

        if (hasAudio) {
          const step = Math.max(1, Math.floor(timeDomain.length / (w / dpr)));
          let x = 0;
          const samples = Math.floor(timeDomain.length / step);
          const sliceW = w / Math.max(1, samples - 1);

          for (let i = 0; i < timeDomain.length; i += step) {
            const v = (timeDomain[i] - 128) / 128;
            // Gentle visual amplification for soothing ambient signals
            const y = h / 2 + Math.max(-0.92, Math.min(0.92, v * 2.2)) * (h * 0.42);
            if (i === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
            x += sliceW;
          }
        } else {
          // Calm breathing standby trace
          idlePhase += 0.025;
          for (let x = 0; x <= w; x += 4 * dpr) {
            const y = h / 2 + Math.sin(x * 0.015 + idlePhase) * (1.2 * dpr);
            if (x === 0) ctx2d.moveTo(x, y);
            else ctx2d.lineTo(x, y);
          }
        }
        ctx2d.stroke();
      } else {
        // Spectrum bar analyzer mode
        const barCount = 42;
        const gap = 3 * dpr;
        const barW = (w - gap * (barCount + 1)) / barCount;

        for (let i = 0; i < barCount; i++) {
          let magnitude = 0.03;
          if (hasAudio && frequency) {
            // Quasi-logarithmic frequency bin grouping
            const startBin = Math.floor(Math.pow(i / barCount, 1.85) * (frequency.length * 0.55));
            const endBin = Math.max(
              startBin + 1,
              Math.floor(Math.pow((i + 1) / barCount, 1.85) * (frequency.length * 0.55))
            );
            let sum = 0;
            for (let b = startBin; b < endBin && b < frequency.length; b++) {
              sum += frequency[b];
            }
            magnitude = Math.min(1, (sum / Math.max(1, endBin - startBin) / 255) * 1.45);
          }
          const barH = Math.max(2 * dpr, magnitude * (h * 0.84));
          const x = gap + i * (barW + gap);
          const y = h - barH - 2 * dpr;

          ctx2d.fillStyle = hasAudio
            ? i < barCount * 0.65
              ? '#D98E57'
              : '#6FA394'
            : 'rgba(239, 236, 228, 0.14)';
          ctx2d.fillRect(x, y, barW, barH);
        }
      }

      window.requestAnimationFrame(renderFrame);
    }

    window.requestAnimationFrame(renderFrame);
  }

  /* --------------------------------------------------------------------------
     Collect / Record Custom Soundscape Modal (MediaRecorder + File Upload)
     -------------------------------------------------------------------------- */
  function openRecordModal(mapX = 480, mapY = 310) {
    // Clamp inside map frame margins
    const clampedX = Math.max(46, Math.min(914, Math.round(mapX)));
    const clampedY = Math.max(46, Math.min(514, Math.round(mapY)));
    state.pendingCoords = { x: clampedX, y: clampedY };

    dom.recordCoordsLabel.textContent = formatCoordsFromSvg(clampedX, clampedY);

    // Show crosshair marker on map
    dom.mapTempMarker.setAttribute('transform', `translate(${clampedX}, ${clampedY})`);
    dom.mapTempMarker.hidden = false;

    // Default current HH:MM
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    dom.inputSoundTime.value = `${hh}:${mm}`;

    resetCaptureState();
    switchCaptureTab('mic');
    dom.recordModalBackdrop.hidden = false;
    dom.inputSoundTitle.focus();
  }

  function closeRecordModal() {
    cleanupMicResources();
    dom.recordModalBackdrop.hidden = true;
    dom.mapTempMarker.hidden = true;
  }

  function switchCaptureTab(mode) {
    state.captureMode = mode;
    const isMic = mode === 'mic';
    dom.tabMicCapture.classList.toggle('is-active', isMic);
    dom.tabMicCapture.setAttribute('aria-selected', String(isMic));
    dom.tabFileUpload.classList.toggle('is-active', !isMic);
    dom.tabFileUpload.setAttribute('aria-selected', String(!isMic));
    dom.panelMicCapture.hidden = !isMic;
    dom.panelFileUpload.hidden = isMic;
  }

  function resetCaptureState() {
    cleanupMicResources();
    state.capturedDataUrl = null;
    state.recordedChunks = [];

    dom.recLed.classList.remove('is-recording', 'is-ready');
    dom.recStatusText.textContent = '准备就绪 · 点击开始录制环境声';
    dom.recTimerReadout.textContent = '00.0s / 15.0s';
    dom.micLevelFill.style.width = '0%';
    dom.btnStartRecording.disabled = false;
    dom.btnStopRecording.disabled = true;
    dom.btnResetRecording.hidden = true;
    dom.recorderNotice.hidden = true;

    dom.customAudioFileInput.value = '';
    dom.uploadFilenameDisplay.textContent = '尚未选择文件';
    dom.capturePreviewBox.hidden = true;
    dom.capturePreviewAudio.removeAttribute('src');
    dom.btnSaveCustomSound.disabled = true;
  }

  function cleanupMicResources() {
    if (state.recordTimerId) {
      window.clearInterval(state.recordTimerId);
      state.recordTimerId = null;
    }
    if (state.micMeterRafId) {
      window.cancelAnimationFrame(state.micMeterRafId);
      state.micMeterRafId = null;
    }
    if (state.mediaRecorder && state.mediaRecorder.state !== 'inactive') {
      try {
        state.mediaRecorder.stop();
      } catch (_) {}
    }
    state.mediaRecorder = null;

    if (state.mediaStream) {
      state.mediaStream.getTracks().forEach((t) => t.stop());
      state.mediaStream = null;
    }
    if (state.micAnalyserCtx) {
      try {
        state.micAnalyserCtx.close();
      } catch (_) {}
      state.micAnalyserCtx = null;
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('音频读取失败'));
      reader.readAsDataURL(blob);
    });
  }

  function setCapturedPreview(dataUrl) {
    state.capturedDataUrl = dataUrl;
    dom.capturePreviewAudio.src = dataUrl;
    dom.capturePreviewBox.hidden = false;
    dom.btnSaveCustomSound.disabled = false;
  }

  async function startMicRecording() {
    dom.recorderNotice.hidden = true;

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      dom.recorderNotice.textContent =
        '当前浏览器环境不支持麦克风录音（可能缺少安全上下文或设备权限）。你可以直接切换到右侧「上传本地短音频」继续收录！';
      dom.recorderNotice.hidden = false;
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      state.mediaStream = stream;
      state.recordedChunks = [];

      // Choose supported mime type cleanly
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];
      const mimeType = candidates.find((m) => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      state.mediaRecorder = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          state.recordedChunks.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const chunks = state.recordedChunks;
        cleanupMicResources();
        if (chunks.length > 0) {
          const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
          try {
            const dataUrl = await blobToDataUrl(blob);
            setCapturedPreview(dataUrl);
            dom.recLed.classList.remove('is-recording');
            dom.recLed.classList.add('is-ready');
            dom.recStatusText.textContent = '录制完成 · 可试听并钉上地图';
            dom.btnStartRecording.disabled = true;
            dom.btnStopRecording.disabled = true;
            dom.btnResetRecording.hidden = false;
          } catch (err) {
            dom.recorderNotice.textContent = `录音保存失败：${err.message}`;
            dom.recorderNotice.hidden = false;
          }
        }
      };

      // Live mic level meter
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const micCtx = new AudioCtx();
        state.micAnalyserCtx = micCtx;
        const src = micCtx.createMediaStreamSource(stream);
        const analyser = micCtx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const buf = new Uint8Array(analyser.frequencyBinCount);

        const updateMeter = () => {
          if (!state.micAnalyserCtx) return;
          analyser.getByteTimeDomainData(buf);
          let peak = 0;
          for (let i = 0; i < buf.length; i++) {
            peak = Math.max(peak, Math.abs(buf[i] - 128) / 128);
          }
          dom.micLevelFill.style.width = `${Math.min(100, Math.round(peak * 220))}%`;
          state.micMeterRafId = window.requestAnimationFrame(updateMeter);
        };
        updateMeter();
      }

      recorder.start(200);
      state.recordStartTs = Date.now();
      dom.recLed.classList.add('is-recording');
      dom.recStatusText.textContent = '正在采集现场环境声...';
      dom.btnStartRecording.disabled = true;
      dom.btnStopRecording.disabled = false;
      dom.btnResetRecording.hidden = true;

      state.recordTimerId = window.setInterval(() => {
        const elapsed = (Date.now() - state.recordStartTs) / 1000;
        const capped = Math.min(15.0, elapsed);
        dom.recTimerReadout.textContent = `${capped.toFixed(1).padStart(4, '0')}s / 15.0s`;
        if (elapsed >= 15.0) {
          stopMicRecording();
        }
      }, 100);
    } catch (err) {
      cleanupMicResources();
      dom.recorderNotice.textContent =
        '未能获取麦克风权限或未检测到录音设备。没关系，点击上方「上传本地短音频」同样可以把你珍藏的声音钉在地图上。';
      dom.recorderNotice.hidden = false;
    }
  }

  function stopMicRecording() {
    if (state.mediaRecorder && state.mediaRecorder.state === 'recording') {
      state.mediaRecorder.stop();
    }
  }

  async function handleUploadedAudioFile(file) {
    if (!file) return;
    if (!file.type.startsWith('audio/')) {
      showToast('请选择有效的音频文件（MP3 / WAV / OGG / M4A / WebM）');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('音频文件请控制在 10MB 以内，以保证流畅循环播放');
      return;
    }

    try {
      const dataUrl = await blobToDataUrl(file);
      dom.uploadFilenameDisplay.textContent = `${file.name} (${(file.size / 1024).toFixed(0)} KB)`;
      setCapturedPreview(dataUrl);
    } catch (err) {
      showToast(`音频读取失败：${err.message}`);
    }
  }

  async function handleSaveCustomSoundscape(e) {
    e.preventDefault();
    if (!state.capturedDataUrl) {
      showToast('请先录制或上传一段声音');
      return;
    }

    const title = dom.inputSoundTitle.value.trim();
    const location = dom.inputSoundLocation.value.trim();
    const weather = dom.inputSoundWeather.value || '晴朗午后';
    const timeOfDay = dom.inputSoundTime.value.trim() || '此刻';
    const story = dom.inputSoundMemory.value.trim() || '在南岸旧城的这个角落，留住了一小段安静的日常。';

    if (!title || !location) {
      showToast('请填写声音标题与角落地点');
      return;
    }

    const newTrack = {
      id: `custom-${Date.now()}`,
      name: title,
      shortName: title.length > 6 ? `${title.slice(0, 6)}…` : title,
      location,
      timeOfDay,
      weather,
      story,
      mapX: state.pendingCoords.x,
      mapY: state.pendingCoords.y,
      defaultVolume: 0.65,
      isCustom: true,
      audioDataUrl: state.capturedDataUrl
    };

    engine.registerCustomAudio(newTrack.id, newTrack.audioDataUrl);
    state.customTracks.push(newTrack);
    state.trackStates.set(newTrack.id, { active: false, volume: 0.65 });
    saveCustomTracksToStorage();

    dom.customSoundscapeForm.reset();
    closeRecordModal();

    state.selectedLandmarkId = newTrack.id;
    await setTrackActive(newTrack.id, true, 0.65);
    showToast(`已将「${newTrack.name}」钉在地图上并开始循环播放`);
  }

  function deleteSelectedCustomTrack() {
    const track = findTrackById(state.selectedLandmarkId);
    if (!track || !track.isCustom) return;

    engine.removeCustomTrack(track.id);
    state.customTracks = state.customTracks.filter((t) => t.id !== track.id);
    state.trackStates.delete(track.id);
    state.selectedLandmarkId = null;
    saveCustomTracksToStorage();
    syncAllUI();
    showToast(`已从地图移除「${track.name}」`);
  }

  /* --------------------------------------------------------------------------
     Event Bindings
     -------------------------------------------------------------------------- */
  function bindEvents() {
    // Map cursor coordinates readout & blank-area click to collect
    dom.mapSvg.addEventListener('mousemove', (e) => {
      const pt = getSvgPoint(e);
      if (pt) {
        dom.mapCursorCoords.textContent = formatCoordsFromSvg(pt.x, pt.y);
      }
    });

    dom.mapSvg.addEventListener('click', (e) => {
      if (e.target.closest('.landmark-pin')) return;
      const pt = getSvgPoint(e);
      if (pt) {
        openRecordModal(pt.x, pt.y);
      }
    });

    // Header Record Button
    dom.btnOpenRecordModal.addEventListener('click', () => {
      // Pick an uncluttered pleasant spot near center-south if opened via button
      openRecordModal(428 + Math.round((Math.random() - 0.5) * 90), 342 + Math.round((Math.random() - 0.5) * 40));
    });

    // Story Card Controls
    dom.btnCloseStory.addEventListener('click', () => {
      state.selectedLandmarkId = null;
      syncAllUI();
    });

    dom.btnStoryToggle.addEventListener('click', () => {
      if (state.selectedLandmarkId) {
        toggleTrack(state.selectedLandmarkId);
      }
    });

    dom.storyVolumeSlider.addEventListener('input', (e) => {
      if (!state.selectedLandmarkId) return;
      const val = Number(e.target.value);
      updateSliderVisual(e.target);
      updateTrackVolume(state.selectedLandmarkId, val / 100);
    });

    dom.btnStoryDelete.addEventListener('click', deleteSelectedCustomTrack);

    // Master Volume, Mute & Clear
    dom.masterVolumeSlider.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      state.masterVolume = val / 100;
      engine.setMasterVolume(state.masterVolume);
      updateSliderVisual(e.target);
      dom.masterVolValue.textContent = `${val}%`;
    });

    dom.btnMasterMute.addEventListener('click', toggleMasterMute);
    dom.btnClearMix.addEventListener('click', () => {
      if (engine.getActiveCount() > 0) {
        clearAllMix();
        showToast('已清空全部声轨');
      }
    });

    // Visualizer Mode Switch
    dom.btnVizWave.addEventListener('click', () => {
      state.visualizerMode = 'wave';
      dom.btnVizWave.classList.add('is-active');
      dom.btnVizWave.setAttribute('aria-pressed', 'true');
      dom.btnVizSpec.classList.remove('is-active');
      dom.btnVizSpec.setAttribute('aria-pressed', 'false');
    });

    dom.btnVizSpec.addEventListener('click', () => {
      state.visualizerMode = 'spec';
      dom.btnVizSpec.classList.add('is-active');
      dom.btnVizSpec.setAttribute('aria-pressed', 'true');
      dom.btnVizWave.classList.remove('is-active');
      dom.btnVizWave.setAttribute('aria-pressed', 'false');
    });

    // Save Custom Recipe Drawer
    dom.btnOpenSaveRecipe.addEventListener('click', () => {
      if (engine.getActiveCount() === 0) {
        showToast('请先开启至少一条声轨，再保存为专属配方');
        return;
      }
      dom.saveRecipeForm.hidden = false;
      dom.recipeNameInput.focus();
    });

    dom.btnCancelSaveRecipe.addEventListener('click', () => {
      dom.saveRecipeForm.hidden = true;
      dom.recipeNameInput.value = '';
    });

    dom.saveRecipeForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = dom.recipeNameInput.value.trim();
      if (!name) return;

      const mix = {};
      state.trackStates.forEach((st, id) => {
        if (st.active && st.volume > 0.005) {
          mix[id] = Number(st.volume.toFixed(2));
        }
      });

      if (Object.keys(mix).length === 0) {
        showToast('当前没有运行中的声轨');
        return;
      }

      const recipe = {
        id: `recipe-${Date.now()}`,
        name,
        mix
      };
      state.savedRecipes.push(recipe);
      state.activePresetId = recipe.id;
      saveRecipesToStorage();
      dom.recipeNameInput.value = '';
      dom.saveRecipeForm.hidden = true;
      renderPresets();
      showToast(`已保存专属声景配方「${name}」`);
    });

    // Focus / Sleep Timer Buttons
    dom.timerButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mins = Number(btn.dataset.minutes);
        if (mins > 0) startFocusTimer(mins);
      });
    });

    dom.timerBtnCancel.addEventListener('click', () => stopFocusTimer(true));

    // Record Modal Controls
    dom.btnCloseRecordModal.addEventListener('click', closeRecordModal);
    dom.btnCancelRecordModal.addEventListener('click', closeRecordModal);
    dom.recordModalBackdrop.addEventListener('click', (e) => {
      if (e.target === dom.recordModalBackdrop) closeRecordModal();
    });

    dom.tabMicCapture.addEventListener('click', () => switchCaptureTab('mic'));
    dom.tabFileUpload.addEventListener('click', () => switchCaptureTab('file'));

    dom.btnStartRecording.addEventListener('click', startMicRecording);
    dom.btnStopRecording.addEventListener('click', stopMicRecording);
    dom.btnResetRecording.addEventListener('click', resetCaptureState);

    dom.customAudioFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleUploadedAudioFile(file);
    });

    dom.fileDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dom.fileDropzone.classList.add('is-dragover');
    });
    dom.fileDropzone.addEventListener('dragleave', () => {
      dom.fileDropzone.classList.remove('is-dragover');
    });
    dom.fileDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dom.fileDropzone.classList.remove('is-dragover');
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) handleUploadedAudioFile(file);
    });

    dom.customSoundscapeForm.addEventListener('submit', handleSaveCustomSoundscape);

    // Keyboard Shortcuts
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement && document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        if (!dom.recordModalBackdrop.hidden) {
          closeRecordModal();
        } else if (state.selectedLandmarkId) {
          state.selectedLandmarkId = null;
          syncAllUI();
        }
        return;
      }

      if (e.code === 'Space' && !isTyping && dom.recordModalBackdrop.hidden) {
        e.preventDefault();
        if (engine.getActiveCount() === 0) {
          const firstPreset = BUILTIN_PRESETS[0];
          applyMixPreset(firstPreset.id, firstPreset.mix, firstPreset.name);
        } else {
          toggleMasterMute();
        }
      }
    });
  }

  function getSvgPoint(mouseEvent) {
    const svg = dom.mapSvg;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const vb = svg.viewBox.baseVal;
    const x = ((mouseEvent.clientX - rect.left) / rect.width) * vb.width;
    const y = ((mouseEvent.clientY - rect.top) / rect.height) * vb.height;
    return { x, y };
  }

  /* --------------------------------------------------------------------------
     Initialize App
     -------------------------------------------------------------------------- */
  function init() {
    loadPersistedData();
    initTrackStates();
    bindEvents();
    syncAllUI();
    updateTimerUI();
    startVisualizerLoop();
  }

  init();
})();
