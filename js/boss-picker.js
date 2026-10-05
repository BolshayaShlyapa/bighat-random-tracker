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
            <span class="modal-rune">&#128081;</span>
            <h3 class="modal-title">ВЫБЕРИТЕ ЗАСПАВНИВШЕГОСЯ БОССА</h3>
          </div>
          <button class="modal-close-btn" title="Закрыть">&times;</button>
        </div>

        <div class="boss-search-bar">
          <span class="search-icon">&#128269;</span>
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

    this.modalEl.querySelector('.modal-title').textContent = `КТО ЗАСПАВНИЛСЯ: ${card.name.toUpperCase()}`;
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
