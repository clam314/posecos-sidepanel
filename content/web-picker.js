// Content Script: Non-intrusive Floating Image Picker (Adapts dynamically to active slots: 图一 ~ 图五)
(() => {
  if (window.__POSECOS_WEB_PICKER_LOADED__) return;
  window.__POSECOS_WEB_PICKER_LOADED__ = true;

  const DEFAULT_SLOTS = [
    { storageKey: 'slot1Data', imgNumLabel: '图一', shortBtn: '+ 设为图一', role: 'pose' },
    { storageKey: 'slot2Data', imgNumLabel: '图二', shortBtn: '+ 设为图二', role: 'character' }
  ];

  const HOST_IS_GALLERY = (
    (location.hostname === 'deeyu.github.io' && location.pathname.startsWith('/ai-costume-gallery-zh')) ||
    location.hostname === 'shisei.indaloop.app'
  );
  const HOST_IS_AI_CHAT = (
    location.hostname === 'gemini.google.com' ||
    location.hostname === 'chatgpt.com' ||
    location.hostname === 'chat.openai.com'
  );

  let pickerMode = 'gallery_only';
  let activeSlots = DEFAULT_SLOTS;
  let currentImg = null;
  let hideTimer = null;
  let hostEl = null;
  let pillContainer = null;

  chrome.storage.local.get(['hoverPickerMode', 'activeSlotsMeta'], (res) => {
    if (res && res.hoverPickerMode) {
      pickerMode = res.hoverPickerMode;
    }
    if (res && Array.isArray(res.activeSlotsMeta) && res.activeSlotsMeta.length > 0) {
      activeSlots = res.activeSlotsMeta;
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.hoverPickerMode) {
      pickerMode = changes.hoverPickerMode.newValue || 'gallery_only';
      if (!isHoverEnabled()) hideOverlay();
    }
    if (changes.activeSlotsMeta && Array.isArray(changes.activeSlotsMeta.newValue)) {
      activeSlots = changes.activeSlotsMeta.newValue;
      rebuildPillButtons();
    }
  });

  function isHoverEnabled() {
    if (pickerMode === 'off') return false;
    if (pickerMode === 'gallery_only') return HOST_IS_GALLERY;
    if (pickerMode === 'all_sites') return !HOST_IS_AI_CHAT;
    return false;
  }

  function ensureOverlayDom() {
    if (hostEl) return;
    hostEl = document.createElement('div');
    hostEl.id = 'posecos-hover-picker-host';
    hostEl.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483646;pointer-events:none;';
    const shadow = hostEl.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .pill-box {
        position: fixed;
        display: none;
        flex-wrap: wrap;
        max-width: 220px;
        justify-content: flex-end;
        gap: 3px;
        padding: 3px;
        border-radius: 7px;
        background: rgba(15, 23, 42, 0.88);
        backdrop-filter: blur(6px);
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.32);
        pointer-events: auto;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
      }
      .pill-box.visible {
        display: flex;
      }
      button {
        border: none;
        border-radius: 5px;
        padding: 3.5px 6.5px;
        font-size: 10.5px;
        font-weight: 600;
        color: #fff;
        cursor: pointer;
        line-height: 1.2;
        white-space: nowrap;
        transition: opacity 0.15s, transform 0.1s;
      }
      button:hover {
        opacity: 0.92;
      }
      button:active {
        transform: scale(0.96);
      }
      .role-pose {
        background: #4f46e5;
      }
      .role-face {
        background: #0d9488;
      }
      .role-character {
        background: #7c3aed;
      }
      .btn-ok {
        background: #16a34a !important;
      }
    `;

    pillContainer = document.createElement('div');
    pillContainer.className = 'pill-box';

    pillContainer.addEventListener('mouseenter', () => clearTimeout(hideTimer));
    pillContainer.addEventListener('mouseleave', () => scheduleHide());

    shadow.appendChild(style);
    shadow.appendChild(pillContainer);
    document.documentElement.appendChild(hostEl);
    rebuildPillButtons();
  }

  function rebuildPillButtons() {
    if (!pillContainer) return;
    pillContainer.innerHTML = '';
    for (const slot of activeSlots) {
      const btn = document.createElement('button');
      btn.className = `role-${slot.role || 'character'}`;
      btn.textContent = slot.shortBtn || `+ ${slot.imgNumLabel}`;
      btn.addEventListener('click', (e) => handlePick(e, slot, btn));
      pillContainer.appendChild(btn);
    }
  }

  function extractImageMeta(img) {
    const srcUrl = img.currentSrc || img.src || '';
    const anchor = img.closest('a[href]');
    const linkUrl = anchor ? anchor.href : '';

    let label = (img.getAttribute('alt') || '').trim();
    if (!label) {
      const card = img.closest('.card, figure, article, li');
      if (card) {
        const titleEl = card.querySelector('h3, h2, .title, figcaption');
        if (titleEl) label = titleEl.textContent.trim();
      }
    }
    if (label.length > 36) label = label.slice(0, 36);

    return {
      imgUrl: srcUrl,
      thumbUrl: srcUrl,
      linkUrl,
      label: label || undefined,
      source: location.hostname === 'shisei.indaloop.app'
        ? '拾戏Shisei'
        : HOST_IS_GALLERY ? 'deeyu图库页' : location.hostname
    };
  }

  function handlePick(e, slotMeta, btnEl) {
    e.preventDefault();
    e.stopPropagation();
    if (!currentImg) return;

    const meta = extractImageMeta(currentImg);
    if (!meta.imgUrl) return;

    const origText = btnEl.textContent;
    btnEl.textContent = `✓ 已设${slotMeta.imgNumLabel}`;
    btnEl.classList.add('btn-ok');

    chrome.runtime.sendMessage({
      type: 'WEB_PICK_IMAGE',
      storageKey: slotMeta.storageKey,
      ...meta
    }).catch(() => {});

    setTimeout(() => {
      btnEl.textContent = origText;
      btnEl.classList.remove('btn-ok');
    }, 1000);
  }

  function positionOverlayForImg(img) {
    ensureOverlayDom();
    const rect = img.getBoundingClientRect();
    if (rect.width < 95 || rect.height < 95) {
      hideOverlay();
      return;
    }
    pillContainer.classList.add('visible');
    const boxWidth = pillContainer.offsetWidth || 160;
    const top = Math.max(6, rect.top + 6);
    const left = Math.max(6, Math.min(window.innerWidth - boxWidth - 6, rect.right - boxWidth - 4));
    pillContainer.style.top = `${top}px`;
    pillContainer.style.left = `${left}px`;
  }

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => hideOverlay(), 180);
  }

  function hideOverlay() {
    if (pillContainer) pillContainer.classList.remove('visible');
    currentImg = null;
  }

  document.addEventListener('mouseover', (e) => {
    if (!isHoverEnabled()) return;
    const target = e.target;
    if (!(target instanceof HTMLImageElement)) return;
    const rect = target.getBoundingClientRect();
    if (rect.width < 95 || rect.height < 95) return;

    clearTimeout(hideTimer);
    currentImg = target;
    positionOverlayForImg(target);
  }, { passive: true });

  document.addEventListener('mouseout', (e) => {
    if (e.target === currentImg) scheduleHide();
  }, { passive: true });

  window.addEventListener('scroll', () => {
    if (currentImg && pillContainer && pillContainer.classList.contains('visible')) {
      positionOverlayForImg(currentImg);
    }
  }, { passive: true, capture: true });
})();
