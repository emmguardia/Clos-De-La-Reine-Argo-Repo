const BASE_URL = 'https://leclosdelareine.com';

/**
 * Champ `image` d'un produit schema.org : Google n'accepte que des adresses.
 * Les photos envoyées depuis l'admin sont des images encodées (data:…), qui
 * rendaient tout le bloc illisible : on les laisse de côté.
 */
export function structuredDataImages(images: (string | null | undefined)[]): { image?: string[] } {
  const urls = images
    .filter((image): image is string => !!image && !image.startsWith('data:'))
    .map((image) => (image.startsWith('http') ? image : `${BASE_URL}${image}`));
  return urls.length > 0 ? { image: urls } : {};
}
