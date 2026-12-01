// How a Space Type looks: the fill and the edge of its tile, the board's FieldView and the Deck viewer alike
import type { SpaceType } from '@8bitgalaxy/engine';

export interface SpaceLook {
  fill: string;
  stroke: string;
  /** a word for the tile: the plain Space is just Space, `Hyper pass`, `Black hole` */
  name: string;
  /** the rules page of the Type, see [[Space]] */
  page: string;
}

export const SPACE_LOOK: Record<SpaceType, SpaceLook> = {
  normal: { fill: '#1c2a52', stroke: 'rgba(255, 255, 255, 0.7)', name: 'Space', page: 'Space' },
  belt: { fill: '#5a4632', stroke: 'rgba(255, 220, 160, 0.7)', name: 'Belt', page: 'Belt' },
  nebula: { fill: '#4a2a5e', stroke: 'rgba(220, 160, 255, 0.7)', name: 'Nebula', page: 'Nebula' },
  quasar: { fill: '#5e5420', stroke: 'rgba(255, 240, 140, 0.8)', name: 'Quasar', page: 'Quasar' },
  pulsar: { fill: '#1d4a5e', stroke: 'rgba(140, 220, 255, 0.8)', name: 'Pulsar', page: 'Pulsar' },
  hyperpass: { fill: '#5e1d4a', stroke: 'rgba(255, 140, 220, 0.8)', name: 'Hyper pass', page: 'HyperPass' },
  cache: { fill: '#26502a', stroke: 'rgba(160, 255, 170, 0.8)', name: 'Cache', page: 'Cache' },
  void: { fill: '#000', stroke: '#333', name: 'Void', page: 'Void' },
  blackhole: { fill: '#000', stroke: '#b07cff', name: 'Black hole', page: 'BlackHole' },
};

/** The CSS variables a tile's polygon reads: `fill: var(--sp-fill)` */
export const spaceVars = (type: SpaceType) => `--sp-fill: ${SPACE_LOOK[type].fill}; --sp-stroke: ${SPACE_LOOK[type].stroke}`;

/** The sky of a Type on its printed tile: stars, rocks, a cloud, rays, rings, a box, a hole */
const SKY: Partial<Record<SpaceType, string>> = {
  normal: [[14, 60], [50, 80], [30, 150], [48, 168], [12, 120], [40, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#fff" opacity=".8"/>`).join(''),
  belt: [[18, 70, 5], [44, 96, 7], [24, 140, 4], [48, 160, 3], [16, 112, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#a48b6a" opacity=".7"/>`).join(''),
  nebula: [[22, 76, 16], [42, 120, 18], [24, 150, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#c9a0ff" opacity=".18"/>`).join(''),
  quasar: [0, 45, 90, 135].map((a) => `<line x1="31" y1="80" x2="31" y2="140" stroke="#fff3a0" stroke-opacity=".45" transform="rotate(${a} 31 110)"/>`).join(''),
  pulsar: [8, 16, 24].map((r) => `<circle cx="31" cy="110" r="${r}" fill="none" stroke="#9fe4ff" stroke-opacity="${0.6 - r / 60}"/>`).join(''),
  hyperpass: [26, 18, 10].map((r) => `<ellipse cx="31" cy="110" rx="${r}" ry="${r * 1.8}" fill="none" stroke="#ff9fdc" stroke-opacity=".35"/>`).join(''),
  cache: '<rect x="19" y="128" width="24" height="16" rx="2" fill="none" stroke="#a0ffaa" stroke-opacity=".6"/><line x1="19" y1="134" x2="43" y2="134" stroke="#a0ffaa" stroke-opacity=".6"/>',
  blackhole: '<circle cx="31" cy="110" r="22" fill="none" stroke="#b07cff" stroke-opacity=".5" stroke-width="3"/><circle cx="31" cy="110" r="12" fill="#000"/>',
};

/**
 * A Space tile as printed, an SVG: the pointed bar in its Type's colors, the Deposit `+2g` at the
 * point, the Length in the middle, the Price in a coin at the foot; the Deck gallery and the action panel alike
 */
export function tileSvg(t: { type: SpaceType; length: number; deposit?: string; price: number }): string {
  const look = SPACE_LOOK[t.type];
  const ink = t.type === 'void' ? '#888' : '#fff';
  return `<svg viewBox="0 0 62 190" font-family="'Press Start 2P', monospace" text-anchor="middle"><polygon points="1,19 31,1 61,19 61,189 1,189" fill="${look.fill}" stroke="${look.stroke}" stroke-width="${t.type === 'blackhole' ? 3 : 1.5}"/>${SKY[t.type] ?? ''}
    <text x="31" y="38" font-size="9" fill="${ink}">${t.deposit ?? ''}</text>
    <text x="31" y="118" font-size="22" fill="${ink}">${t.length || ''}</text>
    <circle cx="31" cy="172" r="9" fill="#000" fill-opacity=".45" stroke="#e8c860"/><text x="31" y="176" font-size="8" fill="#e8c860">${t.price}</text></svg>`;
}
