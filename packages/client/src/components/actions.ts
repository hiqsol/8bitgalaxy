import type { ActionKind } from '@8bitgalaxy/engine';

export const ACTION_KINDS: Record<ActionKind, string> = {
  move: 'Move',
  attack: 'Attack',
  explore: 'Explore',
  research: 'Research',
  create: 'Create',
  upgrade: 'Upgrade',
  recover: 'Recover',
  extract: 'Extract',
  recycle: 'Recycle',
  manage: 'Manage',
  landing: 'Landing',
};

/** How to draft each action, shown in the action panel */
export const ACTION_HINTS: Record<ActionKind, string> = {
  move: 'Pick the destination Star, select the Actors in the source that move, optionally cargo: a Tool is only cargo, any Ship carries it, as it carries Goods of the source to another Star; a Colony goes into or out of the World slot as cargo with Range 1, click the World slot to put it there. Requires Range only.',
  attack: 'Pick the target Star, select attacking cards: at least one Military Actor. Then the defender answers.',
  explore: 'Pick a hidden tile (or a rival hidden card). Needs a participant with Explore and its Cost in M or S power.',
  research: 'Click a Laboratory pile; the destination is the Star with your hub for the card. Costs the card Cost in S power.',
  create:
    'Click Factory piles. Actors: destination is the hub Star; Structures: source is the hub Star, destination where built. Settle: a Ship with Settle turns into a Colony or Base pile card in its Star, no hub.',
  upgrade: 'Pick the old card on the Field and click a Factory pile with the new one. Needs Upgrade and the hub.',
  recover: 'Pick a Damaged card, the source is the hub Star. Needs Recover and the hub. Costs its Level. A rival card becomes yours: a Structure in place, an Actor into your History; a World stays the Galaxy\'s.',
  extract:
    'Pick the Star of the Deposits: a Star you control with a card that prints +e or +g; a click on a Deposit or its Star with nothing selected starts it there. Needs Extract and Power of its Class: each 1 takes 1 Energy or Goods, up to the Deposits.',
  recycle:
    'Pick a card on the Field: your own, your wreck or a rival wreck in a Star you control. Needs Recycle and Power of its Class, P or S, equal to its Level. The card is Destroyed, its Level turns into Goods in its Star, up to the Star Capacity.',
  manage: "Add operations: rotate or shift cards in the destination Star, or shift piles. 1 power of the starter's Class each; a rival card needs Hijack and costs its Level.",
  landing:
    'Click your Units on the Field to land: they go to your Discard, a Hidden one unrevealed; no wreck. Requires Range only. With a Teleport participant, the World 6P, one of them goes into Hand, on top of the Reserve or into a free Unit Slot of a Star active for you instead.',
};
