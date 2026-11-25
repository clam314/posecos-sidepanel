// Background Service Worker (Manifest V3)

const DEFAULT_SLOTS_META = [
  { storageKey: 'slot1Data', imgNumLabel: '图一', shortBtn: '+ 设为图一', menuTitle: '设为【图一：动作参考图】', role: 'pose' },
  { storageKey: 'slot2Data', imgNumLabel: '图二', shortBtn: '+ 设为图二', menuTitle: '设为【图二：角色 / 服装参考图】', role: 'character' }
];

const MENU_PREFIX = 'posecos_pick_slot::';

function getActiveSlotsMeta() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['activeSlotsMeta'], (res) => {
      if (res && Array.isArray(res.activeSlotsMeta) && res.activeSlotsMeta.length > 0) {
        resolve(res.activeSlotsMeta);
      } else {
        resolve(DEFAULT_SLOTS_META);
      }
    });
  });
}

async function setupContextMenus() {
  const slots = await getActiveSlotsMeta();
  chrome.contextMenus.removeAll(() => {
    for (const slot of slots) {
      chrome.contextMenus.create({
        id: MENU_PREFIX + slot.storageKey,
        title: slot.menuTitle,
        contexts: ['image']
      });
    }
  });
}

chrome.runtime.onInstalled.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
  setupContextMenus();

  chrome.storage.local.get(['hoverPickerMode'], (res) => {
    if (!res.hoverPickerMode) {
      chrome.storage.local.set({ hoverPickerMode: 'gallery_only' });
    }
  });
});

chrome.runtime.onStartup.addListener(() => {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
  setupContextMenus();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.activeSlotsMeta) {
    setupContextMenus();
  }
});

// Store picked image into storage & notify open side panel
async function savePickedSlotByKey(storageKey, payload) {
  const slots = await getActiveSlotsMeta();
  const meta = slots.find((s) => s.storageKey === storageKey) || DEFAULT_SLOTS_META[0];
  const record = {
    imgUrl: payload.imgUrl,
    thumbUrl: payload.thumbUrl || payload.imgUrl,
    label: payload.label || `${meta.imgNumLabel}网页参考`,
    source: payload.source || '网页吸取',
    groupId: payload.groupId || null,
    angle: payload.angle || null,
    updatedAt: Date.now()
  };

  await chrome.storage.local.set({ [storageKey]: record });

  chrome.runtime.sendMessage({
    type: 'SLOT_UPDATED_FROM_WEB',
    storageKey,
    imgNumLabel: meta.imgNumLabel,
    record
  }).catch(() => {});
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!info.srcUrl || !String(info.menuItemId).startsWith(MENU_PREFIX)) return;
  const storageKey = String(info.menuItemId).slice(MENU_PREFIX.length);
  if (!storageKey) return;

  if (tab && tab.windowId && chrome.sidePanel && chrome.sidePanel.open) {
    chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  }

  let pageHost = '网页右键';
  try {
    if (info.pageUrl) pageHost = new URL(info.pageUrl).hostname;
  } catch (_) {}

  const upgradedUrl = upgradeDeeyuImageUrl(info.srcUrl, info.linkUrl);
  savePickedSlotByKey(storageKey, {
    imgUrl: upgradedUrl,
    thumbUrl: info.srcUrl,
    label: extractFilenameLabel(upgradedUrl),
    source: pageHost
  });
});

// Upgrade deeyu / shisei gallery thumbnail URLs to high-res image URLs automatically
function upgradeDeeyuImageUrl(srcUrl, linkUrl) {
  if (linkUrl && /\.(png|webp|jpg|jpeg)(\?.*)?$/i.test(linkUrl)) {
    return linkUrl;
  }
  if (!srcUrl) return srcUrl;
  if (srcUrl.includes('ai-pose-gallery.pages.dev/thumbs/')) {
    return srcUrl.replace('/thumbs/', '/img/').replace(/\.jpg$/i, '.png');
  }
  if (srcUrl.includes('ai-pose-depth-gallery.pages.dev/thumbs/')) {
    return srcUrl.replace('/thumbs/', '/img/').replace(/\.jpg$/i, '.png');
  }
  if (srcUrl.includes('/ai-costume-gallery-zh/') && srcUrl.includes('/thumbs/')) {
    return srcUrl.replace('/thumbs/', '/img/');
  }
  if (srcUrl.includes('charadb-2fi.pages.dev/thumb/')) {
    return srcUrl.replace('/thumb/', '/img/').replace(/\.webp$/i, '.jpg');
  }
  if (srcUrl.includes('ai-portrait-gallery.pages.dev/img/thumb/')) {
    return srcUrl.replace('/img/thumb/', '/img/full/').replace(/\.webp$/i, '.png');
  }
  if (srcUrl.includes('shisei-media.indaloop.app/images/')) {
    return srcUrl.replace(/\/(w300|w600)\//, '/w900/');
  }
  return srcUrl;
}

function extractFilenameLabel(url) {
  try {
    const clean = decodeURIComponent(new URL(url).pathname.split('/').pop() || '');
    return clean.replace(/\.(png|webp|jpg|jpeg|gif)$/i, '') || '网页图片';
  } catch (_) {
    return '网页图片';
  }
}

// Listen for messages from web-picker content script or side panel
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || !msg.type) return false;

  if (msg.type === 'WEB_PICK_IMAGE') {
    const storageKey = msg.storageKey || (msg.slotNum === 1 ? 'slot1Data' : 'slot2Data');
    const finalUrl = upgradeDeeyuImageUrl(msg.imgUrl, msg.linkUrl);
    savePickedSlotByKey(storageKey, {
      imgUrl: finalUrl,
      thumbUrl: msg.thumbUrl || msg.imgUrl,
      label: msg.label || extractFilenameLabel(finalUrl),
      source: msg.source || '网页吸取'
    }).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (msg.type === 'FETCH_IMAGE_AS_DATA_URL') {
    fetchUrlAsPngDataUrl(msg.url, msg.fallbackUrl)
      .then((dataUrl) => sendResponse({ ok: true, dataUrl }))
      .catch((err) => sendResponse({ ok: false, error: String(err && err.message || err) }));
    return true;
  }

  return false;
});

async function fetchWithTimeout(url, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal, credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.blob();
  } finally {
    clearTimeout(timer);
  }
}

async function blobToPngDataUrl(blob) {
  const bitmap = await createImageBitmap(blob);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0);
  const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
  const buf = await pngBlob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return 'data:image/png;base64,' + btoa(binary);
}

async function fetchUrlAsPngDataUrl(primaryUrl, fallbackUrl) {
  if (primaryUrl && primaryUrl.startsWith('data:image/png')) {
    return primaryUrl;
  }
  let blob;
  try {
    blob = await fetchWithTimeout(primaryUrl, 6500);
  } catch (err) {
    if (fallbackUrl && fallbackUrl !== primaryUrl) {
      blob = await fetchWithTimeout(fallbackUrl, 6500);
    } else {
      throw err;
    }
  }
  return await blobToPngDataUrl(blob);
}
