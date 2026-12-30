/* ---------- the townsfolk's emote bubbles ----------
   v480 MG: the old canvas village (Pocket Town, no longer drawn since Cocopets Town (24-hub-layout, 24a-hub-core) became the
   game's main screen) is gone with the six mini-games whose buildings and stage lists it held. What the rest of the game
   still uses stays here: the emote bubbles (the hub, the Tower's Animas, the team stage). (v712: the world map is 23b and 23c.) */
const TOWN_EMOTES = ['heart', 'note', 'star', 'zzz', 'bang'];
const TOWN_STICK_R = 48;   // the on-screen move stick's radius (the hub's, 24a)
function drawEmote(c, x, y, em) {
  const u = 1 - em.t / 1.6, rise = Math.min(1, u * 4) * 10, a = em.t < 0.4 ? em.t / 0.4 : 1; c.save(); c.globalAlpha = a; c.translate(x, y - rise); c.fillStyle = '#FFFDF8'; c.strokeStyle = '#2B2433'; c.lineWidth = 2.5; GFX.rr(c, -16, -30, 32, 30, 10); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-5, 0); c.lineTo(0, 7); c.lineTo(5, 0); c.fill(); c.translate(0, -15); c.scale(1 + 0.08 * Math.sin(em.t * 14), 1 + 0.08 * Math.sin(em.t * 14));
  if (em.kind === 'heart') { c.fillStyle = '#FF6F59'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-12, -2, -8, -12, 0, -5); c.bezierCurveTo(8, -12, 12, -2, 0, 8); c.fill(); }
  else if (em.kind === 'note') { c.fillStyle = '#4FA8F0'; c.beginPath(); c.ellipse(-3, 6, 5, 3.5, -0.4, 0, 6.283); c.fill(); c.fillRect(1, -9, 2.5, 15); c.beginPath(); c.moveTo(1, -9); c.quadraticCurveTo(8, -8, 9, -2); c.lineTo(9, 1); c.quadraticCurveTo(8, -5, 3.5, -5); c.fill(); }
  else if (em.kind === 'star') { c.fillStyle = '#FFD447'; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9, aa = -Math.PI / 2 + i * Math.PI / 5; i ? c.lineTo(Math.cos(aa) * r, Math.sin(aa) * r) : c.moveTo(Math.cos(aa) * r, Math.sin(aa) * r); } c.closePath(); c.fill(); }
  else if (em.kind === 'zzz') { c.fillStyle = '#8C7BE0'; c.font = '800 12px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('z', -5, 6); c.font = '800 9px system-ui, sans-serif'; c.fillText('z', 4, -1); c.font = '800 7px system-ui, sans-serif'; c.fillText('z', 9, -7); }
  else { c.fillStyle = '#FF9F43'; c.font = '800 18px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('!', 0, 7); }
  c.restore();
}
