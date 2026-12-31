(function () {
  'use strict';

  var cfg = window.SITE_SUPABASE;
  if (!cfg || !cfg.url || !cfg.key || !window.supabase) return;

  var client = window.supabase.createClient(cfg.url, cfg.key);

  function cleanPrice(value) {
    return String(value || '').trim().replace(/^(rp\.?|normal)\s*/i, '').trim();
  }

  function splitPrice(value) {
    var text = cleanPrice(value);
    var m = text.match(/^(.+?)\s*(rb\.?|ribu|juta|jt|k)$/i);
    if (m) return { main: m[1], unit: m[2].replace(/\.$/, '') };
    return { main: text, unit: '' };
  }

  function priceText(row) {
    if (row.price_text) return row.price_text;
    return ((row.price_main || '') + ' ' + (row.price_unit || '')).trim();
  }

  function normalText(row) {
    if (row.normal_text) return row.normal_text;
    if (row.normal_price) return (row.normal_price + ' ' + (row.price_unit || '')).trim();
    return '';
  }

  function renderPrices(rows) {
    var grid = document.querySelector('.price-grid');
    if (!grid || !rows.length) return;
    var frag = document.createDocumentFragment();

    rows.forEach(function (row) {
      var card = document.createElement('article');
      card.className = 'price-card' + (row.featured ? ' price-card--featured' : '');

      if (row.badge) {
        var tag = document.createElement('p');
        tag.className = 'price-tag';
        tag.textContent = row.badge;
        card.appendChild(tag);
      }

      var title = document.createElement('h3');
      title.textContent = row.title;
      card.appendChild(title);

      var price = document.createElement('p');
      price.className = 'price';
      var rp = document.createElement('span');
      rp.className = 'rp';
      rp.textContent = 'Rp';
      price.appendChild(rp);
      var parts = splitPrice(priceText(row));
      price.appendChild(document.createTextNode(parts.main));
      if (parts.unit) {
        var unit = document.createElement('span');
        unit.className = 'unit';
        unit.textContent = parts.unit;
        price.appendChild(unit);
      }
      card.appendChild(price);

      var normal = normalText(row);
      if (row.note || normal) {
        var note = document.createElement('p');
        note.className = 'price-note';
        note.appendChild(document.createTextNode(row.note || ''));
        if (normal) {
          if (row.note) note.appendChild(document.createTextNode(' · '));
          note.appendChild(document.createTextNode('normal '));
          var s = document.createElement('s');
          s.textContent = 'Rp' + cleanPrice(normal);
          note.appendChild(s);
        }
        card.appendChild(note);
      }

      if (row.description) {
        var desc = document.createElement('p');
        desc.className = 'price-desc';
        desc.textContent = row.description;
        card.appendChild(desc);
      }

      frag.appendChild(card);
    });

    grid.replaceChildren(frag);
  }

  function renderGallery(rows) {
    var grid = document.getElementById('galleryGrid');
    if (!grid || !rows.length) return;
    var frag = document.createDocumentFragment();

    rows.forEach(function (row) {
      var btn = document.createElement('button');
      btn.className = 'g-item';
      btn.type = 'button';
      btn.dataset.cat = row.category || 'cat';
      btn.dataset.caption = row.caption || '';
      btn.dataset.full = row.image_url || '';

      var img = document.createElement('img');
      img.src = row.image_url;
      img.alt = row.alt_text || row.caption || '';
      img.loading = 'lazy';
      img.decoding = 'async';
      if (row.image_width) img.width = row.image_width;
      if (row.image_height) img.height = row.image_height;
      btn.appendChild(img);

      var cap = document.createElement('span');
      cap.className = 'g-cap';
      cap.textContent = row.caption || '';
      btn.appendChild(cap);

      frag.appendChild(btn);
    });

    grid.replaceChildren(frag);

    var active = document.querySelector('.filter.is-active');
    if (active && active.dataset.filter && active.dataset.filter !== 'all') {
      active.click();
    }
  }

  Promise.all([
    client.from('site_prices').select('*').eq('active', true)
      .order('sort_order', { ascending: true }).order('id', { ascending: true }),
    client.from('site_gallery').select('*').eq('active', true)
      .order('sort_order', { ascending: true }).order('id', { ascending: true })
  ]).then(function (results) {
    var prices = results[0];
    var gallery = results[1];
    if (!prices.error && prices.data) renderPrices(prices.data);
    if (!gallery.error && gallery.data) renderGallery(gallery.data);
  }).catch(function () {});
})();
