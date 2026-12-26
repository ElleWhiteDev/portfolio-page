/**
 * Gallery Manager Module
 * Swaps project screenshots in and out of the hero image
 * @module galleryManager
 */

import { CONFIG } from './config.js';
import { safeQuerySelectorAll, addSafeEventListener } from './utils.js';

const SWIPE_DISTANCE = 40;

/**
 * Wraps an index so stepping past either end loops around
 * @param {number} index - Requested index
 * @param {number} length - Number of slides
 * @returns {number} Index within range
 */
export function wrapIndex(index, length) {
  return ((index % length) + length) % length;
}

/**
 * GalleryManager class for handling project galleries
 */
export class GalleryManager {
  /**
   * Initializes every gallery on the page
   */
  initialize() {
    safeQuerySelectorAll(CONFIG.SELECTORS.GALLERY).forEach(root => this.initializeGallery(root));
  }

  /**
   * Wires up one gallery
   * @param {Element} root - Element containing the hero image and its controls
   */
  initializeGallery(root) {
    const stage = root.querySelector('.gallery-stage');
    const slides = Array.from(root.querySelectorAll('.gallery-slide'));
    if (!stage || slides.length === 0) return;

    const gallery = {
      stage,
      slides,
      thumbs: Array.from(root.querySelectorAll('.gallery-thumb')),
      caption: root.querySelector('.gallery-caption'),
      index: 0,
    };
    const step = offset => this.show(gallery, gallery.index + offset);

    gallery.thumbs.forEach((thumb, index) => {
      addSafeEventListener(thumb, 'click', () => this.show(gallery, index));
    });
    addSafeEventListener(root.querySelector('.gallery-prev'), 'click', () => step(-1));
    addSafeEventListener(root.querySelector('.gallery-next'), 'click', () => step(1));
    this.initializeSwipe(stage, step);

    this.show(gallery, 0);
  }

  /**
   * Steps the gallery on a sideways swipe
   * @param {Element} stage - Hero image container
   * @param {Function} step - Called with 1 for next or -1 for previous
   */
  initializeSwipe(stage, step) {
    let start = null;

    addSafeEventListener(stage, 'touchstart', event => {
      // Ignore pinch-zoom
      start = event.touches.length === 1 ? event.touches[0] : null;
    });
    addSafeEventListener(stage, 'touchend', event => {
      if (!start) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - start.clientX;
      const dy = end.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    });
  }

  /**
   * Puts a screenshot in the hero spot
   * @param {Object} gallery - Gallery record
   * @param {number} target - Slide index, wrapped at both ends
   */
  show(gallery, target) {
    const { stage, slides, thumbs, caption } = gallery;
    const index = wrapIndex(target, slides.length);

    gallery.index = index;
    slides.forEach((slide, i) => {
      slide.hidden = i !== index;
    });
    thumbs.forEach((thumb, i) => {
      thumb.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
    stage.classList.toggle('is-portrait', slides[index].classList.contains('is-portrait'));
    if (caption) caption.textContent = slides[index].dataset.caption;
  }
}
