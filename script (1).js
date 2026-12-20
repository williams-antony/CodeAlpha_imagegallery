(() => {
  'use strict';

  /* Photo data (images are embedded as base64, so no internet is needed) */
  const PHOTOS = window.PHOTOS || [];
  const CATEGORIES = ['Animals', 'Food', 'Nature', 'Music'];

  const $ = (sel, root = document) => root.querySelector(sel);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EASE = 'cubic-bezier(.22, .61, .36, 1)';
  const slug = (c) => c.toLowerCase();

  const grid = $('#grid');
  const filtersEl = $('#filters');
  const countEl = $('#count');

  let activeCat = 'All';
  let filterToken = 0;

  const svgZoom =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';

  /* ============================================================
     Build the grid
     ============================================================ */
  const items = PHOTOS.map((p) => {
    const li = document.createElement('li');
    li.className = 'item';
    li.dataset.id = p.id;
    li.dataset.cat = slug(p.cat);
    li.dataset.w = p.w;
    li.dataset.h = p.h;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'card';
    btn.setAttribute('aria-label', `Open ${p.title}, ${p.cat}`);

    const img = new Image();
    img.src = p.thumb;
    img.alt = p.alt;
    img.width = p.w;
    img.height = p.h;
    img.decoding = 'async';
    img.draggable = false;

    const cap = document.createElement('span');
    cap.className = 'card__cap';
    const dot = document.createElement('i');
    dot.className = 'dot';
    const title = document.createElement('strong');
    title.textContent = p.title;
    const tag = document.createElement('span');
    tag.textContent = p.cat;
    cap.append(dot, title, tag);

    const zoom = document.createElement('span');
    zoom.className = 'card__zoom';
    zoom.innerHTML = svgZoom;

    btn.append(img, cap, zoom);
    btn.addEventListener('click', () => openLightbox(p.id, btn));
    li.append(btn);
    grid.append(li);
    return li;
  });

  /* Masonry: each item spans as many small rows as its photo is tall */
  function layout() {
    const cs = getComputedStyle(grid);
    const gap = parseFloat(cs.columnGap) || 16;
    const unit = parseFloat(cs.gridAutoRows) || 8;
    items.forEach((it) => {
      if (it.hidden) return;
      const w = it.clientWidth;
      if (!w) return;
      const photoH = (w * it.dataset.h) / it.dataset.w;
      const span = Math.max(1, Math.round((photoH + gap) / unit));
      it.style.gridRowEnd = `span ${span}`;
    });
  }

  let lastWidth = 0;
  new ResizeObserver(() => {
    const w = grid.clientWidth;
    if (w !== lastWidth) {
      lastWidth = w;
      layout();
    }
  }).observe(grid);

  /* ============================================================
     Category filters
     ============================================================ */
  function buildFilters() {
    ['All', ...CATEGORIES].forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.cat = slug(cat);
      btn.dataset.name = cat;
      btn.setAttribute('aria-pressed', cat === activeCat ? 'true' : 'false');

      const av = document.createElement('span');
      av.className = 'chip__img';
      if (cat === 'All') {
        av.classList.add('chip__all');
        av.innerHTML = '<i></i><i></i><i></i><i></i>';
      } else {
        const cover = PHOTOS.find((p) => p.cat === cat);
        const im = new Image();
        im.src = cover.thumb;
        im.alt = '';
        av.append(im);
      }

      const n = cat === 'All' ? PHOTOS.length : PHOTOS.filter((p) => p.cat === cat).length;
      const label = document.createElement('span');
      label.textContent = cat;
      const count = document.createElement('small');
      count.textContent = n;

      btn.append(av, label, count);
      btn.addEventListener('click', () => setCategory(cat));
      filtersEl.append(btn);
    });
  }

  function setCategory(cat) {
    if (cat === activeCat) return;
    activeCat = cat;
    [...filtersEl.children].forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset.name === cat ? 'true' : 'false')
    );
    filterGrid(cat);
  }

  /* Filtering with FLIP: leaving cards fade out, the rest glide to their
     new positions, and incoming cards fade in. */
  function filterGrid(cat) {
    const token = ++filterToken;
    items.forEach((it) => it.getAnimations().forEach((a) => a.cancel()));

    const match = (it) => cat === 'All' || it.dataset.cat === slug(cat);
    const leaving = items.filter((it) => !it.hidden && !match(it));
    const entering = items.filter((it) => it.hidden && match(it));
    const staying = items.filter((it) => !it.hidden && match(it));

    const total = items.filter(match).length;
    countEl.textContent = `Showing ${total} of ${PHOTOS.length}`;

    const first = new Map(staying.map((it) => [it, it.getBoundingClientRect()]));

    const apply = () => {
      if (token !== filterToken) return;
      leaving.forEach((it) => { it.hidden = true; it.getAnimations().forEach((a) => a.cancel()); });
      entering.forEach((it) => { it.hidden = false; });
      layout();

      if (reduced) return;
      staying.forEach((it) => {
        const f = first.get(it);
        const l = it.getBoundingClientRect();
        const dx = f.left - l.left;
        const dy = f.top - l.top;
        if (dx || dy) {
          it.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
            { duration: 520, easing: EASE, fill: 'backwards' }
          );
        }
      });
      entering.forEach((it, i) => {
        it.animate(
          [
            { opacity: 0, transform: 'translateY(16px) scale(.95)' },
            { opacity: 1, transform: 'none' }
          ],
          { duration: 480, delay: 120 + i * 60, easing: EASE, fill: 'backwards' }
        );
      });
    };

    if (reduced || !leaving.length) {
      apply();
      return;
    }
    Promise.all(
      leaving.map(
        (it) =>
          it.animate(
            [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }],
            { duration: 200, easing: 'ease-out', fill: 'forwards' }
          ).finished.catch(() => {})
      )
    ).then(apply);
  }

  /* ============================================================
     Lightbox
     ============================================================ */
  const lb = {
    root: $('#lb'),
    stage: $('#lbStage'),
    img: $('#lbImg'),
    title: $('#lbTitle'),
    cat: $('#lbCat'),
    count: $('#lbCount'),
    strip: $('#lbStrip'),
    prev: $('#lbPrev'),
    next: $('#lbNext'),
    close: $('#lbClose'),
    play: $('#lbPlay'),
    bar: $('#lbProgress')
  };

  const SLIDE_MS = 3800;
  let list = [];
  let idx = 0;
  let isOpen = false;
  let closing = false;
  let navToken = 0;
  let playing = false;
  let progAnim = null;

  const itemFor = (id) => items.find((it) => it.dataset.id === id);

  function buildStrip() {
    lb.strip.textContent = '';
    list.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'lb__thumb';
      b.setAttribute('aria-label', `Show ${p.title}`);
      const im = new Image();
      im.src = p.thumb;
      im.alt = '';
      im.draggable = false;
      b.append(im);
      b.addEventListener('click', () => {
        if (i !== idx) go(i, i > idx ? 1 : -1);
      });
      lb.strip.append(b);
    });
  }

  function paintMeta() {
    const p = list[idx];
    lb.title.textContent = p.title;
    lb.cat.textContent = p.cat;
    lb.root.dataset.cat = slug(p.cat);
    lb.count.textContent = `${idx + 1} / ${list.length}`;
    lb.img.alt = p.alt;

    [...lb.strip.children].forEach((b, i) => {
      const on = i === idx;
      b.setAttribute('aria-current', on ? 'true' : 'false');
      if (on) {
        lb.strip.scrollTo({
          left: b.offsetLeft - (lb.strip.clientWidth - b.offsetWidth) / 2,
          behavior: reduced ? 'auto' : 'smooth'
        });
      }
    });
  }

  const flipFrom = (from, to) =>
    `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;

  async function openLightbox(id, trigger) {
    if (isOpen) return;
    isOpen = true;
    closing = false;

    list = PHOTOS.filter((p) => activeCat === 'All' || p.cat === activeCat);
    idx = Math.max(0, list.findIndex((p) => p.id === id));

    buildStrip();
    lb.img.src = list[idx].full;
    lb.root.hidden = false;
    document.documentElement.classList.add('lb-lock');
    paintMeta();

    try { await lb.img.decode(); } catch (e) { /* ignore */ }
    void lb.root.offsetWidth;            // let the browser register the starting state
    lb.root.classList.add('open');

    // Zoom the photo out of its thumbnail
    if (!reduced && trigger) {
      const from = trigger.querySelector('img').getBoundingClientRect();
      const to = lb.img.getBoundingClientRect();
      lb.img.animate(
        [
          { transformOrigin: '0 0', transform: flipFrom(from, to) },
          { transformOrigin: '0 0', transform: 'none' }
        ],
        { duration: 520, easing: EASE }
      );
    }
    lb.close.focus({ preventScroll: true });
  }

  async function closeLightbox() {
    if (!isOpen || closing) return;
    closing = true;
    stopPlay();
    navToken++;

    lb.root.classList.remove('open');
    document.documentElement.classList.remove('lb-lock');
    lb.img.getAnimations().forEach((a) => a.cancel());

    const el = itemFor(list[idx].id);
    let wait = 350;

    if (!reduced && el && !el.hidden) {
      el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      const to = el.querySelector('img').getBoundingClientRect();
      if (to.bottom > 0 && to.top < window.innerHeight) {
        const from = lb.img.getBoundingClientRect();
        lb.img.animate(
          [
            { transformOrigin: '0 0', transform: 'none' },
            { transformOrigin: '0 0', transform: flipFrom(to, from) }
          ],
          { duration: 440, easing: EASE, fill: 'forwards' }
        );
        wait = 440;
      }
    }

    await new Promise((r) => setTimeout(r, wait));
    lb.root.hidden = true;
    lb.img.getAnimations().forEach((a) => a.cancel());
    lb.img.removeAttribute('src');
    isOpen = false;
    closing = false;
    if (el) el.querySelector('.card').focus({ preventScroll: true });
  }

  async function go(to, dir) {
    if (!isOpen || closing) return;
    const token = ++navToken;
    idx = (to + list.length) % list.length;
    paintMeta();
    if (playing) restartProgress();

    if (reduced) {
      lb.img.src = list[idx].full;
      return;
    }

    const startOpacity = getComputedStyle(lb.img).opacity;
    lb.img.getAnimations().forEach((a) => a.cancel());
    const out = lb.img.animate(
      [
        { opacity: startOpacity, transform: 'none' },
        { opacity: 0, transform: `translateX(${-dir * 40}px)` }
      ],
      { duration: 160, easing: 'ease-in', fill: 'forwards' }
    );
    try { await out.finished; } catch (e) { return; }
    if (token !== navToken) return;

    lb.img.src = list[idx].full;
    try { await lb.img.decode(); } catch (e) { /* ignore */ }
    if (token !== navToken) return;

    out.cancel();
    lb.img.animate(
      [
        { opacity: 0, transform: `translateX(${dir * 40}px)` },
        { opacity: 1, transform: 'none' }
      ],
      { duration: 360, easing: EASE }
    );
  }

  /* Slideshow */
  function restartProgress() {
    if (progAnim) progAnim.cancel();
    progAnim = lb.bar.animate(
      [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
      { duration: SLIDE_MS, easing: 'linear', fill: 'forwards' }
    );
    progAnim.onfinish = () => { if (playing) go(idx + 1, 1); };
  }

  function startPlay() {
    playing = true;
    lb.play.classList.add('is-playing');
    lb.play.setAttribute('aria-pressed', 'true');
    lb.play.setAttribute('aria-label', 'Pause slideshow');
    lb.root.classList.add('playing');
    restartProgress();
  }

  function stopPlay() {
    playing = false;
    lb.play.classList.remove('is-playing');
    lb.play.setAttribute('aria-pressed', 'false');
    lb.play.setAttribute('aria-label', 'Start slideshow');
    lb.root.classList.remove('playing');
    if (progAnim) { progAnim.cancel(); progAnim = null; }
  }

  const togglePlay = () => (playing ? stopPlay() : startPlay());

  /* Controls */
  lb.next.addEventListener('click', () => go(idx + 1, 1));
  lb.prev.addEventListener('click', () => go(idx - 1, -1));
  lb.close.addEventListener('click', closeLightbox);
  lb.play.addEventListener('click', togglePlay);

  // Click on the empty dark area closes the viewer
  lb.root.addEventListener('click', (e) => {
    const t = e.target;
    if (
      t === lb.root ||
      t === lb.stage ||
      t.classList.contains('lb__backdrop') ||
      t.classList.contains('lb__frame')
    ) closeLightbox();
  });

  // Keyboard
  document.addEventListener('keydown', (e) => {
    if (!isOpen || closing) return;
    switch (e.key) {
      case 'Escape': e.preventDefault(); closeLightbox(); break;
      case 'ArrowRight': e.preventDefault(); go(idx + 1, 1); break;
      case 'ArrowLeft': e.preventDefault(); go(idx - 1, -1); break;
      case 'Home': e.preventDefault(); go(0, -1); break;
      case 'End': e.preventDefault(); go(list.length - 1, 1); break;
      case ' ':
        if (!e.target.closest('button')) { e.preventDefault(); togglePlay(); }
        break;
      case 'Tab': {
        const focusable = [...lb.root.querySelectorAll('button')];
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        break;
      }
    }
  });

  // Swipe or drag left/right on the photo
  let startX = null;
  lb.stage.addEventListener('pointerdown', (e) => { startX = e.clientX; });
  lb.stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX;
    startX = null;
    if (Math.abs(dx) > 60) go(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
  lb.stage.addEventListener('pointercancel', () => { startX = null; });

  /* ============================================================
     Start
     ============================================================ */
  buildFilters();
  countEl.textContent = `Showing ${PHOTOS.length} of ${PHOTOS.length}`;
  layout();

  if (!reduced) {
    items.forEach((it, i) => {
      it.animate(
        [
          { opacity: 0, transform: 'translateY(20px)' },
          { opacity: 1, transform: 'none' }
        ],
        { duration: 650, delay: 120 + i * 55, easing: EASE, fill: 'backwards' }
      );
    });
  }
})();
