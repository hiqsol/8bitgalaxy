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
