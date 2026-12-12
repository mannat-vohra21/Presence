/* ============================================================
   IMAGES THROUGH ARRAY (Topic 5)
   Every image the app shows is registered in this one array and
   rendered with .map(). To add a picture, add an entry here.
   ============================================================ */
import logo from '../assets/logo.png';

export const IMAGES = [
  {
    id: 'logo',
    src: logo,
    alt: 'Presence logo',
    style: { width: '100%', height: '100%', objectFit: 'contain', display: 'block' },
  },
];

/* Returns the array entries matching the given ids, in order. */
export function imagesById(...ids) {
  return IMAGES.filter((img) => ids.includes(img.id));
}
