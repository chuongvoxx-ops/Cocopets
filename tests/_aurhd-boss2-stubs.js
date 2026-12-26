// (HD aurora, boss 2) what Nivora's fight (20z5) needs of the game, for the art studio and node; after tests/_dunhd-boss1-stubs.js and src/js/20s6-rift-05-aurora.js's palette
var AUR = { INK: '#2B2433', SNOW: '#E4EDF0', NAVY: '#172C4D', ICE: '#86B7D0', ICE_HI: '#CFE8F4', GREEN: '#78D7B2', GREEN_HI: '#B8F5DA', STONE: '#4A5468' }, DunFiend = { KIT: { qq: () => 2, mixC: a => a } }, T_SOLID = 1;
RiftFiend.TAU = Math.PI * 2; RiftFiend.TN = {};
/* 20t's own frame, word for word */
RiftFiend.frame = function (m, th, o) { o = o || {}; const cf = Math.cos(th), sf = Math.sin(th), pt = o.pitch || 0, rl = o.roll || 0, cp = Math.cos(pt), sp = Math.sin(pt), cr = Math.cos(rl), sr = Math.sin(rl), bz = o.z || 0, S = o.scale || 1; const W = (u, v, h) => { u *= S; v *= S; h *= S; const u1 = u * cp - h * sp, h1 = u * sp + h * cp, v1 = v * cr - h1 * sr, h2 = v * sr + h1 * cr; return [m.x + cf * u1 - sf * v1, m.y + sf * u1 + cf * v1, bz + h2]; }; W.th = th; W.cf = cf; W.sf = sf; return W; };
