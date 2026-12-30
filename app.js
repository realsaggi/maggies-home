(() => {
  const $ = (s) => document.querySelector(s), raum = $('#raum'), blatt = $('#blatt');
  const esc = (t) => String(t).replace(/[&<>"]/g, (z) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[z]);
  const merke = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const hole = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const bytes = (s) => Uint8Array.from(atob(s), (z) => z.charCodeAt(0));
  let I = null, angebot = null;
  const installiert = () => matchMedia('(display-mode: standalone)').matches;
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); angebot = e; });
  addEventListener('appinstalled', () => { angebot = null; document.querySelector('.symbol')?.remove(); });
  let zettel = []; try { zettel = JSON.parse(hole('maggie_zettel')) || []; } catch (e) {}
  let gericht = hole('maggie_gericht') || '';

  async function entschluesseln(pw) {
    const e = window.INHALT_ENC, basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: bytes(e.salt), iterations: e.iter, hash: 'SHA-256' }, basis, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(e.iv) }, k, bytes(e.data))));
  }
  // Der Film ist eine eigene verschlüsselte Datei und wird erst beim Antippen geladen
  let schluessel = '', filmUrl = null;
  async function filmHolen() {
    if (filmUrl) return filmUrl;
    const a = await fetch('film.enc.bin?v=' + I.film.kennung); if (!a.ok) throw Error('Netz');
    const b = new Uint8Array(await a.arrayBuffer()), basis = await crypto.subtle.importKey('raw', new TextEncoder().encode(schluessel), 'PBKDF2', false, ['deriveKey']);
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b.slice(0, 16), iterations: 600000, hash: 'SHA-256' }, basis, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return filmUrl = URL.createObjectURL(new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(16, 28) }, k, b.slice(28))], { type: 'video/mp4' }));
  }
  async function film(kasten) {
    if (kasten.dataset.laeuft) return; kasten.dataset.laeuft = 1; const s = kasten.querySelector('span'); s.textContent = 'Der Film wird geholt …';
    try { const u = await filmHolen(), v = document.createElement('video'); v.src = u; v.poster = I.film.bild; v.controls = v.playsInline = true; v.className = 'kino'; kasten.replaceWith(v); v.focus(); v.play().catch(() => {}); }
    catch (e) { delete kasten.dataset.laeuft; s.textContent = 'Das hat nicht geklappt. Bitte noch einmal antippen.'; }
  }
  async function auf(pw, still) {
    $('#meldung').textContent = 'Einen Moment …';
    try { I = await entschluesseln(pw); } catch (e) {
      $('#meldung').textContent = still ? '' : 'Das Passwort passt noch nicht. Achte auf Groß- und Kleinschreibung.'; return;
    }
    schluessel = pw; merke('maggie_pw', pw); $('#tuer').hidden = true; $('#haus').hidden = false; zeige();
  }
  $('#schloss').addEventListener('submit', (e) => { e.preventDefault(); auf($('#pw').value.trim()); });
  $('#sicht').addEventListener('change', (e) => { $('#pw').type = e.target.checked ? 'text' : 'password'; });

  const seiten = {
    home: () => {
      const h = new Date().getHours(), tag = h < 5 ? 'Gute Nacht' : h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend';
      return `<img class="titelbild" src="${I.fotos[0].src}" alt="${esc(I.fotos[0].text)}">
      <div class="innen"><h1>${tag}, Maggie</h1><p class="brief">${esc(I.gruss)} ${esc(I.brief)}</p><p class="von">${esc(I.von)}</p>
      <div class="tueren"><a href="#balkon"><img src="bilder/balkon.webp" alt=""><span>Maggies Balkon</span></a><a href="#fotos"><img src="${I.fotos[1].src}" alt=""><span>Unsere Fotos</span></a></div>
      ${I.film ? `<h2>${esc(I.film.titel)}</h2><p>${esc(I.film.text)}</p><button class="kinokarte" data-kino><img src="${I.film.bild}" alt=""><span>Film ansehen</span></button>` : ''}
      <h2>Was wir vorhaben</h2><p></p>${I.plaene.map((p) => `<section class="plan ${p.art}"><b>${esc(p.wann)}</b><h3>${esc(p.was)}</h3><p>${esc(p.text)}</p>${p.ziel ? `<a class="knopf" href="#${p.ziel}">${esc(p.knopf)}</a>` : ''}</section>`).join('')}
      ${installiert() ? '' : `<section class="plan symbol"><img src="bilder/symbol-192.png" alt=""><h3>Maggies Home als Symbol</h3><p>Dann musst du den Link nicht mehr suchen.</p><button class="haupt" data-symbol>Auf meinen Handybildschirm legen</button></section>`}</div>`;
    },
    balkon: () => `<div class="balkon"><img src="bilder/balkon.webp" alt="Gemalter Balkon mit Rose, Hortensie und Schaukelsitz"><h1>Maggies Balkon</h1>
      <button class="punkt" style="left:24%;top:88%" data-pflanze="rose">Rose</button><button class="punkt" style="left:80%;top:80%" data-pflanze="hortensie">Hortensie</button><button class="punkt" style="left:52%;top:50%" data-pflanze="sitz">Lieblingsplatz</button></div>
      <div class="innen"><p>Tippe auf die Rose, die Hortensie oder deinen Lieblingsplatz.</p><p class="leise">Dieses Bild ist ausgedacht. Sobald du uns ein Foto schickst, wird es dein echter Balkon.</p><h2 class="absatz">Einmal umsehen</h2><p>Wisch über das Bild nach links oder rechts.</p></div>
      <div class="rund"><img src="bilder/rund/10.webp" alt="Balkon in 3D mit Schaukelsitz, Rose und Hortensie" draggable="false"><input type="range" min="0" max="20" value="10" aria-label="Blickrichtung"></div>`,
    fotos: () => `<div class="innen"><h1>Unsere Fotos</h1><p class="leise">${esc(I.fototitel)}</p><div class="fotos">${I.fotos.map((f, i) => `<button data-foto="${i}"><img src="${f.src}" alt="" loading="lazy"><span>${esc(f.text)}</span></button>`).join('')}</div></div>`,
    kochen: () => `<div class="innen"><h1>Was kochen wir?</h1><p>Such dir etwas aus. Die Zutaten kommen auf den Einkaufszettel. Alle Rezepte sind für 4 Portionen.</p><p></p>
      ${I.rezepte.map((r) => `<button class="rezept" data-rezept="${r.id}"><img src="bilder/${r.id}.webp" alt=""><span><h3>${esc(r.name)}</h3><span>${esc(r.text)}</span></span></button>`).join('')}
      <section class="zettel"><h2>Einkaufszettel</h2><p class="leise">${gericht ? 'Für: ' + esc(gericht) : 'Noch kein Gericht ausgesucht.'}</p>
      <ul>${zettel.map((z, i) => `<li>${esc(z)}<button data-weg="${i}" aria-label="${esc(z)} streichen">Streichen</button></li>`).join('')}</ul>
      <form class="dazu"><input aria-label="Weitere Zutat" placeholder="Noch etwas?" maxlength="80"><button>Dazu</button></form>
      ${zettel.length ? '<button class="haupt" data-senden>An Martin schicken (WhatsApp)</button>' : ''}</section></div>`,
  };
  function rundblick() {
    const r = $('.rund'); if (!r) return;
    const bild = r.querySelector('img'), regler = r.querySelector('input'), alle = [...Array(21)].map((_, i) => { const b = new Image(); b.src = `bilder/rund/${String(i).padStart(2, '0')}.webp`; return b; });
    const stelle = (n) => { n = Math.max(0, Math.min(20, Math.round(n))); regler.value = n; if (alle[n].complete && alle[n].naturalWidth) bild.src = alle[n].src; else alle[n].onload = () => { if (+regler.value === n) bild.src = alle[n].src; }; };
    let x0 = null, n0 = 10;
    bild.addEventListener('pointerdown', (e) => { x0 = e.clientX; n0 = +regler.value; bild.setPointerCapture(e.pointerId); });
    bild.addEventListener('pointermove', (e) => { if (x0 !== null) stelle(n0 - (e.clientX - x0) / bild.clientWidth * 24); });
    for (const t of ['pointerup', 'pointercancel']) bild.addEventListener(t, () => { x0 = null; });
    regler.addEventListener('input', () => stelle(+regler.value));
  }
  function zeige(halten) {
    if (!I) return;
    const s = seiten[location.hash.slice(1)] ? location.hash.slice(1) : 'home';
    raum.innerHTML = seiten[s](); rundblick();
    document.querySelectorAll('nav a').forEach((a) => (a.hash === '#' + s ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    if (!halten) scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { if (blatt.open) blatt.close(); zeige(); });
  const sichern = () => { merke('maggie_zettel', JSON.stringify(zettel)); merke('maggie_gericht', gericht); };
  const oeffne = (html) => { blatt.innerHTML = html; if (!blatt.open) blatt.showModal(); blatt.scrollTop = 0; };
  const zu = '<button data-zu>Schließen</button>';
  function foto(i) {
    const n = I.fotos.length, f = I.fotos[(i + n) % n]; i = (i + n) % n;
    oeffne(`<img class="bild" src="${f.src}" alt="${esc(f.text)}"><div class="innen"><h3>${esc(f.text)}</h3><div class="unten"><button data-foto="${i - 1}">Zurück</button><button data-foto="${i + 1}">Weiter</button>${zu}</div></div>`);
  }
  document.addEventListener('click', (e) => {
    if (e.target === blatt) return blatt.close();
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('zu' in d) blatt.close();
    else if ('kino' in d) film(b);
    else if ('symbol' in d) { if (angebot) { angebot.prompt(); angebot = null; } else oeffne(`<div class="innen"><h2>So geht es von Hand</h2><ol><li>Oben rechts in Chrome auf die drei Punkte tippen.</li><li>„Zum Startbildschirm hinzufügen“ antippen.</li><li>Mit „Installieren“ oder „Hinzufügen“ bestätigen.</li></ol><p>Sind da keine drei Punkte? Dann öffne den Link bitte in Chrome.</p><div class="unten">${zu}</div></div>`); }
    else if (d.foto) foto(+d.foto);
    else if (d.pflanze) { const p = I.pflanzen[d.pflanze]; oeffne(`<div class="innen"><h2>${esc(p.name)}</h2><p class="leise">${esc(p.sorte)}</p><p>${esc(p.text)}</p>${p.tipps.length ? `<ul>${p.tipps.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}<div class="unten">${zu}</div></div>`); }
    else if (d.rezept) { const r = I.rezepte.find((x) => x.id === d.rezept); oeffne(`<img class="essen" src="bilder/${r.id}.webp" alt=""><div class="innen"><h2>${esc(r.name)}</h2><p class="leise">${esc(r.dauer)}</p><p>Nimm den Haken weg bei allem, was schon da ist.</p><div class="wahl">${r.zutaten.map((z) => `<label><input type="checkbox" checked value="${esc(z)}">${esc(z)}</label>`).join('')}</div><div class="unten"><button class="haupt" data-nimm="${r.id}">Auf den Einkaufszettel</button>${zu}</div></div>`); }
    else if (d.nimm) { const name = I.rezepte.find((x) => x.id === d.nimm).name; blatt.querySelectorAll('input:checked').forEach((x) => { if (!zettel.includes(x.value)) zettel.push(x.value); });
      if (!gericht.split(', ').includes(name)) gericht = gericht ? gericht + ', ' + name : name; sichern(); blatt.close(); zeige(true); $('.zettel').scrollIntoView(); }
    else if (d.weg) { zettel.splice(+d.weg, 1); if (!zettel.length) gericht = ''; sichern(); zeige(true); }
    else if ('senden' in d) open('https://wa.me/?text=' + encodeURIComponent(`Hallo Martin, das möchte ich mit euch kochen: ${gericht || 'Überraschung'}\n\nEinkaufszettel:\n` + zettel.map((z) => '- ' + z).join('\n')), '_blank', 'noopener');
  });
  raum.addEventListener('submit', (e) => { e.preventDefault(); const t = e.target.querySelector('input').value.trim(); if (t) { zettel.push(t); sichern(); zeige(true); $('.dazu input').focus(); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
  const alt = hole('maggie_pw'); if (alt) auf(alt, true);
})();
