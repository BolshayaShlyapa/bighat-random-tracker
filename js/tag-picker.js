/**
 * BigHat RANDOM TRACKER - Tag Picker Component
 * Interactive category-based popup menu matching wireframe 1 & 3
 */
import { TAG_CATEGORIES } from './mock-data.js';
import { storage } from './storage.js';

class TagPicker {
  constructor() {
    this.currentContext = null; // { tab, cardId, triggerElement }
    this.modalEl = null;
    this.initModal();
  }

  initModal() {
    // Create Tag Picker Modal DOM element
    const el = document.createElement('div');
    el.id = 'tag-picker-modal';
    el.className = 'bighat-modal tag-modal-hidden';
    el.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-window tag-picker-window">
        <div class="modal-header">
          <div class="modal-title-group">
            <span class="modal-rune">&#10022;</span>
            <h3 class="modal-title">ДОБАВИТЬ ТЕГИ К КАРТОЧКЕ</h3>
          </div>
          <button class="modal-close-btn" title="Закрыть">&times;</button>
        </div>

        <div class="tag-search-bar">
          <span class="search-icon">&#128269;</span>
          <input type="text" id="tag-filter-input" placeholder="Поиск тега (меч, титанит, кольцо, уголь...)" autocomplete="off">
          <button id="tag-filter-clear" class="btn-clear" style="display:none">&times;</button>
        </div>

        <div class="tag-categories-grid" id="tag-categories-container">
          <!-- Dynamically populated category columns -->
        </div>

        <div class="modal-footer custom-tag-footer">
          <div class="custom-tag-group">
            <span class="custom-tag-label">+ Свой тег:</span>
            <input type="text" id="custom-tag-input" placeholder="Введите название..." maxlength="25">
            <button id="add-custom-tag-btn" class="bighat-btn btn-sm btn-gold">Добавить</button>
          </div>
          <button class="bighat-btn btn-sm btn-secondary modal-done-btn">Готово</button>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    this.modalEl = el;

    // Event listeners
    el.querySelector('.modal-backdrop').addEventListener('click', () => this.close());
    el.querySelector('.modal-close-btn').addEventListener('click', () => this.close());
    el.querySelector('.modal-done-btn').addEventListener('click', () => this.close());

    const filterInput = el.querySelector('#tag-filter-input');
    const clearBtn = el.querySelector('#tag-filter-clear');
    filterInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      clearBtn.style.display = q ? 'block' : 'none';
      this.filterTags(q);
    });

    clearBtn.addEventListener('click', () => {
      filterInput.value = '';
      clearBtn.style.display = 'none';
      this.filterTags('');
      filterInput.focus();
    });

    // Custom tag button
    const customInput = el.querySelector('#custom-tag-input');
    const customBtn = el.querySelector('#add-custom-tag-btn');
    const handleAddCustom = () => {
      const val = customInput.value.trim();
      if (!val || !this.currentContext) return;
      const tagId = `custom_${val.toLowerCase().replace(/\s+/g, '_')}`;
      storage.addTag(this.currentContext.tab, this.currentContext.cardId, tagId);
      customInput.value = '';
      this.renderCategories();
    };

    customBtn.addEventListener('click', handleAddCustom);
    customInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleAddCustom();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modalEl.classList.contains('tag-modal-hidden')) {
        this.close();
      }
    });
  }

  open(tab, cardId, triggerElement) {
    this.currentContext = { tab, cardId, triggerElement };
    const card = storage.getCard(tab, cardId);
    if (!card) return;

    this.modalEl.querySelector('.modal-title').textContent = `ТЕГИ: ${card.name.toUpperCase()}`;
    const filterInput = this.modalEl.querySelector('#tag-filter-input');
    filterInput.value = '';
    this.modalEl.querySelector('#tag-filter-clear').style.display = 'none';

    this.renderCategories();
    this.modalEl.classList.remove('tag-modal-hidden');
    filterInput.focus();
  }

  close() {
    this.modalEl.classList.add('tag-modal-hidden');
    this.currentContext = null;
  }

  renderCategories() {
    if (!this.currentContext) return;
    const { tab, cardId } = this.currentContext;
    const card = storage.getCard(tab, cardId);
    const activeTags = new Set(card ? card.tags || [] : []);

    const container = this.modalEl.querySelector('#tag-categories-container');
    container.innerHTML = '';

    TAG_CATEGORIES.forEach(cat => {
      const col = document.createElement('div');
      col.className = 'tag-category-column';
      col.dataset.category = cat.id;

      col.innerHTML = `
        <div class="category-header">
          <span class="cat-icon">${cat.icon}</span>
          <span class="cat-name">${cat.name}</span>
        </div>
        <div class="category-tags-list">
          ${cat.tags.map(tag => {
            const isSelected = activeTags.has(tag.id);
            return `
              <button type="button" class="tag-chip-select ${isSelected ? 'is-selected' : ''}" data-tag-id="${tag.id}">
                <span class="tag-chip-icon">${tag.icon}</span>
                <span class="tag-chip-name">${tag.name}</span>
                <span class="tag-chip-status">${isSelected ? '✓' : '+'}</span>
              </button>
            `;
          }).join('')}
        </div>
      `;

      // Attach click events to tags
      col.querySelectorAll('.tag-chip-select').forEach(btn => {
        btn.addEventListener('click', () => {
          const tagId = btn.dataset.tagId;
          if (activeTags.has(tagId)) {
            storage.removeTag(tab, cardId, tagId);
            activeTags.delete(tagId);
            btn.classList.remove('is-selected');
            btn.querySelector('.tag-chip-status').textContent = '+';
          } else {
            storage.addTag(tab, cardId, tagId);
            activeTags.add(tagId);
            btn.classList.add('is-selected');
            btn.querySelector('.tag-chip-status').textContent = '✓';
          }
        });
      });

      container.appendChild(col);
    });
  }

  filterTags(query) {
    const container = this.modalEl.querySelector('#tag-categories-container');
    const cols = container.querySelectorAll('.tag-category-column');

    cols.forEach(col => {
      let anyMatchInCol = false;
      const buttons = col.querySelectorAll('.tag-chip-select');
      buttons.forEach(btn => {
        const text = btn.textContent.toLowerCase();
        if (!query || text.includes(query)) {
          btn.style.display = 'flex';
          anyMatchInCol = true;
        } else {
          btn.style.display = 'none';
        }
      });
      col.style.display = anyMatchInCol ? 'flex' : 'none';
    });
  }
}

export const tagPicker = new TagPicker();
