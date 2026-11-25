// Gallery Data Service for deeyu.github.io/ai-costume-gallery-zh & shisei.indaloop.app

const GALLERY_ROOT = 'https://deeyu.github.io/ai-costume-gallery-zh/';
const SHISEI_SITE_ROOT = 'https://shisei.indaloop.app/';
const SHISEI_MEDIA_ROOT = 'https://shisei-media.indaloop.app/';

const DATASET_CONFIGS = {
  shisei_line: {
    label: '拾戏·线稿',
    provider: 'shisei_pose',
    mediaKind: 'line',
    isGroupedPose: true
  },
  shisei_clay: {
    label: '拾戏·白模',
    provider: 'shisei_pose',
    mediaKind: 'clay',
    isGroupedPose: true
  },
  pose: {
    label: 'deeyu·线稿',
    provider: 'deeyu',
    basePageUrl: GALLERY_ROOT + 'pose/',
    urls: [GALLERY_ROOT + 'pose/data/pose-zh.json'],
    isGroupedPose: true
  },
  depth: {
    label: 'deeyu·深度',
    provider: 'deeyu',
    basePageUrl: GALLERY_ROOT + 'depth/',
    urls: [GALLERY_ROOT + 'depth/data/depth-zh.json'],
    isGroupedPose: true
  },
  costume: {
    label: '写实衣服',
    provider: 'deeyu',
    basePageUrl: GALLERY_ROOT,
    urls: [GALLERY_ROOT + 'data/costume-zh.json'],
    isGroupedPose: false
  },
  shisei_costume: {
    label: '拾戏·服饰',
    provider: 'shisei_costume',
    isGroupedPose: false
  },
  costume_anime: {
    label: '动画衣服',
    provider: 'deeyu',
    basePageUrl: GALLERY_ROOT + 'costume-anime/',
    urls: [
      GALLERY_ROOT + 'costume-anime/data/costume-anime-zh.json',
      GALLERY_ROOT + 'data/costume-anime-zh.json',
      GALLERY_ROOT + 'costume-anime/data/costume-zh.json'
    ],
    isGroupedPose: false
  },
  anime: {
    label: '二次元造型',
    provider: 'deeyu',
    basePageUrl: GALLERY_ROOT + 'anime/',
    urls: [GALLERY_ROOT + 'anime/data/anime-zh.json'],
    isGroupedPose: false
  },
  portrait: {
    label: '脸型人像',
    provider: 'deeyu',
    basePageUrl: GALLERY_ROOT + 'portrait/',
    urls: [GALLERY_ROOT + 'portrait/data/portrait-zh.json'],
    isGroupedPose: false
  }
};

const ANGLE_ORDER = ['正面', '斜侧', '侧面', '俯视', '仰视'];

const SHISEI_SERIES_LABELS = {
  std: '全身单人・标准系',
  upper: '上半身单人',
  sexy: '全身单人・性感系',
  duo: '双人互动'
};

const SHISEI_VIEW_TO_ZH = {
  front: '正面',
  diag: '斜侧',
  side: '侧面',
  above: '俯视',
  below: '仰视'
};

class GalleryService {
  constructor() {
    this.cache = new Map();
    this.inflight = new Map();
    this.shiseiPoseRawPromise = null;
  }

  getCacheStats() {
    let totalItems = 0;
    let approxBytes = 0;
    for (const ds of this.cache.values()) {
      if (ds && Array.isArray(ds.items)) {
        totalItems += ds.items.length;
        try {
          approxBytes += JSON.stringify(ds.items).length;
        } catch (_) {
          approxBytes += ds.items.length * 420;
        }
      }
    }
    return {
      datasetCount: this.cache.size,
      totalItems,
      approxBytes
    };
  }

  async clearCache() {
    const prev = this.getCacheStats();
    this.cache.clear();
    this.shiseiPoseRawPromise = null;
    if (window.caches && typeof window.caches.keys === 'function') {
      try {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((k) => window.caches.delete(k)));
      } catch (_) {}
    }
    return prev;
  }

  resolveUrl(urlOrRel, baseUrl) {
    if (!urlOrRel) return '';
    try {
      return new URL(urlOrRel, baseUrl).href;
    } catch (_) {
      return urlOrRel;
    }
  }

  async loadDataset(datasetKey) {
    if (this.cache.has(datasetKey)) {
      return this.cache.get(datasetKey);
    }
    if (this.inflight.has(datasetKey)) {
      return this.inflight.get(datasetKey);
    }

    const cfg = DATASET_CONFIGS[datasetKey];
    if (!cfg) throw new Error(`未知图库类型: ${datasetKey}`);

    const promise = (async () => {
      let parsed;
      if (cfg.provider === 'shisei_pose') {
        const rawCatalog = await this.loadShiseiPoseCatalog();
        parsed = this.normalizeShiseiPoseDataset(datasetKey, rawCatalog, cfg.mediaKind);
      } else if (cfg.provider === 'shisei_costume') {
        const rawCostumes = await this.loadShiseiCostumeCatalog();
        parsed = this.normalizeShiseiCostumeDataset(datasetKey, rawCostumes);
      } else {
        let rawList = null;
        let matchedUrl = cfg.urls[0];
        let lastErr = null;

        for (const candidateUrl of cfg.urls) {
          try {
            const res = await fetch(candidateUrl);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            rawList = await res.json();
            matchedUrl = candidateUrl;
            break;
          } catch (err) {
            lastErr = err;
          }
        }

        if (!Array.isArray(rawList)) {
          throw lastErr || new Error('图库数据格式异常');
        }

        parsed = cfg.isGroupedPose
          ? this.normalizePoseDataset(datasetKey, rawList, cfg.basePageUrl)
          : this.normalizeFlatDataset(datasetKey, rawList, cfg.basePageUrl, matchedUrl);
      }

      this.cache.set(datasetKey, parsed);
      this.inflight.delete(datasetKey);
      return parsed;
    })().catch((err) => {
      this.inflight.delete(datasetKey);
      throw err;
    });

    this.inflight.set(datasetKey, promise);
    return promise;
  }

  async loadShiseiPoseCatalog() {
    if (this.shiseiPoseRawPromise) return this.shiseiPoseRawPromise;

    this.shiseiPoseRawPromise = (async () => {
      try {
        const res = await fetch(SHISEI_SITE_ROOT + 'catalog.json');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) return data;
          if (data && Array.isArray(data.poses)) return data.poses;
          if (data && Array.isArray(data.items)) return data.items;
        }
      } catch (_) {}

      // Fallback: extract inline <script id="catalog" type="application/json"> from /poses/
      const htmlRes = await fetch(SHISEI_SITE_ROOT + 'poses/');
      if (!htmlRes.ok) throw new Error(`HTTP ${htmlRes.status}`);
      const html = await htmlRes.text();
      const match = html.match(/<script\s+id=["']catalog["'][^>]*>([\s\S]*?)<\/script>/i);
      if (!match || !match[1]) throw new Error('未能解析拾戏 Shisei 姿势索引');
      return JSON.parse(match[1]);
    })().catch((err) => {
      this.shiseiPoseRawPromise = null;
      throw err;
    });

    return this.shiseiPoseRawPromise;
  }

  async loadShiseiCostumeCatalog() {
    try {
      const res = await fetch(SHISEI_SITE_ROOT + 'costumes.json');
      if (res.ok) {
        const data = await res.json();
        if (data && (Array.isArray(data) || Array.isArray(data.items))) return data;
      }
    } catch (_) {}

    // Fallback: extract inline <script id="libdata" type="application/json"> from /costume/
    const htmlRes = await fetch(SHISEI_SITE_ROOT + 'costume/');
    if (!htmlRes.ok) throw new Error(`HTTP ${htmlRes.status}`);
    const html = await htmlRes.text();
    const match = html.match(/<script\s+id=["']libdata["'][^>]*>([\s\S]*?)<\/script>/i);
    if (!match || !match[1]) throw new Error('未能解析拾戏 Shisei 服装索引');
    return JSON.parse(match[1]);
  }

  normalizeShiseiPoseDataset(datasetKey, rawList, mediaKind) {
    const items = [];
    const systemsSet = new Set();
    const categoriesBySystem = new Map();

    for (const row of rawList) {
      const srcMap = mediaKind === 'line' ? (row.views || {}) : (row.maps || {});
      const variants = {};

      for (const [viewKey, zhAngle] of Object.entries(SHISEI_VIEW_TO_ZH)) {
        const filename = srcMap[viewKey];
        if (!filename) continue;
        const thumbUrl = `${SHISEI_MEDIA_ROOT}images/${mediaKind}/w600/${filename}`;
        const imgUrl = `${SHISEI_MEDIA_ROOT}images/${mediaKind}/w900/${filename}`;
        const fallbackUrl = `${SHISEI_MEDIA_ROOT}images/${mediaKind}/w300/${filename}`;
        variants[zhAngle] = {
          id: `${row.id}_${viewKey}`,
          angle: zhAngle,
          thumbUrl,
          imgUrl,
          fallbackUrl
        };
      }

      if (Object.keys(variants).length === 0) continue;

      const system = SHISEI_SERIES_LABELS[row.series] || row.series || '其他体系';
      const category = row.class_cn || row.class_en || '其他';
      const code = row.id || '';
      const name = row.name_cn || row.name_en || code;
      const groupId = `shisei_${mediaKind}_${row.series}_${code}`;

      systemsSet.add(system);
      if (!categoriesBySystem.has(system)) {
        categoriesBySystem.set(system, new Set());
      }
      categoriesBySystem.get(system).add(category);

      const searchText = [
        code, name, row.name_jp, row.name_en, category, row.class_en, system, row.desc_en
      ].filter(Boolean).join(' ').toLowerCase();

      items.push({
        id: groupId,
        groupId,
        datasetKey,
        system,
        category,
        code,
        title: code ? `${code} ${name}` : name,
        shortTitle: name,
        variants,
        searchText
      });
    }

    const systems = Array.from(systemsSet);
    const sysOrder = ['全身单人・标准系', '上半身单人', '全身单人・性感系', '双人互动'];
    systems.sort((a, b) => {
      const ia = sysOrder.indexOf(a);
      const ib = sysOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b, 'zh-CN');
    });

    const categoriesMapObj = {};
    for (const [sys, set] of categoriesBySystem.entries()) {
      categoriesMapObj[sys] = Array.from(set);
    }

    return {
      datasetKey,
      isGroupedPose: true,
      items,
      systems,
      categoriesBySystem: categoriesMapObj
    };
  }

  normalizeShiseiCostumeDataset(datasetKey, rawData) {
    const list = Array.isArray(rawData) ? rawData : (rawData.items || []);
    const dir = (rawData && rawData.dir) || 'costume/grey';
    const catNameMap = {};
    if (rawData && Array.isArray(rawData.cats)) {
      for (const c of rawData.cats) {
        catNameMap[c.key] = (c.name && c.name.zh) || c.key;
      }
    }

    const categoriesSet = new Set();
    const items = [];

    for (const row of list) {
      const files = Array.isArray(row.v) ? row.v.filter(Boolean) : [];
      if (files.length === 0) continue;

      const frontFile = files[0];
      const category = catNameMap[row.cat] || row.cat || '全部';
      categoriesSet.add(category);

      const zhName = (row.n && row.n.zh) || (row.n && row.n.en) || row.id;
      const subZh = row.sub && row.sub.zh ? `（${row.sub.zh}）` : '';
      const title = `${row.id} ${zhName}`;

      const thumbUrl = `${SHISEI_MEDIA_ROOT}images/${dir}/w600/${frontFile}`;
      const imgUrl = `${SHISEI_MEDIA_ROOT}images/${dir}/w900/${frontFile}`;
      const fallbackUrl = `${SHISEI_MEDIA_ROOT}images/${dir}/w300/${frontFile}`;

      const searchText = [
        row.id, zhName, subZh, category,
        row.n && row.n.en, row.n && row.n.ja,
        row.clause, row.desc
      ].filter(Boolean).join(' ').toLowerCase();

      items.push({
        id: `shisei_${row.id}`,
        datasetKey,
        category,
        title,
        thumbUrl,
        imgUrl,
        origDownloadUrl: imgUrl,
        fallbackUrl,
        searchText
      });
    }

    return {
      datasetKey,
      isGroupedPose: false,
      items,
      categories: Array.from(categoriesSet)
    };
  }

  normalizePoseDataset(datasetKey, rawList, baseUrl) {
    const groupsMap = new Map();
    const systemsSet = new Set();
    const categoriesBySystem = new Map();

    for (const row of rawList) {
      const system = row['体系'] || '其他体系';
      const category = row['分类'] || '其他';
      const code = row['姿势编号'] || '';
      const name = row['姿势名称'] || row.id || '未命名动作';
      const angle = row['角度'] || '正面';
      const groupId = row['组ID'] || `${system}_${code || row.id}`;
      const thumbUrl = this.resolveUrl(row['缩略图'], baseUrl);
      const fullUrl = this.resolveUrl(row['原图'] || row['预览图'] || row['缩略图'], baseUrl);

      systemsSet.add(system);
      if (!categoriesBySystem.has(system)) {
        categoriesBySystem.set(system, new Set());
      }
      categoriesBySystem.get(system).add(category);

      let group = groupsMap.get(groupId);
      if (!group) {
        group = {
          id: groupId,
          groupId,
          datasetKey,
          system,
          category,
          code,
          title: code ? `${code} ${name}` : name,
          shortTitle: name,
          variants: {},
          searchText: ''
        };
        groupsMap.set(groupId, group);
      }

      group.variants[angle] = {
        id: row.id,
        angle,
        thumbUrl,
        imgUrl: fullUrl,
        fallbackUrl: thumbUrl
      };
      group.searchText += ' ' + String(row['检索'] || `${code} ${name} ${system} ${category} ${angle}`).toLowerCase();
    }

    const items = Array.from(groupsMap.values());
    const systems = Array.from(systemsSet);
    systems.sort((a, b) => {
      if (a === '全身单人・标准系') return -1;
      if (b === '全身单人・标准系') return 1;
      return a.localeCompare(b, 'zh-CN');
    });

    const categoriesMapObj = {};
    for (const [sys, set] of categoriesBySystem.entries()) {
      categoriesMapObj[sys] = Array.from(set);
    }

    return {
      datasetKey,
      isGroupedPose: true,
      items,
      systems,
      categoriesBySystem: categoriesMapObj
    };
  }

  normalizeFlatDataset(datasetKey, rawList, basePageUrl, matchedJsonUrl) {
    const categoriesSet = new Set();
    const effectiveBase = matchedJsonUrl.includes('/costume-anime/')
      ? GALLERY_ROOT + 'costume-anime/'
      : basePageUrl;

    const items = rawList.map((row) => {
      let category = row['分类'] || row['发长'] || row['类型'] || '全部';
      categoriesSet.add(category);

      const thumbUrl = this.resolveUrl(row['缩略图'], effectiveBase);
      const previewUrl = row['预览图'] ? this.resolveUrl(row['预览图'], effectiveBase) : '';
      const rawOrigUrl = row['原图'] ? this.resolveUrl(row['原图'], effectiveBase) : '';

      const primaryHighRes = previewUrl || rawOrigUrl || thumbUrl;
      const fallbackHighRes = (previewUrl && rawOrigUrl && primaryHighRes === previewUrl)
        ? thumbUrl
        : (previewUrl || thumbUrl);

      let title = '';
      if (datasetKey === 'costume' || datasetKey === 'costume_anime') {
        const kw = Array.isArray(row['关键词']) ? row['关键词'].slice(0, 3).join('·') : '';
        title = kw ? `${row.id} ${kw}` : row.id;
      } else if (datasetKey === 'anime') {
        title = row['名称'] ? `${row['名称']}` : row.id;
      } else if (datasetKey === 'portrait') {
        title = row['发型'] ? `${row['发长'] || ''} · ${row['发型']}` : `${row['发长'] || '人像'} · ${row.id}`;
      } else {
        title = row['名称'] || row.id;
      }

      const searchStr = String(
        row['检索'] ||
        `${row.id || ''} ${category} ${title} ${(row['关键词'] || []).join(' ')} ${row['英文关键词'] || ''}`
      ).toLowerCase();

      return {
        id: row.id,
        datasetKey,
        category,
        title,
        thumbUrl,
        imgUrl: primaryHighRes,
        origDownloadUrl: rawOrigUrl || primaryHighRes,
        fallbackUrl: fallbackHighRes,
        searchText: searchStr
      };
    });

    return {
      datasetKey,
      isGroupedPose: false,
      items,
      categories: Array.from(categoriesSet)
    };
  }

  getPoseVariant(group, preferredAngle = '正面') {
    if (!group || !group.variants) return null;
    if (group.variants[preferredAngle]) return group.variants[preferredAngle];
    for (const ang of ANGLE_ORDER) {
      if (group.variants[ang]) return group.variants[ang];
    }
    const keys = Object.keys(group.variants);
    return keys.length ? group.variants[keys[0]] : null;
  }
}

window.galleryService = new GalleryService();
window.ANGLE_ORDER = ANGLE_ORDER;
window.GALLERY_ROOT = GALLERY_ROOT;
window.SHISEI_SITE_ROOT = SHISEI_SITE_ROOT;
