// Content Script: Sequential Image + Prompt Injector for Gemini & ChatGPT
(() => {
  if (window.__POSECOS_CHAT_INJECTOR_LOADED__) return;
  window.__POSECOS_CHAT_INJECTOR_LOADED__ = true;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function isVisible(el) {
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function findChatEditor(platform) {
    if (platform === 'chatgpt' || location.hostname.includes('chatgpt.com') || location.hostname.includes('openai.com')) {
      const candidates = [
        document.querySelector('div#prompt-textarea[contenteditable="true"]'),
        document.querySelector('textarea#prompt-textarea'),
        document.querySelector('form div[contenteditable="true"][role="textbox"]'),
        document.querySelector('main div[contenteditable="true"]')
      ];
      return candidates.find(isVisible) || candidates.find(Boolean) || null;
    }

    if (platform === 'gemini' || location.hostname.includes('gemini.google.com')) {
      const candidates = [
        document.querySelector('rich-textarea div.ql-editor[contenteditable="true"]'),
        document.querySelector('div.ql-editor[contenteditable="true"][role="textbox"]'),
        document.querySelector('rich-textarea [contenteditable="true"]'),
        document.querySelector('div[contenteditable="true"][role="textbox"]')
      ];
      return candidates.find(isVisible) || candidates.find(Boolean) || null;
    }

    return null;
  }

  function findDropTarget(editorEl, platform) {
    if (platform === 'gemini' || location.hostname.includes('gemini.google.com')) {
      return (
        document.querySelector('[xapfileselectordropzone]') ||
        editorEl.closest('rich-textarea') ||
        editorEl.closest('.input-area-container') ||
        editorEl
      );
    }
    return editorEl.closest('form') || editorEl;
  }

  function dataUrlToFile(dataUrl, filename) {
    const parts = dataUrl.split(',');
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'image/png';
    const binary = atob(parts[1]);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], filename, { type: mime, lastModified: Date.now() });
  }

  async function attachSingleFile(editorEl, file, platform) {
    editorEl.focus();

    const dt = new DataTransfer();
    dt.items.add(file);

    // Strategy 1: Paste ClipboardEvent on focused editor (works natively in both Gemini Quill & ChatGPT ProseMirror)
    let pasteConsumed = false;
    try {
      const pasteEvent = new ClipboardEvent('paste', {
        bubbles: true,
        cancelable: true,
        clipboardData: dt
      });
      if (!pasteEvent.clipboardData || pasteEvent.clipboardData.files.length === 0) {
        Object.defineProperty(pasteEvent, 'clipboardData', { value: dt });
      }
      editorEl.dispatchEvent(pasteEvent);
      pasteConsumed = pasteEvent.defaultPrevented;
    } catch (_) {}

    if (pasteConsumed) {
      return true;
    }

    // Strategy 2: Drag & Drop sequence on composer dropzone
    let dropConsumed = false;
    try {
      const dropTarget = findDropTarget(editorEl, platform);
      for (const evtType of ['dragenter', 'dragover', 'drop']) {
        const dragEvt = new DragEvent(evtType, {
          bubbles: true,
          cancelable: true,
          dataTransfer: dt
        });
        if (!dragEvt.dataTransfer || dragEvt.dataTransfer.files.length === 0) {
          Object.defineProperty(dragEvt, 'dataTransfer', { value: dt });
        }
        dropTarget.dispatchEvent(dragEvt);
        if (evtType === 'drop' && dragEvt.defaultPrevented) {
          dropConsumed = true;
        }
      }
    } catch (_) {}

    if (dropConsumed) {
      return true;
    }

    // Strategy 3: Direct <input type="file"> fallback if available in DOM
    const fileInput = document.querySelector('input[type="file"]');
    if (fileInput) {
      fileInput.files = dt.files;
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    }

    return true;
  }

  function fillPromptEditor(editorEl, text) {
    if (!text) return;
    editorEl.focus();

    if (editorEl instanceof HTMLTextAreaElement || editorEl instanceof HTMLInputElement) {
      const proto = editorEl instanceof HTMLTextAreaElement
        ? window.HTMLTextAreaElement.prototype
        : window.HTMLInputElement.prototype;
      const nativeSetter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
      if (nativeSetter) {
        nativeSetter.call(editorEl, text);
      } else {
        editorEl.value = text;
      }
      editorEl.dispatchEvent(new Event('input', { bubbles: true }));
      editorEl.dispatchEvent(new Event('change', { bubbles: true }));
      return;
    }

    // Rich text contenteditable (ProseMirror in ChatGPT / Quill in Gemini)
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(editorEl);
      sel.removeAllRanges();
      sel.addRange(range);

      const ok = document.execCommand('insertText', false, text);
      if (ok && editorEl.textContent && editorEl.textContent.trim().length > 0) {
        editorEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
        return;
      }
    } catch (_) {}

    // Fallback DOM paragraph injection
    editorEl.innerHTML = '';
    const lines = text.split('\n');
    for (const line of lines) {
      const p = document.createElement('p');
      if (line.length === 0) {
        p.appendChild(document.createElement('br'));
      } else {
        p.textContent = line;
      }
      editorEl.appendChild(p);
    }
    editorEl.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  }

  async function handleInjectMessage(msg) {
    const editorEl = findChatEditor(msg.platform);
    if (!editorEl) {
      throw new Error('未找到聊天输入框，请确认页面已登录并加载完成');
    }

    // Support arbitrary N ordered images (图一 -> 图二 -> 图三 -> ...), plus legacy fallback
    const orderedImages = Array.isArray(msg.images)
      ? msg.images.filter((it) => it && it.dataUrl)
      : [
          msg.image1DataUrl ? { dataUrl: msg.image1DataUrl, name: msg.image1Name || '01_pose_reference.png' } : null,
          msg.image2DataUrl ? { dataUrl: msg.image2DataUrl, name: msg.image2Name || '02_character_reference.png' } : null
        ].filter(Boolean);

    for (let i = 0; i < orderedImages.length; i++) {
      const entry = orderedImages[i];
      const file = dataUrlToFile(entry.dataUrl, entry.name || `0${i + 1}_reference.png`);
      const targetEditor = findChatEditor(msg.platform) || editorEl;
      await attachSingleFile(targetEditor, file, msg.platform);
      await sleep(i < orderedImages.length - 1 ? 500 : 350);
    }

    // Re-query editor in case attachment mounted a fresh editor wrapper
    const activeEditor = findChatEditor(msg.platform) || editorEl;
    if (msg.promptText) {
      fillPromptEditor(activeEditor, msg.promptText);
    }
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg || msg.type !== 'INJECT_TO_AI_CHAT') return false;

    handleInjectMessage(msg)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String((err && err.message) || err) }));

    return true;
  });
})();
