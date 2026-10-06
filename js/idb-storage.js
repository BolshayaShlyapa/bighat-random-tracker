/**
 * BigHat RANDOM TRACKER - IndexedDB Screenshot Storage Service
 * Provides virtually unlimited storage for WebP/JPEG screenshots,
 * completely preventing LocalStorage quota exceeded errors.
 */

const DB_NAME = 'bighat_screenshots_db';
const DB_VERSION = 1;
const STORE_NAME = 'screenshots';

class IdbStorage {
  constructor() {
    this.dbPromise = this.openDB();
  }

  openDB() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        console.warn('IndexedDB not supported in this environment');
        resolve(null);
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };

      request.onsuccess = (e) => {
        resolve(e.target.result);
      };

      request.onerror = (e) => {
        console.error('IndexedDB open error:', e.target.error);
        resolve(null);
      };
    });
  }

  async getScreenshot(key) {
    try {
      const db = await this.dbPromise;
      if (!db) return null;

      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          resolve(req.result ? req.result.dataUrl : null);
        };
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async setScreenshot(key, dataUrl) {
    try {
      const db = await this.dbPromise;
      if (!db) return false;

      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.put({ key, dataUrl, updatedAt: Date.now() });
        req.onsuccess = () => resolve(true);
        req.onerror = (e) => {
          console.error('IndexedDB put error:', e.target.error);
          resolve(false);
        };
      });
    } catch (e) {
      console.error('Failed to set screenshot in IndexedDB:', e);
      return false;
    }
  }

  async deleteScreenshot(key) {
    try {
      const db = await this.dbPromise;
      if (!db) return false;

      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.delete(key);
        req.onsuccess = () => resolve(true);
        req.onerror = () => resolve(false);
      });
    } catch (_) {
      return false;
    }
  }

  async getAllScreenshotsMap() {
    try {
      const db = await this.dbPromise;
      if (!db) return new Map();

      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const map = new Map();
          if (Array.isArray(req.result)) {
            req.result.forEach(item => {
              if (item && item.key && item.dataUrl) {
                map.set(item.key, item.dataUrl);
              }
            });
          }
          resolve(map);
        };
        req.onerror = () => resolve(new Map());
      });
    } catch (_) {
      return new Map();
    }
  }

  async clearAll() {
    try {
      const db = await this.dbPromise;
      if (!db) return false;

      return new Promise((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const req = store.clear();
        req.onsuccess = () => resolve(true);
        req.onerror = () => resolve(false);
      });
    } catch (_) {
      return false;
    }
  }
}

export const idbStorage = new IdbStorage();
