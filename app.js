// ----- Données d’exemple de base -----
const BASE_REVIEWS = [
  {
    id: 'r1', type: 'game', title: 'Elden Ring: Shadow of the Erdtree',
    cover: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?q=80&w=1200&auto=format&fit=crop',
    tags: ['Action-RPG','Monde ouvert','FromSoftware'],
    rating: 9.2, date: '2025-06-20',
    excerpt: 'Un DLC titanesque : exigeant, labyrinthique, et follement gratifiant.',
    body: `Un level-design au cordeau, des boss mémorables et une densité d'idées remarquable.`
  },
  {
    id: 'r2', type: 'movie', title: 'Dune: Part Two',
    cover: 'https://images.unsplash.com/photo-1526318472351-c75fcf070305?q=80&w=1200&auto=format&fit=crop',
    tags: ['SF','Épique','Villeneuve'],
    rating: 8.7, date: '2024-03-01',
    excerpt: "Un opéra de sable monumental, hypnotique et brutal.",
    body: `Photographie minérale, sound design tellurique, et tragédie sculptée.`
  },
  {
    id: 'r3', type: 'series', title: 'Arcane - Saison 1',
    cover: 'https://images.unsplash.com/photo-1526947425960-945c6e72858b?q=80&w=1200&auto=format&fit=crop',
    tags: ['Animation','League of Legends','Steampunk'],
    rating: 9.4, date: '2021-11-06',
    excerpt: "Une claque visuelle et narrative.",
    body: `Direction artistique peinte, personnages ambivalents et rythmique exemplaire.`
  }
];

// ----- Sélecteurs utiles -----
const el = s => document.querySelector(s);
const els = s => Array.from(document.querySelectorAll(s));

// ----- État -----
const state = { cat: 'all', q: '', sort: 'date_desc', list: [] };

// ----- Persistance locale -----
const LS_REVIEWS = 'critikhub.reviews';
const LS_THEME = 'critikhub.theme';
const LS_VOTES = 'critikhub.votes'; // { [reviewId]: number 1..5 }

function loadReviews() {
  const fromLS = localStorage.getItem(LS_REVIEWS);
  if (fromLS) {
    try { return JSON.parse(fromLS); } catch (_) {}
  }
  return BASE_REVIEWS.slice();
}
function saveReviews(list) {
  localStorage.setItem(LS_REVIEWS, JSON.stringify(list));
}
function loadVotes() {
  try { return JSON.parse(localStorage.getItem(LS_VOTES) || '{}'); } catch { return {}; }
}
function saveVotes(obj) {
  localStorage.setItem(LS_VOTES, JSON.stringify(obj));
}

// ----- Format helpers -----
const formatStars = (n) => {
  const full = Math.floor(n);
  const half = n - full >= 0.5;
  let s = '';
  for(let i=0;i<full;i++) s += '★';
  if (half) s += '☆';
  while (s.length < 5) s += '·';
  return s;
};
const formatDate = (iso) => new Date(iso).toLocaleDateString('fr-FR', {year:'numeric', month:'short', day:'2-digit'});

// ----- Filtres/tri -----
function applyFilters() {
  let list = state.list.slice();
  if (state.cat !== 'all') list = list.filter(r => r.type === state.cat);
  const q = state.q.trim().toLowerCase();
  if (q) {
    list = list.filter(r =>
      r.title.toLowerCase().includes(q) ||
      r.tags.some(t => t.toLowerCase().includes(q)) ||
      r.excerpt.toLowerCase().includes(q) ||
      r.body.toLowerCase().includes(q)
    );
  }
  switch (state.sort) {
    case 'date_asc': list.sort((a,b)=> a.date.localeCompare(b.date)); break;
    case 'date_desc': list.sort((a,b)=> b.date.localeCompare(a.date)); break;
    case 'rating_asc': list.sort((a,b)=> a.rating - b.rating); break;
    case 'rating_desc': list.sort((a,b)=> b.rating - a.rating); break;
  }
  return list;
}

// ----- Rendu liste -----
function render() {
  const list = applyFilters();
  const grid = el('#grid');
  grid.innerHTML = '';
  if (list.length === 0) {
    grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; color:var(--muted); padding:30px;">Aucun résultat.</div>`;
    return;
  }
  for (const r of list) {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="thumb" style="background-image:url('${r.cover}')"></div>
      <div class="card-body">
        <div class="title">
          <span>${r.title}</span>
          <span class="chip">${r.type === 'game' ? '🎮' : r.type === 'movie' ? '🎬' : '📺'}</span>
        </div>
        <div class="chips">${r.tags.map(t=>`<button class="chip" data-tag="${t}">#${t}</button>`).join('')}</div>
        <div class="meta">
          <div class="stars" title="${r.rating.toFixed(1)}/10">${formatStars(r.rating)}</div>
          <div>${formatDate(r.date)}</div>
        </div>
        <div class="desc">${r.excerpt}</div>
        <div class="actions">
          <button class="btn" data-open="${r.id}">Lire</button>
          <a class="btn ghost" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(r.title)}">Google</a>
        </div>
      </div>
    `;
    grid.appendChild(card);
  }

  // Bind
  els('[data-open]').forEach(b=>{
    b.addEventListener('click', () => openModal(b.getAttribute('data-open')));
  });
  els('[data-tag]').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      el('#q').value = btn.getAttribute('data-tag');
      state.q = el('#q').value;
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

// ----- Modal critique + votes lecteurs -----
function openModal(id) {
  const r = state.list.find(x=>x.id===id);
  if (!r) return;
  el('#modalTitle').textContent = r.title;
  el('#modalChips').innerHTML = r.tags.map(t=>`<span class="chip">#${t}</span>`).join('');
  el('#modalStars').textContent = formatStars(r.rating);
  el('#modalStars').title = `${r.rating.toFixed(1)}/10`;
  el('#modalDate').textContent = formatDate(r.date);
  el('#modalContent').textContent = r.body;

  // Lecteurs - étoiles cliquables
  const votes = loadVotes();
  const current = votes[r.id] || 0;
  const box = el('#readerStars');
  box.innerHTML = '';
  for (let i=1;i<=5;i++){
    const s = document.createElement('span');
    s.className = 'star';
    s.textContent = i <= current ? '★' : '☆';
    s.title = `${i}/5`;
    s.addEventListener('click', ()=>{
      votes[r.id] = i;
      saveVotes(votes);
      openModal(r.id); // refresh
    });
    box.appendChild(s);
  }
  el('#readerInfo').textContent = current ? `Ta note: ${current}/5 (stockée localement)` : `Clique pour noter (stocké localement)`;

  el('#dialogReview').showModal();
}

// ----- Thème -----
function applyTheme(mode){
  document.documentElement.setAttribute('data-theme', mode);
  localStorage.setItem(LS_THEME, mode);
  el('#darkToggle').textContent = mode === 'dark' ? '🌙' : '☀️';
}

// ----- Ajout local -----
function addLocalReview(obj) {
  const id = 'r' + Math.random().toString(36).slice(2,8);
  const clean = {
    id, type: obj.type, title: obj.title.trim(),
    cover: obj.cover.trim(),
    tags: obj.tags ? obj.tags.split(',').map(x=>x.trim()).filter(Boolean) : [],
    rating: Math.max(0, Math.min(10, parseFloat(obj.rating) || 0)),
    date: obj.date,
    excerpt: obj.excerpt.trim(),
    body: obj.body.trim()
  };
  state.list.unshift(clean);
  saveReviews(state.list);
  render();
  return id;
}

// ----- Events init -----
document.addEventListener('DOMContentLoaded', () => {
  // data
  state.list = loadReviews();

  // tabs
  els('.tab').forEach(t=>{
    t.addEventListener('click', ()=>{
      els('.tab').forEach(x=>x.classList.remove('active'));
      t.classList.add('active');
      state.cat = t.getAttribute('data-cat');
      render();
    });
  });

  // search / sort
  el('#q').addEventListener('input', e=>{ state.q = e.target.value; render(); });
  el('#sort').addEventListener('change', e=>{ state.sort = e.target.value; render(); });

  // modals
  el('#closeDialog').addEventListener('click', ()=> el('#dialogReview').close());
  el('#dialogReview').addEventListener('click', (e)=> { if (e.target === e.currentTarget) e.currentTarget.close(); });

  // add dialog
  el('#openAdd').addEventListener('click', ()=> el('#dialogAdd').showModal());
  el('#closeAdd').addEventListener('click', ()=> el('#dialogAdd').close());
  el('#dialogAdd').addEventListener('click', (e)=> { if (e.target === e.currentTarget) e.currentTarget.close(); });
  el('#addForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries());
    addLocalReview(data);
    e.currentTarget.reset();
    el('#dialogAdd').close();
  });

  // theme
  const saved = localStorage.getItem(LS_THEME);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
  el('#darkToggle').addEventListener('click', ()=>{
    const curr = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(curr);
  });

  // footer year
  el('#year').textContent = new Date().getFullYear();

  // first render
  render();
});

// ----- API hook (optionnel) -----
// Si tu actives le serveur Node (voir README), tu peux remplacer la persistance locale par des fetch():
// async function fetchReviews(){ const r = await fetch('http://localhost:3000/reviews'); state.list = await r.json(); render(); }
// async function postReview(review){ await fetch('http://localhost:3000/reviews',{method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(review)}); await fetchReviews(); }
