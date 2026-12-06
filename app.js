// NFL Props Board: reads data/board.json, data/defense.json and data/meta.json (written by build_site.py).
(() => {
  const $ = (id) => document.getElementById(id);
  const state = { game: '', market: 'noTD', pos: '', side: '', match: '', edge: null, player: '',
                  sort: 'best_edge_pct', dir: -1, dstat: 'Rec yds to WRs', limit: 200 };
  let rows = [], defense = [];
  const TEXT_KEYS = new Set(['player', 'pos', 'matchup', 'kickoff', 'market', 'over_book', 'under_book', 'best_side', 'defense_stat', 'notes', 'defense_rank']);
  const gameOf = (r) => [r.team, r.opp].sort().join(' / ');
  const fmt1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
  const signed = (v) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + fmt1(Math.abs(v)));
  const kick = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  };
  const td = (tr, text, cls) => {
    const c = document.createElement('td');
    if (cls) c.className = cls;
    c.textContent = text == null || text === '' ? '—' : String(text);
    tr.append(c);
    return c;
  };
  const rankCls = (rk) => (rk != null && rk <= 8 ? 'easy' : rk != null && rk >= 25 ? 'hard' : '');

  function filtered() {
    const s = state, q = s.player.trim().toLowerCase();
    const out = rows.filter((r) =>
      (!s.game || gameOf(r) === s.game) &&
      (s.market === '' || (s.market === 'noTD' ? r.market !== 'Anytime TD' : r.market === s.market)) &&
      (!s.pos || r.pos === s.pos) &&
      (!s.side || r.best_side === s.side) &&
      (!s.match || (s.match === 'easy' ? r.defense_rank != null && r.defense_rank <= 8 : r.defense_rank != null && r.defense_rank >= 25)) &&
      (s.edge == null || r.best_edge_pct >= s.edge) &&
      (!q || r.player.toLowerCase().includes(q)));
    const k = s.sort;
    const val = (r) => {
      const v = r[k];
      if (v == null || v === '') return null;
      return (k === 'over_price' || k === 'under_price') ? +v : v;
    };
    out.sort((a, b) => {
      const x = val(a), y = val(b);
      if (x == null && y == null) return 0;
      if (x == null) return 1;
      if (y == null) return -1;
      return (x < y ? -1 : x > y ? 1 : 0) * s.dir;
    });
    return out;
  }

  function drawBoard() {
    const list = filtered();
    const body = $('board-body');
    $('count').textContent = `${list.length} of ${rows.length} lines shown`;
    if (!list.length) {
      const tr = document.createElement('tr');
      const c = td(tr, 'No lines match these filters.', 'empty');
      c.colSpan = 23;
      body.replaceChildren(tr);
      $('more').hidden = true;
      return;
    }
    const frag = document.createDocumentFragment();
    for (const r of list.slice(0, state.limit)) {
      const tr = document.createElement('tr');
      td(tr, r.player, 'player');
      td(tr, r.pos, 'muted');
      td(tr, r.matchup);
      td(tr, kick(r.kickoff), 'muted opt');
      td(tr, r.market);
      td(tr, r.line, 'num');
      td(tr, r.projection, 'num');
      td(tr, r.proj_vs_line == null ? null : signed(r.proj_vs_line), 'num opt ' + (r.proj_vs_line > 0 ? 'good' : r.proj_vs_line < 0 ? 'bad' : ''));
      td(tr, r.last4_avg, 'num opt');
      td(tr, r.season_avg, 'num opt');
      td(tr, r.over_price, 'num');
      td(tr, r.over_book, 'muted opt');
      td(tr, r.under_price, 'num');
      td(tr, r.under_book, 'muted opt');
      td(tr, r.over_pct_blend, 'num opt');
      const sideTd = td(tr, '');
      const chip = document.createElement('span');
      chip.className = 'side ' + r.best_side;
      chip.textContent = r.best_side;
      sideTd.replaceChildren(chip);
      td(tr, signed(r.best_edge_pct), 'num ' + (r.best_edge_pct >= 5 ? 'good' : r.best_edge_pct < 0 ? 'bad' : ''));
      td(tr, r.defense_stat, 'opt');
      td(tr, r.defense_allowed_pg, 'num opt');
      td(tr, r.defense_league_avg, 'num opt');
      td(tr, r.defense_vs_league_pct == null ? null : signed(r.defense_vs_league_pct), 'num opt');
      td(tr, r.defense_rank, 'num ' + rankCls(r.defense_rank));
      td(tr, r.notes, 'notes opt');
      frag.append(tr);
    }
    body.replaceChildren(frag);
    const left = list.length - state.limit;
    $('more').hidden = left <= 0;
    $('more').textContent = `Show ${Math.min(left, 200)} more`;
  }

  function drawDefense() {
    const list = defense.filter((r) => r.stat === state.dstat).sort((a, b) => a.rank - b.rank);
    const max = Math.max(1, ...list.map((r) => r.allowed_per_game));
    const frag = document.createDocumentFragment();
    for (const r of list) {
      const tr = document.createElement('tr');
      td(tr, r.rank, 'num ' + rankCls(r.rank));
      td(tr, r.defense_name ? `${r.defense} · ${r.defense_name}` : r.defense, 'player');
      td(tr, r.allowed_per_game, 'num');
      td(tr, r.league_avg, 'num');
      td(tr, signed(r.vs_league_pct), 'num ' + (r.vs_league_pct > 0 ? 'good' : 'bad'));
      const c = document.createElement('td');
      const bar = document.createElement('div'); bar.className = 'bar';
      const fill = document.createElement('i'); fill.className = rankCls(r.rank);
      fill.style.width = (100 * r.allowed_per_game / max) + '%';
      bar.append(fill); c.append(bar); tr.append(c);
      frag.append(tr);
    }
    $('def-body').replaceChildren(frag);
  }

  function drawTop() {
    const top = rows.filter((r) => r.market !== 'Anytime TD').sort((a, b) => b.best_edge_pct - a.best_edge_pct).slice(0, 6);
    const frag = document.createDocumentFragment();
    for (const r of top) {
      const t = document.createElement('div'); t.className = 'tile';
      const who = document.createElement('div'); who.className = 'who'; who.textContent = `${r.player} (${r.team})`;
      const what = document.createElement('div'); what.className = 'what';
      const price = r.best_side === 'Under' ? `${r.under_price} ${r.under_book}` : `${r.over_price} ${r.over_book}`;
      what.textContent = `${r.best_side} ${r.line} ${r.market} · ${price}`;
      const big = document.createElement('div'); big.className = 'big'; big.textContent = `${signed(r.best_edge_pct)}% edge`;
      const why = document.createElement('div'); why.className = 'why';
      why.textContent = `Proj ${r.projection} vs ${r.line} · vs ${r.opp}, def rank ${r.defense_rank ?? '—'}`;
      t.append(who, what, big, why);
      frag.append(t);
    }
    $('tiles').replaceChildren(frag);
    const lines = rows.filter((r) => r.market !== 'Anytime TD');
    const n5 = lines.filter((r) => r.best_edge_pct >= 5).length;
    const lede = $('lede');
    lede.textContent = '';
    const b1 = document.createElement('b'); b1.textContent = n5;
    const b2 = document.createElement('b'); b2.textContent = lines.length;
    lede.append(b1, ' of the ', b2, ' yardage and catch lines this week show a 5%+ edge for the projection. Filter by game, position or matchup below.');
  }

  function fillGames() {
    const sel = $('f-game');
    const games = [...new Set(rows.map(gameOf))].sort();
    sel.replaceChildren(new Option('All games', ''), ...games.map((g) => new Option(g, g)));
  }

  function wire() {
    const on = (id, ev, fn) => $(id).addEventListener(ev, (e) => { fn(e.target.value); state.limit = 200; drawBoard(); });
    on('f-game', 'change', (v) => { state.game = v; });
    on('f-market', 'change', (v) => { state.market = v; });
    on('f-pos', 'change', (v) => { state.pos = v; });
    on('f-side', 'change', (v) => { state.side = v; });
    on('f-match', 'change', (v) => { state.match = v; });
    on('f-edge', 'input', (v) => { state.edge = v === '' ? null : +v; });
    on('f-player', 'input', (v) => { state.player = v; });
    $('f-dstat').addEventListener('change', (e) => { state.dstat = e.target.value; drawDefense(); });
    $('more').addEventListener('click', () => { state.limit += 200; drawBoard(); });
    const ths = document.querySelectorAll('#board-table th[data-k]');
    for (const th of ths) {
      th.tabIndex = 0;
      const go = () => {
        const k = th.dataset.k;
        if (state.sort === k) state.dir = -state.dir;
        else { state.sort = k; state.dir = TEXT_KEYS.has(k) ? 1 : -1; }
        ths.forEach((o) => o.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', state.dir === 1 ? 'ascending' : 'descending');
        drawBoard();
      };
      th.addEventListener('click', go);
      th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    }
  }

  async function load() {
    try {
      const get = (p) => fetch(p, { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(p); return r.json(); });
      const [b, d, m] = await Promise.all([get('data/board.json'), get('data/defense.json'), get('data/meta.json')]);
      rows = b; defense = d;
      const built = new Date(m.built_at);
      $('stamp').textContent = `Updated ${built.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}` +
        (m.lines_saved ? ` · lines as of ${m.lines_saved}` : '');
      fillGames(); wire(); drawTop(); drawBoard(); drawDefense();
    } catch (e) {
      $('lede').textContent = "This week's data couldn't be loaded. Try refreshing in a minute.";
    }
  }
  load();
})();
