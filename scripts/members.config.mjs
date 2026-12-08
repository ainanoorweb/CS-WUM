// Per-member hints for the asset + data pipeline.
// Keys are the slug derived from the member's folder name.
// Anything not listed here falls back to sensible defaults, so a new member
// only needs a folder with "<Name> Data.pdf" (+ optional photo / CV).
//
//  photo  : substring of the photo file to use (when a folder has several)
//  focal  : [x, y] in 0..1 — face centre, used for square crops
//  zoom   : square side as a fraction of the short edge (default 0.72–0.8)
//  trim   : fraction to shave off each edge (scanned photos with a border)
//  order  : sort order (lower first). Default 100 → alphabetical after.
export const MEMBERS = {
  'khadija-kanwal': { order: 1, isHod: true, photo: '802007924', focal: [0.46, 0.385], zoom: 0.42, cutout: 'elements/802007924' },
  'aiza-shabir': { focal: [0.5, 0.34] },
  'aqsa-jameel': { focal: [0.48, 0.32] },
  'humera-batool-gill': { focal: [0.5, 0.36] },
  'laiba-rehman': { focal: [0.45, 0.3] },
  'meherwar-fatima': { focal: [0.5, 0.36] },
  'sehrish-raza': { focal: [0.5, 0.3] },
  'tanzeela-kousar': { focal: [0.5, 0.36], trim: 0.035 },
};

// Folder names on disk → slug. Folder names are normalised, so only odd ones need listing.
export const FOLDER_SLUGS = {
  'DR. Khadija Kanwal': 'khadija-kanwal',
};
