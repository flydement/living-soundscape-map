import { SoundscapeAudioEngine } from '../audio/engine';
import { ACOUSTIC_PRESETS, BINAURAL_META, BUILTIN_PRESETS, BUILTIN_TRACKS } from '../data/soundscapes';
import { showToast } from '../components/toast';
import { deleteAudioBlob, getAudioBlob, putAudioBlob } from './audioDb';
import type {
  AcousticPresetId,
  BinauralMode,
  SceneRecipe,
  SoundscapeTrack,
  ThemeMode,
  TimerState,
  TrackRuntimeState,
  VisualizerMode,
} from '../types';

const LS_KEY = 'living_soundscape_v2';
const LEGACY_RECIPES_KEY = 'living_soundscape_recipes_v1';

interface LastMixSnapshot {
  mix: Record<string, number>;
  pans: Record<string, number>;
  label: string;
}

interface PersistedData {
  theme: ThemeMode;
  masterVolume: number;
  bassBoost?: number;
  warmth: number;
  reverb: number;
  organicDrift?: boolean;
  binauralVolume?: number;
  timerFadeSeconds?: number;
  focusChime?: boolean;
  favoriteRecipeIds?: string[];
  focusDate: string;
  focusMinutesToday: number;
  focusSessionsToday?: number;
  focusHistory?: Record<string, number>;
  savedRecipes: SceneRecipe[];
  customTracks: SoundscapeTrack[];
  lastMix?: LastMixSnapshot | null;
}

type Listener = () => void;

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

class AppStore {
  readonly engine = new SoundscapeAudioEngine();

  theme: ThemeMode = 'light';
  masterVolume = 0.8;
  bassBoost = 0; // -6 .. +6 dB
  warmth = 0; // 0..1
  reverb = 0.18; // 0..1
  activeAcousticPreset: AcousticPresetId | null = null;
  organicDrift = false;
  binauralMode: BinauralMode = 'off';
  binauralVolume = 0.22;
  timerFadeSeconds = 7;
  focusChime = true;
  favoriteRecipeIds: string[] = [];
  focusDate = todayKey();
  focusMinutesToday = 0;
  focusSessionsToday = 0;
  focusHistory: Record<string, number> = {};
  isMuted = false;
  vizMode: VisualizerMode = 'wave';

  customTracks: SoundscapeTrack[] = [];
  savedRecipes: SceneRecipe[] = [];
  lastMix: LastMixSnapshot | null = null;
  trackStates = new Map<string, TrackRuntimeState>();
  soloTrackId: string | null = null;
  activePresetId: string | null = null;
  selectedMapTrackId: string | null = null;

  timer: TimerState = {
    mode: 'focus',
    totalSeconds: 0,
    remainingSeconds: 0,
    fadeSeconds: 7,
    running: false,
    paused: false,
    fading: false,
  };

  private timerInterval: number | null = null;
  private timerElapsedSec = 0;
  private listeners = new Set<Listener>();

  constructor() {
    this._hydratePersisted();
    this._initTrackStates();
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(): void {
    this._syncMediaSession();
    this.listeners.forEach((fn) => fn());
  }

  getAllTracks(): SoundscapeTrack[] {
    return [...BUILTIN_TRACKS, ...this.customTracks];
  }

  getTrackById(id: string): SoundscapeTrack | undefined {
    return this.getAllTracks().find((t) => t.id === id);
  }

  getTrackState(id: string): TrackRuntimeState {
    const existing = this.trackStates.get(id);
    if (existing) return existing;
    const track = this.getTrackById(id);
    const fresh: TrackRuntimeState = {
      active: false,
      volume: track?.defaultVolume ?? 0.6,
      pan: track?.defaultPan ?? 0,
    };
    this.trackStates.set(id, fresh);
    return fresh;
  }

  getActiveTracks(): SoundscapeTrack[] {
    return this.getAllTracks().filter((t) => this.getTrackState(t.id).active);
  }

  async initAsync(): Promise<void> {
    this.applyTheme(this.theme, false);
    this.engine.setMasterVolume(this.masterVolume);
    this.engine.setBassBoost(this.bassBoost);
    this.engine.setWarmth(this.warmth);
    this.engine.setReverb(this.reverb);
    this.engine.setOrganicDrift(this.organicDrift);
    this._initMediaSessionHandlers();

    for (const ct of this.customTracks) {
      const blob = await getAudioBlob(ct.id);
      if (blob) {
        this.engine.registerCustomAudio(ct.id, blob);
      }
    }
    this.emit();
  }

  applyTheme(mode: ThemeMode, notify = true): void {
    this.theme = mode;
    document.documentElement.dataset.theme = mode;
    this._persist();
    if (notify) {
      const label =
        mode === 'sleep'
          ? '已切换至琥珀助眠护眼模式（极低蓝光）🕯️'
          : mode === 'dark'
          ? '已切换至夜幕声场室暗色模式 🌙'
          : '已切换至晨雾声学馆亮色模式 ☀️';
      showToast(label);
    }
    this.emit();
  }

  setVizMode(mode: VisualizerMode): void {
    this.vizMode = mode;
    this.emit();
  }

  setOrganicDrift(enabled: boolean, notify = true): void {
    this.organicDrift = Boolean(enabled);
    this.engine.setOrganicDrift(this.organicDrift);
    this._persist();
    if (notify) {
      showToast(
        this.organicDrift
          ? '🌿 已开启动态呼吸声场（音量与声像随风温柔起伏）'
          : '已关闭动态呼吸声场，恢复恒定电平'
      );
    }
    this.emit();
  }

  async setBinauralMode(mode: BinauralMode, notify = true): Promise<void> {
    this.binauralMode = mode;
    try {
      await this.engine.setBinaural(mode, this.binauralVolume);
      if (notify) {
        const meta = BINAURAL_META[mode];
        showToast(
          mode === 'off'
            ? '已关闭双耳脑波辅助'
            : `🎧 已开启 ${meta.label} (${meta.hz}) · 建议佩戴耳机`,
          mode === 'off' ? 'info' : 'success'
        );
      }
    } catch {
      this.binauralMode = 'off';
      showToast('双耳脑波启动失败，请先点击任意声音授权音频', 'error');
    }
    this.emit();
  }

  setBinauralVolume(vol: number): void {
    this.binauralVolume = Math.max(0, Math.min(1, vol));
    this.engine.setBinauralVolume(this.binauralVolume);
    this._persist();
    this.emit();
  }

  setTimerFadeSeconds(seconds: number): void {
    this.timerFadeSeconds = Math.max(5, Math.min(120, Math.round(seconds)));
    this.timer.fadeSeconds = this.timerFadeSeconds;
    this._persist();
    this.emit();
  }

  setFocusChime(enabled: boolean): void {
    this.focusChime = Boolean(enabled);
    this._persist();
    showToast(this.focusChime ? '🔔 专注结束将轻敲颂钵提醒' : '🔕 已关闭专注结束提示音');
    this.emit();
  }

  isFavoriteRecipe(id: string): boolean {
    return this.favoriteRecipeIds.includes(id);
  }

  toggleFavoriteRecipe(id: string): void {
    if (this.favoriteRecipeIds.includes(id)) {
      this.favoriteRecipeIds = this.favoriteRecipeIds.filter((x) => x !== id);
      showToast('已取消收藏置顶');
    } else {
      this.favoriteRecipeIds = [id, ...this.favoriteRecipeIds];
      showToast('★ 已收藏并置顶该场景配方', 'success');
    }
    this._persist();
    this.emit();
  }

  resetAllPans(): void {
    this.trackStates.forEach((st, id) => {
      st.pan = 0;
      this.engine.setTrackPan(id, 0);
    });
    showToast('已将全部声轨声像归中 (C)');
    this.emit();
  }

  async balanceActiveLevels(): Promise<void> {
    const active = this.getActiveTracks();
    if (active.length === 0) {
      showToast('当前没有运行中的声轨', 'error');
      return;
    }
    const targetVol = active.length <= 2 ? 0.58 : active.length === 3 ? 0.48 : 0.4;
    for (const t of active) {
      const st = this.getTrackState(t.id);
      st.volume = targetVol;
      await this.engine.setTrackState(t.id, true, st.volume, st.pan);
    }
    showToast(`已自动均衡 ${active.length} 条运行声轨电平至 ${Math.round(targetVol * 100)}%`, 'success');
    this.emit();
  }

  async toggleTrack(trackId: string): Promise<void> {
    const st = this.getTrackState(trackId);
    const nextActive = !st.active;
    if (nextActive && this.soloTrackId && this.soloTrackId !== trackId) {
      this.soloTrackId = null;
    }
    await this.setTrackVolume(trackId, nextActive ? Math.max(0.25, st.volume) : st.volume, nextActive);
  }

  async setTrackVolume(trackId: string, volume: number, forceActive?: boolean): Promise<void> {
    const st = this.getTrackState(trackId);
    const clamped = Math.max(0, Math.min(1, volume));
    const nextActive = forceActive !== undefined ? forceActive : clamped > 0.01;
    st.volume = clamped > 0.01 ? clamped : st.volume;
    st.active = nextActive;
    this.activePresetId = null;

    try {
      await this.engine.setTrackState(trackId, nextActive, st.volume, st.pan);
      this._captureLastMix();
    } catch (err) {
      st.active = false;
      showToast(err instanceof Error ? err.message : '音频启动失败，请重试', 'error');
    }
    this.emit();
  }

  setTrackPan(trackId: string, pan: number): void {
    const st = this.getTrackState(trackId);
    st.pan = Math.max(-1, Math.min(1, pan));
    this.engine.setTrackPan(trackId, st.pan);
    this.emit();
  }

  async toggleSolo(trackId: string): Promise<void> {
    if (this.soloTrackId === trackId) {
      this.soloTrackId = null;
      for (const track of this.getAllTracks()) {
        const st = this.getTrackState(track.id);
        await this.engine.setTrackState(track.id, st.active, st.volume, st.pan);
      }
      showToast('已退出独奏模式');
    } else {
      this.soloTrackId = trackId;
      const target = this.getTrackState(trackId);
      target.active = true;
      for (const track of this.getAllTracks()) {
        const st = this.getTrackState(track.id);
        const shouldPlay = track.id === trackId;
        await this.engine.setTrackState(track.id, shouldPlay, st.volume, st.pan);
      }
      const meta = this.getTrackById(trackId);
      showToast(`正在独奏试听：${meta?.name ?? trackId}`);
    }
    this.emit();
  }

  setMasterVolume(vol: number): void {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    this.engine.setMasterVolume(this.masterVolume);
    this._persist();
    this.emit();
  }

  setBassBoost(db: number): void {
    this.bassBoost = Math.max(-6, Math.min(6, Math.round(db * 2) / 2));
    this.activeAcousticPreset = null;
    this.engine.setBassBoost(this.bassBoost);
    this._persist();
    this.emit();
  }

  setWarmth(amount: number): void {
    this.warmth = Math.max(0, Math.min(1, amount));
    this.activeAcousticPreset = null;
    this.engine.setWarmth(this.warmth);
    this._persist();
    this.emit();
  }

  setReverb(amount: number): void {
    this.reverb = Math.max(0, Math.min(1, amount));
    this.activeAcousticPreset = null;
    this.engine.setReverb(this.reverb);
    this._persist();
    this.emit();
  }

  applyAcousticPreset(id: AcousticPresetId): void {
    const preset = ACOUSTIC_PRESETS[id];
    if (!preset) return;
    this.warmth = preset.warmth;
    this.reverb = preset.reverb;
    this.bassBoost = preset.bassBoost;
    this.activeAcousticPreset = id;
    this.engine.setWarmth(this.warmth);
    this.engine.setReverb(this.reverb);
    this.engine.setBassBoost(this.bassBoost);
    this._persist();
    showToast(`${preset.icon} 已应用声学场景「${preset.label}」`, 'success');
    this.emit();
  }

  async applyRandomInspirationMix(): Promise<void> {
    const nature = BUILTIN_TRACKS.filter((t) => t.category === 'nature');
    const indoor = BUILTIN_TRACKS.filter((t) => t.category === 'indoor');
    const city = BUILTIN_TRACKS.filter((t) => t.category === 'city');

    const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const chosen = [pick(nature), pick(indoor), pick(city)];
    const vols = [0.62, 0.48, 0.34];
    const pans = [-0.32, 0.28, 0];

    const mix: Record<string, number> = {};
    const panMap: Record<string, number> = {};
    chosen.forEach((t, idx) => {
      mix[t.id] = vols[idx];
      panMap[t.id] = pans[idx];
    });

    await this.applyRecipe({
      id: `random-${Date.now()}`,
      name: '随机灵感声景',
      tag: '灵感混音',
      desc: chosen.map((t) => t.shortName).join(' · '),
      mix,
      pans: panMap,
    });
    this.activePresetId = null;
    this.selectedMapTrackId = chosen[0].id;
    this.emit();
    showToast(`🎲 随机灵感已启声：${chosen.map((t) => t.shortName).join(' + ')}`, 'success');
  }

  async toggleMuteOrStartDefault(): Promise<void> {
    if (this.getActiveTracks().length === 0) {
      if (this.lastMix && Object.keys(this.lastMix.mix).length > 0) {
        const validMix: Record<string, number> = {};
        for (const [id, vol] of Object.entries(this.lastMix.mix)) {
          if (this.getTrackById(id)) validMix[id] = vol;
        }
        if (Object.keys(validMix).length > 0) {
          await this.applyRecipe({
            id: 'last-mix-restore',
            name: this.lastMix.label || '上次混音',
            tag: '上次记忆',
            desc: '',
            mix: validMix,
            pans: this.lastMix.pans,
          });
          this.activePresetId = null;
          showToast(`已恢复上次声景「${this.lastMix.label || '上次混音'}」`, 'success');
          this.emit();
          return;
        }
      }
      await this.applyRecipe(BUILTIN_PRESETS[0]);
      showToast(`已一键启动默认声景「${BUILTIN_PRESETS[0].name}」`, 'success');
      return;
    }
    this.isMuted = !this.isMuted;
    this.engine.setMuted(this.isMuted);
    showToast(this.isMuted ? '主输出已静音' : '已恢复声景输出');
    this.emit();
  }

  clearAllTracks(): void {
    this.soloTrackId = null;
    this.activePresetId = null;
    this.binauralMode = 'off';
    this.engine.stopAll();
    this.trackStates.forEach((st) => {
      st.active = false;
    });
    this.emit();
  }

  async applyRecipe(recipe: SceneRecipe): Promise<void> {
    this.soloTrackId = null;
    this.isMuted = false;
    this.engine.setMuted(false);

    const mixIds = new Set(Object.keys(recipe.mix));
    for (const track of this.getAllTracks()) {
      const st = this.getTrackState(track.id);
      if (mixIds.has(track.id)) {
        st.active = true;
        st.volume = recipe.mix[track.id];
        if (recipe.pans && typeof recipe.pans[track.id] === 'number') {
          st.pan = recipe.pans[track.id];
        }
        await this.engine.setTrackState(track.id, true, st.volume, st.pan);
      } else if (st.active) {
        st.active = false;
        this.engine.stopTrack(track.id);
      }
    }
    this.activePresetId = recipe.id;
    this._captureLastMix(recipe.name);
    this.emit();
  }

  saveCurrentMixAsRecipe(name: string, tag = '个人配方'): SceneRecipe | null {
    const active = this.getActiveTracks();
    if (active.length === 0) {
      showToast('请先开启至少 1 条声轨再保存配方', 'error');
      return null;
    }
    const mix: Record<string, number> = {};
    const pans: Record<string, number> = {};
    active.forEach((t) => {
      const st = this.getTrackState(t.id);
      mix[t.id] = Math.round(st.volume * 100) / 100;
      pans[t.id] = Math.round(st.pan * 100) / 100;
    });
    const recipe: SceneRecipe = {
      id: `user-recipe-${Date.now()}`,
      name: name.trim(),
      tag: tag.trim() || '个人配方',
      desc: active.map((t) => t.shortName).slice(0, 4).join(' · '),
      isCustom: true,
      mix,
      pans,
    };
    this.savedRecipes.unshift(recipe);
    this.activePresetId = recipe.id;
    this._persist();
    this.emit();
    showToast(`已保存专属配方「${recipe.name}」`, 'success');
    return recipe;
  }

  deleteSavedRecipe(id: string): void {
    this.savedRecipes = this.savedRecipes.filter((r) => r.id !== id);
    this.favoriteRecipeIds = this.favoriteRecipeIds.filter((x) => x !== id);
    if (this.activePresetId === id) this.activePresetId = null;
    this._persist();
    this.emit();
    showToast('已删除该专属配方');
  }

  async addCustomTrack(
    meta: Omit<SoundscapeTrack, 'id' | 'isCustom' | 'category' | 'defaultVolume' | 'defaultPan'>,
    blob: Blob
  ): Promise<SoundscapeTrack> {
    const id = `custom-${Date.now()}`;
    const track: SoundscapeTrack = {
      ...meta,
      id,
      category: 'custom',
      defaultVolume: 0.72,
      defaultPan: 0,
      isCustom: true,
      createdAt: new Date().toISOString(),
      mimeType: blob.type || 'audio/webm',
    };

    await putAudioBlob(id, blob);
    this.engine.registerCustomAudio(id, blob);
    this.customTracks.unshift(track);
    this.trackStates.set(id, { active: true, volume: 0.72, pan: 0 });
    this._persist();

    try {
      await this.engine.setTrackState(id, true, 0.72, 0);
    } catch {
      showToast('录音已保存至地图，点击地标即可尝试播放');
    }
    this.selectedMapTrackId = id;
    this.emit();
    return track;
  }

  async removeCustomTrack(id: string): Promise<void> {
    this.engine.removeCustomTrack(id);
    this.customTracks = this.customTracks.filter((t) => t.id !== id);
    this.trackStates.delete(id);
    if (this.selectedMapTrackId === id) this.selectedMapTrackId = null;
    await deleteAudioBlob(id);
    this._persist();
    this.emit();
    showToast('已移除该自定义声景地标');
  }

  encodeCurrentMixParam(): string {
    const active = this.getActiveTracks();
    return active
      .map((t) => `${t.id}:${Math.round(this.getTrackState(t.id).volume * 100)}`)
      .join(',');
  }

  async applyMixFromParam(rawMix: string): Promise<boolean> {
    const entries = rawMix
      .split(',')
      .map((part) => part.split(':'))
      .filter(([id, vol]) => id && !Number.isNaN(Number(vol)));
    if (entries.length === 0) return false;

    const mix: Record<string, number> = {};
    for (const [id, volStr] of entries) {
      if (this.getTrackById(id)) {
        mix[id] = Math.max(0.05, Math.min(1, Number(volStr) / 100));
      }
    }
    if (Object.keys(mix).length === 0) return false;

    await this.applyRecipe({
      id: 'shared-mix',
      name: '好友分享的声景配方',
      tag: '分享导入',
      desc: '',
      mix,
    });
    return true;
  }

  /* 专注与助眠定时（支持暂停/继续与 7s / 30s / 60s 自定义平滑淡出） */
  startTimer(minutes: number, mode: 'focus' | 'sleep' = 'focus'): void {
    this.cancelTimer(false);
    const total = Math.max(60, Math.round(minutes * 60));
    const fadeSec = Math.min(this.timerFadeSeconds, Math.max(5, Math.floor(total * 0.4)));
    this.timer = {
      mode,
      totalSeconds: total,
      remainingSeconds: total,
      fadeSeconds: fadeSec,
      running: true,
      paused: false,
      fading: false,
    };

    if (this.getActiveTracks().length === 0) {
      const preferred =
        mode === 'sleep'
          ? BUILTIN_PRESETS.find((p) => p.tag === '助眠小憩') || BUILTIN_PRESETS[0]
          : BUILTIN_PRESETS.find((p) => p.tag === '深度专注') || BUILTIN_PRESETS[0];
      void this.applyRecipe(preferred);
    }

    this.timerElapsedSec = 0;
    this.timerInterval = window.setInterval(() => {
      if (!this.timer.running || this.timer.paused) return;
      this.timer.remainingSeconds = Math.max(0, this.timer.remainingSeconds - 1);
      this.timerElapsedSec += 1;
      if (this.timerElapsedSec % 60 === 0) {
        const key = todayKey();
        if (this.focusDate !== key) {
          this.focusDate = key;
          this.focusMinutesToday = 0;
          this.focusSessionsToday = 0;
        }
        this.focusMinutesToday += 1;
        this.focusHistory[key] = (this.focusHistory[key] || 0) + 1;
        this._pruneFocusHistory();
        this._persist();
      }

      if (this.timer.remainingSeconds === fadeSec && !this.timer.fading) {
        this.timer.fading = true;
        this.engine.fadeOutAndStop(Math.max(4, fadeSec - 0.5), () => {
          this.trackStates.forEach((st) => {
            st.active = false;
          });
          this.activePresetId = null;
          this.binauralMode = 'off';
          this.timer.running = false;
          this.timer.paused = false;
          this.timer.fading = false;
          this.timer.remainingSeconds = 0;
          if (this.timerInterval) {
            window.clearInterval(this.timerInterval);
            this.timerInterval = null;
          }
          const key = todayKey();
          if (this.focusDate !== key) {
            this.focusDate = key;
            this.focusMinutesToday = 0;
            this.focusSessionsToday = 0;
          }
          this.focusSessionsToday += 1;
          this._persist();
          if (mode === 'focus' && this.focusChime) {
            void this.engine.playCompletionChime();
          }
          showToast(
            mode === 'sleep' ? '助眠声景已温柔淡出，晚安 🌙' : '专注计时完成，声景已柔和收尾 ✨',
            'success'
          );
          this.emit();
        });
      }

      if (this.timer.remainingSeconds === 0 && !this.timer.fading) {
        this.cancelTimer(false);
      }
      this.emit();
    }, 1000);

    showToast(
      `已开启 ${minutes} 分钟${mode === 'sleep' ? '助眠渐隐' : '番茄专注'}定时（尾声 ${fadeSec}s 淡出）`,
      'success'
    );
    this.emit();
  }

  toggleTimerPause(): void {
    if (!this.timer.running || this.timer.fading) return;
    this.timer.paused = !this.timer.paused;
    showToast(this.timer.paused ? '⏸️ 计时已暂停（声景保持陪伴）' : '▶ 计时已恢复');
    this.emit();
  }

  getLast7DaysFocusStats(): Array<{ date: string; label: string; minutes: number; isToday: boolean }> {
    const result: Array<{ date: string; label: string; minutes: number; isToday: boolean }> = [];
    const now = new Date();
    const today = todayKey();
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const mins = key === today ? Math.max(this.focusMinutesToday, this.focusHistory[key] || 0) : this.focusHistory[key] || 0;
      result.push({
        date: key,
        label: i === 0 ? '今天' : `周${weekdays[d.getDay()]}`,
        minutes: mins,
        isToday: key === today,
      });
    }
    return result;
  }

  private _pruneFocusHistory(): void {
    const keys = Object.keys(this.focusHistory).sort();
    while (keys.length > 30) {
      const oldest = keys.shift();
      if (oldest) delete this.focusHistory[oldest];
    }
  }

  cancelTimer(notify = true): void {
    if (this.timerInterval) {
      window.clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
    if (this.timer.fading) {
      this.engine.cancelFadeOut();
    }
    this.timer = {
      ...this.timer,
      running: false,
      paused: false,
      fading: false,
      remainingSeconds: 0,
      totalSeconds: 0,
    };
    if (notify) showToast('已停止定时');
    this.emit();
  }

  exportBackupJson(): string {
    return JSON.stringify(
      {
        app: 'living-soundscape-map',
        version: 4,
        exportedAt: new Date().toISOString(),
        data: {
          theme: this.theme,
          masterVolume: this.masterVolume,
          bassBoost: this.bassBoost,
          warmth: this.warmth,
          reverb: this.reverb,
          organicDrift: this.organicDrift,
          binauralVolume: this.binauralVolume,
          timerFadeSeconds: this.timerFadeSeconds,
          focusChime: this.focusChime,
          favoriteRecipeIds: this.favoriteRecipeIds,
          focusHistory: this.focusHistory,
          savedRecipes: this.savedRecipes,
        },
      },
      null,
      2
    );
  }

  importBackupJson(raw: string): void {
    const parsed = JSON.parse(raw) as { data?: Partial<PersistedData> } & Partial<PersistedData>;
    const src = parsed.data ?? parsed;
    if (!src || typeof src !== 'object') throw new Error('备份格式不正确');
    if (Array.isArray(src.savedRecipes)) {
      this.savedRecipes = src.savedRecipes;
    }
    if (Array.isArray(src.favoriteRecipeIds)) {
      this.favoriteRecipeIds = src.favoriteRecipeIds;
    }
    if (src.focusHistory && typeof src.focusHistory === 'object') {
      this.focusHistory = { ...this.focusHistory, ...src.focusHistory };
    }
    if (src.theme === 'light' || src.theme === 'dark' || src.theme === 'sleep') {
      this.applyTheme(src.theme, false);
    }
    if (typeof src.masterVolume === 'number') {
      this.setMasterVolume(src.masterVolume);
    }
    if (typeof src.bassBoost === 'number') {
      this.setBassBoost(src.bassBoost);
    }
    if (typeof src.warmth === 'number') {
      this.setWarmth(src.warmth);
    }
    if (typeof src.reverb === 'number') {
      this.setReverb(src.reverb);
    }
    if (typeof src.organicDrift === 'boolean') {
      this.setOrganicDrift(src.organicDrift, false);
    }
    if (typeof src.timerFadeSeconds === 'number') {
      this.setTimerFadeSeconds(src.timerFadeSeconds);
    }
    if (typeof src.focusChime === 'boolean') {
      this.focusChime = src.focusChime;
    }
    this._persist();
    this.emit();
  }

  private _initTrackStates(): void {
    for (const t of this.getAllTracks()) {
      if (!this.trackStates.has(t.id)) {
        this.trackStates.set(t.id, {
          active: false,
          volume: t.defaultVolume,
          pan: t.defaultPan,
        });
      }
    }
  }

  private _hydratePersisted(): void {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedData>;
        this.theme =
          parsed.theme === 'dark' || parsed.theme === 'sleep' ? parsed.theme : 'light';
        this.masterVolume = typeof parsed.masterVolume === 'number' ? parsed.masterVolume : 0.8;
        this.bassBoost = typeof parsed.bassBoost === 'number' ? parsed.bassBoost : 0;
        this.warmth = typeof parsed.warmth === 'number' ? parsed.warmth : 0;
        this.reverb = typeof parsed.reverb === 'number' ? parsed.reverb : 0.18;
        this.organicDrift = Boolean(parsed.organicDrift);
        this.binauralVolume =
          typeof parsed.binauralVolume === 'number' ? parsed.binauralVolume : 0.22;
        this.timerFadeSeconds =
          typeof parsed.timerFadeSeconds === 'number' ? parsed.timerFadeSeconds : 7;
        this.timer.fadeSeconds = this.timerFadeSeconds;
        this.focusChime = typeof parsed.focusChime === 'boolean' ? parsed.focusChime : true;
        this.favoriteRecipeIds = Array.isArray(parsed.favoriteRecipeIds)
          ? parsed.favoriteRecipeIds
          : [];
        this.focusHistory =
          parsed.focusHistory && typeof parsed.focusHistory === 'object' ? parsed.focusHistory : {};
        const key = todayKey();
        if (parsed.focusDate === key && typeof parsed.focusMinutesToday === 'number') {
          this.focusDate = key;
          this.focusMinutesToday = parsed.focusMinutesToday;
          this.focusSessionsToday =
            typeof parsed.focusSessionsToday === 'number' ? parsed.focusSessionsToday : 0;
        }
        this.savedRecipes = Array.isArray(parsed.savedRecipes) ? parsed.savedRecipes : [];
        this.customTracks = Array.isArray(parsed.customTracks) ? parsed.customTracks : [];
        this.lastMix = parsed.lastMix && typeof parsed.lastMix === 'object' ? parsed.lastMix : null;
        return;
      }
      const legacyRecipes = localStorage.getItem(LEGACY_RECIPES_KEY);
      if (legacyRecipes) {
        const list = JSON.parse(legacyRecipes) as SceneRecipe[];
        if (Array.isArray(list)) {
          this.savedRecipes = list.map((r) => ({ ...r, tag: r.tag || '个人配方', isCustom: true }));
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }

  private _captureLastMix(preferredLabel?: string): void {
    const active = this.getActiveTracks();
    if (active.length === 0) return;
    const mix: Record<string, number> = {};
    const pans: Record<string, number> = {};
    active.forEach((t) => {
      const st = this.getTrackState(t.id);
      mix[t.id] = Math.round(st.volume * 100) / 100;
      pans[t.id] = Math.round(st.pan * 100) / 100;
    });
    const label = preferredLabel || active.map((t) => t.shortName).slice(0, 3).join(' · ');
    this.lastMix = { mix, pans, label };
    this._persist();
  }

  private _initMediaSessionHandlers(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (this.getActiveTracks().length === 0 || this.isMuted) {
          void this.toggleMuteOrStartDefault();
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        if (this.getActiveTracks().length > 0 && !this.isMuted) {
          void this.toggleMuteOrStartDefault();
        }
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.clearAllTracks();
      });
    } catch {
      // ignore unsupported mediaSession actions
    }
  }

  private _syncMediaSession(): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      const active = this.getActiveTracks();
      if (active.length === 0) {
        navigator.mediaSession.playbackState = 'none';
        return;
      }
      navigator.mediaSession.playbackState = this.isMuted ? 'paused' : 'playing';
      if (typeof MediaMetadata !== 'undefined') {
        const preset = [...BUILTIN_PRESETS, ...this.savedRecipes].find(
          (p) => p.id === this.activePresetId
        );
        navigator.mediaSession.metadata = new MediaMetadata({
          title: preset ? preset.name : active.map((t) => t.shortName).slice(0, 3).join(' · '),
          artist: '角落留声机 · Living Soundscape Map',
          album: this.timer.running
            ? this.timer.mode === 'sleep'
              ? '助眠渐隐声场'
              : '番茄专注声场'
            : '多轨环境声景',
        });
      }
    } catch {
      // ignore mediaSession errors
    }
  }

  private _persist(): void {
    const payload: PersistedData = {
      theme: this.theme,
      masterVolume: this.masterVolume,
      bassBoost: this.bassBoost,
      warmth: this.warmth,
      reverb: this.reverb,
      organicDrift: this.organicDrift,
      binauralVolume: this.binauralVolume,
      timerFadeSeconds: this.timerFadeSeconds,
      focusChime: this.focusChime,
      favoriteRecipeIds: this.favoriteRecipeIds,
      focusDate: this.focusDate,
      focusMinutesToday: this.focusMinutesToday,
      focusSessionsToday: this.focusSessionsToday,
      focusHistory: this.focusHistory,
      savedRecipes: this.savedRecipes,
      customTracks: this.customTracks,
      lastMix: this.lastMix,
    };
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota
    }
  }
}

export const appStore = new AppStore();
