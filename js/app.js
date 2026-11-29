/* First Pinch storefront: cart, product UI, flavour wheel, WhatsApp checkout. No build step, no dependencies. */
(() => {
  const C = window.FP_CONFIG, P = window.FP_PRODUCTS, CATS = window.FP_CATEGORIES, PAIRS = window.FP_PAIRS, PAL = window.FP_PALETTES;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));
  const catOf = id => CATS.find(c => c.id === id);
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const rs = n => '₹' + Math.round(n).toLocaleString('en-IN');
  const glassesIn = v => (v.litres ? v.litres * 1000 / C.glassMl : null);
  const perGlass = v => (v.price != null && v.litres ? v.price / glassesIn(v) : null);
  const variant = (pid, vid) => byId[pid].variants.find(v => v.id === vid);
  const minPrice = p => { const ps = p.variants.map(v => v.price).filter(x => x != null); return ps.length ? Math.min(...ps) : null; };
  const glassesLabel = v => { const g = glassesIn(v); if (!g) return ''; return g === 1 ? '1 glass' : Number.isInteger(g) ? `${g} glasses` : `${Math.floor(g)}–${Math.ceil(g)} glasses`; };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: cart lives in memory */ } },
  };
  const ICON = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.84 9.84 0 0012.04 2zm5.8 14.1c-.24.68-1.42 1.3-1.95 1.34-.5.05-.97.24-3.27-.68-2.77-1.1-4.52-3.95-4.66-4.13-.13-.18-1.1-1.46-1.1-2.79 0-1.33.7-1.98.94-2.25.25-.27.54-.34.72-.34h.52c.17 0 .39-.06.6.46.24.55.78 1.9.85 2.04.07.13.11.3.02.48-.09.18-.13.29-.27.45-.13.16-.28.35-.4.47-.13.13-.27.28-.12.55.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.58-.07.16-.18.67-.78.85-1.05.18-.27.36-.22.6-.13.25.09 1.57.74 1.84.88.27.13.45.2.52.31.07.11.07.66-.17 1.34z"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  };
  const waLink = text => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(text)}`;

  // ---------------------------------------------------------------- cart
  const CART_KEY = 'fp_cart_v1', CUST_KEY = 'fp_customer_v1';
  let cart = store.get(CART_KEY, []).filter(i => byId[i.pid] && variant(i.pid, i.vid) && i.qty > 0);
  let sent = false;
  const saveCart = () => { store.set(CART_KEY, cart); sent = false; renderCart(); updateBadges(); };
  const addToCart = (pid, vid, qty = 1) => {
    const it = cart.find(i => i.pid === pid && i.vid === vid);
    if (it) it.qty += qty; else cart.push({ pid, vid, qty });
    saveCart();
  };
  const setQty = (pid, vid, q) => { cart = cart.map(i => (i.pid === pid && i.vid === vid ? { ...i, qty: q } : i)).filter(i => i.qty > 0); saveCart(); };
  const count = () => cart.reduce((s, i) => s + i.qty, 0);
  const subtotal = () => cart.reduce((s, i) => s + (variant(i.pid, i.vid).price ?? 0) * i.qty, 0);
  const unpriced = () => cart.filter(i => variant(i.pid, i.vid).price == null);
  const updateBadges = () => { $$('.cart-count').forEach(b => { b.textContent = count(); b.dataset.n = count(); }); syncBar(); };   // only ever called after the chrome below exists
  const bump = () => $$('.cart-btn').forEach(b => { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });

  // Image sizes: cards/cart use the 560 px copies, wheel circles + marquee the 180 px thumbs, popup the full 900 px.
  const sm = src => src.replace(/\/(products|photos)\/([^/]+)$/, '/$1/sm/$2');
  const thumb = src => src.replace('/photos/', '/photos/thumb/');
  // ---------------------------------------------------------------- shared chrome (drawer, modal, toast)
  document.body.insertAdjacentHTML('beforeend', `
    <div class="overlay" data-close></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-label="Your cart">
      <div class="drawer-head"><h3>Your cart</h3><button class="x" data-close aria-label="Close cart">&times;</button></div>
      <div class="drawer-body" id="cartBody"></div>
      <div class="drawer-foot" id="cartFoot"></div>
    </aside>
    <div class="modal" role="dialog" aria-modal="true" aria-label="Product details"><button class="x" data-close aria-label="Close">&times;</button><div id="qv"></div></div>
    <div class="toast" role="status" aria-live="polite"><span id="toastMsg"></span><button data-open-cart>View cart</button></div>
    <a class="wa-float" href="${waLink('Hi First Pinch! I have a question.')}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${ICON.wa}</a>
    <div class="mbar" aria-hidden="true"><button class="mbar-btn" data-open-cart tabindex="-1">
      <span class="mbar-thumbs"></span><span class="mbar-txt"><b class="mbar-main"></b><small class="mbar-sub">Tap to review &amp; order</small></span>
      <span class="mbar-go">View cart <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span></button></div>`);
  const overlay = $('.overlay'), drawer = $('.drawer'), modal = $('.modal'), mbar = $('.mbar');
  // Phone-only sticky cart bar. Hidden while the hero's own Add button is on screen so it never covers it.
  const isPhone = () => matchMedia('(max-width: 759px)').matches;
  let barBlocked = false;
  const syncBar = () => {
    const n = count();
    document.body.classList.toggle('has-cart', n > 0);
    mbar.classList.toggle('show', n > 0 && !barBlocked);
    document.body.classList.toggle('bar-on', n > 0 && !barBlocked);
    mbar.setAttribute('aria-hidden', String(!(n > 0 && !barBlocked)));
    $('.mbar-btn', mbar).tabIndex = n > 0 && !barBlocked ? 0 : -1;
    if (!n) return;
    $('.mbar-main', mbar).textContent = `${n} item${n > 1 ? 's' : ''} · ${rs(subtotal())}`;
    const pics = [...new Set(cart.map(i => byId[i.pid].image))].slice(-3).reverse();
    $('.mbar-thumbs', mbar).innerHTML = pics.map(src => `<img src="${sm(src)}" alt="">`).join('');
  };
  let flashT;
  const flashBar = msg => {
    $('.mbar-sub', mbar).textContent = msg; mbar.classList.remove('pop'); void mbar.offsetWidth; mbar.classList.add('pop', 'flash');
    clearTimeout(flashT); flashT = setTimeout(() => { mbar.classList.remove('flash'); $('.mbar-sub', mbar).textContent = 'Tap to review & order'; }, 1800);
  };
  let lastFocus = null;
  const openLayer = el => { lastFocus = document.activeElement; overlay.classList.add('open'); el.classList.add('open'); document.body.style.overflow = 'hidden'; setTimeout(() => $('.x', el)?.focus(), 50); };
  const closeLayers = () => { [overlay, drawer, modal].forEach(e => e.classList.remove('open')); document.body.style.overflow = ''; lastFocus?.focus?.(); };
  const openCart = () => { modal.classList.remove('open'); renderCart(); openLayer(drawer); };
  let toastT;
  const toast = msg => { $('#toastMsg').textContent = msg; const t = $('.toast'); t.classList.toggle('in-cart', drawer.classList.contains('open')); t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2800); };

  const fly = (img) => {
    const target = (isPhone() && mbar.classList.contains('show') && $('.mbar-go', mbar)) || $$('.cart-btn').find(b => b.offsetParent !== null);
    if (!img || !target || reduceMotion) return;
    const a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
    const f = document.createElement('img');
    f.src = img.currentSrc || img.src; f.className = 'fly'; f.alt = '';
    f.style.left = `${a.left + a.width / 2 - 32}px`; f.style.top = `${a.top + a.height / 2 - 32}px`;
    document.body.appendChild(f);
    requestAnimationFrame(() => {
      f.style.transform = `translate(${b.left + b.width / 2 - (a.left + a.width / 2)}px, ${b.top + b.height / 2 - (a.top + a.height / 2)}px) scale(.25)`;
      f.style.opacity = '.4';
    });
    setTimeout(() => f.remove(), 750);
  };
  const added = (p, v, qty, img) => {
    const msg = `Added ${qty > 1 ? qty + ' × ' : ''}${p.name}${p.variants.length > 1 ? ' · ' + v.label : ''}`;
    fly(img); setTimeout(bump, 500);
    if (isPhone() && mbar.classList.contains('show')) flashBar(`✓ ${msg}`); else toast(msg);
  };

  // ---------------------------------------------------------------- product card
  const defaultVid = p => p.variants[0].id;
  const priceHTML = v => (v.price == null
    ? '<div class="price req">Price on request</div>'
    : `<div class="price">${rs(v.price)}${perGlass(v) != null && v.litres > 0.2 ? `<small>${rs(perGlass(v))} / glass</small>` : v.litres ? '<small>1 glass</small>' : ''}</div>`);
  const cardHTML = p => {
    const v = p.variants[0];
    const badge = p.tier === 'premium' ? '<span class="badge premium">Premium</span>' : p.badge ? `<span class="badge">${esc(p.badge)}</span>` : '';
    return `<article class="card reveal" data-pid="${p.id}" data-vid="${v.id}">
      <div class="media" data-qv="${p.id}" role="button" tabindex="0" aria-label="View ${esc(p.name)}"><img src="${sm(p.image)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="560" height="560">${badge}</div>
      <div class="body">
        <h3 data-qv="${p.id}">${esc(p.name)}</h3>
        <p class="desc">${esc(p.desc)}</p>
        ${p.variants.length > 1 ? `<div class="sizes" role="group" aria-label="Pack size">${p.variants.map((x, i) => `<button class="size" data-size="${x.id}" aria-pressed="${i === 0}">${x.label}</button>`).join('')}</div>` : `<div class="sizes"><span class="size" aria-pressed="false">${v.label}</span></div>`}
        <div class="price-row"><div class="pslot">${priceHTML(v)}</div><button class="add" data-add aria-label="Add ${esc(p.name)} to cart">${ICON.plus}</button></div>
      </div></article>`;
  };
  const renderGrid = (el, list) => { el.innerHTML = list.map(cardHTML).join(''); observeReveal(el); };

  // ---------------------------------------------------------------- quick view
  let qvState = null;
  const openQV = pid => {
    const p = byId[pid]; if (!p) return;
    qvState = { pid, vid: defaultVid(p), qty: 1 };
    renderQV(); openLayer(modal); syncBuy();
  };
  const renderQV = () => {
    const p = byId[qvState.pid], cat = catOf(p.category);
    const pairs = (PAIRS[p.id] || PAIRS[p.category] || []).map(id => byId[id]).filter(Boolean);
    const sizes = p.variants.map(v => `<button class="qv-size" data-qsize="${v.id}" aria-pressed="${v.id === qvState.vid}">
        <span><b>${v.label}</b><small>${v.note ? esc(v.note) : ''}${v.litres && glassesIn(v) > 1 ? ` · ${glassesLabel(v)}` : ''}</small></span>
        <span class="p">${v.price == null ? '<small>Price on request</small>' : `${rs(v.price)}${perGlass(v) != null && v.litres > 0.2 ? `<small>${rs(perGlass(v))} / glass</small>` : ''}`}</span></button>`).join('');
    const list = p.how ? `<div class="howto"><h4>How to make</h4><ol>${p.how.map(s => `<li>${esc(s)}</li>`).join('')}</ol></div>`
      : p.ideas ? `<div class="howto"><h4>Ways to use</h4><ul>${p.ideas.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : '';
    $('#qv').innerHTML = `<div class="qv">
      <div class="qv-media"><img class="qv-bg" src="${p.image}" alt="" aria-hidden="true"><img class="qv-main" src="${p.image}" alt="${esc(p.name)}">${p.tier === 'premium' ? '<span class="badge premium">Premium</span>' : p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}</div>
      <div class="qv-body">
        <div class="eyebrow">${esc(cat.name)}${p.tier ? ' · ' + (p.tier === 'premium' ? 'Premium' : 'Regular') : ''}</div>
        <h2>${esc(p.name)}</h2>
        <p class="desc">${esc(p.desc)}</p>
        <div class="qv-sizes" role="group" aria-label="Choose a pack size">${sizes}</div>
        <div class="qv-buy">
          <div class="qty"><button data-qqty="-1" aria-label="Less">−</button><span>${qvState.qty}</span><button data-qqty="1" aria-label="More">+</button></div>
          <button class="btn btn-primary" data-qadd>Add to cart</button>
        </div>
        ${list}
        ${pairs.length ? `<div class="suggest"><h4>Pairs well with</h4><div class="suggest-row">${pairs.map(sgHTML).join('')}</div></div>` : ''}
      </div></div>`;
  };
  // Pinned Add bar: show its divider shadow only while there is more content underneath it.
  const syncBuy = () => {
    const buy = $('.qv-buy', modal); if (!buy) return;
    const body = $('.qv-body', modal);
    const sc = body && body.scrollHeight > body.clientHeight + 1 ? body : modal;
    buy.classList.toggle('stuck', sc.scrollHeight - sc.scrollTop - sc.clientHeight > 6);
  };
  modal.addEventListener('scroll', syncBuy, true);
  addEventListener('resize', syncBuy);
  const sgHTML = x => `<button class="sg" data-qv="${x.id}"><img src="${sm(x.image)}" alt="" loading="lazy"><span><b>${esc(x.name)}</b><small>${minPrice(x) != null ? 'from ' + rs(minPrice(x)) : 'Price on request'}</small></span></button>`;

  // ---------------------------------------------------------------- cart drawer
  const renderCart = () => {
    const body = $('#cartBody'), foot = $('#cartFoot');
    if (!body) return;
    if (sent) {
      body.innerHTML = `<div class="sent"><b>Your order is ready in WhatsApp ✅</b><p>Just tap <strong>Send</strong> in WhatsApp. We'll reply to confirm availability, delivery and payment.</p>
        <button class="btn btn-ghost" data-unsent>Back to my cart</button></div>`;
      foot.innerHTML = `<button class="btn btn-primary" style="width:100%" data-clear>Clear cart &amp; keep shopping</button>`;
      return;
    }
    if (!cart.length) {
      body.innerHTML = `<div class="empty"><b>Your cart is empty</b>Start with a flavour: café-style in 30 seconds.<br><br><a class="btn btn-primary" href="shop.html">Browse products</a></div>`;
      foot.innerHTML = ''; return;
    }
    const lines = cart.map(i => {
      const p = byId[i.pid], v = variant(i.pid, i.vid);
      return `<div class="line-item"><img src="${sm(p.image)}" alt="">
        <div><b>${esc(p.name)}</b><small>${v.label}${v.litres ? ' · ' + glassesLabel(v) : ''}</small><br>
          <div class="qty"><button data-q="-1" data-pid="${p.id}" data-vid="${v.id}" aria-label="Less">−</button><span>${i.qty}</span><button data-q="1" data-pid="${p.id}" data-vid="${v.id}" aria-label="More">+</button></div></div>
        <div class="li-price">${v.price == null ? '<small>Price<br>to confirm</small>' : rs(v.price * i.qty)}<button data-rm data-pid="${p.id}" data-vid="${v.id}">Remove</button></div></div>`;
    }).join('');
    // Honest value nudge: 5 sachets of one flavour = 1 litre, which the 150 g pack makes for less.
    let nudge = '';
    const sachet = cart.find(i => byId[i.pid].category === 'mocktails' && i.vid === '30g' && i.qty >= 3);
    if (sachet) {
      const p = byId[sachet.pid], s30 = variant(p.id, '30g'), s150 = variant(p.id, '150g');
      nudge = sachet.qty >= 5
        ? `<div class="nudge">💡 5 sachets of ${esc(p.name)} make 1 litre for ${rs(s30.price * 5)}. The 150 g pack makes the same 1 litre for ${rs(s150.price)}. <button data-swap="${p.id}">Swap 5 sachets → 1 pack</button></div>`
        : `<div class="nudge">💡 Tip: the ${esc(p.name)} 150 g pack makes 1 litre (5 glasses) for ${rs(s150.price)}, just ${rs(perGlass(s150))} a glass.</div>`;
    }
    const inCart = new Set(cart.map(i => i.pid));
    const sugIds = [...new Set(cart.flatMap(i => PAIRS[i.pid] || PAIRS[byId[i.pid].category] || []))].filter(id => !inCart.has(id) && byId[id]).slice(0, 2);
    const sug = sugIds.length ? `<div class="suggest"><h4>Pairs well with your order</h4><div class="suggest-row">${sugIds.map(id => sgHTML(byId[id])).join('')}</div></div>` : '';
    // Keep whatever the customer has typed when the cart re-renders (e.g. after changing a quantity).
    const typed = {};
    $$('[form="checkoutForm"]').forEach(el => { typed[el.name] = el.value; });
    const cust = { ...store.get(CUST_KEY, {}), ...typed };
    const up = unpriced().length;
    // Details live in the scrolling list; only the total + order button stay pinned, so items get the room on phones.
    body.innerHTML = lines + nudge + sug + `<div class="details"><h4>Delivery details</h4>
        <input form="checkoutForm" name="name" placeholder="Your name *" autocomplete="name" value="${esc(cust.name || '')}" required>
        <input form="checkoutForm" name="area" placeholder="Area / city *" autocomplete="address-level2" value="${esc(cust.area || '')}" required>
        <textarea form="checkoutForm" name="address" placeholder="Full address (optional)" autocomplete="street-address">${esc(cust.address || '')}</textarea>
        <input form="checkoutForm" name="note" placeholder="Note, e.g. delivery time (optional)" value="${esc(cust.note || '')}">
        <div class="err" id="formErr" hidden>Please add your name and area so we can deliver.</div></div>`;
    foot.innerHTML = `<div class="totals"><span><strong>Subtotal</strong> · ${count()} item${count() > 1 ? 's' : ''}</span><b>${rs(subtotal())}</b></div>
      <div class="totals-note">${up ? `+ ${up} item${up > 1 ? 's' : ''} with price to confirm. ` : ''}Delivery &amp; payment are confirmed on WhatsApp.</div>
      <form class="checkout" id="checkoutForm" novalidate>
        <button class="btn btn-wa" type="submit">${ICON.wa} Place order on WhatsApp</button>
        <div class="hint">Opens WhatsApp with your order typed in. Just tap Send.</div>
      </form>`;
  };
  const orderMessage = f => {
    const lines = cart.map((i, n) => {
      const p = byId[i.pid], v = variant(i.pid, i.vid);
      const label = `${p.name}${p.category === 'mocktails' ? ' (Mocktail Premix)' : ''} · ${v.label}`;
      return `${n + 1}. ${label} × ${i.qty} = ${v.price == null ? 'price to confirm' : rs(v.price * i.qty)}`;
    });
    const up = unpriced().length;
    return [
      'Hello First Pinch! 👋 I would like to order:', '', ...lines, '',
      `Subtotal: ${rs(subtotal())}${up ? ` (+ ${up} item${up > 1 ? 's' : ''} with price to confirm)` : ''}`, '',
      `Name: ${f.name}`, `Area / City: ${f.area}`, f.address ? `Address: ${f.address}` : null, f.note ? `Note: ${f.note}` : null, '',
      'Please confirm availability, delivery charges and payment details. Thank you!',
    ].filter(x => x !== null).join('\n');
  };

  // ---------------------------------------------------------------- events (delegated)
  document.addEventListener('click', e => {
    const t = e.target.closest('button, [data-qv], [data-close], a[data-open-cart]');
    if (!t) return;
    if (t.matches('[data-close]')) return closeLayers();
    if (t.matches('[data-open-cart]')) { e.preventDefault(); $('.toast').classList.remove('show'); return openCart(); }
    if (t.matches('[data-qv]')) return openQV(t.dataset.qv);
    const card = t.closest('.card');
    if (t.matches('[data-size]') && card) {
      card.dataset.vid = t.dataset.size;
      $$('[data-size]', card).forEach(b => b.setAttribute('aria-pressed', b === t));
      $('.pslot', card).innerHTML = priceHTML(variant(card.dataset.pid, t.dataset.size));
      return;
    }
    if (t.matches('[data-add]') && card) {
      const p = byId[card.dataset.pid], v = variant(p.id, card.dataset.vid);
      addToCart(p.id, v.id, 1); added(p, v, 1, $('img', card));
      t.classList.add('done'); t.innerHTML = ICON.check; setTimeout(() => { t.classList.remove('done'); t.innerHTML = ICON.plus; }, 1200);
      return;
    }
    if (t.matches('[data-qsize]') || t.matches('[data-qqty]')) {
      if (t.matches('[data-qsize]')) qvState.vid = t.dataset.qsize; else qvState.qty = Math.max(1, qvState.qty + +t.dataset.qqty);
      const body = $('.qv-body', modal), top = body ? body.scrollTop : 0, mTop = modal.scrollTop;
      renderQV(); const nb = $('.qv-body', modal); if (nb) nb.scrollTop = top; modal.scrollTop = mTop; syncBuy(); return;
    }
    if (t.matches('[data-qadd]')) {
      const p = byId[qvState.pid], v = variant(p.id, qvState.vid);
      addToCart(p.id, v.id, qvState.qty); closeLayers(); added(p, v, qvState.qty, null); bump(); return;
    }
    if (t.matches('[data-q]')) { const it = cart.find(i => i.pid === t.dataset.pid && i.vid === t.dataset.vid); return setQty(it.pid, it.vid, it.qty + +t.dataset.q); }
    if (t.matches('[data-rm]')) return setQty(t.dataset.pid, t.dataset.vid, 0);
    if (t.matches('[data-swap]')) {
      const pid = t.dataset.swap, it = cart.find(i => i.pid === pid && i.vid === '30g');
      setQty(pid, '30g', it.qty - 5); addToCart(pid, '150g', 1); toast('Swapped to the 150 g pack'); return;
    }
    if (t.matches('[data-unsent]')) { sent = false; return renderCart(); }
    if (t.matches('[data-clear]')) { cart = []; saveCart(); closeLayers(); return; }
    if (t.matches('[data-calc-add]')) return calcAdd();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLayers();
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.media[data-qv]')) { e.preventDefault(); openQV(e.target.dataset.qv); }
  });
  document.addEventListener('submit', e => {
    if (!e.target.matches('.checkout')) return;
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target).entries());
    Object.keys(f).forEach(k => { f[k] = f[k].trim(); });
    if (!f.name || !f.area) {
      $('#formErr').hidden = false;
      const miss = $(`[form="checkoutForm"][name="${f.name ? 'area' : 'name'}"]`);
      miss.classList.add('bad'); miss.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }); miss.focus({ preventScroll: true });
      return;
    }
    store.set(CUST_KEY, { name: f.name, area: f.area, address: f.address });
    const url = waLink(orderMessage(f));
    const w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
    sent = true; renderCart();
  });

  document.addEventListener('input', e => { if (e.target.classList.contains('bad') && e.target.value.trim()) { e.target.classList.remove('bad'); $('#formErr').hidden = true; } });

  // ---------------------------------------------------------------- reveal on scroll
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  function observeReveal(root = document) { $$('.reveal:not(.in)', root).forEach(el => (io ? io.observe(el) : el.classList.add('in'))); }

  // ---------------------------------------------------------------- home page
  const mocktails = P.filter(p => p.category === 'mocktails');
  function initHome() {
    // flavour wheel
    const dial = $('#dial');
    if (dial) initDial(dial);
    // marquee (duplicated once for a seamless loop)
    const mq = $('#marquee');
    if (mq) {
      const items = mocktails.map(p => `<button class="mq-item" data-qv="${p.id}"><img src="${thumb(p.glass)}" alt="" loading="lazy" width="52" height="52"><span class="mq-t"><b>${esc(p.name)}</b><small>${p.tier}</small></span></button>`).join('');
      mq.innerHTML = items + items.replace(/<button /g, '<button aria-hidden="true" tabindex="-1" ');
    }
    // categories
    const cats = $('#cats');
    if (cats) cats.innerHTML = CATS.map(c => {
      const ps = P.filter(p => p.category === c.id), prices = ps.map(minPrice).filter(x => x != null);
      return `<a class="cat reveal" href="shop.html#${c.id}"><img src="${sm(c.image)}" alt="" loading="lazy" decoding="async"><div class="t"><b>${esc(c.name)}</b><small>${ps.length} products${prices.length ? ' · from ' + rs(Math.min(...prices)) : ''}</small><i>Shop now →</i></div></a>`;
    }).join('');
    // mocktail tabs
    const mg = $('#mocktailGrid');
    if (mg) {
      const show = tier => renderGrid(mg, mocktails.filter(p => tier === 'all' || p.tier === tier));
      $$('[data-tier]').forEach(b => b.addEventListener('click', () => { $$('[data-tier]').forEach(x => x.setAttribute('aria-selected', x === b)); show(b.dataset.tier); }));
      show('all');
    }
    const wg = $('#wellnessGrid'); if (wg) renderGrid(wg, P.filter(p => p.category === 'wellness'));
    const og = $('#moreGrid'); if (og) renderGrid(og, P.filter(p => p.category === 'refreshers' || p.category === 'mukhwas'));
    // pack value table (from real prices)
    const pv = $('#packValue');
    if (pv) {
      const r = byId['zesty-orange'].variants, pr = byId['mojito'].variants;
      pv.innerHTML = r.map((v, i) => `<div class="pk ${i === 2 ? 'best' : ''}"><div><b>${v.label} ${i === 2 ? '· best value' : ''}</b><small>${v.note} · ${glassesLabel(v)} · ${rs(v.price)} / ${rs(pr[i].price)}</small></div>
        <div class="pg">${rs(perGlass(v))}–${rs(perGlass(pr[i]))}<small>per glass</small></div></div>`).join('');
    }
    // party calculator
    const sel = $('#calcFlavour');
    if (sel) {
      sel.innerHTML = mocktails.map(p => `<option value="${p.id}">${esc(p.name)} (${p.tier})</option>`).join('');
      sel.value = 'mojito';
      ['input', 'change'].forEach(ev => { $('#calcGuests').addEventListener(ev, calc); sel.addEventListener(ev, calc); });
      calc();
    }
  }
  function calcState() {
    const guests = +$('#calcGuests').value, p = byId[$('#calcFlavour').value], v = variant(p.id, '210g');
    const litres = guests * C.glassMl / 1000, packs = Math.ceil(litres / v.litres);
    return { guests, p, v, litres, packs, total: packs * v.price };
  }
  function calc() {
    const s = calcState();
    $('#calcGuestsOut').textContent = s.guests;
    $('#calcOut').innerHTML = `<div><b>${s.packs}</b><span>× 210 g packs</span></div><div><b>${rs(s.total)}</b><span>total</span></div><div><b>${rs(s.total / s.guests)}</b><span>per guest</span></div>`;
    $('#calcAdd').textContent = `Add ${s.packs} packs of ${s.p.name} to cart`;
  }
  function calcAdd() { const s = calcState(); addToCart(s.p.id, s.v.id, s.packs); added(s.p, s.v, s.packs, $('.calc-photo')); bump(); }

  // ---------------------------------------------------------------- flavour wheel ("half sun")
  function initDial(root) {
    const items = mocktails, N = items.length;
    const orbit = $('#orbit', root), sunA = $('#sunA'), sunB = $('#sunB'), glow = $('.sun-glow', root), sun = $('.sun', root);
    const bgA = $('#bgA'), bgB = $('#bgB'), info = $('#dialInfo'), prog = $('#dialProgress'), theme = $('meta[name="theme-color"]');
    orbit.innerHTML = items.map((p, i) => `<button class="orb" data-i="${i}" aria-label="Show ${esc(p.name)}"><img src="${thumb(p.glass)}" alt="" draggable="false" width="60" height="60"></button>`).join('');
    prog.innerHTML = items.map(() => '<i></i>').join('');
    const orbs = $$('.orb', orbit), dots = $$('i', prog);
    let target = 0, pos = 0, active = -1, frontBg = bgA, frontSun = sunA, geo = {};
    const STEP = 25 * Math.PI / 180;

    const layout = () => {
      const W = root.clientWidth;
      geo = { W, cx: W / 2, cy: W * 0.6, R: W * 0.47, sun: W * 0.6, orb: Math.max(52, W * 0.125) };   // ≥52px so the orbs stay easy to tap on phones
      root.style.height = `${geo.cy + geo.sun / 2 + W * 0.04}px`;
      root.classList.toggle('small', W < 300);
      Object.assign(sun.style, { width: `${geo.sun}px`, height: `${geo.sun}px`, left: `${geo.cx - geo.sun / 2}px`, top: `${geo.cy - geo.sun / 2}px` });
      orbs.forEach(o => { o.style.width = o.style.height = `${geo.orb}px`; });
      draw();
    };
    const wrap = d => { d = ((d % N) + N) % N; return d > N / 2 ? d - N : d; };
    const draw = () => {
      orbs.forEach((o, i) => {
        const d = wrap(i - pos), a = -Math.PI / 2 + d * STEP, ad = Math.abs(d);
        const x = geo.cx + geo.R * Math.cos(a), y = geo.cy + geo.R * Math.sin(a);
        const s = Math.max(.55, 1.12 - ad * .13), op = Math.max(0, 1 - Math.max(0, ad - 2.6) * .9);
        o.style.transform = `translate(${x - geo.orb / 2}px, ${y - geo.orb / 2}px) scale(${s})`;
        o.style.opacity = op; o.style.zIndex = String(100 - Math.round(ad * 10));
        o.style.pointerEvents = op < .2 ? 'none' : '';
        o.tabIndex = op < .2 ? -1 : 0;
      });
    };
    const setActive = i => {
      if (i === active) return;
      active = i;
      const p = items[i], [c1, c2] = PAL[p.id];
      // background crossfade
      const back = frontBg === bgA ? bgB : bgA;
      back.style.background = `radial-gradient(900px 700px at 72% 38%, ${c1} 0%, ${c2} 72%)`;
      back.style.opacity = 1; frontBg.style.opacity = 0; frontBg = back;
      glow.style.background = `radial-gradient(circle, ${c1} 0%, transparent 70%)`;
      theme && theme.setAttribute('content', c2);
      // sun photo crossfade
      const nextSun = frontSun === sunA ? sunB : sunA;
      nextSun.src = p.glass; nextSun.alt = p.name;
      nextSun.classList.remove('out'); frontSun.classList.add('out'); frontSun = nextSun;
      // info
      info.classList.add('swap');
      setTimeout(() => {
        const v30 = variant(p.id, '30g'), v210 = variant(p.id, '210g');
        $('.meta', info).textContent = `${p.tier === 'premium' ? 'Premium' : 'Regular'} · Mocktail premix`;
        $('h2', info).textContent = p.name;
        $('.d-price', info).innerHTML = `<b>${rs(v30.price)}</b> a glass · or ${rs(perGlass(v210))}/glass in the 210 g pack`;
        $('[data-dial-add]', info).dataset.pid = p.id;
        $('[data-dial-add]', info).innerHTML = `Add<span class="nm"> ${esc(p.name)}</span> · ${rs(v30.price)}`;
        $('[data-dial-view]', info).dataset.qv = p.id;
        info.classList.remove('swap');
      }, reduceMotion ? 0 : 260);
      orbs.forEach((o, k) => o.classList.toggle('active', k === i));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    };
    const go = i => { target = i; restartAuto(); };
    let raf = 0;
    const tick = () => {
      const diff = target - pos;
      pos += Math.abs(diff) < .001 ? diff : diff * (reduceMotion ? 1 : .12);
      draw();
      setActive(((Math.round(pos) % N) + N) % N);
      raf = Math.abs(target - pos) > .0005 ? requestAnimationFrame(tick) : 0;
    };
    const animate = () => { if (!raf) raf = requestAnimationFrame(tick); };
    const step = dir => { target = Math.round(target) + dir; animate(); restartAuto(); };
    orbit.addEventListener('click', e => {
      const o = e.target.closest('.orb'); if (!o) return;
      const i = +o.dataset.i; target = Math.round(target) + wrap(i - Math.round(target)); animate(); restartAuto();
    });
    $('[data-prev]', root.parentElement).addEventListener('click', () => step(-1));
    $('[data-next]', root.parentElement).addEventListener('click', () => step(1));
    root.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });
    // swipe
    let sx = null;
    root.addEventListener('pointerdown', e => { sx = e.clientX; });
    root.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 40) step(e.clientX < sx ? 1 : -1); sx = null; });
    // add from wheel
    $('[data-dial-add]', info).addEventListener('click', e => {
      const p = byId[e.currentTarget.dataset.pid], v = variant(p.id, '30g');
      addToCart(p.id, v.id, 1); added(p, v, 1, frontSun);
    });
    // autoplay (paused when off-screen, on hover, or reduced motion)
    let auto = null, hover = false, visible = true;
    const startAuto = () => { if (reduceMotion || auto) return; auto = setInterval(() => { if (!hover && visible && !document.hidden) { target = Math.round(target) + 1; animate(); } }, 3400); };
    const restartAuto = () => { clearInterval(auto); auto = null; setTimeout(startAuto, 6000); };
    root.parentElement.addEventListener('mouseenter', () => { hover = true; });
    root.parentElement.addEventListener('mouseleave', () => { hover = false; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { visible = es[0].isIntersecting; document.body.classList.toggle('dial-on', visible); }).observe(root);
      new IntersectionObserver(es => { barBlocked = es[0].isIntersecting; syncBar(); }).observe($('.dial-actions', info));
    }
    $('.sun-disc', root).addEventListener('click', () => openQV(items[active].id));
    addEventListener('resize', layout);
    layout(); setActive(0); startAuto();
  }

  // ---------------------------------------------------------------- shop page
  function initShop() {
    const host = $('#shopBlocks'); if (!host) return;
    let mood = 'all', q = '';
    $('#moodChips').innerHTML = window.FP_MOODS.map(m => `<button class="chip" data-mood="${m.id}" aria-pressed="${m.id === 'all'}">${esc(m.label)}</button>`).join('');
    const render = () => {
      const term = q.toLowerCase();
      let any = false;
      host.innerHTML = CATS.map(c => {
        let list = P.filter(p => p.category === c.id);
        if (c.id === 'mocktails' && mood !== 'all') list = list.filter(p => p.moods?.includes(mood));
        if (term) list = list.filter(p => (p.name + ' ' + p.desc + ' ' + c.name).toLowerCase().includes(term));
        if (!list.length) return '';
        any = true;
        return `<section class="cat-block" id="${c.id}"><div class="eyebrow">${list.length} product${list.length > 1 ? 's' : ''}</div><h2>${esc(c.name)}</h2><p class="sub">${esc(c.tagline)}</p><div class="grid">${list.map(cardHTML).join('')}</div></section>`;
      }).join('') || '';
      if (!any) host.innerHTML = `<div class="no-results"><b>No matches.</b><br>Try another word, or <a href="${waLink('Hi First Pinch! I am looking for: ' + q)}" target="_blank" rel="noopener" style="color:var(--maroon);font-weight:800">ask us on WhatsApp</a>.</div>`;
      observeReveal(host);
    };
    $('#moodChips').addEventListener('click', e => {
      const b = e.target.closest('[data-mood]'); if (!b) return;
      mood = b.dataset.mood; $$('[data-mood]').forEach(x => x.setAttribute('aria-pressed', x === b)); render();
      document.getElementById('mocktails')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    $('#search').addEventListener('input', e => { q = e.target.value.trim(); render(); });
    render();
    if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 60);
  }

  // ---------------------------------------------------------------- boot
  $$('[data-open-cart-btn]').forEach(b => b.addEventListener('click', openCart));
  $$('a[data-wa]').forEach(a => { a.href = waLink(a.dataset.wa || 'Hi First Pinch!'); a.target = '_blank'; a.rel = 'noopener'; });
  updateBadges(); renderCart(); initHome(); initShop(); observeReveal();
})();
