// data.js — every card, enemy, relic and event in Cinder Atlas.
// Original names and numbers throughout: you are a mapmaker whose ink
// burns, charting a coast that redraws itself each run.

export const CARD_TYPES = { attack: "Attack", skill: "Skill", power: "Power" };

// fx keys the engine understands:
//   dmg, hits, block, draw, energy, weak, vuln, burn (damage over time),
//   str (strength), heal, gold, exhaustSelf, allEnemies, retainBlock,
//   thorns, regen, maxEnergy, copyHand (duplicate a random hand card)
export const CARDS = {
  // --- starting deck ---
  ink_strike:   { name: "Ink Strike",   cost: 1, type: "attack", rarity: "starter", icon: "🖋️", hue: 18,
                  text: "Deal 6 damage.", fx: { dmg: 6 }, up: { dmg: 9 } },
  chart_guard:  { name: "Chart Guard",  cost: 1, type: "skill",  rarity: "starter", icon: "🗺️", hue: 210,
                  text: "Gain 5 Block.", fx: { block: 5 }, up: { block: 8 } },
  // --- common ---
  ember_dart:   { name: "Ember Dart",   cost: 0, type: "attack", rarity: "common", icon: "🔥", hue: 28,
                  text: "Deal 4 damage. Apply 1 Burn.", fx: { dmg: 4, burn: 1 }, up: { dmg: 6, burn: 2 } },
  tide_slap:    { name: "Tide Slap",    cost: 1, type: "attack", rarity: "common", icon: "🌊", hue: 195,
                  text: "Deal 7 damage. Draw 1 card.", fx: { dmg: 7, draw: 1 }, up: { dmg: 10, draw: 1 } },
  paper_wall:   { name: "Paper Wall",   cost: 1, type: "skill",  rarity: "common", icon: "📜", hue: 45,
                  text: "Gain 8 Block.", fx: { block: 8 }, up: { block: 12 } },
  quick_sketch: { name: "Quick Sketch", cost: 0, type: "skill",  rarity: "common", icon: "✏️", hue: 90,
                  text: "Draw 2 cards. Exhaust.", fx: { draw: 2, exhaustSelf: true }, up: { draw: 3, exhaustSelf: true } },
  salt_ward:    { name: "Salt Ward",    cost: 1, type: "skill",  rarity: "common", icon: "🧂", hue: 170,
                  text: "Gain 4 Block. Apply 1 Weak to ALL enemies.", fx: { block: 4, weak: 1, allEnemies: true },
                  up: { block: 7, weak: 1, allEnemies: true } },
  compass_cut:  { name: "Compass Cut",  cost: 1, type: "attack", rarity: "common", icon: "🧭", hue: 260,
                  text: "Deal 5 damage twice.", fx: { dmg: 5, hits: 2 }, up: { dmg: 7, hits: 2 } },
  lantern_oil:  { name: "Lantern Oil",  cost: 1, type: "skill",  rarity: "common", icon: "🏮", hue: 38,
                  text: "Gain 2 Energy. Exhaust.", fx: { energy: 2, exhaustSelf: true }, up: { energy: 2, draw: 1, exhaustSelf: true } },
  // --- uncommon ---
  riptide:      { name: "Riptide",      cost: 2, type: "attack", rarity: "uncommon", icon: "🌀", hue: 205,
                  text: "Deal 11 damage to ALL enemies.", fx: { dmg: 11, allEnemies: true }, up: { dmg: 15, allEnemies: true } },
  annotated:    { name: "Annotated",    cost: 1, type: "skill",  rarity: "uncommon", icon: "🔖", hue: 320,
                  text: "Apply 2 Vulnerable. Draw 1 card.", fx: { vuln: 2, draw: 1 }, up: { vuln: 3, draw: 1 } },
  bramble_ink:  { name: "Bramble Ink",  cost: 1, type: "power",  rarity: "uncommon", icon: "🌿", hue: 130,
                  text: "Whenever you are attacked, deal 3 damage back.", fx: { thorns: 3 }, up: { thorns: 5 } },
  second_wind:  { name: "Second Wind",  cost: 1, type: "skill",  rarity: "uncommon", icon: "💨", hue: 150,
                  text: "Heal 6 HP. Exhaust.", fx: { heal: 6, exhaustSelf: true }, up: { heal: 10, exhaustSelf: true } },
  heavy_quill:  { name: "Heavy Quill",  cost: 2, type: "attack", rarity: "uncommon", icon: "🪶", hue: 280,
                  text: "Deal 16 damage.", fx: { dmg: 16 }, up: { dmg: 22 } },
  margin_notes: { name: "Margin Notes", cost: 1, type: "power",  rarity: "uncommon", icon: "📝", hue: 55,
                  text: "At the start of your turn, gain 2 Block.", fx: { regenBlock: 2 }, up: { regenBlock: 4 } },
  cinder_rain:  { name: "Cinder Rain",  cost: 2, type: "attack", rarity: "uncommon", icon: "☄️", hue: 12,
                  text: "Deal 4 damage 3 times to random enemies.", fx: { dmg: 4, hits: 3, randomTargets: true },
                  up: { dmg: 5, hits: 3, randomTargets: true } },
  // --- rare ---
  atlas_unbound:{ name: "Atlas Unbound", cost: 3, type: "attack", rarity: "rare", icon: "🌋", hue: 0,
                  text: "Deal 24 to ALL enemies. Apply 2 Burn to ALL.", fx: { dmg: 24, burn: 2, allEnemies: true },
                  up: { dmg: 32, burn: 3, allEnemies: true } },
  master_cartographer: { name: "Master Cartographer", cost: 2, type: "power", rarity: "rare", icon: "👑", hue: 48,
                  text: "Gain 1 Energy at the start of each turn.", fx: { maxEnergy: 1 }, up: { maxEnergy: 1, draw: 2 } },
  living_map:   { name: "Living Map",   cost: 1, type: "skill",  rarity: "rare", icon: "🦋", hue: 290,
                  text: "Duplicate a random card in your hand. Draw 1.", fx: { copyHand: true, draw: 1 },
                  up: { copyHand: true, draw: 2 }, upCost: 0 },
  iron_binding: { name: "Iron Binding", cost: 2, type: "power",  rarity: "rare", icon: "⛓️", hue: 230,
                  text: "Your Block no longer expires. Gain 6 Block.", fx: { retainBlock: true, block: 6 },
                  up: { retainBlock: true, block: 12 } },
  phoenix_ink:  { name: "Phoenix Ink",  cost: 2, type: "skill",  rarity: "rare", icon: "🦅", hue: 24,
                  text: "Heal 12 HP. Gain 1 Strength. Exhaust.", fx: { heal: 12, str: 1, exhaustSelf: true },
                  up: { heal: 16, str: 2, exhaustSelf: true } },
};

export const STARTER_DECK = [
  "ink_strike", "ink_strike", "ink_strike", "ink_strike", "ink_strike",
  "chart_guard", "chart_guard", "chart_guard", "chart_guard",
  "ember_dart", "quick_sketch",
];

// Enemy move patterns: each enemy cycles/shuffles its moves; the intent
// shown to the player is always the move it will actually take.
export const ENEMIES = {
  silt_crab:   { name: "Silt Crab",     icon: "🦀", hp: [26, 32], hue: 16,  moves: [
    { kind: "attack", dmg: 7 }, { kind: "defend", block: 8 }, { kind: "attack", dmg: 10 } ] },
  gull_shade:  { name: "Gull Shade",    icon: "🕊️", hp: [20, 26], hue: 210, moves: [
    { kind: "attack", dmg: 5, hits: 2 }, { kind: "debuff", weak: 1 }, { kind: "attack", dmg: 8 } ] },
  kelp_witch:  { name: "Kelp Witch",    icon: "🧙", hp: [30, 38], hue: 140, moves: [
    { kind: "buff", str: 2 }, { kind: "attack", dmg: 9 }, { kind: "debuff", vuln: 1 } ] },
  drowned_bell:{ name: "Drowned Bell",  icon: "🔔", hp: [38, 46], hue: 45,  moves: [
    { kind: "attack", dmg: 12 }, { kind: "defend", block: 12 }, { kind: "attack", dmg: 6, hits: 2 } ] },
  reef_hound:  { name: "Reef Hound",    icon: "🐺", hp: [24, 30], hue: 265, moves: [
    { kind: "attack", dmg: 6, hits: 2 }, { kind: "attack", dmg: 11 }, { kind: "buff", str: 1 } ] },
  ink_leviathan:{ name: "Ink Leviathan", icon: "🐙", hp: [52, 62], hue: 285, elite: true, moves: [
    { kind: "attack", dmg: 14 }, { kind: "debuff", weak: 2 }, { kind: "attack", dmg: 7, hits: 3 }, { kind: "defend", block: 14 } ] },
  brass_oracle:{ name: "Brass Oracle",  icon: "🔮", hp: [48, 58], hue: 40,  elite: true, moves: [
    { kind: "buff", str: 3 }, { kind: "attack", dmg: 16 }, { kind: "debuff", vuln: 2 }, { kind: "attack", dmg: 18 } ] },
  the_unmapped:{ name: "The Unmapped",  icon: "🗿", hp: [118, 118], hue: 350, boss: true, moves: [
    { kind: "attack", dmg: 11, hits: 2 }, { kind: "buff", str: 2 }, { kind: "attack", dmg: 20 },
    { kind: "debuff", weak: 2, vuln: 1 }, { kind: "defend", block: 20 }, { kind: "attack", dmg: 9, hits: 3 } ] },
};

export const ENCOUNTERS = {
  early: [["silt_crab"], ["gull_shade", "gull_shade"], ["reef_hound"], ["silt_crab", "gull_shade"]],
  mid:   [["kelp_witch", "reef_hound"], ["drowned_bell"], ["kelp_witch", "gull_shade", "gull_shade"],
          ["reef_hound", "reef_hound"], ["drowned_bell", "gull_shade"]],
  elite: [["ink_leviathan"], ["brass_oracle"], ["ink_leviathan", "gull_shade"]],
  boss:  [["the_unmapped"]],
};

export const RELICS = {
  brass_compass: { name: "Brass Compass", icon: "🧭", text: "Start each combat with 6 Block." },
  ember_vial:    { name: "Ember Vial",    icon: "🧪", text: "Start each combat: apply 2 Burn to a random enemy." },
  tide_pearl:    { name: "Tide Pearl",    icon: "🦪", text: "Draw 1 extra card on your first turn." },
  gilded_quill:  { name: "Gilded Quill",  icon: "✒️", text: "Gain 25% more gold." },
  stone_heart:   { name: "Stone Heart",   icon: "🫀", text: "Raise max HP by 12 and heal 12." },
  storm_lantern: { name: "Storm Lantern", icon: "🏮", text: "Gain 1 Energy on your first turn." },
};

export const EVENTS = [
  { id: "shrine", icon: "⛩️", title: "Shrine of Tides",
    body: "A shrine of salt-crusted stone hums with the tide. An offering bowl waits, empty.",
    choices: [
      { label: "Offer 30 gold — heal 18 HP", need: (s) => s.gold >= 30,
        apply: (s) => { s.gold -= 30; s.hp = Math.min(s.maxHp, s.hp + 18); return "The tide washes your wounds clean. +18 HP."; } },
      { label: "Pray — gain a random relic, lose 6 HP", need: () => true,
        apply: (s, api) => { s.hp -= 6; const r = api.gainRandomRelic(); return r ? `The shrine answers with ${r}.` : "The shrine is silent."; } },
      { label: "Leave", need: () => true, apply: () => "You chart the shrine and move on." },
    ] },
  { id: "wreck", icon: "⚓", title: "Sunken Chart-Room",
    body: "A wrecked survey ship. Its chart-room is dry, and something glitters in the captain's desk.",
    choices: [
      { label: "Search the desk — gain 60 gold, take 5 damage", need: () => true,
        apply: (s) => { s.gold += 60; s.hp -= 5; return "Gold, and a splinter for your trouble."; } },
      { label: "Study the charts — upgrade a random card", need: () => true,
        apply: (s, api) => api.upgradeRandomCard() || "Your charts are already perfect." },
      { label: "Leave", need: () => true, apply: () => "The wreck keeps its secrets." },
    ] },
  { id: "ferryman", icon: "🚣", title: "The Ferryman",
    body: "\"One coin for the crossing,\" says a figure poling a boat of folded maps. \"Or one memory.\"",
    choices: [
      { label: "Pay 40 gold — remove a card from your deck", need: (s) => s.gold >= 40,
        apply: (s, api) => { s.gold -= 40; return api.removeRandomCard() || "Nothing to forget."; } },
      { label: "Give a memory — lose 8 max HP, gain a rare card", need: () => true,
        apply: (s, api) => { s.maxHp -= 8; s.hp = Math.min(s.hp, s.maxHp); return api.gainRareCard(); } },
      { label: "Swim — lose 4 HP", need: () => true,
        apply: (s) => { s.hp -= 4; return "Cold. Very cold. You make it across."; } },
    ] },
];

export const NODE_META = {
  battle: { icon: "⚔️", label: "Battle" },
  elite:  { icon: "💀", label: "Elite" },
  rest:   { icon: "🔥", label: "Campfire" },
  shop:   { icon: "🛒", label: "Trader" },
  event:  { icon: "❓", label: "Unknown" },
  boss:   { icon: "🗿", label: "The Unmapped" },
  start:  { icon: "⛵", label: "Landfall" },
};
