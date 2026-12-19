/* ─────────────────────────────────────────────────────────
   Widget vocal TheCallAgent (Dograh auto-hébergé, WebRTC)
   Même présentation que les widgets Callagent Immo et Restauration :
   couronne audio réelle autour du logo, statut annoncé, Démarrer/Raccrocher.

   Chargé à la demande par js/main.js (premier clic sur « Parler à
   l'assistant ») : aucune requête vers Dograh et aucun accès au micro
   avant que le visiteur clique sur « Démarrer l'appel ».

   Protocole (API publique d'intégration Dograh) :
     POST {base}/api/v1/public/embed/init          → session_token
     GET  {base}/api/v1/public/embed/turn-credentials/{session}
     WS   {base}/api/v1/ws/public/signaling/{session}
          → offer / ice-candidate ;  ← answer / call-ended / error
   ───────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.TCAVoice) return;

  var COPY = {
    fr: {
      eyebrow: 'TheCallAgent · Assistant vocal',
      greeting: 'Bonjour, je suis l’assistant IA de TheCallAgent. Cet appel est enregistré et transcrit. Comment puis-je vous aider ?',
      title: 'Parlez à notre assistant',
      ready: 'Prêt. Au clic sur « Démarrer l’appel », votre navigateur vous demandera l’accès au micro.',
      mic: 'Autorisez le micro dans la fenêtre de votre navigateur…',
      connecting: 'Connexion à l’assistant…',
      live: 'En ligne. Parlez normalement, l’assistant vous écoute.',
      ended: 'Appel terminé. Merci ! Vous pouvez relancer un appel à tout moment.',
      micDenied: 'Le micro est bloqué. Autorisez-le dans les réglages du site de votre navigateur, puis réessayez.',
      noSupport: 'Votre navigateur ne permet pas l’appel vocal. Essayez avec Chrome, Edge, Firefox ou Safari à jour.',
      busy: 'L’assistant est très demandé en ce moment. Réessayez dans quelques minutes ou',
      limit: 'Vous avez atteint le nombre d’appels de démonstration pour aujourd’hui. Pour aller plus loin,',
      failed: 'La connexion a échoué. Réessayez ou',
      contact: 'écrivez-nous',
      contactHref: '/contact.html',
      start: 'Démarrer l’appel',
      retry: 'Relancer un appel',
      end: 'Raccrocher',
      close: 'Fermer l’assistant vocal',
      notice: 'L’appel est enregistré et transcrit pour traiter votre demande (voix : ElevenLabs, réponses : Anthropic). Ne communiquez pas de données sensibles.',
      privacy: 'Confidentialité',
      privacyHref: '/politique-de-confidentialite.html'
    },
    en: {
      eyebrow: 'TheCallAgent · Voice assistant',
      greeting: 'Hello, I’m TheCallAgent’s AI assistant. This call is recorded and transcribed. How can I help you?',
      title: 'Talk to our assistant',
      ready: 'Ready. When you click “Start the call”, your browser will ask for microphone access.',
      mic: 'Allow the microphone in your browser prompt…',
      connecting: 'Connecting to the assistant…',
      live: 'Live. Speak normally, the assistant is listening.',
      ended: 'Call ended. Thank you! You can start another call at any time.',
      micDenied: 'The microphone is blocked. Allow it in your browser’s site settings, then try again.',
      noSupport: 'Your browser does not support voice calls. Try an up-to-date Chrome, Edge, Firefox or Safari.',
      busy: 'The assistant is very busy right now. Try again in a few minutes or',
      limit: 'You have reached today’s limit of demo calls. To go further,',
      failed: 'The connection failed. Try again or',
      contact: 'write to us',
      contactHref: '/en/contact.html',
      start: 'Start the call',
      retry: 'Call again',
      end: 'Hang up',
      close: 'Close the voice assistant',
      notice: 'The call is recorded and transcribed to handle your request (voice: ElevenLabs, answers: Anthropic). Please do not share sensitive data.',
      privacy: 'Privacy',
      privacyHref: '/en/privacy-policy.html'
    },
    zh: {
      eyebrow: 'TheCallAgent · 语音助手',
      greeting: '您好，我是 TheCallAgent 的 AI 助手。本次通话将被录音并转写。请问有什么可以帮您？',
      title: '与我们的助手通话',
      ready: '准备就绪。点击“开始通话”后，浏览器会请求使用麦克风。',
      mic: '请在浏览器弹窗中允许使用麦克风…',
      connecting: '正在连接助手…',
      live: '通话中。请正常说话，助手正在聆听。',
      ended: '通话已结束。谢谢！您可以随时再次发起通话。',
      micDenied: '麦克风已被阻止。请在浏览器的网站设置中允许后重试。',
      noSupport: '您的浏览器不支持语音通话。请使用最新版 Chrome、Edge、Firefox 或 Safari。',
      busy: '助手当前繁忙。请几分钟后重试，或',
      limit: '您今天的演示通话次数已用完。如需进一步了解，请',
      failed: '连接失败。请重试，或',
      contact: '给我们留言',
      contactHref: '/zh/contact.html',
      start: '开始通话',
      retry: '再次通话',
      end: '挂断',
      close: '关闭语音助手',
      notice: '通话将被录音并转写，用于处理您的请求（语音：ElevenLabs，回复：Anthropic）。请勿提供敏感信息。',
      privacy: '隐私',
      privacyHref: '/zh/privacy-policy.html'
    }
  };

  var RING = 72;                          // barres du spectrogramme circulaire
  var LOGO = '/images/logo-trim.png';
  var CONNECT_TIMEOUT = 40000;

  function css() {
    return '' +
      '.tcv{--ink:#111;--paper:#fffdf7;--muted:#55605a;--accent:#FFE000;position:fixed;right:18px;bottom:18px;z-index:9001;' +
      'width:min(360px,calc(100vw - 20px));max-height:calc(100vh - 36px);overflow:auto;box-sizing:border-box;background:var(--paper);color:var(--ink);' +
      'border:2px solid var(--ink);border-radius:18px;padding:22px;box-shadow:0 14px 40px rgba(0,0,0,.22);font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left}' +
      '.tcv *{box-sizing:border-box}' +
      '.tcv .tcv-eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:0 0 10px;padding-right:34px}' +
      '.tcv h2{font:650 clamp(22px,6vw,27px)/1.16 system-ui,-apple-system,"Segoe UI",sans-serif;margin:0;color:var(--ink);text-transform:none;letter-spacing:0}' +
      '.tcv .tcv-x{position:absolute;top:12px;right:12px;width:36px;height:36px;min-height:0;padding:0;border:0;border-radius:50%;background:transparent;color:var(--ink);font-size:22px;line-height:1;cursor:pointer}' +
      '.tcv .tcv-x:hover{background:#0000000f}' +
      '.tcv .tcv-visual{position:relative;display:grid;place-items:center;height:236px;margin:16px 0 12px;border-radius:14px;overflow:hidden;' +
      'background:radial-gradient(circle at 50% 50%,#2c2a10 0,#131518 58%,#0b0c0e 100%);box-shadow:inset 0 0 0 1px #ffffff1f}' +
      '.tcv .tcv-ring{position:absolute;inset:0;width:100%;height:100%}' +
      '.tcv .tcv-core{position:relative;display:grid;place-items:center;width:100px;height:100px;border-radius:50%;background:#fff;' +
      'box-shadow:0 0 0 3px #FFE000,0 0 0 9px #ffe00022,0 10px 30px #0009}' +
      '.tcv .tcv-core img{width:76px;height:auto;display:block}' +
      '.tcv .tcv-status{min-height:48px;margin:12px 0;color:var(--muted);overflow-wrap:anywhere}' +
      '.tcv .tcv-status a,.tcv small a{color:inherit;text-decoration:underline}' +
      '.tcv .tcv-actions{display:flex;gap:8px;flex-wrap:wrap}' +
      '.tcv .tcv-actions button{flex:1;min-height:48px;border:2px solid var(--ink);border-radius:10px;cursor:pointer;padding:11px 14px;font-family:inherit;font-size:15px;font-weight:600;line-height:1.2}' +
      '.tcv .tcv-start{background:var(--accent);color:var(--ink)}' +
      '.tcv .tcv-end{background:#f0e6dd;color:#713e30;border-color:#713e30}' +
      '.tcv .tcv-actions button:disabled{opacity:.55;cursor:progress}' +
      '.tcv button:focus-visible,.tcv a:focus-visible{outline:3px solid #b06142;outline-offset:3px}' +
      '.tcv small{display:block;color:var(--muted);font-size:11.5px;line-height:1.45;margin-top:16px}' +
      '.tcv[hidden],.tcv [hidden]{display:none!important}' +
      '@media(max-width:600px){.tcv{right:10px;left:10px;bottom:10px;width:auto}}';
  }

  /* Spectrogramme circulaire : jaune quand l'assistant parle, blanc quand le
     visiteur parle. Aucun signal fictif au repos. */
  function makeRing(canvas) {
    var g = canvas.getContext('2d');
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var level = new Float32Array(RING);
    var bot = null, user = null, ctx = null, raf = 0;
    var botData = null, userData = null, output = null;
    var inputs = new Map();

    function analyser(kind, stream) {
      var a = ctx.createAnalyser();
      a.fftSize = 256;
      a.smoothingTimeConstant = 0.72;
      a.minDecibels = -72;   // le bruit de pièce reste sous le seuil
      a.maxDecibels = -22;
      var prior = inputs.get(kind);
      if (prior) prior.disconnect();
      var source = ctx.createMediaStreamSource(stream);
      source.connect(a);
      inputs.set(kind, source);
      return a;
    }
    function band(data, i) {
      // demi-anneau en miroir : basses en haut, aigus en bas
      var half = RING / 2;
      var k = i < half ? i : RING - 1 - i;
      var bin = 2 + Math.floor(Math.pow(k / half, 1.6) * 44);
      return Math.max(0, (data[bin] / 255 - 0.12) / 0.88);
    }
    function draw() {
      var dpr = window.devicePixelRatio || 1;
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      var cx = w / 2, cy = h / 2, r0 = 60;
      if (bot) {
        if (output && (output.paused || output.muted || !output.volume)) botData.fill(0);
        else bot.getByteFrequencyData(botData);
      }
      if (user) user.getByteFrequencyData(userData);
      for (var i = 0; i < RING; i++) {
        var b = bot ? band(botData, i) : 0;
        var u = user ? band(userData, i) * 0.9 : 0;
        if (u < 0.1) u = 0;                // porte de bruit côté micro
        var target = reduce ? 0 : Math.max(b > 0.04 ? b : 0, u);
        level[i] = target ? level[i] + (target - level[i]) * 0.55 : 0;
        var len = 4 + level[i] * 39;
        var ang = (i / RING) * Math.PI * 2 - Math.PI / 2;
        var cos = Math.cos(ang), sin = Math.sin(ang);
        g.strokeStyle = u > b + 0.05 ?'rgba(255,255,255,' + (0.55 + level[i] * 0.45) + ')' : 'rgba(255,224,0,' + (0.45 + level[i] * 0.55) + ')';
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx + cos * r0, cy + sin * r0);
        g.lineTo(cx + cos * (r0 + len), cy + sin * (r0 + len));
        g.stroke();
      }
      raf = !reduce && (user || bot) ? requestAnimationFrame(draw) : 0;
    }

    return {
      start: function () { if (!raf) raf = requestAnimationFrame(draw); },
      stop: function () { cancelAnimationFrame(raf); raf = 0; },
      // Appelé au clic (geste utilisateur), avant la demande de micro.
      prepare: function () {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC || ctx) return;
        try { ctx = new AC(); if (ctx.state === 'suspended') ctx.resume().catch(function () {}); } catch (_) { ctx = null; }
      },
      listen: function (kind, stream, audio) {
        if (!ctx || !stream) return;
        try {
          if (ctx.state === 'suspended') ctx.resume().catch(function () {});
          var a = analyser(kind, stream);
          if (kind === 'bot') output = audio;
          if (!raf) raf = requestAnimationFrame(draw);
          var buf = new Uint8Array(a.frequencyBinCount);
          if (kind === 'bot') { bot = a; botData = buf; } else { user = a; userData = buf; }
        } catch (_) { /* visuel seulement */ }
      },
      mute: function () {
        inputs.forEach(function (source) { source.disconnect(); });
        inputs.clear();
        if (ctx) ctx.close().catch(function () {});
        bot = null; user = null; ctx = null; output = null;
        level.fill(0);
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(draw);
      }
    };
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text) n.textContent = text;
    return n;
  }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'pc-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
  }

  var panel = null;
  var call = null;
  var returnFocus = null;
  var ring = null;

  function open(opts) {
    var t = COPY[opts.lang] || COPY.fr;
    returnFocus = opts.returnFocus || document.activeElement;
    if (panel) {
      panel.hidden = false;
      ring.start();
      panel.querySelector('.tcv-actions button:not([hidden])').focus();
      return;
    }

    var style = el('style');
    style.textContent = css();
    document.head.appendChild(style);

    panel = el('section', { class: 'tcv', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'tcv-title', 'data-state': 'idle' });
    panel.appendChild(el('p', { class: 'tcv-eyebrow' }, t.eyebrow));
    panel.appendChild(el('h2', { id: 'tcv-title' }, t.title));
    var close = el('button', { type: 'button', class: 'tcv-x', 'aria-label': t.close }, '×');
    panel.appendChild(close);
    var visual = el('div', { class: 'tcv-visual', 'aria-hidden': 'true' });
    var canvas = el('canvas', { class: 'tcv-ring' });
    var core = el('span', { class: 'tcv-core' });
    var mark = el('img', { src: LOGO, alt: '', width: '76', height: '32', decoding: 'async' });
    mark.addEventListener('error', function () { core.textContent = 'TCA'; });
    core.appendChild(mark);
    visual.appendChild(canvas);
    visual.appendChild(core);
    panel.appendChild(visual);
    var status = el('p', { class: 'tcv-status', role: 'status', 'aria-live': 'polite' }, t.ready);
    panel.appendChild(status);
    var actions = el('div', { class: 'tcv-actions' });
    var start = el('button', { type: 'button', class: 'tcv-start' }, t.start);
    var end = el('button', { type: 'button', class: 'tcv-end', hidden: '' }, t.end);
    actions.appendChild(start);
    actions.appendChild(end);
    panel.appendChild(actions);
    var small = el('small', null, t.notice + ' ');
    small.appendChild(el('a', { href: t.privacyHref }, t.privacy));
    panel.appendChild(small);
    document.body.appendChild(panel);
    ring = makeRing(canvas);
    ring.start();

    function setState(state, message, withContact) {
      panel.setAttribute('data-state', state);
      status.textContent = message + (withContact ? ' ' : '');
      if (withContact) {
        status.appendChild(el('a', { href: t.contactHref }, t.contact));
        status.appendChild(document.createTextNode('.'));
      }
      var active = state === 'mic' || state === 'connecting' || state === 'live';
      start.hidden = active;
      end.hidden = !active;
      start.disabled = false;
      if (state === 'ended' || state === 'error') start.textContent = t.retry;
    }

    function hide() {
      if (call) call.end();
      ring.stop();
      panel.hidden = true;
      if (returnFocus && returnFocus.focus) returnFocus.focus();
    }

    start.addEventListener('click', function () {
      if (call) return;
      if (!window.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.WebSocket) {
        setState('error', t.noSupport);
        return;
      }
      setState('mic', t.mic);
      end.focus();
      ring.prepare();
      ring.start();
      call = startCall(opts, {
        media: function (kind, stream, audio) { ring.listen(kind, stream, audio); },
        connecting: function () { setState('connecting', t.connecting); },
        live: function () { setState('live', t.live); },
        ended: function () { call = null; ring.mute(); setState('ended', t.ended); start.focus(); },
        failed: function (reason) {
          call = null;
          ring.mute();
          if (reason === 'mic') setState('error', t.micDenied);
          else if (reason === 'busy') setState('error', t.busy, true);
          else if (reason === 'limit') setState('error', t.limit, true);
          else setState('error', t.failed, true);
          start.focus();
        }
      });
    });
    end.addEventListener('click', function () { if (call) call.end(); });
    close.addEventListener('click', hide);
    panel.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    start.focus();
  }

  /* Un appel = une session Dograh, une connexion WebRTC, un WebSocket. */
  function startCall(opts, hooks) {
    var base = opts.base.replace(/\/$/, '');
    var stopped = false, connected = false, offerSent = false, done = false;
    var stream = null, ws = null, pc = null;
    var pending = [];
    var remote = []; // candidats du serveur reçus avant sa réponse
    var pcId = uuid();
    var audio = el('audio', { autoplay: '', playsinline: '' });
    var timer = null;

    function cleanup() {
      stopped = true;
      clearTimeout(timer);
      try { if (ws && ws.readyState <= 1) ws.close(1000); } catch (_) { /* déjà fermé */ }
      try { if (pc) pc.close(); } catch (_) { /* déjà fermé */ }
      if (stream) stream.getTracks().forEach(function (tr) { tr.stop(); });
      audio.pause();
      audio.srcObject = null;
    }
    function finish() {
      if (done) return;
      done = true;
      cleanup();
      hooks.ended();
    }
    function fail(reason) {
      if (done) return;
      done = true;
      cleanup();
      hooks.failed(reason);
    }
    function sendIce(c) {
      if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'ice-candidate', payload: { pc_id: pcId, candidate: c } }));
    }

    (async function () {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
      } catch (_) { return fail('mic'); }
      if (stopped) return cleanup();
      hooks.media('user', stream);
      hooks.connecting();
      timer = setTimeout(function () { fail('timeout'); }, CONNECT_TIMEOUT);

      var init = await fetch(base + '/api/v1/public/embed/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: opts.token,
          context_variables: {
            site_language: opts.languageName,
            page_url: location.href.split('#')[0],
            // Accueil lu tel quel dans la langue de la page (sans appel au LLM).
            greeting_override: { type: 'text', text: (COPY[opts.lang] || COPY.fr).greeting }
          }
        })
      });
      // 429 : limite d’appels par appareil (côté serveur) ; 403 : quota global du jeton.
      if (init.status === 429) return fail('limit');
      if (init.status === 403) return fail('busy');
      if (!init.ok) throw new Error('init ' + init.status);
      var session = await init.json();
      if (stopped) return;
      var sid = encodeURIComponent(session.session_token);
      var config = session.config || {};

      var iceServers = [];
      var turn = await fetch(base + '/api/v1/public/embed/turn-credentials/' + sid).catch(function () { return null; });
      if (turn && turn.ok) {
        var cred = await turn.json();
        iceServers.push({ urls: cred.uris, username: cred.username, credential: cred.password });
      }
      if (stopped) return;

      pc = new RTCPeerConnection({
        iceServers: iceServers,
        iceTransportPolicy: config.force_turn_relay && iceServers.length ? 'relay' : 'all'
      });
      stream.getAudioTracks().forEach(function (tr) { pc.addTrack(tr, stream); });
      // Canal de données attendu par le serveur : sans lui, il patiente 10 s avant l'accueil.
      pc.createDataChannel('chat', { ordered: true });
      pc.ontrack = function (e) {
        audio.srcObject = e.streams[0] || new MediaStream([e.track]);
        hooks.media('bot', audio.srcObject, audio);
        var p = audio.play();
        if (p && p.catch) p.catch(function () { /* lecture bloquée par le navigateur */ });
      };
      pc.onconnectionstatechange = function () {
        if (pc.connectionState === 'connected' && !connected) {
          connected = true;
          clearTimeout(timer);
          hooks.live();
        } else if (pc.connectionState === 'failed') {
          fail('ice');
        }
      };
      pc.onicecandidate = function (e) {
        var c = e.candidate ? e.candidate.toJSON() : null;
        if (offerSent) sendIce(c); else pending.push(c);
      };

      ws = new WebSocket(base.replace(/^http/, 'ws') + '/api/v1/ws/public/signaling/' + sid);
      ws.onopen = async function () {
        try {
          var offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          if (stopped) return;
          ws.send(JSON.stringify({ type: 'offer', payload: { pc_id: pcId, type: 'offer', sdp: offer.sdp } }));
          offerSent = true;
          pending.splice(0).forEach(sendIce);
        } catch (_) { fail('offer'); }
      };
      ws.onmessage = async function (e) {
        if (stopped || typeof e.data !== 'string') return;
        var msg;
        try { msg = JSON.parse(e.data); } catch (_) { return; }
        var p = msg.payload || {};
        try {
          if (msg.type === 'answer' && (!p.pc_id || p.pc_id === pcId)) {
            await pc.setRemoteDescription({ type: 'answer', sdp: p.sdp });
            var queued = remote.splice(0);
            for (var i = 0; i < queued.length; i++) await pc.addIceCandidate(queued[i]);
          } else if (msg.type === 'ice-candidate' && p.candidate) {
            // Un candidat peut arriver avant la réponse : on le garde jusque-là.
            if (pc.remoteDescription) await pc.addIceCandidate(p.candidate);
            else remote.push(p.candidate);
          } else if (msg.type === 'call-ended') {
            finish();
          } else if (msg.type === 'error') {
            var m = String(p.message || '').toLowerCase();
            fail(m.indexOf('concurren') >= 0 || m.indexOf('limit') >= 0 ? 'busy' : 'signaling');
          }
        } catch (_) { fail('signaling'); }
      };
      ws.onerror = function () { fail('signaling'); };
      ws.onclose = function (e) {
        if (done) return;
        if (connected || e.code === 1000) finish(); else fail(e.code === 1008 ? 'busy' : 'signaling');
      };
    })().catch(function () { fail('init'); });

    return { end: finish };
  }

  window.TCAVoice = { open: open };
})();
