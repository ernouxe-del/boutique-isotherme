/* Heli'Oz — script unique. Aucun cookie, aucun stockage local, aucune requête vers un tiers. */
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
    if (a.closest('#cartDrawer')) closeCart();
    if (id === 'haut') { e.preventDefault(); return lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' }); }
    if (el.closest('.page') || pageOpen()) { closeCart(); return; }
    e.preventDefault();
    if (id === 'accueil') return lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' });
    lenis ? lenis.scrollTo(el, { offset: -60 }) : el.scrollIntoView({ behavior: 'smooth' });
  });
  addEventListener('hashchange', () => { if (pageOpen()) toTop(); });

  /* 2. Détourage et recoloration de la bouteille (canvas, côté navigateur) */
  const SRC = 'assets/helioz-bouteille.webp';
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

  /* 3 bis. Bouteille 3D « maison » : volume de révolution dessiné en canvas 2D, sans librairie.
     Silhouette, éclairage et coordonnées de texture sont calculés une seule fois ; chaque image
     ne fait ensuite qu'une lecture de texture par pixel visible (30 images/s au plus, pause hors écran). */
  const BODY = [[241, 228, 214], [176, 232, 206], [255, 190, 170], [216, 200, 250]];
  function bottle3D(cv, o = {}) { // o.h : hauteur virtuelle de la bouteille, o.top : décalage (zoom)
    const W = cv.width, H = cv.height, VH = o.h || H, OY = o.top || 0, U2 = VH / 2, cx = W / 2, rb = U2 * .34, TW = 512;
    const ctx = cv.getContext('2d'), off = document.createElement('canvas');
    off.width = W; off.height = H;
    const octx = off.getContext('2d'), img = octx.createImageData(W, H), out = img.data;
    // Profil (rayon en px selon la ligne) : bec, bouchon arrondi, joint, corps arrondi en bas
    const round = (d, k) => d >= k ? 1 : Math.sqrt(1 - ((k - d) / k) ** 2);
    const prof = y => {
      const t = (y + OY) / VH;
      if (t < .1 || t > .975) return 0;
      if (t < .15) return rb * .36 * round((t - .1) * VH, VH * .012);
      if (t < .3) return rb * .99 * (.86 + .14 * round((t - .15) * VH, VH * .03));
      if (t < .313) return rb * .93;
      return rb * (.9 + .1 * round((t - .313) * VH, VH * .02)) * round((.975 - t) * VH, VH * .045);
    };
    const R = new Float32Array(H + 2);
    for (let y = 0; y <= H + 1; y++) R[y] = prof(y);
    // Lumière en haut à gauche, devant ; reflet spéculaire (demi-vecteur)
    const L = [-.5, -.42, .76], Hv = [-.27, -.23, .93], idx = [], u0 = [], row = [], sh = [], sp = [], al = [];
    for (let y = 0; y < H; y++) {
      const r = R[y]; if (r < .5) continue;
      const slope = (R[y + 1] - R[Math.max(0, y - 1)]) / 2, ny = -slope / Math.hypot(1, slope), k = Math.sqrt(1 - ny * ny);
      for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
        const dx = x + .5 - cx, cov = Math.min(1, r - Math.abs(dx) + .5);
        if (cov <= 0) continue;
        const nx = Math.max(-1, Math.min(1, dx / r)), nz = Math.sqrt(1 - nx * nx), n = [nx * k, ny, nz * k];
        const diff = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
        const spec = Math.max(0, n[0] * Hv[0] + n[1] * Hv[1] + n[2] * Hv[2]) ** 36;
        idx.push(y * W + x); row.push(y); u0.push(Math.round(Math.asin(nx) / (2 * Math.PI) * TW) + TW * 64);
        sh.push(Math.round((.3 + .78 * diff) * 256 * (.75 + .25 * nz))); sp.push(Math.round(spec * 255)); al.push(Math.round(cov * 255));
      }
    }
    const I = Int32Array.from(idx), U = Int32Array.from(u0), V = Int32Array.from(row), S = Uint16Array.from(sh), P = Uint8Array.from(sp), A = Uint8Array.from(al);
    const tex = new Uint8Array(TW * H * 4);
    function paintTex(c) { // matières : corps satiné, grip vague mat, rainures, languette corail, loquet
      const mix = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
      for (let y = 0; y < H; y++) {
        const t = (y + OY) / VH;
        for (let i = 0; i < TW; i++) {
          const u = i / TW, us = u > .5 ? u - 1 : u;
          let col = c, gl = 130;
          if (t < .15) col = mix(c, .9);
          else if (t < .3) {
            const lu = Math.abs(us), lt = t - .175;
            if (lu < .065 && lt > 0 && lt < .08) col = (lu > .056 || lt < .007 || lt > .073) ? mix(c, .55) : (lu < .03 && lt > .025 && lt < .058) ? mix(c, .84) : mix(c, .97);
            if (Math.hypot((Math.abs(us) - .25) * 1.07, t - .205) < .018) { col = [226, 103, 72]; gl = 90; } // pivots de l'anse
          } else if (t < .313) { col = mix(c, .7); gl = 30; }
          else {
            const b = .67 - .22 * Math.sin(2 * Math.PI * u + .5) + .02 * Math.sin(6 * Math.PI * u), d = t - b;
            if (d > 0) {
              col = [82, 82, 88]; gl = 30;
              if (d > .02 && d < .13 && d % .028 < .003) col = [118, 118, 126];
              if (us > .06 && us < .15 && t > .884 && t < .9) { col = [226, 103, 72]; gl = 60; }
            } else if (d > -.004) col = mix(c, .8);
          }
          const o = (y * TW + i) * 4;
          tex[o] = col[0]; tex[o + 1] = col[1]; tex[o + 2] = col[2]; tex[o + 3] = gl;
        }
      }
    }
    function draw(rot) {
      const sft = Math.round(rot * TW);
      for (let j = 0; j < I.length; j++) {
        const o = ((V[j] * TW) + ((U[j] + sft) & (TW - 1))) * 4, p = I[j] * 4, s = S[j], h = P[j] * tex[o + 3] >> 8;
        out[p] = (tex[o] * s >> 8) + h; out[p + 1] = (tex[o + 1] * s >> 8) + h; out[p + 2] = (tex[o + 2] * s >> 8) + h; out[p + 3] = A[j];
      }
      octx.putImageData(img, 0, 0);
      // Anse : arc dans un plan qui tourne avec la bouteille ; la moitié arrière passe derrière le bouchon
      const a = 2 * Math.PI * rot, rx = Math.abs(rb * .99 * Math.cos(a)), yk = VH * .205 - OY, hh = VH * .19, back = Math.sin(a) > 0;
      const arc = (from, to) => {
        ctx.beginPath(); ctx.ellipse(cx, yk, Math.max(rx, .5), hh, 0, from, to);
        ctx.lineWidth = U2 * .085; ctx.strokeStyle = '#4A4A50'; ctx.stroke();
        ctx.lineWidth = U2 * .022; ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.stroke();
      };
      const left = Math.cos(a) > 0 ? back : !back; // la moitié gauche est-elle derrière ?
      ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
      if (left) arc(Math.PI, 1.5 * Math.PI); else arc(1.5 * Math.PI, 2 * Math.PI);
      ctx.drawImage(off, 0, 0);
      if (left) arc(1.5 * Math.PI, 2 * Math.PI); else arc(Math.PI, 1.5 * Math.PI);
    }
    return { paintTex, draw };
  }

  /* 3. Coloris : bouteille 3D, coloris en fond, onglets et bloc d'achat synchronisés */
  let active = 0;
  const STUDIO = ['vanille', 'menthe', 'peche', 'lilas']; // photos studio du bloc d'achat
  addEventListener('load', () => setTimeout(() => STUDIO.slice(1).forEach(k => { new Image().src = `assets/studio-${k}.webp`; }), 1200), { once: true });
  const LIGHT = ['#F3E1D3', '#BFEAD7', '#FFC3B0', '#DDD0FA'], ACCENT = ['#D6237F', '#1B9C73', '#FF5A36', '#7C4DFF'];
  function setColor(i) {
    active = (i + 4) % 4;
    const name = NAMES[active];
    paintSpin();
    $$('.tab, .swatch').forEach(el => el.setAttribute('aria-pressed', +el.dataset.idx === active));
    $$('#flavorName, .js-color').forEach(el => { el.textContent = name; });
    const root = document.documentElement.style;
    root.setProperty('--accent', ACCENT[active]);
    root.setProperty('--mood', LIGHT[active]);
    $('.buy-media').style.setProperty('--a', LIGHT[active]);
    const bi = $('#buyImg'), ph = `assets/studio-${STUDIO[active]}.webp`;
    if (!bi.src.endsWith(ph)) { bi.src = ph; if (!reduced && bi.animate) bi.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 220 }); }
    if (imgs['f' + active]) $('#anatomyImg').src = imgs['f' + active];
    bi.alt = `Bouteille isotherme Heli'Oz 600 ml coloris ${name}, photo studio de face`;
    if (cap) { cap.paintTex(BODY[active]); capKick(); }
    paintPack();
    $('#anatomyImg').alt = `Bouteille isotherme Heli'Oz ${name} vue de face, annotée : loquet frontal, double paroi, grip vague`;
  }
  // Packs : tant qu'une bouteille n'a pas été choisie, elle suit le coloris actif, puis les suivants
  const PACKS = { 1: { name: 'Solo', price: 23.9 }, 2: { name: 'Duo', price: 42.9 }, 3: { name: 'Trio', price: 61.9 } }, picks = [];
  let packSize = 2;
  const colorsOf = () => Array.from({ length: packSize }, (_, n) => picks[n] ?? (active + n) % 4);
  function paintPack() {
    const { name, price } = PACKS[packSize], chosen = colorsOf(), save = packSize * PACKS[1].price - price;
    $$('.pack-item').forEach((li, n) => {
      li.hidden = n >= packSize;
      if (li.hidden) return;
      const c = chosen[n], src = ghostSrc[c] || imgs['f' + c];
      if (src) $('img', li).src = src;
      $('strong', li).textContent = NAMES[c];
      $$('.pick', li).forEach(b => b.setAttribute('aria-pressed', +b.dataset.c === c));
    });
    $$('[data-pack]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.pack === packSize));
    $('#packName').textContent = name;
    $('#packPrice').textContent = euro(price);
    $('#packSave').textContent = save > .01 ? `soit ${euro(save)} de moins qu'à l'unité` : '';
    $('#packAdd').textContent = `Ajouter mon ${name} au panier`;
  }
  $$('.swatch').forEach(el => { el.onclick = () => setColor(+el.dataset.idx); });
  // Carrousel des coloris : les quatre bouteilles restent visibles et tournent d'une place,
  // toujours dans l'ordre Vanille, Menthe, Pêche, Lilas (gauche = précédent, centre = actif, droite = suivants)
  const SLOT_OF = [0, 2, 3]; // fantôme k -> place : 0 gauche, 1 centre, 2 droite proche, 3 droite loin
  let busy = false, queue = 0;
  function slotBox(el) {
    const cs = getComputedStyle(el);
    return { left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: el.offsetWidth + 'px', height: el.offsetHeight + 'px', rotate: cs.rotate, translate: cs.translate };
  }
  function step(dir) {
    if (reduced || !spin || !seen || !ghostSrc.length || !cv.animate) return setColor(active + dir);
    if (busy) { queue += dir; return; }
    busy = true;
    const stage = $('#stage'), gs = $('.ghosts');
    // places actuelles : 0 gauche, 1 centre (canvas), 2 droite proche, 3 droite loin
    const boxes = [slotBox(ghosts[0]), slotBox(cv), slotBox(ghosts[1]), slotBox(ghosts[2])];
    const LIT = 'brightness(1) saturate(1) drop-shadow(0 14px 14px rgba(27,16,48,0))', DIM = 'brightness(.84) saturate(.9) drop-shadow(0 14px 14px rgba(27,16,48,.3))';
    const flyers = [];
    for (let place = 0; place < 4; place++) {
      const color = (active + place - 1 + 4) % 4, to = (place - dir + 4) % 4;
      let el;
      if (place === 1) { // la bouteille du centre part telle qu'elle est affichée
        el = document.createElement('canvas'); el.width = cv.width; el.height = cv.height;
        el.getContext('2d').drawImage(cv, 0, 0);
      } else { el = new Image(); el.src = ghostSrc[color]; el.alt = ''; }
      el.className = 'flyer';
      Object.assign(el.style, boxes[place], { zIndex: to === 1 ? 11 : place === 1 ? 10 : (to === 0 && dir < 0) || (to === 3 && dir > 0) ? 1 : 5 });
      stage.appendChild(el);
      const f = place === 1 ? LIT : DIM, t = to === 1 ? LIT : DIM;
      flyers.push(el.animate([{ ...boxes[place], filter: f }, { ...boxes[to], filter: t }], { duration: 560, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }));
    }
    cv.style.visibility = gs.style.visibility = 'hidden';
    flyers[0].onfinish = () => {
      const next = (active + dir + 4) % 4;
      rot = .1 + next * .07; // même angle que l'image qui arrive au centre : aucun saut
      setColor(next);
      cv.style.visibility = gs.style.visibility = '';
      requestAnimationFrame(() => { $$('.flyer', stage).forEach(el => el.remove()); });
      vel = 0; kick(); busy = false;
      if (queue) { const d = Math.sign(queue); queue -= d; step(d); }
    };
  }
  function swap(i) {
    const d = ((i - active) % 4 + 4) % 4;
    if (d === 1) step(1); else if (d === 3) step(-1); else if (d === 2) { queue += 1; step(1); }
  }
  $$('.ghost, .tab').forEach(el => { el.onclick = () => swap(+el.dataset.idx); });
  $$('.spin-arrow').forEach(el => { el.onclick = () => step(+el.dataset.step); });

  // Rotation : 30 images/s au plus, seulement quand le haut de page est visible ; glisser pour tourner
  const cv = $('#spin'), ghosts = $$('.ghost'), ghostSrc = [];
  let spin = null, rot = .06, vel = 0, drag = null, last = 0, seen = true, frame = 0;
  const loop = ts => {
    frame = 0;
    if (!seen || !spin) return;
    if (ts - last > 32) {
      const dt = Math.min(ts - last, 100) / 1000; last = ts;
      if (!drag) { rot += (reduced ? 0 : dt * .13) + vel; vel *= .9; }
      spin.draw(rot);
    }
    if (!reduced || drag || Math.abs(vel) > 1e-4) frame = requestAnimationFrame(loop);
  };
  const kick = () => { if (!frame) frame = requestAnimationFrame(loop); };
  function paintSpin() {
    if (!spin) return;
    spin.paintTex(BODY[active]); spin.draw(rot);
    cv.setAttribute('aria-label', `Bouteille isotherme Heli'Oz 600 ml coloris ${NAMES[active]}, rendu 3D en rotation : faire glisser pour la tourner`);
    ghosts.forEach((g, k) => {
      const c = (active + SLOT_OF[k] - 1 + 4) % 4; // gauche : précédent ; droite : les deux suivants
      g.dataset.idx = c; g.setAttribute('aria-label', `Coloris ${NAMES[c]}`);
      if (ghostSrc[c]) g.firstChild.src = ghostSrc[c];
    });
  }
  function setupSpin() {
    const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(cv.offsetWidth * k), h = Math.round(cv.offsetHeight * k);
    if (!w || (spin && cv.width === w)) return;
    cv.width = w; cv.height = h; spin = bottle3D(cv); paintSpin(); kick();
    if (!ghostSrc.length) setTimeout(() => { // coloris de fond : rendus une fois, puis images fixes
      const c = document.createElement('canvas'); c.width = Math.round(150 * k); c.height = Math.round(300 * k);
      const b = bottle3D(c);
      BODY.forEach((rgb, i) => { b.paintTex(rgb); b.draw(.1 + i * .07); ghostSrc[i] = c.toDataURL(); });
      paintSpin(); paintPack();
    }, 300);
  }
  try { setupSpin(); } catch (err) { cv.hidden = true; }
  const capCv = $('#capCv'), capSec = $('#bouchon');
  let cap = null, capRot = 0, capDrag = null, capFrame = 0, capSeen = false;
  const drawCap = () => {
    capFrame = 0;
    const r = capSec.getBoundingClientRect(), pr = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight + r.height)));
    cap.draw(-.22 + pr * .44 + capRot); // la loupe tourne au fil du défilement
  };
  function capKick() { if (cap && !capFrame) capFrame = requestAnimationFrame(drawCap); }
  function setupCap() {
    const k = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(capCv.offsetWidth * k);
    if (!w || (cap && capCv.width === w)) return;
    capCv.width = capCv.height = w; cap = bottle3D(capCv, { h: w * 2.1, top: -w * .08 }); cap.paintTex(BODY[active]); capKick();
  }
  new IntersectionObserver(([e]) => { capSeen = e.isIntersecting; if (capSeen) { try { setupCap(); } catch (err) { capCv.hidden = true; } } }).observe(capCv);
  addEventListener('scroll', () => { if (capSeen) capKick(); }, { passive: true });
  capCv.addEventListener('pointerdown', e => { capDrag = { x: e.clientX, r: capRot }; capCv.setPointerCapture(e.pointerId); });
  capCv.addEventListener('pointermove', e => { if (capDrag) { capRot = capDrag.r - (e.clientX - capDrag.x) / (capCv.offsetWidth * 1.4); capKick(); } });
  capCv.addEventListener('pointerup', () => { capDrag = null; });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { setupSpin(); if (cap) setupCap(); }, 200); });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) { try { setupSpin(); } catch (err) { cv.hidden = true; } kick(); } }) // setupSpin : utile si le visiteur est arrivé par une autre page
    .observe($('#stage'));
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: rot, t: e.timeStamp }; vel = 0; cv.setPointerCapture(e.pointerId); kick(); });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const nr = drag.r - (e.clientX - drag.x) / (cv.offsetWidth * 2.1);
    vel = Math.max(-.03, Math.min(.03, (nr - rot) * .5)); rot = nr;
  });
  const drop = () => { drag = null; kick(); };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);

  /* Menu du haut : se cache quand on descend, revient dès qu'on remonte */
  const navWrap = $('.nav-wrap');
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, d = y - lastY;
    if (Math.abs(d) < 8 && y > 0) return;
    navWrap.classList.toggle('is-hidden', d > 0 && y > 140 && menu.hidden);
    lastY = y;
  }, { passive: true });

  /* Menu sur téléphone et tablette */
  const menu = $('#mobileMenu'), menuBtn = $('#menuBtn');
  function toggleMenu(open) { menu.hidden = !open; menuBtn.setAttribute('aria-expanded', open); }
  menuBtn.onclick = () => toggleMenu(menu.hidden);
  document.addEventListener('click', e => { if (!menu.hidden && (e.target.closest('#mobileMenu a') || !e.target.closest('.nav-wrap'))) toggleMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { toggleMenu(false); menuBtn.focus(); } });
  matchMedia('(min-width:961px)').addEventListener('change', () => toggleMenu(false));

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

  /* 4. Ambiances : carrousel en boucle (flèches, glisser, clavier, clic sur une carte voisine) */
  const track = $('#sceneTrack'), panels = $$('.scene-panel', track);
  let scene = 0;
  function showScene(i, wrapDir = 0) {
    scene = (i + panels.length) % panels.length;
    panels.forEach((el, k) => {
      let pos = (k - scene + panels.length) % panels.length; if (pos === panels.length - 1) pos = -1;
      el.classList.toggle('is-wrap', wrapDir !== 0 && +el.dataset.pos === -pos && pos !== 0); // la carte qui fait le tour passe derrière
      el.dataset.pos = pos;
      el.setAttribute('aria-hidden', pos !== 0);
    });
  }
  const moveScene = d => showScene(scene + d, d);
  showScene(0);
  $$('.car-arrow').forEach(b => { b.onclick = () => moveScene(+b.dataset.scene); });
  let swiped = 0;
  panels.forEach(el => el.addEventListener('click', () => { const pos = +el.dataset.pos; if (pos && Date.now() - swiped > 400) moveScene(pos); }));
  track.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); moveScene(e.key === 'ArrowLeft' ? -1 : 1); } });
  let swipe = null;
  track.addEventListener('pointerdown', e => { swipe = { x: e.clientX, y: e.clientY }; });
  track.addEventListener('pointerup', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { swiped = Date.now(); moveScene(dx < 0 ? 1 : -1); } // le clic qui suit le glissement est ignoré
  });
  track.addEventListener('pointercancel', () => { swipe = null; });
  if ('IntersectionObserver' in window) {
    // Barre d'achat mobile : visible une fois le bouton principal dépassé
    const bar = $('#stickyBuy');
    let past = false;
    const below = new Set(), showBar = () => bar.classList.toggle('show', past && !below.size && !pageOpen()); // masquée à partir des packs : ils ont leur propre bouton
    new IntersectionObserver(([e]) => { past = !e.isIntersecting && e.boundingClientRect.top < 0; showBar(); }).observe($('.btn-buy'));
    const packsIo = new IntersectionObserver(es => { es.forEach(e => below[e.isIntersecting ? 'add' : 'delete'](e.target)); showBar(); }, { rootMargin: '0px 0px -25% 0px' });
    ['#packs', '#questions', '#ouverture'].forEach(s => packsIo.observe($(s)));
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
      status.textContent = p < 40 ? 'Préparation de la maquette…' : p < 85 ? 'Mode démonstration actif…' : "Bienvenue chez Heli'Oz.";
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
  const openCart = () => { toggleMenu(false); document.body.classList.add('cart-open'); $('#cartBtn').setAttribute('aria-expanded', true); $('#closeCartBtn').focus(); };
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
  function addToCart(label, price) {
    const it = cart.find(i => i.label === label);
    it ? it.qty++ : cart.push({ label, price, qty: 1 });
    render(); openCart();
  }
  $$('[data-add]').forEach(b => { b.onclick = () => addToCart(`${b.dataset.add} — ${NAMES[active]}`, +b.dataset.price); });

  /* 7 bis. Composer un pack : un coloris par bouteille */
  $('#packBottles').innerHTML = [0, 1, 2].map(n => `<div class="pack-item" role="group" aria-label="Bouteille ${n + 1}"><img alt="" width="150" height="300"><p>Bouteille ${n + 1}<strong aria-live="polite"></strong></p>
    <div class="picks">${NAMES.map((c, i) => `<button type="button" class="pick c${i}" data-c="${i}" aria-label="${c}"></button>`).join('')}</div></div>`).join('');
  $$('.pack-item').forEach((li, n) => { li.onclick = e => {
    const b = e.target.closest('.pick');
    if (!b) return;
    picks[n] = +b.dataset.c;
    paintPack();
    if (!reduced) $('img', li).animate([{ transform: 'translateY(-14px) rotate(-5deg)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }; });
  $$('[data-pack]').forEach(b => { b.onclick = () => {
    packSize = +b.dataset.pack;
    paintPack();
    const box = $('#composer');
    if (box.getBoundingClientRect().bottom > innerHeight) lenis ? lenis.scrollTo(box, { offset: -110 }) : box.scrollIntoView({ block: 'center' });
  }; });
  $('#packAdd').onclick = () => {
    const chosen = colorsOf(), list = NAMES.map((c, i) => [c, chosen.filter(x => x === i).length]).filter(x => x[1]);
    addToCart(`Heli'Oz ${PACKS[packSize].name} — ${list.map(([c, k]) => k > 1 ? `${k} × ${c}` : c).join(', ')}`, PACKS[packSize].price);
  };
  paintPack();
  render();

  /* Questions : la réponse se déroule en douceur (sans JS ou animations réduites : ouverture immédiate) */
  if (!reduced) $$('.faq-list details').forEach(d => {
    const body = $('p', d);
    let anim = null, closing = false;
    $('summary', d).addEventListener('click', e => {
      if (!body.animate) return;
      e.preventDefault();
      const from = d.open ? body.offsetHeight : 0;
      closing = d.open && !closing;
      if (anim) anim.cancel();
      d.open = true;
      d.classList.toggle('closing', closing);
      const full = body.offsetHeight, pad = getComputedStyle(body).paddingBottom;
      anim = body.animate([{ height: from + 'px', paddingBottom: from ? pad : 0, overflow: 'hidden' }, { height: closing ? 0 : full + 'px', paddingBottom: closing ? 0 : pad, overflow: 'hidden' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' });
      anim.onfinish = () => { anim = null; if (closing) { d.open = closing = false; d.classList.remove('closing'); } };
    });
  });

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
