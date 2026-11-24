const MAX_CONCURRENT = 6;
let activeCount = 0;
const waitQueue = [];

function runQueued(fn) {
  return new Promise((resolve, reject) => {
    const start = () => {
      activeCount++;
      Promise.resolve().then(fn).then(resolve, reject).finally(() => {
        activeCount--;
        if (waitQueue.length) waitQueue.shift()();
      });
    };
    if (activeCount < MAX_CONCURRENT) start();
    else waitQueue.push(start);
  });
}

async function fetchWithRetry(url, attempts = 3) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return response;
      lastErr = new Error('HTTP ' + response.status);
    } catch (err) {
      lastErr = err;
    }
    if (i + 1 < attempts) await new Promise(r => setTimeout(r, 80 * (i + 1)));
  }
  throw lastErr || new Error('Fetch failed');
}

let catalog;
export function bundledIcons() {
  catalog ??= fetchWithRetry(new URL('../assets/randomizer/icon-index.json', import.meta.url))
    .then(async response => response.json())
    .catch(error => { catalog = null; throw error; });
  return catalog;
}

export async function iconBlob(id, hint, fallbackIds = []) {
  const map = await bundledIcons().catch(() => null);
  let relPath = null;
  if (map) {
    for (const candidate of [id, ...fallbackIds]) {
      const num = Number(candidate);
      if (Number.isInteger(num) && map[num]?.path) {
        relPath = map[num].path;
        break;
      }
    }
  }
  relPath = relPath || hint;
  if (!relPath) return null;
  try {
    const response = await runQueued(() => fetchWithRetry(new URL('../Icons_ds2/' + relPath, import.meta.url)));
    return await response.blob();
  } catch {
    return null;
  }
}
