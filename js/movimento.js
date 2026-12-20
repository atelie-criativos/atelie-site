/* Movimento do site (protótipo): máquina de escrever, empilhamento de seções, mosaico de figuras.
   GSAP + ScrollTrigger servidos de vendor/gsap/. Desliga tudo com "reduzir movimento". */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Mosaico: monta as células (funciona com ou sem movimento) ---------- */
  var FIGURAS = [];
  for (var n = 1; n <= 20; n++) FIGURAS.push('imagens/mosaico/m' + (n < 10 ? '0' : '') + n + '.jpg');
  var NIVEIS = [2, 4, 8]; // 4 → 16 → 64 figuras
  var DESTAQUES = [0, 4, 11, 19]; // as 4 figuras do primeiro nível

  function montaMosaico() {
    var stage = document.querySelector('#mosaico .mosaico-stage');
    if (!stage) return [];
    return NIVEIS.map(function (lado, nivel) {
      var lvl = document.createElement('div');
      lvl.className = 'mosaico-lvl';
      lvl.setAttribute('data-n', lado);
      lvl.style.setProperty('--n', lado);
      lvl.setAttribute('aria-hidden', 'true');
      var total = lado * lado;
      for (var k = 0; k < total; k++) {
        var cel = document.createElement('div');
        var img = document.createElement('img');
        var idx = nivel === 0 ? DESTAQUES[k] : ((k % lado) * 7 + Math.floor(k / lado) * 3 + nivel * 5) % FIGURAS.length;
        img.src = FIGURAS[idx];
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        cel.appendChild(img);
        lvl.appendChild(cel);
      }
      stage.appendChild(lvl);
      return lvl;
    });
  }
  var cab = document.querySelector('header');
  if (cab) root.style.setProperty('--hh', cab.offsetHeight + 'px');
  var niveis = montaMosaico();

  if (reduz || !window.gsap || !window.ScrollTrigger) {
    var m = document.getElementById('mosaico');
    if (m) m.classList.add('estatico');
    return;
  }

  /* ---------- Máquina de escrever (rápida, uma vez por título) ---------- */
  function preparaEscrita(el) {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    var chars = [];
    (function varre(no) {
      Array.prototype.slice.call(no.childNodes).forEach(function (f) {
        if (f.nodeType === 3) {
          var frag = document.createDocumentFragment();
          f.textContent.split(/(\s+)/).forEach(function (parte) {
            if (!parte) return;
            if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span');
            w.className = 'tw-w';
            parte.split('').forEach(function (ch) {
              var c = document.createElement('span');
              c.className = 'tw-c';
              c.setAttribute('aria-hidden', 'true');
              c.textContent = ch;
              w.appendChild(c); chars.push(c);
            });
            frag.appendChild(w);
          });
          f.parentNode.replaceChild(frag, f);
        } else if (f.nodeType === 1 && f.tagName !== 'BR') varre(f);
      });
    })(el);
    el.classList.add('tw-el', 'tw-ready');
    return chars;
  }
  function escreve(el, chars, ms) {
    var cursor = document.createElement('span');
    cursor.className = 'tw-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    chars[0].before(cursor);
    var t0 = null, feitos = 0;
    function passo(t) {
      if (t0 === null) t0 = t;
      var alvo = Math.min(chars.length, Math.floor((t - t0) / ms));
      while (feitos < alvo) { chars[feitos].classList.add('on'); chars[feitos].after(cursor); feitos++; }
      if (feitos < chars.length) requestAnimationFrame(passo);
      else {
        cursor.classList.add('fim');
        setTimeout(function () { cursor.style.opacity = 0; }, 1400);
        setTimeout(function () { if (cursor.parentNode) cursor.parentNode.removeChild(cursor); }, 2200);
      }
    }
    requestAnimationFrame(passo);
  }
  var titulos = Array.prototype.slice.call(document.querySelectorAll('[data-typewriter]')).map(function (el) {
    var modo = el.getAttribute('data-typewriter');
    return { el: el, chars: preparaEscrita(el), auto: modo === 'auto', manual: modo === 'manual' };
  });
  var tituloMosaico = titulos.filter(function (t) { return t.manual; })[0];
  root.classList.remove('tw'); // a partir daqui cada título controla a própria exibição
  var fontesProntas = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(function (r) { setTimeout(r, 1200); })]) : Promise.resolve();
  titulos.filter(function (t) { return t.auto; }).forEach(function (t) { fontesProntas.then(function () { escreve(t.el, t.chars, 9); }); });

  /* ---------- Empilhamento de seções + mosaico ---------- */
  gsap.registerPlugin(ScrollTrigger);
  var mm = gsap.matchMedia();
  mm.add({ cel: '(max-width: 768px)', desk: '(min-width: 769px)' }, function (ctx) {
    var cel = ctx.conditions.cel;
    var escala = cel ? 0.93 : 0.86;
    var raio = cel ? '18px' : '28px';
    var lista = Array.prototype.slice.call(document.querySelectorAll('[data-panel], #mosaico'));
    var mosaico = document.getElementById('mosaico');
    var pinST = [], mosaicoST = null;

    function ehEscura(el) {
      var m = (getComputedStyle(el).backgroundColor || '').match(/[\d.]+/g);
      if (!m || m.length < 3) return false;
      return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) < 70;
    }

    // Cada seção fica presa quando termina de ser lida e encolhe enquanto a próxima sobe por cima.
    lista.forEach(function (painel, i) {
      painel.style.zIndex = String(10 + i);
      var prox = lista[i + 1];
      if (!prox || painel === mosaico || painel.getAttribute('data-panel') === 'livre') return;
      var alta = function () { return painel.offsetHeight > window.innerHeight; };
      // No celular, seções altas usam "sticky" nativo (rolagem suave, sem tranco do pin com position:fixed):
      // ficam grudadas quando o fim delas chega ao fim da tela, e a próxima desliza por cima.
      if (cel && painel.offsetHeight > window.innerHeight * 1.05) {
        painel.style.position = 'sticky';
        painel.style.top = 'calc(100% - ' + painel.offsetHeight + 'px)';
        painel.classList.add('cola');
      } else {
        pinST[i] = ScrollTrigger.create({
          trigger: painel,
          start: function () { return alta() ? 'bottom bottom' : 'top top'; },
          endTrigger: prox, end: 'top top',
          pin: true, pinSpacing: false, invalidateOnRefresh: true, refreshPriority: -2 * i
        });
      }
      // Seção escura não pode "apagar" sobre o fundo escuro: mantém o brilho, só encolhe, arredonda e ganha um filete de luz.
      var escura = ehEscura(painel);
      var alvoVisual = escura
        ? { opacity: 1, filter: 'none', boxShadow: '0 0 0 1px rgba(255,255,255,0.22), 0 24px 60px rgba(0,0,0,0.6)' }
        // celular: escurece com filtro (sem transparência, senão as seções coladas por baixo aparecem); PC: opacidade sobre o fundo escuro
        : { opacity: cel ? 1 : 0.45, filter: cel ? 'brightness(0.5)' : 'none' };
      // estado inicial explícito: sem isso o GSAP interpola "none" a partir de brightness(0) e a seção começa preta
      gsap.set(painel, escura ? { boxShadow: '0 0 0 1px rgba(255,255,255,0), 0 24px 60px rgba(0,0,0,0)' }
                              : (cel ? { filter: 'brightness(1)' } : {}));
      gsap.to(painel, Object.assign({
        scale: escala, borderRadius: raio, ease: 'none',
        transformOrigin: function () { return '50% ' + (alta() ? painel.offsetHeight - window.innerHeight / 2 : painel.offsetHeight / 2) + 'px'; },
        scrollTrigger: { trigger: prox, start: 'top bottom', end: 'top top', scrub: true, invalidateOnRefresh: true, refreshPriority: -2 * i - 1 }
      }, alvoVisual));
    });

    // Celular: mantém o "top" do sticky certo quando a altura da seção muda (fontes, imagens, medidas).
    var coladas = lista.filter(function (p) { return p.classList.contains('cola'); });
    function ajustaCola() { coladas.forEach(function (p) { p.style.top = 'calc(100% - ' + p.offsetHeight + 'px)'; }); }
    if (coladas.length) {
      ScrollTrigger.addEventListener('refreshInit', ajustaCola);
      // o que vem depois das seções grudadas precisa ficar por cima delas
      Array.prototype.slice.call(document.body.children).forEach(function (el) {
        if ((el.tagName === 'SECTION' || el.tagName === 'FOOTER') && !el.hasAttribute('data-panel') && el.id !== 'mosaico') { el.style.position = el.style.position || 'relative'; el.style.zIndex = '40'; el.classList.add('acima'); }
      });
    }

    // Mosaico: 4 → 16 → 64 figuras, preso na tela durante a rolagem.
    if (mosaico && niveis.length === 3) {
      var legenda = mosaico.querySelector('.mosaico-legenda');
      var cel2 = niveis[0], cel4 = niveis[1], cel8 = niveis[2];
      gsap.set([cel4, cel8], { opacity: 0 });
      var celulas4 = cel4.children, celulas8 = cel8.children;
      gsap.set(celulas4, { scale: 1.5, opacity: 0 });
      gsap.set(celulas8, { scale: 1.5, opacity: 0 });
      var tl = gsap.timeline({
        defaults: { ease: 'power2.inOut' },
        scrollTrigger: { trigger: mosaico, start: 'top top', end: '+=170%', scrub: 0.6, pin: true, invalidateOnRefresh: true, refreshPriority: -2 * lista.indexOf(mosaico) }
      });
      tl.to({}, { duration: 0.3 })
        .set(cel4, { opacity: 1 }, 0.3)
        .to(cel2, { scale: 1.35, opacity: 0, duration: 0.8 }, 0.3)
        .to(celulas4, { scale: 1, opacity: 1, duration: 0.6, stagger: { each: 0.04, from: 'center' } }, 0.35)
        .to({}, { duration: 0.3 })
        .set(cel8, { opacity: 1 }, 1.45)
        .to(cel4, { scale: 1.25, opacity: 0, duration: 0.8 }, 1.45)
        .to(celulas8, { scale: 1, opacity: 1, duration: 0.6, stagger: { each: 0.008, from: 'center' } }, 1.5)
        .to(legenda, { opacity: 1, duration: 0.4 }, 2.3)
        .call(function () { if (tituloMosaico && !tituloMosaico.feito) { tituloMosaico.feito = true; escreve(tituloMosaico.el, tituloMosaico.chars, 9); } }, null, 2.4)
        .to({}, { duration: 0.5 });
      mosaicoST = tl.scrollTrigger;
    }

    // Títulos da máquina de escrever: começam quando a seção é aberta (título bem visível), nunca na carga da página.
    var jaRolou = window.scrollY > 40;
    window.addEventListener('scroll', function () { jaRolou = true; }, { passive: true, once: true });
    titulos.filter(function (t) { return !t.auto && !t.manual; }).forEach(function (t) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          if (!en.isIntersecting || !jaRolou || t.feito) return;
          t.feito = true; io.disconnect(); escreve(t.el, t.chars, 8);
        });
      }, { threshold: 0.6 });
      io.observe(t.el);
    });

    // Revelar ao rolar (home): ao descer, os blocos sobem e aparecem; ao subir de volta, retraem para baixo (mais rápido).
    function revela(alvo, de, ini) {
      var tw = gsap.from(alvo, Object.assign({ opacity: 0, ease: 'power3.out', paused: true }, de));
      ScrollTrigger.create({
        trigger: ini, start: 'top 90%',
        onEnter: function () { tw.timeScale(1).play(); },
        onLeaveBack: function () { tw.timeScale(2.5).reverse(); }
      });
    }
    gsap.utils.toArray('[data-revela] h2.display:not([data-typewriter])').forEach(function (h) {
      revela(h, { y: 30, duration: 0.7 }, h);
    });
    gsap.utils.toArray('[data-revela-item]').forEach(function (el) {
      revela(el, { y: 44, duration: 0.8 }, el);
    });
    gsap.utils.toArray('[data-revela-grupo]').forEach(function (g) {
      revela(g.children, { y: 40, duration: 0.7, stagger: 0.12 }, g);
    });

    // Títulos sobem suavemente ao entrar (uma vez).
    gsap.utils.toArray('[data-panel] h2.display:not([data-typewriter])').forEach(function (h) {
      gsap.from(h, { y: 36, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });

    // Links do menu (#conteudo etc.): as seções "presas" mudam o layout durante a rolagem,
    // então o destino é medido na prática: ajusta a rolagem até o topo da seção ficar logo abaixo do cabeçalho.
    var animando = null;
    function altCab() { var c = document.querySelector('header'); return c ? c.offsetHeight : 0; }
    function instante(y) { window.scrollTo({ top: y, behavior: 'instant' }); ScrollTrigger.update(); }
    function medeDestino(el) {
      var origem = window.scrollY, alvo = altCab(), y = origem, inc = 1;
      instante(y);
      var d = el.getBoundingClientRect().top - alvo;
      for (var k = 0; k < 12 && Math.abs(d) >= 1; k++) {
        var y2 = y + d / inc;
        instante(y2);
        var d2 = el.getBoundingClientRect().top - alvo;
        var passo = y2 - y;
        if (Math.abs(passo) > 0.5) { var incl = (d - d2) / passo; if (incl > 0.2) inc = incl; } // inclinação medida (normalmente 1)
        y = y2; d = d2;
      }
      instante(origem);
      return Math.max(0, y);
    }
    function aoClicar(e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute('href').slice(1);
      var el = id && document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      var alvo = medeDestino(el), pos = { y: window.scrollY };
      if (animando) animando.kill();
      animando = gsap.to(pos, { y: alvo, duration: 1.1, ease: 'power2.inOut', onUpdate: function () { window.scrollTo({ top: pos.y, behavior: 'instant' }); } });
    }
    document.addEventListener('click', aoClicar);

    return function () {
      document.removeEventListener('click', aoClicar);
      ScrollTrigger.removeEventListener('refreshInit', ajustaCola);
      coladas.forEach(function (p) { p.style.position = ''; p.style.top = ''; p.classList.remove('cola'); });
      Array.prototype.slice.call(document.querySelectorAll('.acima')).forEach(function (el) { el.style.position = ''; el.style.zIndex = ''; el.classList.remove('acima'); }); ScrollTrigger.getAll().forEach(function (t) { t.kill(); }); };
  });

  // Barra fixa (celular): aparece depois da primeira tela e some nas seções listadas em data-oculta
  // (ids separados por vírgula) e durante o mosaico.
  (function () {
    var barra = document.getElementById('barra-compra');
    if (!barra) return;
    var ocultar = (barra.getAttribute('data-oculta') || '').split(',').map(function (id) { return document.getElementById(id.trim()); }).filter(Boolean);
    var mos = document.getElementById('mosaico');
    function atualiza() {
      var vh = window.innerHeight;
      // seção que está de fato à vista no meio da tela (funciona com seções empilhadas/coladas)
      var alvo = document.elementFromPoint(window.innerWidth / 2, vh * 0.4);
      var sec = alvo && alvo.closest ? alvo.closest('section, footer') : null;
      var esconde = !!sec && (ocultar.indexOf(sec) !== -1 || sec === mos);
      barra.classList.toggle('on', window.scrollY > vh * 0.9 && !esconde);
    }
    window.addEventListener('scroll', atualiza, { passive: true });
    window.addEventListener('resize', atualiza);
    atualiza();
  })();

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();
