// A card face as HTML: the pp look's PPFace rendered once, the viewer builds its tables as strings
import type { CardDef } from '@8bitgalaxy/engine';
import { isStructureType } from '@8bitgalaxy/engine';
import { h, render } from 'vue';
import PPFace from '../pp/PPFace.vue';

export interface FaceOptions {
  race?: string;
  turned?: boolean;
  altered?: boolean;
  /** what the Strong End's Ability does, printed under it after its Type */
  text?: { type: string; text: string };
  /** more classes and attributes of the Card element */
  attrs?: Record<string, string>;
  /** inside the Card, after the face */
  extra?: string;
}

const box = document.createElement('div');

export function faceHtml(def: CardDef, o: FaceOptions = {}): string {
  const extra = o.extra ? () => h('span', { innerHTML: o.extra, style: 'display: contents' }) : undefined;
  render(h(PPFace, { def, unit: !isStructureType(def.type), race: o.race, text: o.text, turned: o.turned, altered: o.altered, ...o.attrs }, extra), box);
  const html = box.innerHTML;
  render(null, box);
  return html;
}
