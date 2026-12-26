// @ts-check
// The bar at the top, the same as on the rest of the site (index.html there): logo, links, sign in or the visitor's
// picture. Signing in and the account menu live on the home page, which opens them from the #signin and #account links.
// Accounts are read from this browser only (see identity.js in the site's folder).

const WORDS = Object.freeze({
  home: { en: 'Home', hi: 'होम' },
  sky: { en: "Today's sky", hi: 'आज का आकाश' },
  kundali: { en: 'My Kundali', hi: 'मेरी कुंडली' },
  blog: { en: 'Blog', hi: 'ब्लॉग' },
  signin: { en: 'Sign in', hi: 'साइन इन' },
  account: { en: 'My account', hi: 'मेरा अकाउंट' },
});

/** The signed-in account, or null. */
function account() {
  try {
    const saved = JSON.parse(localStorage.getItem('inkarmiq-accounts') ?? 'null');
    return (saved?.me && saved.accounts?.[saved.me]) || null;
  } catch {
    return null;
  }
}

function showAccount() {
  const me = account();
  document.documentElement.toggleAttribute('data-in', Boolean(me));
  const badge = document.getElementById('site-me');
  if (!badge) return;
  badge.replaceChildren();
  if (!me) return;
  if (me.photo) {
    const img = document.createElement('img');
    img.src = me.photo;
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    badge.append(img);
  } else {
    badge.textContent = [...(me.name || me.email || '?')][0].toUpperCase();
  }
}

/** @param {string} language */
export function setSiteBarLanguage(language) {
  const lang = language === 'hi' || language === 'mr' ? 'hi' : 'en';
  document.documentElement.lang = language;
  document.querySelectorAll('[data-site-word]').forEach((el) => {
    const word = WORDS[/** @type {HTMLElement} */ (el).dataset.siteWord ?? '']?.[lang];
    if (!word) return;
    if (el.id === 'site-me') el.setAttribute('aria-label', word);
    else el.textContent = word;
  });
}

export function setupSiteBar() {
  showAccount();
  window.addEventListener('storage', (e) => { if (e.key === 'inkarmiq-accounts') showAccount(); }); // signed in or out in another tab
  window.addEventListener('pageshow', showAccount);

  // phones: the links open as a menu
  const button = document.getElementById('site-menu');
  const links = document.getElementById('site-links');
  if (!button || !links) return;
  const isOpen = () => button.getAttribute('aria-expanded') === 'true';
  /** @param {boolean} open */
  const set = (open) => button.setAttribute('aria-expanded', String(open));
  button.addEventListener('click', () => { navigator.vibrate?.(10); set(!isOpen()); });
  document.addEventListener('pointerdown', (e) => {
    const at = /** @type {Node} */ (e.target);
    if (isOpen() && !links.contains(at) && !button.contains(at)) set(false);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) { set(false); button.focus(); } });
}
