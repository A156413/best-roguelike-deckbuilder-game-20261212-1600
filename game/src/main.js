// main.js — boot, input (mouse + keyboard), turn animation, and the
// ?shot= demo states used for the entry screenshots.

import { Game } from "./engine.js";
import { render, floatText, $ } from "./render.js";
import { sfx } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || (Date.now() % 2147483647);
let game = new Game(seed);
const ui = { selected: null, targeting: false, showDeck: false, showMap: false, restMode: null, shopMode: null };

function draw() { render(game, ui); }
function resetUi() { ui.selected = null; ui.targeting = false; ui.restMode = null; ui.shopMode = null; }

// Turn the engine's fx queue into floating numbers + sounds.
function drainFx() {
  for (const fx of game.fx.splice(0)) {
    if (fx.kind === "hit") {
      sfx.hit();
      floatText(fx.amount > 0 ? `-${fx.amount}` : "Blocked", fx.amount > 0 ? "dmg" : "blk",
        $(`.enemy[data-uid="${fx.uid}"]`));
      const el = $(`.enemy[data-uid="${fx.uid}"] .enemy-art`);
      if (el) { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); }
    } else if (fx.kind === "hurt") {
      sfx.hurt();
      floatText(fx.amount > 0 ? `-${fx.amount}` : "Blocked!", fx.amount > 0 ? "hurt" : "blk", $(".hero"));
    } else if (fx.kind === "heal") { sfx.heal(); floatText(`+${fx.amount} HP`, "heal", $(".hero")); }
    else if (fx.kind === "block") { sfx.block(); floatText(`🛡️ +${fx.amount}`, "blk", $(".hero")); }
    else if (fx.kind === "play") sfx.play();
  }
}

function afterAction() {
  draw(); drainFx();
  if (game.screen === "win") sfx.win();
  if (game.screen === "over") sfx.lose();
  if (game.screen === "reward") sfx.coin();
}

function tryPlay(idx, targetUid) {
  const card = game.combat?.hand[idx];
  if (!card) return;
  if (game.needsTarget(card) && targetUid === undefined) {
    ui.selected = idx; ui.targeting = true; draw(); return;
  }
  if (game.playCard(idx, targetUid)) { resetUi(); afterAction(); }
  else { floatText("Not enough energy ⚡", "hurt", $(".energy-box")); }
}

async function endTurn() {
  const c = game.combat;
  if (!c || c.busy) return;
  c.busy = true; resetUi(); sfx.turn(); draw();
  for (const step of game.endTurnSteps()) {
    step();
    if (game.hp <= 0) { game.screen = "over"; break; }
    game.checkCombatEnd();
    draw(); drainFx();
    if (game.screen !== "combat") break;
    await new Promise((r) => setTimeout(r, 420));
  }
  if (game.combat) game.combat.busy = false;
  afterAction();
}

document.addEventListener("click", (ev) => {
  const act = ev.target.closest("[data-act]")?.dataset.act;
  const node = ev.target.closest("[data-node]");
  const handCard = ev.target.closest(".hand .card");
  const enemy = ev.target.closest(".enemy");
  const reward = ev.target.closest("[data-reward]");
  const upgrade = ev.target.closest("[data-upgrade]");
  const remove = ev.target.closest("[data-remove]");
  const buy = ev.target.closest("[data-buy]");
  const eventBtn = ev.target.closest("[data-event]");

  if (act === "start") { game.screen = "map"; sfx.coin(); draw(); return; }
  if (act === "restart") { game = new Game(Date.now() % 2147483647); resetUi(); ui.showDeck = ui.showMap = false; draw(); return; }
  if (act === "deck") { ui.showDeck = true; draw(); return; }
  if (act === "map") { if (game.screen !== "map") { ui.showMap = true; draw(); } return; }
  if (act === "close-overlay") { ui.showDeck = ui.showMap = false; draw(); return; }
  if (act === "end") { endTurn(); return; }
  if (act === "skip-reward") { game.takeReward(null); draw(); return; }
  if (act === "rest-heal") { game.restHeal(); sfx.heal(); draw(); return; }
  if (act === "rest-upgrade") { ui.restMode = "upgrade"; draw(); return; }
  if (act === "shop-remove") { ui.shopMode = "remove"; draw(); return; }
  if (act === "buy-relic") { if (game.buyRelic()) sfx.coin(); draw(); return; }
  if (act === "leave") { game.screen = "map"; resetUi(); draw(); return; }

  if (node && game.screen === "map" && !ui.showMap) {
    const id = node.dataset.node;
    if (game.reachable().some((n) => n.id === id)) { resetUi(); game.enterNode(id); afterAction(); }
    return;
  }
  if (reward) { game.takeReward(game.reward.choices[Number(reward.dataset.reward)]); sfx.coin(); draw(); return; }
  if (upgrade) { game.restUpgrade(Number(upgrade.dataset.upgrade)); resetUi(); sfx.coin(); draw(); return; }
  if (remove) { if (game.shopRemove(Number(remove.dataset.remove))) sfx.coin(); ui.shopMode = null; draw(); return; }
  if (buy) { if (game.buyCard(Number(buy.dataset.buy))) sfx.coin(); draw(); return; }
  if (eventBtn) { game.resolveEvent(Number(eventBtn.dataset.event)); afterAction(); return; }
  if (enemy && ui.targeting && game.screen === "combat") {
    tryPlay(ui.selected, Number(enemy.dataset.uid)); return;
  }
  if (handCard && game.screen === "combat") {
    tryPlay(Number(handCard.dataset.idx)); return;
  }
});

document.addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (k === "escape") { ui.showDeck = ui.showMap = false; resetUi(); draw(); return; }
  if (k === "d") { ui.showDeck = !ui.showDeck; draw(); return; }
  if (k === "m") { ui.showMap = !ui.showMap; draw(); return; }
  if (game.screen === "title" && (k === "enter" || k === " ")) { game.screen = "map"; draw(); return; }
  if (game.screen !== "combat") return;
  if (k === "e") { endTurn(); return; }
  const n = Number(k);
  if (n >= 1 && n <= 9 && game.combat.hand[n - 1]) {
    if (ui.targeting) {
      const alive = game.combat.enemies.filter((e) => e.hp > 0);
      if (alive[n - 1]) tryPlay(ui.selected, alive[n - 1].uid);
    } else tryPlay(n - 1);
  }
});

// ---- screenshot demo states: real game states, seeded, mid-action ----
function setupShot(kind) {
  game = new Game(20261212);
  if (kind === "combat") {
    game.floor = 4; game.hp = 54; game.gold = 137;
    game.relics = ["brass_compass", "ember_vial", "tide_pearl"];
    game.deck.push({ id: "riptide", up: false }, { id: "heavy_quill", up: true },
                   { id: "annotated", up: false }, { id: "bramble_ink", up: false });
    game.startCombat("battle");
    // Stage a readable hand + a wounded enemy with statuses showing.
    game.combat.hand = [
      { id: "compass_cut", up: false }, { id: "paper_wall", up: true },
      { id: "ember_dart", up: false }, { id: "riptide", up: false },
      { id: "quick_sketch", up: false },
    ];
    game.combat.energy = 3; game.combat.block = 7; game.combat.str = 1;
    const [a, b] = game.combat.enemies;
    if (a) { a.hp = Math.max(4, a.hp - 14); a.vuln = 2; a.burn = 3; }
    if (b) { b.block = 8; b.weak = 1; }
    game.say("Kelp Witch grows stronger.");
    game.say("Played Compass Cut.");
  } else if (kind === "map") {
    game.floor = 3; game.hp = 58; game.gold = 121;
    game.relics = ["brass_compass", "gilded_quill"];
    game.deck.push({ id: "riptide", up: false }, { id: "salt_ward", up: true });
    // Walk a few floors so the road travelled shows on the chart.
    let cur = game.map.start;
    for (let f = 0; f < 3; f++) {
      const next = game.map.byId[cur.next[0]];
      next.done = true; game.nodeId = next.id; cur = next;
    }
    game.screen = "map";
  } else if (kind === "reward") {
    game.floor = 5; game.hp = 47; game.gold = 204;
    game.relics = ["ember_vial", "storm_lantern", "stone_heart"];
    game.deck.push({ id: "heavy_quill", up: true }, { id: "cinder_rain", up: false });
    game.reward = { gold: 68, choices: ["atlas_unbound", "living_map", "iron_binding"], relic: "Tide Pearl" };
    game.screen = "reward";
  } else if (kind === "boss") {
    game.floor = 9; game.hp = 63; game.maxHp = 84; game.gold = 88;
    game.relics = ["brass_compass", "ember_vial", "tide_pearl", "storm_lantern"];
    game.deck.push({ id: "atlas_unbound", up: true }, { id: "master_cartographer", up: false },
                   { id: "phoenix_ink", up: false }, { id: "iron_binding", up: false });
    game.startCombat("boss");
    game.combat.hand = [
      { id: "atlas_unbound", up: true }, { id: "paper_wall", up: true },
      { id: "annotated", up: true }, { id: "compass_cut", up: true },
      { id: "lantern_oil", up: false },
    ];
    game.combat.energy = 4; game.combat.maxEnergy = 4; game.combat.block = 11;
    const boss = game.combat.enemies[0];
    boss.hp = 84; boss.burn = 4; boss.vuln = 1; boss.str = 2;
    game.say("The Unmapped rises from the blank page.");
  }
  draw();
}

const shot = params.get("shot");
if (shot) setupShot(shot); else draw();
