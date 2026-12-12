// engine.js — run state, map generation, and the combat rules.
// Pure logic: no DOM here. render.js draws whatever this state says.

import { CARDS, STARTER_DECK, ENEMIES, ENCOUNTERS, RELICS, EVENTS } from "./data.js";

// Small deterministic RNG so ?seed= runs (and screenshots) are stable.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  constructor(seed = Date.now() % 2147483647) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.screen = "title"; // title | map | combat | reward | rest | shop | event | over | win
    this.hp = 78; this.maxHp = 78; this.gold = 99;
    this.deck = STARTER_DECK.map((id) => ({ id, up: false }));
    this.relics = [];
    this.floor = 0;
    this.map = this.buildMap();
    this.nodeId = "start";
    this.combat = null;
    this.reward = null;
    this.shopStock = null;
    this.event = null;
    this.log = [];
    this.stats = { slain: 0, cardsPlayed: 0, goldEarned: 0, turns: 0 };
    this.fx = []; // transient animation events for render.js
  }

  rand(n) { return Math.floor(this.rng() * n); }
  pick(arr) { return arr[this.rand(arr.length)]; }
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.rand(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }
  say(msg) { this.log.unshift(msg); this.log = this.log.slice(0, 6); }

  // ---- map: 8 floors of branching rooms, then the boss ----
  buildMap() {
    const floors = [];
    const kinds = ["battle", "battle", "battle", "event", "elite", "rest", "shop"];
    for (let f = 0; f < 8; f++) {
      const width = f === 0 ? 3 : 2 + this.rand(3); // 2..4 rooms
      const row = [];
      for (let i = 0; i < width; i++) {
        let kind;
        if (f === 0) kind = "battle";
        else if (f === 3) kind = this.pick(["rest", "shop", "event", "battle"]);
        else if (f === 6) kind = this.pick(["elite", "rest", "battle", "shop"]);
        else if (f === 7) kind = "rest";
        else kind = this.pick(kinds);
        row.push({ id: `f${f}n${i}`, floor: f, col: i, kind, next: [], done: false });
      }
      floors.push(row);
    }
    // Wire each room to 1-2 rooms on the next floor (nearest columns),
    // then guarantee every room has an incoming edge.
    for (let f = 0; f < floors.length - 1; f++) {
      const cur = floors[f], nxt = floors[f + 1];
      for (const node of cur) {
        const sorted = [...nxt].sort((a, b) =>
          Math.abs(a.col / Math.max(1, nxt.length - 1) - node.col / Math.max(1, cur.length - 1)) -
          Math.abs(b.col / Math.max(1, nxt.length - 1) - node.col / Math.max(1, cur.length - 1)));
        node.next.push(sorted[0].id);
        if (sorted[1] && this.rng() < 0.55) node.next.push(sorted[1].id);
      }
      for (const node of nxt) {
        if (!cur.some((c) => c.next.includes(node.id))) {
          this.pick(cur).next.push(node.id);
        }
      }
    }
    const boss = { id: "boss", floor: 8, col: 0, kind: "boss", next: [], done: false };
    for (const node of floors[7]) node.next = ["boss"];
    const start = { id: "start", floor: -1, col: 0, kind: "start", next: floors[0].map((n) => n.id), done: true };
    return { floors, boss, start, byId: Object.fromEntries([start, boss, ...floors.flat()].map((n) => [n.id, n])) };
  }

  reachable() {
    return this.map.byId[this.nodeId].next.map((id) => this.map.byId[id]);
  }

  enterNode(id) {
    const node = this.map.byId[id];
    this.nodeId = id;
    this.floor = node.floor + 1;
    if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
      this.startCombat(node.kind);
    } else if (node.kind === "rest") this.screen = "rest";
    else if (node.kind === "shop") { this.stockShop(); this.screen = "shop"; }
    else if (node.kind === "event") { this.event = { ...this.pick(EVENTS), resolved: null }; this.screen = "event"; }
    node.done = true;
  }

  // ---- combat ----
  startCombat(kind) {
    const pool = kind === "boss" ? ENCOUNTERS.boss
      : kind === "elite" ? ENCOUNTERS.elite
      : this.floor <= 3 ? ENCOUNTERS.early : ENCOUNTERS.mid;
    const scale = 1 + Math.max(0, this.floor - 3) * 0.06;
    const enemies = this.pick(pool).map((id, i) => {
      const base = ENEMIES[id];
      const hp = Math.round((base.hp[0] + this.rand(base.hp[1] - base.hp[0] + 1)) * (base.boss ? 1 : scale));
      return { uid: i, id, name: base.name, icon: base.icon, hue: base.hue, boss: !!base.boss,
               hp, maxHp: hp, block: 0, str: 0, weak: 0, vuln: 0, burn: 0,
               moves: base.moves, moveIdx: this.rand(base.moves.length), intent: null };
    });
    this.combat = {
      kind, enemies, turn: 0,
      drawPile: this.shuffle(this.deck.map((c) => ({ ...c }))),
      hand: [], discard: [], exhaust: [],
      energy: 0, maxEnergy: 3, block: 0, str: 0, weak: 0, vuln: 0,
      thorns: 0, regenBlock: 0, retainBlock: false, busy: false,
    };
    if (this.relics.includes("brass_compass")) this.combat.block += 6;
    if (this.relics.includes("ember_vial")) this.pick(enemies).burn += 2;
    this.screen = "combat";
    this.say(kind === "boss" ? "The Unmapped rises from the blank page." : "Enemies block the way!");
    this.beginPlayerTurn(true);
  }

  intentOf(enemy) { return enemy.moves[enemy.moveIdx % enemy.moves.length]; }

  beginPlayerTurn(first = false) {
    const c = this.combat;
    c.turn++; this.stats.turns++;
    if (!c.retainBlock) c.block = 0;
    c.block += c.regenBlock;
    c.energy = c.maxEnergy + (first && this.relics.includes("storm_lantern") ? 1 : 0);
    const drawCount = 5 + (first && this.relics.includes("tide_pearl") ? 1 : 0);
    this.drawCards(drawCount);
    for (const e of c.enemies) e.intent = this.intentOf(e);
  }

  drawCards(n) {
    const c = this.combat;
    for (let i = 0; i < n; i++) {
      if (c.hand.length >= 10) break;
      if (!c.drawPile.length) {
        if (!c.discard.length) break;
        c.drawPile = this.shuffle(c.discard); c.discard = [];
        this.say("Discard pile shuffled into the deck.");
      }
      c.hand.push(c.drawPile.pop());
    }
  }

  cardDef(card) { return CARDS[card.id]; }
  cardCost(card) {
    const def = this.cardDef(card);
    return card.up && def.upCost !== undefined ? def.upCost : def.cost;
  }
  cardFx(card) {
    const def = this.cardDef(card);
    return card.up && def.up ? { ...def.fx, ...def.up } : def.fx;
  }
  needsTarget(card) {
    const fx = this.cardFx(card);
    return !!(fx.dmg || fx.weak || fx.vuln || fx.burn) && !fx.allEnemies && !fx.randomTargets;
  }
  canPlay(card) { return this.combat && !this.combat.busy && this.cardCost(card) <= this.combat.energy; }

  playCard(handIdx, targetUid) {
    const c = this.combat;
    const card = c.hand[handIdx];
    if (!card || !this.canPlay(card)) return false;
    const fx = this.cardFx(card);
    const alive = c.enemies.filter((e) => e.hp > 0);
    let targets = [];
    if (fx.allEnemies) targets = alive;
    else if (this.needsTarget(card)) {
      const t = alive.find((e) => e.uid === targetUid) || alive[0];
      if (!t) return false;
      targets = [t];
    }
    c.energy -= this.cardCost(card);
    c.hand.splice(handIdx, 1);
    this.stats.cardsPlayed++;
    this.fx.push({ kind: "play", card: card.id, up: card.up });
    const hits = fx.hits || 1;
    if (fx.dmg) {
      for (let h = 0; h < hits; h++) {
        const pool = fx.randomTargets ? c.enemies.filter((e) => e.hp > 0) : targets;
        for (const t of pool) {
          if (t.hp <= 0) continue;
          let dmg = fx.dmg + c.str;
          if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
          if (t.vuln > 0) dmg = Math.floor(dmg * 1.5);
          this.damageEnemy(t, dmg);
        }
      }
    }
    for (const t of targets) {
      if (fx.weak) t.weak += fx.weak;
      if (fx.vuln) t.vuln += fx.vuln;
      if (fx.burn) t.burn += fx.burn;
    }
    if (fx.block) { c.block += fx.block; this.fx.push({ kind: "block", amount: fx.block }); }
    if (fx.energy) c.energy += fx.energy;
    if (fx.str) c.str += fx.str;
    if (fx.thorns) c.thorns += fx.thorns;
    if (fx.regenBlock) c.regenBlock += fx.regenBlock;
    if (fx.retainBlock) c.retainBlock = true;
    if (fx.maxEnergy) c.maxEnergy += fx.maxEnergy;
    if (fx.heal) { this.hp = Math.min(this.maxHp, this.hp + fx.heal); this.fx.push({ kind: "heal", amount: fx.heal }); }
    if (fx.copyHand && c.hand.length) c.hand.push({ ...this.pick(c.hand) });
    if (fx.draw) this.drawCards(fx.draw);
    const def = this.cardDef(card);
    if (fx.exhaustSelf || def.type === "power") c.exhaust.push(card);
    else c.discard.push(card);
    this.say(`Played ${def.name}${card.up ? "+" : ""}.`);
    this.checkCombatEnd();
    return true;
  }

  damageEnemy(enemy, dmg) {
    const blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    const dealt = dmg - blocked;
    enemy.hp -= dealt;
    this.fx.push({ kind: "hit", uid: enemy.uid, amount: dealt, blocked });
    if (enemy.hp <= 0 && !enemy.counted) { enemy.counted = true; this.stats.slain++; }
  }

  damagePlayer(dmg) {
    const c = this.combat;
    const blocked = Math.min(c.block, dmg);
    c.block -= blocked;
    const dealt = dmg - blocked;
    this.hp -= dealt;
    this.fx.push({ kind: "hurt", amount: dealt, blocked });
    return dealt;
  }

  // Enemy phase runs as a queue of steps so render.js can animate each.
  endTurnSteps() {
    const c = this.combat;
    const steps = [];
    steps.push(() => { c.discard.push(...c.hand); c.hand = []; });
    for (const e of c.enemies) {
      steps.push(() => {
        if (e.hp <= 0) return;
        if (e.burn > 0) { this.damageEnemy(e, e.burn); e.burn--; this.say(`${e.name} burns.`); }
        if (e.hp <= 0) return;
        e.block = 0;
        const move = this.intentOf(e);
        if (move.kind === "attack") {
          for (let h = 0; h < (move.hits || 1); h++) {
            let dmg = move.dmg + e.str;
            if (e.weak > 0) dmg = Math.floor(dmg * 0.75);
            if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
            this.damagePlayer(dmg);
            if (c.thorns > 0 && e.hp > 0) this.damageEnemy(e, c.thorns);
          }
          this.say(`${e.name} attacks!`);
        } else if (move.kind === "defend") {
          e.block += move.block; this.say(`${e.name} braces.`);
        } else if (move.kind === "buff") {
          e.str += move.str; this.say(`${e.name} grows stronger.`);
        } else if (move.kind === "debuff") {
          if (move.weak) c.weak += move.weak;
          if (move.vuln) c.vuln += move.vuln;
          this.say(`${e.name} hexes you.`);
        }
        e.moveIdx++;
        if (e.weak > 0) e.weak--;
        if (e.vuln > 0) e.vuln--;
      });
    }
    steps.push(() => {
      if (c.weak > 0) c.weak--;
      if (c.vuln > 0) c.vuln--;
      if (this.hp > 0 && c.enemies.some((e) => e.hp > 0)) this.beginPlayerTurn();
    });
    return steps;
  }

  checkCombatEnd() {
    const c = this.combat;
    if (!c || c.enemies.some((e) => e.hp > 0)) return false;
    if (this.hp <= 0) { this.screen = "over"; return true; }
    if (c.kind === "boss") { this.screen = "win"; return true; }
    let gold = c.kind === "elite" ? 55 + this.rand(30) : 18 + this.rand(22);
    if (this.relics.includes("gilded_quill")) gold = Math.round(gold * 1.25);
    this.gold += gold; this.stats.goldEarned += gold;
    const choices = [];
    const rarityRoll = () => { const r = this.rng(); return c.kind === "elite" ? (r < 0.45 ? "rare" : "uncommon") : r < 0.12 ? "rare" : r < 0.45 ? "uncommon" : "common"; };
    while (choices.length < 3) {
      const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarityRoll());
      const id = this.pick(pool);
      if (!choices.includes(id)) choices.push(id);
    }
    this.reward = { gold, choices, relic: c.kind === "elite" ? this.gainRandomRelic(true) : null };
    this.screen = "reward";
    return true;
  }

  takeReward(cardId) {
    if (cardId) { this.deck.push({ id: cardId, up: false }); this.say(`Added ${CARDS[cardId].name} to your deck.`); }
    this.reward = null;
    this.screen = "map";
  }

  // ---- rest / shop / event helpers ----
  restHeal() { const n = Math.round(this.maxHp * 0.3); this.hp = Math.min(this.maxHp, this.hp + n); this.screen = "map"; return n; }
  restUpgrade(handCardIdx) {
    const card = this.deck[handCardIdx];
    if (card && !card.up) card.up = true;
    this.screen = "map";
  }
  stockShop() {
    const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity !== "starter");
    const cards = [];
    while (cards.length < 4) {
      const id = this.pick(pool);
      if (cards.some((c) => c.id === id)) continue;
      const price = CARDS[id].rarity === "rare" ? 150 : CARDS[id].rarity === "uncommon" ? 95 : 55;
      cards.push({ id, price: price + this.rand(20), sold: false });
    }
    const relicPool = Object.keys(RELICS).filter((id) => !this.relics.includes(id));
    this.shopStock = { cards, relic: relicPool.length ? { id: this.pick(relicPool), price: 160, sold: false } : null, removePrice: 75, removed: false };
  }
  buyCard(i) {
    const item = this.shopStock.cards[i];
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price; item.sold = true;
    this.deck.push({ id: item.id, up: false });
    return true;
  }
  buyRelic() {
    const item = this.shopStock.relic;
    if (!item || item.sold || this.gold < item.price) return false;
    this.gold -= item.price; item.sold = true;
    this.applyRelic(item.id);
    return true;
  }
  shopRemove(deckIdx) {
    if (this.shopStock.removed || this.gold < this.shopStock.removePrice) return false;
    this.gold -= this.shopStock.removePrice; this.shopStock.removed = true;
    this.deck.splice(deckIdx, 1);
    return true;
  }
  applyRelic(id) {
    if (this.relics.includes(id)) return;
    this.relics.push(id);
    if (id === "stone_heart") { this.maxHp += 12; this.hp += 12; }
  }
  gainRandomRelic(silent = false) {
    const pool = Object.keys(RELICS).filter((id) => !this.relics.includes(id));
    if (!pool.length) return null;
    const id = this.pick(pool);
    this.applyRelic(id);
    if (!silent) this.say(`Gained relic: ${RELICS[id].name}.`);
    return RELICS[id].name;
  }
  upgradeRandomCard() {
    const pool = this.deck.filter((c) => !c.up);
    if (!pool.length) return null;
    const card = this.pick(pool); card.up = true;
    return `${CARDS[card.id].name} upgraded.`;
  }
  removeRandomCard() {
    if (this.deck.length <= 5) return null;
    const i = this.rand(this.deck.length);
    const [gone] = this.deck.splice(i, 1);
    return `${CARDS[gone.id].name} forgotten.`;
  }
  gainRareCard() {
    const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === "rare");
    const id = this.pick(pool);
    this.deck.push({ id, up: false });
    return `${CARDS[id].name} joins your deck.`;
  }
  resolveEvent(choiceIdx) {
    const choice = this.event.choices[choiceIdx];
    const api = {
      gainRandomRelic: () => this.gainRandomRelic(),
      upgradeRandomCard: () => this.upgradeRandomCard(),
      removeRandomCard: () => this.removeRandomCard(),
      gainRareCard: () => this.gainRareCard(),
    };
    this.event.resolved = choice.apply(this, api);
    if (this.hp <= 0) this.screen = "over";
  }
}
