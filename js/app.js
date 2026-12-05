/**
 * BigHat RANDOM TRACKER - Main Application Controller
 * Dark Souls 2: Scholar of the First Sin Randomizer
 */
import { storage } from './storage.js';

const DEFAULT_UI_SCALE = '1.5';
import { startGeneration, checkGenerationFreshness, isGenerationOutdated, clearGenerationOutdated, hasConfiguredGenerationFolders, loadNewerGenerationIfAvailable, attachGenerationToCurrentRun, upgradeActiveGenerationIfNeeded, showGenerationError } from './generation-import.js';
import {initIntegration, supportsShop, previewShop, supportsLocationItems, previewLocationItems, exploreBossArena, attachShopTiles, detachShopTiles, collectRenderedShopCanvases, shopTileCacheKey, itemDescription, syncThumbTierStar, drawTile} from './shop-integration.js';
import { SHOP_CATEGORIES, getItemCategory, getTradeSoulInfo } from './randomizer-data.js';
import {drawCard} from './shop-cards.js';
import { getTierlistGroups, getActiveTierlistId, getActiveTierlist, setActiveTierlistId, subscribeTierlist, isTierlistFavorite } from './tierlists.js';
import { TAG_CATEGORIES, PRESET_TAGS, LEGACY_TAG_MAP, DS2_BOSSES, renderResistancesHtml, renderLocationBadgesHtml, stemRussianWord, getBossArenaSouls, getBossHpInfo } from './mock-data.js';
import { pasteHandler } from './paste-handler.js';
import { tagPicker } from './tag-picker.js';
import { lightbox } from './lightbox.js';
import { confirmDialog } from './confirm-dialog.js';
import { stitchAssemblyBlocks, downloadStitchedAssembly } from './assembly-stitcher.js';
import { hasNpcGiftInfo, getNpcGiftData } from './npc-gifts.js';
import { hasBossDropInfo, getBossDropData, preloadDropIconLookup, getDropIconPathSync } from './boss-drops.js';
import { translateLocationTag, translateLocationDescription } from './location-translations.js';
import { buildGlobalItemIndex, searchGlobalItems, getQuickKeyItems, parseOriginalItemsList } from './item-search.js';
import {
  applyStaticTranslations,
  formatDateTime,
  formatNumber,
  getBossDisplayCategory,
  getBossDisplayName,
  getBossSearchText,
  getCardDisplayCovenant,
  getCardDisplayLocation,
  getCardDisplayName,
  getCardDisplayRole,
  getCardSearchHaystack,
  getItemDisplayName,
  getItemSimpleDescription,
  getLang,
  getShopCategoryLabel,
  getSlotDisplayLabel,
  getTagDisplay,
  getTierlistGroupLabel,
  isEn,
  isRu,
  localizeBackendError,
  pluralizeCategoryCount,
  pluralizeRuPlaces,
  setLang,
  subscribeLang,
  t
} from './i18n.js';

const escapeHtml = (str) => String(str ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

class App {
  constructor() {
    this.currentTab = 'merchants';
    this.searchQuery = '';
    this.itemSearchQuery = '';
    this.selectedCodexItemKey = null;
    this._codexActiveSuggestionIdx = -1;
    this._codexLastGenHash = null;
    this._codexHighlightTimers = [];
    this.tabCategoryFilters = {
      merchants: null,
      locations: null
    };
    this._lastEscapeAt = 0;
    this._suppressSearchFocusClick = false;
    this.tabFilters = {
      merchants: 'all',
      bosses: 'all',
      locations: 'all'
    };
    this._lastWindowMinSizeKey = null;
    this.init();
  }

  async init() {
    document.documentElement.classList.remove('sidebar-expanded');
    try {
      localStorage.removeItem('bighat_sidebar_expanded');
    } catch (_) {}
    applyStaticTranslations(document);
    this.initStickyHeaderOffset();
    const minSizeReady = this.initUiScale();
    this.bindProtectionAndShortcuts();
    this.bindHeaderEvents();
    this.bindMiniBanner();
    this.bindModals();
    initIntegration();
    // Subscribe to storage changes to re-render automatically
    storage.subscribe(() => {
      this.renderCurrentTab();
      this.updateStats();
    });
    subscribeTierlist(() => {
      if (this.currentTab === 'bosses' || this.currentTab === 'items') this.renderCurrentTab();
    });
    subscribeLang(() => {
      const langSelect = document.getElementById('select-ui-lang');
      if (langSelect && langSelect.value !== getLang()) {
        langSelect.value = getLang();
      }
      this.syncTierlistDropdownUi?.();
      this.renderCurrentTab();
      this.updateStats();
    });
    preloadDropIconLookup().then((loaded) => {
      if (loaded && (this.currentTab === 'bosses' || this.currentTab === 'items')) {
        this.renderCurrentTab();
      }
    }).catch(() => {});

    // Load and sync IndexedDB screenshots into memory before rendering
    await storage.initIdbSync();

    // Render all tabs with fully loaded screenshot data
    this.renderAll();

    // Wait for initial window sizing and web fonts (capped) before first reveal
    const fontsReady = document.fonts?.ready
      ? Promise.race([document.fonts.ready.catch(() => {}), new Promise(r => setTimeout(r, 350))])
      : Promise.resolve();
    await Promise.all([minSizeReady, fontsReady]);

    // Force synchronous style/layout commit while hidden, then clear booting state before reveal.
    // Note: avoid requestAnimationFrame before window.show() because hidden WebView2 pauses rAF ticks.
    void document.documentElement.offsetHeight;
    await new Promise(resolve => setTimeout(resolve, 32));
    document.documentElement.classList.remove('app-booting');
    if (window.__TAURI_INTERNALS__ && window.__TAURI__?.core?.invoke) {
      await window.__TAURI__.core.invoke('show_main_window').catch(() => {});
    }
    requestAnimationFrame(() => {
      const helpModal = document.getElementById('help-modal');
      if (helpModal && !helpModal.classList.contains('modal-hidden')) {
        this.syncInstructionVideos(true);
      }
    });

    // Seamlessly upgrade older cached generation snapshots in the background without jarring visible re-renders
    upgradeActiveGenerationIfNeeded().then((upgraded) => {
      if (upgraded && (this.currentTab === 'items' || this.currentTab === 'locations')) {
        this.renderCurrentTab();
      }
    }).catch(() => {});

    // Keyboard shortcut '/' to focus search
    window.addEventListener('keydown', (e) => {
      if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
        e.preventDefault();
        const targetInput = this.currentTab === 'items'
          ? document.getElementById('item-codex-input')
          : document.getElementById('search-input');
        if (targetInput) targetInput.focus();
      }
    });
  }

  syncWindowMinSize(scaleOverride = null) {
    if (!window.__TAURI_INTERNALS__ || !window.__TAURI__?.core?.invoke) return Promise.resolve();
    const scale = parseFloat(scaleOverride ?? document.documentElement.style.zoom) || parseFloat(DEFAULT_UI_SCALE);
    const width = Math.round(1160 * scale);
    const height = Math.round(640 * Math.min(Math.max(scale, 1), 1.35));
    const key = `${width}x${height}`;
    if (this._lastWindowMinSizeKey === key) return Promise.resolve();
    this._lastWindowMinSizeKey = key;
    return window.__TAURI__.core.invoke('set_window_min_size', { width, height }).catch(() => {});
  }

  initStickyHeaderOffset() {
    this.updateStickyHeaderOffset();
    window.addEventListener('resize', () => this.updateStickyHeaderOffset());
    const header = document.querySelector('.app-header');
    if (header && typeof ResizeObserver !== 'undefined') {
      this._headerResizeObserver = new ResizeObserver(() => this.updateStickyHeaderOffset());
      this._headerResizeObserver.observe(header);
    }
  }

  updateStickyHeaderOffset() {
    const header = document.querySelector('.app-header');
    if (header && header.offsetHeight > 0) {
      document.documentElement.style.setProperty('--app-header-height', `${header.offsetHeight}px`);
    }
  }

  // UI Scale & Zoom Control (Persists user preference across sessions)
  initUiScale() {
    let savedScale = DEFAULT_UI_SCALE;
    try {
      savedScale = localStorage.getItem('bighat_ui_scale') || DEFAULT_UI_SCALE;
    } catch (_) {}

    const minSizePromise = this.applyUiScale(savedScale, false);

    const settingsScaleSelect = document.getElementById('select-ui-scale');
    if (settingsScaleSelect) {
      settingsScaleSelect.value = savedScale;
    }

    const resetHintBtn = document.getElementById('settings-scale-reset-btn');
    if (resetHintBtn) {
      resetHintBtn.addEventListener('click', () => {
        this.resetUiScale();
      });
    }
    return minSizePromise;
  }

  applyUiScale(scaleVal, persist = true) {
    const numScale = parseFloat(scaleVal) || 1;
    const scaleStr = String(numScale);
    if (document.documentElement.style.zoom !== scaleStr) {
      document.documentElement.style.zoom = scaleStr;
    }
    document.documentElement.style.setProperty('--ui-scale', scaleStr);

    if (persist) {
      try {
        localStorage.setItem('bighat_ui_scale', String(numScale));
      } catch (_) {}
    }

    const settingsScaleSelect = document.getElementById('select-ui-scale');
    if (settingsScaleSelect && settingsScaleSelect.value !== String(numScale)) {
      settingsScaleSelect.value = String(numScale);
    }

    // Keep all screenshot sizes invariant to UI scale changes (size at 100% is default constant)
    this.updateAllScreenshotScales(numScale);
    this.updateStickyHeaderOffset();
    return this.syncWindowMinSize(numScale);
  }

  updateAllScreenshotScales(numScale) {
    const scale = numScale || parseFloat(document.documentElement.style.zoom) || 1;

    // Regular slot thumbnails (base 1.5x downscale at 100% UI scale)
    document.querySelectorAll('.slot-thumbnail').forEach(img => {
      if (img.naturalWidth) {
        img.style.width = Math.round((img.naturalWidth / 1.5) / scale) + 'px';
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
      }
    });

    // Assembly block thumbnails (base 2.0x downscale at 100% UI scale)
    document.querySelectorAll('.assembly-block-thumb').forEach(img => {
      if (img.naturalWidth) {
        img.style.width = Math.round((img.naturalWidth / 2) / scale) + 'px';
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
      }
    });
  }

  resetUiScale() {
    this.applyUiScale(DEFAULT_UI_SCALE, true);
    pasteHandler.showToast(t('settings.toastScaleReset'), 'info');
  }

  bindProtectionAndShortcuts() {
    // 1. Отключить стандартное браузерное меню по правому клику мыши
    window.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    }, { capture: true });

    // 2. Блокировать зум через Ctrl + колесо мыши или тачпад
    window.addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
      }
    }, { capture: true, passive: false });

    // 3. Перехват горячих клавиш: F7, F1, F9, Ctrl + S, Ctrl + P, Ctrl + 0, Ctrl + Plus/Minus
    window.addEventListener('keydown', (e) => {
      const code = e.code || '';
      const key = e.key || '';

      // Блокировка системных функциональных клавиш браузера / WebView2:
      // F7 (Caret Browsing / курсорный режим WebView2)
      // F1 (Справка браузера / Edge Help)
      // F9 (Immersive Reader / режим чтения Edge)
      if (
        key === 'F7' || code === 'F7' ||
        key === 'F1' || code === 'F1' ||
        key === 'F9' || code === 'F9'
      ) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      if (key === ' ' || code === 'Space') {
        const active = document.activeElement;
        const tag = active?.tagName?.toLowerCase();
        const inputType = tag === 'input' ? (active.type || 'text').toLowerCase() : '';
        const nonTextInputTypes = new Set(['button', 'submit', 'reset', 'checkbox', 'radio', 'range', 'file', 'color', 'image']);
        const isTextEditable = Boolean(
          tag === 'textarea' ||
          active?.isContentEditable ||
          (tag === 'input' && !nonTextInputTypes.has(inputType))
        );
        if (!isTextEditable) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
      }

      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      if (!isCtrlOrMeta) return;

      const lowerKey = key.toLowerCase();

      // Аварийный сброс масштаба: Ctrl + 0
      if (lowerKey === '0' || code === 'Digit0' || code === 'Numpad0') {
        e.preventDefault();
        e.stopPropagation();
        this.resetUiScale();
        return;
      }

      // Перехват Ctrl + S (сохранение забега)
      if (lowerKey === 's' || code === 'KeyS') {
        e.preventDefault();
        e.stopPropagation();
        const saveBtn = document.getElementById('btn-save-run');
        if (saveBtn) saveBtn.click();
        return;
      }

      // Ctrl + K -> Активация глобального поиска (Raycast-стиль)
      if (lowerKey === 'k' || code === 'KeyK') {
        e.preventDefault();
        e.stopPropagation();
        const targetInput = this.currentTab === 'items'
          ? document.getElementById('item-codex-input')
          : document.getElementById('search-input');
        if (targetInput) {
          targetInput.focus();
          targetInput.select();
        }
        return;
      }

      // Перехват Ctrl + P (печать страницы)
      if (lowerKey === 'p' || code === 'KeyP') {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Блокировка масштабирования клавишами (Ctrl + +, Ctrl + -, Ctrl + =)
      const isZoomKey = 
        key === '+' || key === '=' || key === 'add' ||
        key === '-' || key === '_' || key === 'subtract' ||
        code === 'Equal' || code === 'Minus' ||
        code === 'NumpadAdd' || code === 'NumpadSubtract';
      if (isZoomKey) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
    }, { capture: true });

    // 4. Блокировка multi-touch жестов масштабирования
    window.addEventListener('gesturestart', (e) => e.preventDefault());
    window.addEventListener('gesturechange', (e) => e.preventDefault());
    window.addEventListener('gestureend', (e) => e.preventDefault());

    // 5. Блокировка выделения текста и браузерных всплывающих меню (Edge Mini Menu, Smart Lookup, Copilot) при двойном/тройном клике ЛКМ
    window.addEventListener('mousedown', (e) => {
      // e.detail > 1 означает 2-й и последующие клики (двойной/тройной щелчок ЛКМ)
      if (e.detail > 1 && e.button === 0) {
        const target = e.target;
        const tag = target?.tagName?.toLowerCase();
        const isInput = tag === 'input' || tag === 'textarea' || target?.isContentEditable;
        if (!isInput) {
          e.preventDefault();
        }
      }
    }, { capture: true });

    // 6. Блокировка браузерного события dblclick вне полей ввода и тайлов магазина
    window.addEventListener('dblclick', (e) => {
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || target?.isContentEditable;
      const isShopTile = Boolean(target?.closest?.('.rz-thumb'));
      if (!isInput && !isShopTile) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, { capture: true });

    // 7. Блокировка старта выделения текста (selectstart) вне полей ввода
    document.addEventListener('selectstart', (e) => {
      const target = e.target;
      const tag = target?.tagName?.toLowerCase();
      const isInput = tag === 'input' || tag === 'textarea' || target?.isContentEditable;
      if (!isInput) {
        e.preventDefault();
      }
    }, { capture: true });

    // 8. Сброс любого случайного Range-выделения вне полей ввода
    document.addEventListener('selectionchange', () => {
      const activeEl = document.activeElement;
      const isInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.isContentEditable);
      if (!isInput) {
        const sel = window.getSelection();
        if (sel && sel.type === 'Range') {
          sel.removeAllRanges();
        }
      }
    });

    // 9. Блокировка перетаскивания встроенных картинок браузером (ghost drag)
    window.addEventListener('dragstart', (e) => {
      if (e.target && e.target.tagName === 'IMG') {
        e.preventDefault();
      }
    }, { capture: true });
  }

  // Header & Navigation events
  bindHeaderEvents() {
    const brandLink = document.querySelector('.sidebar-brand');
    if (brandLink) {
      brandLink.addEventListener('click', (e) => {
        const url = brandLink.dataset.externalUrl || brandLink.getAttribute('href');
        if (!url) return;
        if (window.__TAURI_INTERNALS__ && window.__TAURI__?.core?.invoke) {
          e.preventDefault();
          window.__TAURI__.core.invoke('open_external_url', { url }).catch(() => {
            window.open(url, '_blank', 'noopener,noreferrer');
          });
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      });
    }

    // Tabs
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.setActiveTab(btn.dataset.tab);
        this.renderCurrentTab();
        if (btn.dataset.tab === 'items') {
          window.scrollTo(0, 0);
        }
      });
    });

    this.bindTabFilterMenu();

    // Search bar
    const searchInput = document.getElementById('search-input');
    const searchClear = document.getElementById('search-clear');

    searchInput.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.toLowerCase().trim();
      this.syncSearchCategoryUi();
      this.renderCurrentTab();
    });

    searchClear.addEventListener('click', (e) => {
      e.stopPropagation();
      searchInput.value = '';
      this.searchQuery = '';
      if (this.supportsSearchCategoryTab()) {
        this.tabCategoryFilters[this.currentTab] = null;
      }
      this.syncSearchCategoryUi();
      this.renderCurrentTab();
      searchInput.focus();
    });

    const searchWrapper = document.querySelector('.search-wrapper');
    if (searchWrapper && searchInput) {
      searchWrapper.addEventListener('click', (e) => {
        if (this._suppressSearchFocusClick) {
          this._suppressSearchFocusClick = false;
          return;
        }
        if (!e.target.closest('#search-clear, #search-category-chip, #search-category-menu')) {
          searchInput.focus();
        }
      });
      searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          if (searchInput.value) {
            searchInput.value = '';
            this.searchQuery = '';
            this.syncSearchCategoryUi();
            this.renderCurrentTab();
          } else {
            searchInput.blur();
          }
        }
      });
    }
    this.bindSearchCategoryPicker();

    // Reset Demo
    const resetBtn = document.getElementById('btn-reset-demo');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        const ok = await confirmDialog.confirm({
          title: t('demo.confirmTitle'),
          message: t('demo.confirmMessage'),
          details: t('demo.confirmDetails'),
          confirmText: t('common.restore'),
          cancelText: t('common.cancel'),
          icon: '✨',
          isDanger: true
        });
        if (!ok) return;

        storage.resetToDemo();
        pasteHandler.showToast(t('demo.toastRestored'), 'success');
      });
    }

    // Export JSON
    const exportBtn = document.getElementById('btn-export-json');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        storage.exportJson();
        pasteHandler.showToast(t('demo.toastExported'), 'success');
      });
    }

    // Import JSON
    const importInput = document.getElementById('import-file-input');
    const importBtn = document.getElementById('btn-import-json');
    if (importBtn && importInput) {
      importBtn.addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = async (evt) => {
            const success = await storage.importJson(evt.target.result);
            if (success) {
              pasteHandler.showToast(t('demo.toastImported'), 'success');
            }
          };
          reader.readAsText(file);
        }
      });
    }

    // Seed Inputs (up to 15 digits, digits only, persisted in localStorage)
    ['seed-items', 'seed-enemies'].forEach(id => {
      const input = document.getElementById(id);
      if (input) {
        const saved = storage.data.seeds?.[id.slice(5)] ?? localStorage.getItem(`bighat_${id}`);
        if (saved) input.value = saved;

        input.addEventListener('input', (e) => {
          e.target.value = e.target.value.replace(/\D/g, '').slice(0, 15);
          localStorage.setItem(`bighat_${id}`, e.target.value);
          storage.data.seeds={...storage.data.seeds,[id.slice(5)]:e.target.value};
          storage.saveData(storage.data);
        });
      }
    });

    const clearUiAfterRunReset = ({ rerender = true } = {}) => {
      pasteHandler.clearActiveTarget();
      const hadActiveFilter = Object.values(this.tabFilters).some(v => v !== 'all') || Object.values(this.tabCategoryFilters).some(Boolean);
      this.tabFilters = { merchants: 'all', bosses: 'all', locations: 'all' };
      this.tabCategoryFilters = { merchants: null, locations: null };
      this.itemSearchQuery = '';
      this.selectedCodexItemKey = null;
      this._codexLastGenHash = null;
      this.updateTabFilterIndicators();
      const searchInput = document.getElementById('search-input');
      const hadSearch = Boolean(searchInput && searchInput.value);
      if (hadSearch) {
        searchInput.value = '';
        this.searchQuery = '';
      }
      this.syncSearchCategoryUi();
      if (rerender && (hadSearch || hadActiveFilter || this.currentTab === 'items')) {
        this.renderCurrentTab();
      }
    };

    this.bindTierlistDropdown();

    const genStatusBlock = document.getElementById('gen-status-block');
    if (genStatusBlock) {
      genStatusBlock.addEventListener('click', async () => {
        const res = await checkGenerationFreshness();
        if (res.status === 'outdated') {
          pasteHandler.showToast(t('rz.toastOutdated'), 'info');
        } else if (res.status === 'current') {
          pasteHandler.showToast(t('rz.toastUpToDate'), 'success');
        } else if (res.status === 'error' && res.message) {
          pasteHandler.showToast(localizeBackendError(res.message), 'info');
        }
      });
    }

    // New Run Button (imports newer detected generation when available, or resets progress while keeping current generation)
    const newRunBtn = document.getElementById('btn-new-run');
    if (newRunBtn) {
      newRunBtn.addEventListener('click', async () => {
        if (newRunBtn.disabled) return;
        const hasFreshGen = isGenerationOutdated();
        const ok = await confirmDialog.confirm(hasFreshGen ? {
          title: t('newRun.confirmTitle'),
          message: t('newRun.confirmGenMessage'),
          details: t('newRun.confirmGenDetails'),
          confirmText: t('newRun.confirmGenBtn'),
          cancelText: t('common.cancel'),
          isDanger: false
        } : {
          title: t('newRun.confirmTitle'),
          message: t('newRun.confirmResetMessage'),
          details: t('newRun.confirmResetDetails'),
          confirmText: t('newRun.confirmResetBtn'),
          cancelText: t('common.cancel'),
          isDanger: true
        });
        if (!ok) return;

        const busy = document.getElementById('rz-busy');
        newRunBtn.disabled = true;
        const checkFolders = hasFreshGen || hasConfiguredGenerationFolders();
        let busyTimer = null;
        if (checkFolders) {
          busyTimer = setTimeout(() => {
            if (busy && !busy.open) busy.showModal();
          }, 250);
        }
        let startedFresh = false;
        const previousRandomizer = storage.data.randomizer || null;
        try {
          if (hasFreshGen) {
            clearUiAfterRunReset({ rerender: false });
            await startGeneration({ archive: false });
            startedFresh = true;
          } else {
            const newerSnapshot = checkFolders ? await loadNewerGenerationIfAvailable() : null;
            startedFresh = Boolean(newerSnapshot);
            clearUiAfterRunReset({ rerender: false });
            await storage.startRun(newerSnapshot || previousRandomizer, { archive: false });
            clearGenerationOutdated();
          }
        } catch (err) {
          console.error('Error starting new run:', err);
          pasteHandler.showToast(t('newRun.toastError', { error: localizeBackendError(err.message || err) }), 'error');
          return;
        } finally {
          if (busyTimer) clearTimeout(busyTimer);
          if (busy?.open) busy.close();
          newRunBtn.disabled = false;
        }
        pasteHandler.showToast(
          startedFresh
            ? t('newRun.toastStartedFresh')
            : previousRandomizer
              ? t('newRun.toastResetWithGen')
              : t('newRun.toastReset'),
          'success'
        );
      });
    }

    window.addEventListener('bighat:generation-started', () => {
      clearUiAfterRunReset();
      pasteHandler.showToast(t('newRun.toastGenImported'), 'success');
    });

    // Save Run Button (prompts confirmation, then saves run to saves/ folder and provides JSON backup)
    const saveRunBtn = document.getElementById('btn-save-run');
    if (saveRunBtn) {
      saveRunBtn.addEventListener('click', async () => {
        const ok = await confirmDialog.confirm({
          title: t('saveRun.confirmTitle'),
          message: t('saveRun.confirmMessage'),
          details: t('saveRun.confirmDetails'),
          confirmText: t('saveRun.confirmBtn'),
          cancelText: t('common.cancel'),
          icon: '💾',
          isDanger: false
        });
        if (!ok) return;

        pasteHandler.showToast(t('saveRun.toastSaving'), 'info');
        try {
          const res = await storage.saveRun();
          if (res && res.success) {
            if (res.serverSaved) {
              pasteHandler.showToast(t('saveRun.toastSavedServer', { path: res.relativePath }), 'success');
            } else {
              pasteHandler.showToast(t('saveRun.toastSavedFile', { name: res.filename }), 'success');
            }
          }
        } catch (err) {
          console.error('Error saving run:', err);
          pasteHandler.showToast(t('saveRun.toastError', { error: localizeBackendError(err.message || err) }), 'error');
        }
      });
    }

    // Load Run Modal & File Picker Logic
    const loadRunBtn = document.getElementById('btn-load-run');
    const loadRunModal = document.getElementById('load-run-modal');
    const loadRunCloseBtn = document.getElementById('btn-close-load-run');
    const loadRunCancelBtn = document.getElementById('btn-cancel-load-run');
    const loadRunRefreshBtn = document.getElementById('btn-refresh-saves');
    const loadRunDropzone = document.getElementById('load-run-dropzone');
    const loadRunFileInput = document.getElementById('load-run-file-input');
    const loadRunChooseFileBtn = document.getElementById('btn-choose-file');
    const savedRunsListEl = document.getElementById('saved-runs-list');

    const refreshSavedRunsList = async () => {
      if (!savedRunsListEl) return;
      savedRunsListEl.innerHTML = `<div class="saved-runs-loading">${t('loadRun.searching')}</div>`;
      try {
        const runs = await storage.listSavedRuns();
        if (!runs || !runs.length) {
          savedRunsListEl.innerHTML = `<div class="saved-runs-empty">${t('loadRun.emptyFolder')}</div>`;
          return;
        }

        savedRunsListEl.innerHTML = '';
        runs.forEach(run => {
          const item = document.createElement('div');
          item.className = 'saved-run-item';

          const sizeBytes = run.sizeBytes ?? run.size ?? 0;
          const sizeStr = isRu()
            ? (sizeBytes < 1024 ? `${sizeBytes} Б` : sizeBytes > 1024 * 1024 ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} МБ` : `${(sizeBytes / 1024).toFixed(1)} КБ`)
            : (sizeBytes < 1024 ? `${sizeBytes} B` : sizeBytes > 1024 * 1024 ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB` : `${(sizeBytes / 1024).toFixed(1)} KB`);
          const rawDate = run.mtime || run.modified || run.createdAt;
          const dateStr = rawDate ? formatDateTime(rawDate) : '';

          item.innerHTML = `
            <div class="saved-run-info">
              <div class="saved-run-name">${run.filename}</div>
              <div class="saved-run-meta">
                ${dateStr ? `<span>${dateStr}</span><span>·</span>` : ''}<span>${sizeStr}</span>
              </div>
            </div>
            <button type="button" class="bighat-btn btn-gold btn-run-item-load">${t('common.load')}</button>
          `;

          const loadItemBtn = item.querySelector('.btn-run-item-load');
          loadItemBtn.addEventListener('click', async () => {
            const ok = await confirmDialog.confirm({
              title: t('loadRun.confirmTitle'),
              message: t('loadRun.confirmMessage'),
              details: t('loadRun.confirmDetails', { name: run.filename }),
              confirmText: t('common.load'),
              cancelText: t('common.cancel'),
              icon: '📂',
              isDanger: true
            });
            if (!ok) return;

            pasteHandler.showToast(t('loadRun.toastLoading'), 'info');
            const res = await storage.loadRunFromServer(run.filename);
            if (res && res.success) {
              if (loadRunModal) loadRunModal.classList.add('modal-hidden');
              pasteHandler.clearActiveTarget();
              pasteHandler.showToast(t('loadRun.toastLoaded', { name: run.filename }), 'success');
            } else {
              pasteHandler.showToast(t('loadRun.toastError', { error: res?.error || t('loadRun.readFailed') }), 'error');
            }
          });

          savedRunsListEl.appendChild(item);
        });
      } catch (e) {
        console.error('Failed to load runs list:', e);
        savedRunsListEl.innerHTML = `<div class="saved-runs-empty">${t('loadRun.fetchError')}</div>`;
      }
    };

    if (loadRunBtn && loadRunModal) {
      loadRunBtn.addEventListener('click', () => {
        loadRunModal.classList.remove('modal-hidden');
        refreshSavedRunsList();
      });

      if (loadRunCloseBtn) {
        loadRunCloseBtn.addEventListener('click', () => loadRunModal.classList.add('modal-hidden'));
      }
      if (loadRunCancelBtn) {
        loadRunCancelBtn.addEventListener('click', () => loadRunModal.classList.add('modal-hidden'));
      }
      const backdrop = loadRunModal.querySelector('.modal-backdrop');
      if (backdrop) {
        backdrop.addEventListener('click', () => loadRunModal.classList.add('modal-hidden'));
      }

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !loadRunModal.classList.contains('modal-hidden')) {
          loadRunModal.classList.add('modal-hidden');
        }
      });

      if (loadRunRefreshBtn) {
        loadRunRefreshBtn.addEventListener('click', () => refreshSavedRunsList());
      }

      const processJsonFile = (file) => {
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (evt) => {
          const ok = await confirmDialog.confirm({
            title: t('loadRun.confirmTitle'),
            message: t('loadRun.confirmFileMessage'),
            details: t('loadRun.confirmFileDetails', { name: file.name }),
            confirmText: t('common.load'),
            cancelText: t('common.cancel'),
            icon: '📂',
            isDanger: true
          });
          if (!ok) {
            if (loadRunFileInput) loadRunFileInput.value = '';
            return;
          }

          pasteHandler.showToast(t('loadRun.toastLoadingFile'), 'info');
          const res = await storage.loadRun(evt.target.result);
          if (res && res.success) {
            if (loadRunModal) loadRunModal.classList.add('modal-hidden');
            pasteHandler.clearActiveTarget();
            pasteHandler.showToast(t('loadRun.toastLoadedFile', { name: file.name }), 'success');
          } else {
            pasteHandler.showToast(t('loadRun.toastReadError', { error: res?.error || t('loadRun.invalidFormat') }), 'error');
          }
          if (loadRunFileInput) loadRunFileInput.value = '';
        };
        reader.readAsText(file);
      };

      if (loadRunChooseFileBtn && loadRunFileInput) {
        loadRunChooseFileBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          loadRunFileInput.click();
        });
      }

      if (loadRunDropzone && loadRunFileInput) {
        loadRunDropzone.addEventListener('click', (e) => {
          if (e.target !== loadRunChooseFileBtn) {
            loadRunFileInput.click();
          }
        });

        loadRunFileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (file) processJsonFile(file);
        });

        loadRunDropzone.addEventListener('dragover', (e) => {
          e.preventDefault();
          loadRunDropzone.classList.add('dragover');
        });
        loadRunDropzone.addEventListener('dragleave', () => {
          loadRunDropzone.classList.remove('dragover');
        });
        loadRunDropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          loadRunDropzone.classList.remove('dragover');
          const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (file) processJsonFile(file);
        });
      }
    }

    // Help Button (Opens large instruction modal)
    const helpBtn = document.getElementById('btn-help');
    if (helpBtn) {
      helpBtn.addEventListener('click', () => {
        const helpModal = document.getElementById('help-modal');
        if (helpModal) {
          helpModal.classList.remove('is-initial-open');
          helpModal.classList.remove('modal-hidden');
          document.body.classList.add('instruction-open');
          this.syncInstructionVideos(true);
        }
      });
    }

    // Settings Button (Opens settings modal)
    const settingsBtn = document.getElementById('btn-settings');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        const settingsModal = document.getElementById('settings-modal');
        if (settingsModal) {
          settingsModal.classList.remove('modal-hidden');
        }
      });
    }
  }

  bindTierlistDropdown() {
    const wrap = document.getElementById('tierlist-dropdown-wrap');
    const btn = document.getElementById('btn-tierlist');
    const menu = document.getElementById('tierlist-dropdown-menu');
    if (!wrap || !btn || !menu) return;

    const checkSvg = `<svg class="tierlist-menu-check" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3.5 8.5 6.5 11.5 12.5 4.5"></polyline></svg>`;

    const setOpen = (open) => {
      menu.classList.toggle('dropdown-hidden', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    const buildMenu = () => {
      menu.innerHTML = '';
      const header = document.createElement('div');
      header.className = 'tierlist-menu-header';
      header.textContent = t('tierlist.header');
      menu.appendChild(header);

      const addOption = (id, label, showStar = false) => {
        const option = document.createElement('button');
        option.type = 'button';
        option.className = 'tierlist-menu-option';
        option.dataset.tierlistId = id;
        option.setAttribute('role', 'menuitemradio');
        option.innerHTML = `
          <span class="tierlist-menu-option-left">
            ${showStar ? '<span class="tierlist-menu-star" aria-hidden="true">★</span>' : ''}
            <span>${label}</span>
          </span>
          ${checkSvg}
        `;
        option.addEventListener('click', (e) => {
          e.stopPropagation();
          setActiveTierlistId(id);
          setOpen(false);
          const active = getActiveTierlist();
          pasteHandler.showToast(
            active ? t('tierlist.toastActive', { label: active.label }) : t('tierlist.toastDisabled'),
            'info'
          );
        });
        menu.appendChild(option);
      };

      addOption('none', t('tierlist.none'), false);

      for (const group of getTierlistGroups()) {
        if (!group.profiles?.length) continue;
        const divider = document.createElement('div');
        divider.className = 'tierlist-menu-divider';
        menu.appendChild(divider);

        const groupLabel = document.createElement('div');
        groupLabel.className = 'tierlist-menu-group-label';
        groupLabel.textContent = getTierlistGroupLabel(group);
        menu.appendChild(groupLabel);

        for (const profile of group.profiles) {
          addOption(profile.id, profile.label, true);
        }
      }
    };

    const syncState = () => {
      const activeId = getActiveTierlistId();
      const active = getActiveTierlist();
      btn.classList.toggle('has-active-tierlist', Boolean(active));
      btn.setAttribute('aria-label', active ? t('toolbar.tierlistActiveAria', { label: active.label }) : t('toolbar.tierlistNoneAria'));
      menu.querySelectorAll('.tierlist-menu-option').forEach(opt => {
        const selected = opt.dataset.tierlistId === activeId;
        opt.classList.toggle('is-selected', selected);
        opt.setAttribute('aria-checked', selected ? 'true' : 'false');
      });
    };

    this.syncTierlistDropdownUi = () => {
      buildMenu();
      syncState();
    };

    buildMenu();
    syncState();
    setOpen(false);
    subscribeTierlist(syncState);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(menu.classList.contains('dropdown-hidden'));
    });

    document.addEventListener('pointerdown', (e) => {
      if (menu.classList.contains('dropdown-hidden')) return;
      if (!wrap.contains(e.target)) setOpen(false);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !menu.classList.contains('dropdown-hidden')) {
        setOpen(false);
        btn.focus();
      }
    });
  }

  _syncTopHeaderItemsMode(isItems = this.currentTab === 'items') {
    const shellMain = document.querySelector('.app-shell-main');
    if (shellMain) shellMain.classList.toggle('is-items-tab', isItems);
    const topSearchInput = document.getElementById('search-input');
    if (topSearchInput) {
      topSearchInput.disabled = isItems;
      topSearchInput.tabIndex = isItems ? -1 : 0;
      if (isItems && document.activeElement === topSearchInput) topSearchInput.blur();
    }
  }

  setActiveTab(tab) {
    const tabButtons = document.querySelectorAll('.tab-button');
    tabButtons.forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    this.currentTab = tab;
    this._syncTopHeaderItemsMode(tab === 'items');
    this.syncSearchCategoryUi();
    pasteHandler.clearActiveTarget();
  }

  supportsSearchCategoryTab(tab = this.currentTab) {
    return tab === 'merchants' || tab === 'locations';
  }

  getActiveCategoryFilter(tab = this.currentTab) {
    return this.supportsSearchCategoryTab(tab) ? (this.tabCategoryFilters[tab] || null) : null;
  }

  cardHasShopCategory(card, catId) {
    if (!card || !catId || !card.isAutoShop || !Array.isArray(card.shopItems)) return false;
    return card.shopItems.some(block => block?.shopEntry && getItemCategory(block.shopEntry).id === catId);
  }

  countCardsWithCategory(catId, tab = this.currentTab) {
    if (!this.supportsSearchCategoryTab(tab)) return 0;
    const list = Array.isArray(storage.data?.[tab]) ? storage.data[tab] : [];
    let count = 0;
    for (const card of list) {
      if (this.cardHasShopCategory(card, catId)) count++;
    }
    return count;
  }

  syncSearchCategoryUi() {
    const chip = document.getElementById('search-category-chip');
    const searchClear = document.getElementById('search-clear');
    const searchWrapper = document.querySelector('.search-wrapper');
    const activeCatId = this.getActiveCategoryFilter();
    const activeCat = activeCatId
      ? SHOP_CATEGORIES.find(c => c.id === activeCatId) || null
      : null;

    if (chip) {
      if (activeCat) {
        const iconEl = chip.querySelector('.search-category-chip-icon');
        const labelEl = chip.querySelector('.search-category-chip-label');
        if (iconEl) iconEl.src = activeCat.icon;
        if (labelEl) labelEl.textContent = getShopCategoryLabel(activeCat.id, activeCat.label);
        chip.style.display = 'inline-flex';
      } else {
        chip.style.display = 'none';
      }
    }
    if (searchWrapper) {
      searchWrapper.classList.toggle('has-category-filter', Boolean(activeCat));
    }
    if (searchClear) {
      searchClear.style.display = (this.searchQuery || activeCat) ? 'inline-flex' : 'none';
    }
  }

  setShopCategoryFilter(catId, { scrollTop = false } = {}) {
    if (!this.supportsSearchCategoryTab()) return;
    this.tabCategoryFilters[this.currentTab] = catId || null;
    this.syncSearchCategoryUi();
    this.renderCurrentTab();
    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  hasBlockingOverlayOpen() {
    const modalIds = ['help-modal', 'settings-modal', 'add-card-modal', 'load-run-modal', 'confirm-modal'];
    for (const id of modalIds) {
      const m = document.getElementById(id);
      if (m && !m.classList.contains('modal-hidden')) return true;
    }
    if (!document.getElementById('bighat-lightbox-modal')?.classList.contains('lightbox-modal-hidden')) return true;
    if (!document.getElementById('tag-quick-dropdown')?.classList.contains('tag-dropdown-hidden')) return true;
    if (!document.getElementById('tierlist-dropdown-menu')?.classList.contains('dropdown-hidden')) return true;
    if (!document.getElementById('tab-filter-menu')?.classList.contains('dropdown-hidden')) return true;
    if (!document.getElementById('search-category-menu')?.classList.contains('dropdown-hidden')) return true;
    const root = document.documentElement.classList;
    return (
      root.contains('is-important-tier-scrubbing') ||
      root.contains('is-gift-peeking') ||
      root.contains('is-search-cat-scrubbing') ||
      root.contains('tab-filter-menu-open')
    );
  }

  bindSearchCategoryPicker() {
    const searchWrapper = document.querySelector('.search-wrapper');
    const searchInput = document.getElementById('search-input');
    const chip = document.getElementById('search-category-chip');
    const menu = document.getElementById('search-category-menu');

    if (chip) {
      chip.addEventListener('click', (e) => {
        e.stopPropagation();
        this.setShopCategoryFilter(null);
      });
    }

    // Double-Escape resets the active category filter without interfering with single-Escape overlays
    window.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') {
        this._lastEscapeAt = 0;
        return;
      }
      if (!this.getActiveCategoryFilter()) return;
      if (this.hasBlockingOverlayOpen()) {
        this._lastEscapeAt = 0;
        return;
      }
      const now = Date.now();
      if (now - this._lastEscapeAt <= 450) {
        e.preventDefault();
        this._lastEscapeAt = 0;
        this.setShopCategoryFilter(null);
      } else {
        this._lastEscapeAt = now;
      }
    });

    if (!searchWrapper || !searchInput || !menu) return;

    const HOLD_DELAY_MS = 180;
    const STEP_PX = 34;
    const TEXT_DRAG_CANCEL_PX = 6;

    searchWrapper.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || !this.supportsSearchCategoryTab()) return;
      if (e.target.closest('#search-clear, #search-category-chip, #search-category-menu')) return;

      const startX = e.clientX;
      const startY = e.clientY;
      const zoom = parseFloat(document.documentElement.style.zoom) || 1;

      let sessionActive = true;
      let isScrubbing = false;
      let previewIndex = 0;
      let startIndex = 0;
      let accumulatedDx = 0;
      let lastClientX = e.clientX;
      let wasLocked = false;
      let lockRequested = false;
      let justLocked = false;
      let holdTimer = null;
      let optionEls = [];
      let titleEl = null;
      let metaEl = null;

      const buildMenu = () => {
        menu.replaceChildren();
        const grid = document.createElement('div');
        grid.className = 'search-cat-grid';
        const activeCatId = this.getActiveCategoryFilter();
        optionEls = SHOP_CATEGORIES.map((cat) => {
          const count = this.countCardsWithCategory(cat.id, this.currentTab);
          const catLabel = getShopCategoryLabel(cat.id, cat.label);
          const opt = document.createElement('div');
          opt.className = 'search-cat-option';
          opt.dataset.categoryId = cat.id;
          opt.setAttribute('role', 'menuitemradio');
          opt.setAttribute('aria-label', catLabel);
          if (count === 0) opt.classList.add('is-empty');
          if (activeCatId === cat.id) opt.classList.add('is-active');
          const img = document.createElement('img');
          img.src = cat.icon;
          img.alt = catLabel;
          opt.appendChild(img);
          grid.appendChild(opt);
          return opt;
        });

        const footer = document.createElement('div');
        footer.className = 'search-cat-footer';
        titleEl = document.createElement('span');
        titleEl.className = 'search-cat-title';
        metaEl = document.createElement('span');
        metaEl.className = 'search-cat-meta';
        footer.append(titleEl, metaEl);
        menu.append(grid, footer);
      };

      const applyPreview = (idx) => {
        const cat = SHOP_CATEGORIES[idx];
        if (!cat) return;
        optionEls.forEach((opt, i) => {
          opt.classList.toggle('is-hovered', i === idx);
        });
        if (titleEl) titleEl.textContent = getShopCategoryLabel(cat.id, cat.label);
        if (metaEl) {
          const count = this.countCardsWithCategory(cat.id, this.currentTab);
          metaEl.textContent = pluralizeCategoryCount(count, this.currentTab);
        }
      };

      const releaseLock = () => {
        if (document.pointerLockElement) {
          try {
            document.exitPointerLock?.();
          } catch (_) {}
        }
      };

      const requestLock = () => {
        if (!sessionActive || lockRequested || typeof searchWrapper.requestPointerLock !== 'function') return;
        lockRequested = true;
        try {
          const res = searchWrapper.requestPointerLock();
          if (res && typeof res.then === 'function') {
            res.then(() => {
              if (!sessionActive && document.pointerLockElement === searchWrapper) {
                releaseLock();
              }
            }).catch(() => {
              lockRequested = false;
            });
          }
        } catch (_) {
          lockRequested = false;
        }
      };

      const cleanup = () => {
        sessionActive = false;
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        document.documentElement.classList.remove('is-search-cat-scrubbing');
        menu.classList.add('dropdown-hidden');
        window.removeEventListener('mousemove', onMouseMove, true);
        window.removeEventListener('mouseup', onMouseUp, true);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('blur', onBlur);
        document.removeEventListener('pointerlockchange', onPointerLockChange);
        releaseLock();
      };

      const enterScrubMode = () => {
        if (isScrubbing || !sessionActive) return;
        isScrubbing = true;
        searchInput.blur();
        window.getSelection?.()?.removeAllRanges?.();
        pasteHandler.clearActiveTarget();

        buildMenu();
        menu.style.visibility = 'hidden';
        menu.classList.remove('dropdown-hidden');

        const activeCatId = this.getActiveCategoryFilter();
        if (activeCatId) {
          startIndex = Math.max(0, SHOP_CATEGORIES.findIndex(c => c.id === activeCatId));
        } else {
          let bestIdx = 0;
          let bestDist = Infinity;
          optionEls.forEach((opt, i) => {
            const r = opt.getBoundingClientRect();
            const d = Math.abs(startX - (r.left + r.width / 2));
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          });
          startIndex = bestIdx;
        }

        previewIndex = startIndex;
        accumulatedDx = 0;
        applyPreview(previewIndex);
        menu.style.visibility = '';

        document.documentElement.classList.add('is-search-cat-scrubbing');
        requestLock();
      };

      const onPointerLockChange = () => {
        if (document.pointerLockElement === searchWrapper) {
          wasLocked = true;
          justLocked = true;
          if (!sessionActive) releaseLock();
        } else if (wasLocked && sessionActive) {
          wasLocked = false;
          cleanup();
        }
      };

      const onMouseMove = (ev) => {
        if (!sessionActive) return;
        if (!isScrubbing) {
          if (searchInput.value.length > 0 && Math.hypot(ev.clientX - startX, ev.clientY - startY) >= TEXT_DRAG_CANCEL_PX) {
            cleanup();
            return;
          }
          lastClientX = ev.clientX;
          return;
        }

        if (document.pointerLockElement === searchWrapper) {
          const mx = ev.movementX || 0;
          if (justLocked && Math.abs(mx) > 200) {
            justLocked = false;
            lastClientX = ev.clientX;
            return;
          }
          justLocked = false;
          accumulatedDx += mx / zoom;
        } else {
          accumulatedDx += (ev.clientX - lastClientX) / zoom;
          requestLock();
        }
        lastClientX = ev.clientX;

        const minDx = -(startIndex + 0.45) * STEP_PX;
        const maxDx = (SHOP_CATEGORIES.length - 1 - startIndex + 0.45) * STEP_PX;
        accumulatedDx = Math.max(minDx, Math.min(maxDx, accumulatedDx));
        const nextIndex = Math.max(0, Math.min(SHOP_CATEGORIES.length - 1, startIndex + Math.round(accumulatedDx / STEP_PX)));
        if (nextIndex !== previewIndex) {
          previewIndex = nextIndex;
          applyPreview(previewIndex);
        }
      };

      const onMouseUp = (ev) => {
        if (ev.button !== 0 || !sessionActive) return;
        const wasScrubbing = isScrubbing;
        const chosenCat = SHOP_CATEGORIES[previewIndex]?.id || null;
        cleanup();
        if (wasScrubbing && chosenCat) {
          this._suppressSearchFocusClick = true;
          setTimeout(() => { this._suppressSearchFocusClick = false; }, 120);
          this.setShopCategoryFilter(chosenCat, { scrollTop: true });
        }
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape' && sessionActive) {
          ev.preventDefault();
          ev.stopPropagation();
          this._lastEscapeAt = 0;
          cleanup();
        }
      };

      const onBlur = () => {
        if (sessionActive) cleanup();
      };

      holdTimer = setTimeout(enterScrubMode, HOLD_DELAY_MS);
      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('mouseup', onMouseUp, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('blur', onBlur);
      document.addEventListener('pointerlockchange', onPointerLockChange);
    });
  }

  isCardOpened(card, tab) {
    if (!card) return false;
    if (tab === 'merchants') {
      const hasSlotImg = (card.slots || []).some(slot => Boolean(slot.image));
      const hasAssemblyImg = Array.isArray(card.assemblyBlocks) && card.assemblyBlocks.some(b => Boolean(b && b.image));
      const hasAutoShopItems = Array.isArray(card.shopItems) && card.shopItems.length > 0;
      return hasSlotImg || hasAssemblyImg || hasAutoShopItems;
    }
    if (tab === 'bosses') {
      return Boolean((card.spawnedBoss && card.spawnedBoss.id && card.spawnedBoss.id !== 'unknown') || card.status?.defeated);
    }
    if (tab === 'locations') {
      return (card.slots || []).some(slot => Boolean(slot.image)) || this.cardHasAsceticMarkedItem(card);
    }
    return false;
  }

  cardHasAsceticMarkedItem(card) {
    return Array.isArray(card?.shopItems) && card.shopItems.some(blk => Boolean(blk?.shopEntry?.asceticMarked));
  }

  syncLocationAshStatus(cardEl, card) {
    if (!cardEl || !card) return;
    const boxEl = cardEl.querySelector('.location-status-indicators .status-box-found');
    if (!boxEl) return;
    const hasSlotImg = (card.slots || []).some(slot => Boolean(slot.image));
    const hasAsceticMark = this.cardHasAsceticMarkedItem(card);
    const isStateFound = hasSlotImg || hasAsceticMark;

    boxEl.classList.toggle('is-found', isStateFound);
    boxEl.classList.toggle('active', isStateFound);
    boxEl.classList.toggle('not-found', !isStateFound);
    boxEl.classList.toggle('has-ascetic-mark', hasAsceticMark);
    boxEl.setAttribute('aria-label', isStateFound ? t('card.foundLocation') : t('card.notFoundLocation'));

    const checkEl = boxEl.querySelector('.status-checkbox-ui');
    if (checkEl) {
      checkEl.innerHTML = isStateFound
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`
        : '';
    }
  }

  updateTabFilterIndicators() {
    document.querySelectorAll('.tab-button[data-tab]').forEach(btn => {
      const tab = btn.dataset.tab;
      const activeFilter = this.tabFilters[tab] || 'all';
      btn.classList.toggle('has-active-filter', activeFilter !== 'all');
    });

    const badge = document.getElementById('toolbar-filter-badge');
    if (badge) {
      const currentFilter = this.tabFilters[this.currentTab] || 'all';
      if (currentFilter === 'open') {
        badge.textContent = t('filter.badgeOpen');
        badge.style.display = 'inline-flex';
      } else if (currentFilter === 'closed') {
        badge.textContent = t('filter.badgeClosed');
        badge.style.display = 'inline-flex';
      } else {
        badge.textContent = '';
        badge.style.display = 'none';
      }
    }
  }

  bindTabFilterMenu() {
    const menu = document.getElementById('tab-filter-menu');
    const tabButtons = Array.from(document.querySelectorAll('.tab-button[data-tab]'))
      .filter(btn => btn.dataset.tab !== 'items');
    const filterBadge = document.getElementById('toolbar-filter-badge');

    if (filterBadge) {
      filterBadge.addEventListener('click', () => {
        if ((this.tabFilters[this.currentTab] || 'all') !== 'all') {
          this.tabFilters[this.currentTab] = 'all';
          this.renderCurrentTab();
        }
      });
    }

    if (!menu || !tabButtons.length) return;

    const FILTER_ICONS = {
      all: `<svg class="tab-filter-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 5.5 8 2.5l5.5 3L8 8.5l-5.5-3Z"></path><path d="M2.5 8.5 8 11.5l5.5-3"></path><path d="M2.5 11.5 8 14.5l5.5-3"></path></svg>`,
      open: `<svg class="tab-filter-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7.5" width="10" height="6" rx="1.5"></rect><path d="M5.5 7.5V5.2a2.5 2.5 0 0 1 4.8-.9"></path></svg>`,
      closed: `<svg class="tab-filter-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7.5" width="10" height="6" rx="1.5"></rect><path d="M5.5 7.5V5.2a2.5 2.5 0 0 1 5 0v2.3"></path><circle cx="8" cy="10.5" r="0.6" fill="currentColor"></circle></svg>`
    };

    let activeDrag = null;
    let suppressContextMenuUntil = 0;

    // Suppress native context menu during RMB hold-and-release and briefly after release
    window.addEventListener('contextmenu', (e) => {
      if (activeDrag || Date.now() < suppressContextMenuUntil) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);

    tabButtons.forEach(btn => {
      btn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
      });
    });

    const closeMenu = () => {
      if (activeDrag) {
        activeDrag.btn.classList.remove('is-filter-menu-target');
        window.removeEventListener('mousemove', activeDrag.onMouseMove, true);
        window.removeEventListener('mouseup', activeDrag.onMouseUp, true);
        window.removeEventListener('keydown', activeDrag.onKeyDown, true);
        window.removeEventListener('blur', activeDrag.onBlur);
        activeDrag = null;
      }
      menu.classList.add('dropdown-hidden');
      menu.style.visibility = '';
      menu.querySelectorAll('.tab-filter-option.is-hovered').forEach(el => el.classList.remove('is-hovered'));
      document.documentElement.classList.remove('tab-filter-menu-open');
    };

    const openForButton = (btn) => {
      const targetTab = btn.dataset.tab;
      if (!targetTab || targetTab === 'items') return;

      closeMenu();

      const list = storage.data[targetTab] || [];
      let openCount = 0;
      for (const card of list) {
        if (this.isCardOpened(card, targetTab)) openCount++;
      }
      const closedCount = list.length - openCount;
      const currentFilter = this.tabFilters[targetTab] || 'all';

      const options = [
        { key: 'all', label: t('filter.all'), count: list.length },
        { key: 'open', label: t('filter.open'), count: openCount },
        { key: 'closed', label: t('filter.closed'), count: closedCount }
      ];

      menu.innerHTML = '';

      options.forEach(item => {
        const opt = document.createElement('button');
        opt.type = 'button';
        opt.className = 'tab-filter-option';
        opt.dataset.filter = item.key;
        opt.setAttribute('role', 'menuitemradio');
        const isSelected = currentFilter === item.key;
        opt.classList.toggle('is-selected', isSelected);
        opt.setAttribute('aria-checked', isSelected ? 'true' : 'false');
        opt.innerHTML = `
          <span class="tab-filter-option-left">
            ${FILTER_ICONS[item.key] || ''}
            <span class="tab-filter-option-label">${item.label}</span>
          </span>
          <span class="tab-filter-count">${item.count}</span>
        `;
        menu.appendChild(opt);
      });

      menu.style.visibility = 'hidden';
      menu.classList.remove('dropdown-hidden');
      document.documentElement.classList.add('tab-filter-menu-open');
      btn.classList.add('is-filter-menu-target');

      const menuHeight = menu.offsetHeight || 104;
      const left = Math.round(btn.offsetLeft + btn.offsetWidth + 8);
      const btnCenterY = btn.offsetTop + btn.offsetHeight / 2;
      const top = Math.round(btnCenterY - menuHeight / 2);

      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
      menu.style.visibility = '';

      let hoveredOption = null;

      const updateHoverAtPoint = (clientX, clientY) => {
        const hit = document.elementFromPoint(clientX, clientY)?.closest?.('.tab-filter-option');
        let nextHovered = (hit && menu.contains(hit)) ? hit : null;

        if (!nextHovered) {
          const zoom = parseFloat(document.documentElement.style.zoom) || 1;
          const mRect = menu.getBoundingClientRect();
          if (
            clientX >= mRect.left - 2 * zoom &&
            clientX <= mRect.right + 28 * zoom &&
            clientY >= mRect.top - 6 * zoom &&
            clientY <= mRect.bottom + 6 * zoom
          ) {
            let bestDist = Infinity;
            menu.querySelectorAll('.tab-filter-option').forEach(opt => {
              const r = opt.getBoundingClientRect();
              const dist = Math.abs(clientY - (r.top + r.height / 2));
              if (dist < bestDist) {
                bestDist = dist;
                nextHovered = opt;
              }
            });
          }
        }

        if (nextHovered !== hoveredOption) {
          if (hoveredOption) hoveredOption.classList.remove('is-hovered');
          if (nextHovered) nextHovered.classList.add('is-hovered');
          hoveredOption = nextHovered;
        }
        return hoveredOption;
      };

      const onMouseMove = (e) => {
        updateHoverAtPoint(e.clientX, e.clientY);
      };

      const onMouseUp = (e) => {
        if (e.button !== 2) return;
        const chosen = updateHoverAtPoint(e.clientX, e.clientY) || hoveredOption;
        const selectedFilter = chosen?.dataset?.filter;
        suppressContextMenuUntil = Date.now() + 250;
        closeMenu();
        if (selectedFilter) {
          this.tabFilters[targetTab] = selectedFilter;
          this.setActiveTab(targetTab);
          this.renderCurrentTab();
        }
      };

      const onKeyDown = (e) => {
        if (e.key === 'Escape') {
          suppressContextMenuUntil = Date.now() + 250;
          closeMenu();
        }
      };

      const onBlur = () => {
        closeMenu();
      };

      activeDrag = { btn, onMouseMove, onMouseUp, onKeyDown, onBlur };
      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('mouseup', onMouseUp, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('blur', onBlur);
    };

    tabButtons.forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        if (e.button !== 2) return;
        e.preventDefault();
        openForButton(btn);
      });
    });
  }

  // Quick Hints / Shortcuts Popover (replaces old top promo banner)
  bindMiniBanner() {
    const popover = document.getElementById('paste-instruction-banner');
    const toggleBtn = document.getElementById('btn-quick-hints');
    const closeBtn = document.getElementById('btn-close-banner');
    const restoreBtn = document.getElementById('btn-restore-banner');

    if (!popover) return;

    const setOpen = (open) => {
      popover.classList.toggle('banner-hidden', !open);
      if (toggleBtn) toggleBtn.classList.toggle('active', open);
    };

    // Always start tucked away so workspace opens cleanly without banner clutter
    setOpen(false);

    if (toggleBtn) {
      toggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        setOpen(popover.classList.contains('banner-hidden'));
      });
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        setOpen(false);
      });
    }

    if (restoreBtn) {
      restoreBtn.addEventListener('click', () => {
        const helpModal = document.getElementById('help-modal');
        if (helpModal) {
          helpModal.classList.add('modal-hidden');
          document.body.classList.remove('instruction-open');
        }
        setOpen(true);
      });
    }

    document.addEventListener('pointerdown', (e) => {
      if (popover.classList.contains('banner-hidden')) return;
      if (popover.contains(e.target)) return;
      if (toggleBtn && toggleBtn.contains(e.target)) return;
      setOpen(false);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !popover.classList.contains('banner-hidden')) {
        setOpen(false);
      }
    });
  }

  syncInstructionVideos(shouldPlay) {
    document.querySelectorAll('#help-modal .instruction-step-video').forEach((video) => {
      const panel = video.closest('.instruction-tab-panel');
      const panelVisible = !panel || !panel.hidden;
      if (shouldPlay && panelVisible) {
        video.muted = true;
        video.loop = true;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  bindModals() {
    // Large Instruction Modal (with blurred background)
    const helpModal = document.getElementById('help-modal');
    if (helpModal) {
      const guideBody = document.getElementById('instruction-modal-body');
      const guideTabs = Array.from(helpModal.querySelectorAll('.instruction-mode-tab'));
      const setGuideTab = (tabKey) => {
        guideTabs.forEach((tabBtn) => {
          const isActive = tabBtn.dataset.guideTab === tabKey;
          tabBtn.classList.toggle('active', isActive);
          tabBtn.setAttribute('aria-selected', isActive ? 'true' : 'false');
          const panelId = tabBtn.getAttribute('aria-controls');
          const panel = panelId ? document.getElementById(panelId) : null;
          if (panel) panel.hidden = !isActive;
        });
        if (guideBody) guideBody.scrollTop = 0;
        this.syncInstructionVideos(!helpModal.classList.contains('modal-hidden'));
      };

      guideTabs.forEach((tabBtn) => {
        tabBtn.addEventListener('click', () => {
          setGuideTab(tabBtn.dataset.guideTab);
        });
      });

      const closeInstructionModal = () => {
        helpModal.classList.add('modal-hidden');
        document.body.classList.remove('instruction-open');
        this.syncInstructionVideos(false);
      };

      helpModal.querySelector('.modal-backdrop')?.addEventListener('click', closeInstructionModal);
      helpModal.querySelector('.modal-close-btn')?.addEventListener('click', closeInstructionModal);
      helpModal.querySelector('.btn-close-help')?.addEventListener('click', closeInstructionModal);

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !helpModal.classList.contains('modal-hidden')) {
          closeInstructionModal();
        }
      });
    }

    // Settings Modal
    const settingsModal = document.getElementById('settings-modal');
    if (settingsModal) {
      const closeSettingsModal = () => {
        settingsModal.classList.add('modal-hidden');
      };

      settingsModal.querySelector('.modal-backdrop')?.addEventListener('click', closeSettingsModal);
      settingsModal.querySelector('#btn-close-settings-x')?.addEventListener('click', closeSettingsModal);
      settingsModal.querySelector('.btn-close-settings')?.addEventListener('click', closeSettingsModal);

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !settingsModal.classList.contains('modal-hidden')) {
          closeSettingsModal();
        }
      });

      // Language Switcher Dropdown
      const langSelect = document.getElementById('select-ui-lang');
      if (langSelect) {
        langSelect.value = getLang();
        langSelect.addEventListener('change', (e) => {
          const val = e.target.value;
          setLang(val);
          pasteHandler.showToast(t('settings.toastLangChanged'), 'info');
        });
      }

      // UI Scale Dropdown
      const scaleSelect = document.getElementById('select-ui-scale');
      if (scaleSelect) {
        scaleSelect.addEventListener('change', (e) => {
          const val = e.target.value;
          this.applyUiScale(val);
          pasteHandler.showToast(t('settings.toastScale', { pct: Math.round(parseFloat(val) * 100) }), 'info');
        });
      }
    }

    // Add Card Modal
    const addCardModal = document.getElementById('add-card-modal');
    if (addCardModal) {
      addCardModal.querySelector('.modal-backdrop').addEventListener('click', () => addCardModal.classList.add('modal-hidden'));
      addCardModal.querySelector('.modal-close-btn').addEventListener('click', () => addCardModal.classList.add('modal-hidden'));
      addCardModal.querySelector('.btn-cancel-add-card').addEventListener('click', () => addCardModal.classList.add('modal-hidden'));

      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !addCardModal.classList.contains('modal-hidden')) {
          addCardModal.classList.add('modal-hidden');
        }
      });

      const form = document.getElementById('add-card-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = document.getElementById('new-card-name').value.trim();
        const location = document.getElementById('new-card-location').value.trim();
        const tab = document.getElementById('new-card-tab').value;

        if (!name) return;

        storage.addCard(tab, {
          name,
          location: location || t('addCard.defaultLocation'),
          avatar: tab === 'merchants' ? './assets/images/merchant_melentia.jpg' : tab === 'bosses' ? './assets/images/arena_last_giant.jpg' : './assets/images/location_majula.jpg',
          status: tab === 'bosses' ? { defeated: false, asceticCount: 0, isImportant: false } : tab === 'merchants' ? { hasGift: false, isImportant: false } : { explored: false, isImportant: false },
          spawnedBoss: tab === 'bosses' ? { id: "unknown", name: "Босспит не исследован", icon: "❓", category: "Неизвестно" } : null
        });

        form.reset();
        addCardModal.classList.add('modal-hidden');
        pasteHandler.showToast(t('addCard.toastAdded', { name }), 'success');
      });
    }
  }

  openAddCardModal() {
    const addCardModal = document.getElementById('add-card-modal');
    if (addCardModal) {
      document.getElementById('new-card-tab').value = this.currentTab;
      addCardModal.classList.remove('modal-hidden');
      document.getElementById('new-card-name').focus();
    }
  }

  renderAll() {
    this.renderCurrentTab();
    this.updateStats();
  }

  updateStats() {
    const statsEl = document.getElementById('header-stats');
    if (!statsEl) return;

    const data = storage.data;
    const merchantsCount = data.merchants ? data.merchants.length : 0;
    const bossesCount = data.bosses ? data.bosses.length : 0;
    const locationsCount = data.locations ? data.locations.length : 0;

    let totalScreens = 0;
    ['merchants', 'bosses', 'locations'].forEach(t => {
      (data[t] || []).forEach(c => {
        (c.slots || []).forEach(s => {
          if (s.image) totalScreens++;
        });
      });
    });

    statsEl.innerHTML = `
      <span class="stat-pill">&#128081; ${t('stats.cards')}: <strong>${merchantsCount + bossesCount + locationsCount}</strong></span>
      <span class="stat-pill">&#128248; ${t('stats.screens')}: <strong>${totalScreens}</strong></span>
    `;
  }

  renderCurrentTab() {
    const container = document.getElementById('main-content-container');
    if (!container) return;

    this._syncTopHeaderItemsMode(this.currentTab === 'items');

    this.updateTabFilterIndicators();
    this.syncSearchCategoryUi();

    const TAB_TITLES = {
      merchants: t('nav.merchants'),
      bosses: t('nav.bosses'),
      locations: t('nav.locations'),
      items: t('nav.items')
    };
    const titleEl = document.getElementById('toolbar-section-title');
    if (titleEl) titleEl.textContent = TAB_TITLES[this.currentTab] || t('toolbar.trackerFallback');

    if (this.currentTab === 'items') {
      detachShopTiles();
      this.renderItemSearchTab(container);
      return;
    }

    const list = storage.data[this.currentTab] || [];
    const normSearch = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');
    const rawQuery = normSearch((this.searchQuery || '').trim());
    const activeFilter = this.tabFilters[this.currentTab] || 'all';
    const activeShopCategory = this.getActiveCategoryFilter();

    // Filter items
    const filtered = list.filter(card => {
      if (activeFilter === 'open' && !this.isCardOpened(card, this.currentTab)) return false;
      if (activeFilter === 'closed' && this.isCardOpened(card, this.currentTab)) return false;
      if (activeShopCategory && !this.cardHasShopCategory(card, activeShopCategory)) return false;
      if (!rawQuery) return true;

      const isArenaSearch = /^(?:арена|arena)\b/i.test(rawQuery);
      const subQuery = isArenaSearch ? rawQuery.replace(/^(?:арена|arena)\s*/i, '').trim() : rawQuery;

      const arenaText = normSearch(getCardSearchHaystack(card, this.currentTab));
      const spawnedList = Array.isArray(card.spawnedBosses) && card.spawnedBosses.length
        ? card.spawnedBosses
        : (card.spawnedBoss && card.spawnedBoss.id && card.spawnedBoss.id !== 'unknown' ? [card.spawnedBoss] : []);
      const bossText = spawnedList.length
        ? normSearch(spawnedList.map(sb => getBossSearchText(sb)).join(' '))
        : '';

      if (isArenaSearch) {
        // If the user literally typed just "арена"/"arena", match all arenas in bosses tab
        if (!subQuery) {
          if (this.currentTab === 'bosses') return true;
          return arenaText.includes('арена') || arenaText.includes('arena');
        }

        // Substring match on arena name, original boss name, location
        if (arenaText.includes(subQuery)) return true;

        // Word-level match
        const words = subQuery.split(/\s+/).filter(Boolean);
        const allWordsMatch = words.length > 0 && words.every(word => {
          if (arenaText.includes(word)) return true;
          const s = stemRussianWord(word);
          if (s.length >= 3 && arenaText.includes(s)) return true;
          return false;
        });
        if (allWordsMatch) return true;

        // Tag matching for subQuery
        const matchTags = (card.tags || []).some(tId => {
          const tag = this.findTagDefinition(tId);
          const disp = tag ? getTagDisplay(tag) : null;
          return (disp && disp.searchText.toLowerCase().includes(subQuery)) || tId.toLowerCase().includes(subQuery);
        });
        if (matchTags) return true;

        return false;
      } else {
        if (arenaText.includes(rawQuery)) return true;
        if (bossText && bossText.includes(rawQuery)) return true;

        const words = rawQuery.split(/\s+/).filter(Boolean);
        const arenaWordsMatch = words.length > 0 && words.every(word => {
          if (arenaText.includes(word)) return true;
          const s = stemRussianWord(word);
          if (s.length >= 3 && arenaText.includes(s)) return true;
          return false;
        });
        if (arenaWordsMatch) return true;

        const bossWordsMatch = Boolean(bossText) && words.length > 0 && words.every(word => {
          if (bossText.includes(word)) return true;
          const s = stemRussianWord(word);
          if (s.length >= 3 && bossText.includes(s)) return true;
          return false;
        });
        if (bossWordsMatch) return true;

        const matchTags = (card.tags || []).some(tId => {
          const tag = this.findTagDefinition(tId);
          const disp = tag ? getTagDisplay(tag) : null;
          return (disp && disp.searchText.toLowerCase().includes(rawQuery)) || tId.toLowerCase().includes(rawQuery);
        });
        return matchTags;
      }
    });

    // Sort merchants, bosses, and locations: A -> B -> C -> D -> plain Important -> regular
    if (this.currentTab === 'merchants' || this.currentTab === 'bosses' || this.currentTab === 'locations') {
      const TIER_ORDER = { A: 1, B: 2, C: 3, D: 4 };
      const getPriorityRank = (c) => {
        if (!c?.status?.isImportant) return 6;
        return TIER_ORDER[c.status.importantTier] || 5;
      };
      filtered.sort((a, b) => {
        const rankA = getPriorityRank(a);
        const rankB = getPriorityRank(b);
        if (rankA !== rankB) return rankA - rankB;
        if (rankA <= 5) {
          return (b.status?.importantAt || 0) - (a.status?.importantAt || 0);
        }
        return 0;
      });
    }

    const countEl = document.getElementById('toolbar-section-count');
    if (countEl) {
      countEl.textContent = (rawQuery || activeFilter !== 'all' || activeShopCategory)
        ? t('empty.countOf', { filtered: filtered.length, total: list.length })
        : `${list.length}`;
    }

    if (filtered.length === 0) {
      detachShopTiles();
      if (!rawQuery && activeShopCategory) {
        const activeCatObj = SHOP_CATEGORIES.find(c => c.id === activeShopCategory);
        const catLabel = getShopCategoryLabel(activeShopCategory, activeCatObj?.label || activeShopCategory);
        const isLocTab = this.currentTab === 'locations';
        container.innerHTML = `
          <div class="empty-state">
            <img src="./assets/images/empty_search_hollow.png" alt="" class="empty-state-img">
            <h3 class="empty-state-title">${isLocTab ? t('empty.catLocTitle') : t('empty.catShopTitle')}</h3>
            <p class="empty-state-desc"></p>
            <button type="button" class="bighat-btn btn-secondary btn-reset-shop-category">${t('empty.resetFilter')}</button>
          </div>
        `;
        const descEl = container.querySelector('.empty-state-desc');
        if (descEl) {
          descEl.textContent = isLocTab
            ? t('empty.catLocDesc', { cat: catLabel })
            : t('empty.catShopDesc', { cat: catLabel });
        }
        container.querySelector('.btn-reset-shop-category')?.addEventListener('click', () => {
          this.setShopCategoryFilter(null);
        });
      } else if (!rawQuery && activeFilter !== 'all') {
        const emptyTitle = activeFilter === 'open' ? t('empty.openTitle') : t('empty.closedTitle');
        const emptyDesc = activeFilter === 'open' ? t('empty.openDesc') : t('empty.closedDesc');
        container.innerHTML = `
          <div class="empty-state">
            <img src="./assets/images/empty_search_hollow.png" alt="" class="empty-state-img">
            <h3 class="empty-state-title">${emptyTitle}</h3>
            <p class="empty-state-desc">${emptyDesc}</p>
            <button type="button" class="bighat-btn btn-secondary btn-reset-tab-filter">${t('empty.showAll')}</button>
          </div>
        `;
        container.querySelector('.btn-reset-tab-filter')?.addEventListener('click', () => {
          this.tabFilters[this.currentTab] = 'all';
          this.renderCurrentTab();
        });
      } else {
        container.innerHTML = `
          <div class="empty-state">
            <img src="./assets/images/empty_search_hollow.png" alt="" class="empty-state-img">
            <h3 class="empty-state-title">${t('empty.searchTitle')}</h3>
            <p class="empty-state-desc"></p>
            <button type="button" class="bighat-btn btn-secondary" onclick="document.getElementById('search-clear').click()">${t('empty.resetSearch')}</button>
          </div>
        `;
        const descEl = container.querySelector('.empty-state-desc');
        if (descEl) descEl.textContent = t('empty.searchDesc', { query: rawQuery });
      }
      return;
    }

    const preservedCanvases = collectRenderedShopCanvases(container);
    detachShopTiles();
    container.innerHTML = '';
    const cardsWrapper = document.createElement('div');
    cardsWrapper.id = `${this.currentTab}-container`;
    cardsWrapper.className = 'cards-grid-container';

    filtered.forEach(card => {
      const cardEl = this.createCardElement(card, this.currentTab, preservedCanvases);
      cardsWrapper.appendChild(cardEl);
    });

    container.appendChild(cardsWrapper);
    this.updateAllScreenshotScales();
  }

  // Create Card Component (Wireframe 1, 2, 3)
  createCardElement(card, tab, preservedCanvases = null) {
    const isImportant = (tab === 'merchants' || tab === 'bosses' || tab === 'locations') && Boolean(card.status?.isImportant);
    const cardEl = document.createElement('div');
    cardEl.className = `tracker-card card-${tab} ${isImportant ? 'is-important' : ''}`;
    cardEl.dataset.cardId = card.id;

    const cardDisplayName = getCardDisplayName(card, tab);
    const cardDisplayRole = getCardDisplayRole(card, tab);
    const cardDisplayLocation = getCardDisplayLocation(card, tab);
    const cardDisplayCovenant = getCardDisplayCovenant(card);

    // Helper: Find Tag object
    const tagElements = (card.tags || []).map(tagId => {
      const tag = this.findTagDefinition(tagId);
      const disp = tag ? getTagDisplay(tag) : null;
      const name = disp ? disp.name : (tagId.startsWith('custom:') ? tagId.slice(7) : tagId.replace(/^custom_/, '').replace(/_/g, ' '));
      const hint = disp?.hint || '';
      const icon = tag && tag.icon ? tag.icon : './assets/images/ikonki_tegov/poleznoe.png';
      const isImg = icon && (icon.includes('/') || icon.endsWith('.png') || icon.endsWith('.jpg') || icon.endsWith('.svg'));
      const tooltip = hint ? `${name} - ${hint}` : name;
      return `
        <span class="tag-pill" data-tag-id="${tagId}" aria-label="${tooltip}">
          <span class="tag-pill-icon">
            ${isImg ? `<img src="${icon}" alt="${name}" class="tag-pill-icon-img" />` : icon}
          </span>
          <span class="tag-pill-label">${name}</span>
          <button type="button" class="tag-remove-btn" data-tag-id="${tagId}">&times;</button>
        </span>
      `;
    }).join('');

    // Left Column: Semantic Status Controls & Integrated Character Card
    const checkSvg = `
      <svg class="status-check-svg" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="3.5 8.5 6.5 11.5 12.5 4.5"></polyline>
      </svg>`;

    const starSvg = `
      <svg class="status-glyph-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
      </svg>`;

    const giftSvg = `
      <svg class="status-glyph-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <polyline points="20 12 20 22 4 22 4 12"></polyline>
        <rect width="20" height="5" x="2" y="7"></rect>
        <line x1="12" x2="12" y1="22" y2="7"></line>
        <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"></path>
        <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"></path>
      </svg>`;

    const flameSvg = `
      <svg class="status-glyph-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"></path>
      </svg>`;

    const mapPinSvg = `
      <svg class="char-loc-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"></path>
        <circle cx="12" cy="10" r="3"></circle>
      </svg>`;

    const makeLockGlyphSvg = (opened) => opened
      ? `<svg class="status-glyph-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 9.6-2"></path></svg>`
      : `<svg class="status-glyph-svg" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>`;

    const renderImportantControlHtml = (statusObj, label) => {
      const isImp = Boolean(statusObj?.isImportant);
      const tier = isImp && ['A', 'B', 'C', 'D'].includes(statusObj?.importantTier) ? statusObj.importantTier : null;
      const stripClass = isImp ? (tier ? 'has-tier' : 'is-enabled') : 'is-disabled';
      const cellsHtml = ['A', 'B', 'C', 'D'].map(letter =>
        `<span class="important-tier-cell ${tier === letter ? 'is-selected' : ''}" data-tier="${letter}">${letter}</span>`
      ).join('');
      return `
        <button type="button" class="status-box status-control-row status-box-important ${isImp ? 'active' : ''}" aria-pressed="${isImp}" data-status-key="isImportant" data-important-tier="${tier || ''}">
          <span class="status-control-left">
            ${starSvg}
            <span class="status-control-label">${label}</span>
          </span>
          <span class="important-tier-strip ${stripClass}" aria-hidden="true">${cellsHtml}</span>
        </button>
      `;
    };

    let isStateFound = false;
    let foundTooltip = '';
    let statusControlsHtml = '';

    if (tab === 'merchants') {
      const s = card.status || {};
      isStateFound = this.isCardOpened(card, 'merchants');
      foundTooltip = isStateFound ? t('card.foundMerchant') : t('card.notFoundMerchant');

      statusControlsHtml = `
        <div class="status-indicators merchant-status-indicators">
          <div class="status-box status-control-row status-box-found ${isStateFound ? 'is-found active' : 'not-found'}" role="status" aria-label="${foundTooltip}">
            <span class="status-control-left">
              ${makeLockGlyphSvg(isStateFound)}
              <span class="status-control-label">${t('card.statusFound')}</span>
            </span>
            <span class="status-checkbox-ui">${isStateFound ? checkSvg : ''}</span>
          </div>
          <button type="button" class="status-box status-control-row status-box-gift ${s.hasGift ? 'active' : ''}" role="checkbox" aria-checked="${Boolean(s.hasGift)}" data-status-key="hasGift">
            <span class="status-control-left">
              ${giftSvg}
              <span class="status-control-label">${t('card.statusGift')}</span>
            </span>
            <span class="status-checkbox-ui">${s.hasGift ? checkSvg : ''}</span>
          </button>
          ${renderImportantControlHtml(s, t('card.statusImportant'))}
        </div>
      `;
    } else if (tab === 'bosses') {
      const s = card.status || {};
      const isDefeated = Boolean(s.defeated);

      const asceticCount = typeof s.asceticCount === 'number' ? s.asceticCount : 0;
      const isAsceticActive = asceticCount > 0;

      statusControlsHtml = `
        <div class="status-indicators boss-status-indicators">
          <button type="button" class="status-box status-control-row status-box-defeated ${isDefeated ? 'active' : ''}" role="checkbox" aria-checked="${isDefeated}" data-status-key="defeated">
            <span class="status-control-left">
              ${makeLockGlyphSvg(isDefeated)}
              <span class="status-control-label">${t('card.statusDefeated')}</span>
            </span>
            <span class="status-checkbox-ui">${isDefeated ? checkSvg : ''}</span>
          </button>
          <button type="button" class="status-box status-control-row status-ascetic ${isAsceticActive ? 'active' : ''}" aria-pressed="${isAsceticActive}" data-status-key="asceticCount">
            <span class="status-control-left">
              ${flameSvg}
              <span class="status-control-label">${t('card.statusAscetic')}</span>
            </span>
            <span class="status-counter-badge">${isAsceticActive ? `+${asceticCount}` : '0'}</span>
          </button>
          ${renderImportantControlHtml(s, t('card.statusImportantDrop'))}
        </div>
      `;
    } else {
      const s = card.status || {};
      const hasAsceticMark = this.cardHasAsceticMarkedItem(card);
      isStateFound = (card.slots || []).some(slot => Boolean(slot.image)) || hasAsceticMark;
      foundTooltip = isStateFound ? t('card.foundLocation') : t('card.notFoundLocation');

      statusControlsHtml = `
        <div class="status-indicators location-status-indicators">
          <div class="status-box status-control-row status-box-found ${isStateFound ? 'is-found active' : 'not-found'}${hasAsceticMark ? ' has-ascetic-mark' : ''}" role="status" aria-label="${foundTooltip}">
            <span class="status-control-left">
              ${flameSvg}
              <span class="status-control-label">${t('card.statusAsh')}</span>
            </span>
            <span class="status-checkbox-ui">${isStateFound ? checkSvg : ''}</span>
          </div>
          <button type="button" class="status-box status-control-row status-box-explored ${s.explored ? 'active' : ''}" role="checkbox" aria-checked="${Boolean(s.explored)}" data-status-key="explored">
            <span class="status-control-left">
              ${mapPinSvg}
              <span class="status-control-label">${t('card.statusExplored')}</span>
            </span>
            <span class="status-checkbox-ui">${s.explored ? checkSvg : ''}</span>
          </button>
          ${renderImportantControlHtml(s, t('card.statusImportantLoot'))}
        </div>
      `;
    }

    // Right Column: Boss spawn banner (Tab 2 Bosses — shown instead of screenshot slots once explored)
    let isBossExplored = false;
    let showBossBanner = false;
    let bossSpawnRowHtml = '';
    if (tab === 'bosses') {
      const b = card.spawnedBoss || { id: "unknown", name: t('card.bosspitUnexplored'), icon: "unknown", category: t('card.unknownCategory') };
      const isKnown = Boolean(b.id && b.id !== 'unknown');
      isBossExplored = isKnown;
      showBossBanner = isKnown && !card.isBossSlotsMode;
      const spawnedList = Array.isArray(card.spawnedBosses) && card.spawnedBosses.length
        ? card.spawnedBosses
        : (isKnown ? [b] : []);
      const activeIdx = Math.min(Math.max(0, Number(card.activeSpawnedIndex) || 0), Math.max(0, spawnedList.length - 1));
      const activeBoss = spawnedList[activeIdx] || b;
      const activeBossName = getBossDisplayName(activeBoss);
      const activeBossCategory = getBossDisplayCategory(activeBoss);
      const isImg = activeBoss.icon && (activeBoss.icon.includes('/') || activeBoss.icon.endsWith('.jpg') || activeBoss.icon.endsWith('.png'));
      const unknownBossSvg = `
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"></path>
          <circle cx="12" cy="12" r="2.75"></circle>
        </svg>`;
      const asceticCount = typeof card.status?.asceticCount === 'number' ? card.status.asceticCount : 0;
      const soulInfo = getBossArenaSouls(card.id, asceticCount);
      const hpInfo = getBossHpInfo(activeBoss, asceticCount);
      const hpBadgeHtml = hpInfo !== null ? `
        <div class="boss-spawn-hp ${hpInfo.asceticCount > 0 ? 'is-scaled' : ''}">
          <svg class="boss-spawn-hp-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"></path>
          </svg>
          <span class="boss-spawn-pill-text">
            <span class="boss-spawn-hp-val">${formatNumber(hpInfo.hp)}</span>
            <span class="boss-spawn-hp-unit">HP</span>
          </span>
          ${hpInfo.asceticCount > 0 ? `<span class="boss-spawn-hp-mult">×${hpInfo.multiplier}</span>` : ''}
        </div>
      ` : '';
      const soulsBadgeHtml = soulInfo !== null ? `
        <div class="boss-spawn-souls ${soulInfo.asceticCount > 0 && soulInfo.baseSouls > 0 ? 'is-scaled' : ''}">
          <svg class="boss-spawn-souls-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M11 15h2a2 2 0 1 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 17"></path>
            <path d="m7 21 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a2 2 0 0 0-2.75-2.91l-4.2 3.9"></path>
            <path d="m2 16 6 6"></path>
            <circle cx="16" cy="9" r="2.9"></circle>
            <circle cx="6" cy="5" r="3"></circle>
          </svg>
          <span class="boss-spawn-pill-text">
            <span class="boss-spawn-souls-val">${formatNumber(soulInfo.souls)}</span>
            <span class="boss-spawn-souls-unit">${t('common.souls')}</span>
          </span>
          ${soulInfo.asceticCount > 0 && soulInfo.baseSouls > 0 ? `<span class="boss-spawn-souls-mult">×${soulInfo.multiplier}</span>` : ''}
        </div>
      ` : '';
      const headerBadgesHtml = (hpBadgeHtml || soulsBadgeHtml) ? `
        <div class="boss-spawn-header-badges">
          ${hpBadgeHtml}
          ${soulsBadgeHtml}
        </div>
      ` : '';
      const multiBarHtml = spawnedList.length > 1 ? `
        <div class="boss-spawn-multi-bar">
          ${spawnedList.map((sb, idx) => {
            const sbHasImg = sb.icon && (sb.icon.includes('/') || sb.icon.endsWith('.jpg') || sb.icon.endsWith('.png'));
            const sbName = getBossDisplayName(sb);
            return `
              <button type="button" class="boss-multi-pill ${idx === activeIdx ? 'is-active' : ''}" data-spawn-index="${idx}">
                ${sbHasImg ? `<img src="${sb.icon}" alt="" class="boss-multi-pill-icon" decoding="sync" />` : ''}
                <span class="boss-multi-pill-name">${sbName}</span>
                ${sb.count > 1 ? `<span class="boss-multi-pill-count">×${sb.count}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
      ` : '';

      const isDefeated = Boolean(card.status?.defeated);
      const dropData = (showBossBanner && isDefeated) ? getBossDropData(card.id, storage.data.randomizer) : null;
      const dropsPanelHtml = dropData ? this.renderBossDropsPanelHtml(dropData) : '';

      bossSpawnRowHtml = showBossBanner ? `
        <div class="boss-spawn-banner has-spawned-boss${dropsPanelHtml ? ' has-drops-panel' : ''}" data-card-id="${card.id}">
          <div class="boss-spawn-main">
            <div class="boss-spawn-header">
              <div class="boss-spawn-avatar">
                ${isImg ? `<img src="${activeBoss.icon}" alt="${activeBossName}" class="boss-spawn-avatar-img" decoding="sync" />` : unknownBossSvg}
              </div>
              <div class="boss-spawn-info">
                <span class="boss-spawn-label">${spawnedList.length > 1 ? t('card.spawnedBossMulti', { idx: activeIdx + 1, total: spawnedList.length }) : t('card.spawnedBossSingle')}</span>
                <strong class="boss-spawn-name">${activeBossName}${activeBoss.count > 1 ? `<span class="boss-spawn-count-badge">×${activeBoss.count}</span>` : ''}</strong>
              </div>
              ${headerBadgesHtml}
            </div>
            ${multiBarHtml}
            ${activeBoss.resistances ? renderResistancesHtml(activeBoss.resistances) : `<span class="boss-spawn-cat">${activeBossCategory}</span>`}
          </div>
          ${dropsPanelHtml}
          <button type="button" class="btn-clear-spawned-boss" data-card-id="${card.id}">
            <svg class="clear-boss-cross-svg" viewBox="0 0 10 10" width="10" height="10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none">
              <line x1="1.5" y1="1.5" x2="8.5" y2="8.5"></line>
              <line x1="8.5" y1="1.5" x2="1.5" y2="8.5"></line>
            </svg>
          </button>
        </div>
      ` : '';
    }

    // Right Column: Screenshot Slots
    const slotsHtml = (card.slots || []).map((slot, index) => {
      const hasValidImage = typeof slot.image === 'string' && (
        slot.image.startsWith('data:image') ||
        slot.image.startsWith('http') ||
        slot.image.startsWith('./') ||
        slot.image.startsWith('/') ||
        slot.image.startsWith('blob:')
      );
      const isPendingImage = !hasValidImage && (slot.image === 1 || slot.image === true);

      return `
        <div class="screenshot-slot ${hasValidImage ? 'has-image' : (isPendingImage ? 'is-loading' : 'is-empty')}" data-slot-id="${slot.id}" data-card-id="${card.id}" data-tab="${tab}">
          ${hasValidImage ? `
            <div class="slot-thumbnail-container">
              <img src="${slot.image}" alt="${t('card.screenshotAlt')}" class="slot-thumbnail" loading="lazy" onload="if(this.naturalWidth) { const s = parseFloat(document.documentElement.style.zoom) || 1; this.style.width = Math.round((this.naturalWidth / 1.5) / s) + 'px'; }" />
              <div class="slot-zoom-overlay-hint">
                <svg class="zoom-hint-icon-svg" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"></circle><line x1="10.5" y1="10.5" x2="14" y2="14"></line></svg>
                <span class="zoom-hint-text">${t('card.fullSize')}</span>
              </div>
              <button type="button" class="btn-delete-screen-corner">
                <svg class="clear-boss-cross-svg" viewBox="0 0 10 10" width="10" height="10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none">
                  <line x1="1.5" y1="1.5" x2="8.5" y2="8.5"></line>
                  <line x1="8.5" y1="1.5" x2="1.5" y2="8.5"></line>
                </svg>
              </button>
            </div>
          ` : isPendingImage ? `
            <div class="slot-loading-container">
              <div class="slot-loading-spinner-wrap">
                <span class="slot-loading-text">${t('card.loadingScreenshot')}</span>
              </div>
            </div>
          ` : `
            <div class="slot-empty-prompt">
              <div class="slot-empty-icon">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"></path>
                  <line x1="16" y1="5" x2="22" y2="5"></line>
                  <line x1="19" y1="2" x2="19" y2="8"></line>
                  <circle cx="9" cy="9" r="1.6"></circle>
                  <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>
                </svg>
              </div>
              <div class="slot-empty-texts">
                <span class="slot-empty-title">${t('card.addScreenshot')}</span>
                <span class="slot-paste-hint">${t('card.selectSlotHint')}</span>
              </div>
              <div class="slot-empty-actions">
                <button type="button" class="bighat-btn btn-upload-slot">
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M8 10V2.5"></path>
                    <path d="M5 5.5 8 2.5l3 3"></path>
                    <path d="M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2"></path>
                  </svg>
                  ${t('common.upload')}
                </button>
                ${index >= 3 ? `
                  <button type="button" class="btn-delete-empty-slot" data-slot-id="${slot.id}" data-card-id="${card.id}" data-tab="${tab}">&times;</button>
                ` : ''}
              </div>
            </div>
          `}
        </div>
      `;
    }).join('');

    const isAutoShop = (tab === 'merchants' || tab === 'locations') && Boolean(card.isAutoShop);
    const isAssembly = tab === 'merchants' && !isAutoShop && Boolean(card.isAssemblyMode);
    const assemblyBlocks = Array.isArray(card.assemblyBlocks) ? card.assemblyBlocks : [];
    const shopItems = Array.isArray(card.shopItems) ? card.shopItems : [];
    const activeShopCat = this.getActiveCategoryFilter(tab);
    const visibleShopBlocks = activeShopCat
      ? shopItems.map((block, index) => ({ block, index })).filter(({ block }) => block?.shopEntry && getItemCategory(block.shopEntry).id === activeShopCat)
      : shopItems.map((block, index) => ({ block, index }));
    const shopItemsHtml = visibleShopBlocks.map(({ block, index }) => `
      <div class="assembly-block-item rz-tile" data-block-id="${block.id}" data-index="${index}">
        <div class="assembly-block-content">
          <button type="button" class="assembly-thumb-container rz-thumb" aria-label="${t('card.viewShopAria')}"></button>
        </div>
      </div>
    `).join('');

    const assemblyBlocksHtml = assemblyBlocks.map((block, index) => {
      const hasValidImg = block.image && typeof block.image === 'string' && (
        block.image.startsWith('data:image') ||
        block.image.startsWith('http') ||
        block.image.startsWith('./') ||
        block.image.startsWith('/') ||
        block.image.startsWith('blob:')
      );
      const isPending = !hasValidImg && (block.image === 1 || block.image === true);

      return `
        <div class="assembly-block-item ${block.shopEntry ? 'rz-tile' : ''}" data-block-id="${block.id}" data-index="${index}">
          <!-- Screenshot content (scaled down by 2x in pixels, invariant to UI zoom) -->
          <div class="assembly-block-content">
            ${block.shopEntry ? `<button type="button" class="assembly-thumb-container rz-thumb" aria-label="${t('card.viewShopAria')}"></button>` : hasValidImg ? `
              <div class="assembly-thumb-container">
                <img src="${block.image}" alt="${t('card.screenshotAlt')}" class="assembly-block-thumb" loading="lazy" onload="if(this.naturalWidth) { const s = parseFloat(document.documentElement.style.zoom) || 1; this.style.width = Math.round((this.naturalWidth / 2) / s) + 'px'; }" />
                <div class="assembly-thumb-zoom-hint">
                  <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"></circle><line x1="10.5" y1="10.5" x2="14" y2="14"></line></svg>
                </div>
              </div>
            ` : isPending ? `
              <div class="assembly-thumb-loading">
                <span class="slot-loading-text">${t('card.loadingScreenshot')}</span>
              </div>
            ` : `
              <div class="assembly-thumb-empty">${t('card.noImage')}</div>
            `}
          </div>

          <!-- Right: Close / Delete button & Order tools -->
          <div class="assembly-block-right-actions">
            ${index > 0 ? `<button type="button" class="btn-block-action btn-block-up" data-block-id="${block.id}">▲</button>` : ''}
            ${index < assemblyBlocks.length - 1 ? `<button type="button" class="btn-block-action btn-block-down" data-block-id="${block.id}">▼</button>` : ''}
            <button type="button" class="btn-block-action btn-block-delete" data-block-id="${block.id}">&times;</button>
          </div>
        </div>
      `;
    }).join('');

    const roleMetaParts = [];
    if (cardDisplayRole) roleMetaParts.push(cardDisplayRole);
    else if (cardDisplayCovenant) roleMetaParts.push(t('card.covenantFmt', { covenant: cardDisplayCovenant }));
    if (card.dlc) roleMetaParts.push(`DLC: ${card.dlc}`);
    if (!roleMetaParts.length) {
      roleMetaParts.push(tab === 'merchants' ? t('card.roleMerchant') : tab === 'bosses' ? t('card.roleBossArena') : t('card.roleLocation'));
    }

    cardEl.innerHTML = `
      <!-- LEFT COLUMN (Unified Character Context Panel) -->
      <div class="card-left-column">
        <div class="card-left-sticky">
          <div class="char-portrait-stage">
            <img src="${card.avatar}" alt="${cardDisplayName}" class="card-avatar-img" decoding="sync" onerror="this.onerror=null;this.src='./assets/images/channel_logo.jpg'" />
            <div class="char-portrait-scrim" aria-hidden="true"></div>
            <div class="char-portrait-overlay">
              <h4 class="card-entity-name">${cardDisplayName}</h4>
              <div class="char-role-meta">${roleMetaParts.join(' · ')}</div>
            </div>
          </div>

          <div class="char-panel-body">
            ${cardDisplayLocation ? `
              <div class="char-location-row">
                ${mapPinSvg}
                <div class="card-entity-locations">
                  ${renderLocationBadgesHtml(cardDisplayLocation)}
                </div>
              </div>
              <div class="char-panel-divider" aria-hidden="true"></div>
            ` : ''}

            ${statusControlsHtml}
          </div>
        </div>
      </div>

      <!-- RIGHT COLUMN (Screenshot slots / Assembly / Boss View + tags) -->
      <div class="card-right-column">
        ${showBossBanner ? bossSpawnRowHtml : isAutoShop ? `
          <!-- Dedicated Auto Shop Container -->
          <div class="rz-shop-container" data-card-id="${card.id}" data-tab="${tab}">
            <div class="assembly-toolbar">
              <div class="assembly-toolbar-left">
                <span class="assembly-mode-tag">${tab === 'locations' ? t('card.locItemsMode') : t('card.merchantShopMode')}</span>
              </div>
              <div class="assembly-toolbar-actions">
                ${shopItems.length > 0 ? `
                  <button type="button" class="bighat-btn btn-xs btn-outline-danger btn-rz-shop-clear">
                    ${t('common.clear')}
                  </button>
                ` : ''}
              </div>
            </div>
            <div class="rz-shop-list ${shopItems.length === 0 ? 'is-empty' : ''}">
              ${shopItemsHtml}
            </div>
          </div>
        ` : isAssembly ? `
          <!-- Assembly Canvas Container -->
          <div class="assembly-canvas-container" data-card-id="${card.id}" data-tab="${tab}">
            <!-- Assembly Header Toolbar -->
            <div class="assembly-toolbar">
              <div class="assembly-toolbar-left">
                <span class="assembly-mode-tag">${t('card.assemblyModeTag')}</span>
              </div>
              <div class="assembly-toolbar-actions">
                ${assemblyBlocks.length > 0 ? `
                  <button type="button" class="bighat-btn btn-xs btn-outline-gold btn-assembly-preview">
                    ${t('card.previewAssembly')}
                  </button>
                  <button type="button" class="bighat-btn btn-xs btn-outline-gold btn-assembly-download">
                    ${t('card.downloadPng')}
                  </button>
                  <button type="button" class="bighat-btn btn-xs btn-outline-danger btn-assembly-clear">
                    ${t('common.clear')}
                  </button>
                ` : ''}
              </div>
            </div>

            <!-- Assembly Blocks List (Stacked vertically, each on a level below) -->
            <div class="assembly-blocks-list ${assemblyBlocks.length === 0 ? 'is-empty' : ''}">
              ${assemblyBlocksHtml}
            </div>

            <!-- Next-Level Paste Target Drop Zone -->
            <div class="assembly-paste-zone ${assemblyBlocks.length === 0 ? 'is-empty-zone' : ''}" data-card-id="${card.id}" data-tab="${tab}">
              <div class="assembly-paste-zone-inner">
                <div class="slot-empty-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7"></path>
                    <line x1="16" y1="5" x2="22" y2="5"></line>
                    <line x1="19" y1="2" x2="19" y2="8"></line>
                    <circle cx="9" cy="9" r="1.6"></circle>
                    <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"></path>
                  </svg>
                </div>
                <div class="assembly-paste-zone-info">
                  <span class="assembly-paste-zone-title">${t('card.addTabTitle')}</span>
                  <span class="assembly-paste-zone-sub">
                    ${t('card.addTabSub')}
                  </span>
                </div>
                <div class="assembly-paste-zone-actions">
                  <button type="button" class="bighat-btn btn-upload-slot btn-assembly-upload-file">
                    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M8 10V2.5"></path>
                      <path d="M5 5.5 8 2.5l3 3"></path>
                      <path d="M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2"></path>
                    </svg>
                    ${t('common.upload')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        ` : `
          <!-- Screenshot Slots List -->
          <div class="screenshot-slots-container">
            ${slotsHtml}
          </div>
        `}

        ${tab === 'merchants' ? `
          <!-- Slot & Assembly Actions Row (Side-by-side buttons) -->
          <div class="card-slot-actions-row">
            ${isAssembly ? `
              <button type="button" class="btn-toggle-assembly-mode is-active" data-card-id="${card.id}" data-tab="${tab}">
                ${t('common.back')}
              </button>
            ` : `
              ${supportsShop(card) && !(isAutoShop && shopItems.length > 0) ? `<button type="button" class="bighat-btn btn-outline-gold rz-build"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 16h6"></path><path d="M19 13v6"></path><path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"></path><path d="m7.5 4.27 9 5.15"></path><polyline points="3.29 7 12 12 20.71 7"></polyline><line x1="12" x2="12" y1="22" y2="12"></line></svg>${t('card.autoFillShop')}</button>` : ''}
              ${isAutoShop ? `
                <button type="button" class="btn-exit-auto-shop" data-card-id="${card.id}" data-tab="${tab}">
                  ${t('card.toSlots')}
                </button>
              ` : ''}
              <button type="button" class="btn-toggle-assembly-mode" data-card-id="${card.id}" data-tab="${tab}">
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="2" y="2.5" width="12" height="8.5" rx="1.5"></rect>
                  <path d="M5.5 13.5h5"></path>
                  <path d="M8 11v2.5"></path>
                </svg>
                ${t('card.toAssemblyMode')}
              </button>
            `}
          </div>
        ` : tab === 'bosses' ? `
          <div class="card-slot-actions-row">
            ${showBossBanner ? `
              <button type="button" class="btn-exit-auto-shop btn-boss-to-slots" data-card-id="${card.id}" data-tab="${tab}">
                ${t('card.toSlots')}
              </button>
            ` : `
              <button type="button" class="bighat-btn btn-outline-gold rz-build btn-explore-bosspit" data-card-id="${card.id}" data-tab="${tab}">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7.5"></circle>
                  <path d="m20.5 20.5-4.3-4.3"></path>
                </svg>
                ${isBossExplored ? t('card.backToBoss') : t('card.markBosspitExplored')}
              </button>
            `}
          </div>
        ` : tab === 'locations' ? `
          <div class="card-slot-actions-row">
            ${supportsLocationItems(card) && !(isAutoShop && shopItems.length > 0) ? `
              <button type="button" class="bighat-btn btn-outline-gold rz-build btn-location-items" data-card-id="${card.id}" data-tab="${tab}">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M16 16h6"></path>
                  <path d="M19 13v6"></path>
                  <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14"></path>
                  <path d="m7.5 4.27 9 5.15"></path>
                  <polyline points="3.29 7 12 12 20.71 7"></polyline>
                  <line x1="12" x2="12" y1="22" y2="12"></line>
                </svg>
                ${t('card.showAllItems')}
              </button>
            ` : ''}
            ${isAutoShop ? `
              <button type="button" class="btn-exit-auto-shop" data-card-id="${card.id}" data-tab="${tab}">
                ${t('card.toSlots')}
              </button>
            ` : ''}
          </div>
        ` : ''}

        <!-- Tags Bar (Wireframe 1 & 3) -->
        <div class="card-tags-footer">
          <div class="tags-list">
            ${tagElements}
            <button type="button" class="btn-add-tag" data-card-id="${card.id}" data-tab="${tab}">
              <svg class="btn-add-tag-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <line x1="8" y1="3" x2="8" y2="13"></line>
                <line x1="3" y1="8" x2="13" y2="8"></line>
              </svg>
            </button>
          </div>
        </div>
      </div>
    `;

    // Bind card interactive events
    this.attachCardEventListeners(cardEl, card, tab, preservedCanvases);

    return cardEl;
  }

  scrollCardToTop(cardId, { onlyIfAbove = false } = {}) {
    if (!cardId) return;
    const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(cardId)
      : String(cardId).replace(/"/g, '\\"');
    const targetCard = document.querySelector(`.tracker-card[data-card-id="${escapedId}"]`);
    if (!targetCard) return;

    if (onlyIfAbove) {
      const headerBottom = document.querySelector('.app-header')?.getBoundingClientRect().bottom || 60;
      if (targetCard.getBoundingClientRect().top >= headerBottom) {
        return;
      }
    }

    targetCard.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  moveCursorToImportantTarget(cardId, tier) {
    if (!cardId || !document.hasFocus()) return;
    if (!window.__TAURI_INTERNALS__ || !window.__TAURI__?.core?.invoke) return;
    const escapedId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
      ? CSS.escape(cardId)
      : String(cardId).replace(/"/g, '\\"');
    const cardEl = document.querySelector(`.tracker-card[data-card-id="${escapedId}"]`);
    if (!cardEl) return;

    const targetEl = ['A', 'B', 'C', 'D'].includes(tier)
      ? cardEl.querySelector(`.status-box-important .important-tier-cell[data-tier="${tier}"]`)
      : cardEl.querySelector('.status-box-important');
    if (!targetEl) return;

    const rect = targetEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const x = Math.round(rect.left + rect.width / 2);
    const y = Math.round(rect.top + rect.height / 2);
    window.__TAURI__.core.invoke('set_cursor_position', { x, y }).catch(() => {});
  }

  ensureGiftInfoPopover() {
    if (this.giftInfoPopoverEl && document.body.contains(this.giftInfoPopoverEl)) {
      return this.giftInfoPopoverEl;
    }
    const existing = document.getElementById('gift-info-popover');
    if (existing) {
      this.giftInfoPopoverEl = existing;
      return existing;
    }
    const pop = document.createElement('div');
    pop.id = 'gift-info-popover';
    pop.className = 'gift-info-popover dropdown-hidden';
    pop.setAttribute('role', 'tooltip');
    pop.setAttribute('aria-hidden', 'true');
    document.body.appendChild(pop);
    this.giftInfoPopoverEl = pop;
    return pop;
  }

  positionGiftInfoPopover(triggerEl) {
    const pop = this.ensureGiftInfoPopover();
    if (!triggerEl || !pop || pop.classList.contains('dropdown-hidden')) return;

    const zoom = parseFloat(document.documentElement.style.zoom) || parseFloat(getComputedStyle(document.documentElement).zoom) || 1;
    const rect = triggerEl.getBoundingClientRect();
    const btnLeft = rect.left / zoom;
    const btnTop = rect.top / zoom;
    const btnBottom = rect.bottom / zoom;
    const viewportW = window.innerWidth / zoom;
    const viewportH = window.innerHeight / zoom;

    const popW = pop.offsetWidth || 260;
    const popH = pop.offsetHeight || 120;

    let left = Math.max(12, Math.min(btnLeft, viewportW - popW - 12));
    let top = btnBottom + 6;
    if (top + popH > viewportH - 12 && btnTop - popH - 6 >= 12) {
      top = btnTop - popH - 6;
      pop.classList.add('open-upwards');
    } else {
      pop.classList.remove('open-upwards');
      top = Math.max(12, Math.min(top, viewportH - popH - 12));
    }

    pop.style.left = `${Math.round(left)}px`;
    pop.style.top = `${Math.round(top)}px`;
  }

  createPopoverItemRow(item) {
    const iconPath = item.iconFile || getDropIconPathSync(item);
    const isFav = isTierlistFavorite({ name: item.name, itemId: item.itemId ?? item.equipId });
    const row = document.createElement('div');
    row.className = `gift-popover-item${isFav ? ' is-tier-fav' : ''}`;

    const thumb = document.createElement('div');
    thumb.className = `gift-popover-item-thumb${iconPath ? '' : ' is-fallback'}`;
    if (iconPath) {
      const img = document.createElement('img');
      img.className = 'gift-popover-item-icon';
      img.src = `./Icons_ds2/${iconPath}`;
      img.alt = '';
      img.decoding = 'sync';
      thumb.appendChild(img);
    } else {
      thumb.innerHTML = `
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
          <path d="m3.3 7 8.7 5 8.7-5"></path>
          <path d="M12 22V12"></path>
        </svg>`;
    }

    const nameSpan = document.createElement('span');
    nameSpan.className = 'gift-popover-item-name';
    nameSpan.textContent = getItemDisplayName(item);

    const children = [thumb, nameSpan];
    if (isFav) {
      const starSpan = document.createElement('span');
      starSpan.className = 'gift-popover-fav-star';
      starSpan.setAttribute('aria-label', t('tierlist.inTierlistAria'));
      starSpan.innerHTML = `<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
      children.push(starSpan);
    }

    if (item.quantity === '∞' || item.quantity != null) {
      const qtySpan = document.createElement('span');
      qtySpan.className = 'gift-popover-item-qty';
      qtySpan.textContent = item.quantity === '∞' ? '∞' : `x${item.quantity}`;
      children.push(qtySpan);
    }

    row.append(...children);
    return row;
  }

  showGiftInfoPopover(triggerEl, cardId) {
    const data = getNpcGiftData(cardId, storage.data.randomizer);
    if (!data) return;

    const pop = this.ensureGiftInfoPopover();
    pop.classList.remove('is-shop-item-peek');
    pop.replaceChildren();

    const condSection = document.createElement('div');
    condSection.className = 'gift-popover-section';
    const condLabel = document.createElement('div');
    condLabel.className = 'gift-popover-label';
    condLabel.textContent = t('popover.giftCondLabel');
    const condText = document.createElement('div');
    condText.className = 'gift-popover-condition';
    condText.textContent = data.condition;
    condSection.append(condLabel, condText);

    const divider = document.createElement('div');
    divider.className = 'gift-popover-divider';

    const itemsSection = document.createElement('div');
    itemsSection.className = 'gift-popover-section';
    const itemsLabel = document.createElement('div');
    itemsLabel.className = 'gift-popover-label';
    itemsLabel.textContent = data.isMultiQuest ? t('popover.giftQuestRewards') : t('popover.giftSingle');
    itemsSection.appendChild(itemsLabel);

    if (data.groups.length > 0) {
      const list = document.createElement('div');
      list.className = 'gift-popover-items';

      for (const group of data.groups) {
        const container = group.label ? document.createElement('div') : list;
        if (group.label) {
          container.className = 'gift-popover-quest-group';
          const qLabel = document.createElement('div');
          qLabel.className = 'gift-popover-quest-label';
          qLabel.textContent = group.label;
          container.appendChild(qLabel);
        }

        for (const item of group.items) {
          container.appendChild(this.createPopoverItemRow(item));
        }

        if (group.label) list.appendChild(container);
      }

      itemsSection.appendChild(list);
    } else {
      const empty = document.createElement('div');
      empty.className = 'gift-popover-empty';
      empty.textContent = data.hasGeneration
        ? t('popover.giftNotFound')
        : t('popover.giftNeedGen');
      itemsSection.appendChild(empty);
    }

    pop.append(condSection, divider, itemsSection);
    pop.style.visibility = 'hidden';
    pop.classList.remove('dropdown-hidden');
    pop.setAttribute('aria-hidden', 'false');
    this.positionGiftInfoPopover(triggerEl);
    pop.style.visibility = '';
  }

  renderBossDropsPanelHtml(dropData) {
    if (!dropData) return '';
    const fallbackIconSvg = `
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
        <path d="m3.3 7 8.7 5 8.7-5"></path>
        <path d="M12 22V12"></path>
      </svg>`;
    const starSvg = `<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;

    let bodyHtml = '';
    if (dropData.items.length > 0) {
      const rowsHtml = dropData.items.map(item => {
        const iconPath = getDropIconPathSync(item);
        const isFav = isTierlistFavorite({ name: item.name, itemId: item.itemId });
        const thumbHtml = iconPath
          ? `<div class="boss-drop-item-thumb"><img src="./Icons_ds2/${escapeHtml(iconPath)}" alt="" class="boss-drop-item-icon" loading="lazy" /></div>`
          : `<div class="boss-drop-item-thumb is-fallback">${fallbackIconSvg}</div>`;
        const favHtml = isFav ? `<span class="boss-drop-fav-star" aria-label="${escapeHtml(t('tierlist.inTierlistAria'))}">${starSvg}</span>` : '';
        return `
          <div class="boss-drop-item-row${isFav ? ' is-tier-fav' : ''}">
            ${thumbHtml}
            <span class="boss-drop-item-name">${escapeHtml(getItemDisplayName(item))}</span>
            ${favHtml}
            <span class="boss-drop-item-qty">×${escapeHtml(item.quantity)}</span>
          </div>
        `;
      }).join('');
      bodyHtml = `<div class="boss-drops-list">${rowsHtml}</div>`;
    } else {
      const emptyText = dropData.hasGeneration
        ? (dropData.emptyNote || t('popover.dropNotFound'))
        : t('popover.dropNeedGen');
      bodyHtml = `<div class="boss-drops-empty">${escapeHtml(emptyText)}</div>`;
    }

    const noteHtml = dropData.note
      ? `<div class="boss-drops-note">${escapeHtml(dropData.note)}</div>`
      : '';

    return `
      <div class="boss-drops-panel">
        <div class="boss-drops-panel-label">${escapeHtml(t('popover.bossDropsPanelLabel'))}</div>
        ${bodyHtml}
        ${noteHtml}
      </div>
    `;
  }

  showBossDropPopover(triggerEl, cardId) {
    const data = getBossDropData(cardId, storage.data.randomizer);
    if (!data) return;

    const pop = this.ensureGiftInfoPopover();
    pop.classList.remove('is-shop-item-peek');
    pop.replaceChildren();

    const itemsSection = document.createElement('div');
    itemsSection.className = 'gift-popover-section';
    const itemsLabel = document.createElement('div');
    itemsLabel.className = 'gift-popover-label';
    itemsLabel.textContent = t('popover.bossDropsPopoverLabel');
    itemsSection.appendChild(itemsLabel);

    if (data.items.length > 0) {
      const list = document.createElement('div');
      list.className = 'gift-popover-items';
      for (const item of data.items) {
        list.appendChild(this.createPopoverItemRow(item));
      }
      itemsSection.appendChild(list);
    } else {
      const empty = document.createElement('div');
      empty.className = 'gift-popover-empty';
      empty.textContent = data.hasGeneration
        ? (data.emptyNote || t('popover.dropNotFound'))
        : t('popover.dropNeedGenArena');
      itemsSection.appendChild(empty);
    }

    pop.appendChild(itemsSection);

    if (data.note) {
      const divider = document.createElement('div');
      divider.className = 'gift-popover-divider';
      const noteEl = document.createElement('div');
      noteEl.className = 'gift-popover-note';
      noteEl.textContent = data.note;
      pop.append(divider, noteEl);
    }

    pop.style.visibility = 'hidden';
    pop.classList.remove('dropdown-hidden');
    pop.setAttribute('aria-hidden', 'false');
    this.positionGiftInfoPopover(triggerEl);
    pop.style.visibility = '';
  }

  /**
   * Shows Hold-LMB popover detailing where a randomized location pickup is found and what it replaced.
   */
  showLocationItemPopover(triggerEl, entry) {
    if (!entry) return;
    const pop = this.ensureGiftInfoPopover();
    pop.classList.remove('is-shop-item-peek');
    pop.replaceChildren();

    const itemSection = document.createElement('div');
    itemSection.className = 'gift-popover-section';
    itemSection.appendChild(this.createPopoverItemRow(entry));
    const simpleDesc = getItemSimpleDescription(entry);
    if (simpleDesc) {
      const simpleEl = document.createElement('div');
      simpleEl.className = 'gift-popover-item-desc';
      simpleEl.textContent = simpleDesc;
      itemSection.appendChild(simpleEl);
    }
    pop.appendChild(itemSection);

    const div1 = document.createElement('div');
    div1.className = 'gift-popover-divider';
    const locSection = document.createElement('div');
    locSection.className = 'gift-popover-section';
    const locLabel = document.createElement('div');
    locLabel.className = 'gift-popover-label';
    locLabel.textContent = t('popover.locWhere');
    locSection.appendChild(locLabel);

    if (entry.location) {
      const locTag = document.createElement('div');
      locTag.className = 'gift-popover-loc-tag';
      locTag.textContent = translateLocationTag(entry.location);
      locSection.appendChild(locTag);
    }

    const descEl = document.createElement('div');
    descEl.className = 'gift-popover-condition';
    descEl.textContent = translateLocationDescription(entry.description) || t('popover.locNoDesc');
    locSection.appendChild(descEl);
    pop.append(div1, locSection);

    if (entry.original) {
      const div2 = document.createElement('div');
      div2.className = 'gift-popover-divider';
      const origSection = document.createElement('div');
      origSection.className = 'gift-popover-section';
      const origLabel = document.createElement('div');
      origLabel.className = 'gift-popover-label';
      origLabel.textContent = t('popover.locOriginal');
      origSection.appendChild(origLabel);

      const origList = document.createElement('div');
      origList.className = 'gift-popover-items';
      const parsedOrigItems = [];
      if (/^x3$/i.test(entry.original.trim()) && /wooden chest in the cathedral of blue/i.test(entry.description || '')) {
        parsedOrigItems.push({ name: 'Cracked Blue Eye Orb', qty: '3' });
      } else {
        for (const rawPart of entry.original.split(/\s*,\s*/).map(s => s.trim()).filter(Boolean)) {
          const orphanQty = rawPart.match(/^x(\d+)$/i);
          if (orphanQty && parsedOrigItems.length && !parsedOrigItems[parsedOrigItems.length - 1].qty) {
            parsedOrigItems[parsedOrigItems.length - 1].qty = orphanQty[1];
            continue;
          }
          const m = rawPart.match(/^(.+?)(?:\s+x(\d+))?$/i);
          if (m) parsedOrigItems.push({ name: m[1].trim(), qty: m[2] || null });
        }
      }
      for (const origItem of parsedOrigItems) {
        const origIconPath = getDropIconPathSync({ name: origItem.name });
        const origRow = document.createElement('div');
        origRow.className = 'gift-popover-original-row';
        const thumb = document.createElement('div');
        thumb.className = `gift-popover-item-thumb${origIconPath ? '' : ' is-fallback'}`;
        if (origIconPath) {
          const img = document.createElement('img');
          img.className = 'gift-popover-item-icon';
          img.src = `./Icons_ds2/${origIconPath}`;
          img.alt = '';
          img.decoding = 'sync';
          thumb.appendChild(img);
        } else {
          thumb.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
              <path d="m3.3 7 8.7 5 8.7-5"></path>
              <path d="M12 22V12"></path>
            </svg>`;
        }
        const origText = document.createElement('span');
        origText.className = 'gift-popover-original-name';
        origText.textContent = getItemDisplayName({ name: origItem.name });
        origRow.append(thumb, origText);
        if (origItem.qty) {
          const qtySpan = document.createElement('span');
          qtySpan.className = 'gift-popover-original-qty';
          qtySpan.textContent = `x${origItem.qty}`;
          origRow.appendChild(qtySpan);
        }
        origList.appendChild(origRow);
      }
      origSection.appendChild(origList);
      pop.append(div2, origSection);
    }

    if (entry.purchased) {
      const div3 = document.createElement('div');
      div3.className = 'gift-popover-divider';
      const noteEl = document.createElement('div');
      noteEl.className = 'gift-popover-note';
      noteEl.textContent = t('popover.locCollectedNote');
      pop.append(div3, noteEl);
    }

    pop.style.visibility = 'hidden';
    pop.classList.remove('dropdown-hidden');
    pop.setAttribute('aria-hidden', 'false');
    this.positionGiftInfoPopover(triggerEl);
    pop.style.visibility = '';
  }

  /**
   * Shows compact Hold-LMB popover displaying the hovered merchant shop item name.
   */
  showShopItemPopover(triggerEl, entry) {
    if (!entry) return;
    const pop = this.ensureGiftInfoPopover();
    pop.replaceChildren();
    pop.classList.add('is-shop-item-peek');

    const itemSection = document.createElement('div');
    itemSection.className = 'gift-popover-section';
    itemSection.appendChild(this.createPopoverItemRow(entry));
    const simpleDesc = getItemSimpleDescription(entry);
    if (simpleDesc) {
      const simpleEl = document.createElement('div');
      simpleEl.className = 'gift-popover-item-desc';
      simpleEl.textContent = simpleDesc;
      itemSection.appendChild(simpleEl);
    }
    pop.appendChild(itemSection);

    const extraParts = [];
    if (entry.trade) {
      const soulFull = getTradeSoulInfo(entry)?.full || entry.materialName || '';
      if (soulFull) extraParts.push(soulFull);
    }
    if (extraParts.length) {
      const divider = document.createElement('div');
      divider.className = 'gift-popover-divider';
      const noteEl = document.createElement('div');
      noteEl.className = 'gift-popover-note';
      noteEl.textContent = extraParts.join(' · ');
      pop.append(divider, noteEl);
    }

    pop.style.visibility = 'hidden';
    pop.classList.remove('dropdown-hidden');
    pop.setAttribute('aria-hidden', 'false');
    this.positionGiftInfoPopover(triggerEl);
    pop.style.visibility = '';
  }

  hideGiftInfoPopover() {
    if (!this.giftInfoPopoverEl) return;
    this.giftInfoPopoverEl.classList.add('dropdown-hidden');
    this.giftInfoPopoverEl.classList.remove('open-upwards', 'is-shop-item-peek');
    this.giftInfoPopoverEl.setAttribute('aria-hidden', 'true');
  }

  bindHoldPeekCheckbox(btn, { onQuickToggle, onShowPopover }) {
    if (!btn) return;
    const HOLD_DELAY_MS = 180;
    let suppressNextClick = false;

    const isInRightColumn = Boolean(btn.closest('.card-right-column'));

    btn.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      pasteHandler.clearActiveTarget();
      if (!isInRightColumn) {
        document.documentElement.classList.add('is-gift-pressing');
      }

      let sessionActive = true;
      let isPeeking = false;
      let wasLocked = false;
      let lockRequested = false;
      let holdTimer = null;

      const releaseLock = () => {
        if (document.pointerLockElement) {
          try {
            document.exitPointerLock?.();
          } catch (_) {}
        }
      };

      const requestLock = () => {
        if (!sessionActive || lockRequested || typeof btn.requestPointerLock !== 'function') return;
        lockRequested = true;
        try {
          const res = btn.requestPointerLock();
          if (res && typeof res.then === 'function') {
            res.then(() => {
              if (!sessionActive && document.pointerLockElement === btn) {
                releaseLock();
              }
            }).catch(() => {
              lockRequested = false;
            });
          }
        } catch (_) {
          lockRequested = false;
        }
      };

      const cleanup = () => {
        sessionActive = false;
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
        document.documentElement.classList.remove('is-gift-pressing', 'is-gift-peeking');
        btn.classList.remove('is-gift-peeking');
        this.hideGiftInfoPopover();
        window.removeEventListener('mouseup', onMouseUp, true);
        window.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('scroll', onScroll, true);
        document.removeEventListener('pointerlockchange', onPointerLockChange);
        releaseLock();
      };

      const enterPeekMode = () => {
        if (!sessionActive || isPeeking) return;
        isPeeking = true;
        document.documentElement.classList.add('is-gift-peeking');
        btn.classList.add('is-gift-peeking');
        onShowPopover(btn);
        requestLock();
      };

      const onPointerLockChange = () => {
        if (document.pointerLockElement === btn) {
          wasLocked = true;
          if (!sessionActive) {
            releaseLock();
          }
        } else if (wasLocked && sessionActive) {
          wasLocked = false;
          cleanup();
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 120);
        }
      };

      const onMouseUp = (ev) => {
        if (ev.button !== 0 || !sessionActive) return;
        const wasPeeking = isPeeking;
        cleanup();
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 120);
        if (!wasPeeking && btn.contains(ev.target)) {
          if (typeof onQuickToggle === 'function') onQuickToggle();
        }
      };

      const onKeyDown = (ev) => {
        if (ev.key === 'Escape' && sessionActive) {
          ev.preventDefault();
          ev.stopPropagation();
          cleanup();
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 120);
        }
      };

      const onBlur = () => {
        if (sessionActive) cleanup();
      };

      const onScroll = () => {
        if (sessionActive && isPeeking) {
          this.positionGiftInfoPopover(btn);
        }
      };

      holdTimer = setTimeout(enterPeekMode, HOLD_DELAY_MS);
      window.addEventListener('mouseup', onMouseUp, true);
      window.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('blur', onBlur);
      window.addEventListener('scroll', onScroll, true);
      document.addEventListener('pointerlockchange', onPointerLockChange);
    });

    btn.addEventListener('click', () => {
      if (suppressNextClick) {
        suppressNextClick = false;
        return;
      }
      if (typeof onQuickToggle === 'function') onQuickToggle();
    });
  }

  attachCardEventListeners(cardEl, card, tab, preservedCanvases = null) {
    const cardDisplayName = getCardDisplayName(card, tab);
    const canPeekGift = tab === 'merchants' && hasNpcGiftInfo(card.id);
    const canPeekBossDrop = tab === 'bosses' && hasBossDropInfo(card.id);

    // Status checkboxes click
    cardEl.querySelectorAll('.status-box').forEach(box => {
      box.addEventListener('click', () => {
        const key = box.dataset.statusKey;
        if (!key || key === 'isImportant' || (key === 'hasGift' && canPeekGift) || (key === 'defeated' && canPeekBossDrop)) return;
        storage.toggleStatus(tab, card.id, key);
      });
    });

    // Gift button for the 17 specified NPCs: quick click toggles checkbox; hold LMB shows gift info popover & hides cursor
    if (canPeekGift) {
      const giftBtn = cardEl.querySelector('.status-box-gift');
      this.bindHoldPeekCheckbox(giftBtn, {
        onQuickToggle: () => storage.toggleStatus(tab, card.id, 'hasGift'),
        onShowPopover: (btn) => this.showGiftInfoPopover(btn, card.id)
      });
    }

    // Defeated button for built-in boss arenas: quick click toggles defeated; hold LMB shows bosspit drop popover
    if (canPeekBossDrop) {
      const defeatedBtn = cardEl.querySelector('.status-box-defeated');
      this.bindHoldPeekCheckbox(defeatedBtn, {
        onQuickToggle: () => storage.toggleStatus(tab, card.id, 'defeated'),
        onShowPopover: (btn) => this.showBossDropPopover(btn, card.id)
      });
    }

    // Bonfire Ascetic button: RMB decrements down to 0
    const asceticBtn = cardEl.querySelector('.status-ascetic');
    if (asceticBtn) {
      asceticBtn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
        storage.toggleStatus(tab, card.id, 'asceticCount', -1);
      });
    }

    // Important button: quick click toggles plain Важный; hold & drag L/R picks tier (A-D)
    const importantBtn = cardEl.querySelector('.status-box-important');
    if (importantBtn) {
      const TIER_STEPS = [null, 'A', 'B', 'C', 'D'];
      const HOLD_DELAY_MS = 180;
      const DRAG_THRESHOLD_PX = 8;
      const STEP_PX = 24;
      let suppressNextClick = false;

      const applyTierPreview = (tier) => {
        importantBtn.classList.add('active', 'is-tier-scrubbing');
        const strip = importantBtn.querySelector('.important-tier-strip');
        if (!strip) return;
        strip.classList.remove('is-disabled', 'is-enabled', 'has-tier');
        strip.classList.add(tier ? 'has-tier' : 'is-enabled');
        strip.querySelectorAll('.important-tier-cell').forEach(cell => {
          cell.classList.toggle('is-selected', cell.dataset.tier === tier);
        });
      };

      importantBtn.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.target.closest('.important-tier-strip')) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        e.preventDefault();
        pasteHandler.clearActiveTarget();
        document.documentElement.classList.add('is-important-pressing');

        const wasImportant = Boolean(card.status?.isImportant);
        const initialTier = wasImportant && ['A', 'B', 'C', 'D'].includes(card.status?.importantTier)
          ? card.status.importantTier
          : null;
        const startIndex = Math.max(0, TIER_STEPS.indexOf(initialTier));
        const startX = e.clientX;
        const zoom = parseFloat(document.documentElement.style.zoom) || 1;
        const minDx = -(startIndex + 0.45) * STEP_PX;
        const maxDx = (TIER_STEPS.length - 1 - startIndex + 0.45) * STEP_PX;

        let sessionActive = true;
        let isScrubbing = false;
        let previewIndex = startIndex;
        let accumulatedDx = 0;
        let lastClientX = e.clientX;
        let wasLocked = false;
        let lockRequested = false;
        let justLocked = false;
        let holdTimer = null;

        const releaseLock = () => {
          if (document.pointerLockElement) {
            try {
              document.exitPointerLock?.();
            } catch (_) {}
          }
        };

        const requestLock = () => {
          if (!sessionActive || lockRequested || typeof importantBtn.requestPointerLock !== 'function') return;
          lockRequested = true;
          try {
            const res = importantBtn.requestPointerLock();
            if (res && typeof res.then === 'function') {
              res.then(() => {
                if (!sessionActive && document.pointerLockElement === importantBtn) {
                  releaseLock();
                }
              }).catch(() => {
                lockRequested = false;
              });
            }
          } catch (_) {
            lockRequested = false;
          }
        };

        const enterScrubMode = () => {
          if (isScrubbing || !sessionActive) return;
          isScrubbing = true;
          document.documentElement.classList.add('is-important-tier-scrubbing');
          applyTierPreview(TIER_STEPS[previewIndex]);
          requestLock();
        };

        const cleanup = () => {
          sessionActive = false;
          if (holdTimer) {
            clearTimeout(holdTimer);
            holdTimer = null;
          }
          document.documentElement.classList.remove('is-important-pressing', 'is-important-tier-scrubbing');
          window.removeEventListener('mousemove', onMouseMove, true);
          window.removeEventListener('mouseup', onMouseUp, true);
          window.removeEventListener('keydown', onKeyDown, true);
          window.removeEventListener('blur', onBlur);
          document.removeEventListener('pointerlockchange', onPointerLockChange);
          releaseLock();
        };

        const cancelScrub = () => {
          cleanup();
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 120);
          this.renderCurrentTab();
        };

        const onPointerLockChange = () => {
          if (document.pointerLockElement === importantBtn) {
            wasLocked = true;
            justLocked = true;
            if (!sessionActive) {
              releaseLock();
            }
          } else if (wasLocked && sessionActive) {
            wasLocked = false;
            cancelScrub();
          }
        };

        const onMouseMove = (ev) => {
          if (!sessionActive) return;

          if (document.pointerLockElement === importantBtn) {
            const mx = ev.movementX || 0;
            if (justLocked && Math.abs(mx) > 200) {
              justLocked = false;
              lastClientX = ev.clientX;
              return;
            }
            justLocked = false;
            accumulatedDx += mx / zoom;
          } else {
            if (!isScrubbing) {
              const rawDx = (ev.clientX - startX) / zoom;
              if (Math.abs(rawDx) >= DRAG_THRESHOLD_PX) {
                if (holdTimer) {
                  clearTimeout(holdTimer);
                  holdTimer = null;
                }
                accumulatedDx = rawDx;
                enterScrubMode();
              } else {
                lastClientX = ev.clientX;
                return;
              }
            } else {
              accumulatedDx += (ev.clientX - lastClientX) / zoom;
              requestLock();
            }
          }

          lastClientX = ev.clientX;
          if (!isScrubbing) return;

          accumulatedDx = Math.max(minDx, Math.min(maxDx, accumulatedDx));
          const nextIndex = Math.max(0, Math.min(TIER_STEPS.length - 1, startIndex + Math.round(accumulatedDx / STEP_PX)));
          if (nextIndex !== previewIndex) {
            previewIndex = nextIndex;
            applyTierPreview(TIER_STEPS[previewIndex]);
          }
        };

        const onMouseUp = (ev) => {
          if (ev.button !== 0 || !sessionActive) return;
          const wasScrubbing = isScrubbing;
          const hadPointerLock = Boolean(document.pointerLockElement);
          cleanup();
          suppressNextClick = true;
          setTimeout(() => { suppressNextClick = false; }, 120);

          if (!wasScrubbing) {
            storage.toggleStatus(tab, card.id, 'isImportant');
            if (!wasImportant) {
              this.scrollCardToTop(card.id);
              requestAnimationFrame(() => this.moveCursorToImportantTarget(card.id, null));
            }
          } else {
            const chosenTier = TIER_STEPS[previewIndex];
            const changed = storage.setImportantTier(tab, card.id, chosenTier);
            if (changed) {
              this.scrollCardToTop(card.id);
            } else {
              importantBtn.classList.remove('is-tier-scrubbing');
              if (!wasImportant) this.renderCurrentTab();
            }

            const placeCursorAfterUnlock = () => {
              const applyMove = () => this.moveCursorToImportantTarget(card.id, chosenTier);
              const runMove = () => {
                requestAnimationFrame(() => {
                  applyMove();
                  let confirmTimer = null;
                  const cancelConfirm = () => {
                    if (confirmTimer) {
                      clearTimeout(confirmTimer);
                      confirmTimer = null;
                    }
                    window.removeEventListener('mousedown', cancelConfirm, true);
                    window.removeEventListener('blur', cancelConfirm);
                  };
                  confirmTimer = setTimeout(() => {
                    cancelConfirm();
                    applyMove();
                  }, 45);
                  window.addEventListener('mousedown', cancelConfirm, true);
                  window.addEventListener('blur', cancelConfirm);
                });
              };
              if (hadPointerLock && document.pointerLockElement) {
                let moved = false;
                const done = () => {
                  if (moved) return;
                  moved = true;
                  document.removeEventListener('pointerlockchange', done);
                  clearTimeout(fallbackTimer);
                  runMove();
                };
                const fallbackTimer = setTimeout(done, 60);
                document.addEventListener('pointerlockchange', done);
              } else {
                runMove();
              }
            };
            placeCursorAfterUnlock();
          }
        };

        const onKeyDown = (ev) => {
          if (ev.key === 'Escape' && sessionActive) {
            ev.preventDefault();
            ev.stopPropagation();
            cancelScrub();
          }
        };

        const onBlur = () => {
          if (sessionActive) {
            cancelScrub();
          }
        };

        holdTimer = setTimeout(enterScrubMode, HOLD_DELAY_MS);
        window.addEventListener('mousemove', onMouseMove, true);
        window.addEventListener('mouseup', onMouseUp, true);
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('blur', onBlur);
        document.addEventListener('pointerlockchange', onPointerLockChange);
      });

      importantBtn.addEventListener('click', (e) => {
        if (e.target.closest('.important-tier-strip')) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }
        if (suppressNextClick) {
          suppressNextClick = false;
          return;
        }
        const wasImp = Boolean(card.status?.isImportant);
        storage.toggleStatus(tab, card.id, 'isImportant');
        if (!wasImp) {
          this.scrollCardToTop(card.id);
        }
      });
    }

    // Boss auto-explore / multi-boss / back-to-slots actions (Tab 2 Bosses)
    const exploreBossBtn = cardEl.querySelector('.btn-explore-bosspit');
    if (exploreBossBtn) {
      exploreBossBtn.addEventListener('click', async (e) => {
        e.stopPropagation();
        await exploreBossArena(card);
      });
    }

    const bossToSlotsBtn = cardEl.querySelector('.btn-boss-to-slots');
    if (bossToSlotsBtn) {
      bossToSlotsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        storage.setBossSlotsMode(card.id, true);
      });
    }

    const bossBanner = cardEl.querySelector('.boss-spawn-banner');
    if (bossBanner) {
      bossBanner.addEventListener('click', (e) => {
        if (e.target.closest('.btn-clear-spawned-boss')) return;
        const multiBtn = e.target.closest('.boss-multi-pill');
        if (multiBtn) {
          e.stopPropagation();
          e.preventDefault();
          storage.setActiveSpawnedBossIndex(card.id, Number(multiBtn.dataset.spawnIndex));
        }
      });
    }

    const clearBossBtn = cardEl.querySelector('.btn-clear-spawned-boss');
    if (clearBossBtn) {
      clearBossBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        e.preventDefault();
        storage.setSpawnedBoss(card.id, null);
      });
    }

    // Slots events
    cardEl.querySelectorAll('.screenshot-slot').forEach(slotEl => {
      const slotId = slotEl.dataset.slotId;
      const cardId = slotEl.dataset.cardId;
      const slotObj = (card.slots || []).find(s => s.id === slotId);

      // Attach Drag & Drop
      pasteHandler.attachDragAndDrop(slotEl, tab, cardId, slotId);

      // Scale slot images down by 1.5x in pixels while preserving exact aspect ratio and compensating for UI scale
      const thumbImg = slotEl.querySelector('.slot-thumbnail');
      if (thumbImg) {
        const applyScale = () => {
          if (thumbImg.naturalWidth) {
            const s = parseFloat(document.documentElement.style.zoom) || 1;
            thumbImg.style.width = Math.round((thumbImg.naturalWidth / 1.5) / s) + 'px';
            thumbImg.style.maxWidth = '100%';
            thumbImg.style.height = 'auto';
          }
        };
        if (thumbImg.complete && thumbImg.naturalWidth) {
          applyScale();
        } else {
          thumbImg.addEventListener('load', applyScale, { once: true });
        }
      }

      // Clicking slot: if has image -> opens full size lightbox, if empty -> selects for paste
      slotEl.addEventListener('click', (e) => {
        // If clicking action buttons inside, ignore
        if (e.target.closest('button')) return;

        const hasValidImg = slotObj && typeof slotObj.image === 'string' && (
          slotObj.image.startsWith('data:image') ||
          slotObj.image.startsWith('http') ||
          slotObj.image.startsWith('./') ||
          slotObj.image.startsWith('/') ||
          slotObj.image.startsWith('blob:')
        );

        if (hasValidImg) {
          lightbox.open({
            tab,
            cardId,
            slotId,
            imageSrc: slotObj.image,
            title: `${cardDisplayName} - ${getSlotDisplayLabel(slotObj.label)}`
          });
        } else if (!slotObj || (slotObj.image !== 1 && slotObj.image !== true)) {
          pasteHandler.setActiveTarget(tab, cardId, slotId, slotEl);
        }
      });

      // Double-click on slot: prevent browser default actions and selections
      slotEl.addEventListener('dblclick', (e) => {
        e.preventDefault();
        e.stopPropagation();
      });

      // Delete screenshot button (corner cross)
      const deleteBtn = slotEl.querySelector('.btn-delete-screen-corner');
      if (deleteBtn) {
        deleteBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const ok = await confirmDialog.confirm({
            title: t('card.deleteScreenTitle'),
            message: t('card.deleteScreenMsg'),
            details: t('card.deleteScreenDetails', { label: getSlotDisplayLabel(slotObj ? slotObj.label : '') }),
            confirmText: t('common.delete'),
            cancelText: t('common.cancel'),
            icon: '🗑',
            isDanger: true
          });
          if (ok) {
            storage.removeSlotImage(tab, cardId, slotId);
            pasteHandler.showToast(t('card.toastScreenDeleted'), 'info');
          }
        });
      }

      // Upload file button on empty slot
      const uploadBtn = slotEl.querySelector('.btn-upload-slot');
      if (uploadBtn) {
        uploadBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          pasteHandler.setActiveTarget(tab, cardId, slotId, slotEl);
          pasteHandler.selectFileForSlot(tab, cardId, slotId);
        });
      }

      // Delete extra empty slot button
      const deleteEmptyBtn = slotEl.querySelector('.btn-delete-empty-slot');
      if (deleteEmptyBtn) {
        deleteEmptyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          storage.deleteSlot(tab, cardId, slotId);
          pasteHandler.showToast(t('card.toastSlotDeleted'), 'info');
        });
      }
    });

    // Auto-fill & Mode Switch Buttons
    const toggleAssemblyBtn = cardEl.querySelector('.btn-toggle-assembly-mode');
    const exitAutoShopBtn = cardEl.querySelector('.btn-exit-auto-shop:not(.btn-boss-to-slots)');
    cardEl.querySelector('.rz-build:not(.btn-explore-bosspit):not(.btn-location-items)')?.addEventListener('click', e=>{
      e.stopPropagation();
      previewShop(card)
        .then((applied) => {
          if (applied) this.scrollCardToTop(card.id);
        })
        .catch(err=>pasteHandler.showToast(err.message,'error'));
    });
    cardEl.querySelector('.btn-location-items')?.addEventListener('click', (e) => {
      e.stopPropagation();
      previewLocationItems(card)
        .then((applied) => {
          if (applied) this.scrollCardToTop(card.id);
        })
        .catch(err => pasteHandler.showToast(err.message, 'error'));
    });
    if (exitAutoShopBtn) {
      exitAutoShopBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        storage.setAutoShopMode(tab, card.id, false);
        this.scrollCardToTop(card.id);
        pasteHandler.showToast(t('card.toastToSlots'), 'info');
      });
    }
    if (toggleAssemblyBtn) {
      toggleAssemblyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const nextState = storage.toggleAssemblyMode(tab, card.id);
        if (nextState) {
          this.scrollCardToTop(card.id);
          pasteHandler.showToast(t('card.toastAssemblyOn'), 'info');
          // Automatically focus assembly target so user can paste immediately
          setTimeout(() => {
            const container = document.querySelector(`.assembly-canvas-container[data-card-id="${card.id}"]`);
            if (container) {
              const pasteZone = container.querySelector('.assembly-paste-zone');
              pasteHandler.setActiveAssemblyTarget(tab, card.id, pasteZone || container);
            }
          }, 40);
        } else {
          this.scrollCardToTop(card.id, { onlyIfAbove: true });
          const updatedCard = storage.getCard(tab, card.id);
          pasteHandler.showToast(
            updatedCard?.isAutoShop ? t('card.toastReturnToShop') : t('card.toastToSlots'),
            'info'
          );
          pasteHandler.clearActiveTarget();
        }
      });
    }

    // Dedicated Auto-Shop Interactions (only on merchants tab when in auto-shop view)
    const isAutoShop = (tab === 'merchants' || tab === 'locations') && Boolean(card.isAutoShop);
    const isAssembly = tab === 'merchants' && !isAutoShop && Boolean(card.isAssemblyMode);
    if (isAutoShop) {
      attachShopTiles(cardEl, card, preservedCanvases);
      const shopClearBtn = cardEl.querySelector('.btn-rz-shop-clear');
      if (shopClearBtn) {
        shopClearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          storage.clearAutoShop(tab, card.id);
          pasteHandler.showToast(tab === 'locations' ? t('card.toastLocCleared') : t('card.toastShopCleared'), 'info');
        });
      }
      cardEl.querySelectorAll('.rz-shop-list .rz-tile').forEach(tileEl => {
        const thumbWrap = tileEl.querySelector('.rz-thumb');
        if (!thumbWrap) return;

        const syncTileMarkVisuals = (entry) => {
          thumbWrap.classList.toggle('is-ascetic-marked', Boolean(entry.asceticMarked));
          thumbWrap.classList.toggle('is-marked', Boolean(entry.marked && !entry.purchased && !entry.asceticMarked));
          thumbWrap.setAttribute('aria-label', itemDescription(entry));
        };

        let suppressNextContextMenu = false;
        let suppressResetTimer = null;

        if (tab === 'locations') {
          const ASCETIC_HOLD_MS = 240;
          thumbWrap.addEventListener('mousedown', (e) => {
            if (e.button !== 2) return;
            let holdTriggered = false;
            let finished = false;
            let holdTimer = null;

            const cleanup = () => {
              if (finished) return;
              finished = true;
              if (holdTimer) {
                clearTimeout(holdTimer);
                holdTimer = null;
              }
              window.removeEventListener('mouseup', onMouseUp, true);
              window.removeEventListener('blur', cleanup);
              thumbWrap.removeEventListener('mouseleave', cleanup);
            };

            const onMouseUp = (upEvent) => {
              if (upEvent.button !== 2) return;
              cleanup();
              if (holdTriggered) {
                suppressNextContextMenu = true;
                if (suppressResetTimer) clearTimeout(suppressResetTimer);
                suppressResetTimer = setTimeout(() => {
                  suppressNextContextMenu = false;
                }, 300);
              }
            };

            holdTimer = setTimeout(() => {
              holdTimer = null;
              if (finished) return;
              holdTriggered = true;
              const block = card.shopItems?.[Number(tileEl.dataset.index)];
              if (!block?.shopEntry) return;
              block.shopEntry.asceticMarked = !block.shopEntry.asceticMarked;
              if (block.shopEntry.asceticMarked) {
                block.shopEntry.marked = false;
              }
              syncTileMarkVisuals(block.shopEntry);
              this.syncLocationAshStatus(cardEl, card);
              storage.saveData(storage.data);
            }, ASCETIC_HOLD_MS);

            window.addEventListener('mouseup', onMouseUp, true);
            window.addEventListener('blur', cleanup);
            thumbWrap.addEventListener('mouseleave', cleanup);
          });
        }

        thumbWrap.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (suppressNextContextMenu) {
            suppressNextContextMenu = false;
            if (suppressResetTimer) {
              clearTimeout(suppressResetTimer);
              suppressResetTimer = null;
            }
            return;
          }
          const block = card.shopItems?.[Number(tileEl.dataset.index)];
          if (!block?.shopEntry) return;
          if (tab === 'locations' && block.shopEntry.asceticMarked) {
            block.shopEntry.asceticMarked = false;
            syncTileMarkVisuals(block.shopEntry);
            this.syncLocationAshStatus(cardEl, card);
            storage.saveData(storage.data);
            return;
          }
          if (block.shopEntry.purchased && !block.shopEntry.marked) return;
          block.shopEntry.marked = !block.shopEntry.marked;
          syncTileMarkVisuals(block.shopEntry);
          storage.saveData(storage.data);
        });
        thumbWrap.addEventListener('dblclick', async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const block = card.shopItems?.[Number(tileEl.dataset.index)];
          if (!block?.shopEntry) return;
          if (block.shopEntry.quantity === '∞' && !block.shopEntry.purchased) return;
          block.shopEntry.purchased = !block.shopEntry.purchased;
          if (block.shopEntry.purchased) {
            block.shopEntry.marked = false;
            thumbWrap.classList.remove('is-marked');
          }
          storage.saveData(storage.data);
          const desc = itemDescription(block.shopEntry);
          thumbWrap.setAttribute('aria-label', desc);
          const updatedCanvas = await drawTile(block.shopEntry);
          thumbWrap.dataset.rzCacheKey = shopTileCacheKey(card, block.shopEntry);
          thumbWrap.replaceChildren(updatedCanvas);
          syncThumbTierStar(thumbWrap, block.shopEntry);
        });
        this.bindHoldPeekCheckbox(thumbWrap, {
          onQuickToggle: null,
          onShowPopover: (el) => {
            const blk = card.shopItems?.[Number(tileEl.dataset.index)];
            if (!blk?.shopEntry) return;
            if (tab === 'locations') this.showLocationItemPopover(el, blk.shopEntry);
            else this.showShopItemPopover(el, blk.shopEntry);
          }
        });
      });
    }

    // Assembly Mode Interactions (only on merchants tab when in assembly mode)
    if (tab === 'merchants' && isAssembly) {
      const stitchShop = () => {
        const grid = cardEl.querySelector('.rz-cat-items') || cardEl.querySelector('.assembly-blocks-list');
        const columns = grid && getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        return stitchAssemblyBlocks(card.assemblyBlocks, {columns: columns || 10});
      };
      const container = cardEl.querySelector('.assembly-canvas-container');
      const pasteZone = cardEl.querySelector('.assembly-paste-zone');

      if (pasteZone) {
        pasteZone.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          pasteHandler.setActiveAssemblyTarget(tab, card.id, pasteZone);
        });

        // Attach drag & drop onto paste zone
        pasteHandler.attachAssemblyDragAndDrop(pasteZone, tab, card.id);

        // Upload file button in paste zone
        const uploadFileBtn = pasteZone.querySelector('.btn-assembly-upload-file');
        if (uploadFileBtn) {
          uploadFileBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            pasteHandler.selectFilesForAssembly(tab, card.id);
          });
        }
      }

      // Preview entire assembled composite in Lightbox
      const previewBtn = cardEl.querySelector('.btn-assembly-preview');
      if (previewBtn) {
        previewBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const stitched = await stitchShop();
          if (stitched) {
            lightbox.open({
              tab,
              cardId: card.id,
              slotId: 'assembly',
              imageSrc: stitched,
              title: `${cardDisplayName} - ${t('card.fullShopTitle')}`
            });
          } else {
            pasteHandler.showToast(t('card.assemblyEmpty'), 'warning');
          }
        });
      }

      // Download entire assembled composite as single PNG file
      const downloadBtn = cardEl.querySelector('.btn-assembly-download');
      if (downloadBtn) {
        downloadBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const stitched = await stitchShop();
          if (stitched) {
            downloadStitchedAssembly(cardDisplayName, stitched);
            pasteHandler.showToast(t('card.shopSaved'), 'success');
          }
        });
      }

      // Clear entire assembly
      const clearBtn = cardEl.querySelector('.btn-assembly-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          storage.clearAssembly(tab, card.id);
          pasteHandler.showToast(t('card.toastAssemblyCleared'), 'info');
        });
      }

      // Block-level interactions
      cardEl.querySelectorAll('.assembly-block-item').forEach(blockEl => {
        const blockId = blockEl.dataset.blockId;

        // Thumbnail scaling down by 2x in pixels while preserving exact aspect ratio and compensating for UI zoom
        const thumbImg = blockEl.querySelector('.assembly-block-thumb');
        if (thumbImg) {
          const applyScale = () => {
            if (thumbImg.naturalWidth) {
              const s = parseFloat(document.documentElement.style.zoom) || 1;
              thumbImg.style.width = Math.round((thumbImg.naturalWidth / 2) / s) + 'px';
              thumbImg.style.maxWidth = '100%';
              thumbImg.style.height = 'auto';
            }
          };
          if (thumbImg.complete && thumbImg.naturalWidth) {
            applyScale();
          } else {
            thumbImg.addEventListener('load', applyScale, { once: true });
          }
        }

        // Clicking thumbnail opens entire composite in Lightbox (double-click on rz-thumb toggles purchased)
        const thumbWrap = blockEl.querySelector('.assembly-thumb-container');
        if (thumbWrap) {
          let clickTimer = null;
          const openCompositeLightbox = async () => {
            const stitched = await stitchShop();
            if (stitched) {
              lightbox.open({
                tab,
                cardId: card.id,
                slotId: 'assembly',
                imageSrc: stitched,
                title: `${cardDisplayName} - ${t('card.fullShopTitle')}`
              });
            }
          };
          thumbWrap.addEventListener('click', (e) => {
            if (e.target.closest('button') && !thumbWrap.classList.contains('rz-thumb')) return;
            if (thumbWrap.classList.contains('rz-thumb')) {
              clearTimeout(clickTimer);
              clickTimer = setTimeout(() => { void openCompositeLightbox(); }, 240);
            } else {
              void openCompositeLightbox();
            }
          });
          if (thumbWrap.classList.contains('rz-thumb')) {
            thumbWrap.addEventListener('dblclick', async (e) => {
              e.preventDefault();
              e.stopPropagation();
              clearTimeout(clickTimer);
              const block = card.assemblyBlocks?.[Number(blockEl.dataset.index)];
              if (!block?.shopEntry) return;
              if (block.shopEntry.quantity === '∞' && !block.shopEntry.purchased) return;
              block.shopEntry.purchased = !block.shopEntry.purchased;
              storage.saveData(storage.data);
              const desc = itemDescription(block.shopEntry);
              thumbWrap.setAttribute('aria-label', desc);
              const updatedCanvas = await drawCard(block.shopEntry);
              thumbWrap.replaceChildren(updatedCanvas);
            });
          }
        }

        // Delete single block
        const delBtn = blockEl.querySelector('.btn-block-delete');
        if (delBtn) {
          delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            storage.deleteAssemblyBlock(tab, card.id, blockId);
            pasteHandler.showToast(t('card.toastRemovedFromAssembly'), 'info');
          });
        }

        // Move block up
        const upBtn = blockEl.querySelector('.btn-block-up');
        if (upBtn) {
          upBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            storage.moveAssemblyBlock(tab, card.id, blockId, -1);
          });
        }

        // Move block down
        const downBtn = blockEl.querySelector('.btn-block-down');
        if (downBtn) {
          downBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            storage.moveAssemblyBlock(tab, card.id, blockId, 1);
          });
        }
      });
    }

    // Add tag button (+)
    const addTagBtn = cardEl.querySelector('.btn-add-tag');
    if (addTagBtn) {
      addTagBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        tagPicker.open(tab, card.id, addTagBtn);
      });
    }

    // Remove tag (x)
    cardEl.querySelectorAll('.tag-remove-btn').forEach(xBtn => {
      xBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const tagId = xBtn.dataset.tagId;
        storage.removeTag(tab, card.id, tagId);
      });
    });
  }

  /**
   * Renders the 4th sidebar tab: Global Item Search (Codex) across the active randomizer generation.
   */
  renderItemSearchTab(container) {
    const countEl = document.getElementById('toolbar-section-count');
    const snapshot = storage.data.randomizer;

    void preloadDropIconLookup();

    if (!snapshot) {
      if (countEl) countEl.textContent = t('codex.noGenCount');
      const hasFolders = hasConfiguredGenerationFolders();
      container.innerHTML = `
        <div class="codex-workspace">
          <div class="empty-state codex-empty-state">
            <div class="codex-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"></path>
                <polyline points="10 2 10 10 13 7 16 10 16 2"></polyline>
              </svg>
            </div>
            <h3 class="empty-state-title">${t('codex.unavailableTitle')}</h3>
            <p class="empty-state-desc">${t('codex.unavailableDesc')}</p>
            <div class="codex-empty-actions">
              ${hasFolders
                ? `<button type="button" class="bighat-btn btn-secondary" id="codex-btn-attach-gen">${t('settings.importCurrent')}</button>`
                : `<button type="button" class="bighat-btn btn-secondary" id="codex-btn-open-settings">${t('codex.openSettings')}</button>`
              }
            </div>
          </div>
        </div>
      `;
      container.querySelector('#codex-btn-attach-gen')?.addEventListener('click', async () => {
        const busy = document.getElementById('rz-busy');
        busy?.showModal();
        try {
          await attachGenerationToCurrentRun();
        } catch (err) {
          showGenerationError(err);
        } finally {
          busy?.close();
        }
      });
      container.querySelector('#codex-btn-open-settings')?.addEventListener('click', () => {
        document.getElementById('btn-settings')?.click();
      });
      return;
    }

    const genHash = snapshot.hashes?.[0] || `${snapshot.itemSeed || ''}_${snapshot.enemySeed || ''}`;
    if (this._codexLastGenHash !== null && this._codexLastGenHash !== genHash) {
      this.selectedCodexItemKey = null;
    }
    this._codexLastGenHash = genHash;

    const index = buildGlobalItemIndex(snapshot, storage.data);
    if (this.selectedCodexItemKey) {
      const activeSelected = index.byKey.get(this.selectedCodexItemKey);
      if (activeSelected) {
        this.itemSearchQuery = getItemDisplayName(activeSelected);
      }
    }
    if (countEl) {
      countEl.textContent = t('codex.itemsCountShort', { n: index.items.length });
    }

    container.innerHTML = '';
    const workspace = document.createElement('div');
    workspace.className = 'codex-workspace';

    // 1. Search hero with DS2 icon autocomplete
    const hero = document.createElement('div');
    hero.className = 'codex-search-hero';
    hero.innerHTML = `
      <div class="codex-hero-head">
        <div class="codex-hero-title">${t('codex.heroTitle')}</div>
        <div class="codex-hero-sub">${t('codex.heroSub', { items: index.counts.totalItems, places: index.counts.totalPlacements })}</div>
      </div>
      <div class="codex-search-box" id="codex-search-box">
        <svg class="codex-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="11" cy="11" r="7"></circle>
          <path d="M20 20l-3.5-3.5"></path>
        </svg>
        <input type="text" id="item-codex-input" class="codex-search-input" autocomplete="off" spellcheck="false" placeholder="${escapeHtml(t('codex.inputPlaceholder'))}" value="${escapeHtml(this.itemSearchQuery)}">
        <button type="button" id="item-codex-clear" class="codex-search-clear${this.itemSearchQuery ? '' : ' is-hidden'}" title="${escapeHtml(t('codex.clearTitle'))}" aria-label="${escapeHtml(t('codex.clearAria'))}">&times;</button>
        <div class="codex-suggestions dropdown-hidden" id="item-codex-suggestions" role="listbox" aria-label="${escapeHtml(t('codex.suggestionsAria'))}"></div>
      </div>
    `;
    workspace.appendChild(hero);

    // 2. Results body container
    const bodyEl = document.createElement('div');
    bodyEl.className = 'codex-body';
    workspace.appendChild(bodyEl);
    container.appendChild(workspace);

    const inputEl = hero.querySelector('#item-codex-input');
    const clearBtn = hero.querySelector('#item-codex-clear');
    const suggestionsEl = hero.querySelector('#item-codex-suggestions');
    const searchBoxEl = hero.querySelector('#codex-search-box');

    let currentMatches = [];

    const closeSuggestions = () => {
      suggestionsEl.classList.add('dropdown-hidden');
      this._codexActiveSuggestionIdx = -1;
    };

    const selectCodexItem = (item) => {
      if (!item) return;
      const displayName = getItemDisplayName(item);
      this.selectedCodexItemKey = item.key;
      this.itemSearchQuery = displayName;
      inputEl.value = displayName;
      clearBtn.classList.remove('is-hidden');
      closeSuggestions();
      this._renderCodexResultsBody(bodyEl, index, selectCodexItem);
    };

    const highlightQueryMatch = (text, query) => {
      const cleanText = String(text || '');
      const cleanQ = String(query || '').trim();
      if (!cleanQ) return escapeHtml(cleanText);
      const normText = cleanText.toLowerCase().replace(/ё/g, 'е');
      const normQ = cleanQ.toLowerCase().replace(/ё/g, 'е');
      const idx = normText.indexOf(normQ);
      if (idx === -1) return escapeHtml(cleanText);
      const before = escapeHtml(cleanText.slice(0, idx));
      const hit = escapeHtml(cleanText.slice(idx, idx + cleanQ.length));
      const after = escapeHtml(cleanText.slice(idx + cleanQ.length));
      return `${before}<mark class="codex-match-mark">${hit}</mark>${after}`;
    };

    const updateSuggestions = (forceOpen = true) => {
      const q = inputEl.value.trim();
      clearBtn.classList.toggle('is-hidden', !q);
      if (!q || !forceOpen) {
        currentMatches = [];
        closeSuggestions();
        return;
      }

      const { matches, totalMatches } = searchGlobalItems(index, q, 32);
      currentMatches = matches;
      this._codexActiveSuggestionIdx = matches.length ? 0 : -1;
      suggestionsEl.replaceChildren();

      if (!matches.length) {
        const emptyRow = document.createElement('div');
        emptyRow.className = 'codex-suggestion-empty';
        emptyRow.textContent = t('codex.noMatches', { q });
        suggestionsEl.appendChild(emptyRow);
        suggestionsEl.classList.remove('dropdown-hidden');
        return;
      }

      matches.forEach((item, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `codex-suggestion-item${idx === 0 ? ' is-active' : ''}${this.selectedCodexItemKey === item.key ? ' is-selected' : ''}`;
        btn.setAttribute('role', 'option');
        btn.dataset.index = String(idx);

        const thumb = this._createCodexIconThumb(item, 36);
        const info = document.createElement('div');
        info.className = 'codex-suggestion-info';

        const isFav = isTierlistFavorite({ name: item.name, itemId: item.itemId });
        const displayName = getItemDisplayName(item);
        const nameRow = document.createElement('div');
        nameRow.className = 'codex-suggestion-name';
        nameRow.innerHTML = `${isFav ? `<span class="codex-fav-star" title="${escapeHtml(t('codex.tierFavTitle'))}">★</span>` : ''}${highlightQueryMatch(displayName, q)}`;
        info.appendChild(nameRow);

        const metaRow = document.createElement('div');
        metaRow.className = 'codex-suggestion-badges';
        const parts = [];
        if (item.counts.merchant) parts.push(`<span class="codex-mini-badge is-merchant">${t('codex.badgeMerchants', { n: item.counts.merchant })}</span>`);
        if (item.counts.location) parts.push(`<span class="codex-mini-badge is-location">${t('codex.badgeLocations', { n: item.counts.location })}</span>`);
        if (item.counts.boss) parts.push(`<span class="codex-mini-badge is-boss">${t('codex.badgeBosses', { n: item.counts.boss })}</span>`);
        const otherCnt = (item.counts.npc || 0) + (item.counts.covenant || 0) + (item.counts.event || 0);
        if (otherCnt) parts.push(`<span class="codex-mini-badge is-other">${t('codex.badgeOther', { n: otherCnt })}</span>`);
        if (item.counts.enemy) parts.push(`<span class="codex-mini-badge is-enemy">${t('codex.badgeEnemies', { n: item.counts.enemy })}</span>`);
        metaRow.innerHTML = parts.join('');
        info.appendChild(metaRow);

        const qtyBadge = document.createElement('span');
        qtyBadge.className = 'codex-suggestion-qty';
        qtyBadge.textContent = item.hasInfinite ? '∞' : `x${item.totalQuantity}`;

        btn.append(thumb, info, qtyBadge);
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault();
          selectCodexItem(item);
        });
        btn.addEventListener('mouseenter', () => {
          this._codexActiveSuggestionIdx = idx;
          suggestionsEl.querySelectorAll('.codex-suggestion-item').forEach((el, i) => {
            el.classList.toggle('is-active', i === idx);
          });
        });
        suggestionsEl.appendChild(btn);
      });

      if (totalMatches > matches.length) {
        const moreEl = document.createElement('div');
        moreEl.className = 'codex-suggestion-more';
        moreEl.textContent = t('codex.showingFirst', { shown: matches.length, total: totalMatches });
        suggestionsEl.appendChild(moreEl);
      }

      suggestionsEl.classList.remove('dropdown-hidden');
    };

    inputEl.addEventListener('input', () => {
      this.itemSearchQuery = inputEl.value;
      updateSuggestions(true);
    });

    inputEl.addEventListener('focus', () => {
      const q = inputEl.value.trim();
      const selectedItem = this.selectedCodexItemKey ? index.byKey.get(this.selectedCodexItemKey) : null;
      const selectedDisplay = selectedItem ? getItemDisplayName(selectedItem).toLowerCase() : '';
      if (q && (!selectedItem || (q.toLowerCase() !== selectedItem.name.toLowerCase() && q.toLowerCase() !== selectedDisplay))) {
        updateSuggestions(true);
      }
    });

    inputEl.addEventListener('keydown', (e) => {
      const isOpen = !suggestionsEl.classList.contains('dropdown-hidden');
      if (e.key === 'ArrowDown') {
        if (!isOpen && inputEl.value.trim()) {
          updateSuggestions(true);
          return;
        }
        if (currentMatches.length) {
          e.preventDefault();
          this._codexActiveSuggestionIdx = (this._codexActiveSuggestionIdx + 1) % currentMatches.length;
          const items = suggestionsEl.querySelectorAll('.codex-suggestion-item');
          items.forEach((el, i) => el.classList.toggle('is-active', i === this._codexActiveSuggestionIdx));
          items[this._codexActiveSuggestionIdx]?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'ArrowUp') {
        if (isOpen && currentMatches.length) {
          e.preventDefault();
          this._codexActiveSuggestionIdx = (this._codexActiveSuggestionIdx - 1 + currentMatches.length) % currentMatches.length;
          const items = suggestionsEl.querySelectorAll('.codex-suggestion-item');
          items.forEach((el, i) => el.classList.toggle('is-active', i === this._codexActiveSuggestionIdx));
          items[this._codexActiveSuggestionIdx]?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'Enter') {
        if (isOpen && currentMatches.length) {
          e.preventDefault();
          const chosen = currentMatches[Math.max(0, this._codexActiveSuggestionIdx)];
          if (chosen) selectCodexItem(chosen);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        if (isOpen) {
          closeSuggestions();
        } else if (inputEl.value) {
          this.itemSearchQuery = '';
          this.selectedCodexItemKey = null;
          inputEl.value = '';
          clearBtn.classList.add('is-hidden');
          this._renderCodexResultsBody(bodyEl, index, selectCodexItem);
        }
      }
    });

    clearBtn.addEventListener('click', () => {
      this.itemSearchQuery = '';
      this.selectedCodexItemKey = null;
      inputEl.value = '';
      closeSuggestions();
      clearBtn.classList.add('is-hidden');
      this._renderCodexResultsBody(bodyEl, index, selectCodexItem);
      inputEl.focus();
    });

    const onDocPointerDown = (e) => {
      if (!document.body.contains(searchBoxEl)) {
        document.removeEventListener('mousedown', onDocPointerDown);
        return;
      }
      if (!searchBoxEl.contains(e.target)) {
        closeSuggestions();
      }
    };
    document.addEventListener('mousedown', onDocPointerDown);

    this._renderCodexResultsBody(bodyEl, index, selectCodexItem);
  }

  _createCodexIconThumb(item, size = 36) {
    const iconPath = item?.iconPath || getDropIconPathSync(item);
    const wrap = document.createElement('div');
    wrap.className = `codex-item-thumb${iconPath ? '' : ' is-fallback'}`;
    wrap.style.width = `${size}px`;
    wrap.style.height = `${size}px`;
    if (iconPath) {
      const img = document.createElement('img');
      img.className = 'codex-item-icon';
      img.src = `./Icons_ds2/${iconPath}`;
      img.alt = '';
      img.decoding = 'sync';
      wrap.appendChild(img);
    } else {
      const svgSize = Math.round(size * 0.48);
      wrap.innerHTML = `
        <svg viewBox="0 0 24 24" width="${svgSize}" height="${svgSize}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"></path>
          <path d="m3.3 7 8.7 5 8.7-5"></path>
          <path d="M12 22V12"></path>
        </svg>`;
    }
    return wrap;
  }

  _renderCodexResultsBody(bodyEl, index, onSelectItem) {
    bodyEl.replaceChildren();
    const selectedItem = this.selectedCodexItemKey ? index.byKey.get(this.selectedCodexItemKey) : null;

    if (!selectedItem) {
      const quickItems = getQuickKeyItems(index);
      const shelf = document.createElement('div');
      shelf.className = 'codex-quick-shelf';

      const header = document.createElement('div');
      header.className = 'codex-shelf-header';
      header.innerHTML = `
        <span class="codex-shelf-title">${t('codex.shelfTitle')}</span>
        <span class="codex-shelf-hint">${t('codex.shelfHint')}</span>
      `;
      shelf.appendChild(header);

      const grid = document.createElement('div');
      grid.className = 'codex-quick-grid';
      for (const qItem of quickItems) {
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `codex-quick-chip${qItem.isAbsent ? ' is-absent' : ''}`;
        if (qItem.isAbsent) chip.disabled = true;

        const thumb = this._createCodexIconThumb(qItem, 40);
        const textWrap = document.createElement('div');
        textWrap.className = 'codex-quick-text';

        const nameDiv = document.createElement('div');
        nameDiv.className = 'codex-quick-name';
        nameDiv.textContent = getItemDisplayName(qItem);

        const hintDiv = document.createElement('div');
        hintDiv.className = 'codex-quick-hint';
        hintDiv.textContent = qItem.hintRu;

        const countSpan = document.createElement('span');
        countSpan.className = 'codex-quick-count';
        countSpan.textContent = qItem.hasInfinite ? '∞' : `×${qItem.totalQuantity}`;

        textWrap.append(nameDiv, hintDiv);
        chip.append(thumb, textWrap, countSpan);
        if (!qItem.isAbsent) {
          chip.addEventListener('click', () => onSelectItem(qItem));
        }
        grid.appendChild(chip);
      }
      shelf.appendChild(grid);
      bodyEl.appendChild(shelf);
      return;
    }

    const panel = document.createElement('div');
    panel.className = 'codex-results-panel';

    // Group sources cleanly
    const GROUP_DEFS = [
      { key: 'merchant', title: t('codex.grpMerchants'), types: ['merchant'] },
      { key: 'location', title: t('codex.grpLocations'), types: ['location'] },
      { key: 'boss', title: t('codex.grpBosses'), types: ['boss'] },
      { key: 'other', title: t('codex.grpOther'), types: ['npc', 'covenant', 'event'] },
      { key: 'enemy', title: t('codex.grpEnemies'), types: ['enemy'] }
    ];

    for (const grp of GROUP_DEFS) {
      const groupSources = selectedItem.sources.filter(s => grp.types.includes(s.sourceType));
      if (!groupSources.length) continue;

      const section = document.createElement('section');
      section.className = 'codex-group';

      const heading = document.createElement('div');
      heading.className = 'codex-group-header';
      heading.innerHTML = `<span class="codex-group-title">${grp.title}</span><span class="codex-group-count">${groupSources.length}</span>`;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = `codex-source-grid is-${grp.key}`;
      for (const src of groupSources) {
        grid.appendChild(this._renderCodexSourceCard(selectedItem, src));
      }
      section.appendChild(grid);
      panel.appendChild(section);
    }

    bodyEl.appendChild(panel);
  }

  _buildOriginalStripEl(rawOriginal, rawDescription) {
    const parsed = parseOriginalItemsList(rawOriginal, rawDescription);
    if (!parsed.length) return null;
    const strip = document.createElement('div');
    strip.className = 'codex-orig-strip';
    const label = document.createElement('span');
    label.className = 'codex-orig-label';
    label.textContent = t('codex.originalLabel');
    strip.appendChild(label);

    for (const orig of parsed) {
      const pill = document.createElement('span');
      pill.className = 'codex-orig-pill';
      const iconPath = getDropIconPathSync({ name: orig.name });
      if (iconPath) {
        const img = document.createElement('img');
        img.src = `./Icons_ds2/${iconPath}`;
        img.alt = '';
        img.className = 'codex-orig-icon';
        pill.appendChild(img);
      }
      const txt = document.createElement('span');
      const origDisplay = getItemDisplayName({ name: orig.name });
      txt.textContent = orig.qty ? `${origDisplay} x${orig.qty}` : origDisplay;
      pill.appendChild(txt);
      strip.appendChild(pill);
    }
    return strip;
  }

  _renderCodexSourceCard(item, src) {
    const cardEl = document.createElement('div');
    cardEl.className = `codex-source-card is-${src.sourceType}${src.purchased ? ' is-collected' : ''}${src.marked ? ' is-marked' : ''}`;

    const media = document.createElement('div');
    media.className = 'codex-source-media';
    if (src.avatar) {
      const img = document.createElement('img');
      img.src = src.avatar;
      img.alt = src.cardName || '';
      img.className = 'codex-source-avatar';
      media.appendChild(img);
    } else if (src.sourceType === 'enemy') {
      const img = document.createElement('img');
      img.src = './Icons_ds2/IT_IC_0060320000.png';
      img.alt = '';
      img.className = 'codex-source-item-icon';
      media.appendChild(img);
    } else {
      media.classList.add('is-glyph');
      media.innerHTML = src.sourceType === 'covenant' ? '⚜️' : src.sourceType === 'event' ? '✦' : '👤';
    }

    const content = document.createElement('div');
    content.className = 'codex-source-content';

    const topRow = document.createElement('div');
    topRow.className = 'codex-source-top';

    const titleText = src.sourceType === 'merchant' || src.sourceType === 'location' || src.sourceType === 'boss'
      ? src.cardName
      : (src.npcNameRu || src.covenantLabelRu || src.eventLabelRu || src.enemyNameRu);
    const titleSpan = document.createElement('span');
    titleSpan.className = 'codex-source-title';
    titleSpan.textContent = titleText;
    topRow.appendChild(titleSpan);

    if (src.cardLocation) {
      const areaSpan = document.createElement('span');
      areaSpan.className = 'codex-source-area';
      areaSpan.textContent = src.cardLocation;
      topRow.appendChild(areaSpan);
    }

    const qtySpan = document.createElement('span');
    qtySpan.className = 'codex-source-qty';
    qtySpan.textContent = src.quantity === '∞' ? '∞' : `x${src.quantity}`;
    topRow.appendChild(qtySpan);

    if (src.purchased) {
      const st = document.createElement('span');
      st.className = 'codex-status-pill is-done';
      st.textContent = src.sourceType === 'merchant' ? t('shop.purchased') : src.sourceType === 'boss' ? t('codex.statusDefeated') : t('shop.collected');
      topRow.appendChild(st);
    } else if (src.marked) {
      const st = document.createElement('span');
      st.className = 'codex-status-pill is-marked';
      st.textContent = t('codex.statusMarked');
      topRow.appendChild(st);
    }
    content.appendChild(topRow);

    if (src.sourceType === 'merchant') {
      const offerBar = document.createElement('div');
      offerBar.className = 'codex-merchant-offer';

      const smallThumb = this._createCodexIconThumb(item, 24);
      const itemLabel = document.createElement('span');
      itemLabel.className = 'codex-merchant-item-name';
      itemLabel.textContent = getItemDisplayName(item);

      const priceBadge = document.createElement('span');
      priceBadge.className = `codex-price-pill${src.trade ? ' is-trade' : ''}`;
      if (src.trade) {
        const extra = src.price != null ? ` + ${t('codex.soulsAmount', { n: formatNumber(src.price) })}` : '';
        priceBadge.textContent = `${src.tradeSoulRu}${extra}`;
      } else {
        priceBadge.textContent = src.price != null ? t('codex.soulsAmount', { n: formatNumber(src.price) }) : t('codex.priceHidden');
      }

      offerBar.append(smallThumb, itemLabel, priceBadge);
      content.appendChild(offerBar);
    } else if (src.sourceType === 'location') {
      if (src.locationTagRu) {
        const subLoc = document.createElement('div');
        subLoc.className = 'codex-loc-tag';
        subLoc.textContent = src.locationTagRu;
        content.appendChild(subLoc);
      }
      const descEl = document.createElement('div');
      descEl.className = 'codex-loc-desc';
      descEl.textContent = src.descriptionRu;
      content.appendChild(descEl);
    } else if (src.sourceType === 'boss') {
      if (src.spawnedBossName) {
        const spEl = document.createElement('div');
        spEl.className = 'codex-loc-tag';
        spEl.textContent = t('codex.spawnedBossPrefix', { name: src.spawnedBossName });
        content.appendChild(spEl);
      }
      if (src.bossNote) {
        const noteEl = document.createElement('div');
        noteEl.className = 'codex-loc-desc';
        noteEl.textContent = src.bossNote;
        content.appendChild(noteEl);
      }
    } else if (src.sourceType === 'npc') {
      const condEl = document.createElement('div');
      condEl.className = 'codex-loc-desc';
      condEl.textContent = src.questStepLabel
        ? `${src.questStepLabel} · ${src.npcConditionRu}`
        : src.npcConditionRu;
      content.appendChild(condEl);
    } else if (src.sourceType === 'enemy') {
      const descEl = document.createElement('div');
      descEl.className = 'codex-loc-desc';
      descEl.textContent = t('codex.enemyDropDesc');
      content.appendChild(descEl);
    }

    if (src.sourceType !== 'merchant') {
      const origStrip = this._buildOriginalStripEl(src.original, src.rawDescription);
      if (origStrip) content.appendChild(origStrip);
    }

    cardEl.append(media, content);

    if (src.cardId) {
      const actionWrap = document.createElement('div');
      actionWrap.className = 'codex-source-actions';
      const jumpBtn = document.createElement('button');
      jumpBtn.type = 'button';
      jumpBtn.className = 'bighat-btn btn-secondary btn-sm codex-btn-jump';
      jumpBtn.textContent = src.sourceType === 'merchant' || src.sourceType === 'npc'
        ? t('codex.jumpMerchant')
        : src.sourceType === 'location'
          ? t('codex.jumpLocation')
          : t('codex.jumpBoss');
      jumpBtn.addEventListener('click', () => {
        void this.jumpToCodexSource(src);
      });
      actionWrap.appendChild(jumpBtn);
      cardEl.appendChild(actionWrap);
    }

    return cardEl;
  }

  _clearCodexSpotlight() {
    if (Array.isArray(this._codexHighlightTimers)) {
      this._codexHighlightTimers.forEach(t => clearTimeout(t));
      this._codexHighlightTimers = [];
    }
    if (this._codexDismissHandler) {
      document.removeEventListener('pointerdown', this._codexDismissHandler, true);
      this._codexDismissHandler = null;
    }
    document.querySelectorAll('.is-codex-card-highlighted').forEach(el => el.classList.remove('is-codex-card-highlighted'));
    document.querySelectorAll('.is-codex-tile-highlighted').forEach(el => el.classList.remove('is-codex-tile-highlighted'));
    document.querySelectorAll('.has-codex-spotlight').forEach(el => el.classList.remove('has-codex-spotlight'));
  }

  _highlightCodexTarget(cardId, entryLine, { isNpcGiftBtn = false, itemName = '', rawDescription = '', tab = null } = {}) {
    this._clearCodexSpotlight();

    const applyHighlight = () => {
      const escapedCardId = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(cardId)
        : String(cardId).replace(/"/g, '\\"');
      const cardEl = document.querySelector(`.tracker-card[data-card-id="${escapedCardId}"]`);
      if (!cardEl) return;

      let targetHighlightEl = null;
      if (isNpcGiftBtn) {
        targetHighlightEl = cardEl.querySelector('.btn-gift-info');
      } else {
        if (entryLine != null) {
          targetHighlightEl = cardEl.querySelector(`.rz-tile[data-block-id="rz_${entryLine}"]`);
        }
        if (!targetHighlightEl && itemName) {
          const targetName = String(itemName).trim().toLowerCase();
          const targetDesc = String(rawDescription || '').trim().toLowerCase();
          const targetTab = tab || this.currentTab;
          const cardObj = storage.data?.[targetTab]?.find(c => c.id === cardId);
          const tiles = Array.from(cardEl.querySelectorAll('.rz-tile'));
          let fallbackByName = null;
          for (const tileEl of tiles) {
            const se = cardObj?.shopItems?.[Number(tileEl.dataset.index)]?.shopEntry;
            if (!se || String(se.name || '').trim().toLowerCase() !== targetName) continue;
            if (!fallbackByName) fallbackByName = tileEl;
            if (!targetDesc || String(se.description || '').trim().toLowerCase() === targetDesc) {
              targetHighlightEl = tileEl;
              break;
            }
          }
          if (!targetHighlightEl) targetHighlightEl = fallbackByName;
        }
      }

      if (targetHighlightEl) {
        targetHighlightEl.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
        targetHighlightEl.classList.add('is-codex-tile-highlighted');

        const shopList = targetHighlightEl.closest('.rz-shop-list');
        if (shopList) shopList.classList.add('has-codex-spotlight');

        setTimeout(() => {
          if (document.body.contains(targetHighlightEl)) {
            targetHighlightEl.scrollIntoView({ behavior: 'instant', block: 'center', inline: 'nearest' });
          }
        }, 40);

        this._codexHighlightTimers.push(setTimeout(() => {
          this._clearCodexSpotlight();
        }, 5500));

        this._codexHighlightTimers.push(setTimeout(() => {
          this._codexDismissHandler = () => {
            this._clearCodexSpotlight();
          };
          document.addEventListener('pointerdown', this._codexDismissHandler, true);
        }, 200));
      } else {
        cardEl.scrollIntoView({ behavior: 'instant', block: 'center' });
        cardEl.classList.add('is-codex-card-highlighted');
        this._codexHighlightTimers.push(setTimeout(() => {
          this._clearCodexSpotlight();
        }, 3600));
      }
    };

    requestAnimationFrame(() => requestAnimationFrame(applyHighlight));
  }

  /**
   * Navigates directly from Global Item Search to the matching merchant, location, or boss card
   * and spotlights the exact item tile (or boss/NPC card when there is no shop tile).
   */
  async jumpToCodexSource(source) {
    if (!source || !source.cardId) return;

    const searchInput = document.getElementById('search-input');
    if (searchInput && searchInput.value) searchInput.value = '';
    this.searchQuery = '';

    if (source.sourceType === 'merchant') {
      const card = storage.data.merchants.find(c => c.id === source.cardId);
      if (!card) return;
      this.tabFilters.merchants = 'all';
      this.tabCategoryFilters.merchants = null;
      const needsShopOpen = !card.isAutoShop || !Array.isArray(card.shopItems)
        || (source.entryLine != null && !card.shopItems.some(b => b?.shopEntry?.line === source.entryLine));
      if (needsShopOpen) {
        try {
          await previewShop(card);
        } catch (err) {
          pasteHandler.showToast(err.message || t('rz.openShopFailed'), 'error');
        }
      }
      this.setActiveTab('merchants');
      this.renderCurrentTab();
      this._highlightCodexTarget(card.id, source.entryLine, {
        itemName: source.itemName || '',
        tab: 'merchants'
      });
      return;
    }

    if (source.sourceType === 'location') {
      const card = storage.data.locations.find(c => c.id === source.cardId);
      if (!card) return;
      this.tabFilters.locations = 'all';
      this.tabCategoryFilters.locations = null;
      const needsLocOpen = !card.isAutoShop || !Array.isArray(card.shopItems)
        || (source.entryLine != null && !card.shopItems.some(b => b?.shopEntry?.line === source.entryLine));
      if (needsLocOpen) {
        try {
          await previewLocationItems(card);
        } catch (err) {
          pasteHandler.showToast(err.message || t('rz.openLocFailed'), 'error');
        }
      }
      this.setActiveTab('locations');
      this.renderCurrentTab();
      this._highlightCodexTarget(card.id, source.entryLine, {
        itemName: source.itemName || '',
        rawDescription: source.rawDescription || '',
        tab: 'locations'
      });
      return;
    }

    if (source.sourceType === 'npc') {
      const card = storage.data.merchants.find(c => c.id === source.cardId);
      if (!card) return;
      this.tabFilters.merchants = 'all';
      this.tabCategoryFilters.merchants = null;
      this.setActiveTab('merchants');
      this.renderCurrentTab();
      this._highlightCodexTarget(card.id, null, { isNpcGiftBtn: true, tab: 'merchants' });
      return;
    }

    if (source.sourceType === 'boss') {
      const card = storage.data.bosses.find(c => c.id === source.cardId);
      if (!card) return;
      this.tabFilters.bosses = 'all';
      this.setActiveTab('bosses');
      this.renderCurrentTab();
      this._highlightCodexTarget(card.id, null, { tab: 'bosses' });
    }
  }

  findTagDefinition(tagId) {
    if (!tagId) return null;
    const preset = PRESET_TAGS.find(t => t.id === tagId);
    if (preset) return preset;

    // Check legacy mappings
    const legacyKey = LEGACY_TAG_MAP[tagId];
    if (legacyKey) {
      const found = PRESET_TAGS.find(t => t.id === legacyKey);
      if (found) return found;
    }

    // Custom tag
    let name = tagId;
    if (tagId.startsWith('custom:')) {
      name = tagId.slice(7);
    } else if (tagId.startsWith('custom_')) {
      name = tagId.slice(7).replace(/_/g, ' ');
    }
    return {
      id: tagId,
      name: name,
      icon: './assets/images/ikonki_tegov/poleznoe.png',
      isCustom: true
    };
  }
}

// Start app when DOM ready
document.addEventListener('DOMContentLoaded', () => {
  window.bigHatApp = new App();
});
