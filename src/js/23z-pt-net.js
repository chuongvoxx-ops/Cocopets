/* ---------- v721 PT: the town's net ----------
   The town is the first thing the game shows. Should a phone ever close the page while the new town opens, twice running, the next start shows the town as it was before
   (window.__PT = 0, HUB_OLD) and says so in one line; the start after that tries the new one again. A start counts as gone well after 40 s, when a stage opens, or when the page is left the usual way. ---------- */
const PT_NET = (() => {
  if (typeof window === 'undefined') return { old: false }; const K = 'cocoTownTry', get = () => { try { return +localStorage.getItem(K) || 0; } catch (e) { return 0; } }, put = n => { try { if (n) localStorage.setItem(K, n); else localStorage.removeItem(K); } catch (e) {} };
  const n = get(), old = n >= 2 && window.__PT === undefined; if (old) { window.__PT = 0; put(1); setTimeout(() => { try { toast('This is the simpler town: the new one closed the page twice. It is tried again next time.'); } catch (e) {} }, 9000); return { old, n }; } if (window.__PT === 0) return { old: false, n };
  put(n + 1); let done = false; const well = () => { if (done) return; done = true; clearInterval(iv); put(0); }, t0 = performance.now(), iv = setInterval(() => { let open = false; try { open = typeof arc !== 'undefined' && !!(arc && arc.open); } catch (e) {} if (open || (!document.hidden && performance.now() - t0 > 40000)) well(); }, 1000);
  window.addEventListener('pagehide', well); return { old, n, well };
})();
