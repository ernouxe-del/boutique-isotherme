/* Scillon — script unique. Aucun cookie, aucun stockage local, aucune requête vers un tiers. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* 0. CONFIGURATION — à compléter avant toute mise en vente.
     Une valeur vide laisse le texte « [à compléter] » écrit dans le HTML. */
  const CONFIG = {
    demo: true,          // passer à false seulement quand paiement, envoi des formulaires et mentions sont réels
    seller: '',          // dénomination sociale (ou nom + prénom si entreprise individuelle)
    form: '',            // forme juridique (SAS, EI…)
    capital: '',         // capital social (sociétés uniquement)
    address: '',         // adresse du siège
    rcs: '',             // SIREN + RCS/RNE + ville
    vat: '',             // n° TVA intracommunautaire
    director: '',        // directeur de la publication
    email: '',           // e-mail de contact
    phone: '',           // téléphone non surtaxé
    returnAddress: '',   // adresse des retours
    mediator: '',        // nom, adresse et site du médiateur de la consommation
    idu: '',             // identifiant unique REP (emballages)
    maker: ''            // fabricant ou responsable UE (GPSR) : nom, adresse postale et e-mail
  };
  $$('[data-c]').forEach(el => { const v = CONFIG[el.dataset.c]; if (v) el.textContent = v; });
  $$('.demo-only').forEach(el => { el.hidden = !CONFIG.demo; });

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const euro = n => n.toFixed(2).replace('.', ',') + ' €';

  /* 1. Défilement fluide (désactivé si l'utilisateur préfère réduire les animations) */
  let lenis = null;
  if (window.Lenis && !reduced) {
    lenis = new Lenis({ duration: 1.15, easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  const toTop = () => lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
  const pageOpen = () => !!$('.page:target, .page :target');

  // Liens internes de l'accueil : défilement doux. Les pages (#cgv…) restent gérées par le CSS (:target).
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1), el = id && document.getElementById(id);
    if (!el) return;
    if (id === 'haut') { e.preventDefault(); return lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' }); }
    if (el.closest('.page') || pageOpen()) { closeCart(); return; }
    e.preventDefault();
    if (id === 'accueil') return lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' });
    lenis ? lenis.scrollTo(el, { offset: -60 }) : el.scrollIntoView({ behavior: 'smooth' });
  });
  addEventListener('hashchange', () => { if (pageOpen()) toTop(); });

  /* 2. Détourage et recoloration de la bouteille (canvas, côté navigateur) */
  const SRC = 'assets/scillon-bouteille.webp';
  const COLORS = [null, [176, 232, 206], [255, 190, 170], [216, 200, 250]]; // Vanille, Menthe, Pêche, Lilas
  const NAMES = ['Vanille & Basalte', 'Menthe Glaciale', 'Pêche Soda', 'Lilas Chill'];
  const imgs = {};

  function cutout(img, x0, x1) {
    const sx = Math.floor(img.naturalWidth * x0), sw = Math.floor(img.naturalWidth * (x1 - x0));
    const sy = Math.floor(img.naturalHeight * .015), sh = Math.floor(img.naturalHeight * .903);
    const cv = Object.assign(document.createElement('canvas'), { width: sw, height: sh });
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
    const id = ctx.getImageData(0, 0, sw, sh), d = id.data;
    const bgL = new Float32Array(sh * 3), bgR = new Float32Array(sh * 3); // fond par ligne : 5 px à gauche, 5 px à droite
    for (let y = 0; y < sh; y++) for (let k = 0; k < 5; k++) for (let c = 0; c < 3; c++) {
      bgL[y * 3 + c] += d[(y * sw + k) * 4 + c] / 5; bgR[y * 3 + c] += d[(y * sw + sw - 1 - k) * 4 + c] / 5;
    }
    const bg = [0, 0, 0];
    const isBg = new Uint8Array(sw * sh), q = new Int32Array(sw * sh);
    let head = 0, tail = 0;
    const push = (x, y, max) => {
      if (x < 0 || x >= sw || y < 0 || y >= sh) return;
      const p = y * sw + x, i = p * 4;
      if (isBg[p]) return;
      const t = x / sw; // fond interpolé entre les deux bords (l'ombre portée assombrit un seul côté)
      for (let c = 0; c < 3; c++) bg[c] = bgL[y * 3 + c] * (1 - t) + bgR[y * 3 + c] * t;
      const dr = d[i] - bg[0], dg = d[i + 1] - bg[1], db = d[i + 2] - bg[2];
      const k = (d[i] + d[i + 1] + d[i + 2]) / (bg[0] + bg[1] + bg[2]);
      const shadow = y > sh * .8 && k > .45 && k < .97 && Math.abs(d[i + 1] / d[i] - bg[1] / bg[0]) < .03 && Math.abs(d[i + 2] / d[i] - bg[2] / bg[0]) < .035; // ombre portée au sol
      if (shadow || (dr * dr + dg * dg + db * db < max && Math.abs(dr) < 9.5 && Math.abs(dg) < 9.5)) { isBg[p] = 1; q[tail++] = p; }
    };
    for (let x = 0; x < sw; x++) { push(x, 0, 130); push(x, sh - 1, 130); }
    for (let y = 0; y < sh; y++) { push(0, y, 130); push(sw - 1, y, 130); }
    for (const hx of [.42, .5, .58]) for (let hy = .08; hy <= .13; hy += .01) push(Math.floor(sw * hx), Math.floor(sh * hy), 135); // intérieur de l'anse
    while (head < tail) { const p = q[head++], x = p % sw, y = (p - x) / sw; push(x + 1, y, 125); push(x - 1, y, 125); push(x, y + 1, 125); push(x, y - 1, 125); }
    for (let y = 2; y < sh - 2; y++) for (let x = 2; x < sw - 2; x++) { // fond transparent + bord adouci
      const p = y * sw + x;
      if (isBg[p]) continue;
      if (isBg[p - 1] || isBg[p + 1] || isBg[p - sw] || isBg[p + sw]) d[p * 4 + 3] = 145;
      else if (isBg[p - 2] || isBg[p + 2] || isBg[p - 2 * sw] || isBg[p + 2 * sw]) d[p * 4 + 3] = 225;
    }
    for (let p = 0; p < sw * sh; p++) if (isBg[p]) d[p * 4 + 3] = 0;
    ctx.putImageData(id, 0, 0);
    return cv;
  }

  function recolor(src, rgb) {
    if (!rgb) return src.toDataURL();
    const cv = Object.assign(document.createElement('canvas'), { width: src.width, height: src.height });
    const ctx = cv.getContext('2d');
    ctx.drawImage(src, 0, 0);
    const id = ctx.getImageData(0, 0, cv.width, cv.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2], lum = (.299 * r + .587 * g + .114 * b) / 255;
      if (!d[i + 3] || (r - g > 45 && r > 140) || lum <= .5) continue; // on garde l'orange, le gris et le transparent
      const mix = lum >= .62 ? 1 : (lum - .5) / .12, k = lum / .892;
      for (let c = 0; c < 3; c++) d[i + c] = Math.round(d[i + c] * (1 - mix) + Math.min(255, rgb[c] * k) * mix);
    }
    ctx.putImageData(id, 0, 0);
    return cv.toDataURL();
  }

  const paint = () => $$('img[data-img]').forEach(el => { if (imgs[el.dataset.img]) el.src = imgs[el.dataset.img]; });
  const source = new Image();
  source.onload = () => {
    try {
      const [face, threeQ, side] = [[.04, .255], [.28, .495], [.515, .725]].map(r => cutout(source, ...r));
      COLORS.forEach((rgb, i) => { imgs['f' + i] = recolor(face, rgb); });
      Object.assign(imgs, { s0: recolor(threeQ, COLORS[0]), s1: imgs.f1, s2: recolor(side, COLORS[3]) });
      imgs.anat = imgs.f0;
      paint();
      setColor(active);
    } catch (err) { /* l'image d'origine reste affichée */ }
  };
  source.src = SRC;

  /* 3. Coloris : carrousel du hero, onglets et bloc d'achat synchronisés */
  let active = 0;
  const LIGHT = ['#F3E1D3', '#BFEAD7', '#FFC3B0', '#DDD0FA'], ACCENT = ['#D6237F', '#1B9C73', '#FF5A36', '#7C4DFF'];
  function setColor(i) {
    active = (i + 4) % 4;
    const name = NAMES[active];
    $$('.carousel-item').forEach((el, k) => { el.className = `carousel-item pos-${(k - active + 4) % 4}`; });
    $$('.tab, .swatch').forEach(el => el.setAttribute('aria-pressed', +el.dataset.idx === active));
    $$('#flavorName, .js-color').forEach(el => { el.textContent = name; });
    const root = document.documentElement.style;
    root.setProperty('--accent', ACCENT[active]);
    root.setProperty('--mood', LIGHT[active]);
    $('.buy-media').style.setProperty('--a', LIGHT[active]);
    for (const el of [$('#buyImg'), $('#anatomyImg')]) if (imgs['f' + active]) el.src = imgs['f' + active];
    $('#buyImg').alt = `Bouteille isotherme Scillon 600 ml coloris ${name}, vue de face`;
    $('#anatomyImg').alt = `Bouteille isotherme Scillon ${name} vue de face, annotée : loquet frontal, double paroi, grip vague`;
  }
  $$('.carousel-item, .tab, .swatch').forEach(el => { el.onclick = () => setColor(+el.dataset.idx); });
  let x0 = null; // glisser au doigt sur le carrousel
  $('#stage').addEventListener('pointerdown', e => { x0 = e.clientX; });
  $('#stage').addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) setColor(active + (e.clientX < x0 ? 1 : -1)); x0 = null; });

  /* Mascotte Glou : les yeux suivent le pointeur, une astuce à chaque clic */
  const glou = $('#glou'), says = $('#glouSays'), glous = $$('.glou');
  const TIPS = ["Salut, moi c'est Glou\u202F!", 'Choisis un coloris, je change de couleur.', "Le loquet s'ouvre d'un seul pouce.", 'Ma base tient dans un porte-gobelet.', "L'anse se rabat quand tu bois.", 'En Duo, chaque bouteille revient moins cher.'];
  let tip = 0, raf = 0;
  glou.onclick = () => { says.textContent = TIPS[tip = (tip + 1) % TIPS.length]; glou.classList.remove('hop'); void glou.offsetWidth; glou.classList.add('hop'); };
  if (!reduced) addEventListener('pointermove', e => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      for (const g of glous) {
        const r = g.getBoundingClientRect(); if (!r.width) continue; // mascotte masquée (autre page)
        const a = Math.atan2(e.clientY - r.y - r.height * .65, e.clientX - r.x - r.width / 2);
        $('.g-pupils', g).style.transform = `translate(${Math.cos(a) * 3.5}px,${Math.sin(a) * 4}px)`;
      }
    });
  }, { passive: true });

  /* 4. Ambiances : onglets reliés au défilement horizontal */
  const track = $('#sceneTrack'), panels = $$('.scene-panel', track), sceneBtns = $$('[data-go]');
  sceneBtns.forEach(b => { b.onclick = () => track.scrollTo({ left: panels[b.dataset.go].offsetLeft - (track.clientWidth - panels[0].clientWidth) / 2, behavior: reduced ? 'auto' : 'smooth' }); });
  if ('IntersectionObserver' in window) {
    const po = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) sceneBtns.forEach((b, k) => b.setAttribute('aria-pressed', panels[k] === e.target)); }), { root: track, threshold: .6 });
    panels.forEach(p => po.observe(p));
    // Barre d'achat mobile : visible une fois le bouton principal dépassé
    const bar = $('#stickyBuy');
    new IntersectionObserver(([e]) => bar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0 && !pageOpen())).observe($('.btn-buy'));
  }

  /* 5. Apparitions au défilement */
  const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('is-visible');
    io.unobserve(e.target);
  }), { threshold: .08, rootMargin: '0px 0px -35px 0px' });
  $$('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('is-visible'));

  /* 6. Intro (ignorée : animations réduites, navigateur piloté par un agent, ou lien direct vers une page) */
  const pre = $('#preloader'), liquid = $('#liquid'), pct = $('#loaderPercent'), status = $('#loaderStatus');
  const heroIn = () => $$('.hero-reveal').forEach(el => el.classList.add('is-visible'));
  let timer;
  function endIntro() {
    pre.classList.add('off');
    document.body.classList.remove('is-loading');
    lenis && lenis.start();
    heroIn();
  }
  function playIntro() {
    clearTimeout(timer);
    toTop();
    lenis && lenis.stop();
    document.body.classList.add('is-loading');
    $$('.hero-reveal').forEach(el => el.classList.remove('is-visible'));
    const inner = $('#preloaderInner'), curtain = $('#drainCurtain');
    inner.style.cssText = curtain.style.cssText = '';
    pre.classList.remove('off');
    const t0 = performance.now();
    const tick = now => {
      const t = Math.min(1, (now - t0) / 1850), e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2, p = Math.round(e * 100);
      liquid.setAttribute('transform', `translate(0 ${Math.round(455 - e * 385)})`);
      pct.textContent = p + '%';
      status.textContent = p < 40 ? 'Préparation de la maquette…' : p < 85 ? 'Mode démonstration actif…' : 'Bienvenue sur Scillon.';
      if (t < 1) return requestAnimationFrame(tick);
      inner.style.cssText = 'transition:opacity .45s,transform .55s var(--fluid);opacity:0;transform:translateY(55px) scale(.95)';
      curtain.style.cssText = 'transition:transform 1.15s cubic-bezier(.55,.05,.35,.95);transform:translateY(calc(100vh + 150px))';
      setTimeout(heroIn, 260);
      timer = setTimeout(endIntro, 1150);
    };
    requestAnimationFrame(tick);
  }
  if (reduced || navigator.webdriver || location.hash) { pre.classList.add('off'); heroIn(); }
  else { history.scrollRestoration = 'manual'; playIntro(); }
  $('#replayBtn').onclick = () => { if (pageOpen()) location.hash = 'accueil'; playIntro(); };

  /* 7. Panier (démonstration : rien n'est enregistré ni envoyé) */
  const cart = [], FREE = 40, SHIP = 3.9;
  const openCart = () => { document.body.classList.add('cart-open'); $('#cartBtn').setAttribute('aria-expanded', true); $('#closeCartBtn').focus(); };
  function closeCart() { document.body.classList.remove('cart-open'); $('#cartBtn').setAttribute('aria-expanded', false); }
  $('#cartBtn').onclick = openCart;
  $('#closeCartBtn').onclick = $('#cartOverlay').onclick = closeCart;
  addEventListener('keydown', e => { if (e.key === 'Escape') closeCart(); });

  function render() {
    const sub = cart.reduce((s, i) => s + i.price * i.qty, 0), ship = !sub || sub >= FREE ? 0 : SHIP;
    $('#cartCount').textContent = cart.reduce((s, i) => s + i.qty, 0);
    $('#cartSub').textContent = euro(sub);
    $('#cartShip').textContent = sub && !ship ? 'Offerte' : euro(ship);
    $('#cartTotal').textContent = euro(sub + ship);
    $('#shipBar').value = Math.min(sub, FREE);
    $('#shipMsg').innerHTML = sub >= FREE ? '<strong>Livraison offerte</strong>, le seuil envisagé est atteint.' : `Plus que <strong>${euro(FREE - sub)}</strong> pour la livraison offerte envisagée.`;
    $('#cartItems').innerHTML = cart.length ? cart.map((it, i) => `<li><span><b>${it.label}</b>${euro(it.price)} TTC / unité</span>
      <span class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="Retirer un ${it.label}">−</button><span aria-live="polite">${it.qty}</span><button type="button" data-q="${i}" data-d="1" aria-label="Ajouter un ${it.label}">+</button></span></li>`).join('')
      : '<li class="empty">Votre panier de démonstration est vide.</li>';
  }
  $('#cartItems').onclick = e => {
    const b = e.target.closest('[data-q]');
    if (!b) return;
    const it = cart[b.dataset.q];
    it.qty += +b.dataset.d;
    if (it.qty < 1) cart.splice(b.dataset.q, 1);
    render();
  };
  $$('[data-add]').forEach(b => { b.onclick = () => {
    const label = `${b.dataset.add} — ${NAMES[active]}`, it = cart.find(i => i.label === label);
    it ? it.qty++ : cart.push({ label, price: +b.dataset.price, qty: 1 });
    render(); openCart();
  }; });
  render();

  /* 8. Formulaires : en démonstration, aucune donnée n'est transmise ni conservée */
  $$('form[data-form]').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    $('.form-feedback', f).textContent = CONFIG.demo
      ? 'Mode démonstration : ce formulaire n’est relié à aucun serveur. Aucune donnée n’a été envoyée ni enregistrée.'
      : 'Envoi en cours…'; // brancher ici l'envoi réel (Shopify, Formspree… voir la politique de confidentialité)
  }));

  /* 9. Documents légaux imprimables et téléchargeables (support durable) */
  $$('[data-print]').forEach(b => { b.onclick = () => print(); });
  $$('[data-download]').forEach(b => { b.onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([document.getElementById(b.dataset.download).innerText], { type: 'text/plain;charset=utf-8' }));
    a.download = b.dataset.file;
    a.click();
    URL.revokeObjectURL(a.href);
  }; });
})();
