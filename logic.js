// SPDX-License-Identifier: GPL-3.0-or-later
// Urheber: Holger Franck
// Reine Fachlogik ohne DOM, damit sie in Node testbar ist (test.js).
(function (g) {
  const addDays = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

  function monate(geburt, stichtag) {
    const a = new Date(geburt + 'T00:00:00Z'), b = new Date(stichtag + 'T00:00:00Z');
    let m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
    if (b.getUTCDate() < a.getUTCDate()) m--;
    return m;
  }

  // Wartezeit Fleisch: Behandlungstag + n Tage.
  const wartezeitEnde = b => b.wartezeitTage > 0 ? addDays(b.datum, +b.wartezeitTage) : null;

  function wartezeitBis(db, tier, heute) {
    let bis = null;
    for (const b of db.behandlungen) {
      const betrifft = (b.tierIds || []).includes(tier.id) || (b.herdeId && b.herdeId === tier.herdeId && !(b.tierIds || []).length && zugang(tier) <= b.datum);
      const e = betrifft && wartezeitEnde(b);
      if (e && e > heute && (!bis || e > bis)) bis = e;
    }
    return bis;
  }

  // Im Bestand am Stichtag: zugegangen (oder geboren) bis Stichtag und nicht vorher abgegangen.
  const zugang = t => t.zugangDatum || t.geburt;
  const imBestand = (t, tag) => !t.abstammungstier && zugang(t) <= tag && (!t.abgangDatum || t.abgangDatum > tag);
  const bestandAm = (db, tag) => db.tiere.filter(t => imBestand(t, tag));

  // Altersklassen der Tierseuchenkassen-Meldung.
  function tsk(db, tag) {
    const r = { bis9: 0, bis18: 0, ueber18: 0 };
    for (const t of bestandAm(db, tag)) { const m = monate(t.geburt, tag); r[m < 9 ? 'bis9' : m < 18 ? 'bis18' : 'ueber18']++; }
    return r;
  }

  function jahresstatistik(db, jahr) {
    const l = db.lammungen.filter(x => x.datum.startsWith(jahr));
    const geboren = l.reduce((s, x) => s + x.laemmer.length, 0);
    const tot = l.reduce((s, x) => s + x.laemmer.filter(y => y.tot).length, 0);
    const mutter = new Set(l.map(x => x.mutterId).filter(Boolean)).size;
    return { lammungen: l.length, muetter: mutter, geboren, tot, lebend: geboren - tot,
      ablammergebnis: mutter ? Math.round(geboren / mutter * 100) : null };
  }

  const csv = rows => rows.map(r => r.map(v => { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\n');

  g.Logik = { addDays, monate, wartezeitEnde, wartezeitBis, imBestand, bestandAm, tsk, jahresstatistik, csv };
})(typeof window !== 'undefined' ? window : globalThis);
