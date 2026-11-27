/**
 * BigHat RANDOM TRACKER - Boss Selector Modal
 * Used in Boss Arenas tab (wireframe 2) to track randomized boss spawns
 */
import { DS2_BOSSES, renderResistancesHtml } from './mock-data.js';
import { storage } from './storage.js';

class BossPicker {
  constructor() {
    this.currentCardId = null;
    this.modalEl = null;
    this.initModal();
  }

  initModal() {
    const el = document.createElement('div');
    el.id = 'boss-picker-modal';
    el.className = 'bighat-modal boss-modal-hidden';
    el.innerHTML = `
      <div class="modal-backdrop"></div>
      <div class="modal-window boss-picker-window">
        <div class="modal-header">
          <div class="modal-title-group">
            <span class="modal-rune" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"></polyline>
                <line x1="13" y1="19" x2="19" y2="13"></line>
                <line x1="16" y1="16" x2="20" y2="20"></line>
                <line x1="19" y1="21" x2="21" y2="19"></line>
                <polyline points="14.5 6.5 18 3 21 3 21 6 17.5 9.5"></polyline>
                <line x1="5" y1="14" x2="9" y2="18"></line>
                <line x1="7" y1="17" x2="4" y2="20"></line>
                <line x1="3" y1="19" x2="5" y2="21"></line>
              </svg>
            </span>
            <h3 class="modal-title">Выберите заспавнившегося босса</h3>
          </div>
          <button class="modal-close-btn" aria-label="Закрыть">&times;</button>
        </div>

        <div class="boss-search-bar">
          <span class="search-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </span>
          <input type="text" id="boss-filter-input" placeholder="Поиск босса (Дымный, Преследователь, Грешница...)" autocomplete="off">
          <button id="boss-filter-clear" class="btn-clear" style="display:none">&times;</button>
        </div>

        <div class="boss-grid" id="boss-grid-container">
          <!-- Boss items dynamically inserted -->
        </div>

        <div class="modal-footer">
          <button type="button" class="bighat-btn btn-sm btn-outline-danger btn-reset-spawned-choice" id="btn-reset-boss-choice" style="display:none; margin-right:auto;">Оставить не исследованной</button>
          <button class="bighat-btn btn-sm btn-secondary modal-close-action">Отмена</button>
        </div>
      </div>
    `;

    document.body.appendChild(el);
    this.modalEl = el;

    el.querySelector('.modal-backdrop').addEventListener('click', () => this.close());
    el.querySelector('.modal-close-btn').addEventListener('click', () => this.close());
    el.querySelector('.modal-close-action').addEventListener('click', () => this.close());
    el.querySelector('#btn-reset-boss-choice')?.addEventListener('click', () => {
      if (this.currentCardId) {
        storage.setSpawnedBoss(this.currentCardId, null);
        this.close();
      }
    });

    const filterInput = el.querySelector('#boss-filter-input');
    const clearBtn = el.querySelector('#boss-filter-clear');
    filterInput.addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase().trim();
      clearBtn.style.display = q ? 'block' : 'none';
      this.filterBosses(q);
    });

    clearBtn.addEventListener('click', () => {
      filterInput.value = '';
      clearBtn.style.display = 'none';
      this.filterBosses('');
      filterInput.focus();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modalEl.classList.contains('boss-modal-hidden')) {
        this.close();
      }
    });
  }

  open(cardId) {
    this.currentCardId = cardId;
    const card = storage.getCard('bosses', cardId);
    if (!card) return;

    this.modalEl.querySelector('.modal-title').textContent = `Кто заспавнился: ${card.name}`;
    const filterInput = this.modalEl.querySelector('#boss-filter-input');
    filterInput.value = '';
    this.modalEl.querySelector('#boss-filter-clear').style.display = 'none';

    const resetBtn = this.modalEl.querySelector('#btn-reset-boss-choice');
    if (resetBtn) {
      const isKnown = card.spawnedBoss && card.spawnedBoss.id && card.spawnedBoss.id !== 'unknown';
      resetBtn.style.display = isKnown ? 'inline-block' : 'none';
    }

    this.renderBosses(card.spawnedBoss);
    this.modalEl.classList.remove('boss-modal-hidden');
    filterInput.focus();
  }

  close() {
    this.modalEl.classList.add('boss-modal-hidden');
    this.currentCardId = null;
  }

  renderBosses(currentSpawned) {
    const container = this.modalEl.querySelector('#boss-grid-container');
    container.innerHTML = '';

    DS2_BOSSES.forEach(boss => {
      const isSelected = currentSpawned && currentSpawned.id === boss.id;
      const card = document.createElement('div');
      card.className = `boss-select-card ${isSelected ? 'is-selected' : ''}`;
      card.innerHTML = `
        <div class="boss-icon-square">
          <img src="${boss.icon}" alt="${boss.name}" class="boss-icon-img" />
        </div>
        <div class="boss-info">
          <div class="boss-name">${boss.name}</div>
          ${renderResistancesHtml(boss.resistances)}
        </div>
        ${isSelected ? '<span class="selected-badge">&#10003; На арене</span>' : ''}
      `;

      card.addEventListener('click', () => {
        if (this.currentCardId) {
          if (isSelected) {
            storage.setSpawnedBoss(this.currentCardId, null);
          } else {
            storage.setSpawnedBoss(this.currentCardId, boss);
          }
          this.close();
        }
      });

      container.appendChild(card);
    });
  }

  filterBosses(query) {
    const container = this.modalEl.querySelector('#boss-grid-container');
    const cards = container.querySelectorAll('.boss-select-card');

    cards.forEach(c => {
      const text = c.textContent.toLowerCase();
      c.style.display = (!query || text.includes(query)) ? 'flex' : 'none';
    });
  }
}

export const bossPicker = new BossPicker();
