/* ---------- POCKET TOWN (v720), the buildings: what there is and how much ground it takes (PT_BUILD.kinds). The pictures: 25b1 (the workshop: materials and carpentry), 25b2 (houses), 25b3..25b6 (the thirty-six landmarks),
   25b7 (street furniture), 25b9 (painting, keeping, drawing). The contract: docs/POCKET-TOWN.md.
   PT_BUILD.kinds[id] = { w, d, h, door: [dx, dy], block: [[x, y, w, h], ...], sort, flat?, live? }: world px; x, y of a thing are its FOOT'S MIDDLE; block and door are measured from there (block: top-left corner, width, height).
     sort   add it to y: the line by which it is sorted among what walks (its front wall; for a thing one walks into, its back)
     flat   one may walk over it (a bridge's deck, a jetty, steps): block holds only its rails
     h      how high it stands on the screen above the foot's middle
     lamps  [[dx, dy, r], ..] where warm light lies on the ground at night (for the land's light)
     sc     a thing of its own scale (the castle, the dome)
   One model unit is 46 world px (PT_BUILD.U); seen from 35.5 degrees above, so a unit of depth is 26.7 px of ground, a unit of height 37.4 px of screen. The numbers below are for 40 a unit, as they were first
   measured: F brings the landmarks and the furniture to 46, so that doors are as tall as the townsfolk (the houses' plots had room enough already). ---------- */
const PT_BUILD = (() => {
  /* where a landmark's front really ends (steps, pots, benches): 0 half its depth */
  const FR = [0, 0, 52, 56, 83, 0, 61, 118, 50, 0, 0, 52, 62, 53, 71, 61, 64, 64, 43, 72, 45, 56, 66, 64, 99, 60, 63, 67, 81, 80, 88, 60, 0, 54, 78, 61, 62];
  const kinds = {}, F = 1.15, Z = (id, w, d, h, o) => { o = o || {}; const fr = id[0] === 's' && FR[+id.slice(1)]; if (fr) o = Object.assign({}, o, { door: [o.door ? o.door[0] : 0, fr + 14], sort: fr, block: [[-w / 2 + 4, -d / 2 + 2, w - 8, d / 2 + fr - 4]] }); if (id[0] !== 'h') { const f = F * (o.sc || 1), m = v => Math.round(v * f), L = a => a.map(q => q.map(m)); w = m(w); d = m(d); h = m(h); o = Object.assign({}, o); if (o.door) o.door = o.door.map(m); if (o.block) o.block = L(o.block); if (o.lamps) o.lamps = L(o.lamps); if (o.sort) o.sort = m(o.sort); } const q = kinds[id] = { id, w, d, h, door: o.door || [0, d / 2 + 14], block: o.block || [[-w / 2 + 4, -d / 2 + 2, w - 8, d - 4]], sort: o.sort == null ? d / 2 : o.sort }; for (const k of ['flat', 'live', 'lamps', 'name', 'run', 'sc']) if (o[k] != null) q[k] = o[k]; return q; };
  /* a round foot as three rectangles */
  const round = (w, d) => [[-w * 0.5, -d * 0.2, w, d * 0.4], [-w * 0.42, -d * 0.36, w * 0.84, d * 0.72], [-w * 0.26, -d * 0.48, w * 0.52, d * 0.96]];
  /* ---- the landmarks: the numbers of PT.D.stops ---- */
  Z('s1', 352, 206, 318, { block: round(344, 200), live: 1, name: 'Heartclock', lamps: [[-120, 60, 60], [120, 60, 60]] });
  Z('s2', 250, 124, 253, { door: [-24, 76], live: 1, name: 'Letterbox' });
  Z('s3', 300, 150, 342, { live: 1, name: 'Town Desk' });
  Z('s4', 690, 236, 664, { sc: 0.9, live: 1, name: 'The Great Bow' });
  Z('s5', 300, 120, 330, { door: [78, 74], sort: 10, block: [[-146, -58, 152, 100], [10, -12, 34, 34], [114, -12, 34, 34]], live: 1, name: 'Kite Lane' });
  Z('s6', 280, 150, 257, { door: [-38, 89], live: 1, name: 'Star Archive' });
  Z('s7', 440, 250, 348, { sc: 0.95, live: 1, name: 'Cocopet Lab' });
  Z('s8', 270, 140, 210, { door: [-9, 84], live: 1, name: 'Lens House' });
  Z('s9', 340, 200, 239, { block: round(320, 180), live: 1, name: 'Eightfold Pool' });
  Z('s10', 360, 210, 216, { sort: -96, door: [0, 96], block: [[-180, -100, 360, 26], [-180, -100, 24, 176], [156, -100, 24, 176], [-180, 66, 130, 24], [50, 66, 130, 24], [-74, -42, 40, 26], [34, -42, 40, 26]], live: 1, name: 'Practice Ring' });
  Z('s11', 360, 160, 308, { live: 1, name: 'Sail Course' });
  Z('s12', 320, 160, 275, { live: 1, name: 'Little Theatre' });
  Z('s13', 270, 146, 193, { door: [14, 87], live: 1, name: 'The Fold' });
  Z('s14', 340, 170, 250, { live: 1, name: 'Bellows & Bite' });
  Z('s15', 320, 156, 194, { live: 1, name: 'Menders\u2019 Yard' });
  Z('s16', 370, 176, 214, { live: 1, name: 'The Blue Keel' });
  Z('s17', 320, 160, 321, { door: [-36, 94], live: 1, name: 'Packet Dock' });
  Z('s18', 260, 130, 240, { live: 1, name: 'Net & Needle' });
  Z('s19', 290, 146, 226, { live: 1, name: 'Copper Ladle' });
  Z('s20', 270, 136, 197, { live: 1, name: 'Sunbasket' });
  Z('s21', 290, 146, 173, { door: [-34, 87], live: 1, name: 'Ribbon Bakery' });
  Z('s22', 280, 160, 390, { live: 1, name: 'Four Sails' });
  Z('s23', 340, 180, 173, { door: [-8, 104], live: 1, name: 'Honey Orchard' });
  Z('s24', 360, 200, 211, { live: 1, name: 'Little Terraces' });
  Z('s25', 310, 156, 218, { door: [46, 92], live: 1, name: 'Wheel House' });
  Z('s26', 300, 150, 167, { live: 1, name: 'Reed Landing' });
  Z('s27', 310, 156, 283, { live: 1, name: 'The Third Bell' });
  Z('s28', 290, 170, 244, { door: [-10, 99], live: 1, name: 'Wanderer House' });
  Z('s29', 340, 160, 242, { live: 1, name: 'Button Steps' });
  Z('s30', 320, 180, 252, { live: 1, name: 'Starling Court' });
  Z('s31', 340, 166, 268, { live: 1, name: 'The Shed Antler' });
  Z('s32', 320, 120, 277, { sort: 0, block: [[-160, -50, 104, 100], [56, -50, 104, 100]], door: [0, 74], live: 1, name: 'Seedlight Gate' });
  Z('s33', 260, 136, 194, { door: [-4, 82], live: 1, name: 'Track Room' });
  Z('s34', 300, 156, 317, { live: 1, name: 'Prism Gallery' });
  Z('s35', 290, 146, 275, { live: 1, name: 'Glass Exchange' });
  Z('s36', 310, 156, 233, { live: 1, name: 'Patchwork Hall' });
  /* ---- four houses for each of the twelve wards: 0 a gabled cottage, 1 a tall narrow house, 2 a broad house with a wing, 3 the ward's own odd one ---- */
  const odd = [0, 0, -22, 0, 30, -46, -4, -34, 0, 14, 0, 0, 0]; for (let i = 1; i <= 12; i++) { const m = i & 1 ? 1 : -1; Z(`h${i}-0`, 176, 92, 204, { door: [-12 * m, 60], live: 1 }); Z(`h${i}-1`, 146, 88, 245, { door: [38 * m, 60], live: 1 }); Z(`h${i}-2`, 228, 110, 205, { door: [-24 * m, 70], live: 1 }); Z(`h${i}-3`, 176, 100, [0, 252, 312, 156, 203, 190, 172, 190, 200, 197, 213, 210, 221][i], { door: [odd[i], 62], live: 1 }); }
  /* ---- street furniture. run: 'x' or 'y': laid end to end along that way, w (or d) apart ---- */
  const P = (n, w, d, h, o) => Z('p:' + n, w, d, h, Object.assign({ door: [0, d / 2 + 8] }, o));
  P('lamp', 22, 14, 118, { lamps: [[0, 4, 74]], live: 1 }); P('lamp2', 40, 14, 126, { lamps: [[-16, 4, 60], [16, 4, 60]], live: 1 }); P('seedlamp', 26, 16, 96, { lamps: [[0, 4, 70]], live: 1 });
  for (let i = 0; i < 6; i++) P('awning' + i, 112, 50, 96, { sort: -18, block: [[-56, -24, 112, 12], [-54, 14, 8, 8], [46, 14, 8, 8]] });
  P('stall0', 128, 62, 116); P('stall1', 128, 62, 116); P('stall2', 128, 62, 116); P('stall3', 128, 62, 116); P('parasol', 84, 44, 104); P('table', 78, 40, 40); P('longtable', 190, 52, 46);
  P('planter', 58, 32, 52); P('planter2', 88, 30, 46); P('pot', 30, 20, 40); P('pots', 58, 28, 46); P('flowers', 74, 34, 26, { flat: 1, block: [], sort: 0 }); P('trough', 92, 28, 40);
  P('bench', 82, 28, 46); P('bench2', 82, 28, 44); P('cart', 96, 44, 66); P('cart2', 92, 44, 80); P('crate', 36, 24, 36); P('crates', 72, 38, 70); P('barrel', 32, 22, 42); P('barrels', 70, 36, 66); P('sacks', 62, 34, 42); P('basket', 40, 26, 32); P('hay', 60, 34, 40);
  P('banner', 40, 16, 150, { live: 1 }); P('banner2', 40, 16, 150, { live: 1 }); P('banner3', 40, 16, 150, { live: 1 }); P('pennants', 200, 14, 140, { live: 1, block: [[-100, -6, 10, 12], [90, -6, 10, 12]] }); P('lanterns', 220, 14, 146, { live: 1, block: [[-110, -6, 10, 12], [100, -6, 10, 12]], lamps: [[-54, 6, 60], [0, 6, 60], [54, 6, 60]] });
  P('well', 74, 46, 104); P('sign', 40, 16, 88); P('tram', 60, 30, 128, { live: 1, lamps: [[0, 8, 70]] }); P('clock', 30, 20, 138, { live: 1, lamps: [[0, 4, 56]] }); P('postbox', 30, 20, 58); P('board', 74, 22, 78);
  P('fence', 80, 10, 34, { run: 'x' }); P('fencey', 12, 58, 48, { run: 'y' }); P('rail', 80, 14, 46, { run: 'x' }); P('raily', 16, 58, 58, { run: 'y' }); P('gate', 100, 18, 96, { sort: 0, block: [[-50, -8, 16, 16], [34, -8, 16, 16]] });
  P('bridge', 230, 92, 60, { flat: 1, sort: -46, block: [[-115, -46, 230, 14], [-115, 34, 230, 12]] }); P('bridge2', 210, 80, 66, { flat: 1, sort: -40, block: [[-105, -40, 210, 12], [-105, 30, 210, 10]] }); P('bridgey', 104, 150, 40, { flat: 1, sort: -75, block: [[-52, -75, 12, 150], [40, -75, 12, 150]] });
  P('wisteria', 176, 44, 176, { sort: 0, block: [[-88, -14, 22, 28], [66, -14, 22, 28]], live: 1 }); P('arch', 150, 34, 160, { sort: 0, block: [[-75, -14, 28, 28], [47, -14, 28, 28]] });
  P('blossom0', 58, 32, 190, { live: 1 }); P('blossom1', 48, 28, 150, { live: 1 }); P('tree0', 56, 32, 188); P('tree1', 48, 28, 150); P('tree2', 40, 24, 200); P('appletree', 54, 30, 164); P('hedge', 80, 28, 44, { run: 'x' }); P('hedge2', 50, 32, 60); P('bush', 48, 28, 34); P('bush2', 48, 28, 34);
  P('boat', 118, 46, 46); P('boat2', 130, 50, 150, { live: 1 }); P('jetty', 100, 60, 20, { flat: 1, block: [] }); P('bollard', 24, 16, 34); P('nets', 70, 34, 60); P('statue', 60, 36, 110); P('fount', 88, 52, 84, { live: 1 }); P('beehive', 40, 26, 58); P('logs', 74, 32, 42); P('anvil', 46, 26, 40); P('kettle', 44, 28, 60, { live: 1 });
  /* the rest is hung in by the files that follow. They need AF_ART when they are read, and 30a2 comes after them in the order of names: so each gives its work to later(), and open() does it at the first use */
  const L = []; let done = false; const later = f => { L.push(f); }, open = () => { if (done) return true; if (typeof AF_ART === 'undefined' || !AF_ART) return false; done = true; for (const f of L) f(); return true; };
  return { V: 1, later, open, U: 46, EL: 0.62, kinds, draw: () => false, live: () => false, jobs: () => [], step: () => {}, leave: () => {}, make: {}, moving: {}, mem: () => ({ pictures: 0 }) };
})();
