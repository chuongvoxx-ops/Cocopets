/* ---------- the page's shell (v626 HS) ----------
   The pet's house (its rooms, furniture, decorating, the mansion view, the farm room, the window, the sun and the
   night) is gone: Cocopets Town (24a) is the game's one main screen. This is what the rest of the page still reaches
   for: its fixed elements, and layout(), which keeps the toasts and hints just under the top bar. */
const appEl = $('#app');
const hudEl = $('#hud'), dockEl = $('#dock'), toastEl = $('#toast'), hintEl = $('#hint');
const trayEl = $('#tray'), trayInner = $('#trayInner');
const sheetWrap = $('#sheetWrap'), sheetEl = $('#sheet');
const introEl = $('#intro'), splashEl = $('#splash'), bootEl = $('#bootLoad');
function layout() {
  const top = (appEl.classList.contains('playing') ? hudEl.getBoundingClientRect().bottom : 110) + 10;
  toastEl.style.top = top.toFixed(0) + 'px'; hintEl.style.top = top.toFixed(0) + 'px';
}
/* the loading view in the page itself (body.html #bootLoad): shown from the first byte while the script loads, so the
   page never flashes anything else; the start-up loading (12b BootLoad) takes it over for a returning player, and it
   goes as soon as the egg or the town is showing */
function bootDone() { if (!bootEl || bootEl.hidden || bootEl.dataset.held) return; bootEl.classList.add('out'); setTimeout(() => { bootEl.hidden = true; }, 450); }
