import jwt from 'jsonwebtoken';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const JWT_INVOICE_PRIVATE_KEY_PATH = process.env.JWT_INVOICE_PRIVATE_KEY_PATH || '/app/secrets/jwt_invoice_private_key.pem';
const INVOICE_SERVICE_URL = process.env.INVOICE_SERVICE_URL || 'http://invoice-service.invoice-service.svc.cluster.local:8080';
const PROJECT = 'clos-de-la-reine';
const COMPTA_EMAIL = 'closdelareine@gmail.com';

function generateInvoiceServiceToken(privateKey) {
  try {
    return jwt.sign(
      { project: PROJECT, permissions: ['generate_invoice'] },
      privateKey,
      { algorithm: 'RS256', issuer: 'clos-de-la-reine-back', expiresIn: '1h' }
    );
  } catch (e) {
    console.error('❌ [INVOICE] JWT error:', e.message);
    throw new Error('JWT generation failed for Invoice-Service');
  }
}

/** Convertit des documents HTML autonomes en PDF A4 (base64), dans le même ordre. */
export async function renderPdfs(documents) {
  const token = generateInvoiceServiceToken(readFileSync(JWT_INVOICE_PRIVATE_KEY_PATH, 'utf8'));
  const response = await fetch(`${INVOICE_SERVICE_URL}/api/v1/render-pdf`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ documents }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || `Invoice-Service HTTP ${response.status}`);
  }
  const { pdfs } = await response.json();
  if (!Array.isArray(pdfs) || pdfs.length !== documents.length) {
    throw new Error('Réponse Invoice-Service invalide');
  }
  return pdfs;
}

export async function sendInvoiceEmail(clientEmail, orderData) {
  if (!INVOICE_SERVICE_URL || INVOICE_SERVICE_URL.includes('undefined')) {
    console.warn('[INVOICE] INVOICE_SERVICE_URL non configuré, skip envoi facture');
    return { success: false, error: 'Invoice-Service non configuré' };
  }
  try {
    let privateKey;
    try {
      privateKey = readFileSync(JWT_INVOICE_PRIVATE_KEY_PATH, 'utf8');
    } catch (e) {
      console.warn('[INVOICE] Clé JWT Invoice manquante, skip envoi facture');
      return { success: false, error: 'Clé JWT Invoice manquante' };
    }
    const token = generateInvoiceServiceToken(privateKey);
    const recipients = [...new Set([clientEmail, COMPTA_EMAIL].filter(Boolean))];
    for (const toEmail of recipients) {
      const response = await fetch(`${INVOICE_SERVICE_URL}/api/v1/generate-and-send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          project: PROJECT,
          order_data: orderData,
          to_email: toEmail,
        }),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(err.error || err.details || 'Invoice-Service error');
      }
      console.log('✅ [INVOICE] Facture envoyée à', toEmail);
    }
    return { success: true };
  } catch (e) {
    const cause = e.cause ? ` (cause: ${e.cause.code || e.cause.message || e.cause})` : '';
    console.error('❌ [INVOICE] Erreur:', e.message, cause, '| URL:', INVOICE_SERVICE_URL);
    return { success: false, error: e.message };
  }
}
