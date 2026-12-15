// Fecha y hora: 2026-12-14 23:55:00-04:00 (America/Caracas)
// Script Embebible Oficial AIPosts Multi-Dominio (detecta window.location.hostname automáticamente y enruta al bot del dominio en botdpanasoft)
(function () {
  if (typeof window === 'undefined' || window.__AIPOSTS_WIDGET_LOADED__) return;
  window.__AIPOSTS_WIDGET_LOADED__ = true;

  var scriptEl = document.currentScript || document.querySelector('script[data-widget-id]');
  var widgetId = (scriptEl && scriptEl.getAttribute('data-widget-id')) || 'wgt_auto_domain';
  var mode = (scriptEl && scriptEl.getAttribute('data-mode')) || 'hybrid_chat_and_channels';
  var systemHint = (scriptEl && scriptEl.getAttribute('data-system')) || '';
  var apiBase =
    (scriptEl && scriptEl.getAttribute('data-api-url')) || 'https://botdpanasoft.dpana.workers.dev';
  var hostname = (window.location && window.location.hostname) || '';
  var storageKey = 'aiposts_wgt_sid_' + hostname.replace(/[^a-z0-9]/gi, '_');

  var sessionId = '';
  try {
    sessionId = window.localStorage.getItem(storageKey) || '';
    if (!sessionId) {
      sessionId = 'web_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      window.localStorage.setItem(storageKey, sessionId);
    }
  } catch (e) {
    sessionId = 'web_' + Date.now().toString(36);
  }

  var host = document.createElement('div');
  host.id = 'aiposts-web-widget-host';
  document.body.appendChild(host);

  var shadow = host.attachShadow ? host.attachShadow({ mode: 'open' }) : host;

  var style = document.createElement('style');
  style.textContent = [
    '.aip-wrap{position:fixed;bottom:20px;right:20px;z-index:2147483000;font-family:system-ui,-apple-system,sans-serif;}',
    '.aip-btn{background:#7C3AED;color:#fff;border:none;border-radius:999px;padding:12px 18px;font-weight:700;font-size:13px;cursor:pointer;box-shadow:0 10px 25px rgba(124,58,237,.35);display:flex;align-items:center;gap:8px;}',
    '.aip-panel{width:340px;max-width:calc(100vw - 32px);background:#1D1F2A;color:#F8FAFC;border:1px solid #2D3142;border-radius:18px;box-shadow:0 18px 40px rgba(0,0,0,.45);margin-bottom:12px;overflow:hidden;display:none;}',
    '.aip-panel.open{display:block;}',
    '.aip-head{background:#7C3AED;color:#fff;padding:12px 14px;font-weight:700;font-size:13px;display:flex;justify-content:space-between;align-items:center;}',
    '.aip-body{padding:12px;font-size:12px;max-height:330px;overflow-y:auto;display:flex;flex-direction:column;gap:8px;}',
    '.aip-msg{background:#262938;padding:9px 11px;border-radius:12px;line-height:1.45;white-space:pre-wrap;}',
    '.aip-msg.user{background:#A78BFA;color:#14151C;align-self:flex-end;font-weight:600;}',
    '.aip-channels{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}',
    '.aip-ch{background:#2A2145;color:#DDD6FE;text-decoration:none;text-align:center;padding:7px 4px;border-radius:9px;font-weight:700;font-size:11px;}',
    '.aip-foot{display:flex;gap:6px;padding:10px;border-top:1px solid #2D3142;background:#14151C;}',
    '.aip-in{flex:1;background:#1D1F2A;border:1px solid #2D3142;color:#fff;border-radius:10px;padding:8px 10px;font-size:12px;outline:none;}',
    '.aip-send{background:#B4F82A;color:#0F172A;border:none;border-radius:10px;padding:8px 12px;font-weight:700;font-size:12px;cursor:pointer;}',
  ].join('');
  shadow.appendChild(style);

  var waRef = systemHint ? ' [REF:' + systemHint + ']' : hostname ? ' desde ' + hostname : '';
  var waUrl =
    'https://wa.me/584147462136?text=' + encodeURIComponent('Hola, escribo' + waRef + ' y necesito información.');

  var wrap = document.createElement('div');
  wrap.className = 'aip-wrap';
  wrap.innerHTML = [
    '<div class="aip-panel" id="aip-panel">',
    '  <div class="aip-head"><span id="aip-title">Atención en línea 24/7</span><span id="aip-badge" style="font-size:11px;opacity:.9">AIPosts Bot</span></div>',
    '  <div class="aip-body" id="aip-body">',
    '    <div class="aip-msg">¡Hola! Soy tu asistente inteligente. Escribe tu consulta y te atenderemos al instante.</div>',
    mode !== 'chat_only'
      ? '    <div class="aip-channels">' +
        '      <a class="aip-ch" href="' + waUrl + '" target="_blank" rel="noreferrer">WhatsApp</a>' +
        '      <a class="aip-ch" href="https://ig.me/m/dpanasoftve" target="_blank" rel="noreferrer">Instagram</a>' +
        '      <a class="aip-ch" href="https://www.dpana.com.ve" target="_blank" rel="noreferrer">Web</a>' +
        '    </div>'
      : '',
    '  </div>',
    mode !== 'channels_only'
      ? '  <form class="aip-foot" id="aip-form"><input class="aip-in" id="aip-in" placeholder="Escribe tu consulta aquí..." /><button class="aip-send" type="submit">Enviar</button></form>'
      : '',
    '</div>',
    '<button class="aip-btn" id="aip-toggle">💬 ¿Te ayudamos?</button>',
  ].join('');
  shadow.appendChild(wrap);

  var panel = shadow.getElementById('aip-panel');
  var toggle = shadow.getElementById('aip-toggle');
  var form = shadow.getElementById('aip-form');
  var input = shadow.getElementById('aip-in');
  var body = shadow.getElementById('aip-body');
  var badge = shadow.getElementById('aip-badge');

  toggle.addEventListener('click', function () {
    panel.classList.toggle('open');
  });

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = (input.value || '').trim();
      if (!text) return;
      input.value = '';

      var uDiv = document.createElement('div');
      uDiv.className = 'aip-msg user';
      uDiv.textContent = text;
      body.appendChild(uDiv);
      body.scrollTop = body.scrollHeight;

      fetch(apiBase.replace(/\/$/, '') + '/api/widget/' + encodeURIComponent(widgetId) + '/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: sessionId,
          text: text,
          hostname: hostname,
          pageUrl: window.location ? window.location.href : '',
          systemHint: systemHint || undefined,
        }),
      })
        .then(function (r) {
          return r.json();
        })
        .then(function (data) {
          if (data && data.botName && badge) {
            badge.textContent = data.botName;
          }
          var msgs = Array.isArray(data && data.messages) ? data.messages : [];
          var replyText =
            (msgs[0] && msgs[0].text) ||
            '¡Gracias por escribir! Un asesor de dPana Soft te responderá enseguida.';
          var bDiv = document.createElement('div');
          bDiv.className = 'aip-msg';
          bDiv.textContent = replyText;
          body.appendChild(bDiv);
          body.scrollTop = body.scrollHeight;
        })
        .catch(function () {
          var bDiv = document.createElement('div');
          bDiv.className = 'aip-msg';
          bDiv.textContent =
            'En este momento no pudimos conectar con el asistente. Toca WhatsApp arriba para atención inmediata (+58 416-6278467).';
          body.appendChild(bDiv);
          body.scrollTop = body.scrollHeight;
        });
    });
  }
})();
