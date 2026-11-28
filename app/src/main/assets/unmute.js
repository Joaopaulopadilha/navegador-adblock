(function () {
  'use strict';
  if (window.__nvUnmuteInit) return;
  window.__nvUnmuteInit = true;

  // Depois que a pessoa liga o som, os próximos vídeos desta página (ex.: as prévias que tocam ao rolar a lista)
  // também tocam com som, até ela silenciar um vídeo pelo botão de som.
  var wantSound = false;
  var lastTap = 0;
  document.addEventListener('click', function () { lastTap = Date.now(); }, true);

  /** Tira do mudo um vídeo ou áudio, avisando também o player do YouTube a que ele pertence. */
  function unmuteOne(v) {
    try {
      var p = v.closest ? v.closest('.html5-video-player') : null;
      if (p) {
        if (p.classList.contains('ad-showing')) return; // anúncio continua sem som
        try { if (p.isMuted && p.isMuted() && p.unMute) p.unMute(); } catch (e) {}
        try { if (p.getVolume && p.getVolume() === 0 && p.setVolume) p.setVolume(100); } catch (e) {}
      }
      if (v.muted) v.muted = false;
      if (v.volume === 0) v.volume = 1;
    } catch (e) {}
  }

  // Tira do mudo o que estiver tocando nesta página (o app chama isso quando o botão de volume + é apertado).
  function unmute() {
    wantSound = true;
    try {
      var els = document.querySelectorAll('video,audio');
      for (var i = 0; i < els.length; i++) unmuteOne(els[i]);
      var b = document.querySelector('.ytp-unmute'); // aviso "toque para ativar o som"
      if (b && b.offsetParent !== null) { try { b.click(); } catch (e) {} }
    } catch (e) {}
  }
  window.__nvUnmute = unmute;

  function isMedia(el) { return el && (el.tagName === 'VIDEO' || el.tagName === 'AUDIO'); }

  /** Um vídeo começou (ou voltou a ficar) mudo e a pessoa quer som: liga. */
  function keepSound(v) {
    if (!wantSound || v.paused || !v.muted) return;
    // Limite por vídeo, para não ficar disputando com um site que insiste em silenciar.
    v.__nvTries = (v.__nvTries || 0) + 1;
    if (v.__nvTries > 6) return;
    unmuteOne(v);
  }

  document.addEventListener('loadstart', function (e) {
    if (isMedia(e.target)) { e.target.__nvTries = 0; e.target.__nvStart = 0; }
  }, true);

  document.addEventListener('playing', function (e) {
    var v = e.target;
    if (!isMedia(v)) return;
    if (!v.__nvStart) v.__nvStart = Date.now();
    // O site costuma silenciar logo depois de começar: confere agora e de novo em seguida.
    setTimeout(function () { keepSound(v); }, 60);
    setTimeout(function () { keepSound(v); }, 500);
  }, true);

  document.addEventListener('volumechange', function (e) {
    var v = e.target;
    if (!isMedia(v) || !v.muted) return;
    // Silenciado logo depois de um toque, num vídeo que já tocava há um tempo: foi a pessoa. Respeita.
    var now = Date.now();
    if (v.__nvStart && now - v.__nvStart > 1500 && now - lastTap < 700) {
      wantSound = false;
      return;
    }
    setTimeout(function () { keepSound(v); }, 60);
  }, true);

  // Canal com o app, para alcançar também os vídeos dentro de iframes (cada frame se apresenta uma vez).
  try {
    if (window.NvAudio) {
      window.NvAudio.onmessage = function (e) { if (e.data === 'unmute') unmute(); };
      window.NvAudio.postMessage('hi');
    }
  } catch (e) {}
})();
