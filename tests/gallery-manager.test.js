/**
 * Unit tests for Gallery Manager
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GalleryManager, wrapIndex } from '../js/gallery-manager.js';

const slide = n =>
  `<button class="gallery-slide" data-caption="Caption ${n}"><img src="/${n}.png" alt="Alt ${n}"></button>`;

describe('GalleryManager', () => {
  let audio;
  let viewer;
  const $ = selector => document.querySelector(selector);
  const current = () =>
    Array.from(document.querySelectorAll('.gallery-thumb')).map(t =>
      t.getAttribute('aria-current')
    );

  beforeEach(() => {
    document.body.innerHTML = `
      <div data-gallery>
        <div class="gallery-track">${slide(1)}${slide(2)}${slide(3)}</div>
        <button class="gallery-prev"></button>
        <button class="gallery-thumb"></button>
        <button class="gallery-thumb"></button>
        <button class="gallery-thumb"></button>
        <button class="gallery-next"></button>
        <p class="gallery-caption"></p>
      </div>
      <dialog id="gallery-viewer">
        <img class="viewer-image"><p class="viewer-caption"></p>
        <button class="viewer-prev"></button><button class="viewer-next"></button>
        <button class="viewer-close"></button>
      </dialog>`;
    window.matchMedia = vi.fn(() => ({ matches: false }));
    $('.gallery-track').scrollTo = vi.fn();
    viewer = $('#gallery-viewer');
    viewer.showModal = vi.fn();
    viewer.close = vi.fn(() => viewer.dispatchEvent(new Event('close')));
    audio = { playClick: vi.fn() };
    new GalleryManager(audio).initialize();
  });

  it('wraps indexes at both ends', () => {
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(1, 3)).toBe(1);
  });

  it('starts on the first slide', () => {
    expect(current()).toEqual(['true', 'false', 'false']);
    expect($('.gallery-caption').textContent).toBe('Caption 1');
  });

  it('moves with the arrows and loops around', () => {
    $('.gallery-prev').click();
    expect(current()).toEqual(['false', 'false', 'true']);
    $('.gallery-next').click();
    expect($('.gallery-caption').textContent).toBe('Caption 1');
  });

  it('jumps to a clicked thumbnail', () => {
    document.querySelectorAll('.gallery-thumb')[1].click();
    expect(current()).toEqual(['false', 'true', 'false']);
    expect($('.gallery-track').scrollTo).toHaveBeenCalled();
  });

  it('opens the viewer, steps by keyboard, and syncs the gallery on close', () => {
    document.querySelectorAll('.gallery-slide')[1].click();
    expect(viewer.showModal).toHaveBeenCalled();
    expect($('.viewer-image').alt).toBe('Alt 2');
    expect($('.viewer-caption').textContent).toBe('Caption 2 (2 of 3)');

    viewer.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect($('.viewer-image').alt).toBe('Alt 3');

    $('.viewer-close').click();
    expect(current()).toEqual(['false', 'false', 'true']);
  });
});
