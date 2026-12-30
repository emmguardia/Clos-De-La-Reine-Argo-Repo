/**
 * Exécuté après `vite build` : écrit un HTML par page publique, avec SES balises
 * (titre, description, canonical, Open Graph), au lieu du même index.html partout.
 *
 * Sans ça, le HTML brut de toutes les pages était identique : Google voyait des
 * doublons et les aperçus de liens affichaient toujours l'accueil.
 *
 * Écrit aussi :
 *  - private.html : pages de compte et d'administration, en noindex. Elles ne
 *    sont PAS bloquées dans robots.txt : Google doit pouvoir lire le noindex.
 *  - 404.html : servie par nginx avec un vrai statut 404.
 *
 * Source des pages : src/config/seo-routes.json.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const START = '<!--SEO:START-->';
const END = '<!--SEO:END-->';

const { siteUrl, siteName, ogImage, routes, dynamic = {} } = JSON.parse(
  await readFile(join(ROOT, 'src/config/seo-routes.json'), 'utf8')
);
const template = await readFile(join(DIST, 'index.html'), 'utf8');
const start = template.indexOf(START);
const end = template.indexOf(END);
if (start === -1 || end === -1) throw new Error(`Marqueurs ${START} / ${END} introuvables dans index.html`);

const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function page({ title, description, url, noindex }) {
  const tags = [
    `<title>${esc(title)}</title>`,
    description && `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}" />`,
    url && `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="fr_FR" />`,
    `<meta property="og:site_name" content="${esc(siteName)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    description && `<meta property="og:description" content="${esc(description)}" />`,
    url && `<meta property="og:url" content="${esc(url)}" />`,
    ogImage && `<meta property="og:image" content="${esc(ogImage)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`
  ].filter(Boolean).map((t) => `    ${t.replace(/^<(\w+)/, '<$1 data-seo-static')}`);
  return `${template.slice(0, start)}\n${tags.join('\n')}\n${template.slice(end + END.length)}`;
}

for (const [path, seo] of Object.entries(routes)) {
  const dir = path === '/' ? DIST : join(DIST, path.slice(1));
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), page({ ...seo, url: `${siteUrl}${path}` }));
}
// Fiches (?id=…) : une seule coquille pour toutes, donc pas de canonical, chaque
// adresse compte pour elle-même ; le titre est posé par la page.
for (const [path, seo] of Object.entries(dynamic)) {
  await mkdir(join(DIST, path.slice(1)), { recursive: true });
  await writeFile(join(DIST, path.slice(1), 'index.html'), page(seo));
}
await writeFile(join(DIST, 'private.html'), page({ title: siteName, noindex: true }));
await writeFile(join(DIST, '404.html'), page({ title: `Page introuvable | ${siteName}`, noindex: true }));

console.log(`SEO : ${Object.keys(routes).length} pages, private.html et 404.html écrits.`);
