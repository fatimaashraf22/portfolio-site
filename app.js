const { projects, videos } = window.PORTFOLIO;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
}
const pic = (s, alt, extra = {}) => el('img', { src: s.src, alt, width: s.w, height: s.h, loading: 'lazy', ...extra });

/* swipeable slides */
function carousel(slides, name) {
  const strip = el('div', { class: 'slides', tabindex: 0, 'aria-label': name },
    ...slides.map((s, i) => pic(s, s.alt ?? `${name}, slide ${i + 1} of ${slides.length}`)));
  if (slides.length === 1) return [strip];
  const label = el('span');
  const at = () => Math.round(strip.scrollLeft / (strip.clientWidth || 1));
  const go = d => strip.scrollTo({ left: (at() + d) * strip.clientWidth, behavior: calm ? 'auto' : 'smooth' });
  const prev = el('button', { type: 'button', 'aria-label': 'Previous slide', onclick: () => go(-1) }, '<');
  const next = el('button', { type: 'button', 'aria-label': 'Next slide', onclick: () => go(1) }, '>');
  const sync = () => {
    label.textContent = `${at() + 1}/${slides.length}`;
    prev.disabled = at() === 0;
    next.disabled = at() === slides.length - 1;
  };
  strip.addEventListener('scroll', sync, { passive: true });
  strip.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(e.key === 'ArrowRight' ? 1 : -1); }
  });
  sync();
  return [strip, el('div', { class: 'ctl' }, prev, label, next)];
}

/* post viewer */
const viewer = document.querySelector('.viewer');
function show(item, name) {
  viewer.replaceChildren(
    el('div', { class: 'bar' }, el('span', {}, name), el('button', { type: 'button', 'aria-label': 'Close', onclick: () => viewer.close() }, 'x')),
    ...carousel(item.slides, name));
  viewer.showModal();
  viewer.querySelector('.slides').focus();
}
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });

/* rows of four or five, as even as possible */
function rows(list) {
  const count = Math.ceil(list.length / 5), out = [];
  for (let i = 0, at = 0; i < count; i++) {
    const n = Math.ceil((list.length - at) / (count - i));
    out.push(list.slice(at, at += n));
  }
  return out;
}

/* projects */
const home = document.getElementById('projects');
projects.forEach((p, i) => {
  const cover = it => it.slides[0];
  const star = p.items.find(it => it.id === p.featuredCarousel)
    ?? p.items.reduce((a, b) => (b.slides.length > a.slides.length ? b : a));
  const phonePosts = p.phoneGrid
    ? p.phoneGrid.map(id => p.items.find(it => it.id === id)).filter(Boolean)
    : p.items.slice(0, 12);
  const words = [['About the project', p.about], ['Result', p.result]].filter(w => w[1])
    .map(([h, t]) => el('p', {}, el('b', {}, h), t));
  const tile = it => {
    const label = `${p.name} post ${p.items.indexOf(it) + 1}`;
    if (it.coverOnly) return el('div', { class: 'tile' }, pic(cover(it), `${label} cover`));
    return el('button', { class: 'tile', type: 'button', onclick: () => show(it, p.name), 'aria-label': `Open ${label}` },
      pic(cover(it), ''), ...(it.slides.length > 1 ? [el('span', { class: 'count' }, `1/${it.slides.length}`)] : []));
  };

  home.append(el('section', { id: p.slug, style: `--c:${p.colour};--on:${p.ink}`, class: p.ink === '#fdfaf4' ? 'dark' : '' },
    el('div', { class: 'brief' }, el('div', { class: 'wrap' },
      el('div', {}, el('span', { class: 'tag' }, `project ${i + 1}`), el('h2', {}, p.name), el('div', { class: 'words' }, ...words)),
      ...(p.note ? [el('span', { class: 'note' }, p.note)] : []))),
    el('div', { class: 'rows' }, ...rows(p.items).map(r => el('div', { class: 'row', style: `--n:${r.length}` }, ...r.map(tile)))),
    el('div', { class: 'stage' }, el('div', { class: 'wrap' },
      el('div', { class: 'phone', 'aria-hidden': 'true' }, el('div', { class: 'screen' },
        el('div', { class: 'who' }, el('i', {}, el('img', { src: 'assets/px/heart.png', alt: '' })), p.name),
        el('div', { class: 'feed' }, ...phonePosts.map(it => pic(cover(it), ''))))),
      ...(star.slides.length > 1 ? [el('div', { class: 'win' }, el('div', { class: 'bar' }, el('span', {}, 'carousel')), ...carousel(star.slides, p.name))] : [])))));
});

/* videos */
const videoSection = document.getElementById('video');
const aiReels = document.getElementById('ai-videos');
const manualReels = document.getElementById('manual-reels');
const aiVideos = videos.filter(v => v.aiGenerated);
const manualVideos = videos.filter(v => !v.aiGenerated);
function layVideos(reels, videos, splitPortraits = false) {
  reels.closest('.video-group').hidden = videos.length === 0;
  if (!videos.length) return;
  const target = innerWidth < 860 ? 1.1 : 3.3;
  const sets = [[]];
  let sum = 0;
  for (const v of videos) {
    const r = v.w / v.h;
    const first = sets.at(-1)[0];
    const orientationChanges = first && (first.w < first.h) !== (v.w < v.h);
    if (sum && (sum + r > target * 1.06 || (splitPortraits && orientationChanges))) { sets.push([]); sum = 0; }
    sets.at(-1).push(v); sum += r;
  }
  reels.replaceChildren(...sets.map(set => {
    const total = set.reduce((a, v) => a + v.w / v.h, 0);
    const width = Math.min(100, Math.max(total / target, innerWidth < 860 ? .5 : 0) * 100);
    return el('div', { class: 'reel-row', style: `width:${total > target * .9 ? 100 : width}%` }, ...set.map(v =>
      el('figure', { class: 'reel', style: `--r:${v.w / v.h}` },
        el('video', { src: v.src, poster: v.poster, controls: '', playsinline: '', preload: 'none', 'aria-label': v.title,
          onplay: e => videoSection.querySelectorAll('video').forEach(o => o !== e.target && o.pause()) }),
        el('figcaption', {}, v.title))));
  }));
}
function layoutVideoGroups() {
  layVideos(aiReels, aiVideos, true);
  layVideos(manualReels, manualVideos);
}
layoutVideoGroups();
matchMedia('(max-width: 859px)').addEventListener('change', layoutVideoGroups);

/* desktop icons */
document.querySelector('.desktop').append(...[['about', 'about me', 'heart'],
  ...projects.map((p, i) => [p.slug, p.name, i % 2 ? 'folder' : 'folder-pink']),
  ['video', 'video', 'laptop'], ['contact', 'contact', 'envelope']]
  .map(([id, label, icon]) => el('a', { href: '#' + id }, el('img', { src: `assets/px/${icon}.png`, alt: '' }), el('span', {}, label))));

/* painted cells */
const hero = document.querySelector('.hero'), cv = hero.querySelector('canvas'), cx = cv.getContext('2d');
const PINK = '#ff5da2', PALE = '#ffd6e7', PURPLE = '#6c3cf0', YELLOW = '#ffd93d', INKS = [PINK, PURPLE, YELLOW];
const HEART = ['.##...##.', '#oo#.####', '#o#######', '#########', '.#######.', '..#####..', '...###...', '....#....'];
const DOTS = [[-14, 0, PINK], [-13, 2, PURPLE], [-15, 5, YELLOW], [-11, 6, PINK], [-10, 3, YELLOW], [-8, 1, PURPLE],
  [-7, 4, PINK], [-5, 2, YELLOW], [-4, 3, PINK], [-3, 1, PINK]];
let size, cols, rowsN, fixed, born, trail = new Map(), turn = 0, running = false;

function setup() {
  const W = hero.clientWidth, H = hero.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
  size = Math.round(Math.max(26, Math.min(56, W / 28)));
  hero.style.setProperty('--cell', size + 'px');
  cols = Math.ceil(W / size); rowsN = Math.ceil(H / size);
  const x0 = Math.floor(W / size) - 11 + (W < 600 ? 1 : 0), y0 = W < 600 ? 2 : Math.max(1, Math.round(rowsN * .12));
  fixed = [];
  HEART.forEach((r, y) => [...r].forEach((c, x) => c !== '.' && fixed.push([x0 + x, y0 + y, c === 'o' ? PALE : PINK])));
  const text = document.createRange(), top = hero.getBoundingClientRect();
  text.selectNodeContents(hero.querySelector('h1'));
  const lines = [...text.getClientRects()].filter(r => r.width > 2);
  const clear = (x, y) => !lines.some(r => x * size < r.right - top.left && (x + 1) * size > r.left - top.left && y * size < r.bottom - top.top && (y + 1) * size > r.top - top.top);
  DOTS.forEach(([x, y, c]) => x0 + x >= 0 && clear(x0 + x, y0 + y) && fixed.push([x0 + x, y0 + y, c]));
  fixed.sort((a, b) => a[0] - b[0]);
  kick();
}
function cell(x, y, c) { cx.fillStyle = c; cx.fillRect(x * size + 1, y * size + 1, size - 2, size - 2); }
function draw(t) {
  born ??= t;
  cx.fillStyle = '#1e1e1e'; cx.fillRect(0, 0, hero.clientWidth, hero.clientHeight);
  cx.fillStyle = '#333332';
  for (let x = 0; x <= cols; x++) cx.fillRect(x * size, 0, 1, hero.clientHeight);
  for (let y = 0; y <= rowsN; y++) cx.fillRect(0, y * size, hero.clientWidth, 1);
  const shown = calm ? fixed.length : Math.min(fixed.length, Math.floor((t - born) / 22));
  for (let i = 0; i < shown; i++) cell(...fixed[i]);
  for (const [k, v] of trail) {
    const age = (t - v.t) / 1800;
    if (age >= 1) { trail.delete(k); continue; }
    cx.globalAlpha = 1 - Math.floor(age * 5) / 5;
    cell(v.x, v.y, v.c);
    cx.globalAlpha = 1;
  }
  running = shown < fixed.length || trail.size > 0;
  if (running) requestAnimationFrame(draw);
}
function kick() { if (!running) { running = true; requestAnimationFrame(draw); } }
hero.addEventListener('pointermove', e => {
  if (calm) return;
  const b = cv.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / size), y = Math.floor((e.clientY - b.top) / size);
  const k = x + ',' + y, old = trail.get(k);
  trail.set(k, { x, y, t: performance.now(), c: old ? old.c : INKS[turn++ % 3] });
  kick();
});
addEventListener('resize', setup);
document.fonts.ready.then(setup);
