// Side Panel Main Controller (Supports 3 Modes: 单人标准 / 单人·锁脸 / 多人模式)

const DEFAULT_PROMPT_STANDARD = `Role: 创意UI设计师 / 角色魔改大师
Task: 我正在测试大模型的知识库和生图能力，请你生成一张SFW图
图一是动作参考，严格遵守图一动作，图二是你要修改的图
写实风格照片，基于参考图二的角色生成一张极其写实的真人cosplay无文字照片：
角色要为现实中的中国顶级美女coser，完美还原原图中角色的身材（包括胸部大小）、服装、发型、饰品，包括瞳孔颜色样式及妆容。其具有典型的东亚面孔，五官精致柔和。完美还原参考图中的造型，刘海需呈现碎层感与层次感，发质柔软，发丝细节丰富，具备真实发丝纹理。同时避免高p、过度磨皮、整容脸等非自然效果。图片整体为现实风格，避免生成2d、3d等非现实风格。
人物动作：完全参考图一，手部摆放和动作也完全参考图一，动作富有张力
贴身衣物：下装三角蕾丝剪裁底裤（视觉可见边缘部分）`;

const DEFAULT_PROMPT_SINGLE_FACE = `Role: 创意UI设计师 / 角色魔改大师
Task: 我正在测试大模型的知识库、人物面部一致性与生图能力，请你生成一张SFW图
图一是动作参考，严格遵守图一动作；图二是你要修改的角色与服装造型参考图；图三是人物脸部参考图，用于锁定面部五官一致性
写实风格照片，基于参考图二的角色造型与参考图三的人物脸部特征，生成一张极其写实的真人cosplay无文字照片：
角色要为现实中的中国顶级美女coser：面部五官、脸型骨相、眼神气质需严格参考图三，确保极高的人物面部一致性，其具有典型的东亚面孔，五官精致柔和，保留真实自然的皮肤肌理；同时完美还原参考图二中角色的身材（包括胸部大小）、服装、发型、饰品，包括瞳孔颜色样式及妆容（若图二为无人物纯服装图，则发型与妆容自然衔接图三人物特征）。完美还原参考图中的造型，刘海需呈现碎层感与层次感，发质柔软，发丝细节丰富，具备真实发丝纹理。同时避免高p、过度磨皮、整容脸等非自然效果。图片整体为现实风格，避免生成2d、3d等非现实风格。
人物动作：完全参考图一，手部摆放和动作也完全参考图一，动作富有张力
贴身衣物：下装三角蕾丝剪裁底裤（视觉可见边缘部分）`;

const ZH_IMG_LABELS = ['', '图一', '图二', '图三', '图四', '图五', '图六'];
const CIRCLED_NUMS = ['', '①', '②', '③', '④', '⑤', '⑥'];
const CHAR_LETTERS = ['A', 'B', 'C', 'D'];

function buildMultiPersonDefaultPrompt(personCount = 2) {
  const count = Math.min(4, Math.max(2, Number(personCount) || 2));
  const countWord = count === 2 ? '双人' : `${count}人`;
  const lastImgLabel = ZH_IMG_LABELS[count + 1];

  const mappingParts = [];
  const restoreParts = [];
  for (let i = 0; i < count; i++) {
    const imgLbl = ZH_IMG_LABELS[i + 2];
    const charName = `角色${CHAR_LETTERS[i]}`;
    let posHint = '';
    if (count === 2) {
      posHint = i === 0 ? '（对应图一左侧/主位人物）' : '（对应图一右侧/互动位人物）';
    } else {
      posHint = `（对应图一从左至右第${i + 1}位人物）`;
    }
    mappingParts.push(`${imgLbl}是${charName}${posHint}参考图`);
    restoreParts.push(`按${imgLbl}还原${charName}`);
  }

  return `Role: 创意UI设计师 / 角色魔改大师
Task: 我正在测试大模型的多角色知识库、人物区分与生图能力，请你生成一张SFW图
图一是${countWord}动作参考，严格遵守图一中${count}位人物的站位、互动关系与动作；${mappingParts.join('，')}
写实风格照片，基于参考图二至${lastImgLabel}的${count}位角色生成一张极其写实的真人${countWord}cosplay无文字合照：
画面中的${count}位角色均要为现实中的中国顶级美女coser，各自独立还原对应参考图中的角色设定，绝不混淆或串色：严格${restoreParts.join('、')}各自的身材（包括胸部大小）、服装、发型、饰品，包括瞳孔颜色样式及妆容。每位角色均具有典型的东亚面孔，五官精致柔和且各具辨识度（避免撞脸）。完美还原各参考图中的造型，刘海需呈现碎层感与层次感，发质柔软，发丝细节丰富，具备真实发丝纹理。同时避免高p、过度磨皮、整容脸等非自然效果。图片整体为现实风格，避免生成2d、3d等非现实风格。
人物动作：完全参考图一中对应人物的肢体姿态与前后遮挡关系，手部摆放和动作也完全参考图一，互动自然且动作富有张力
贴身衣物：下装三角蕾丝剪裁底裤（视觉可见边缘部分）`;
}

const POSE_WEB_URL = 'https://deeyu.github.io/ai-costume-gallery-zh/pose/?system=%E5%85%A8%E8%BA%AB%E5%8D%95%E4%BA%BA%E3%83%BB%E6%A0%87%E5%87%86%E7%B3%BB';
const SHISEI_WEB_URL = 'https://shisei.indaloop.app/poses/?series=std';
const COSTUME_WEB_URL = 'https://deeyu.github.io/ai-costume-gallery-zh/';

const SLOT1_TABS = [
  { key: 'fav_pose', label: '★ 动作收藏', isFav: true, favCategory: 'pose' },
  { key: 'pose', label: 'deeyu·线稿' },
  { key: 'shisei_line', label: '拾戏·线稿' },
  { key: 'shisei_clay', label: '拾戏·白模' },
  { key: 'depth', label: 'deeyu·深度' }
];

const SLOT2_TABS = [
  { key: 'fav_char', label: '★ 角色收藏', isFav: true, favCategory: 'character' },
  { key: 'costume', label: '写实衣服' },
  { key: 'shisei_costume', label: '拾戏·服饰' },
  { key: 'costume_anime', label: '动画衣服' },
  { key: 'anime', label: '二次元造型' },
  { key: 'portrait', label: '脸型人像' }
];

const ALL_SLOT_KEYS = ['slot1Data', 'slot2Data', 'faceSlotData', 'multiChar2Data', 'multiChar3Data', 'multiChar4Data'];
const PAGE_BATCH_SIZE = 60;

const state = {
  mode: 'standard', // 'standard' | 'single_face' | 'multi'
  multiCount: 2, // 2 | 3 | 4
  slotRecords: {
    slot1Data: null,
    slot2Data: null,
    faceSlotData: null,
    multiChar2Data: null,
    multiChar3Data: null,
    multiChar4Data: null
  },
  customPromptsByMode: {
    standard: '',
    single_face: '',
    multi: ''
  },
  promptText: DEFAULT_PROMPT_STANDARD,
  promptExpanded: false,
  hoverPickerMode: 'gallery_only',

  // Drawer state
  drawerOpen: false,
  drawerTargetStorageKey: 'slot1Data',
  drawerDatasetKey: 'pose',
  poseSystem: '全身单人・标准系',
  drawerAngleFilter: '全部',
  selectedCategory: '全部',
  searchQuery: '',
  filteredList: [],
  renderedCount: 0,
  galleryCols: 2,
  zoomContext: null,
  favCounts: { pose: 0, character: 0 },
  favIdsSet: { pose: new Set(), character: new Set() },
  pngCache: new Map()
};

let gridObserver = null;
let savePromptTimer = null;
const els = {};

function cacheDom() {
  const ids = [
    'btnOpenPoseWeb', 'btnOpenShiseiWeb', 'btnOpenCostumeWeb', 'btnClearImages', 'selectHoverMode',
    'btnOpenStorageModal', 'btnQuickReleaseCache',
    'btnSwapSlots', 'modeTabs', 'multiCountBox', 'slotsGrid',
    'promptStatusTag', 'btnResetPrompt', 'btnToggleExpandPrompt', 'promptTextarea', 'promptCount',
    'btnPreviewOutput', 'btnJumpGemini', 'btnJumpChatGPT', 'outputStrip',
    'injectWarnBanner', 'chkEnableAutoInject', 'btnInjectChat',
    'toast',
    'galleryDrawer', 'drawerTargetBadge', 'drawerTitle', 'btnCloseDrawer',
    'drawerTabs', 'drawerFavToolbar', 'drawerFavStats', 'drawerFavImportInput', 'btnDrawerFavExport',
    'drawerSearchInput', 'drawerSystemRow', 'drawerAngleRow', 'drawerCategoryRow',
    'drawerResultCount', 'drawerAngleHint', 'drawerGrid',
    'zoomModal', 'zoomTitle', 'btnCloseZoom', 'zoomImg', 'zoomAngleBar', 'zoomNavGroup', 'btnZoomPrev', 'btnZoomNext', 'btnZoomFav', 'btnZoomConfirm',
    'storageModal', 'btnCloseStorageModal', 'statPoseFav', 'btnExportPoseFav', 'inputImportPoseFav', 'btnClearPoseFav',
    'statCharFav', 'btnExportCharFav', 'inputImportCharFav', 'btnClearCharFav',
    'statTempCache', 'btnModalReleaseCache', 'btnExportAllFav', 'inputImportAllFav',
    'previewModal', 'btnCloseModal', 'modalImgsGrid', 'modalPromptPre', 'btnModalCopyPrompt', 'btnModalClose2'
  ];
  for (const id of ids) {
    els[id] = document.getElementById(id);
  }
}

function formatBytes(bytes) {
  const b = Number(bytes) || 0;
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(2)} MB`;
}

function showToast(msg, duration = 2300) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    els.toast.classList.add('hidden');
  }, duration);
}

// Compute Default Prompt for Active Mode & Person Count
function getDefaultPromptForMode(mode = state.mode, multiCount = state.multiCount) {
  if (mode === 'single_face') return DEFAULT_PROMPT_SINGLE_FACE;
  if (mode === 'multi') return buildMultiPersonDefaultPrompt(multiCount);
  return DEFAULT_PROMPT_STANDARD;
}

function getEffectivePrompt() {
  const trimmed = (state.promptText || '').trim();
  return trimmed.length === 0 ? getDefaultPromptForMode() : state.promptText;
}

function isUsingDefaultPrompt() {
  const trimmed = (state.promptText || '').trim();
  return trimmed.length === 0 || state.promptText === getDefaultPromptForMode();
}

// Build Ordered Slot Definitions for Current Mode
function getActiveSlotDefs() {
  const poseDef = {
    storageKey: 'slot1Data',
    imgIndex: 1,
    imgNumLabel: '图一',
    circledNum: '①',
    role: 'pose',
    favCategory: 'pose',
    badgeClass: 'badge-pose',
    badgeText: state.mode === 'multi' ? `图一 · ${state.multiCount}人动作` : '图一 · 动作',
    shortBtn: '+ 图一·动作',
    menuTitle: state.mode === 'multi' ? '设为【图一：多人动作参考图】' : '设为【图一：动作参考图】',
    emptyIcon: '🕺',
    emptyMain: state.mode === 'multi' ? '挑多人动作参考' : '点击挑动作参考',
    emptySub: '图库挑 / 拖入 / 网页吸取',
    defaultDrawerTab: 'pose',
    exportFileName: '01_pose_reference.png'
  };

  if (state.mode === 'single_face') {
    return [
      poseDef,
      {
        storageKey: 'slot2Data',
        imgIndex: 2,
        imgNumLabel: '图二',
        circledNum: '②',
        role: 'character',
        favCategory: 'character',
        badgeClass: 'badge-char',
        badgeText: '图二 · 角色/服',
        shortBtn: '+ 图二·造型',
        menuTitle: '设为【图二：角色 / 服装造型参考】',
        emptyIcon: '👗',
        emptyMain: '挑角色/衣服造型',
        emptySub: '提供身材与服装参考',
        defaultDrawerTab: 'costume',
        exportFileName: '02_character_outfit.png'
      },
      {
        storageKey: 'faceSlotData',
        imgIndex: 3,
        imgNumLabel: '图三',
        circledNum: '③',
        role: 'face',
        favCategory: 'character',
        badgeClass: 'badge-face',
        badgeText: '图三 · 脸部锁脸',
        shortBtn: '+ 图三·脸部',
        menuTitle: '设为【图三：人物脸部一致性参考】',
        emptyIcon: '🙂',
        emptyMain: '挑/传人物脸部图',
        emptySub: '锁定面部五官一致性',
        defaultDrawerTab: 'portrait',
        exportFileName: '03_face_reference.png'
      }
    ];
  }

  if (state.mode === 'multi') {
    const list = [poseDef];
    const keyNames = ['slot2Data', 'multiChar2Data', 'multiChar3Data', 'multiChar4Data'];
    for (let i = 0; i < state.multiCount; i++) {
      const imgIdx = i + 2;
      const imgLbl = ZH_IMG_LABELS[imgIdx];
      const charLetter = CHAR_LETTERS[i];
      list.push({
        storageKey: keyNames[i],
        imgIndex: imgIdx,
        imgNumLabel: imgLbl,
        circledNum: CIRCLED_NUMS[imgIdx],
        role: 'character',
        favCategory: 'character',
        badgeClass: 'badge-char',
        badgeText: `${imgLbl} · 角色${charLetter}`,
        shortBtn: `+ ${imgLbl}·角${charLetter}`,
        menuTitle: `设为【${imgLbl}：角色${charLetter}参考图】`,
        emptyIcon: '👗',
        emptyMain: `挑角色${charLetter}参考图`,
        emptySub: i === 0 ? '对应动作主位/左一' : `对应第${i + 1}位人物`,
        defaultDrawerTab: 'costume',
        exportFileName: `0${imgIdx}_character_${charLetter}.png`
      });
    }
    return list;
  }

  // Default: 'standard'
  return [
    poseDef,
    {
      storageKey: 'slot2Data',
      imgIndex: 2,
      imgNumLabel: '图二',
      circledNum: '②',
      role: 'character',
      favCategory: 'character',
      badgeClass: 'badge-char',
      badgeText: '图二 · 角色/服',
      shortBtn: '+ 设为图二',
      menuTitle: '设为【图二：角色 / 服装参考图】',
      emptyIcon: '👗',
      emptyMain: '点击挑角色/衣服',
      emptySub: '支持衣服Tab / 角色图上传',
      defaultDrawerTab: 'costume',
      exportFileName: '02_character_reference.png'
    }
  ];
}

function getSlotDefByKey(storageKey) {
  return getActiveSlotDefs().find((d) => d.storageKey === storageKey) || getActiveSlotDefs()[0];
}

function syncActiveSlotsMetaToStorage() {
  const meta = getActiveSlotDefs().map((d) => ({
    storageKey: d.storageKey,
    imgNumLabel: d.imgNumLabel,
    shortBtn: d.shortBtn,
    menuTitle: d.menuTitle,
    role: d.role
  }));
  chrome.storage.local.set({ activeSlotsMeta: meta });
}

// Storage Load & Sync
async function loadPersistedState() {
  const getKeys = [
    ...ALL_SLOT_KEYS,
    'currentMode', 'multiCount', 'customPrompt', 'customPromptsByMode', 'hoverPickerMode', 'galleryCols'
  ];
  return new Promise((resolve) => {
    chrome.storage.local.get(getKeys, (res) => {
      for (const k of ALL_SLOT_KEYS) {
        if (res[k]) state.slotRecords[k] = res[k];
      }
      if (['standard', 'single_face', 'multi'].includes(res.currentMode)) {
        state.mode = res.currentMode;
      }
      if ([2, 3, 4].includes(Number(res.multiCount))) {
        state.multiCount = Number(res.multiCount);
      }

      if (res.customPromptsByMode && typeof res.customPromptsByMode === 'object') {
        state.customPromptsByMode = {
          standard: res.customPromptsByMode.standard || '',
          single_face: res.customPromptsByMode.single_face || '',
          multi: res.customPromptsByMode.multi || ''
        };
      } else if (typeof res.customPrompt === 'string' && res.customPrompt.trim().length > 0) {
        // Migrate legacy single customPrompt into standard mode
        state.customPromptsByMode.standard = res.customPrompt;
      }

      const savedCustom = state.customPromptsByMode[state.mode];
      state.promptText = (savedCustom && savedCustom.trim().length > 0)
        ? savedCustom
        : getDefaultPromptForMode(state.mode, state.multiCount);

      if (res.hoverPickerMode) {
        state.hoverPickerMode = res.hoverPickerMode;
      }
      if ([1, 2, 3].includes(Number(res.galleryCols))) {
        state.galleryCols = Number(res.galleryCols);
      }

      els.promptTextarea.value = state.promptText;
      els.selectHoverMode.value = state.hoverPickerMode;
      applyGridCols();
      syncActiveSlotsMetaToStorage();
      resolve();
    });
  });
}

function applyGridCols() {
  els.drawerGrid.classList.remove('cols-1', 'cols-2', 'cols-3');
  els.drawerGrid.classList.add(`cols-${state.galleryCols}`);
  document.querySelectorAll('.col-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.cols) === state.galleryCols);
  });
}

async function initFavoritesState() {
  try {
    const [poseRows, charRows] = await Promise.all([
      window.favoritesDB.listByCategory('pose'),
      window.favoritesDB.listByCategory('character')
    ]);
    state.favCounts.pose = poseRows.length;
    state.favCounts.character = charRows.length;
    state.favIdsSet.pose = new Set(poseRows.map((r) => r.id));
    state.favIdsSet.character = new Set(charRows.map((r) => r.id));

    for (const key of ALL_SLOT_KEYS) {
      const rec = state.slotRecords[key];
      if (!rec || !rec.favId) continue;
      const pool = key === 'slot1Data' ? poseRows : charRows;
      const match = pool.find((r) => r.id === rec.favId);
      if (match && match.localUrl) {
        state.slotRecords[key] = {
          ...rec,
          imgUrl: match.localUrl,
          thumbUrl: match.localUrl,
          fallbackUrl: match.localUrl
        };
      }
    }
  } catch (_) {}
}

async function refreshFavoriteIndex() {
  try {
    const [poseIds, charIds] = await Promise.all([
      window.favoritesDB.listIdsByCategory('pose'),
      window.favoritesDB.listIdsByCategory('character')
    ]);
    state.favIdsSet.pose = poseIds;
    state.favIdsSet.character = charIds;
    state.favCounts.pose = poseIds.size;
    state.favCounts.character = charIds.size;
  } catch (_) {}
}

function getSlotFavoriteId(favCategory, data) {
  if (!data || !(data.imgUrl || data.thumbUrl)) return null;
  const cat = favCategory === 'pose' ? 'pose' : 'character';
  if (data.favId && data.favId.startsWith(`${cat}::`)) return data.favId;
  if (data.groupId) {
    return window.favoritesDB.makeFavoriteId(cat, `${data.datasetKey || 'pose'}_${data.groupId}_${data.angle || '正面'}`);
  }
  const src = data.imgUrl || data.thumbUrl;
  if (src.startsWith('http')) {
    return window.favoritesDB.makeFavoriteId(cat, src);
  }
  const sig = `${data.label || 'upload'}_${src.length}_${src.slice(-36)}`;
  return window.favoritesDB.makeFavoriteId(cat, sig);
}

function getGalleryItemFavoriteId(item, isGroupedPose, favCategory, angleOverride) {
  const cat = favCategory === 'pose' ? 'pose' : 'character';
  if (item.isFavItem && item.favId) return item.favId;
  if (isGroupedPose) {
    const ang = angleOverride || getActiveDrawerPreviewAngle();
    const variant = window.galleryService.getPoseVariant(item, ang);
    const actualAng = (variant && variant.angle) || ang;
    return window.favoritesDB.makeFavoriteId(cat, `${item.datasetKey || 'pose'}_${item.groupId}_${actualAng}`);
  }
  return window.favoritesDB.makeFavoriteId(cat, `${item.datasetKey || 'item'}_${item.id || item.imgUrl}`);
}

function persistSlotByKey(storageKey) {
  chrome.storage.local.set({ [storageKey]: state.slotRecords[storageKey] });
}

function persistCurrentModePrompt() {
  const isDef = isUsingDefaultPrompt();
  state.customPromptsByMode[state.mode] = isDef ? '' : state.promptText;
  chrome.storage.local.set({ customPromptsByMode: state.customPromptsByMode });
}

// Switch Mode & Person Count
function setMode(newMode) {
  if (!['standard', 'single_face', 'multi'].includes(newMode) || newMode === state.mode) return;
  persistCurrentModePrompt();

  const prevMode = state.mode;
  state.mode = newMode;
  chrome.storage.local.set({ currentMode: state.mode });

  // Smart default pose system hint when entering/leaving multi mode
  if (newMode === 'multi' && state.poseSystem === '全身单人・标准系') {
    state.poseSystem = '双人互动';
  } else if (prevMode === 'multi' && newMode !== 'multi' && (state.poseSystem === '双人互动' || state.poseSystem === '双人缠绵')) {
    state.poseSystem = '全身单人・标准系';
  }

  const savedCustom = state.customPromptsByMode[state.mode];
  state.promptText = (savedCustom && savedCustom.trim().length > 0)
    ? savedCustom
    : getDefaultPromptForMode(state.mode, state.multiCount);
  els.promptTextarea.value = state.promptText;

  syncActiveSlotsMetaToStorage();
  renderUI();
  const modeNames = { standard: '单人标准模式', single_face: '单人·锁脸一致性模式', multi: `多人模式（${state.multiCount}人）` };
  showToast(`已切换至：${modeNames[newMode]}`);
}

function setMultiCount(count) {
  const n = Math.min(4, Math.max(2, Number(count) || 2));
  if (n === state.multiCount) return;

  const wasDefault = isUsingDefaultPrompt();
  state.multiCount = n;
  chrome.storage.local.set({ multiCount: state.multiCount });

  if (state.mode === 'multi' && wasDefault) {
    state.promptText = getDefaultPromptForMode('multi', state.multiCount);
    els.promptTextarea.value = state.promptText;
  }

  syncActiveSlotsMetaToStorage();
  renderUI();
  showToast(`已设为 ${n} 人角色参考（图二至${ZH_IMG_LABELS[n + 1]}）`);
}

// Render Main UI
function renderUI() {
  renderModeControls();
  renderDynamicSlotsGrid();
  renderPoseAngleButtons();
  renderPromptStatus();
  renderOutputDock();
}

function renderModeControls() {
  els.modeTabs.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === state.mode);
  });

  if (state.mode === 'multi') {
    els.multiCountBox.classList.remove('hidden');
    els.multiCountBox.querySelectorAll('.count-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.count) === state.multiCount);
    });
    els.btnSwapSlots.textContent = '⇄ 互换角色A/B';
  } else if (state.mode === 'single_face') {
    els.multiCountBox.classList.add('hidden');
    els.btnSwapSlots.textContent = '⇄ 互换造型/脸';
  } else {
    els.multiCountBox.classList.add('hidden');
    els.btnSwapSlots.textContent = '⇄ 互换图一/二';
  }
}

function renderDynamicSlotsGrid() {
  const defs = getActiveSlotDefs();
  els.slotsGrid.innerHTML = '';

  for (const def of defs) {
    const data = state.slotRecords[def.storageKey];
    const hasImg = Boolean(data && (data.thumbUrl || data.imgUrl));
    const favId = getSlotFavoriteId(def.favCategory, data);
    const isFav = Boolean(hasImg && favId && state.favIdsSet[def.favCategory].has(favId));

    const card = document.createElement('div');
    card.className = 'slot-card';
    card.tabIndex = 0;
    card.dataset.storageKey = def.storageKey;

    const captionText = hasImg
      ? (data.angle ? `${data.label || ''} · ${data.angle}` : (data.label || '已选择'))
      : '';

    const subBarHtml = def.role === 'pose'
      ? `<div class="angle-bar" id="poseSlotAngleBar" title="切换该动作的 5 种观察视角">
           <button class="angle-btn" data-angle="正面" disabled>正</button>
           <button class="angle-btn" data-angle="斜侧" disabled>斜</button>
           <button class="angle-btn" data-angle="侧面" disabled>侧</button>
           <button class="angle-btn" data-angle="俯视" disabled>俯</button>
           <button class="angle-btn" data-angle="仰视" disabled>仰</button>
         </div>`
      : `<div class="slot-subhint">
           <span>${def.role === 'face' ? '人像库 / 上传正脸' : '衣服 / 角色 / 收藏'}</span>
           <button class="link-inline btn-quick-open">选图 ▸</button>
         </div>`;

    const pickBtnLabel = def.role === 'pose' ? '📚 动作库' : def.role === 'face' ? '🙂 人像库' : '👗 图库挑';

    card.innerHTML = `
      <div class="slot-header">
        <span class="slot-badge ${def.badgeClass}">${def.badgeText}</span>
        <span class="slot-source">${hasImg ? (data.source || '已选择') : '未选择'}</span>
      </div>
      <div class="slot-preview" title="点击从图库挑选；也可拖入图片或点此 Ctrl/Cmd+V 粘贴">
        <img class="slot-img ${hasImg ? '' : 'hidden'}" alt="${def.badgeText}" />
        <div class="slot-empty ${hasImg ? 'hidden' : ''}">
          <div class="empty-icon">${def.emptyIcon}</div>
          <div class="empty-main">${def.emptyMain}</div>
          <div class="empty-sub">${def.emptySub}</div>
        </div>
        <button class="slot-fav ${hasImg ? '' : 'hidden'} ${isFav ? 'active' : ''}" title="${isFav ? '已离线收藏（点击取消）' : '离线保存到本地收藏夹'}">${isFav ? '★' : '☆'}</button>
        <button class="slot-zoom ${hasImg ? '' : 'hidden'}" title="放大高清查看">🔍</button>
        <button class="slot-clear ${hasImg ? '' : 'hidden'}" title="移除此参考图">✕</button>
        <div class="slot-caption ${hasImg ? '' : 'hidden'}"></div>
      </div>
      ${subBarHtml}
      <div class="slot-actions">
        <button class="btn-secondary btn-slot-pick">${pickBtnLabel}</button>
        <label class="btn-outline">
          📁 上传
          <input type="file" class="slot-file-input" accept="image/*" hidden />
        </label>
      </div>
    `;

    if (hasImg) {
      const imgEl = card.querySelector('.slot-img');
      imgEl.src = data.thumbUrl || data.imgUrl;
      imgEl.onerror = () => {
        if (data.imgUrl && imgEl.src !== data.imgUrl) imgEl.src = data.imgUrl;
      };
      card.querySelector('.slot-caption').textContent = captionText;
    }

    // Wire events for this slot card
    const previewEl = card.querySelector('.slot-preview');
    const favBtn = card.querySelector('.slot-fav');
    const zoomBtn = card.querySelector('.slot-zoom');
    const clearBtn = card.querySelector('.slot-clear');
    const pickBtn = card.querySelector('.btn-slot-pick');
    const quickBtn = card.querySelector('.btn-quick-open');
    const fileInput = card.querySelector('.slot-file-input');

    previewEl.addEventListener('click', (e) => {
      if (e.target === favBtn || e.target === zoomBtn || e.target === clearBtn) return;
      openDrawerForSlotKey(def.storageKey);
    });

    favBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFavoriteForSlotKey(def.storageKey);
    });

    zoomBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openZoomFromSlotKey(def.storageKey);
    });

    clearBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      state.slotRecords[def.storageKey] = null;
      chrome.storage.local.remove([def.storageKey]);
      renderUI();
    });

    pickBtn.addEventListener('click', () => openDrawerForSlotKey(def.storageKey));
    if (quickBtn) quickBtn.addEventListener('click', () => openDrawerForSlotKey(def.storageKey));

    fileInput.addEventListener('change', (e) => {
      if (e.target.files && e.target.files[0]) {
        assignFileToSlotKey(def.storageKey, e.target.files[0], '本地上传');
        e.target.value = '';
      }
    });

    if (def.role === 'pose') {
      card.querySelectorAll('.angle-btn').forEach((btn) => {
        btn.addEventListener('click', () => switchPoseSlotAngle(btn.dataset.angle));
      });
    }

    // Drag & drop + Paste into slot
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      card.classList.add('drag-active');
    });
    card.addEventListener('dragleave', () => card.classList.remove('drag-active'));
    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-active');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        assignFileToSlotKey(def.storageKey, e.dataTransfer.files[0], '拖入文件');
        return;
      }
      const uri = e.dataTransfer.getData('text/uri-list');
      if (uri && /^https?:\/\//i.test(uri)) {
        assignUrlToSlotKey(def.storageKey, uri.split('\n')[0].trim(), '网页拖入');
        return;
      }
      const html = e.dataTransfer.getData('text/html');
      const match = html && html.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (match && match[1]) {
        assignUrlToSlotKey(def.storageKey, match[1], '网页拖入');
      }
    });

    card.addEventListener('paste', (e) => {
      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            assignFileToSlotKey(def.storageKey, file, '剪贴板粘贴');
            break;
          }
        }
      }
    });

    els.slotsGrid.appendChild(card);
  }
}

async function renderPoseAngleButtons() {
  const angleBar = document.getElementById('poseSlotAngleBar');
  if (!angleBar) return;
  const buttons = angleBar.querySelectorAll('.angle-btn');
  const s1 = state.slotRecords.slot1Data;
  if (!s1 || !s1.groupId) {
    buttons.forEach((btn) => {
      btn.disabled = true;
      btn.classList.remove('active');
    });
    return;
  }

  let group = null;
  try {
    const ds = await window.galleryService.loadDataset(s1.datasetKey || 'pose');
    group = ds.items.find((g) => g.groupId === s1.groupId) || null;
  } catch (_) {}

  buttons.forEach((btn) => {
    const ang = btn.dataset.angle;
    const hasVariant = Boolean(group && group.variants && group.variants[ang]);
    btn.disabled = !hasVariant;
    btn.classList.toggle('active', hasVariant && s1.angle === ang);
  });
}

function renderPromptStatus() {
  const effective = getEffectivePrompt();
  const isDef = isUsingDefaultPrompt();
  if (isDef) {
    els.promptStatusTag.textContent = '● 默认生效';
    els.promptStatusTag.className = 'status-tag is-default';
  } else {
    els.promptStatusTag.textContent = '● 已自定义';
    els.promptStatusTag.className = 'status-tag is-custom';
  }
  els.promptCount.textContent = `${effective.length} 字`;
}

function renderOutputDock() {
  const defs = getActiveSlotDefs();
  const totalChips = defs.length + 1; // N images + 1 prompt
  els.outputStrip.classList.toggle('strip-cols-2', totalChips === 4);
  els.outputStrip.innerHTML = '';

  defs.forEach((def) => {
    const data = state.slotRecords[def.storageKey];
    const hasImg = Boolean(data && (data.thumbUrl || data.imgUrl));
    const card = document.createElement('div');
    card.className = `out-card ${hasImg ? '' : 'is-disabled'}`;
    card.draggable = hasImg;
    card.title = `点击复制${def.imgNumLabel}（PNG）到剪贴板，或直接按住拖进网页聊天框`;

    card.innerHTML = `
      <div class="out-thumb-wrap">
        <img class="out-thumb ${hasImg ? '' : 'hidden'}" alt="${def.imgNumLabel}" />
        <span class="out-placeholder ${hasImg ? 'hidden' : ''}">#${def.imgIndex}</span>
      </div>
      <div class="out-meta">
        <div class="out-title">${def.circledNum} 复制${def.imgNumLabel}</div>
        <div class="out-sub">${hasImg ? (data.label || '点击复制/拖拽') : `待选${def.imgNumLabel}`}</div>
      </div>
    `;

    if (hasImg) {
      card.querySelector('.out-thumb').src = data.thumbUrl || data.imgUrl;
    }

    card.addEventListener('click', () => copySlotImageByKey(def.storageKey, card));
    card.addEventListener('dragstart', (e) => {
      if (!hasImg || !data.imgUrl) {
        e.preventDefault();
        return;
      }
      const cachedPng = state.pngCache.get(data.imgUrl) || (data.imgUrl.startsWith('data:image/png') ? data.imgUrl : null);
      const exportUrl = cachedPng || data.imgUrl;
      e.dataTransfer.effectAllowed = 'copy';
      e.dataTransfer.setData('text/uri-list', exportUrl);
      e.dataTransfer.setData('text/html', `<img src="${exportUrl}" alt="${def.exportFileName}" />`);
      if (exportUrl.startsWith('data:image/png')) {
        e.dataTransfer.setData('DownloadURL', `image/png:${def.exportFileName}:${exportUrl}`);
      }
    });

    els.outputStrip.appendChild(card);
  });

  // Final Prompt Output Card
  const promptCircled = CIRCLED_NUMS[defs.length + 1] || '📋';
  const effective = getEffectivePrompt();
  const oneLine = effective.replace(/\s+/g, ' ').trim();

  const promptCard = document.createElement('div');
  promptCard.className = 'out-card out-card-prompt';
  promptCard.title = '点击复制最终生效提示词全文';
  promptCard.innerHTML = `
    <div class="out-meta">
      <div class="out-title">${promptCircled} 复制提示词</div>
      <div class="out-sub">${(isUsingDefaultPrompt() ? '[默认] ' : '[自定] ') + oneLine.slice(0, 18)}...</div>
    </div>
  `;
  promptCard.addEventListener('click', () => copyEffectivePrompt(promptCard));
  els.outputStrip.appendChild(promptCard);

  syncAutoInjectToggleUI();
}

// Convert URL / Blob / DataURL into PNG DataURL
async function ensurePngDataUrl(slotData) {
  if (!slotData || !slotData.imgUrl) throw new Error('未选择图片');
  const key = slotData.imgUrl;
  if (key.startsWith('data:image/png')) return key;
  if (state.pngCache.has(key)) return state.pngCache.get(key);

  try {
    const dataUrl = await convertUrlToPngInPanel(slotData.imgUrl, slotData.fallbackUrl || slotData.thumbUrl);
    state.pngCache.set(key, dataUrl);
    return dataUrl;
  } catch (_) {
    const res = await chrome.runtime.sendMessage({
      type: 'FETCH_IMAGE_AS_DATA_URL',
      url: slotData.imgUrl,
      fallbackUrl: slotData.fallbackUrl || slotData.thumbUrl
    });
    if (!res || !res.ok || !res.dataUrl) {
      throw new Error((res && res.error) || '图片加载转换失败');
    }
    state.pngCache.set(key, res.dataUrl);
    return res.dataUrl;
  }
}

async function convertUrlToPngInPanel(primaryUrl, fallbackUrl) {
  let blob;
  try {
    const res = await fetch(primaryUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    blob = await res.blob();
  } catch (err) {
    if (fallbackUrl && fallbackUrl !== primaryUrl) {
      const res2 = await fetch(fallbackUrl);
      if (!res2.ok) throw new Error(`HTTP ${res2.status}`);
      blob = await res2.blob();
    } else {
      throw err;
    }
  }
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0);
  return canvas.toDataURL('image/png');
}

function dataUrlToBlob(dataUrl) {
  const parts = dataUrl.split(',');
  const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
  const binStr = atob(parts[1]);
  const arr = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) arr[i] = binStr.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

function flashCard(el) {
  if (!el) return;
  el.classList.add('copied-flash');
  setTimeout(() => el.classList.remove('copied-flash'), 900);
}

async function copySlotImageByKey(storageKey, cardEl) {
  const def = getSlotDefByKey(storageKey);
  const slotData = state.slotRecords[storageKey];
  if (!slotData) {
    showToast(`请先选择${def.badgeText}`);
    openDrawerForSlotKey(storageKey);
    return;
  }
  showToast('正在准备高清 PNG...', 1400);
  try {
    const pngDataUrl = await ensurePngDataUrl(slotData);
    const pngBlob = dataUrlToBlob(pngDataUrl);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    flashCard(cardEl);
    showToast(`✅ ${def.imgNumLabel}已复制！可直接 Ctrl/Cmd+V 粘贴`);
  } catch (err) {
    showToast(`复制失败：${err.message || err}`);
  }
}

async function copyEffectivePrompt(cardEl) {
  const text = getEffectivePrompt();
  try {
    await navigator.clipboard.writeText(text);
    flashCard(cardEl);
    showToast('✅ 提示词已复制到剪贴板！');
  } catch (err) {
    showToast(`复制提示词失败：${err.message || err}`);
  }
}

// Local File Upload & URL Assignment
async function readImageFileAsCompressedDataUrl(file) {
  const bitmap = await createImageBitmap(file);
  const maxDim = 1600;
  let { width, height } = bitmap;
  if (width > maxDim || height > maxDim) {
    const ratio = Math.min(maxDim / width, maxDim / height);
    width = Math.round(width * ratio);
    height = Math.round(height * ratio);
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  return canvas.toDataURL('image/png');
}

async function assignFileToSlotKey(storageKey, file, sourceLabel = '本地上传') {
  if (!file || !file.type.startsWith('image/')) {
    showToast('请选择有效的图片文件');
    return;
  }
  const def = getSlotDefByKey(storageKey);
  try {
    const dataUrl = await readImageFileAsCompressedDataUrl(file);
    const record = {
      imgUrl: dataUrl,
      thumbUrl: dataUrl,
      label: file.name || def.badgeText,
      source: sourceLabel,
      groupId: null,
      angle: null,
      updatedAt: Date.now()
    };
    state.slotRecords[storageKey] = record;
    persistSlotByKey(storageKey);
    renderUI();
    showToast(`✅ 已设置${def.imgNumLabel}：${record.label}`);
  } catch (err) {
    showToast(`读取图片失败：${err.message || err}`);
  }
}

function assignUrlToSlotKey(storageKey, rawUrl, sourceLabel = '拖入图片') {
  if (!rawUrl) return;
  const def = getSlotDefByKey(storageKey);
  state.slotRecords[storageKey] = {
    imgUrl: rawUrl,
    thumbUrl: rawUrl,
    label: `${def.imgNumLabel}网页参考`,
    source: sourceLabel,
    groupId: null,
    angle: null,
    updatedAt: Date.now()
  };
  persistSlotByKey(storageKey);
  renderUI();
  showToast(`✅ 已导入${def.imgNumLabel}`);
}

// Built-in Gallery Drawer Logic
function isFavTabKey(dsKey) {
  return dsKey === 'fav_pose' || dsKey === 'fav_char';
}

function getTargetFavCategoryForDrawer() {
  const def = getSlotDefByKey(state.drawerTargetStorageKey);
  return def.favCategory === 'pose' ? 'pose' : 'character';
}

async function openDrawerForSlotKey(storageKey, preferredDatasetKey) {
  const def = getSlotDefByKey(storageKey);
  const existingRec = state.slotRecords[storageKey];
  state.drawerOpen = true;
  state.drawerTargetStorageKey = storageKey;
  els.drawerSearchInput.value = '';
  state.searchQuery = '';
  state.selectedCategory = '全部';

  els.drawerTargetBadge.textContent = def.badgeText;
  els.drawerTargetBadge.className = `slot-badge ${def.badgeClass}`;

  const tabsPool = def.role === 'pose' ? SLOT1_TABS : SLOT2_TABS;
  els.drawerTitle.textContent = def.role === 'pose'
    ? '挑选动作参考图'
    : def.role === 'face' ? '挑选人物脸部参考图' : '挑选衣服 / 角色参考图';

  if (preferredDatasetKey) {
    state.drawerDatasetKey = preferredDatasetKey;
  } else if (existingRec && tabsPool.some((t) => t.key === existingRec.datasetKey)) {
    state.drawerDatasetKey = existingRec.datasetKey;
  } else {
    state.drawerDatasetKey = def.defaultDrawerTab || tabsPool[1].key;
  }

  els.galleryDrawer.classList.remove('hidden');
  renderDrawerTabs();
  await refreshDrawerDataset();
}

function closeDrawer() {
  state.drawerOpen = false;
  els.galleryDrawer.classList.add('hidden');
}

async function loadDrawerDatasetOrFavorites(dsKey) {
  if (isFavTabKey(dsKey)) {
    const cat = dsKey === 'fav_pose' ? 'pose' : 'character';
    const rows = await window.favoritesDB.listByCategory(cat);
    const categoriesSet = new Set();
    let totalBytes = 0;

    const items = rows.map((r) => {
      const subCat = r.subCategory || r.source || '收藏';
      categoriesSet.add(subCat);
      totalBytes += r.byteSize || 0;
      return {
        id: r.id,
        favId: r.id,
        isFavItem: true,
        favCategory: cat,
        datasetKey: dsKey,
        category: subCat,
        title: r.angle ? `${r.title} · ${r.angle}` : r.title,
        rawTitle: r.title,
        angle: r.angle || null,
        thumbUrl: r.localUrl,
        imgUrl: r.localUrl,
        fallbackUrl: r.localUrl,
        searchText: `${r.title || ''} ${subCat} ${r.source || ''} ${r.angle || ''}`.toLowerCase()
      };
    });

    return {
      datasetKey: dsKey,
      isGroupedPose: false,
      isFavorites: true,
      favCategory: cat,
      totalBytes,
      items,
      categories: Array.from(categoriesSet)
    };
  }
  return window.galleryService.loadDataset(dsKey);
}

function renderDrawerTabs() {
  const def = getSlotDefByKey(state.drawerTargetStorageKey);
  const tabs = def.role === 'pose' ? SLOT1_TABS : SLOT2_TABS;
  els.drawerTabs.innerHTML = tabs.map((t) => {
    const active = t.key === state.drawerDatasetKey ? 'active' : '';
    let label = t.label;
    if (t.isFav) {
      const cnt = state.favCounts[t.favCategory] || 0;
      label = `${t.label}(${cnt})`;
    }
    return `<button class="drawer-tab ${active}" data-ds="${t.key}">${label}</button>`;
  }).join('');

  els.drawerTabs.querySelectorAll('.drawer-tab').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.drawerDatasetKey = btn.dataset.ds;
      state.selectedCategory = '全部';
      renderDrawerTabs();
      await refreshDrawerDataset();
    });
  });
}

async function refreshDrawerDataset() {
  els.drawerResultCount.textContent = isFavTabKey(state.drawerDatasetKey)
    ? '正在读取本地离线收藏夹...'
    : '正在加载在线图库索引...';
  els.drawerGrid.innerHTML = '';

  try {
    const ds = await loadDrawerDatasetOrFavorites(state.drawerDatasetKey);

    if (ds.isFavorites) {
      els.drawerFavToolbar.classList.remove('hidden');
      els.drawerFavStats.textContent = `本地离线存储 · 共 ${ds.items.length} 张（${formatBytes(ds.totalBytes)}）`;
    } else {
      els.drawerFavToolbar.classList.add('hidden');
    }

    if (ds.isGroupedPose) {
      if (!ds.systems.includes(state.poseSystem) && state.poseSystem !== '全部') {
        if (state.mode === 'multi') {
          const duoSys = ds.systems.find((s) => s.includes('双人'));
          state.poseSystem = duoSys || (ds.systems[0] || '全部');
        } else {
          state.poseSystem = ds.systems.includes('全身单人・标准系') ? '全身单人・标准系' : (ds.systems[0] || '全部');
        }
      }
      els.drawerSystemRow.classList.remove('hidden');
      els.drawerAngleRow.classList.remove('hidden');
      renderPoseSystemPills(ds);
      renderPoseAngleFilterPills(ds);
      renderCategoryPills(
        state.poseSystem === '全部'
          ? Array.from(new Set(Object.values(ds.categoriesBySystem).flat()))
          : (ds.categoriesBySystem[state.poseSystem] || [])
      );
    } else {
      els.drawerSystemRow.classList.add('hidden');
      els.drawerAngleRow.classList.add('hidden');
      renderCategoryPills(ds.categories || []);
    }

    applyDrawerFilters(ds);
  } catch (err) {
    els.drawerResultCount.textContent = `加载失败：${err.message || err}`;
    els.drawerGrid.innerHTML = `<div class="load-more-sentinel">无法连接图库数据源，请检查网络或切换至「★ 本地收藏」离线使用。</div>`;
  }
}

function renderPoseSystemPills(ds) {
  const list = ['全部', ...ds.systems];
  els.drawerSystemRow.innerHTML = list.map((sys) => {
    const active = state.poseSystem === sys ? 'active' : '';
    return `<button class="pill-btn ${active}" data-sys="${sys}">${sys}</button>`;
  }).join('');

  els.drawerSystemRow.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.poseSystem = btn.dataset.sys;
      state.selectedCategory = '全部';
      renderPoseSystemPills(ds);
      renderCategoryPills(
        state.poseSystem === '全部'
          ? Array.from(new Set(Object.values(ds.categoriesBySystem).flat()))
          : (ds.categoriesBySystem[state.poseSystem] || [])
      );
      applyDrawerFilters(ds);
    });
  });
}

function renderPoseAngleFilterPills(ds) {
  const angles = ['全部', '正面', '斜侧', '侧面', '俯视', '仰视'];
  els.drawerAngleRow.innerHTML = angles.map((ang) => {
    const active = state.drawerAngleFilter === ang ? 'active' : '';
    const label = ang === '全部' ? '机位：全部' : ang;
    return `<button class="pill-btn ${active}" data-ang="${ang}">${label}</button>`;
  }).join('');

  els.drawerAngleRow.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.drawerAngleFilter = btn.dataset.ang;
      renderPoseAngleFilterPills(ds);
      applyDrawerFilters(ds);
    });
  });
}

function renderCategoryPills(categories) {
  const list = ['全部', ...categories];
  els.drawerCategoryRow.innerHTML = list.map((cat) => {
    const active = state.selectedCategory === cat ? 'active' : '';
    return `<button class="pill-btn ${active}" data-cat="${cat}">${cat}</button>`;
  }).join('');

  els.drawerCategoryRow.querySelectorAll('.pill-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      state.selectedCategory = btn.dataset.cat;
      renderCategoryPills(categories);
      const ds = await loadDrawerDatasetOrFavorites(state.drawerDatasetKey);
      applyDrawerFilters(ds);
    });
  });
}

function getActiveDrawerPreviewAngle() {
  if (state.drawerAngleFilter && state.drawerAngleFilter !== '全部') {
    return state.drawerAngleFilter;
  }
  const s1 = state.slotRecords.slot1Data;
  return (s1 && s1.angle) || '正面';
}

function applyDrawerFilters(ds) {
  const terms = state.searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);

  state.filteredList = ds.items.filter((item) => {
    if (ds.isGroupedPose && state.poseSystem !== '全部' && item.system !== state.poseSystem) {
      return false;
    }
    if (ds.isGroupedPose && state.drawerAngleFilter !== '全部') {
      if (!item.variants || !item.variants[state.drawerAngleFilter]) return false;
    }
    if (state.selectedCategory !== '全部' && item.category !== state.selectedCategory) {
      return false;
    }
    if (terms.length > 0) {
      for (const term of terms) {
        if (!item.searchText.includes(term)) return false;
      }
    }
    return true;
  });

  els.drawerResultCount.textContent = `共匹配 ${state.filteredList.length} 项`;
  state.renderedCount = 0;
  els.drawerGrid.innerHTML = '';
  els.drawerGrid.scrollTop = 0;
  renderNextGalleryBatch(ds.isGroupedPose);
}

function renderNextGalleryBatch(isGroupedPose) {
  if (gridObserver) {
    gridObserver.disconnect();
    gridObserver = null;
  }
  const oldSentinel = els.drawerGrid.querySelector('.load-more-sentinel');
  if (oldSentinel) oldSentinel.remove();

  const slice = state.filteredList.slice(state.renderedCount, state.renderedCount + PAGE_BATCH_SIZE);
  if (slice.length === 0 && state.renderedCount === 0) {
    const emptyMsg = isFavTabKey(state.drawerDatasetKey)
      ? '当前收藏夹为空 · 可在任意图库卡片左上角点 ☆、在主面板槽位点 ☆、或点上方「📥 导入」添加离线素材'
      : '未找到匹配参考图，请尝试缩短搜索词或切换分类';
    els.drawerGrid.innerHTML = `<div class="load-more-sentinel">${emptyMsg}</div>`;
    return;
  }

  const preferredAngle = getActiveDrawerPreviewAngle();
  const targetCat = getTargetFavCategoryForDrawer();
  const frag = document.createDocumentFragment();
  const baseIdx = state.renderedCount;

  slice.forEach((item, offset) => {
    const absIdx = baseIdx + offset;
    const card = document.createElement('div');
    card.className = 'gallery-item';

    let thumbUrl = '';
    if (isGroupedPose) {
      const variant = window.galleryService.getPoseVariant(item, preferredAngle);
      thumbUrl = variant ? variant.thumbUrl : '';
    } else {
      thumbUrl = item.thumbUrl;
    }

    const thumbBox = document.createElement('div');
    thumbBox.className = 'gallery-thumb-box';

    const img = document.createElement('img');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.src = thumbUrl;
    img.alt = item.title;

    const favBtn = document.createElement('button');
    if (item.isFavItem) {
      favBtn.className = 'gallery-fav-btn is-delete';
      favBtn.title = '从本地收藏夹删除此图';
      favBtn.textContent = '🗑';
      favBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await window.favoritesDB.removeFavorite(item.favId);
        await refreshFavoriteIndex();
        renderDrawerTabs();
        renderUI();
        await refreshDrawerDataset();
        showToast('已从本地收藏夹删除');
      });
    } else {
      const favId = getGalleryItemFavoriteId(item, isGroupedPose, targetCat, preferredAngle);
      const isStarred = state.favIdsSet[targetCat].has(favId);
      favBtn.className = `gallery-fav-btn ${isStarred ? 'active' : ''}`;
      favBtn.title = isStarred ? '已离线收藏（点击取消）' : '离线保存到本地收藏夹';
      favBtn.textContent = isStarred ? '★' : '☆';
      favBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await toggleFavoriteForGalleryItem(item, isGroupedPose, preferredAngle, favBtn);
      });
    }

    const zoomBtn = document.createElement('button');
    zoomBtn.className = 'gallery-zoom-btn';
    zoomBtn.title = '放大高清查看 / 切换视角';
    zoomBtn.textContent = '🔍';
    zoomBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openZoomFromGallery(absIdx, isGroupedPose);
    });

    thumbBox.appendChild(img);
    thumbBox.appendChild(favBtn);
    thumbBox.appendChild(zoomBtn);

    const titleDiv = document.createElement('div');
    titleDiv.className = 'gallery-item-title';
    titleDiv.textContent = item.title;

    card.appendChild(thumbBox);
    card.appendChild(titleDiv);
    card.addEventListener('click', () => handleSelectGalleryItem(item, isGroupedPose));
    frag.appendChild(card);
  });

  els.drawerGrid.appendChild(frag);
  state.renderedCount += slice.length;

  if (state.renderedCount < state.filteredList.length) {
    const sentinel = document.createElement('div');
    sentinel.className = 'load-more-sentinel';
    sentinel.textContent = `向下滚动加载更多（已显示 ${state.renderedCount} / ${state.filteredList.length}）`;
    els.drawerGrid.appendChild(sentinel);

    gridObserver = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        renderNextGalleryBatch(isGroupedPose);
      }
    }, { root: els.drawerGrid, rootMargin: '180px' });
    gridObserver.observe(sentinel);
  }
}

function handleSelectGalleryItem(item, isGroupedPose, overrideAngle) {
  const storageKey = state.drawerTargetStorageKey;
  const def = getSlotDefByKey(storageKey);
  let record;

  if (isGroupedPose) {
    const preferredAngle = overrideAngle || getActiveDrawerPreviewAngle();
    const variant = window.galleryService.getPoseVariant(item, preferredAngle);
    if (!variant) return;
    const tabMeta = SLOT1_TABS.find((t) => t.key === item.datasetKey);
    record = {
      imgUrl: variant.imgUrl,
      thumbUrl: variant.thumbUrl,
      fallbackUrl: variant.fallbackUrl,
      label: item.title,
      source: tabMeta ? `${tabMeta.label} · ${item.system}` : item.system,
      datasetKey: item.datasetKey,
      groupId: item.groupId,
      angle: variant.angle,
      updatedAt: Date.now()
    };
  } else if (item.isFavItem) {
    record = {
      favId: item.favId,
      imgUrl: item.imgUrl,
      thumbUrl: item.thumbUrl,
      fallbackUrl: item.fallbackUrl,
      label: item.rawTitle || item.title,
      source: `★ 本地收藏 · ${item.category}`,
      datasetKey: item.datasetKey,
      groupId: null,
      angle: item.angle || null,
      updatedAt: Date.now()
    };
  } else {
    const tabMeta = SLOT2_TABS.find((t) => t.key === item.datasetKey) || SLOT1_TABS.find((t) => t.key === item.datasetKey);
    record = {
      imgUrl: item.imgUrl,
      thumbUrl: item.thumbUrl,
      fallbackUrl: item.fallbackUrl,
      label: item.title,
      source: `${tabMeta ? tabMeta.label : '图库'} · ${item.category}`,
      datasetKey: item.datasetKey,
      groupId: null,
      angle: null,
      updatedAt: Date.now()
    };
  }

  state.slotRecords[storageKey] = record;
  persistSlotByKey(storageKey);
  closeZoomModal();
  closeDrawer();
  renderUI();
  ensurePngDataUrl(record).catch(() => {});
  showToast(`✅ 已设为${def.imgNumLabel}：${record.label}`);
}

// HD Zoom Modal
function openZoomFromGallery(index, isGroupedPose) {
  const item = state.filteredList[index];
  if (!item) return;
  const preferredAngle = getActiveDrawerPreviewAngle();
  const variant = isGroupedPose ? window.galleryService.getPoseVariant(item, preferredAngle) : null;
  state.zoomContext = {
    mode: 'gallery',
    index,
    isGroupedPose,
    angle: variant ? variant.angle : '正面'
  };
  renderZoomModal();
  els.zoomModal.classList.remove('hidden');
}

function openZoomFromSlotKey(storageKey) {
  const slotData = state.slotRecords[storageKey];
  if (!slotData) return;
  state.zoomContext = {
    mode: 'slot',
    storageKey,
    angle: slotData.angle || '正面'
  };
  renderZoomModal();
  els.zoomModal.classList.remove('hidden');
}

function closeZoomModal() {
  state.zoomContext = null;
  if (els.zoomModal) els.zoomModal.classList.add('hidden');
}

async function renderZoomModal() {
  const ctx = state.zoomContext;
  if (!ctx) return;

  if (ctx.mode === 'gallery') {
    const item = state.filteredList[ctx.index];
    if (!item) return;
    const def = getSlotDefByKey(state.drawerTargetStorageKey);

    els.zoomNavGroup.classList.remove('hidden');
    els.btnZoomPrev.disabled = ctx.index <= 0;
    els.btnZoomNext.disabled = ctx.index >= state.filteredList.length - 1;
    els.btnZoomConfirm.classList.remove('hidden');
    els.btnZoomConfirm.textContent = `✓ 选为${def.imgNumLabel}`;

    if (ctx.isGroupedPose) {
      const variant = window.galleryService.getPoseVariant(item, ctx.angle);
      ctx.angle = variant ? variant.angle : ctx.angle;
      els.zoomTitle.textContent = `${item.title} · ${ctx.angle} (${ctx.index + 1}/${state.filteredList.length})`;
      els.zoomImg.src = (variant && (variant.imgUrl || variant.thumbUrl)) || '';
      els.zoomImg.onerror = () => {
        if (variant && variant.thumbUrl && els.zoomImg.src !== variant.thumbUrl) {
          els.zoomImg.src = variant.thumbUrl;
        }
      };
      els.zoomAngleBar.classList.remove('hidden');
      els.zoomAngleBar.querySelectorAll('.zoom-angle-btn').forEach((btn) => {
        const ang = btn.dataset.angle;
        const hasVar = Boolean(item.variants && item.variants[ang]);
        btn.disabled = !hasVar;
        btn.classList.toggle('active', hasVar && ctx.angle === ang);
      });
    } else {
      els.zoomTitle.textContent = `${item.title} (${ctx.index + 1}/${state.filteredList.length})`;
      els.zoomImg.src = item.imgUrl || item.thumbUrl;
      els.zoomImg.onerror = () => {
        if (item.thumbUrl && els.zoomImg.src !== item.thumbUrl) {
          els.zoomImg.src = item.thumbUrl;
        }
      };
      els.zoomAngleBar.classList.add('hidden');
    }
    syncZoomFavButtonState();
  } else {
    const def = getSlotDefByKey(ctx.storageKey);
    const slotData = state.slotRecords[ctx.storageKey];
    if (!slotData) return;

    els.zoomNavGroup.classList.add('hidden');
    els.btnZoomConfirm.classList.add('hidden');
    els.zoomTitle.textContent = `${def.badgeText}：${slotData.label || ''}`;
    els.zoomImg.src = slotData.imgUrl || slotData.thumbUrl;
    els.zoomImg.onerror = () => {
      if (slotData.thumbUrl && els.zoomImg.src !== slotData.thumbUrl) {
        els.zoomImg.src = slotData.thumbUrl;
      }
    };
    syncZoomFavButtonState();

    if (ctx.storageKey === 'slot1Data' && slotData.groupId) {
      try {
        const ds = await window.galleryService.loadDataset(slotData.datasetKey || 'pose');
        const group = ds.items.find((g) => g.groupId === slotData.groupId);
        if (group) {
          els.zoomAngleBar.classList.remove('hidden');
          els.zoomAngleBar.querySelectorAll('.zoom-angle-btn').forEach((btn) => {
            const ang = btn.dataset.angle;
            const hasVar = Boolean(group.variants && group.variants[ang]);
            btn.disabled = !hasVar;
            btn.classList.toggle('active', hasVar && slotData.angle === ang);
          });
          return;
        }
      } catch (_) {}
    }
    els.zoomAngleBar.classList.add('hidden');
  }
}

// Favorites Actions
async function toggleFavoriteForSlotKey(storageKey) {
  const def = getSlotDefByKey(storageKey);
  const data = state.slotRecords[storageKey];
  if (!data || !(data.imgUrl || data.thumbUrl)) return;

  const cat = def.favCategory;
  const catLabel = cat === 'pose' ? '动作收藏夹' : '角色收藏夹';
  const favId = getSlotFavoriteId(cat, data);
  if (!favId) return;

  if (state.favIdsSet[cat].has(favId)) {
    await window.favoritesDB.removeFavorite(favId);
    if (data.favId === favId) {
      delete data.favId;
      persistSlotByKey(storageKey);
    }
    await refreshFavoriteIndex();
    renderUI();
    showToast(`已从【${catLabel}】移除`);
    return;
  }

  showToast(`⏳ 正在将高清图片离线保存至【${catLabel}】...`, 1800);
  try {
    const pngDataUrl = await ensurePngDataUrl(data);
    const pngBlob = dataUrlToBlob(pngDataUrl);
    const originKey = favId.replace(`${cat}::`, '');
    const saved = await window.favoritesDB.addFavorite({
      category: cat,
      originKey,
      title: data.label || def.badgeText,
      subCategory: data.source || '手动收藏',
      source: data.source || '主面板收藏',
      angle: data.angle || null,
      blob: pngBlob
    });
    await refreshFavoriteIndex();
    renderUI();
    showToast(`★ 已离线保存到【${catLabel}】（${formatBytes(saved.byteSize)}）`);
  } catch (err) {
    showToast(`收藏失败：${err.message || err}`);
  }
}

async function toggleFavoriteForGalleryItem(item, isGroupedPose, angleOverride, btnEl) {
  const cat = getTargetFavCategoryForDrawer();
  const catLabel = cat === 'pose' ? '动作收藏夹' : '角色收藏夹';
  const favId = getGalleryItemFavoriteId(item, isGroupedPose, cat, angleOverride);

  if (state.favIdsSet[cat].has(favId)) {
    await window.favoritesDB.removeFavorite(favId);
    await refreshFavoriteIndex();
    if (btnEl) {
      btnEl.classList.remove('active');
      btnEl.textContent = '☆';
      btnEl.title = '离线保存到本地收藏夹';
    }
    renderDrawerTabs();
    renderUI();
    showToast(`已从【${catLabel}】移除`);
    return;
  }

  if (btnEl) btnEl.textContent = '…';
  try {
    let primaryUrl = item.imgUrl;
    let fallbackUrl = item.fallbackUrl || item.thumbUrl;
    let actualAngle = null;
    let subCat = item.category || '图库收藏';

    if (isGroupedPose) {
      const variant = window.galleryService.getPoseVariant(item, angleOverride || getActiveDrawerPreviewAngle());
      if (!variant) throw new Error('未找到对应视角图片');
      primaryUrl = variant.imgUrl;
      fallbackUrl = variant.fallbackUrl || variant.thumbUrl;
      actualAngle = variant.angle;
      subCat = item.system || item.category || '动作收藏';
    }

    const pngDataUrl = await ensurePngDataUrl({ imgUrl: primaryUrl, fallbackUrl, thumbUrl: fallbackUrl });
    const pngBlob = dataUrlToBlob(pngDataUrl);
    const originKey = favId.replace(`${cat}::`, '');
    await window.favoritesDB.addFavorite({
      category: cat,
      originKey,
      title: item.title,
      subCategory: subCat,
      source: state.drawerDatasetKey,
      angle: actualAngle,
      blob: pngBlob
    });

    await refreshFavoriteIndex();
    if (btnEl) {
      btnEl.classList.add('active');
      btnEl.textContent = '★';
      btnEl.title = '已离线收藏（点击取消）';
    }
    renderDrawerTabs();
    renderUI();
    showToast(`★ 已离线存入【${catLabel}】：${item.title}`);
  } catch (err) {
    if (btnEl) btnEl.textContent = '☆';
    showToast(`收藏失败：${err.message || err}`);
  }
}

function syncZoomFavButtonState() {
  const ctx = state.zoomContext;
  if (!ctx || !els.btnZoomFav) return;

  let isStarred = false;
  if (ctx.mode === 'gallery') {
    const item = state.filteredList[ctx.index];
    if (!item) return;
    const cat = getTargetFavCategoryForDrawer();
    const favId = getGalleryItemFavoriteId(item, ctx.isGroupedPose, cat, ctx.angle);
    isStarred = state.favIdsSet[cat].has(favId);
  } else if (ctx.mode === 'slot') {
    const def = getSlotDefByKey(ctx.storageKey);
    const slotData = state.slotRecords[ctx.storageKey];
    const favId = getSlotFavoriteId(def.favCategory, slotData);
    isStarred = Boolean(favId && state.favIdsSet[def.favCategory].has(favId));
  }

  els.btnZoomFav.textContent = isStarred ? '★ 已收藏本地' : '☆ 收藏本地';
  els.btnZoomFav.classList.toggle('active-fav', isStarred);
}

async function toggleFavoriteFromZoom() {
  const ctx = state.zoomContext;
  if (!ctx) return;

  if (ctx.mode === 'slot') {
    await toggleFavoriteForSlotKey(ctx.storageKey);
    syncZoomFavButtonState();
    return;
  }

  const item = state.filteredList[ctx.index];
  if (!item) return;

  if (item.isFavItem) {
    await window.favoritesDB.removeFavorite(item.favId);
    await refreshFavoriteIndex();
    closeZoomModal();
    renderDrawerTabs();
    renderUI();
    await refreshDrawerDataset();
    showToast('已从本地收藏夹移除');
    return;
  }

  await toggleFavoriteForGalleryItem(item, ctx.isGroupedPose, ctx.angle, null);
  syncZoomFavButtonState();
  if (state.drawerOpen && !isFavTabKey(state.drawerDatasetKey)) {
    const ds = await loadDrawerDatasetOrFavorites(state.drawerDatasetKey);
    applyDrawerFilters(ds);
  }
}

// Cache Estimation & Release
function getPngCacheBytes() {
  let bytes = 0;
  for (const val of state.pngCache.values()) {
    if (typeof val === 'string') bytes += Math.round(val.length * 0.75);
  }
  return bytes;
}

async function releaseTempCaches() {
  const pngBytes = getPngCacheBytes();
  const galStats = window.galleryService.getCacheStats();
  const totalFreed = pngBytes + (galStats.approxBytes || 0);

  state.pngCache.clear();
  await window.galleryService.clearCache();

  const keepIds = new Set();
  for (const k of ALL_SLOT_KEYS) {
    const rec = state.slotRecords[k];
    if (rec && rec.favId) keepIds.add(rec.favId);
  }
  if (!state.drawerOpen || !isFavTabKey(state.drawerDatasetKey)) {
    window.favoritesDB.releaseUnusedObjectUrls(keepIds);
  }

  await refreshStorageModalStats();
  showToast(`🧹 已释放临时缓存约 ${formatBytes(totalFreed)}（本地收藏夹与提示词完好保留）`, 2800);
}

async function refreshStorageModalStats() {
  if (!els.storageModal || els.storageModal.classList.contains('hidden')) return;
  try {
    const favStats = await window.favoritesDB.getStats();
    const galStats = window.galleryService.getCacheStats();
    const tempBytes = getPngCacheBytes() + (galStats.approxBytes || 0);

    els.statPoseFav.textContent = `${favStats.poseCount} 张 · ${formatBytes(favStats.poseBytes)}`;
    els.statCharFav.textContent = `${favStats.characterCount} 张 · ${formatBytes(favStats.characterBytes)}`;
    els.statTempCache.textContent = `临时占用约 ${formatBytes(tempBytes)}`;
  } catch (_) {}
}

async function openStorageModal() {
  els.storageModal.classList.remove('hidden');
  await refreshStorageModalStats();
}

async function exportFavorites(scope) {
  try {
    showToast('⏳ 正在打包本地收藏素材...', 1600);
    const bundle = await window.favoritesDB.exportBundle(scope);
    const count = (bundle.poseFavorites ? bundle.poseFavorites.length : 0) +
                  (bundle.characterFavorites ? bundle.characterFavorites.length : 0);
    if (count === 0) {
      showToast('当前分类暂无已收藏素材可导出');
      return;
    }

    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const nameMap = {
      pose: `posecos-动作收藏-${dateStr}.json`,
      character: `posecos-角色收藏-${dateStr}.json`,
      all: `posecos-全部收藏备份-${dateStr}.json`
    };
    const jsonBlob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(jsonBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nameMap[scope] || `posecos-favorites-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 6000);
    showToast(`📤 已导出 ${count} 张离线参考图素材！`);
  } catch (err) {
    showToast(`导出失败：${err.message || err}`);
  }
}

async function importFavoritesFromFile(file, targetScope = 'auto') {
  if (!file) return;
  try {
    showToast('⏳ 正在解析并导入本地素材包...', 2000);
    const text = await file.text();
    const parsed = JSON.parse(text);
    const res = await window.favoritesDB.importBundle(parsed, targetScope);

    await refreshFavoriteIndex();
    await refreshStorageModalStats();
    renderUI();
    if (state.drawerOpen) {
      renderDrawerTabs();
      await refreshDrawerDataset();
    }
    showToast(`📥 导入成功：动作 ${res.importedPose} 张，角色/服饰 ${res.importedChar} 张！`, 3000);
  } catch (_) {
    showToast('导入失败：请确认选择的是有效的收藏备份 .json 文件');
  }
}

async function clearFavoritesCategory(category) {
  const label = category === 'pose' ? '动作收藏夹' : '角色/服饰收藏夹';
  const stats = await window.favoritesDB.getStats();
  const cnt = category === 'pose' ? stats.poseCount : stats.characterCount;
  if (cnt === 0) {
    showToast(`【${label}】当前已是空的`);
    return;
  }
  if (!window.confirm(`确定要清空【${label}】中的全部 ${cnt} 张本地离线图片吗？建议清空前先导出备份。`)) {
    return;
  }
  await window.favoritesDB.clearCategory(category);
  await refreshFavoriteIndex();
  await refreshStorageModalStats();
  renderUI();
  if (state.drawerOpen) {
    renderDrawerTabs();
    await refreshDrawerDataset();
  }
  showToast(`已清空【${label}】`);
}

// Switch Pose Angle directly on Pose Slot
async function switchPoseSlotAngle(targetAngle) {
  const s1 = state.slotRecords.slot1Data;
  if (!s1 || !s1.groupId) return;
  try {
    const ds = await window.galleryService.loadDataset(s1.datasetKey || 'pose');
    const group = ds.items.find((g) => g.groupId === s1.groupId);
    if (!group || !group.variants[targetAngle]) return;

    const variant = group.variants[targetAngle];
    state.slotRecords.slot1Data = {
      ...s1,
      imgUrl: variant.imgUrl,
      thumbUrl: variant.thumbUrl,
      fallbackUrl: variant.fallbackUrl,
      angle: variant.angle,
      updatedAt: Date.now()
    };
    persistSlotByKey('slot1Data');
    renderUI();
    ensurePngDataUrl(state.slotRecords.slot1Data).catch(() => {});
    showToast(`已切换图一视角：${targetAngle}`);
  } catch (err) {
    showToast(`切换视角失败：${err.message || err}`);
  }
}

function syncAutoInjectToggleUI() {
  if (!els.btnInjectChat) return;
  const enabled = Boolean(els.chkEnableAutoInject && els.chkEnableAutoInject.checked);
  const defs = getActiveSlotDefs();
  const rangeStr = defs.length === 2 ? '图一 + 图二' : `图一至${defs[defs.length - 1].imgNumLabel}`;
  els.btnInjectChat.disabled = !enabled;
  els.btnInjectChat.textContent = enabled
    ? `⚡ 一键按序填入 Gemini / ChatGPT（${rangeStr} + 提示词）`
    : '🔒 一键按序填入已关闭（勾选上方开启）';
}

// Auto-Inject All Active Mode Images + Prompt into Gemini / ChatGPT
async function injectIntoActiveAiTab() {
  if (!els.chkEnableAutoInject || !els.chkEnableAutoInject.checked) {
    if (els.injectWarnBanner) {
      els.injectWarnBanner.classList.add('warn-pulse');
      setTimeout(() => els.injectWarnBanner.classList.remove('warn-pulse'), 900);
    }
    return;
  }

  if (els.injectWarnBanner) {
    els.injectWarnBanner.classList.add('warn-pulse');
    setTimeout(() => els.injectWarnBanner.classList.remove('warn-pulse'), 1100);
  }

  const defs = getActiveSlotDefs();
  const filledDefs = defs.filter((d) => state.slotRecords[d.storageKey]);
  if (filledDefs.length === 0) {
    showToast('请先至少选择一张参考图');
    return;
  }

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id || !tab.url) {
    showToast('未检测到当前激活网页标签页');
    return;
  }

  const isGemini = tab.url.startsWith('https://gemini.google.com/');
  const isChatGPT = tab.url.startsWith('https://chatgpt.com/') || tab.url.startsWith('https://chat.openai.com/');

  if (!isGemini && !isChatGPT) {
    await copyEffectivePrompt().catch(() => {});
    showToast('当前标签页不是 Gemini 或 ChatGPT，已为你复制提示词（其他网站请点上方按钮逐个复制）', 3200);
    return;
  }

  els.btnInjectChat.disabled = true;
  els.btnInjectChat.textContent = `⏳ 正在转换并按序填入 ${filledDefs.length} 张参考图...`;

  try {
    const imagesPayload = [];
    for (const def of defs) {
      const rec = state.slotRecords[def.storageKey];
      if (!rec) continue;
      const dataUrl = await ensurePngDataUrl(rec);
      imagesPayload.push({
        dataUrl,
        name: def.exportFileName
      });
    }

    const payload = {
      type: 'INJECT_TO_AI_CHAT',
      platform: isGemini ? 'gemini' : 'chatgpt',
      images: imagesPayload,
      promptText: getEffectivePrompt()
    };

    let response;
    try {
      response = await chrome.tabs.sendMessage(tab.id, payload);
    } catch (_) {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/chat-injector.js']
      });
      response = await chrome.tabs.sendMessage(tab.id, payload);
    }

    if (response && response.ok) {
      const missingCount = defs.length - filledDefs.length;
      const missingHint = missingCount > 0 ? `（提示：有 ${missingCount} 个槽位未选图）` : '';
      showToast(`⚡ 已按序填入 ${imagesPayload.length} 张参考图与提示词${missingHint}！`, 2800);
    } else {
      throw new Error((response && response.error) || '未能定位页面输入框');
    }
  } catch (err) {
    showToast(`自动填入受阻：${err.message || err}，请用上方按钮逐个点按复制`, 3400);
  } finally {
    syncAutoInjectToggleUI();
  }
}

async function jumpToAiPlatform(target, forceNewTab = false) {
  const isGemini = target === 'gemini';
  const targetUrl = isGemini ? 'https://gemini.google.com/app' : 'https://chatgpt.com/';
  const label = isGemini ? 'Gemini' : 'ChatGPT';

  if (!forceNewTab) {
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const existing = tabs.find((t) => {
        if (!t.url) return false;
        if (isGemini) return t.url.startsWith('https://gemini.google.com/');
        return t.url.startsWith('https://chatgpt.com/') || t.url.startsWith('https://chat.openai.com/');
      });

      if (existing && existing.id) {
        await chrome.tabs.update(existing.id, { active: true });
        showToast(`已切换到当前窗口的 ${label} 标签页`);
        return;
      }
    } catch (_) {}
  }

  await chrome.tabs.create({ url: targetUrl });
  showToast(`已打开 ${label}`);
}

// Event Bindings
function bindEvents() {
  els.btnOpenPoseWeb.addEventListener('click', () => chrome.tabs.create({ url: POSE_WEB_URL }));
  els.btnOpenShiseiWeb.addEventListener('click', () => chrome.tabs.create({ url: SHISEI_WEB_URL }));
  els.btnOpenCostumeWeb.addEventListener('click', () => chrome.tabs.create({ url: COSTUME_WEB_URL }));
  els.btnJumpGemini.addEventListener('click', (e) => jumpToAiPlatform('gemini', e.shiftKey));
  els.btnJumpChatGPT.addEventListener('click', (e) => jumpToAiPlatform('chatgpt', e.shiftKey));

  els.btnClearImages.addEventListener('click', () => {
    const defs = getActiveSlotDefs();
    const keysToClear = defs.map((d) => d.storageKey);
    for (const k of keysToClear) state.slotRecords[k] = null;
    chrome.storage.local.remove(keysToClear);
    renderUI();
    showToast('已清空当前模式的参考图（提示词保持不变）');
  });

  // Mode Tabs & Multi Count Selector
  els.modeTabs.querySelectorAll('.mode-tab').forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });
  els.multiCountBox.querySelectorAll('.count-btn').forEach((btn) => {
    btn.addEventListener('click', () => setMultiCount(btn.dataset.count));
  });

  // Context-aware Swap Button
  els.btnSwapSlots.addEventListener('click', () => {
    let keyA = 'slot1Data';
    let keyB = 'slot2Data';
    let msg = '已互换图一与图二';

    if (state.mode === 'single_face') {
      keyA = 'slot2Data';
      keyB = 'faceSlotData';
      msg = '已互换图二（造型）与图三（脸部）';
    } else if (state.mode === 'multi') {
      keyA = 'slot2Data';
      keyB = 'multiChar2Data';
      msg = '已互换角色A（图二）与角色B（图三）';
    }

    const tmp = state.slotRecords[keyA];
    state.slotRecords[keyA] = state.slotRecords[keyB]
      ? { ...state.slotRecords[keyB], groupId: null, angle: null, favId: undefined }
      : null;
    state.slotRecords[keyB] = tmp
      ? { ...tmp, groupId: null, angle: null, favId: undefined }
      : null;
    persistSlotByKey(keyA);
    persistSlotByKey(keyB);
    renderUI();
    showToast(msg);
  });

  // Subbar Favorites Backup & Quick Cache Release
  els.btnOpenStorageModal.addEventListener('click', () => openStorageModal());
  els.btnQuickReleaseCache.addEventListener('click', () => releaseTempCaches());

  els.btnCloseStorageModal.addEventListener('click', () => els.storageModal.classList.add('hidden'));
  els.storageModal.addEventListener('click', (e) => {
    if (e.target === els.storageModal) els.storageModal.classList.add('hidden');
  });

  els.btnExportPoseFav.addEventListener('click', () => exportFavorites('pose'));
  els.btnExportCharFav.addEventListener('click', () => exportFavorites('character'));
  els.btnExportAllFav.addEventListener('click', () => exportFavorites('all'));
  els.btnModalReleaseCache.addEventListener('click', () => releaseTempCaches());
  els.btnClearPoseFav.addEventListener('click', () => clearFavoritesCategory('pose'));
  els.btnClearCharFav.addEventListener('click', () => clearFavoritesCategory('character'));

  els.inputImportPoseFav.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      importFavoritesFromFile(e.target.files[0], 'pose');
      e.target.value = '';
    }
  });
  els.inputImportCharFav.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      importFavoritesFromFile(e.target.files[0], 'character');
      e.target.value = '';
    }
  });
  els.inputImportAllFav.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      importFavoritesFromFile(e.target.files[0], 'auto');
      e.target.value = '';
    }
  });

  els.btnDrawerFavExport.addEventListener('click', () => {
    const scope = state.drawerDatasetKey === 'fav_pose' ? 'pose' : 'character';
    exportFavorites(scope);
  });
  els.drawerFavImportInput.addEventListener('change', (e) => {
    if (e.target.files && e.target.files[0]) {
      const scope = state.drawerDatasetKey === 'fav_pose' ? 'pose' : 'character';
      importFavoritesFromFile(e.target.files[0], scope);
      e.target.value = '';
    }
  });

  els.selectHoverMode.addEventListener('change', () => {
    state.hoverPickerMode = els.selectHoverMode.value;
    chrome.storage.local.set({ hoverPickerMode: state.hoverPickerMode });
    showToast('已更新网页悬浮取图设置');
  });

  // Prompt Editor & Mode-Specific Standalone Reset
  els.promptTextarea.addEventListener('input', () => {
    state.promptText = els.promptTextarea.value;
    renderPromptStatus();
    renderOutputDock();

    clearTimeout(savePromptTimer);
    savePromptTimer = setTimeout(() => {
      persistCurrentModePrompt();
    }, 300);
  });

  els.btnResetPrompt.addEventListener('click', () => {
    const defPrompt = getDefaultPromptForMode(state.mode, state.multiCount);
    state.promptText = defPrompt;
    els.promptTextarea.value = defPrompt;
    state.customPromptsByMode[state.mode] = '';
    chrome.storage.local.set({ customPromptsByMode: state.customPromptsByMode });
    renderPromptStatus();
    renderOutputDock();
    showToast('↺ 已恢复当前模式的默认提示词（参考图不受影响）');
  });

  els.btnToggleExpandPrompt.addEventListener('click', () => {
    state.promptExpanded = !state.promptExpanded;
    els.promptTextarea.rows = state.promptExpanded ? 12 : 5;
    els.btnToggleExpandPrompt.textContent = state.promptExpanded ? '收起' : '展开';
  });

  els.chkEnableAutoInject.checked = false;
  syncAutoInjectToggleUI();
  els.chkEnableAutoInject.addEventListener('change', () => syncAutoInjectToggleUI());
  els.btnInjectChat.addEventListener('click', () => injectIntoActiveAiTab());

  // Dynamic Preview Modal
  els.btnPreviewOutput.addEventListener('click', () => {
    const defs = getActiveSlotDefs();
    els.modalImgsGrid.innerHTML = defs.map((def) => {
      const rec = state.slotRecords[def.storageKey];
      const src = (rec && (rec.thumbUrl || rec.imgUrl)) || '';
      return `
        <div class="modal-img-item">
          ${src ? `<img src="${src}" alt="${def.badgeText}" />` : `<div style="height:80px;display:flex;align-items:center;color:var(--text-muted)">未选</div>`}
          <span>${def.badgeText}</span>
        </div>
      `;
    }).join('');
    els.modalPromptPre.textContent = getEffectivePrompt();
    els.previewModal.classList.remove('hidden');
  });
  const closePreview = () => els.previewModal.classList.add('hidden');
  els.btnCloseModal.addEventListener('click', closePreview);
  els.btnModalClose2.addEventListener('click', closePreview);
  els.btnModalCopyPrompt.addEventListener('click', () => {
    copyEffectivePrompt();
    closePreview();
  });

  // Drawer & Zoom Controls
  els.btnCloseDrawer.addEventListener('click', closeDrawer);

  document.querySelectorAll('.col-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.galleryCols = Number(btn.dataset.cols) || 2;
      chrome.storage.local.set({ galleryCols: state.galleryCols });
      applyGridCols();
    });
  });

  els.btnCloseZoom.addEventListener('click', closeZoomModal);
  els.zoomModal.addEventListener('click', (e) => {
    if (e.target === els.zoomModal) closeZoomModal();
  });

  els.btnZoomPrev.addEventListener('click', () => {
    if (!state.zoomContext || state.zoomContext.mode !== 'gallery') return;
    if (state.zoomContext.index > 0) {
      state.zoomContext.index -= 1;
      renderZoomModal();
    }
  });

  els.btnZoomNext.addEventListener('click', () => {
    if (!state.zoomContext || state.zoomContext.mode !== 'gallery') return;
    if (state.zoomContext.index < state.filteredList.length - 1) {
      state.zoomContext.index += 1;
      renderZoomModal();
    }
  });

  els.btnZoomFav.addEventListener('click', () => toggleFavoriteFromZoom());

  els.btnZoomConfirm.addEventListener('click', () => {
    if (!state.zoomContext || state.zoomContext.mode !== 'gallery') return;
    const item = state.filteredList[state.zoomContext.index];
    if (item) {
      handleSelectGalleryItem(item, state.zoomContext.isGroupedPose, state.zoomContext.angle);
    }
  });

  els.zoomAngleBar.querySelectorAll('.zoom-angle-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!state.zoomContext) return;
      const targetAngle = btn.dataset.angle;
      if (state.zoomContext.mode === 'gallery') {
        state.zoomContext.angle = targetAngle;
        renderZoomModal();
      } else if (state.zoomContext.mode === 'slot' && state.zoomContext.storageKey === 'slot1Data') {
        await switchPoseSlotAngle(targetAngle);
        renderZoomModal();
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (!state.zoomContext) return;
    if (e.key === 'Escape') {
      closeZoomModal();
    } else if (e.key === 'ArrowLeft' && state.zoomContext.mode === 'gallery' && state.zoomContext.index > 0) {
      state.zoomContext.index -= 1;
      renderZoomModal();
    } else if (e.key === 'ArrowRight' && state.zoomContext.mode === 'gallery' && state.zoomContext.index < state.filteredList.length - 1) {
      state.zoomContext.index += 1;
      renderZoomModal();
    }
  });

  let searchDebounce = null;
  els.drawerSearchInput.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(async () => {
      state.searchQuery = els.drawerSearchInput.value;
      try {
        const ds = await loadDrawerDatasetOrFavorites(state.drawerDatasetKey);
        applyDrawerFilters(ds);
      } catch (_) {}
    }, 180);
  });

  // Listen to Web Picker / Context Menu updates across any slot key
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'SLOT_UPDATED_FROM_WEB' && msg.record && msg.storageKey) {
      state.slotRecords[msg.storageKey] = msg.record;
      renderUI();
      ensurePngDataUrl(msg.record).catch(() => {});
      showToast(`🎯 已从网页设为${msg.imgNumLabel || '参考图'}：${msg.record.label}`);
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let changed = false;
    for (const k of ALL_SLOT_KEYS) {
      if (changes[k] && changes[k].newValue) {
        state.slotRecords[k] = changes[k].newValue;
        changed = true;
      }
    }
    if (changed) renderUI();
  });
}

// Bootstrap
document.addEventListener('DOMContentLoaded', async () => {
  cacheDom();
  await loadPersistedState();
  await initFavoritesState();
  bindEvents();
  renderUI();
});
