/**
 * BigHat RANDOM TRACKER - Dark Souls Themed In-App Confirmation Dialog
 * Replaces native browser confirm() with an authentic, styled in-app modal.
 */

import { t } from './i18n.js';

class ConfirmDialogService {
  constructor() {
    this.modalEl = null;
    this.currentResolve = null;
    this.initialized = false;
  }

  init() {
    if (this.initialized) return;
    this.modalEl = document.getElementById('confirm-modal');
    if (!this.modalEl) return;

    // Close on backdrop click
    const backdrop = this.modalEl.querySelector('.modal-backdrop');
    if (backdrop) {
      backdrop.addEventListener('click', () => this.resolve(false));
    }

    // Close on X button
    const closeBtn = this.modalEl.querySelector('#btn-close-confirm-x');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => this.resolve(false));
    }

    // Cancel button
    const cancelBtn = this.modalEl.querySelector('#confirm-btn-cancel');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => this.resolve(false));
    }

    // Confirm button
    const confirmBtn = this.modalEl.querySelector('#confirm-btn-ok');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', () => this.resolve(true));
    }

    // Keyboard support: Escape cancels, Enter confirms
    window.addEventListener('keydown', (e) => {
      if (!this.isOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this.resolve(false);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        this.resolve(true);
      }
    }, { capture: true });

    this.initialized = true;
  }

  isOpen() {
    return this.modalEl && !this.modalEl.classList.contains('modal-hidden');
  }

  resolve(value) {
    if (this.currentResolve) {
      const fn = this.currentResolve;
      this.currentResolve = null;
      this.close();
      fn(value);
    }
  }

  close() {
    if (this.modalEl) {
      this.modalEl.classList.add('modal-hidden');
    }
  }

  /**
   * Show confirmation modal
   * @param {Object} options
   * @param {string} options.title Modal title (e.g. "НОВЫЙ ЗАБЕГ")
   * @param {string} options.message Main question (e.g. "Вы уверены?")
   * @param {string} [options.details] Subtext details
   * @param {string} [options.confirmText="Подтвердить"] Confirm button text
   * @param {string} [options.cancelText="Отмена"] Cancel button text
   * @param {string} [options.icon="💀"] Icon rune
   * @param {boolean} [options.isDanger=true] Danger theme styling
   * @returns {Promise<boolean>}
   */
  confirm({
    title = t('confirm.defaultTitle'),
    message = t('confirm.defaultMessage'),
    details = '',
    confirmText = t('common.confirm'),
    cancelText = t('common.cancel'),
    icon = '💀',
    isDanger = true
  } = {}) {
    if (!this.initialized) {
      this.init();
    }

    if (!this.modalEl) {
      // Fallback if DOM element is missing
      const promptText = details ? `${message}\n\n${details}` : message;
      return Promise.resolve(window.confirm(`${title}\n\n${promptText}`));
    }

    const titleEl = this.modalEl.querySelector('#confirm-modal-title');
    const iconEl = this.modalEl.querySelector('#confirm-modal-rune');
    const msgEl = this.modalEl.querySelector('#confirm-modal-message');
    const detailsEl = this.modalEl.querySelector('#confirm-modal-details');
    const confirmBtn = this.modalEl.querySelector('#confirm-btn-ok');
    const cancelBtn = this.modalEl.querySelector('#confirm-btn-cancel');
    const windowEl = this.modalEl.querySelector('.confirm-modal-window');

    if (titleEl) titleEl.textContent = title;
    if (iconEl) {
      iconEl.style.color = isDanger ? 'var(--status-danger)' : 'var(--gold-primary)';
      iconEl.innerHTML = isDanger
        ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`
        : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m9 12 2 2 4-4"></path></svg>`;
    }
    if (msgEl) msgEl.textContent = message;

    if (detailsEl) {
      if (details) {
        detailsEl.textContent = details;
        detailsEl.style.display = 'block';
      } else {
        detailsEl.style.display = 'none';
      }
    }

    if (confirmBtn) {
      confirmBtn.textContent = confirmText;
      if (isDanger) {
        confirmBtn.className = 'bighat-btn btn-danger btn-confirm-action';
      } else {
        confirmBtn.className = 'bighat-btn btn-gold btn-confirm-action';
      }
    }

    if (cancelBtn) {
      cancelBtn.textContent = cancelText;
    }

    if (windowEl) {
      if (isDanger) {
        windowEl.classList.add('confirm-danger-border');
      } else {
        windowEl.classList.remove('confirm-danger-border');
      }
    }

    this.modalEl.classList.remove('modal-hidden');

    return new Promise((resolve) => {
      this.currentResolve = resolve;
      // Focus cancel button cleanly without delayed scroll jump
      requestAnimationFrame(() => {
        if (cancelBtn) cancelBtn.focus({ preventScroll: true });
      });
    });
  }
}

export const confirmDialog = new ConfirmDialogService();
