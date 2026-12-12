// SPDX-License-Identifier: GPL-3.0-or-later
// Urheber: Holger Franck
// Selbsttest der Fachlogik: node test.js
require('./logic.js');
const L = globalThis.Logik, assert = require('assert');
const db = {
  tiere: [
    { id: 'a', geburt: '2020-03-01', herdeId: 'h1' },
    { id: 'b', geburt: '2026-05-10', herdeId: 'h1' },
    { id: 'c', geburt: '2025-01-15', zugangDatum: '2025-06-01', abgangDatum: '2026-02-01' },
    { id: 'd', geburt: '2019-01-01', abstammungstier: true },
  ],
  behandlungen: [
    { datum: '2026-12-01', wartezeitTage: 28, tierIds: ['a'] },
    { datum: '2026-12-05', wartezeitTage: 10, herdeId: 'h1', tierIds: [] },
  ],
  lammungen: [{ datum: '2026-03-01', mutterId: 'a', laemmer: [{}, { tot: true }] }],
};
assert.equal(L.monate('2026-05-10', '2026-12-12'), 7);
assert.equal(L.monate('2026-05-13', '2026-12-12'), 6);
assert.equal(L.wartezeitEnde(db.behandlungen[0]), '2026-12-29');
assert.equal(L.wartezeitBis(db, db.tiere[0], '2026-12-12'), '2026-12-29');
assert.equal(L.wartezeitBis(db, db.tiere[1], '2026-12-12'), '2026-12-15');
assert.equal(L.wartezeitBis(db, db.tiere[2], '2026-12-12'), null);
assert.equal(L.wartezeitBis(db, { id: 'n', geburt: '2026-12-06', herdeId: 'h1' }, '2026-12-12'), null); // nach Herdenbehandlung geboren
assert.deepEqual(L.bestandAm(db, '2026-01-01').map(t => t.id), ['a', 'c']);
assert.deepEqual(L.bestandAm(db, '2026-12-12').map(t => t.id), ['a', 'b']);
assert.deepEqual(L.tsk(db, '2026-12-12'), { bis9: 1, bis18: 0, ueber18: 1 });
assert.deepEqual(L.jahresstatistik(db, '2026'), { lammungen: 1, muetter: 1, geboren: 2, tot: 1, lebend: 1, ablammergebnis: 200 });
assert.equal(L.csv([['a;b', 'x"y'], [1, null]]), '"a;b";"x""y"\n1;');
console.log('OK');
