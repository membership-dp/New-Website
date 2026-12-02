// Analytics.jsx — one place for every measurement script on the site.
//
// WHY THIS EXISTS AT ALL: the site is a single-page app with ONE real URL, so
// out of the box GA4 would record every visit as "/" and you could never tell
// whether anyone reached Membership. This module fires a *virtual* page_view
// whenever the React route changes, so Golf, Instruction and Membership report
// as separate pages without the site needing real per-page URLs.
//
// TO TURN GA4 ON: paste the Measurement ID below and rebuild. Nothing else.
// While it is empty no Google script loads and no Google cookie is set.
const GA4_MEASUREMENT_ID = 'G-00CRXYH6B8';

// Paths and titles now come from components/Routes.jsx — the same table the
// router and the <head> updates use, so analytics can never drift from the
// actual URLs. Routes.js loads before this file (see index.html).
const DPAnalytics = {
  ready: false,
  // Loads gtag.js once. Safe to call repeatedly; no-ops without an ID.
  init() {
    if (this.ready || !GA4_MEASUREMENT_ID) return;
    try {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag('js', new Date());
      // send_page_view:false — we send our own virtual page_views on route
      // change, otherwise every visit double-counts as "/" on load.
      window.gtag('config', GA4_MEASUREMENT_ID, {
        send_page_view: false
      });
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_MEASUREMENT_ID}`;
      document.head.appendChild(s);
      this.ready = true;
    } catch (e) {/* never let measurement break the site */}
  },
  page(route) {
    if (!GA4_MEASUREMENT_ID) return;
    this.init();
    // The invitation splash sits at "/" in front of Home but is not Home. It
    // reports under its own title so Home counts only people who entered, and
    // gate views vs. enter_site shows how many leave at the gate.
    const meta = route === 'splash' ? {
      path: '/',
      title: "Invitation Gate | Dutchman's Pipe Club"
    } : (window.DP_ROUTES || []).find(r => r.id === route);
    const path = meta ? meta.path : `/${route}`;
    const title = meta ? meta.title : route;
    try {
      window.gtag('event', 'page_view', {
        page_title: title,
        page_path: path,
        // Keep the query string: GA4 reads gclid / utm_* from page_location,
        // and without it every Google Ads click and tagged link was being
        // counted as an organic or direct visit (found 2026-12-02).
        page_location: window.location.origin + path + window.location.search
      });
    } catch (e) {}
  },
  // Phone and email taps are the other two real conversions on this site, and
  // GA4 cannot see them on its own: Enhanced Measurement's "outbound clicks"
  // only covers http(s) links, so tel: and mailto: are invisible to it.
  //
  // One delegated listener in the capture phase rather than handlers on each
  // anchor — it covers the four links that exist today (footer phone + email,
  // the Guests page phone, the inquiry form's error fallback) and anything
  // added later, with no component changes.
  trackContactLinks() {
    if (this._linksBound) return;
    this._linksBound = true;
    document.addEventListener('click', e => {
      const el = e.target;
      if (!el || !el.closest) return;
      const a = el.closest('a[href^="tel:"], a[href^="mailto:"]');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.slice(0, 4) === 'tel:') this.event('phone_click', {
        link_url: href
      });else this.event('membership_email_click', {
        link_url: href
      });
    }, true);
  },
  event(name, params) {
    if (!GA4_MEASUREMENT_ID) return;
    this.init();
    try {
      window.gtag('event', name, params || {});
    } catch (e) {}
  }
};
window.DPAnalytics = DPAnalytics;
