// Comprobaciones que no dependen del día en que se ejecuten. Uso: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { activities, places } from '../data/seed.js';
import { normalizeActivityPayload } from '../src/validacion.js';

const { admite, cuando, igual, proximaFecha } = globalThis.CPVigencia;

test('las actividades son válidas, sin id repetidos y en lugares del mapa', () => {
  assert.equal(new Set(activities.map((a) => a.id)).size, activities.length);
  for (const a of activities) {
    const limpia = normalizeActivityPayload(a);
    assert.ok(places.some((p) => p.nombre === a.lugar), `"${a.lugar}" no está en el mapa`);
    if (limpia.fechaInicio) assert.ok(proximaFecha(limpia, limpia.fechaInicio), `"${a.titulo}" no tiene ningún día posible`);
  }
});

test('reglas de caducidad', () => {
  const obra = { fechaInicio: '2027-02-17', fechaFin: '2027-02-21', dias: ['miercoles', 'domingo'] };
  assert.ok(admite(obra, '2027-02-17'));
  assert.ok(!admite(obra, '2027-02-18'));
  assert.equal(proximaFecha(obra, '2027-02-22'), '');
  assert.equal(proximaFecha({ dias: ['miercoles'] }, '2027-01-01'), '2027-01-06');
  assert.equal(cuando({}), '');
  assert.ok(igual(' Es Baluard', 'es baluard'));
});
