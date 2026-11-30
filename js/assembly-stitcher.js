/**
 * BigHat RANDOM TRACKER - Screenshot Assembly & Stitcher Engine
 * Stitches multiple cropped DS2 shop tabs into a single unified composite screenshot,
 * eliminating the need for external programs like MS Paint.
 */

/**
 * Loads an image src into an HTMLImageElement
 * @param {string} src 
 * @returns {Promise<HTMLImageElement>}
 */
import {shopRows} from './shop-cards.js';
import {locationRows} from './location-items.js';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image for assembly stitching'));
    img.src = src;
  });
}

/**
 * Stitches an array of assembly blocks vertically into one cohesive screenshot.
 * Each block is placed on the level below, left-aligned, preserving native resolution.
 * 
 * @param {Array<{ id: string, image: string, label?: string }>} blocks 
 * @param {Object} options 
 * @returns {Promise<string|null>} DataURL (image/png) of stitched composite
 */
export async function stitchAssemblyBlocks(blocks, options = {}) {
  if (!blocks || !Array.isArray(blocks) || blocks.length === 0) {
    return null;
  }

  const {
    gap = 6,
    backgroundColor = '#070a0f',
    padding = 10,
    addSeparatorLines = true
  } = options;

  // Filter valid image blocks
  if (blocks.some(b => b?.shopEntry)) {
    blocks = blocks.some(b => b?.shopEntry?.hidePrice)
      ? await locationRows(blocks, options.columns)
      : await shopRows(blocks, options.columns);
  }
  const validBlocks = blocks.filter(b => b && b.image && typeof b.image === 'string' && (
    b.image.startsWith('data:image') ||
    b.image.startsWith('http') ||
    b.image.startsWith('./') ||
    b.image.startsWith('/') ||
    b.image.startsWith('blob:')
  ));

  if (validBlocks.length === 0) {
    return null;
  }

  // Load all images in parallel
  const loadedList = await Promise.all(
    validBlocks.map(async (block, index) => {
      try {
        const img = await loadImage(block.image);
        return {
          img,
          block,
          index,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height
        };
      } catch (err) {
        console.warn('Could not load block for stitching:', block, err);
        return null;
      }
    })
  );

  const items = loadedList.filter(Boolean);
  if (items.length === 0) {
    return null;
  }

  // Calculate canvas dimensions:
  // Width is max item width + padding on left and right
  const maxItemWidth = Math.max(...items.map(it => it.width));
  const canvasWidth = maxItemWidth + (padding * 2);

  // Total height is sum of all item heights + gaps between them + padding top and bottom
  const totalItemsHeight = items.reduce((sum, it) => sum + it.height, 0);
  const totalGaps = (items.length - 1) * gap;
  const canvasHeight = totalItemsHeight + totalGaps + (padding * 2);

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');

  if (!ctx) return null;

  // Fill dark background canvas (Dark Souls aesthetic)
  ctx.fillStyle = backgroundColor;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // Draw each block on a level below, left-aligned
  let currentY = padding;

  for (let i = 0; i < items.length; i++) {
    const item = items[i];

    // Draw item screenshot left-aligned
    ctx.drawImage(item.img, padding, currentY);

    // If separator lines enabled and not the last item, draw a subtle dark division line
    if (addSeparatorLines && i < items.length - 1) {
      const sepY = currentY + item.height + Math.floor(gap / 2);
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, sepY);
      ctx.lineTo(padding + item.width, sepY);
      ctx.stroke();
    }

    currentY += item.height + gap;
  }

  return canvas.toDataURL('image/png');
}

/**
 * Triggers native browser download for the stitched screenshot
 * @param {string} cardName 
 * @param {string} dataUrl 
 */
export function downloadStitchedAssembly(cardName, dataUrl) {
  if (!dataUrl) return;
  const safeName = (cardName || 'merchant_shop').toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_а-яё]/gi, '');
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `${safeName}_polniy_magazin_${Date.now()}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
