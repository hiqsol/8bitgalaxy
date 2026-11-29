// The Deck viewer: deck.html of the client build, its cards drawn by the pp look's PPFace
import './deck.css';
import { initSkin, setSkin, type Skin, SKINS, skin } from '../skin/skin';
import './view';

// the card skin, adr/0005-card-skin.md: the legacy look or the corner badge, one click apart
initSkin();
const box = document.getElementById('skin')!;
function drawSkin() {
  box.innerHTML =
    '<b>Skin</b> ' + SKINS.map((s) => `<button class="chip${skin.value === s ? ' on' : ''}" data-skin-pick="${s}">${s}</button>`).join(' ');
}
box.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-skin-pick]');
  if (!b) return;
  setSkin(b.dataset.skinPick as Skin);
  drawSkin();
});
drawSkin();
