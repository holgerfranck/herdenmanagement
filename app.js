// SPDX-License-Identifier: GPL-3.0-or-later
// Urheber: Holger Franck
const L = window.Logik;
const KEY = 'herdenmanagement-v1';
const leer = () => ({ betrieb: {}, herden: [], tiere: [], lammungen: [], behandlungen: [] });
// shortcut: localStorage (~5 MB) reicht für einige tausend Tiere; bei Fotos oder Sync auf IndexedDB/Supabase umstellen.
let db = Object.assign(leer(), JSON.parse(localStorage.getItem(KEY) || 'null'));
const speichern = () => localStorage.setItem(KEY, JSON.stringify(db));
const heute = () => new Date().toISOString().slice(0, 10);
const id = () => crypto.randomUUID();
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = s => document.querySelector(s);
const datum = iso => iso ? iso.split('-').reverse().join('.') : '';
const tierById = i => db.tiere.find(t => t.id === i);
const herdeName = i => db.herden.find(h => h.id === i)?.name || '';
const tierLabel = t => t ? [t.ohrmarke, t.lammnr && 'Nr. ' + t.lammnr, t.name].filter(Boolean).join(' · ') || '(ohne Kennung)' : '';
const aktiveTiere = () => db.tiere.filter(t => !t.abgangDatum);

const RASSEN = ['Merinolandschaf', 'Schwarzköpfiges Fleischschaf', 'Texel', 'Suffolk', 'Ostfriesisches Milchschaf', 'Rhönschaf', 'Coburger Fuchsschaf', 'Bentheimer Landschaf', 'Heidschnucke', 'Skudde', 'Kamerunschaf', 'Ouessantschaf', 'Burenziege', 'Bunte Deutsche Edelziege', 'Weiße Deutsche Edelziege', 'Kreuzung'];

// Feld: [name, label, typ, optionen?, pflicht?]
function feld([n, label, typ = 'text', opt, pflicht], wert) {
  const req = pflicht ? ' required' : '', v = esc(wert);
  let input;
  if (typ === 'select') input = `<select name="${n}"${req}><option value="">–</option>${opt.map(o => { const [ov, ol] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(ov)}"${ov === wert ? ' selected' : ''}>${esc(ol)}</option>`; }).join('')}</select>`;
  else if (typ === 'textarea') input = `<textarea name="${n}">${v}</textarea>`;
  else if (typ === 'checkbox') input = `<input type="checkbox" name="${n}"${wert ? ' checked' : ''}>`;
  else if (typ === 'list') input = `<input name="${n}" value="${v}" list="dl-${n}"><datalist id="dl-${n}">${opt.map(o => `<option value="${esc(o)}">`).join('')}</datalist>`;
  else input = `<input type="${typ}" name="${n}" value="${v}"${typ === 'number' ? ' step="any"' : ''}${req}>`;
  return `<label class="${typ === 'checkbox' ? 'check' : ''}">${esc(label)}${pflicht ? ' *' : ''}${input}</label>`;
}
function formWerte(form) {
  const o = {};
  for (const el of form.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim();
  return o;
}
const tierOptionen = filter => aktiveTiere().filter(filter || (() => true)).map(t => [t.id, tierLabel(t)]);
const herdenOptionen = () => db.herden.filter(h => h.aktiv !== false).map(h => [h.id, h.name]);

const tierFelder = () => [
  ['tierart', 'Tierart', 'select', ['Schaf', 'Ziege'], true],
  ['geschlecht', 'Geschlecht', 'select', ['weiblich', 'männlich', 'Hammel/Kastrat'], true],
  ['ohrmarke', 'Ohrmarke'], ['lammnr', 'Lamm-Nr.'], ['name', 'Name'],
  ['geburt', 'Geburtsdatum', 'date', null, true],
  ['rasse', 'Rasse', 'list', RASSEN], ['farbe', 'Farbe / Merkmale'],
  ['herdeId', 'Herde', 'select', herdenOptionen()],
  ['mutterId', 'Mutter', 'select', tierOptionen(t => t.geschlecht === 'weiblich')],
  ['vaterId', 'Vater', 'select', tierOptionen(t => t.geschlecht === 'männlich')],
  ['zugangDatum', 'Zugang am (leer = Geburt im Betrieb)', 'date'], ['zugangVon', 'Zugang von (Herkunft, Name/Anschrift/VVVO)'],
  ['verwendung', 'Verwendung', 'select', ['offen', 'Zucht', 'Mast', 'Milch', 'Verkauf']],
  ['abgangDatum', 'Abgang am', 'date'],
  ['abgangGrund', 'Abgangsgrund', 'select', ['verkauft', 'geschlachtet', 'verendet', 'getötet', 'sonstiges']],
  ['abgangAn', 'Abgang an (Empfänger, Name/Anschrift/VVVO)'],
  ['abstammungstier', 'Nur Abstammungstier (nicht im Bestand)', 'checkbox'],
  ['bemerkung', 'Bemerkungen', 'textarea'],
];

const seiten = {
  '': () => {
    const a = aktiveTiere().filter(t => !t.abstammungstier), j = L.jahresstatistik(db, heute().slice(0, 4));
    const wz = a.filter(t => L.wartezeitBis(db, t, heute()));
    return `<h1>Übersicht</h1>
      <div class="kacheln">
        <a href="#/bestand"><b>${a.length}</b>Tiere aktiv</a>
        <a href="#/bestand"><b>${a.filter(t => L.monate(t.geburt, heute()) < 12).length}</b>Jungtiere &lt; 1 Jahr</a>
        <a href="#/herden"><b>${herdenOptionen().length}</b>Herden</a>
        <a href="#/statistik"><b>${j.ablammergebnis ?? '–'}${j.ablammergebnis ? ' %' : ''}</b>Ablammergebnis ${heute().slice(0, 4)}</a>
      </div>
      <div class="aktionen"><a class="btn" href="#/tier/neu">+ Tier</a><a class="btn" href="#/lammung/neu">+ Lammung</a><a class="btn" href="#/behandlung/neu">+ Behandlung</a></div>
      <h2>Wartezeiten laufend</h2>${wz.length ? '<ul>' + wz.map(t => `<li><a href="#/tier/${t.id}">${esc(tierLabel(t))}</a> bis ${datum(L.wartezeitBis(db, t, heute()))}</li>`).join('') + '</ul>' : '<p>Keine.</p>'}`;
  },

  bestand: (q = '') => {
    const s = (new URLSearchParams(q).get('q') || '').toLowerCase();
    const zeigeAbg = new URLSearchParams(q).has('alle');
    const liste = db.tiere.filter(t => (zeigeAbg || !t.abgangDatum) && (!s || [t.ohrmarke, t.name, t.lammnr].join(' ').toLowerCase().includes(s)))
      .sort((a, b) => (a.ohrmarke || '').localeCompare(b.ohrmarke || ''));
    return `<h1>Bestand</h1>
      <form class="zeile" onsubmit="event.preventDefault();location.hash='#/bestand?'+new URLSearchParams(new FormData(this))">
        <input name="q" placeholder="Ohrmarke, Name, Nr." value="${esc(s)}"><label class="check"><input type="checkbox" name="alle"${zeigeAbg ? ' checked' : ''}> Abgänge zeigen</label><button>Suchen</button>
        <a class="btn" href="#/tier/neu">+ Tier</a><button type="button" onclick="csvExport()">CSV</button></form>
      <table><tr><th>Ohrmarke</th><th>Name</th><th>Geschl.</th><th>Geburt</th><th>Rasse</th><th>Herde</th><th>Status</th></tr>
      ${liste.map(t => { const wz = L.wartezeitBis(db, t, heute()); return `<tr onclick="location.hash='#/tier/${t.id}'"><td>${esc(t.ohrmarke)}</td><td>${esc(t.name)}</td><td>${esc(t.geschlecht)}</td><td>${datum(t.geburt)}</td><td>${esc(t.rasse)}</td><td>${esc(herdeName(t.herdeId))}</td><td>${t.abgangDatum ? 'Abgang ' + esc(t.abgangGrund) + ' ' + datum(t.abgangDatum) : wz ? '⏱ Wartezeit bis ' + datum(wz) : ''}</td></tr>`; }).join('')}
      </table>${liste.length ? '' : '<p>Keine Tiere.</p>'}`;
  },

  tier: (_, tid) => {
    const t = tid === 'neu' ? { tierart: 'Schaf', verwendung: 'offen' } : tierById(tid);
    if (!t) return '<p>Tier nicht gefunden.</p>';
    const kinder = tid !== 'neu' ? db.tiere.filter(k => k.mutterId === tid || k.vaterId === tid) : [];
    const beh = tid !== 'neu' ? db.behandlungen.filter(b => (b.tierIds || []).includes(tid)) : [];
    return `<h1>${tid === 'neu' ? 'Tier erfassen' : esc(tierLabel(t))}</h1>
      <form id="f" class="raster">${tierFelder().map(f => feld(f, t[f[0]])).join('')}
      <div class="aktionen"><button>Speichern</button>${tid !== 'neu' ? '<button type="button" class="gefahr" onclick="tierLoeschen()">Löschen</button>' : ''}</div></form>
      ${tid !== 'neu' ? `<h2>Fotos</h2><div class="aktionen"><label class="btn">+ Foto<input type="file" accept="image/*" multiple hidden onchange="fotosHinzu('${tid}', this.files)"></label></div><div id="fotos" class="fotos"></div>` : ''}
      ${kinder.length ? '<h2>Nachkommen</h2><ul>' + kinder.map(k => `<li><a href="#/tier/${k.id}">${esc(tierLabel(k))}</a> (${datum(k.geburt)})</li>`).join('') + '</ul>' : ''}
      ${beh.length ? '<h2>Behandlungen</h2><ul>' + beh.map(b => `<li><a href="#/behandlung/${b.id}">${datum(b.datum)} ${esc(b.kategorie)} ${esc(b.medikament)}</a></li>`).join('') + '</ul>' : ''}`;
  },

  herden: () => `<h1>Herden</h1>
    <form class="zeile" onsubmit="event.preventDefault();herdeNeu(this)"><input name="name" placeholder="Name der neuen Herde" required><button>+ Herde</button></form>
    <table><tr><th>Name</th><th>Tiere</th><th>Aktiv</th><th></th></tr>${db.herden.map(h => `<tr><td>${esc(h.name)}</td><td>${aktiveTiere().filter(t => t.herdeId === h.id).length}</td><td><input type="checkbox" ${h.aktiv !== false ? 'checked' : ''} onchange="herdeAktiv('${h.id}',this.checked)"></td><td><button onclick="herdeUmbenennen('${h.id}')">Umbenennen</button></td></tr>`).join('')}</table>`,

  lammung: (_, lid) => {
    if (lid !== 'neu') {
      const l = db.lammungen.find(x => x.id === lid);
      if (!l) return '<p>Nicht gefunden.</p>';
      return `<h1>Lammung ${datum(l.datum)}</h1><p>Mutter: ${esc(tierLabel(tierById(l.mutterId)))}<br>Vater: ${esc(tierLabel(tierById(l.vaterId)))}<br>Verlauf: ${esc(l.verlauf)}${l.bemerkung ? '<br>Bemerkung: ' + esc(l.bemerkung) : ''}</p>
        <ul>${l.laemmer.map(x => `<li>${esc(x.geschlecht)} ${x.gewicht ? esc(x.gewicht) + ' kg' : ''} ${x.tot ? '– Totgeburt' : x.tierId ? `– <a href="#/tier/${x.tierId}">${esc(tierLabel(tierById(x.tierId)))}</a>` : ''}</li>`).join('')}</ul>`;
    }
    const lamm = i => `<fieldset><legend>Lamm ${i + 1}</legend>${[['geschlecht', 'Geschlecht', 'select', ['weiblich', 'männlich']], ['ohrmarke', 'Ohrmarke'], ['lammnr', 'Lamm-Nr.'], ['gewicht', 'Geburtsgewicht (kg)', 'number'], ['tot', 'Totgeburt', 'checkbox']].map(f => feld([f[0] + '_' + i, ...f.slice(1)])).join('')}</fieldset>`;
    return `<h1>Lammung erfassen</h1><form id="f" class="raster">
      ${feld(['datum', 'Geburtsdatum', 'date', null, true], heute())}
      ${feld(['mutterId', 'Mutter', 'select', tierOptionen(t => t.geschlecht === 'weiblich'), true])}
      ${feld(['vaterId', 'Vater', 'select', tierOptionen(t => t.geschlecht === 'männlich')])}
      ${feld(['verlauf', 'Geburtsverlauf', 'select', ['Normalgeburt', 'Leichte Geburtshilfe', 'Schwere Geburtshilfe', 'Kaiserschnitt', 'Rückwärtsgeburt']])}
      ${feld(['anzahl', 'Anzahl Lämmer', 'select', ['1', '2', '3', '4', '5']], '1')}
      <div id="laemmer" class="voll">${lamm(0)}</div>
      <div class="voll">${feld(['bemerkung', 'Bemerkung', 'textarea'])}</div>
      <div class="aktionen"><button>Speichern</button></div></form>
      <h2>Bisherige Lammungen</h2><ul>${db.lammungen.slice().sort((a, b) => b.datum.localeCompare(a.datum)).map(l => `<li><a href="#/lammung/${l.id}">${datum(l.datum)} ${esc(tierLabel(tierById(l.mutterId)))}: ${l.laemmer.length} Lamm/Lämmer</a></li>`).join('')}</ul>
      <template id="lamm-tpl">${[0, 1, 2, 3, 4].map(lamm).join('')}</template>`;
  },

  behandlungen: () => `<h1>Bestandsbuch (Arzneimittel)</h1>
    <div class="aktionen"><a class="btn" href="#/behandlung/neu">+ Behandlung</a><button onclick="print()">Drucken / PDF</button></div>
    <table><tr><th>Datum</th><th>Tier(e)</th><th>Kategorie</th><th>Arzneimittel</th><th>Menge</th><th>Art</th><th>Wartezeit bis</th><th>Beleg</th><th>Person</th></tr>
    ${db.behandlungen.slice().sort((a, b) => b.datum.localeCompare(a.datum)).map(b => `<tr onclick="location.hash='#/behandlung/${b.id}'"><td>${datum(b.datum)}</td><td>${b.tierIds?.length ? b.tierIds.map(i => esc(tierLabel(tierById(i)))).join(', ') : 'Herde ' + esc(herdeName(b.herdeId))}</td><td>${esc(b.kategorie)}</td><td>${esc(b.medikament)}</td><td>${esc(b.menge)}</td><td>${esc(b.art)}</td><td>${datum(L.wartezeitEnde(b))}</td><td>${esc(b.beleg)}</td><td>${esc(b.person)}</td></tr>`).join('')}</table>`,

  behandlung: (_, bid) => {
    const b = bid === 'neu' ? { datum: heute(), tierIds: [] } : db.behandlungen.find(x => x.id === bid);
    if (!b) return '<p>Nicht gefunden.</p>';
    return `<h1>Behandlung</h1><form id="f" class="raster">
      ${feld(['datum', 'Datum', 'date', null, true], b.datum)}
      ${feld(['kategorie', 'Kategorie', 'select', ['Wurmkur', 'Impfung', 'Behandlung', 'Kastration'], true], b.kategorie)}
      <label class="voll">Tiere (Mehrfachauswahl mit Strg/⌘)<select name="tierIds" multiple size="6">${tierOptionen().map(([v, l]) => `<option value="${v}"${b.tierIds.includes(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      ${[['herdeId', 'oder ganze Herde', 'select', herdenOptionen()], ['massnahme', 'Maßnahme'], ['medikament', 'Arzneimittel', 'text', null, true], ['dosierung', 'Dosierung'], ['menge', 'Verabreichte Menge'],
        ['art', 'Art der Verabreichung', 'select', ['oral', 'subkutan', 'intramuskulär', 'intravenös', 'äußerlich', 'Pour-on', 'intramammär', 'sonstige']],
        ['wartezeitTage', 'Wartezeit essbare Gewebe (Tage)', 'number'], ['wartezeitMilchStd', 'Wartezeit Milch (Std.)', 'number'],
        ['beleg', 'Nr. Arzneimittel-Abgabebeleg'], ['person', 'Anwendende Person'], ['tierarzt', 'Tierarzt beteiligt', 'checkbox'],
        ['diagnose', 'Diagnose'], ['bemerkung', 'Bemerkungen', 'textarea']].map(f => feld(f, b[f[0]])).join('')}
      <div class="aktionen"><button>Speichern</button>${bid !== 'neu' ? '<button type="button" class="gefahr" onclick="behandlungLoeschen()">Löschen</button>' : ''}</div></form>`;
  },

  register: (q = '') => {
    const jahr = new URLSearchParams(q).get('jahr') || heute().slice(0, 4);
    const von = jahr + '-01-01', bis = jahr + '-12-31';
    const tiere = db.tiere.filter(t => !t.abstammungstier)
      .filter(t => (t.zugangDatum || t.geburt) <= bis && (!t.abgangDatum || t.abgangDatum >= von))
      .sort((a, b) => (a.zugangDatum || a.geburt).localeCompare(b.zugangDatum || b.geburt));
    const b = db.betrieb;
    return `<h1>Bestandsregister Schafe/Ziegen ${esc(jahr)}</h1>
      <form class="zeile nodruck" onsubmit="event.preventDefault();location.hash='#/register?jahr='+this.jahr.value"><input name="jahr" type="number" value="${esc(jahr)}"><button>Anzeigen</button><button type="button" onclick="print()">Drucken / PDF</button></form>
      <p>${esc(b.betriebsname || b.name)} · ${esc(b.strasse)} · ${esc(b.plz)} ${esc(b.ort)} · Registriernr. (VVVO): ${esc(b.vvvo)}<br>
      Bestand 01.01.: ${L.bestandAm(db, L.addDays(von, -1)).length} · Bestand 31.12.: ${L.bestandAm(db, bis).length}</p>
      <table><tr><th>Kennzeichen</th><th>Tierart</th><th>Geschl.</th><th>Geburt</th><th>Rasse</th><th>Zugang</th><th>Herkunft</th><th>Abgang</th><th>Grund</th><th>Empfänger</th></tr>
      ${tiere.map(t => `<tr><td>${esc(t.ohrmarke)}</td><td>${esc(t.tierart)}</td><td>${esc(t.geschlecht)}</td><td>${datum(t.geburt)}</td><td>${esc(t.rasse)}</td><td>${datum(t.zugangDatum || t.geburt)}</td><td>${t.zugangDatum ? esc(t.zugangVon) : 'Geburt im Betrieb'}</td><td>${datum(t.abgangDatum)}</td><td>${esc(t.abgangGrund)}</td><td>${esc(t.abgangAn)}</td></tr>`).join('')}</table>
      <p class="hinweis">Inhalt orientiert sich an § 37 ViehVerkV. Vor amtlicher Verwendung Vollständigkeit prüfen.</p>`;
  },

  statistik: (q = '') => {
    const tag = new URLSearchParams(q).get('tag') || heute(), j = L.jahresstatistik(db, tag.slice(0, 4)), t = L.tsk(db, tag);
    return `<h1>Statistik</h1><form class="zeile" onsubmit="event.preventDefault();location.hash='#/statistik?tag='+this.tag.value"><label>Stichtag <input type="date" name="tag" value="${tag}"></label><button>Aktualisieren</button></form>
      <h2>Ablammung ${tag.slice(0, 4)}</h2><div class="kacheln"><div><b>${j.muetter}</b>Mütter</div><div><b>${j.geboren}</b>Lämmer geboren</div><div><b>${j.tot}</b>Totgeburten</div><div><b>${j.ablammergebnis ?? '–'}${j.ablammergebnis ? ' %' : ''}</b>Ablammergebnis</div></div>
      <h2>Tierseuchenkasse (Stichtag ${datum(tag)})</h2><div class="kacheln"><div><b>${t.bis9}</b>bis 9 Monate</div><div><b>${t.bis18}</b>9–18 Monate</div><div><b>${t.ueber18}</b>über 18 Monate</div><div><b>${t.bis9 + t.bis18 + t.ueber18}</b>gesamt</div></div>`;
  },

  betrieb: () => `<h1>Betrieb &amp; Datensicherung</h1><form id="f" class="raster">
    ${[['name', 'Name'], ['betriebsname', 'Betriebsname'], ['strasse', 'Straße'], ['plz', 'PLZ'], ['ort', 'Ort'], ['vvvo', 'Registriernummer (VVVO)'], ['tsk', 'TSK-Nummer'], ['tierarzt', 'Hoftierarzt (Name, Anschrift, Telefon)', 'textarea']].map(f => feld(f, db.betrieb[f[0]])).join('')}
    <div class="aktionen"><button>Speichern</button></div></form>
    <h2>Herden</h2><p><a class="btn" href="#/herden">Herden verwalten</a></p>
    <h2>Datensicherung</h2><p>Die Daten liegen nur in diesem Browser. Regelmäßig sichern!</p>
    <div class="aktionen"><button onclick="sichern()">Sicherung herunterladen (JSON)</button><label class="btn">Sicherung einspielen<input type="file" accept=".json" hidden onchange="einspielen(this.files[0])"></label></div>`,
};

// Speichern-Handler je Seite
const absenden = {
  tier: (w, tid) => {
    const t = tid === 'neu' ? { id: id() } : tierById(tid);
    Object.assign(t, w); if (tid === 'neu') db.tiere.push(t);
    return '#/tier/' + t.id;
  },
  lammung: w => {
    const n = +w.anzahl, l = { id: id(), datum: w.datum, mutterId: w.mutterId, vaterId: w.vaterId, verlauf: w.verlauf, bemerkung: w.bemerkung, laemmer: [] };
    const m = tierById(w.mutterId);
    for (let i = 0; i < n; i++) {
      const x = { geschlecht: w['geschlecht_' + i], gewicht: w['gewicht_' + i], tot: w['tot_' + i] };
      if (!x.tot) {
        const t = { id: id(), tierart: m?.tierart || 'Schaf', geschlecht: x.geschlecht, ohrmarke: w['ohrmarke_' + i], lammnr: w['lammnr_' + i], geburt: w.datum, rasse: m?.rasse, herdeId: m?.herdeId, mutterId: w.mutterId, vaterId: w.vaterId, verwendung: 'offen', geburtsgewicht: x.gewicht };
        db.tiere.push(t); x.tierId = t.id;
      }
      l.laemmer.push(x);
    }
    db.lammungen.push(l);
    return '#/lammung/' + l.id;
  },
  behandlung: (w, bid, form) => {
    w.tierIds = [...form.tierIds.selectedOptions].map(o => o.value);
    if (!w.tierIds.length && !w.herdeId) { alert('Bitte Tiere oder eine Herde wählen.'); return null; }
    const b = bid === 'neu' ? { id: id() } : db.behandlungen.find(x => x.id === bid);
    Object.assign(b, w); if (bid === 'neu') db.behandlungen.push(b);
    return '#/behandlungen';
  },
  betrieb: w => { db.betrieb = w; return '#/betrieb'; },
};

function render() {
  const [pfad, q] = location.hash.slice(2).split('?');
  const [seite, arg] = pfad.split('/');
  const fn = seiten[seite] || seiten[''];
  $('main').innerHTML = fn(q, arg);
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('aktiv', a.getAttribute('href') === '#/' + (seite === 'herden' ? 'betrieb' : seite)));
  const f = $('#f');
  if (f && absenden[seite]) f.onsubmit = e => {
    e.preventDefault();
    const ziel = absenden[seite](formWerte(f), arg, f);
    if (ziel) { speichern(); location.hash === ziel ? render() : (location.hash = ziel); }
  };
  if (seite === 'tier' && arg !== 'neu') fotosZeigen(arg);
  if (seite === 'lammung' && f) f.anzahl.onchange = () => {
    const tpl = $('#lamm-tpl').content.querySelectorAll('fieldset');
    $('#laemmer').innerHTML = [...tpl].slice(0, +f.anzahl.value).map(x => x.outerHTML).join('');
  };
}

window.herdeNeu = form => { db.herden.push({ id: id(), name: form.name.value.trim(), aktiv: true }); speichern(); render(); };
window.herdeAktiv = (hid, v) => { db.herden.find(h => h.id === hid).aktiv = v; speichern(); };
window.herdeUmbenennen = hid => { const h = db.herden.find(x => x.id === hid), n = prompt('Neuer Name', h.name); if (n) { h.name = n.trim(); speichern(); render(); } };
window.tierLoeschen = () => {
  const tid = location.hash.split('/')[2];
  if (!confirm('Tier endgültig löschen? Für Verkauf/Tod besser „Abgang“ eintragen.')) return;
  db.tiere = db.tiere.filter(t => t.id !== tid); speichern(); fotoDb.tierLoeschen(tid); location.hash = '#/bestand';
};
window.behandlungLoeschen = () => {
  const bid = location.hash.split('/')[2];
  if (!confirm('Behandlung löschen?')) return;
  db.behandlungen = db.behandlungen.filter(b => b.id !== bid); speichern(); location.hash = '#/behandlungen';
};
function download(name, inhalt, typ) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.download = name; a.click();
}
window.csvExport = () => download('bestand-' + heute() + '.csv', '﻿' + L.csv([
  ['Ohrmarke', 'Lamm-Nr', 'Name', 'Tierart', 'Geschlecht', 'Geburt', 'Rasse', 'Herde', 'Mutter', 'Vater', 'Zugang', 'Herkunft', 'Abgang', 'Grund', 'Empfänger'],
  ...db.tiere.map(t => [t.ohrmarke, t.lammnr, t.name, t.tierart, t.geschlecht, t.geburt, t.rasse, herdeName(t.herdeId), tierLabel(tierById(t.mutterId)), tierLabel(tierById(t.vaterId)), t.zugangDatum, t.zugangVon, t.abgangDatum, t.abgangGrund, t.abgangAn])]), 'text/csv');
window.sichern = async () => download('herdenmanagement-' + heute() + '.json', JSON.stringify({ ...db, fotos: await fotoDb.alle() }, null, 1), 'application/json');
window.einspielen = async file => {
  try {
    const neu = JSON.parse(await file.text());
    if (!Array.isArray(neu.tiere)) throw new Error('Keine gültige Sicherung');
    if (!confirm(`Sicherung mit ${neu.tiere.length} Tieren einspielen? Aktuelle Daten werden ersetzt.`)) return;
    // Nur eigene Bild-Datensätze übernehmen (Datei kommt von außen).
    const ok = x => typeof x === 'string' && /^[\w-]+$/.test(x);
    const fotos = (neu.fotos || []).filter(f => ok(f.id) && ok(f.tierId) && /^data:image\/(jpeg|png|webp);base64,/.test(f.bild)); delete neu.fotos;
    db = Object.assign(leer(), neu); speichern(); await fotoDb.ersetzen(fotos); render();
  } catch (e) { alert('Fehler: ' + e.message); }
};

// Fotos liegen in IndexedDB (localStorage ist dafür zu klein).
const fotoDb = (() => {
  const offen = new Promise((ok, err) => { const r = indexedDB.open('herdenmanagement-fotos', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }).createIndex('tierId', 'tierId'); r.onsuccess = () => ok(r.result); r.onerror = () => err(r.error); });
  const tx = async (modus, fn) => { const d = await offen; return new Promise((ok, err) => { const t = d.transaction('fotos', modus), st = t.objectStore('fotos'), r = fn(st); t.oncomplete = () => ok(r?.result); t.onerror = () => err(t.error); }); };
  return {
    vonTier: tierId => tx('readonly', st => st.index('tierId').getAll(tierId)),
    alle: () => tx('readonly', st => st.getAll()),
    speichern: foto => tx('readwrite', st => st.put(foto)),
    loeschen: fid => tx('readwrite', st => st.delete(fid)),
    tierLoeschen: async tierId => { for (const f of await fotoDb.vonTier(tierId)) await fotoDb.loeschen(f.id); },
    ersetzen: liste => tx('readwrite', st => { st.clear(); liste.forEach(f => st.put(f)); }),
  };
})();
// Verkleinert auf max. 1280 px als JPEG, damit Speicher und Sicherung klein bleiben.
async function verkleinern(file, max = 1280) {
  const bild = await createImageBitmap(file), k = Math.min(1, max / Math.max(bild.width, bild.height));
  const c = document.createElement('canvas'); c.width = Math.round(bild.width * k); c.height = Math.round(bild.height * k);
  c.getContext('2d').drawImage(bild, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}
window.fotosHinzu = async (tierId, files) => {
  try { for (const f of files) await fotoDb.speichern({ id: id(), tierId, datum: heute(), bild: await verkleinern(f) }); }
  catch (e) { alert('Foto konnte nicht gespeichert werden: ' + e.message); }
  fotosZeigen(tierId);
};
window.fotoLoeschen = async (fid, tierId) => { if (confirm('Foto löschen?')) { await fotoDb.loeschen(fid); fotosZeigen(tierId); } };
async function fotosZeigen(tierId) {
  const el = $('#fotos'); if (!el) return;
  const liste = (await fotoDb.vonTier(tierId)).sort((a, b) => b.datum.localeCompare(a.datum));
  el.innerHTML = liste.length ? liste.map(f => `<figure><img src="${esc(f.bild)}" alt="Foto vom ${datum(f.datum)}" onclick="this.classList.toggle('gross')"><figcaption>${datum(f.datum)} <button type="button" class="gefahr" onclick="fotoLoeschen('${f.id}','${tierId}')">✕</button></figcaption></figure>`).join('') : '<p>Noch keine Fotos.</p>';
}

addEventListener('hashchange', render);
render();
if ('serviceWorker' in navigator) { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }); let neu = !navigator.serviceWorker.controller; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!neu) { neu = true; location.reload(); } }); }
