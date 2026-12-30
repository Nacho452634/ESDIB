/* Genera public/js/data.js (respaldo del navegador) a partir de data/seed.js.
   Uso: npm run datos */
import { writeFile } from 'node:fs/promises';
import { activities, categories, profiles, places, feed } from '../data/seed.js';

const sinOrden = (items) => items.map(({ order, ...item }) => item);
const lista = (items) => sinOrden(items).map((item) => `    ${JSON.stringify(item)},`).join('\n');

const contenido = `/* =========================================================
   CAFÈ PENDENT · Datos de respaldo en el navegador
   ARCHIVO GENERADO: no lo edites a mano.
   Cambia data/seed.js y ejecuta \`npm run datos\`.
   ========================================================= */
window.CP_DATA = {
  activities: [
${lista(activities)}
  ],
  profiles: [
${lista(profiles)}
  ],
  categories: [
${lista(categories)}
  ],
  places: [
${lista(places)}
  ],
  feed: [
${lista(feed)}
  ],
};
`;

await writeFile(new URL('../public/js/data.js', import.meta.url), contenido);
console.log(`data.js: ${activities.length} actividades, ${profiles.length} perfiles, ${categories.length} categorías, ${places.length} lugares`);
