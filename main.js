const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Teaser pairs: restart both clips together once the longer one has finished.
function syncPair(a, b) {
  const restart = () => { a.currentTime = 0; b.currentTime = 0; a.play().catch(() => {}); b.play().catch(() => {}); };
  [a, b].forEach(v => { v.loop = false; v.addEventListener('ended', () => { if (a.ended && b.ended) restart(); }); });
  restart();
}
for (const pair of document.querySelectorAll('[data-pair]')) {
  const a = pair.querySelector('[data-a]'), b = pair.querySelector('[data-b]');
  if (reduceMotion) {
    [a, b].forEach(v => { v.removeAttribute('autoplay'); v.pause(); v.controls = true; });
  } else {
    syncPair(a, b);
  }
}

// Gallery, driven by the clip manifest; built when it nears the viewport so 32 clips do not compete with the teaser.
async function buildGallery() {
  const M = await (await fetch('assets/videos_web/manifest.json')).json();
  for (const board of ['PushT-Slip-Gentle', 'PushT-Slip-Aggressive']) {
    const grid = document.querySelector(`[data-board="${board}"] .gallery`);
    ['CEM', 'LiCEM'].forEach((solver, si) => {
      for (let t = 0; t < 8; t++) {
        const m = M.find(x => x.board === board && x.solver === solver && x.task === t);
        const label = m.success ? `solved · step ${m.success_step}` : 'failed (160-step cap)';
        grid.insertAdjacentHTML('beforeend', `
          <figure class="clip" style="--o:${t * 2 + si}" data-solver="${solver}" data-ok="${m.success}">
            <video src="${m.file}" poster="${m.poster}" muted loop playsinline preload="metadata" width="512" height="478"
                   aria-label="${board}, HSP with ${solver} legs, task ${t}, ${label}"></video>
            <figcaption><span class="chip ${solver.toLowerCase()}">${solver}</span> task ${t}<br>
              <span class="pill ${m.success ? 'ok' : 'bad'}">${label}</span></figcaption>
          </figure>`);
      }
    });
  }
  document.querySelectorAll('.clip video').forEach(v => {
    v.addEventListener('mouseenter', () => v.play().catch(() => {}));
    v.addEventListener('mouseleave', () => v.pause());
    v.addEventListener('click', () => (v.paused ? v.play().catch(() => {}) : v.pause()));
  });
  applyFilter();
}
const near = new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { near.disconnect(); buildGallery(); }
}, { rootMargin: '800px 0px' });
near.observe(document.querySelector('#gallery'));

// Gallery filters.
const filter = { board: 'all', solver: 'all', ok: 'all' };
function applyFilter() {
  document.querySelectorAll('.board').forEach(b => {
    b.hidden = filter.board !== 'all' && b.dataset.board !== filter.board;
  });
  document.querySelectorAll('.clip').forEach(c => {
    c.hidden = (filter.solver !== 'all' && c.dataset.solver !== filter.solver) ||
               (filter.ok !== 'all' && c.dataset.ok !== filter.ok);
    if (c.hidden) c.querySelector('video').pause();
  });
}
document.querySelectorAll('.fgroup').forEach(g => g.addEventListener('click', e => {
  const btn = e.target.closest('.f');
  if (!btn) return;
  g.querySelectorAll('.f').forEach(f => f.classList.toggle('on', f === btn));
  filter[g.dataset.filter] = btn.dataset.v;
  applyFilter();
}));

// BibTeX copy.
const copy = document.querySelector('#copy-bib');
copy.onclick = async () => {
  await navigator.clipboard.writeText(document.querySelector('#bibtex pre').innerText);
  copy.textContent = 'Copied';
  setTimeout(() => { copy.textContent = 'Copy'; }, 1500);
};

// Highlight the current section in the table of contents.
const links = new Map([...document.querySelectorAll('.toc a')].map(a => [a.getAttribute('href').slice(1), a]));
const targets = [...links.keys()].map(id => document.getElementById(id));
let ticking = false;
function markActive() {
  ticking = false;
  const line = innerHeight * 0.3;
  let current = targets[0];
  for (const el of targets) if (el.getBoundingClientRect().top <= line) current = el;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = targets.at(-1);
  links.forEach((a, id) => a.classList.toggle('active', id === current.id));
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(markActive); } }, { passive: true });
markActive();
