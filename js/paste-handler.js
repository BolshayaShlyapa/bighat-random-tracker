/**
 * BigHat RANDOM TRACKER - Paste & Image Upload Handler
 * Handles Win+Shift+S -> Ctrl+V clipboard paste, drag & drop, file upload & optimization
 */
import { storage } from './storage.js';

class PasteHandler {
  constructor() {
    this.activeTarget = null; // { tab, cardId, slotId }
    this.initGlobalListeners();
  }

  // Set currently selected card and slot for paste
  setActiveTarget(tab, cardId, slotId, element) {
    // Remove active styling from previously selected slots and assembly targets
    this.clearActiveTarget();

    this.activeTarget = { tab, cardId, slotId, isAssembly: false };

    if (element) {
      element.classList.add('slot-active-target');
      const hint = element.querySelector('.slot-paste-hint');
      if (hint) hint.innerHTML = '⚡ Слот выбран: нажмите <span class="kbd-badge">Ctrl + V</span> для вставки (или <span class="kbd-badge">Esc</span> для отмены)';
    }
  }

  // Set currently selected assembly container for rapid sequential paste
  setActiveAssemblyTarget(tab, cardId, element) {
    this.clearActiveTarget();

    this.activeTarget = { tab, cardId, isAssembly: true };

    if (element) {
      element.classList.add('assembly-active-target');
      const hint = element.querySelector('.assembly-paste-zone-sub');
      if (hint) {
        hint.innerHTML = '⚡ Режим сборки активен: нажмите <span class="kbd-badge">Ctrl + V</span> для вставки следующей вкладки ниже (или <span class="kbd-badge">Esc</span> для отмены)';
      }
    }
  }

  clearActiveTarget() {
    this.activeTarget = null;
    document.querySelectorAll('.slot-active-target:not(.instruction-demo-slot)').forEach(el => {
      el.classList.remove('slot-active-target');
      const hint = el.querySelector('.slot-paste-hint');
      if (hint) hint.innerHTML = 'Нажмите для выбора этого слота, а затем <span class="kbd-badge">Ctrl + V</span>';
    });
    document.querySelectorAll('.assembly-active-target').forEach(el => {
      el.classList.remove('assembly-active-target');
      const hint = el.querySelector('.assembly-paste-zone-sub');
      if (hint) hint.innerHTML = 'Нажмите сюда для активации вставки или перетащите файл';
    });
  }

  initGlobalListeners() {
    // Global Paste Event Listener
    window.addEventListener('paste', async (e) => {
      // IF NO SLOT/ASSEMBLY IS SELECTED, DO NOTHING!
      if (!this.activeTarget) {
        return;
      }

      // If user is typing in a regular text input/search, don't hijack unless image is in clipboard
      const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
      const isInput = activeTag === 'input' || activeTag === 'textarea';

      const items = e.clipboardData && e.clipboardData.items;
      if (!items) return;

      let imageFile = null;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          imageFile = items[i].getAsFile();
          break;
        }
      }

      if (!imageFile) {
        return;
      }

      // We have an image in clipboard and an active target selected!
      e.preventDefault();

      const target = this.activeTarget;
      try {
        const optimizedDataUrl = await this.optimizeImage(imageFile);
        const card = storage.getCard(target.tab, target.cardId);
        const targetName = card ? card.name : 'Карточка';

        if (target.isAssembly) {
          // Sequential shop tab assembly: automatically places on level below!
          storage.addAssemblyBlock(target.tab, target.cardId, optimizedDataUrl);
          const updatedCard = storage.getCard(target.tab, target.cardId);
          const count = updatedCard && updatedCard.assemblyBlocks ? updatedCard.assemblyBlocks.length : 1;
          this.showToast(`🔥 Вкладка ${count} добавлена в сборку: ${targetName}`, 'success');
          this.playSoulAudio();

          // Retain active target so user can immediately paste subsequent tabs below!
          setTimeout(() => {
            const container = document.querySelector(`.assembly-canvas-container[data-card-id="${target.cardId}"]`);
            if (container) {
              const pasteZone = container.querySelector('.assembly-paste-zone');
              this.setActiveAssemblyTarget(target.tab, target.cardId, pasteZone || container);
            }
          }, 40);
          return;
        }

        storage.setSlotImage(target.tab, target.cardId, target.slotId, optimizedDataUrl);
        this.clearActiveTarget();
        this.showToast(`🔥 Скриншот сохранён в: ${targetName}`, 'success');
        this.playSoulAudio();
      } catch (err) {
        console.error('Failed to process image:', err);
        this.showToast('❌ Ошибка обработки изображения', 'error');
      }
    });

    // Pressing Esc key clears slot activation
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeTarget) {
        this.clearActiveTarget();
      }
    });

    // Clicking outside clears active target selection
    document.addEventListener('click', (e) => {
      if (this.activeTarget && 
          !e.target.closest('.screenshot-slot') && 
          !e.target.closest('.assembly-canvas-container') && 
          !e.target.closest('.btn-toggle-assembly-mode') &&
          !e.target.closest('.modal-window')) {
        this.clearActiveTarget();
      }
    });
  }

  // Find first empty slot in currently active tab's first visible card
  findBestSlotTarget() {
    const activeTabButton = document.querySelector('.tab-button.active');
    const tab = activeTabButton ? activeTabButton.dataset.tab : 'merchants';
    
    // Look for currently focused or first card in container
    const activeTabContainer = document.getElementById(`${tab}-container`);
    if (!activeTabContainer) return null;

    const visibleCards = activeTabContainer.querySelectorAll('.tracker-card:not([style*="display: none"])');
    if (visibleCards.length === 0) return null;

    for (const cardEl of visibleCards) {
      const cardId = cardEl.dataset.cardId;
      // Find empty slot
      const emptySlotEl = cardEl.querySelector('.screenshot-slot.is-empty');
      if (emptySlotEl) {
        return { tab, cardId, slotId: emptySlotEl.dataset.slotId };
      }
    }

    // If all full, use first slot of first card
    const firstCard = visibleCards[0];
    const firstSlot = firstCard.querySelector('.screenshot-slot');
    if (firstCard && firstSlot) {
      return { tab, cardId: firstCard.dataset.cardId, slotId: firstSlot.dataset.slotId };
    }

    return null;
  }

  // Handle Drag & Drop on a specific slot element
  attachDragAndDrop(slotElement, tab, cardId, slotId) {
    slotElement.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      slotElement.classList.add('drag-over');
    });

    slotElement.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      slotElement.classList.remove('drag-over');
    });

    slotElement.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      slotElement.classList.remove('drag-over');

      const files = e.dataTransfer.files;
      if (files && files.length > 0 && files[0].type.startsWith('image/')) {
        try {
          const optimized = await this.optimizeImage(files[0]);
          storage.setSlotImage(tab, cardId, slotId, optimized);
          const card = storage.getCard(tab, cardId);
          this.showToast(`🔥 Скриншот добавлен: ${card ? card.name : ''}`, 'success');
          this.playSoulAudio();
        } catch (err) {
          console.error(err);
          this.showToast('Ошибка при загрузке изображения', 'error');
        }
      }
    });
  }

  // Handle Drag & Drop on assembly canvas container or drop zone
  attachAssemblyDragAndDrop(element, tab, cardId) {
    if (!element) return;

    element.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      element.classList.add('drag-over');
    });

    element.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      element.classList.remove('drag-over');
    });

    element.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      element.classList.remove('drag-over');

      const files = Array.from(e.dataTransfer.files || []).filter(f => f.type.startsWith('image/'));
      if (files.length > 0) {
        let addedCount = 0;
        for (const f of files) {
          try {
            const optimized = await this.optimizeImage(f);
            storage.addAssemblyBlock(tab, cardId, optimized);
            addedCount++;
          } catch (err) {
            console.error('Failed to add dropped file to assembly:', err);
          }
        }
        if (addedCount > 0) {
          const card = storage.getCard(tab, cardId);
          this.showToast(`🔥 Добавлено в сборку: ${addedCount} вкладок (${card ? card.name : ''})`, 'success');
          this.playSoulAudio();
        }
      }
    });
  }

  // Open native file selector for assembly mode (allows multi-select)
  selectFilesForAssembly(tab, cardId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = true;
    input.onchange = async (e) => {
      const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
      if (files.length > 0) {
        let addedCount = 0;
        for (const file of files) {
          try {
            const optimized = await this.optimizeImage(file);
            storage.addAssemblyBlock(tab, cardId, optimized);
            addedCount++;
          } catch (err) {
            console.error('Failed to add chosen file to assembly:', err);
          }
        }
        if (addedCount > 0) {
          const card = storage.getCard(tab, cardId);
          this.showToast(`🔥 Добавлено в сборку: ${addedCount} вкладок (${card ? card.name : ''})`, 'success');
          this.playSoulAudio();
        }
      }
    };
    input.click();
  }

  // Open native file selector for a slot
  selectFileForSlot(tab, cardId, slotId) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) {
        try {
          const optimized = await this.optimizeImage(file);
          storage.setSlotImage(tab, cardId, slotId, optimized);
          this.showToast('🔥 Скриншот загружен', 'success');
          this.playSoulAudio();
        } catch (err) {
          this.showToast('Ошибка загрузки файла', 'error');
        }
      }
    };
    input.click();
  }

  // Downscale and compress image to fit LocalStorage smoothly without sacrificing readable DS2 text
  optimizeImage(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (readerEvent) => {
        const img = new Image();
        img.onload = () => {
          const maxDimension = 1440; // High resolution enough for tiny DS2 icons
          let width = img.width;
          let height = img.height;

          if (width > maxDimension || height > maxDimension) {
            if (width > height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, width, height);

          // WebP provides optimal fidelity with minimal byte size for Dark Souls 2 screenshots
          let dataUrl = canvas.toDataURL('image/webp', 0.82);
          if (!dataUrl || !dataUrl.startsWith('data:image/webp')) {
            dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          }
          resolve(dataUrl);
        };
        img.onerror = reject;
        img.src = readerEvent.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // Visual Toast Notification System
  showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `tracker-toast toast-${type}`;
    toast.innerHTML = `
      <span class="toast-icon">${type === 'success' ? '🔥' : type === 'warning' ? '⚠️' : '⚔️'}</span>
      <span class="toast-msg">${message}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 3200);
  }

  // Web Audio API dark fantasy bonfire / soul chime sound
  playSoulAudio() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880.00, ctx.currentTime + 0.15); // A5
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.35); // D6
      
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      // Audio might be muted or not allowed prior to interaction
    }
  }
}

export const pasteHandler = new PasteHandler();
