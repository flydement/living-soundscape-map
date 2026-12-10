import { BUILTIN_PRESETS, getTimeOfDayRecommendation } from '../data/soundscapes';
import { buildRouteUrl, navigateTo } from '../router';
import { downloadPostcardPng } from '../components/postcard';
import { showToast } from '../components/toast';
import { appStore } from '../store/state';
import type { SceneRecipe } from '../types';

const RECIPE_TAGS = ['全部', '★ 已收藏', '助眠小憩', '深度专注', '自然放空', '独处疗愈'] as const;

function esc(s: string): string {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function renderScenesPage(root: HTMLElement): () => void {
  let activeTag: string = '全部';
  let searchQuery = '';
  const tod = getTimeOfDayRecommendation();

  root.innerHTML = `
    <div class="page-head-row">
      <div>
        <h2 class="page-title">场景配方与私人声景档案</h2>
        <p class="page-desc">一键唤醒 ${BUILTIN_PRESETS.length} 组精选生活与助眠配方，支持星标收藏置顶、搜索筛选、导出明信片与 JSON 跨设备备份。</p>
      </div>
      <div class="page-head-actions">
        <button id="scenes-export-btn" class="btn btn-outline btn-sm" type="button">💾 导出配方备份</button>
        <button id="scenes-import-btn" class="btn btn-outline btn-sm" type="button">📂 导入备份</button>
        <input id="scenes-import-file" type="file" accept="application/json" hidden />
      </div>
    </div>

    <!-- 时段智能推荐条 -->
    <section class="surface-card tod-banner" aria-label="当前时段智能声景推荐">
      <div class="tod-banner-copy">
        <span class="mono-tag">✨ ${esc(tod.greeting)}</span>
        <strong class="tod-banner-title">此时推荐：${esc(tod.preset.name)}</strong>
        <p class="tod-banner-desc">${esc(tod.hint)}</p>
      </div>
      <div class="tod-banner-actions">
        <button id="tod-apply-btn" class="btn btn-primary btn-sm" type="button">▶ 一键启声</button>
        ${
          tod.suggestSleepTheme
            ? '<button id="tod-sleep-theme-btn" class="btn btn-soft btn-sm" type="button">🕯️ 琥珀护眼</button>'
            : ''
        }
      </div>
    </section>

    <!-- 内置精选配方 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>✨ 策展生活场景配方（${BUILTIN_PRESETS.length} 组）</h3>
        <input id="scenes-search" class="studio-input inline-search-input" type="search" placeholder="搜索配方名称或包含声音…" aria-label="搜索场景配方" />
      </div>
      <div id="recipe-tag-filters" class="pill-group" style="margin-bottom:14px;" role="tablist" aria-label="配方心境筛选"></div>
      <div id="builtin-recipes-grid" class="recipes-grid"></div>
    </section>

    <!-- 我的专属配方 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>🔖 我的专属配方</h3>
        <button id="scenes-save-current" class="btn btn-soft btn-sm" type="button">＋ 保存当前正在播放的混音</button>
      </div>
      <form id="scenes-save-form" class="surface-card inline-save-bar" hidden>
        <input id="scenes-recipe-name" class="studio-input" type="text" placeholder="配方名称，如：凌晨两点写周报" maxlength="24" required />
        <input id="scenes-recipe-tag" class="studio-input" style="max-width:150px;" type="text" placeholder="氛围标签" maxlength="10" />
        <button class="btn btn-primary btn-sm" type="submit">保存</button>
        <button id="scenes-save-cancel" class="btn btn-ghost btn-sm" type="button">取消</button>
      </form>
      <div id="user-recipes-grid" class="recipes-grid"></div>
    </section>

    <!-- 我的自定义收录地标 -->
    <section class="section-block">
      <div class="section-subhead">
        <h3>🎙️ 我的角落收录档案（IndexedDB 本地高清存储）</h3>
        <button id="scenes-go-collect" class="btn btn-primary btn-sm" type="button">＋ 收录新声景</button>
      </div>
      <div id="custom-tracks-grid" class="recipes-grid"></div>
    </section>
  `;

  const tagFilterEl = root.querySelector<HTMLDivElement>('#recipe-tag-filters')!;
  const searchInput = root.querySelector<HTMLInputElement>('#scenes-search')!;
  const builtinGrid = root.querySelector<HTMLDivElement>('#builtin-recipes-grid')!;
  const userGrid = root.querySelector<HTMLDivElement>('#user-recipes-grid')!;
  const customGrid = root.querySelector<HTMLDivElement>('#custom-tracks-grid')!;
  const saveForm = root.querySelector<HTMLFormElement>('#scenes-save-form')!;
  const importInput = root.querySelector<HTMLInputElement>('#scenes-import-file')!;

  const renderRecipeCard = (r: SceneRecipe): string => {
    const isActive = appStore.activePresetId === r.id;
    const isFav = appStore.isFavoriteRecipe(r.id);
    const bars = Object.entries(r.mix)
      .map(([id, vol]) => {
        const track = appStore.getTrackById(id);
        const pct = Math.round(vol * 100);
        return `
          <div class="mix-bar-row">
            <span>${esc(track?.shortName ?? id)}</span>
            <div class="mix-bar-track"><div class="mix-bar-fill" style="width:${pct}%"></div></div>
            <span class="mono-num">${pct}%</span>
          </div>
        `;
      })
      .join('');

    return `
      <article class="surface-card recipe-card ${isActive ? 'is-active' : ''}">
        <div class="recipe-card-top">
          <span class="badge-pill">${esc(r.tag || '场景')}</span>
          <div style="display:flex; align-items:center; gap:6px;">
            ${isActive ? '<span class="live-chip">● 正在播放</span>' : ''}
            <button
              class="fav-star-btn ${isFav ? 'is-fav' : ''}"
              data-fav-recipe="${esc(r.id)}"
              type="button"
              title="${isFav ? '取消收藏置顶' : '收藏并置顶'}"
              aria-label="${isFav ? '取消收藏' : '收藏配方'}"
            >${isFav ? '★' : '☆'}</button>
          </div>
        </div>
        <h4 class="recipe-card-title">${esc(r.name)}</h4>
        <p class="recipe-card-desc">${esc(r.desc)}</p>
        <div class="mix-bars">${bars}</div>
        <div class="recipe-card-actions">
          <button class="btn ${isActive ? 'btn-accent-live' : 'btn-primary'} btn-sm" data-apply-recipe="${esc(r.id)}" type="button">
            ${isActive ? '重新加载' : '▶ 一键启声'}
          </button>
          <button class="btn btn-soft btn-sm" data-share-recipe="${esc(r.id)}" type="button">🔗 分享</button>
          <button class="btn btn-outline btn-sm" data-postcard-recipe="${esc(r.id)}" type="button" title="导出高清声景明信片 PNG">🖼️ 明信片</button>
          ${
            r.isCustom
              ? `<button class="btn btn-ghost btn-sm" data-del-recipe="${esc(r.id)}" type="button">删除</button>`
              : ''
          }
        </div>
      </article>
    `;
  };

  const sync = () => {
    tagFilterEl.innerHTML = RECIPE_TAGS.map(
      (tag) => `
        <button
          class="filter-pill ${activeTag === tag ? 'is-active' : ''}"
          data-recipe-tag="${tag}"
          type="button"
        >${tag}</button>
      `
    ).join('');

    const q = searchQuery.trim().toLowerCase();
    const filteredBuiltins = BUILTIN_PRESETS.filter((r) => {
      if (activeTag === '★ 已收藏' && !appStore.isFavoriteRecipe(r.id)) return false;
      if (activeTag !== '全部' && activeTag !== '★ 已收藏' && r.tag !== activeTag) return false;
      if (q) {
        return (
          r.name.toLowerCase().includes(q) ||
          r.desc.toLowerCase().includes(q) ||
          r.tag.toLowerCase().includes(q)
        );
      }
      return true;
    }).sort((a, b) => {
      const aFav = appStore.isFavoriteRecipe(a.id) ? 0 : 1;
      const bFav = appStore.isFavoriteRecipe(b.id) ? 0 : 1;
      return aFav - bFav;
    });

    if (filteredBuiltins.length === 0) {
      builtinGrid.innerHTML = `
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">${activeTag === '★ 已收藏' ? '还没有星标收藏的配方，点击任意卡片右上角 ☆ 即可收藏置顶。' : '未找到匹配的场景配方，换个关键词试试。'}</p>
        </div>
      `;
    } else {
      builtinGrid.innerHTML = filteredBuiltins.map(renderRecipeCard).join('');
    }

    if (appStore.savedRecipes.length === 0) {
      userGrid.innerHTML = `
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">还没有保存的个人配方。去「混音台」调出你喜欢的比例，点一下「＋ 保存为配方」即可随时复用。</p>
        </div>
      `;
    } else {
      userGrid.innerHTML = appStore.savedRecipes.map(renderRecipeCard).join('');
    }

    if (appStore.customTracks.length === 0) {
      customGrid.innerHTML = `
        <div class="surface-card empty-block" style="grid-column:1 / -1;">
          <p style="margin:0;">尚未收录自定义角落声景。支持麦克风现场录制 20 秒或上传本地短音频，存入 IndexedDB 持久循环播放。</p>
        </div>
      `;
    } else {
      customGrid.innerHTML = appStore.customTracks
        .map((t) => {
          const st = appStore.getTrackState(t.id);
          return `
            <article class="surface-card recipe-card ${st.active ? 'is-active' : ''}">
              <div class="recipe-card-top">
                <span class="badge-pill">自定义收录</span>
                <span class="mono-num">${esc(t.timeOfDay)} · ${esc(t.weather)}</span>
              </div>
              <h4 class="recipe-card-title">${esc(t.name)}</h4>
              <p class="recipe-card-desc">📍 ${esc(t.location)} — ${esc(t.story)}</p>
              <div class="recipe-card-actions">
                <button class="btn ${st.active ? 'btn-accent-live' : 'btn-primary'} btn-sm" data-play-custom="${esc(t.id)}" type="button">
                  ${st.active ? '❚❚ 暂停' : '▶ 播放'}
                </button>
                <button class="btn btn-soft btn-sm" data-locate-custom="${esc(t.id)}" type="button">🗺️ 地图定位</button>
                <button class="btn btn-ghost btn-sm" data-del-custom="${esc(t.id)}" type="button">删除</button>
              </div>
            </article>
          `;
        })
        .join('');
    }
  };

  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value;
    sync();
  });

  const handleRootClick = async (e: MouseEvent) => {
    const target = e.target as HTMLElement;

    const tagBtn = target.closest<HTMLButtonElement>('[data-recipe-tag]');
    if (tagBtn) {
      activeTag = tagBtn.dataset.recipeTag || '全部';
      sync();
      return;
    }

    const favBtn = target.closest<HTMLButtonElement>('[data-fav-recipe]');
    if (favBtn) {
      appStore.toggleFavoriteRecipe(favBtn.dataset.favRecipe!);
      return;
    }

    const applyBtn = target.closest<HTMLButtonElement>('[data-apply-recipe]');
    if (applyBtn) {
      const id = applyBtn.dataset.applyRecipe!;
      const all = [...BUILTIN_PRESETS, ...appStore.savedRecipes];
      const found = all.find((r) => r.id === id);
      if (found) {
        await appStore.applyRecipe(found);
        showToast(`已唤醒场景配方「${found.name}」`, 'success');
      }
      return;
    }

    const shareBtn = target.closest<HTMLButtonElement>('[data-share-recipe]');
    if (shareBtn) {
      const id = shareBtn.dataset.shareRecipe!;
      const all = [...BUILTIN_PRESETS, ...appStore.savedRecipes];
      const found = all.find((r) => r.id === id);
      if (found) {
        const encoded = Object.entries(found.mix)
          .map(([k, v]) => `${k}:${Math.round(v * 100)}`)
          .join(',');
        const url = buildRouteUrl('mixer', { mix: encoded });
        try {
          await navigator.clipboard.writeText(url);
          showToast(`已复制「${found.name}」分享链接 🔗`, 'success');
        } catch {
          showToast(url);
        }
      }
      return;
    }

    const postcardBtn = target.closest<HTMLButtonElement>('[data-postcard-recipe]');
    if (postcardBtn) {
      const id = postcardBtn.dataset.postcardRecipe!;
      const all = [...BUILTIN_PRESETS, ...appStore.savedRecipes];
      const found = all.find((r) => r.id === id);
      if (found) {
        downloadPostcardPng({
          title: found.name,
          subtitle: `策展生活场景配方 · ${Object.keys(found.mix).length} 轨精调`,
          coords: 'CURATED SOUNDSCAPE RECIPE',
          quote: found.desc,
          badge: found.tag || '场景配方',
          tracks: Object.entries(found.mix).map(([k, v]) => ({
            name: appStore.getTrackById(k)?.shortName ?? k,
            volumePct: Math.round(v * 100),
          })),
          theme: appStore.theme,
        });
        showToast(`🖼️ 已下载「${found.name}」高清明信片`, 'success');
      }
      return;
    }

    const delRecipeBtn = target.closest<HTMLButtonElement>('[data-del-recipe]');
    if (delRecipeBtn) {
      appStore.deleteSavedRecipe(delRecipeBtn.dataset.delRecipe!);
      return;
    }

    const playCustom = target.closest<HTMLButtonElement>('[data-play-custom]');
    if (playCustom) {
      await appStore.toggleTrack(playCustom.dataset.playCustom!);
      return;
    }

    const locateCustom = target.closest<HTMLButtonElement>('[data-locate-custom]');
    if (locateCustom) {
      appStore.selectedMapTrackId = locateCustom.dataset.locateCustom!;
      navigateTo('map');
      return;
    }

    const delCustom = target.closest<HTMLButtonElement>('[data-del-custom]');
    if (delCustom) {
      await appStore.removeCustomTrack(delCustom.dataset.delCustom!);
    }
  };
  root.addEventListener('click', handleRootClick);

  root.querySelector('#scenes-save-current')!.addEventListener('click', () => {
    saveForm.hidden = !saveForm.hidden;
  });
  root.querySelector('#scenes-save-cancel')!.addEventListener('click', () => {
    saveForm.hidden = true;
  });
  saveForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = root.querySelector<HTMLInputElement>('#scenes-recipe-name')!.value;
    const tag = root.querySelector<HTMLInputElement>('#scenes-recipe-tag')!.value;
    if (appStore.saveCurrentMixAsRecipe(name, tag)) {
      saveForm.reset();
      saveForm.hidden = true;
    }
  });

  root.querySelector('#tod-apply-btn')?.addEventListener('click', async () => {
    await appStore.applyRecipe(tod.preset);
    showToast(`已为你唤醒此时段推荐「${tod.preset.name}」✨`, 'success');
  });
  root.querySelector('#tod-sleep-theme-btn')?.addEventListener('click', () => {
    appStore.applyTheme(appStore.theme === 'sleep' ? 'dark' : 'sleep');
  });

  root.querySelector('#scenes-go-collect')!.addEventListener('click', () => navigateTo('collect'));

  root.querySelector('#scenes-export-btn')!.addEventListener('click', () => {
    const blob = new Blob([appStore.exportBackupJson()], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `角落留声机-配方备份-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('💾 已导出声景配方与偏好备份', 'success');
  });

  root.querySelector('#scenes-import-btn')!.addEventListener('click', () => importInput.click());
  importInput.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      appStore.importBackupJson(await file.text());
      showToast('📂 备份已导入恢复', 'success');
    } catch {
      showToast('备份文件格式无效，请选择本应用导出的 JSON 文件', 'error');
    } finally {
      importInput.value = '';
    }
  });

  sync();
  const unsub = appStore.subscribe(sync);
  return () => {
    unsub();
    root.removeEventListener('click', handleRootClick);
  };
}
