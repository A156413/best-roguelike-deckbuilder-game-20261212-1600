// render.js — draws the whole game as DOM: title, branching map,
// combat arena with intent badges, reward / rest / shop / event screens,
// and the deck viewer overlay. main.js owns input and re-renders.

import { CARDS, RELICS, NODE_META } from "./data.js";

export const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

export function intentBadge(enemy, game) {
  const move = enemy.intent || game.intentOf(enemy);
  let icon = "❔", label = "";
  if (move.kind === "attack") {
    let dmg = move.dmg + enemy.str;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (game.combat && game.combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
    icon = "⚔️"; label = move.hits > 1 ? `${dmg}×${move.hits}` : `${dmg}`;
  } else if (move.kind === "defend") { icon = "🛡️"; label = `${move.block}`; }
  else if (move.kind === "buff") { icon = "⬆️"; label = `+${move.str} Str`; }
  else if (move.kind === "debuff") { icon = "🌀"; label = move.weak ? `Weak ${move.weak}` : `Vuln ${move.vuln}`; }
  return `<div class="intent" title="Intent: ${move.kind}">${icon}<span>${label}</span></div>`;
}

function statusPips(e) {
  const pips = [];
  if (e.block > 0) pips.push(`<span class="pip block">🛡️ ${e.block}</span>`);
  if (e.str > 0) pips.push(`<span class="pip str">💪 ${e.str}</span>`);
  if (e.weak > 0) pips.push(`<span class="pip weak">🫠 Weak ${e.weak}</span>`);
  if (e.vuln > 0) pips.push(`<span class="pip vuln">🎯 Vuln ${e.vuln}</span>`);
  if (e.burn > 0) pips.push(`<span class="pip burn">🔥 Burn ${e.burn}</span>`);
  return pips.length ? `<div class="pips">${pips.join("")}</div>` : "";
}

export function cardHtml(game, card, opts = {}) {
  const def = CARDS[card.id];
  const cost = game.cardCost(card);
  const playable = opts.playable;
  const sel = opts.selected ? " selected" : "";
  const dis = opts.disabled ? " disabled" : "";
  const key = opts.keyLabel ? `<span class="keyhint">${opts.keyLabel}</span>` : "";
  return `<div class="card rarity-${def.rarity}${sel}${dis}" data-idx="${opts.idx ?? ""}"
      style="--hue:${def.hue}" title="${esc(def.name)}">
    <div class="card-cost">${cost}</div>${key}
    <div class="card-name">${esc(def.name)}${card.up ? "+" : ""}</div>
    <div class="card-art"><span class="card-icon">${def.icon}</span></div>
    <div class="card-type">${def.type} · ${def.rarity}</div>
    <div class="card-text">${esc(def.text)}</div>
    ${playable === false ? '<div class="card-dim"></div>' : ""}
  </div>`;
}

function topBar(game) {
  const relics = game.relics.map((id) =>
    `<span class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</span>`).join("");
  return `<header id="topbar">
    <div class="brand">🔥 CINDER ATLAS</div>
    <div class="stat hp">❤️ ${Math.max(0, game.hp)}<small>/${game.maxHp}</small></div>
    <div class="stat gold">🪙 ${game.gold}</div>
    <div class="stat floor">🗺️ Floor ${Math.min(game.floor, 9)}<small>/9</small></div>
    <div class="relics">${relics}</div>
    <button class="topbtn" data-act="deck">🂠 Deck (${game.deck.length})</button>
    <button class="topbtn" data-act="map">🧭 Map</button>
  </header>`;
}

function titleScreen(game) {
  return `<div class="screen title-screen">
    <div class="title-art">🌋🗺️🔥</div>
    <h1>CINDER ATLAS</h1>
    <p class="tagline">You are the last cartographer of a coast that burns and
    redraws itself. Chart a path through nine floors of tide-beasts, build a
    deck of burning ink, and face <b>The Unmapped</b> — the blank page that
    eats maps.</p>
    <div class="howto">
      <div>🃏 <b>Play cards</b> — click a card, then click an enemy. Keys 1–9 work too.</div>
      <div>⚡ <b>Energy</b> — 3 per turn. Watch the intent badge above each enemy.</div>
      <div>🧭 <b>Choose your road</b> — elites and traders hide off the safe path.</div>
      <div>⌨️ <b>E</b> end turn · <b>D</b> deck · <b>M</b> map</div>
    </div>
    <button class="bigbtn" data-act="start">⛵ Begin the run</button>
    <p class="seed">seed ${game.seed}</p>
  </div>`;
}

function mapScreen(game) {
  const W = 980, rowH = 56, H = rowH * 10 + 20;
  const pos = {};
  const place = (node) => {
    const row = node.kind === "boss" ? [node] : node.kind === "start" ? [node] : game.map.floors[node.floor];
    const i = row.indexOf(node);
    const x = row.length === 1 ? W / 2 : 110 + (W - 220) * (i / (row.length - 1));
    const y = H - 44 - (node.floor + 1) * rowH;
    pos[node.id] = { x, y };
  };
  [game.map.start, ...game.map.floors.flat(), game.map.boss].forEach(place);
  const reachable = new Set(game.reachable().map((n) => n.id));
  let edges = "";
  for (const node of [game.map.start, ...game.map.floors.flat()]) {
    for (const nextId of node.next) {
      const a = pos[node.id], b = pos[nextId];
      const hot = node.id === game.nodeId && reachable.has(nextId);
      edges += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="edge${hot ? " hot" : ""}"/>`;
    }
  }
  let nodes = "";
  for (const node of [game.map.start, ...game.map.floors.flat(), game.map.boss]) {
    const p = pos[node.id], meta = NODE_META[node.kind];
    const cls = ["mapnode", node.kind,
      node.id === game.nodeId ? "here" : "",
      reachable.has(node.id) ? "reachable" : "",
      node.done && node.id !== game.nodeId ? "done" : ""].join(" ");
    nodes += `<g class="${cls}" data-node="${node.id}" transform="translate(${p.x},${p.y})">
      <circle r="${node.kind === "boss" ? 27 : 20}"></circle>
      <text class="node-icon" y="6">${meta.icon}</text>
      <text class="node-label" y="${node.kind === "boss" ? 42 : 34}">${meta.label}</text>
    </g>`;
  }
  return `<div class="screen map-screen">
    <h2>🧭 Chart your course</h2>
    <p class="sub">Glowing rooms are reachable. The road ends at <b>The Unmapped</b> 🗿 — every run ends there, one way or another.</p>
    <svg id="mapsvg" viewBox="0 0 ${W} ${H}">${edges}${nodes}</svg>
  </div>`;
}

function combatScreen(game, ui) {
  const c = game.combat;
  const enemies = c.enemies.map((e) => {
    const dead = e.hp <= 0;
    const pct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    return `<div class="enemy${dead ? " dead" : ""}${ui.targeting && !dead ? " targetable" : ""}"
        data-uid="${e.uid}" style="--hue:${e.hue}">
      ${dead ? "" : intentBadge(e, game)}
      <div class="enemy-art">${e.icon}</div>
      <div class="enemy-name">${esc(e.name)}${e.boss ? " 👑" : ""}</div>
      <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
        <span>${Math.max(0, e.hp)} / ${e.maxHp}</span></div>
      ${statusPips(e)}
    </div>`;
  }).join("");
  const hand = c.hand.map((card, i) => cardHtml(game, card, {
    idx: i, keyLabel: i + 1,
    playable: game.canPlay(card),
    selected: ui.selected === i,
  })).join("");
  const energyPips = Array.from({ length: Math.max(c.maxEnergy, c.energy) }, (_, i) =>
    `<span class="orb${i < c.energy ? " full" : ""}"></span>`).join("");
  const playerPips = statusPips({ block: c.block, str: c.str, weak: c.weak, vuln: c.vuln, burn: 0 });
  return `<div class="screen combat-screen">
    <div class="arena">
      <div class="hero">
        <div class="hero-art">🧑‍🎨</div>
        <div class="enemy-name">The Cartographer</div>
        <div class="hpbar hero-hp"><div class="hpfill" style="width:${Math.max(0, Math.round(game.hp / game.maxHp * 100))}%"></div>
          <span>${Math.max(0, game.hp)} / ${game.maxHp}</span></div>
        ${playerPips}
        ${c.thorns ? `<div class="pips"><span class="pip str">🌿 Thorns ${c.thorns}</span></div>` : ""}
      </div>
      <div class="enemies">${enemies}</div>
    </div>
    <div class="combat-mid">
      <div class="pile" title="Draw pile">🂠<span>${c.drawPile.length}</span><label>Deck</label></div>
      <div class="energy-box">
        <div class="energy-num">⚡ ${c.energy}<small>/${c.maxEnergy}</small></div>
        <div class="orbs">${energyPips}</div>
        <label>Energy</label>
      </div>
      <div class="log">${game.log.slice(0, 3).map((l) => `<div>${esc(l)}</div>`).join("")}</div>
      <button class="endturn" data-act="end" ${c.busy ? "disabled" : ""}>End Turn ⏭️<small>E</small></button>
      <div class="pile" title="Discard pile">♻️<span>${c.discard.length}</span><label>Discard</label></div>
    </div>
    <div class="hand">${hand || '<div class="empty-hand">No cards in hand — end your turn.</div>'}</div>
    ${ui.targeting ? '<div class="target-hint">🎯 Choose a target… (Esc to cancel)</div>' : ""}
  </div>`;
}

function rewardScreen(game) {
  const r = game.reward;
  const cards = r.choices.map((id, i) =>
    `<div class="reward-card" data-reward="${i}">${cardHtml(game, { id, up: false })}</div>`).join("");
  return `<div class="screen reward-screen">
    <h2>🏆 Victory!</h2>
    <p class="sub">Spoils: <b class="gold-text">🪙 ${r.gold} gold</b>${r.relic ? ` · Relic: <b>${esc(r.relic)}</b>` : ""}</p>
    <p>Choose a card to add to your deck:</p>
    <div class="reward-row">${cards}</div>
    <button class="bigbtn ghost" data-act="skip-reward">Skip — keep the deck lean</button>
  </div>`;
}

function restScreen(game, ui) {
  const upgradable = game.deck.map((card, i) => ({ card, i })).filter(({ card }) => !card.up);
  const grid = ui.restMode === "upgrade"
    ? `<p>Choose a card to upgrade:</p><div class="deck-grid">${upgradable.map(({ card, i }) =>
        `<div class="deck-card" data-upgrade="${i}">${cardHtml(game, card)}</div>`).join("")}</div>`
    : `<div class="choice-row">
        <button class="choice" data-act="rest-heal">😴 Rest<small>Heal ${Math.round(game.maxHp * 0.3)} HP</small></button>
        <button class="choice" data-act="rest-upgrade">🔨 Smith<small>Upgrade a card</small></button>
      </div>`;
  return `<div class="screen rest-screen"><h2>🔥 Campfire</h2>
    <p class="sub">Embers, salt pork, and a moment to breathe. HP ${game.hp}/${game.maxHp}.</p>${grid}</div>`;
}

function shopScreen(game, ui) {
  const s = game.shopStock;
  const cards = s.cards.map((item, i) => `<div class="shop-item${item.sold ? " sold" : ""}">
      ${cardHtml(game, { id: item.id, up: false })}
      <button class="buybtn" data-buy="${i}" ${item.sold || game.gold < item.price ? "disabled" : ""}>
        ${item.sold ? "Sold" : `🪙 ${item.price}`}</button></div>`).join("");
  const relic = s.relic ? `<div class="shop-relic${s.relic.sold ? " sold" : ""}">
      <div class="relic-big">${RELICS[s.relic.id].icon}</div>
      <b>${esc(RELICS[s.relic.id].name)}</b><p>${esc(RELICS[s.relic.id].text)}</p>
      <button class="buybtn" data-act="buy-relic" ${s.relic.sold || game.gold < s.relic.price ? "disabled" : ""}>
        ${s.relic.sold ? "Sold" : `🪙 ${s.relic.price}`}</button></div>` : "";
  const removeGrid = ui.shopMode === "remove"
    ? `<p>Choose a card to remove forever:</p><div class="deck-grid">${game.deck.map((card, i) =>
        `<div class="deck-card" data-remove="${i}">${cardHtml(game, card)}</div>`).join("")}</div>`
    : "";
  return `<div class="screen shop-screen"><h2>🛒 The Tide Trader</h2>
    <p class="sub">"Maps, ink, and things the sea gave back." You have <b class="gold-text">🪙 ${game.gold}</b>.</p>
    <div class="shop-row">${cards}${relic}</div>
    <div class="choice-row">
      <button class="choice" data-act="shop-remove" ${s.removed || game.gold < s.removePrice ? "disabled" : ""}>
        ✂️ Card removal<small>${s.removed ? "Done" : `🪙 ${s.removePrice}`}</small></button>
      <button class="choice" data-act="leave">🚶 Leave<small>Back to the map</small></button>
    </div>${removeGrid}</div>`;
}

function eventScreen(game) {
  const ev = game.event;
  const body = ev.resolved
    ? `<p class="event-result">${esc(ev.resolved)}</p>
       <button class="bigbtn" data-act="leave">Continue 🧭</button>`
    : `<div class="choice-col">${ev.choices.map((ch, i) =>
        `<button class="choice wide" data-event="${i}" ${ch.need(game) ? "" : "disabled"}>${esc(ch.label)}</button>`).join("")}</div>`;
  return `<div class="screen event-screen"><div class="event-art">${ev.icon}</div>
    <h2>${esc(ev.title)}</h2><p class="sub event-body">${esc(ev.body)}</p>${body}</div>`;
}

function endScreen(game) {
  const won = game.screen === "win";
  const s = game.stats;
  return `<div class="screen end-screen">
    <div class="title-art">${won ? "👑🗺️✨" : "💀🌊🗺️"}</div>
    <h1>${won ? "THE COAST IS CHARTED" : "THE MAP GOES BLANK"}</h1>
    <p class="tagline">${won
      ? "The Unmapped folds into a single perfect page. Your atlas is complete — until the tide redraws it."
      : `You fell on floor ${game.floor}. The coast keeps your unfinished charts.`}</p>
    <div class="end-stats">
      <div>⚔️ Foes slain<b>${s.slain}</b></div>
      <div>🃏 Cards played<b>${s.cardsPlayed}</b></div>
      <div>🪙 Gold earned<b>${s.goldEarned}</b></div>
      <div>🂠 Final deck<b>${game.deck.length} cards</b></div>
    </div>
    <button class="bigbtn" data-act="restart">⛵ New run</button>
  </div>`;
}

export function deckOverlay(game) {
  const sorted = [...game.deck].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  return `<div id="overlay"><div class="overlay-panel">
    <h2>🂠 Your deck (${game.deck.length} cards)</h2>
    <div class="deck-grid">${sorted.map((card) => cardHtml(game, card)).join("")}</div>
    <button class="bigbtn" data-act="close-overlay">Close (Esc)</button>
  </div></div>`;
}

export function render(game, ui) {
  const app = $("#app");
  let html = "";
  if (game.screen !== "title") html += topBar(game);
  if (game.screen === "title") html += titleScreen(game);
  else if (game.screen === "map") html += mapScreen(game);
  else if (game.screen === "combat") html += combatScreen(game, ui);
  else if (game.screen === "reward") html += rewardScreen(game);
  else if (game.screen === "rest") html += restScreen(game, ui);
  else if (game.screen === "shop") html += shopScreen(game, ui);
  else if (game.screen === "event") html += eventScreen(game);
  else html += endScreen(game);
  if (ui.showDeck) html += deckOverlay(game);
  if (ui.showMap && game.screen !== "map" && game.screen !== "title") {
    html += `<div id="overlay"><div class="overlay-panel map-panel">${mapScreen(game)}
      <button class="bigbtn" data-act="close-overlay">Close (Esc)</button></div></div>`;
  }
  app.innerHTML = html;
}

// Floating damage / heal numbers over the arena.
export function floatText(text, cls, anchorEl) {
  const layer = $("#floaters");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `floater ${cls}`;
  el.textContent = text;
  const r = anchorEl ? anchorEl.getBoundingClientRect() : { left: innerWidth / 2, top: 200, width: 0 };
  el.style.left = `${r.left + r.width / 2 + (Math.random() * 40 - 20)}px`;
  el.style.top = `${r.top + 10}px`;
  layer.appendChild(el);
  setTimeout(() => el.remove(), 1150);
}
