// Offline Local Favorites Storage (IndexedDB)
// Strictly separates 'pose' (图一：动作参考) and 'character' (图二：角色/服装参考)
// Stores real binary image Blobs locally so favorites work 100% offline and support JSON bundle Import/Export.

const DB_NAME = 'PoseCosFavoritesDB';
const DB_VERSION = 1;
const STORE_NAME = 'favorites';

class FavoritesDB {
  constructor() {
    this.dbPromise = null;
    this.objectUrls = new Map(); // favId -> blob:chrome-extension://...
    this.originIndex = new Map(); // category -> Set(originKey)
  }

  open() {
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('category', 'category', { unique: false });
          store.createIndex('createdAt', 'createdAt', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('无法打开本地收藏数据库'));
    });
    return this.dbPromise;
  }

  // Generate deterministic key to recognize whether a gallery item/slot is already favorited
  makeFavoriteId(category, originKey) {
    const cat = category === 'pose' ? 'pose' : 'character';
    const cleanKey = String(originKey || Date.now() + '_' + Math.random().toString(36).slice(2, 8));
    return `${cat}::${cleanKey}`;
  }

  getObjectUrl(id, blob) {
    if (!blob) return '';
    if (this.objectUrls.has(id)) {
      return this.objectUrls.get(id);
    }
    const url = URL.createObjectURL(blob);
    this.objectUrls.set(id, url);
    return url;
  }

  revokeObjectUrl(id) {
    const url = this.objectUrls.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      this.objectUrls.delete(id);
    }
  }

  // Revoke unused temporary ObjectURLs while optionally keeping active ones
  releaseUnusedObjectUrls(keepIds = new Set()) {
    let count = 0;
    for (const [id, url] of this.objectUrls.entries()) {
      if (!keepIds.has(id)) {
        URL.revokeObjectURL(url);
        this.objectUrls.delete(id);
        count += 1;
      }
    }
    return count;
  }

  async addFavorite({ category, originKey, title, subCategory, source, angle, blob }) {
    if (!(blob instanceof Blob)) {
      throw new Error('无效的图片二进制数据');
    }
    const cat = category === 'pose' ? 'pose' : 'character';
    const id = this.makeFavoriteId(cat, originKey);
    const db = await this.open();

    const record = {
      id,
      category: cat,
      originKey: String(originKey || id),
      title: title || (cat === 'pose' ? '收藏动作' : '收藏角色/服饰'),
      subCategory: subCategory || '收藏',
      source: source || '本地收藏',
      angle: angle || null,
      mimeType: blob.type || 'image/png',
      byteSize: blob.size || 0,
      blob,
      createdAt: Date.now()
    };

    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    this.revokeObjectUrl(id);
    const localUrl = this.getObjectUrl(id, blob);
    return { ...record, localUrl };
  }

  async removeFavorite(id) {
    const db = await this.open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    this.revokeObjectUrl(id);
  }

  async hasFavorite(id) {
    const db = await this.open();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).count(IDBKeyRange.only(id));
      req.onsuccess = () => resolve(req.result > 0);
      req.onerror = () => resolve(false);
    });
  }

  async listByCategory(category) {
    const cat = category === 'pose' ? 'pose' : 'character';
    const db = await this.open();
    const rows = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const idx = tx.objectStore(STORE_NAME).index('category');
      const req = idx.getAll(IDBKeyRange.only(cat));
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    rows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return rows.map((r) => ({
      ...r,
      localUrl: this.getObjectUrl(r.id, r.blob)
    }));
  }

  async listIdsByCategory(category) {
    const list = await this.listByCategory(category);
    return new Set(list.map((r) => r.id));
  }

  async clearCategory(category) {
    const rows = await this.listByCategory(category);
    const db = await this.open();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const r of rows) {
        store.delete(r.id);
        this.revokeObjectUrl(r.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return rows.length;
  }

  async getStats() {
    const [poseList, charList] = await Promise.all([
      this.listByCategory('pose'),
      this.listByCategory('character')
    ]);
    const sumBytes = (arr) => arr.reduce((acc, r) => acc + (r.byteSize || (r.blob ? r.blob.size : 0)), 0);
    return {
      poseCount: poseList.length,
      poseBytes: sumBytes(poseList),
      characterCount: charList.length,
      characterBytes: sumBytes(charList)
    };
  }

  // Convert Blob <-> DataURL for self-contained offline JSON Export / Import
  async blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error || new Error('读取二进制图片失败'));
      reader.readAsDataURL(blob);
    });
  }

  dataUrlToBlob(dataUrl) {
    const parts = String(dataUrl).split(',');
    if (parts.length < 2) throw new Error('无效的图片编码数据');
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
    const bin = atob(parts[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }

  // scope: 'pose' | 'character' | 'all'
  async exportBundle(scope = 'all') {
    const poseRows = (scope === 'pose' || scope === 'all') ? await this.listByCategory('pose') : [];
    const charRows = (scope === 'character' || scope === 'all') ? await this.listByCategory('character') : [];

    const serializeRow = async (r) => ({
      id: r.id,
      category: r.category,
      originKey: r.originKey,
      title: r.title,
      subCategory: r.subCategory,
      source: r.source,
      angle: r.angle,
      createdAt: r.createdAt,
      dataUrl: await this.blobToDataUrl(r.blob)
    });

    const poseSerialized = [];
    for (const r of poseRows) poseSerialized.push(await serializeRow(r));

    const charSerialized = [];
    for (const r of charRows) charSerialized.push(await serializeRow(r));

    return {
      format: 'posecos-favorites-v1',
      scope,
      exportedAt: new Date().toISOString(),
      poseFavorites: poseSerialized,
      characterFavorites: charSerialized
    };
  }

  // Import bundle; targetScope ('auto' | 'pose' | 'character') allows importing into a specific category or preserving categories
  async importBundle(bundleData, targetScope = 'auto') {
    if (!bundleData || typeof bundleData !== 'object') {
      throw new Error('导入文件格式不正确');
    }

    let incoming = [];
    if (Array.isArray(bundleData.poseFavorites) || Array.isArray(bundleData.characterFavorites)) {
      if (targetScope === 'auto' || targetScope === 'pose') {
        for (const item of (bundleData.poseFavorites || [])) {
          incoming.push({ ...item, category: 'pose' });
        }
      }
      if (targetScope === 'auto' || targetScope === 'character') {
        for (const item of (bundleData.characterFavorites || [])) {
          incoming.push({ ...item, category: 'character' });
        }
      }
      // If user imported a pose file while clicking Character Import (or vice versa), only import matching unless bundle was generic
    } else if (Array.isArray(bundleData.items)) {
      const fallbackCat = targetScope === 'character' ? 'character' : 'pose';
      incoming = bundleData.items.map((it) => ({ ...it, category: it.category || fallbackCat }));
    } else {
      throw new Error('未识别到有效的收藏夹数据字段');
    }

    const db = await this.open();
    let importedPose = 0;
    let importedChar = 0;

    for (const raw of incoming) {
      if (!raw || !raw.dataUrl) continue;
      const cat = raw.category === 'pose' ? 'pose' : 'character';
      const blob = this.dataUrlToBlob(raw.dataUrl);
      const originKey = raw.originKey || raw.id || (Date.now() + '_' + Math.random().toString(36).slice(2, 7));
      const id = raw.id && raw.id.startsWith(`${cat}::`) ? raw.id : this.makeFavoriteId(cat, originKey);

      const record = {
        id,
        category: cat,
        originKey,
        title: raw.title || (cat === 'pose' ? '导入动作' : '导入角色/服饰'),
        subCategory: raw.subCategory || '导入收藏',
        source: raw.source || '外部导入',
        angle: raw.angle || null,
        mimeType: blob.type || 'image/png',
        byteSize: blob.size || 0,
        blob,
        createdAt: raw.createdAt || Date.now()
      };

      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });

      this.revokeObjectUrl(id);
      if (cat === 'pose') importedPose += 1;
      else importedChar += 1;
    }

    return { importedPose, importedChar, total: importedPose + importedChar };
  }
}

window.favoritesDB = new FavoritesDB();
