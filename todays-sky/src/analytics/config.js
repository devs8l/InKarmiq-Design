// Public Convex addresses, baked in at build time. `npx convex dev` writes them to .env.local, and
// `npx convex deploy --cmd 'npm run build'` (the Vercel build) sets VITE_CONVEX_URL for the build.
// Both addresses are public: the site can only add anonymous events, and only admins can read them.
const trim = (value) => String(value || '').trim().replace(/\/+$/, '');

// HTTP endpoints (like /track) live on the deployment's .convex.site address, next to its .convex.cloud one.
export function siteUrlFor(cloudUrl) {
  return /\.convex\.cloud$/.test(cloudUrl) ? cloudUrl.replace(/\.convex\.cloud$/, '.convex.site') : '';
}

export function convexConfig(env = import.meta.env ?? {}) {
  const url = trim(env.VITE_CONVEX_URL);
  return { url, siteUrl: trim(env.VITE_CONVEX_SITE_URL) || siteUrlFor(url) };
}
