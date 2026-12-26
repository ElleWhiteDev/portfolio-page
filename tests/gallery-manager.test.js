/**
 * Unit tests for Gallery Manager
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { GalleryManager, wrapIndex } from '../js/gallery-manager.js';

describe('GalleryManager', () => {
  const $ = selector => document.querySelector(selector);
  const visible = () =>
    Array.from(document.querySelectorAll('.gallery-slide'))
      .filter(slide => !slide.hidden)
      .map(slide => slide.dataset.caption);
  const swipe = (fromX, toX, toY = 100) => {
    const fire = (type, key, x, y) => {
      const event = new Event(type);
      event[key] = [{ clientX: x, clientY: y }];
      $('.gallery-stage').dispatchEvent(event);
    };
    fire('touchstart', 'touches', fromX, 100);
    fire('touchend', 'changedTouches', toX, toY);
  };

  beforeEach(() => {
    document.body.innerHTML = `
      <div data-gallery>
        <div class="gallery-stage">
          <img class="gallery-slide" data-caption="One">
          <img class="gallery-slide" data-caption="Two" hidden>
          <img class="gallery-slide is-portrait" data-caption="Three" hidden>
        </div>
        <button class="gallery-prev"></button>
        <button class="gallery-thumb"></button>
        <button class="gallery-thumb"></button>
        <button class="gallery-thumb"></button>
        <button class="gallery-next"></button>
        <p class="gallery-caption"></p>
      </div>`;
    new GalleryManager().initialize();
  });

  it('wraps indexes at both ends', () => {
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(1, 3)).toBe(1);
  });

  it('starts on the first screenshot', () => {
    expect(visible()).toEqual(['One']);
    expect($('.gallery-caption').textContent).toBe('One');
  });

  it('replaces the hero with the clicked thumbnail', () => {
    const thumbs = document.querySelectorAll('.gallery-thumb');
    thumbs[2].click();
    expect(visible()).toEqual(['Three']);
    expect($('.gallery-caption').textContent).toBe('Three');
    expect(thumbs[2].getAttribute('aria-current')).toBe('true');
    expect($('.gallery-stage').classList.contains('is-portrait')).toBe(true);

    thumbs[1].click();
    expect(visible()).toEqual(['Two']);
    expect($('.gallery-stage').classList.contains('is-portrait')).toBe(false);
  });

  it('moves with the arrows and loops around', () => {
    $('.gallery-prev').click();
    expect(visible()).toEqual(['Three']);
    $('.gallery-next').click();
    expect(visible()).toEqual(['One']);
  });

  it('steps on sideways swipes but not on vertical scrolls or taps', () => {
    swipe(300, 100);
    expect(visible()).toEqual(['Two']);
    swipe(100, 300);
    expect(visible()).toEqual(['One']);
    swipe(300, 240, 400);
    swipe(300, 295);
    expect(visible()).toEqual(['One']);
  });
});
