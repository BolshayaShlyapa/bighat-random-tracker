/**
 * BigHat RANDOM TRACKER - Tag Quick Dropdown Component
 * High-speed inline tag dropdown with instant input autofocus and live search
 */
import { PRESET_TAGS } from './mock-data.js';
import { storage } from './storage.js';
import { getTagDisplay, subscribeLang, t } from './i18n.js';

class TagPicker {
  constructor() {
    this.currentContext = null; // { tab, cardId, triggerElement }
    this.dropdownEl = null;
    this.inputEl = null;
    this.clearBtnEl = null;
    this.listEl = null;
    this.focusedIndex = -1;
    this.currentItems = []; // Array of { type: 'custom'|'preset', tag?, text }

    this.initDropdown();
  }

  initDropdown() {
    const existing = document.getElementById('tag-quick-dropdown');
    if (existing) existing.remove();

    const el = document.createElement('div');
    el.id = 'tag-quick-dropdown';
    el.className = 'tag-quick-dropdown tag-dropdown-hidden';
    el.innerHTML = `
      <div class="tag-quick-header">
        <div class="tag-quick-input-wrapper">
          <input 
            type="text" 
            id="tag-quick-input" 
            class="tag-quick-input" 
            placeholder="${t('tagPicker.placeholder')}" 
            autocomplete="off" 
            spellcheck="false"
          />
          <button type="button" id="tag-quick-clear-btn" class="tag-quick-clear-btn" style="display:none">&times;</button>
        </div>
      </div>
      <div class="tag-quick-list" id="tag-quick-list">
        <!-- Rendered dynamically -->
      </div>
    `;

    document.body.appendChild(el);
    this.dropdownEl = el;
    this.inputEl = el.querySelector('#tag-quick-input');
    this.clearBtnEl = el.querySelector('#tag-quick-clear-btn');
    this.listEl = el.querySelector('#tag-quick-list');

    // Live filter on typing
    this.inputEl.addEventListener('input', () => {
      const q = this.inputEl.value;
      this.clearBtnEl.style.display = q.trim() ? 'block' : 'none';
      this.focusedIndex = -1;
      this.renderList(q);
    });

    // Clear button
    this.clearBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.inputEl.value = '';
      this.clearBtnEl.style.display = 'none';
      this.focusedIndex = -1;
      this.renderList('');
      this.inputEl.focus();
    });

    // Keyboard navigation (Enter, ArrowDown, ArrowUp, Escape)
    this.inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.moveFocus(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.moveFocus(-1);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.commitSelection();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });

    // Close on click outside
    document.addEventListener('pointerdown', (e) => {
      if (!this.isOpen()) return;
      if (this.dropdownEl.contains(e.target)) return;
      if (this.currentContext && this.currentContext.triggerElement && this.currentContext.triggerElement.contains(e.target)) return;
      this.close();
    });

    // Close on window resize or escape
    window.addEventListener('resize', () => {
      if (this.isOpen()) this.close();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen()) {
        this.close();
      }
    });

    this.bindScrollLock();
    subscribeLang(() => {
      if (this.inputEl) this.inputEl.placeholder = t('tagPicker.placeholder');
      if (this.isOpen()) this.renderList(this.inputEl?.value || '');
    });
  }

  bindScrollLock() {
    this.handleWheel = (e) => {
      if (!this.isOpen()) return;

      // If wheeling inside the dropdown or its list:
      if (this.dropdownEl && this.dropdownEl.contains(e.target)) {
        if (this.listEl) {
          this.listEl.scrollTop += e.deltaY;
        }
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Wheeling anywhere outside the dropdown while it's open:
      // Completely block background page from scrolling!
      e.preventDefault();
      e.stopPropagation();
    };

    this.handleTouchMove = (e) => {
      if (!this.isOpen()) return;
      if (this.dropdownEl && this.dropdownEl.contains(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
    };

    this.handleScroll = () => {
      if (this.isOpen() && typeof this.lockedScrollY === 'number') {
        window.scrollTo(window.scrollX, this.lockedScrollY);
      }
    };

    window.addEventListener('wheel', this.handleWheel, { passive: false, capture: true });
    window.addEventListener('touchmove', this.handleTouchMove, { passive: false, capture: true });
    window.addEventListener('scroll', this.handleScroll, { passive: false, capture: true });
  }

  isOpen() {
    return this.dropdownEl && !this.dropdownEl.classList.contains('tag-dropdown-hidden');
  }

  open(tab, cardId, triggerElement) {
    // If clicking same button that's already open, toggle it closed
    if (this.isOpen() && this.currentContext && this.currentContext.cardId === cardId && this.currentContext.triggerElement === triggerElement) {
      this.close();
      return;
    }

    this.currentContext = { tab, cardId, triggerElement };
    this.lockedScrollY = window.scrollY;
    this.inputEl.value = '';
    this.clearBtnEl.style.display = 'none';
    this.focusedIndex = -1;

    this.renderList('');
    this.dropdownEl.classList.remove('tag-dropdown-hidden');
    this.positionDropdown(triggerElement);

    // Immediate autofocus without requiring another click
    this.inputEl.focus();
    requestAnimationFrame(() => {
      if (this.inputEl) this.inputEl.focus();
    });
  }

  close() {
    if (!this.dropdownEl) return;
    this.dropdownEl.classList.add('tag-dropdown-hidden');
    this.currentContext = null;
    this.focusedIndex = -1;
    this.currentItems = [];
    this.lockedScrollY = null;
  }

  positionDropdown(triggerElement) {
    if (!triggerElement) return;

    // Read current UI zoom scale (e.g. 1.0, 1.25, 1.5, 2.0)
    const zoom = parseFloat(document.documentElement.style.zoom) || parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const rect = triggerElement.getBoundingClientRect();

    // Convert client coordinates from screen pixels to unzoomed CSS coordinates
    const btnLeft = rect.left / zoom;
    const btnTop = rect.top / zoom;
    const btnBottom = rect.bottom / zoom;

    const viewportW = window.innerWidth / zoom;
    const viewportH = window.innerHeight / zoom;

    const dropdownWidth = 330;
    const actualHeight = this.dropdownEl.offsetHeight || 300;

    // Calculate left: align with trigger button, ensure it fits in screen
    let left = btnLeft;
    if (left + dropdownWidth > viewportW - 12) {
      left = viewportW - dropdownWidth - 12;
    }
    if (left < 12) left = 12;

    // Calculate top: prefer below, flip above if not enough space
    const spaceBelow = viewportH - btnBottom;
    const spaceAbove = btnTop;
    let top;

    // Prefer opening below unless button is very close to bottom edge and more space exists above
    const shouldOpenBelow = spaceBelow >= 200 || spaceBelow >= spaceAbove;

    if (shouldOpenBelow) {
      this.dropdownEl.classList.remove('open-upwards');
      const maxListH = Math.max(120, Math.min(260, Math.floor(spaceBelow - 70)));
      this.listEl.style.maxHeight = `${maxListH}px`;
      top = btnBottom + 6;
    } else {
      this.dropdownEl.classList.add('open-upwards');
      const maxListH = Math.max(120, Math.min(260, Math.floor(spaceAbove - 70)));
      this.listEl.style.maxHeight = `${maxListH}px`;
      const actualHeight = this.dropdownEl.offsetHeight || 260;
      top = Math.max(12, btnTop - actualHeight - 6);
    }

    this.dropdownEl.style.left = `${Math.round(left)}px`;
    this.dropdownEl.style.top = `${Math.round(top)}px`;
  }

  getAvailablePresets() {
    const tab = this.currentContext?.tab;
    if (tab === 'merchants') {
      return PRESET_TAGS.filter(tag => tag.id !== 'silny_vrag');
    }
    return PRESET_TAGS;
  }

  renderList(query) {
    if (!this.currentContext) return;
    const { tab, cardId } = this.currentContext;
    const card = storage.getCard(tab, cardId);
    const activeTags = new Set(card ? card.tags || [] : []);

    const q = (query || '').trim().toLowerCase();
    this.listEl.innerHTML = '';
    this.currentItems = [];

    // 1. If user typed text, offer custom tag option at top
    if (q) {
      this.currentItems.push({
        type: 'custom',
        text: query.trim()
      });
    }

    // 2. Filter proposed preset tags (match both EN and RU names/hints)
    const availablePresets = this.getAvailablePresets();
    let matchingPresets = availablePresets.slice();
    if (q) {
      matchingPresets = availablePresets.filter(tag => {
        const disp = getTagDisplay(tag);
        return disp.searchText.toLowerCase().includes(q);
      });

      // Sort matching presets: items starting with query first, then containing
      matchingPresets.sort((a, b) => {
        const aStarts = getTagDisplay(a).name.toLowerCase().startsWith(q);
        const bStarts = getTagDisplay(b).name.toLowerCase().startsWith(q);
        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return 0;
      });
    }

    matchingPresets.forEach(tag => {
      this.currentItems.push({
        type: 'preset',
        tag: tag
      });
    });

    if (this.currentItems.length === 0) {
      this.listEl.innerHTML = `
        <div class="tag-quick-empty">${t('tagPicker.empty')}</div>
      `;
      return;
    }

    // Default focus:
    // If user typed something and there is an exact preset name match, default focus to that matching preset.
    // Otherwise, default focus to custom tag action at index 0.
    if (q) {
      const exactPresetIdx = this.currentItems.findIndex(it => it.type === 'preset' && (
        getTagDisplay(it.tag).name.toLowerCase() === q ||
        it.tag.name.toLowerCase() === q
      ));
      this.focusedIndex = exactPresetIdx !== -1 ? exactPresetIdx : 0;
    } else {
      this.focusedIndex = -1;
    }

    // Build DOM
    this.currentItems.forEach((item, idx) => {
      if (item.type === 'custom') {
        const row = document.createElement('div');
        row.className = `tag-quick-custom-action ${this.focusedIndex === idx ? 'is-focused' : ''}`;
        row.dataset.itemIndex = idx;
        row.innerHTML = `
          <span class="tag-quick-custom-icon" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <line x1="8" y1="3" x2="8" y2="13"></line>
              <line x1="3" y1="8" x2="13" y2="8"></line>
            </svg>
          </span>
          <span class="tag-quick-custom-label">${t('tagPicker.createCustom', { text: this.escapeHtml(item.text) })}</span>
          <span class="tag-quick-enter-hint">Enter</span>
        `;
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          this.saveCustomTag(item.text);
        });
        row.addEventListener('mouseenter', () => {
          this.setFocusedIndex(idx);
        });
        this.listEl.appendChild(row);
      } else {
        const tag = item.tag;
        const disp = getTagDisplay(tag);
        const isSelected = activeTags.has(tag.id);

        const row = document.createElement('div');
        row.className = `tag-quick-item ${isSelected ? 'is-active-on-card' : ''} ${this.focusedIndex === idx ? 'is-focused' : ''}`;
        row.dataset.itemIndex = idx;
        row.innerHTML = `
          <img src="${tag.icon}" alt="${this.escapeHtml(disp.name)}" class="tag-quick-item-img" />
          <div class="tag-quick-item-info">
            <span class="tag-quick-item-name">${this.escapeHtml(disp.name)}</span>
            ${disp.hint ? `<span class="tag-quick-item-hint">${this.escapeHtml(disp.hint)}</span>` : ''}
          </div>
          <span class="tag-quick-item-status">${isSelected ? '✓' : '+'}</span>
        `;
        row.addEventListener('click', (e) => {
          e.stopPropagation();
          this.togglePresetTag(tag.id, isSelected);
        });
        row.addEventListener('mouseenter', () => {
          this.setFocusedIndex(idx);
        });
        this.listEl.appendChild(row);
      }
    });

    this.scrollFocusedIntoView();
  }

  setFocusedIndex(index) {
    this.focusedIndex = index;
    const children = this.listEl.children;
    for (let i = 0; i < children.length; i++) {
      if (i === index) {
        children[i].classList.add('is-focused');
      } else {
        children[i].classList.remove('is-focused');
      }
    }
  }

  moveFocus(delta) {
    if (this.currentItems.length === 0) return;
    let next = this.focusedIndex + delta;
    if (next < 0) next = this.currentItems.length - 1;
    if (next >= this.currentItems.length) next = 0;
    this.setFocusedIndex(next);
    this.scrollFocusedIntoView();
  }

  scrollFocusedIntoView() {
    if (this.focusedIndex < 0) return;
    const itemEl = this.listEl.children[this.focusedIndex];
    if (itemEl) {
      itemEl.scrollIntoView({ block: 'nearest' });
    }
  }

  commitSelection() {
    if (this.currentItems.length === 0) return;

    // If an item is focused
    if (this.focusedIndex >= 0 && this.focusedIndex < this.currentItems.length) {
      const item = this.currentItems[this.focusedIndex];
      if (item.type === 'custom') {
        this.saveCustomTag(item.text);
      } else {
        const { tab, cardId } = this.currentContext || {};
        const card = storage.getCard(tab, cardId);
        const isSelected = card && (card.tags || []).includes(item.tag.id);
        this.togglePresetTag(item.tag.id, isSelected);
      }
      return;
    }

    // If nothing was explicitly focused but input has text
    const text = this.inputEl.value.trim();
    if (text) {
      // Check if exact match with a preset tag name
      const exactPreset = this.getAvailablePresets().find(tag =>
        getTagDisplay(tag).name.toLowerCase() === text.toLowerCase() ||
        tag.name.toLowerCase() === text.toLowerCase()
      );
      if (exactPreset) {
        const { tab, cardId } = this.currentContext || {};
        const card = storage.getCard(tab, cardId);
        const isSelected = card && (card.tags || []).includes(exactPreset.id);
        this.togglePresetTag(exactPreset.id, isSelected);
      } else {
        this.saveCustomTag(text);
      }
    }
  }

  saveCustomTag(text) {
    const val = (text || '').trim();
    if (!val || !this.currentContext) return;
    const { tab, cardId } = this.currentContext;

    // Use custom: prefix to preserve case and formatting
    const tagId = `custom:${val}`;
    storage.addTag(tab, cardId, tagId);
    this.close();
  }

  togglePresetTag(tagId, currentlySelected) {
    if (!this.currentContext) return;
    const { tab, cardId } = this.currentContext;

    if (currentlySelected) {
      storage.removeTag(tab, cardId, tagId);
    } else {
      storage.addTag(tab, cardId, tagId);
    }
    this.close();
  }

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}

export const tagPicker = new TagPicker();
