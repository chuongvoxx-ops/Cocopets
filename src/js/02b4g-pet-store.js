/* ---------- the pets' paintings kept on the phone (v662) ----------
   The user (iPhone): "The new model and texture can take a second or two to pop in during town and in menu. This looks really unprofessional,
   fix it. I want the new updated model and texture there from the beginning on the menu as well as in town."
   Painting a pet takes a second or two; what was painted once is kept here (IndexedDB 'cocopets-paint', apart from the save: it holds nothing that
   cannot be painted again) and read back in a few hundredths. Two kinds: 'L|..' a pet's layers (02b4c make), 'P|..' a finished small picture (lists,
   09c's page pictures). Each key begins with PAINT_V, which the build makes from the painter's own files: change how a pet is drawn and the old
   paintings are thrown away by themselves. At most CAP bytes: the least lately used go first. Where there is no database everything works as before, only
   slower. */
const PAINT_V = '__PAINT_V__';
const PETSTORE = (() => {
  const CAP = 110e6, MEM = new Map(); let db = null, dead = false, opening = null, puts = 0;
  const off = () => dead || typeof indexedDB === 'undefined' || window.__NO_PET_STORE;
  /* a short number for a long text (53 bits, twice over) */
  function hash(s) { const h = sd => { let a = 0xdeadbeef ^ sd, b = 0x41c6ce57 ^ sd; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }; return h(1) + h(77) + s.length.toString(36); }
  const ask = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  function open() { if (off()) return Promise.resolve(null); if (db) return Promise.resolve(db); if (opening) return opening;
    opening = new Promise(ok => { let done = false; const end = v => { if (!done) { done = true; if (!v) dead = true; ok(v); } }; setTimeout(() => end(null), 3000);   /* (a browser that never answers) */
      try { const r = indexedDB.open('cocopets-paint', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('k'); const m = d.createObjectStore('m', { keyPath: 'key' }); m.createIndex('t', 't'); }; r.onerror = () => end(null); r.onblocked = () => end(null); r.onsuccess = () => { if (done) { r.result.close(); return; } db = r.result; db.onversionchange = () => { db.close(); db = null; dead = true; }; db.onclose = () => { db = null; opening = null; }; end(db); setTimeout(tidy, 9000); }; } catch (e) { end(null); } });
    return opening; }
  async function get(key) { key = PAINT_V + '|' + key; try { const d = await open(); if (!d) return null; const t = d.transaction(['k'], 'readonly'), v = await ask(t.objectStore('k').get(key)); if (v) setTimeout(() => { try { if (db) { const q = db.transaction(['m'], 'readwrite').objectStore('m'), g = q.get(key); g.onsuccess = () => { if (g.result) { g.result.t = Date.now(); q.put(g.result); } }; } } catch (e) {} }, 4000); return v || null; } catch (e) { return null; } }
  async function put(key, v, size) { key = PAINT_V + '|' + key; try { const d = await open(); if (!d) return false; await new Promise((ok, no) => { const t = d.transaction(['k', 'm'], 'readwrite'); t.objectStore('k').put(v, key); t.objectStore('m').put({ key, t: Date.now(), n: size }); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); if (++puts % 24 === 0) tidy(); return true; } catch (e) { return false; } }
  /* what an older painter made, and what is over the limit, thrown away */
  async function tidy() { try { const d = await open(); if (!d) return; const all = await ask(d.transaction(['m'], 'readonly').objectStore('m').getAll()); let sum = 0; const bad = []; all.sort((a, b) => b.t - a.t); for (const m of all) { if (!m.key.startsWith(PAINT_V + '|')) { bad.push(m.key); continue; } sum += m.n || 0; if (sum > CAP) bad.push(m.key); } if (!bad.length) return; const t = d.transaction(['k', 'm'], 'readwrite'); for (const k of bad) { t.objectStore('k').delete(k); t.objectStore('m').delete(k); } } catch (e) {} }
  /* a canvas as bytes, and back */
  const png = cv => new Promise(r => { try { cv.toBlob(b => { if (!b) r(null); else b.arrayBuffer().then(r, () => r(null)); }, 'image/png'); } catch (e) { r(null); } });
  async function unpng(buf) { const b = new Blob([buf], { type: 'image/png' }); let im = null, url = ''; if (typeof createImageBitmap === 'function') { try { im = await createImageBitmap(b); } catch (e) { im = null; } } if (!im) { url = URL.createObjectURL(b); im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); }
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); if (im.close) im.close(); if (url) URL.revokeObjectURL(url); return c; }
  const stat = async () => { const d = await open(); if (!d) return null; const a = await ask(d.transaction(['m'], 'readonly').objectStore('m').getAll()); return { n: a.length, bytes: a.reduce((s, m) => s + (m.n || 0), 0), layers: a.filter(m => m.key.includes('|L|')).length }; };
  return { hash, get, put, png, unpng, open, stat, get ok() { return !!db; } };
})();
