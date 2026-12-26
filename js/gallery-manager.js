/**
 * Gallery Manager Module
 * Drives the project screenshot galleries and the shared full-size viewer
 * @module galleryManager
 */

import { CONFIG } from './config.js';
import { safeQuerySelector, safeQuerySelectorAll, addSafeEventListener } from './utils.js';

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
  constructor(audioManager) {
    this.audioManager = audioManager;
    this.viewer = null;
    this.viewerGallery = null;
    this.viewerIndex = 0;
  }

  /**
   * Initializes every gallery on the page and the full-size viewer
   */
  initialize() {
    this.initializeViewer();
    safeQuerySelectorAll(CONFIG.SELECTORS.GALLERY).forEach(root => this.initializeGallery(root));
  }

  /**
   * Wires up one gallery. The track is a native scroll-snap container, so
   * swiping works without any script; this keeps the controls in step with it.
   * @param {Element} root - Element containing the track and its controls
   */
  initializeGallery(root) {
    const track = root.querySelector('.gallery-track');
    const slides = Array.from(root.querySelectorAll('.gallery-slide'));
    if (!track || slides.length === 0) return;

    const gallery = {
      track,
      slides,
      thumbs: Array.from(root.querySelectorAll('.gallery-thumb')),
      caption: root.querySelector('.gallery-caption'),
      index: 0,
    };

    slides.forEach((slide, index) => {
      addSafeEventListener(slide, 'click', () => this.openViewer(gallery, index));
    });
    gallery.thumbs.forEach((thumb, index) => {
      addSafeEventListener(thumb, 'click', () => this.goTo(gallery, index));
    });
    addSafeEventListener(root.querySelector('.gallery-prev'), 'click', () => {
      this.goTo(gallery, gallery.index - 1);
    });
    addSafeEventListener(root.querySelector('.gallery-next'), 'click', () => {
      this.goTo(gallery, gallery.index + 1);
    });

    let settleTimeout;
    addSafeEventListener(track, 'scroll', () => {
      clearTimeout(settleTimeout);
      settleTimeout = setTimeout(() => {
        if (track.clientWidth === 0) return;
        this.setCurrent(gallery, Math.round(track.scrollLeft / track.clientWidth));
      }, CONFIG.ANIMATION.GALLERY_SETTLE_DELAY);
    });

    this.setCurrent(gallery, 0);
  }

  /**
   * Scrolls a gallery to a slide
   * @param {Object} gallery - Gallery record
   * @param {number} target - Slide index, wrapped at both ends
   * @param {string} behavior - Scroll behavior
   */
  goTo(gallery, target, behavior = 'smooth') {
    const index = wrapIndex(target, gallery.slides.length);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    gallery.track.scrollTo({
      left: index * gallery.track.clientWidth,
      behavior: reduceMotion ? 'auto' : behavior,
    });
    this.setCurrent(gallery, index);
  }

  /**
   * Marks a slide as current in the thumbnails and caption
   * @param {Object} gallery - Gallery record
   * @param {number} index - Slide index
   */
  setCurrent(gallery, index) {
    gallery.index = index;
    gallery.thumbs.forEach((thumb, i) => {
      thumb.setAttribute('aria-current', i === index ? 'true' : 'false');
    });
    if (gallery.caption) {
      gallery.caption.textContent = gallery.slides[index].dataset.caption;
    }
  }

  /**
   * Wires up the full-size viewer dialog
   */
  initializeViewer() {
    this.viewer = safeQuerySelector(CONFIG.SELECTORS.GALLERY_VIEWER);
    if (!this.viewer) return;

    const step = offset => this.showInViewer(this.viewerIndex + offset);

    addSafeEventListener(this.viewer.querySelector('.viewer-prev'), 'click', () => step(-1));
    addSafeEventListener(this.viewer.querySelector('.viewer-next'), 'click', () => step(1));
    addSafeEventListener(this.viewer.querySelector('.viewer-close'), 'click', () => {
      this.viewer.close();
    });
    addSafeEventListener(this.viewer, 'click', event => {
      if (event.target === this.viewer) this.viewer.close();
    });
    addSafeEventListener(this.viewer, 'keydown', event => {
      if (event.key === 'ArrowLeft') step(-1);
      if (event.key === 'ArrowRight') step(1);
    });
    addSafeEventListener(this.viewer, 'close', () => {
      this.goTo(this.viewerGallery, this.viewerIndex, 'auto');
    });
  }

  /**
   * Opens the full-size viewer
   * @param {Object} gallery - Gallery record
   * @param {number} index - Slide index
   */
  openViewer(gallery, index) {
    if (!this.viewer) return;

    this.audioManager.playClick();
    this.viewerGallery = gallery;
    this.showInViewer(index);
    this.viewer.showModal();
  }

  /**
   * Shows a slide in the open viewer
   * @param {number} target - Slide index, wrapped at both ends
   */
  showInViewer(target) {
    const { slides } = this.viewerGallery;
    this.viewerIndex = wrapIndex(target, slides.length);

    const slide = slides[this.viewerIndex];
    const source = slide.querySelector('img');
    const image = this.viewer.querySelector('.viewer-image');
    image.src = source.src;
    image.alt = source.alt;
    this.viewer.querySelector('.viewer-caption').textContent =
      `${slide.dataset.caption} (${this.viewerIndex + 1} of ${slides.length})`;
  }
}
