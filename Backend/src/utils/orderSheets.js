/**
 * Fiches A4 d'une commande payée, en HTML autonome (styles et images inclus) :
 *  - fiche d'atelier : ce que Joanne imprime pour préparer la commande ;
 *  - mot du colis    : le récapitulatif au logo, sans prix, à glisser dans le colis.
 * Le même HTML sert au bouton « Imprimer » de l'admin et aux PDF envoyés par mail.
 */
import { readFileSync } from 'fs';

const LOGO = `data:image/webp;base64,${readFileSync(new URL('../assets/logo-nom.webp', import.meta.url)).toString('base64')}`;
const IMAGE_RE = /^data:image\/(?:jpe?g|png|webp);base64,[A-Za-z0-9+/=]+$/;
// Au-delà, les photos suivantes sont remplacées par un cadre vide : la fiche
// doit toujours pouvoir être envoyée au service PDF (limite 25 Mo).
const MAX_PHOTOS_LENGTH = 18 * 1024 * 1024;

const SIZE_LABELS = { '1m': '1 m', '1m20': '1,20 m' };

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatDate(value) {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris',
  });
}

const fullName = (ship) => [ship.firstName, ship.lastName].filter(Boolean).join(' ');
const sizeLabel = (size) => (size ? SIZE_LABELS[size] || size : '');

function page(title, css, body) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<title>${esc(title)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; color: #1f1f1f; font-size: 14px; line-height: 1.5;
         -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  @media screen { body { max-width: 182mm; margin: 14mm auto; } }
  ${css}
</style>
</head>
<body>${body}</body>
</html>`;
}

const WORKSHOP_CSS = `
  header { display: flex; justify-content: space-between; align-items: center; gap: 24px; border-bottom: 2px solid #1f1f1f; padding-bottom: 14px; }
  header img { height: 46px; }
  header .number { text-align: right; }
  h1 { font-size: 21px; }
  h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .08em; color: #6b5a4b; margin-bottom: 6px; }
  .items { width: 100%; border-collapse: collapse; margin: 18px 0; }
  .items th { text-align: left; font-size: 12px; color: #555; border-bottom: 1px solid #999; padding: 6px 8px; }
  .items td { border-bottom: 1px solid #ccc; padding: 10px 8px; vertical-align: middle; }
  .items tr { break-inside: avoid; }
  .box { display: inline-block; width: 22px; height: 22px; border: 2px solid #1f1f1f; border-radius: 3px; }
  .photo { width: 84px; height: 105px; object-fit: contain; display: block; }
  .no-photo { width: 84px; height: 105px; border: 1px dashed #aaa; }
  .name { font-size: 16px; font-weight: bold; }
  .big { font-size: 19px; font-weight: bold; white-space: nowrap; }
  .blocks { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
  .block { border: 1px solid #bbb; border-radius: 6px; padding: 12px 14px; break-inside: avoid; overflow-wrap: anywhere; }
  .wide { grid-column: 1 / -1; }
  .message { white-space: pre-wrap; }
  .alert { font-weight: bold; }
`;

/**
 * @param {object} order   commande au format mapOrder()
 * @param {object} products id produit → { name, image }
 */
export function renderWorkshopSheet(order, products) {
  const number = order.orderNumber || order.id;
  const ship = order.shippingAddress || {};
  const dog = order.dogInfo || {};
  const paidAt = formatDate(order.paymentInfo?.paidAt);

  let photosLength = 0;
  const rows = (order.items || []).map((item) => {
    const product = products[item.productId];
    const image = product?.image;
    let photo = '<div class="no-photo"></div>';
    if (typeof image === 'string' && photosLength + image.length <= MAX_PHOTOS_LENGTH && IMAGE_RE.test(image)) {
      photosLength += image.length;
      photo = `<img class="photo" src="${image}" alt="">`;
    }
    return `<tr>
      <td><span class="box"></span></td>
      <td>${photo}</td>
      <td class="name">${esc(product?.name || `Produit #${item.productId}`)}</td>
      <td class="big">${esc(sizeLabel(item.size) || '–')}</td>
      <td class="big">× ${esc(item.quantity)}</td>
    </tr>`;
  }).join('');

  const madeToMeasure = [
    dog.surMesureCollier && 'collier', dog.surMesureHarnais && 'harnais',
  ].filter(Boolean).join(' et ');
  const dogLines = [
    ['Race', dog.breed], ['Âge', dog.age],
    ['Tour de cou', dog.tourDeCou], ['Tour de taille', dog.tourDeTaille],
  ].filter(([, value]) => value).map(([label, value]) => `<p>${label} : <strong>${esc(value)}</strong></p>`).join('');

  const address = [
    fullName(ship), ship.address, [ship.postalCode, ship.city].filter(Boolean).join(' '), ship.country,
  ].filter(Boolean).map((line, i) => `<p>${i === 0 ? `<strong>${esc(line)}</strong>` : esc(line)}</p>`).join('');
  const contact = [ship.phone, ship.email].filter(Boolean).map(esc).join('<br>');

  return page(`Commande ${number} - fiche atelier`, WORKSHOP_CSS, `
  <header>
    <img src="${LOGO}" alt="Le Clos de la Reine">
    <div class="number">
      <h1>Commande n° ${esc(number)}</h1>
      <p>Commandée le ${esc(formatDate(order.createdAt))}${paidAt ? ` · payée le ${esc(paidAt)}` : ''}</p>
    </div>
  </header>
  <table class="items">
    <thead><tr><th>Fait</th><th>Photo</th><th>Article</th><th>Taille</th><th>Quantité</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="blocks">
    <div class="block">
      <h2>Le chien</h2>
      ${dogLines || '<p>Non renseigné</p>'}
      ${madeToMeasure ? `<p class="alert">Sur mesure : ${madeToMeasure}</p>` : ''}
    </div>
    <div class="block">
      <h2>Adresse d'envoi</h2>
      ${address || '<p>Non renseignée</p>'}
      ${contact ? `<p style="margin-top:6px">${contact}</p>` : ''}
    </div>
    ${order.notes ? `<div class="block wide"><h2>Message de la cliente</h2><p class="message">${esc(order.notes)}</p></div>` : ''}
  </div>`);
}

const PARCEL_CSS = `
  body { font-family: Georgia, "Times New Roman", serif; color: #5b4a3d; text-align: center; font-size: 16px; line-height: 1.7; }
  .logo { width: 330px; margin: 26px auto 44px; display: block; }
  h1 { font-weight: normal; font-size: 32px; margin-bottom: 20px; overflow-wrap: anywhere; }
  .thanks { max-width: 480px; margin: 0 auto 16px; }
  .signature { font-style: italic; font-size: 24px; margin: 22px 0 44px; }
  .order { max-width: 520px; margin: 0 auto; border-top: 1px solid #b7a798; border-bottom: 1px solid #b7a798; padding: 22px 8px; text-align: left; }
  .order h2 { font-weight: normal; font-size: 14px; letter-spacing: .08em; text-transform: uppercase; text-align: center; margin-bottom: 14px; }
  .line { display: flex; justify-content: space-between; gap: 20px; padding: 4px 0; break-inside: avoid; }
  .line span:last-child { white-space: nowrap; }
  footer { margin-top: 34px; font-size: 14px; }
`;

export function renderParcelNote(order, products) {
  const number = order.orderNumber || order.id;
  const firstName = order.shippingAddress?.firstName;
  const lines = (order.items || []).map((item) => {
    const name = products[item.productId]?.name || `Produit #${item.productId}`;
    const size = sizeLabel(item.size);
    return `<div class="line"><span>${esc(name)}${size ? ` · ${esc(size)}` : ''}</span><span>× ${esc(item.quantity)}</span></div>`;
  }).join('');

  return page(`Commande ${number} - mot du colis`, PARCEL_CSS, `
  <img class="logo" src="${LOGO}" alt="Le Clos de la Reine">
  <h1>Merci${firstName ? ` ${esc(firstName)}` : ''} !</h1>
  <p class="thanks">Votre commande a été faite main, en France, avec beaucoup de soin.</p>
  <p class="thanks">J'espère qu'elle vous plaira, à vous comme à votre compagnon.</p>
  <p class="signature">Joanne</p>
  <div class="order">
    <h2>Commande n° ${esc(number)}</h2>
    ${lines}
  </div>
  <footer>leclosdelareine.com</footer>`);
}
