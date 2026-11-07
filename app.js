// Data: Cleveland Museum of Art Open Access API (CC0, no key needed). Image links come back inside each artwork record.
const API = 'https://openaccess-api.clevelandart.org/api/artworks';
const FIELDS =
  'id,accession_number,title,creation_date,creation_date_earliest,creators,culture,technique,type,measurements,url,images,current_location,did_you_know,description';
const TYPES = ['Painting', 'Sculpture', 'Print', 'Drawing', 'Photograph', 'Textile'];
const PLACES = ['France', 'Italy', 'Japan', 'China', 'Egypt', 'England', 'Netherlands', 'Greece'];
const ERAS = [
  ['-1500', 'Before 1500'],
  ['1500-1800', '1500 to 1800'],
  ['1800-1900', '1800 to 1900'],
  ['1900-', '1900 and later'],
];
const view = document.getElementById('view');
// Works we've already loaded, so opening one doesn't need a second request
const cache = new Map();
const errText = (e) => (e && e.name === 'TypeError' ? 'Could not reach the museum.' : e.message);

// Safe DOM helper: API text is always added as text, never as HTML
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  if (tag === 'img') e.addEventListener('error', () => e.classList.add('broken')); // hide the broken-image icon if a picture fails
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}

// Saved works persist in localStorage
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem('lumen-saved-cma')) || {};
} catch {
  saved = {};
}
const persist = () => {
  try {
    localStorage.setItem('lumen-saved-cma', JSON.stringify(saved));
  } catch {
    // Storage can be blocked (for example in private browsing), so the list simply won't persist
  }
  document.getElementById('savedCount').textContent = Object.keys(saved).length;
};
const slim = (w) => ({
  id: w.id,
  title: w.title,
  artist_title: w.artist_title,
  date_display: w.date_display,
  date_start: w.date_start,
  image: w.image,
  main_reference_number: w.main_reference_number,
  place_of_origin: w.place_of_origin,
});
function heart(w, onChange) {
  const b = h('button', { class: 'heart', type: 'button' });
  const paint = () => {
    const on = !!saved[w.id];
    b.textContent = on ? '♥' : '♡';
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', (on ? 'Remove from saved: ' : 'Save: ') + w.title);
  };
  b.addEventListener('click', () => {
    saved[w.id] ? delete saved[w.id] : (saved[w.id] = slim(w));
    persist();
    paint();
    onChange && onChange();
  });
  paint();
  return b;
}

// API
// The museum's records use their own field names, so we map them to the shorter names the rest of the app uses.
function normalize(a) {
  const c = (a.creators || [])[0],
    cult = (a.culture || [])[0];
  return {
    id: a.id,
    title: a.title,
    artist_title: c ? c.description.replace(/\s*\(.*$/, '') : '',
    artist_display: (a.creators || []).map((x) => x.description).join('\n'),
    date_display: a.creation_date,
    date_start: a.creation_date_earliest,
    image: a.images && a.images.web && a.images.web.url,
    medium_display: a.technique,
    dimensions: a.measurements,
    place_of_origin: cult ? cult.split(',')[0] : '',
    main_reference_number: a.accession_number,
    artwork_type_title: a.type,
    is_on_view: !!a.current_location,
    gallery_title: a.current_location,
    url: a.url,
    did_you_know: a.did_you_know,
    description: a.description,
  };
}
function buildQuery(o) {
  const limit = o.limit || 12;
  const p = new URLSearchParams({
    cc0: '1',
    has_image: '1',
    limit,
    skip: ((o.page || 1) - 1) * limit,
    fields: FIELDS,
  });
  if (o.q) p.set('q', o.q);
  if (o.type) p.set('type', o.type);
  if (o.place) p.set('culture', o.place);
  if (o.onView) p.set('currently_on_view', '1');
  if (o.era) {
    const [a, b] = o.era.split('-');
    if (a) p.set('created_after', a);
    if (b) p.set('created_before', b);
  }
  return p;
}
async function search(o) {
  const limit = o.limit || 12;
  const r = await fetch(`${API}?${buildQuery(o)}`);
  if (!r.ok) throw new Error('The collection service did not respond.');
  const j = await r.json();
  const works = j.data.map(normalize).filter((w) => w.image);
  works.forEach((w) => cache.set(String(w.id), w));
  return { works, total: j.info.total, pages: Math.ceil(j.info.total / limit) };
}
const meta = (w) =>
  [w.main_reference_number, w.date_display, w.place_of_origin && `Made in: ${w.place_of_origin}`]
    .filter(Boolean)
    .join(' | ');
const byline = (w) =>
  [w.artist_title || 'Artist unknown', w.date_display].filter(Boolean).join(', ');
const archImg = (w) => h('img', { src: w.image, alt: w.title, loading: 'lazy' });

// Views
function home() {
  document.title = 'Louvrelet: explore the Cleveland Museum of Art';
  const doors = h('div', { class: 'doors' });
  [
    ['Painting', 'PAINTINGS', 'Rooms of color', 200, 300],
    ['Sculpture', 'SCULPTURE', 'Rooms of form', 250, 400],
    ['Print', 'PRINTS', 'Rooms of line', 200, 300],
  ].forEach(([type, label, sub, w, ht]) => {
    const inner = h('div', { class: 'in', style: `height:${ht}px` });
    doors.append(
      h(
        'a',
        { class: 'door', href: `#/search?type=${encodeURIComponent(type)}` },
        h('div', { class: 'arch', style: `width:${w}px` }, inner),
        h('div', { class: 'dl' }, label),
        h('div', { class: 'dn' }, sub)
      )
    );
    search({ type, limit: 10 })
      .then((r) => {
        const x = r.works[0];
        if (x)
          inner.append(
            h('img', { src: x.image, alt: `${label.toLowerCase()} from the collection` })
          );
      })
      .catch(() => {});
  });
  const form = h(
    'form',
    {
      class: 'sbar',
      role: 'search',
      onsubmit: (e) => {
        e.preventDefault();
        const q = e.target.q.value.trim();
        location.hash = '#/search' + (q ? '?q=' + encodeURIComponent(q) : '');
      },
    },
    h('label', { class: 'sr', for: 'hq' }, 'Search artworks'),
    h('input', { id: 'hq', name: 'q', type: 'search', placeholder: 'Search artworks' }),
    h('button', { type: 'submit' }, 'Search')
  );
  const featured = h('div', { class: 'row4' });
  search({ limit: 12, onView: true, page: 1 + Math.floor(Math.random() * 30) })
    .then((r) => (r.works.length ? r : search({ limit: 12, onView: true })))
    .then((r) =>
      r.works
        .slice(0, 4)
        .forEach((w) =>
          featured.append(
            h(
              'a',
              { class: 'fc', href: `#/work/${w.id}` },
              h('div', { class: 'arch' }, h('div', { class: 'in' }, archImg(w))),
              h('h3', {}, w.title),
              h('p', {}, byline(w))
            )
          )
        )
    )
    .catch(() =>
      featured.append(h('p', { class: 'status' }, 'Could not load featured works. Try Search.'))
    );
  const way = (t, d, q, g) =>
    h(
      'a',
      { class: 'way' + (g ? ' g' : ''), href: `#/search?q=${encodeURIComponent(q)}` },
      h('h3', {}, t),
      h('p', {}, d)
    );
  view.replaceChildren(
    h(
      'section',
      { class: 'hero' },
      h(
        'div',
        { class: 'hero-text' },
        h('p', { class: 'eyebrow' }, 'Public-domain collection'),
        h('h1', { class: 'brand' }, 'Louvrelet'),
        h(
          'p',
          { class: 'lede' },
          'Search more than 30,000 open-access works from the Cleveland Museum of Art, from sculpture and paintings to prints and textiles.'
        ),
        form
      ),
      doors
    ),
    h('section', { class: 'block' }, h('h2', { class: 'hd' }, 'On view today'), featured),
    h(
      'section',
      { class: 'block' },
      h('h2', { class: 'hd' }, 'Ways in'),
      h(
        'div',
        { class: 'ways' },
        way('Light on water', 'Rivers, harbors, and ponds painted outdoors.', 'water landscape'),
        way(
          'Faces and figures',
          'Portraits and busts across two thousand years.',
          'portrait',
          true
        ),
        way(
          'Prints from Japan',
          'Woodblock prints, from landscapes to actors.',
          'japanese woodblock print'
        )
      )
    )
  );
}

function grid(list, empty) {
  return list.length ? list.map((w) => resultCard(w)) : [h('p', { class: 'status' }, empty)];
}
let rerender = () => {};
function resultCard(w) {
  const href = `#/work/${w.id}`;
  return h(
    'article',
    { class: 'rcard' },
    h('a', { href }, h('div', { class: 'arch' }, h('div', { class: 'in' }, archImg(w)))),
    h(
      'div',
      { class: 'rm' },
      h('a', { class: 'rt', href }, w.title),
      heart(w, () => rerender())
    ),
    h('p', { class: 'rl' }, meta(w))
  );
}

const withCurrent = (list, v) => (v && !list.includes(v) ? [...list, v] : list);

function searchView(params) {
  document.title = 'Search the collection: Louvrelet';
  const o = {};
  ['q', 'type', 'place', 'era', 'onView', 'sort'].forEach((k) => (o[k] = params.get(k) || ''));
  const sel = (name, label, opts) =>
    h(
      'label',
      {},
      label,
      h(
        'select',
        { name },
        h('option', { value: '' }, 'Any'),
        opts.map((x) => {
          const [v, t] = Array.isArray(x) ? x : [x, x];
          return h('option', { value: v, ...(o[name] === v ? { selected: '' } : {}) }, t);
        })
      )
    );
  const form = h(
    'form',
    { onsubmit: (e) => e.preventDefault(), onchange: apply },
    h(
      'label',
      {},
      'Search words',
      h('input', {
        type: 'search',
        name: 'q',
        value: o.q,
        placeholder: 'Artist, subject, or color',
      })
    ),
    sel('type', 'Type', withCurrent(TYPES, o.type)),
    sel('place', 'Place or culture', withCurrent(PLACES, o.place)),
    sel('era', 'Date', ERAS),
    sel('sort', 'Sort loaded works', [
      ['title', 'Title A to Z'],
      ['date', 'Oldest first'],
    ]),
    h(
      'label',
      { class: 'tg' },
      'Public domain only',
      h('input', { type: 'checkbox', checked: '', disabled: '' })
    ),
    h(
      'label',
      { class: 'tg' },
      'On view only',
      h('input', { type: 'checkbox', name: 'onView', ...(o.onView ? { checked: '' } : {}) })
    ),
    h('button', { type: 'submit', onclick: apply }, 'Apply')
  );
  function apply() {
    const f = new FormData(form),
      p = new URLSearchParams();
    for (const [k, v] of f) if (v && v.trim()) p.set(k, v.trim());
    location.hash = '#/search' + (p.toString() ? '?' + p : '');
  }
  const labels = {
    q: (v) => `Search: ${v}`,
    type: (v) => `Type: ${v}`,
    place: (v) => `Place: ${v}`,
    era: (v) => 'Date: ' + (ERAS.find((e) => e[0] === v) || [, v])[1],
    onView: () => 'On view',
  };
  const strip = h(
    'div',
    { class: 'strip', 'aria-label': 'Active filters' },
    Object.keys(labels)
      .filter((k) => o[k])
      .map((k) => {
        const p = new URLSearchParams(params);
        p.delete(k);
        return h(
          'a',
          {
            href: '#/search' + (p.toString() ? '?' + p : ''),
            'aria-label': 'Remove filter ' + labels[k](o[k]),
          },
          labels[k](o[k]),
          h('b', {}, '×')
        );
      }),
    !Object.keys(labels).some((k) => o[k]) && 'Showing all public-domain works'
  );
  const title = h('h1', { class: 'pt' }, 'Search the collection'),
    list = h('div', { class: 'grid' }),
    status = h('p', { class: 'status', 'aria-live': 'polite' }),
    more = h('button', { class: 'more', hidden: '' }, 'Show more works');
  view.replaceChildren(
    h(
      'div',
      { class: 'page-head' },
      title,
      h('a', { class: 'again', href: '#/search' }, 'Start over')
    ),
    strip,
    h(
      'div',
      { class: 'layout' },
      h('aside', { class: 'filters' }, h('h2', {}, 'Filters'), form),
      h('div', { class: 'res' }, list, status, more)
    )
  );
  let works = [],
    total = 0,
    pages = 1,
    page = 1;
  const sorted = () =>
    o.sort === 'title'
      ? [...works].sort((a, b) => a.title.localeCompare(b.title))
      : o.sort === 'date'
        ? [...works].sort((a, b) => (a.date_start ?? 9999) - (b.date_start ?? 9999))
        : works;
  const draw = () => {
    list.replaceChildren(...sorted().map((w) => resultCard(w)));
    title.textContent = `Search the collection: ${total.toLocaleString()} results`;
    status.textContent = works.length
      ? ''
      : 'No public-domain works matched. Try fewer filters or a broader word.';
    more.hidden = page >= pages;
  };
  rerender = () => {};
  async function load() {
    more.disabled = true;
    status.textContent = 'Loading works...';
    try {
      const r = await search({ ...o, page, limit: 12 });
      works = works.concat(r.works);
      total = r.total;
      pages = r.pages;
      draw();
    } catch (e) {
      status.textContent = `${errText(e)} Check your connection and try again.`;
    }
    more.disabled = false;
  }
  more.addEventListener('click', () => {
    page++;
    load();
  });
  load();
}

function savedView(params) {
  if (params.get('ids') === null) return mySaved();
  sharedView(
    (params.get('ids') || '')
      .split(',')
      .filter((x) => /^\d+$/.test(x))
      .slice(0, 40)
  );
}

// "My saved" lives in this browser. The share link carries only artwork IDs, so another device can load the same works from the API.
function mySaved() {
  document.title = 'My saved works: Louvrelet';
  const list = h('div', { class: 'grid' }),
    title = h('h1', { class: 'pt' }),
    tools = h('div', { class: 'share' });
  rerender = () => {
    const items = Object.values(saved);
    title.textContent = `My saved works: ${items.length}`;
    list.replaceChildren(
      ...grid(items, 'Nothing saved yet. Open any artwork and choose the heart or Save.')
    );
    tools.replaceChildren(...(items.length ? shareTools(items) : []));
  };
  view.replaceChildren(
    h('div', { class: 'page-head' }, title),
    h(
      'div',
      { class: 'pad' },
      h(
        'p',
        { class: 'note' },
        'Saved works stay on this device. To see your list on a phone or another computer, copy the share link and open it there.'
      ),
      tools,
      list
    )
  );
  rerender();
}
function shareTools(items) {
  const url = `${location.href.split('#')[0]}#/saved?ids=${items.map((w) => w.id).join(',')}`;
  const local = location.protocol === 'file:' || /^(localhost|127\.)/.test(location.hostname);
  const input = h('input', {
    class: 'sharein',
    readonly: '',
    value: url,
    'aria-label': 'Share link',
    onfocus: (e) => e.target.select(),
  });
  const msg = h(
    'span',
    { class: 'status', 'aria-live': 'polite' },
    local ? 'This link only works on this computer until the site is published online.' : ''
  );
  const btn = h(
    'button',
    {
      class: 'btn',
      type: 'button',
      onclick: async () => {
        try {
          await navigator.clipboard.writeText(url);
          msg.textContent = 'Link copied.';
        } catch {
          input.select();
          msg.textContent = 'Press Ctrl+C (or Cmd+C) to copy the link.';
        }
      },
    },
    'Copy share link'
  );
  return [h('div', { class: 'sharerow' }, btn, input), msg];
}

async function sharedView(ids) {
  document.title = 'Shared list: Louvrelet';
  rerender = () => {};
  const list = h('div', { class: 'grid' }),
    status = h('p', { class: 'status', 'aria-live': 'polite' }, 'Loading shared works...');
  const add = h('button', { class: 'btn', type: 'button', hidden: '' }, 'Add all to my saved');
  view.replaceChildren(
    h('div', { class: 'page-head' }, h('h1', { class: 'pt' }, 'A shared list')),
    h(
      'div',
      { class: 'pad' },
      h(
        'p',
        { class: 'note' },
        'This list was shared from another device. Add it to this browser to keep it.'
      ),
      add,
      status,
      list
    )
  );
  if (!ids.length) {
    status.textContent = 'This link has no works in it.';
    return;
  }
  try {
    const rs = await Promise.all(
      ids.map((id) =>
        fetch(`${API}/${id}`)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null)
      )
    );
    const works = rs
      .filter(Boolean)
      .map((j) => normalize(j.data))
      .filter((w) => w.image);
    works.forEach((w) => cache.set(String(w.id), w));
    list.replaceChildren(...works.map((w) => resultCard(w)));
    status.textContent = `${works.length} ${works.length === 1 ? 'work' : 'works'} in this list`;
    add.hidden = !works.length;
    add.addEventListener('click', () => {
      works.forEach((w) => (saved[w.id] = slim(w)));
      persist();
      location.hash = '#/saved';
    });
  } catch (e) {
    status.textContent = `${errText(e)} Check your connection and try again.`;
  }
}

// "More like this": same artist first, then the same type and culture, then more of the same type, until we have 8
async function related(w) {
  const seen = new Set([String(w.id)]),
    out = [];
  const add = (list) =>
    list.forEach((x) => {
      if (out.length < 8 && !seen.has(String(x.id))) {
        seen.add(String(x.id));
        out.push(x);
      }
    });
  const tries = [
    w.artist_title && { q: w.artist_title },
    w.artwork_type_title &&
      w.place_of_origin && { type: w.artwork_type_title, place: w.place_of_origin },
    w.artwork_type_title && {
      type: w.artwork_type_title,
      page: 1 + Math.floor(Math.random() * 15),
    },
    w.artwork_type_title && { type: w.artwork_type_title },
  ].filter(Boolean);
  for (const t of tries) {
    if (out.length >= 8) break;
    try {
      add((await search({ ...t, limit: 12 })).works);
    } catch {
      /* skip this source and try the next */
    }
  }
  return out;
}

async function getWork(id) {
  if (cache.has(String(id))) return cache.get(String(id));
  let last;
  for (let i = 0; i < 2; i++) {
    // try twice before giving up
    try {
      const r = await fetch(`${API}/${encodeURIComponent(id)}`);
      if (!r.ok)
        throw new Error(
          r.status === 404 ? 'Artwork not found.' : 'The museum had a problem loading this artwork.'
        );
      const w = normalize((await r.json()).data);
      cache.set(String(w.id), w);
      return w;
    } catch (e) {
      last = e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw last;
}

async function detailView(id) {
  view.replaceChildren(
    h('p', { class: 'status pad', 'aria-live': 'polite' }, 'Loading artwork...')
  );
  try {
    const w = await getWork(id);
    document.title = `${w.title}: Louvrelet`;
    const row = (k, v) => (v ? [h('dt', {}, k), h('dd', {}, v)] : []);
    const bt = h('button', { class: 'btn', type: 'button' });
    const paint = () =>
      (bt.textContent = saved[w.id] ? 'Remove from saved' : 'Save to my collection');
    bt.addEventListener('click', () => {
      saved[w.id] ? delete saved[w.id] : (saved[w.id] = slim(w));
      persist();
      paint();
    });
    paint();
    const similar = h('div', { class: 'row4' });
    related(w)
      .then((list) =>
        list.forEach((x) =>
          similar.append(
            h(
              'a',
              { class: 'fc', href: `#/work/${x.id}` },
              h('div', { class: 'arch' }, h('div', { class: 'in' }, archImg(x))),
              h('h3', {}, x.title),
              h('p', {}, byline(x))
            )
          )
        )
      )
      .catch(() => {});
    const desc = (w.description || '').replace(/<[^>]*>/g, '');
    // Each part of the breadcrumb jumps to a search for that part
    const crumbs = [
      ['Collection', '#/search'],
      w.artwork_type_title && [
        w.artwork_type_title,
        `#/search?type=${encodeURIComponent(w.artwork_type_title)}`,
      ],
      w.place_of_origin && [
        w.place_of_origin,
        `#/search?place=${encodeURIComponent(w.place_of_origin)}`,
      ],
    ].filter(Boolean);
    view.replaceChildren(
      h(
        'section',
        { class: 'detail' },
        h(
          'div',
          { class: 'arch' },
          h('div', { class: 'in' }, w.image && h('img', { src: w.image, alt: w.title }))
        ),
        h(
          'div',
          { class: 'dt' },
          h(
            'nav',
            { class: 'crumb', 'aria-label': 'Breadcrumb' },
            crumbs.flatMap(([t, href], i) => [
              i ? h('span', { 'aria-hidden': 'true' }, ' / ') : null,
              h('a', { href }, t),
            ])
          ),
          h('h1', { class: 'dh' }, w.title),
          h('p', { class: 'by' }, w.artist_display || 'Artist unknown'),
          h(
            'dl',
            {},
            row('Date', w.date_display),
            row('Medium', w.medium_display),
            row('Size', w.dimensions),
            row('Origin', w.place_of_origin),
            row('Accession', w.main_reference_number),
            row('Status', w.is_on_view ? `On view, gallery ${w.gallery_title}` : 'Not on view')
          ),
          desc && h('p', { class: 'desc' }, desc),
          w.did_you_know &&
            h('p', { class: 'fact' }, h('strong', {}, 'Did you know? '), w.did_you_know),
          h(
            'div',
            { class: 'acts' },
            bt,
            w.url &&
              h(
                'a',
                { class: 'btn o', href: w.url, target: '_blank', rel: 'noopener' },
                'View on clevelandart.org'
              )
          )
        )
      ),
      h('section', { class: 'block' }, h('h2', { class: 'hd' }, 'More like this'), similar)
    );
  } catch (e) {
    view.replaceChildren(
      h(
        'div',
        { class: 'pad' },
        h('p', { class: 'status' }, errText(e) + ' '),
        h('button', { class: 'btn', type: 'button', onclick: () => detailView(id) }, 'Try again'),
        ' ',
        h('a', { href: '#/search', class: 'again' }, 'Back to the collection')
      )
    );
  }
}

// Router
function route() {
  const [path, q] = location.hash.slice(1).split('?'),
    parts = path.split('/').filter(Boolean),
    params = new URLSearchParams(q || '');
  rerender = () => {};
  if (parts[0] === 'search') searchView(params);
  else if (parts[0] === 'saved') savedView(params);
  else if (parts[0] === 'work' && parts[1]) detailView(parts[1]);
  else home();
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.toggleAttribute('aria-current', a.dataset.nav === parts[0]));
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
persist();
route();
