(function () {
  'use strict';
  if (window.coinsiemeMeasurement) return;
  var ID = 'G-YY3TEDJ68N', started = false;
  function consent() {
    try { return window._iub.cs.api.getPreferences().purposes['4'] === true; }
    catch (_) { return false; }
  }
  function safeUrl(value) {
    try {
      var u = new URL(value, location.href), clean = new URL(u.origin + u.pathname);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(function (key) {
        var value = u.searchParams.get(key);
        if (key !== 'utm_term' && value && /^[a-z0-9_-]{1,80}$/i.test(value)) clean.searchParams.set(key, value);
      });
      return clean.href;
    } catch (_) { return ''; }
  }
  function parameters() {
    return { page_location: safeUrl(location.href), page_referrer: document.referrer ? new URL(document.referrer).origin + '/' : '',
      page_kind: location.pathname.indexOf('/sportello/') === 0 ? 'sportello' : 'public' };
  }
  function send(name, values) {
    if (!consent() || !started || typeof window.gtag !== 'function') return false;
    var safe = {};
    ['method','content_type','item_id','file_extension','contact_position','email_type'].forEach(function (key) {
      var value = values && values[key];
      if (typeof value === 'string' && /^[a-z0-9_-]{1,120}$/i.test(value)) safe[key] = value;
    });
    window.gtag('event', name, Object.assign(safe, parameters()));
    return true;
  }
  function start() {
    if (started || !consent()) return false;
    started = true;
    window['ga-disable-' + ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('js', new Date());
    var config = Object.assign({ send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }, parameters());
    if (new URL(location.href).searchParams.get('coinsieme_debug') === '1') config.debug_mode = true;
    window.gtag('config', ID, config);
    window.gtag('event', 'page_view', parameters());
    var tag = document.createElement('script');
    tag.async = true; tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    document.head.appendChild(tag);
    var cfg = window._iub.csConfiguration, previous = cfg.callback && cfg.callback.onPreferenceExpressedOrNotNeeded;
    cfg.callback = cfg.callback || {};
    cfg.callback.onPreferenceExpressedOrNotNeeded = function () {
      if (previous) previous.apply(this, arguments);
      window['ga-disable-' + ID] = !consent();
    };
    return true;
  }
  document.addEventListener('click', function (event) {
    var a = event.target.closest && event.target.closest('a[href]');
    if (!a) return;
    var href = a.getAttribute('href'), name, extra = {};
    if (/^mailto:segreteria@coinsieme\.it(?:\?|$)/i.test(href)) name = 'contact_email_segreteria';
    else if (/^mailto:[^?\s]+@/i.test(href)) { name = 'contact_email'; extra.email_type = /^mailto:coinonlus@pec\.it(?:\?|$)/i.test(href) ? 'pec' : 'other'; }
    else if (/^tel:/i.test(href) && !/^(?:112|113|115|118|800440022)$/.test(href.slice(4).replace(/\D/g, ''))) name = 'contact_phone';
    else {
      try {
        var u = new URL(href, location.href);
        if (location.pathname.indexOf('/sportello/') === 0 &&
          ((u.hostname === 'wa.me' && u.pathname.replace(/\D/g, '') === '393757869684') ||
           (u.hostname === 'api.whatsapp.com' && u.searchParams.get('phone') === '393757869684'))) name = 'contact_whatsapp_sportello';
      } catch (_) {}
    }
    if (name) { extra.contact_position = a.closest('.unico-whatsapp') ? 'sticky' : 'content'; send(name, extra); }
  });
  window.coinsiemeMeasurement = { consent: consent, start: start, send: send, safeUrl: safeUrl };
})();
