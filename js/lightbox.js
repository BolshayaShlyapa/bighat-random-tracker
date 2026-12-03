/**
 * BigHat RANDOM TRACKER - Fullscreen Image Lightbox & Inspector
 * Allows inspecting small DS2 shop icons with smooth zoom, pan, and download
 */
import { storage } from './storage.js';
import { confirmDialog } from './confirm-dialog.js';
import { subscribeLang, t } from './i18n.js';

class ImageLightbox {
  constructor() {
    this.currentContext = null; // { tab, cardId, slotId, imageSrc, title }
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.isDragging = false;
    this.startX = 0;
    this.startY = 0;

    this.modalEl = null;
    this.initModal();
  }

  initModal() {
    const el = document.createElement('div');
    el.id = 'bighat-lightbox-modal';
    el.className = 'bighat-modal lightbox-modal-hidden';
    el.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="lightbox-container">
        <!-- Lightbox Toolbar -->
        <div class="lightbox-toolbar">
          <div class="lightbox-title-section">
            <span class="lightbox-rune">&#128065;</span>
            <span class="lightbox-title" id="lightbox-title">${t('lightbox.titleDefault')}</span>
          </div>

          <div class="lightbox-actions">
            <button class="bighat-btn btn-sm btn-icon" id="lb-zoom-out">&#8722;</button>
            <span class="zoom-level" id="lb-zoom-level">100%</span>
            <button class="bighat-btn btn-sm btn-icon" id="lb-zoom-in">&#43;</button>
            <button class="bighat-btn btn-sm btn-secondary" id="lb-zoom-reset">1:1</button>
            <div class="toolbar-divider"></div>
            <button class="bighat-btn btn-sm btn-gold" id="lb-download">&#128190; ${t('common.download')}</button>
            <button class="bighat-btn btn-sm btn-danger" id="lb-delete">&#128465; ${t('common.delete')}</button>
            <button class="modal-close-btn lb-close-btn" aria-label="${t('common.close')}">&times;</button>
          </div>
        </div>

        <!-- Lightbox Viewport -->
        <div class="lightbox-viewport" id="lightbox-viewport">
          <img id="lightbox-image" src="" alt="${t('lightbox.imgAlt')}" draggable="false" />
        </div>

        <!-- Lightbox Hint -->
        <div class="lightbox-hint">
          <span id="lb-hint-text">${t('lightbox.hint')}</span>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    this.modalEl = el;

    this.imgEl = el.querySelector('#lightbox-image');
    this.viewportEl = el.querySelector('#lightbox-viewport');
    this.zoomLevelEl = el.querySelector('#lb-zoom-level');
    this.titleEl = el.querySelector('#lightbox-title');

    subscribeLang(() => {
      const dlBtn = this.modalEl.querySelector('#lb-download');
      const delBtn = this.modalEl.querySelector('#lb-delete');
      const closeBtn = this.modalEl.querySelector('.lb-close-btn');
      const hintEl = this.modalEl.querySelector('#lb-hint-text');
      if (dlBtn) dlBtn.innerHTML = `&#128190; ${t('common.download')}`;
      if (delBtn) delBtn.innerHTML = `&#128465; ${t('common.delete')}`;
      if (closeBtn) closeBtn.setAttribute('aria-label', t('common.close'));
      if (this.imgEl) this.imgEl.setAttribute('alt', t('lightbox.imgAlt'));
      if (hintEl) hintEl.innerHTML = t('lightbox.hint');
      if (!this.currentContext && this.titleEl) this.titleEl.textContent = t('lightbox.titleDefault');
    });

    // Controls
    el.querySelector('.lb-close-btn').addEventListener('click', () => this.close());
    el.querySelector('.modal-backdrop').addEventListener('click', () => this.close());

    el.querySelector('#lb-zoom-in').addEventListener('click', () => this.setZoom(this.zoom + 0.25));
    el.querySelector('#lb-zoom-out').addEventListener('click', () => this.setZoom(this.zoom - 0.25));
    el.querySelector('#lb-zoom-reset').addEventListener('click', () => this.resetTransform());

    el.querySelector('#lb-download').addEventListener('click', () => this.downloadImage());
    el.querySelector('#lb-delete').addEventListener('click', () => this.deleteImage());

    // Wheel zoom
    this.viewportEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.2 : -0.2;
      this.setZoom(this.zoom + delta);
    }, { passive: false });

    // Drag to pan
    this.viewportEl.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return; // left click only
      this.isDragging = true;
      this.startX = e.clientX - this.panX;
      this.startY = e.clientY - this.panY;
      this.viewportEl.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isDragging) return;
      this.panX = e.clientX - this.startX;
      this.panY = e.clientY - this.startY;
      this.applyTransform();
    });

    window.addEventListener('mouseup', () => {
      if (this.isDragging) {
        this.isDragging = false;
        this.viewportEl.style.cursor = 'grab';
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.modalEl.classList.contains('lightbox-modal-hidden')) {
        if (e.key === 'Escape') this.close();
        if (e.key === '+' || e.key === '=') this.setZoom(this.zoom + 0.25);
        if (e.key === '-') this.setZoom(this.zoom - 0.25);
        if (e.key === '0') this.resetTransform();
      }
    });
  }

  open({ tab, cardId, slotId, imageSrc, title }) {
    this.currentContext = { tab, cardId, slotId, imageSrc, title };
    this.imgEl.src = imageSrc;
    this.titleEl.textContent = title || t('lightbox.titleDefault');
    this.resetTransform();
    this.modalEl.classList.remove('lightbox-modal-hidden');
  }

  close() {
    this.modalEl.classList.add('lightbox-modal-hidden');
    this.imgEl.src = '';
    this.currentContext = null;
  }

  setZoom(newZoom) {
    this.zoom = Math.max(0.5, Math.min(4.0, newZoom));
    this.zoomLevelEl.textContent = `${Math.round(this.zoom * 100)}%`;
    this.applyTransform();
  }

  resetTransform() {
    this.zoom = 1;
    this.panX = 0;
    this.panY = 0;
    this.zoomLevelEl.textContent = '100%';
    this.applyTransform();
  }

  applyTransform() {
    this.imgEl.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
  }

  downloadImage() {
    if (!this.currentContext || !this.currentContext.imageSrc) return;
    const a = document.createElement('a');
    a.href = this.currentContext.imageSrc;
    const titleSlug = (this.currentContext.title || 'bighat_screenshot').toLowerCase().replace(/\s+/g, '_');
    a.download = `${titleSlug}_${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async deleteImage() {
    if (!this.currentContext) return;
    const isAssembly = this.currentContext.slotId === 'assembly';
    const ok = await confirmDialog.confirm({
      title: isAssembly ? t('card.clearAssemblyTitle') : t('card.deleteScreenTitle'),
      message: isAssembly ? t('lightbox.clearAssemblyMsg') : t('card.deleteScreenMsg'),
      confirmText: isAssembly ? t('common.clear') : t('common.delete'),
      cancelText: t('common.cancel'),
      icon: '🗑',
      isDanger: true
    });
    if (ok) {
      const { tab, cardId, slotId } = this.currentContext;
      if (isAssembly) {
        storage.clearAssembly(tab, cardId);
      } else {
        storage.removeSlotImage(tab, cardId, slotId);
      }
      this.close();
    }
  }
}

export const lightbox = new ImageLightbox();
