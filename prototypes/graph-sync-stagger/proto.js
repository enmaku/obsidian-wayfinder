/**
 * PROTOTYPE — throwaway, not shipped. Question: when one sync brings several
 * changes, how should the graph play them back (with animations on)?
 *
 * Four variants of the same page, switchable via ?variant= and the bottom bar:
 *   A  All at once — what the plugin does today (baseline).
 *   B  Metronome — one change at a time, fixed gap.
 *   C  Time budget — one at a time, gaps shrink so the whole batch fits a budget.
 *   D  Map by map — each map's changes cascade quickly in a spotlight, pause between maps.
 *
 * The graph mimics src/graph.ts (same forces, same CSS, real map-separation.ts).
 * Build: npx esbuild prototypes/graph-sync-stagger/proto.js --bundle --format=iife \
 *          --outfile=prototypes/graph-sync-stagger/proto.bundle.js
 * Run:   open prototypes/graph-sync-stagger/index.html in Chrome.
 */
import { forceLink, forceManyBody, forceSimulation, forceX, forceY } from "d3-force";
import { mapSeparation } from "../../src/map-separation";

const SVG_NS = "http://www.w3.org/2000/svg";
const WAVE_AMP = 1.6;
const R_MAP = 20, R_OPEN = 9, R_CLOSED = 5;
const RING_BASE = 110, RING_STEP = 85, DISC_PAD = 60;

// ── variants ─────────────────────────────────────────────────────────────────

const VARIANTS = {
  A: { name: "All at once (today)" },
  B: { name: "Metronome" },
  C: { name: "Time budget" },
  D: { name: "Map by map + spotlight" },
};
const KEYS = Object.keys(VARIANTS);
const params = new URLSearchParams(location.search);
let variant = KEYS.includes(params.get("variant")) ? params.get("variant") : "B";

const tuning = {
  gap: 450, // B
  budget: 3500, // C
  minGap: 110, // C
  maxGap: 650, // C
  innerGap: 170, // D
  mapPause: 900, // D
  growIn: true,
  refitOnNewMap: true,
  refitOffscreen: true,
  animate: true,
};

// ── data model (a stand-in for MapTree/Ticket) ───────────────────────────────

const TYPES = ["grilling", "research", "prototype", "task"];
let nextNumber = 300;

function makeBase() {
  nextNumber = 300;
  const maps = [
    { id: "m:101", number: 101 },
    { id: "m:140", number: 140 },
    { id: "m:170", number: 170 },
  ];
  const t = (number, mapId, type, blockers = [], extra = {}) => ({
    id: `t:${number}`, number, mapId, type, closed: false, assigned: false, touched: 0,
    blockers: blockers.map((n) => `t:${n}`), ...extra,
  });
  const tickets = [
    t(102, "m:101", "grilling", [], { closed: true }),
    t(103, "m:101", "research", [], { closed: true }),
    t(104, "m:101", "task", [102]),
    t(105, "m:101", "task", [102, 103]),
    t(106, "m:101", "prototype", [103], { assigned: true }),
    t(107, "m:101", "task", [104]),
    t(108, "m:101", "task", [105]),
    t(109, "m:101", "task", [106, 107]),
    t(110, "m:101", "research", []),
    t(111, "m:101", "task", [110]),
    t(141, "m:140", "grilling", [], { closed: true }),
    t(142, "m:140", "research", [141]),
    t(143, "m:140", "task", [141]),
    t(144, "m:140", "task", [142, 143]),
    t(145, "m:140", "prototype", [141], { closed: true }),
    t(146, "m:140", "task", [145]),
    t(171, "m:170", "grilling", [], { closed: true }),
    t(172, "m:170", "task", [171], { closed: true }),
    t(173, "m:170", "task", [171]),
    t(174, "m:170", "task", [172, 173]),
  ];
  return { maps, tickets };
}

function clone(state) {
  return structuredClone(state);
}

/** Layer, frontier, blocked, map progress — what the real model derives. */
function derive(state) {
  const byId = new Map(state.tickets.map((t) => [t.id, t]));
  const layers = new Map();
  const layerOf = (t, seen = new Set()) => {
    if (layers.has(t.id)) return layers.get(t.id);
    if (seen.has(t.id)) return 0;
    seen.add(t.id);
    const inMap = t.blockers.map((b) => byId.get(b)).filter((b) => b && b.mapId === t.mapId);
    const layer = inMap.length ? 1 + Math.max(...inMap.map((b) => layerOf(b, seen))) : 0;
    layers.set(t.id, layer);
    return layer;
  };
  const tickets = state.tickets.map((t) => {
    const openBlockers = t.blockers.filter((b) => byId.has(b) && !byId.get(b).closed);
    return {
      ...t,
      layer: layerOf(t),
      openBlockers,
      frontier: !t.closed && openBlockers.length === 0 && !t.assigned,
    };
  });
  const maps = state.maps.map((m) => {
    const mine = tickets.filter((t) => t.mapId === m.id);
    return { ...m, total: mine.length, resolved: mine.filter((t) => t.closed).length, maxLayer: Math.max(0, ...mine.map((t) => t.layer)) };
  });
  const nodes = [
    ...maps.map((m) => ({ id: m.id, kind: "map", number: m.number, mapId: null, map: m, ticket: null, closed: false })),
    ...tickets.map((t) => ({ id: t.id, kind: "ticket", number: t.number, mapId: t.mapId, map: null, ticket: t, closed: t.closed })),
  ];
  const ids = new Set(nodes.map((n) => n.id));
  const links = [];
  for (const t of tickets) {
    const inMap = t.blockers.filter((b) => ids.has(b) && byId.get(b).mapId === t.mapId);
    if (inMap.length === 0 && ids.has(t.mapId)) links.push({ id: `${t.mapId}>${t.id}`, source: t.mapId, target: t.id, kind: "root" });
    for (const b of inMap) links.push({ id: `${b}>${t.id}`, source: b, target: t.id, kind: "block" });
  }
  return { nodes, links, maps, tickets };
}

// ── diff: one sync → ordered list of atomic steps ────────────────────────────

const KIND_ORDER = ["addMap", "addTicket", "addDep", "removeDep", "claim", "unclaim", "touch", "close", "reopen", "removeTicket"];
const KIND_LABEL = {
  addMap: "new map", addTicket: "new ticket", addDep: "new dependency", removeDep: "dependency removed",
  claim: "claimed", unclaim: "unclaimed", touch: "updated", close: "closed", reopen: "reopened", removeTicket: "removed",
};

function diff(prev, next) {
  const steps = [];
  const prevT = new Map(prev.tickets.map((t) => [t.id, t]));
  const nextT = new Map(next.tickets.map((t) => [t.id, t]));
  const prevM = new Set(prev.maps.map((m) => m.id));
  const nextLayers = new Map(derive(next).tickets.map((t) => [t.id, t.layer]));
  const prevLayers = new Map(derive(prev).tickets.map((t) => [t.id, t.layer]));
  const mapOf = (id) => (nextT.get(id) ?? prevT.get(id))?.mapId ?? id;

  for (const m of next.maps) {
    if (!prevM.has(m.id)) steps.push({ kind: "addMap", id: m.id, number: m.number, map: m.id, layer: -1, apply: (s) => s.maps.push({ ...m }) });
  }
  for (const t of next.tickets) {
    const old = prevT.get(t.id);
    const layer = nextLayers.get(t.id) ?? 0;
    const base = { id: t.id, number: t.number, map: t.mapId, layer };
    if (!old) {
      steps.push({ ...base, kind: "addTicket", apply: (s) => {
        const have = new Set(s.tickets.map((x) => x.id));
        s.tickets.push({ ...t, blockers: t.blockers.filter((b) => have.has(b)) });
      } });
      continue;
    }
    for (const b of t.blockers) {
      if (!old.blockers.includes(b)) steps.push({ ...base, kind: "addDep", from: b, apply: (s) => find(s, t.id)?.blockers.push(b) });
    }
    for (const b of old.blockers) {
      if (!t.blockers.includes(b)) steps.push({ ...base, kind: "removeDep", from: b, apply: (s) => { const x = find(s, t.id); if (x) x.blockers = x.blockers.filter((y) => y !== b); } });
    }
    if (!old.assigned && t.assigned) steps.push({ ...base, kind: "claim", apply: (s) => set(s, t.id, { assigned: true }) });
    if (old.assigned && !t.assigned) steps.push({ ...base, kind: "unclaim", apply: (s) => set(s, t.id, { assigned: false }) });
    if (old.touched !== t.touched) steps.push({ ...base, kind: "touch", apply: (s) => set(s, t.id, { touched: t.touched }) });
    if (!old.closed && t.closed) steps.push({ ...base, kind: "close", apply: (s) => set(s, t.id, { closed: true }) });
    if (old.closed && !t.closed) steps.push({ ...base, kind: "reopen", apply: (s) => set(s, t.id, { closed: false }) });
  }
  for (const t of prev.tickets) {
    if (!nextT.has(t.id)) steps.push({ kind: "removeTicket", id: t.id, number: t.number, map: t.mapId, layer: prevLayers.get(t.id) ?? 0, apply: (s) => {
      s.tickets = s.tickets.filter((x) => x.id !== t.id);
      for (const x of s.tickets) x.blockers = x.blockers.filter((b) => b !== t.id);
    } });
  }
  // Causal order: maps, then tickets blockers-first, then edges, claims, closes (inner rings first).
  steps.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.layer - b.layer || a.number - b.number);
  for (const s of steps) s.mapOf = mapOf(s.id);
  return steps;
}

function find(state, id) {
  return state.tickets.find((t) => t.id === id);
}
function set(state, id, patch) {
  const t = find(state, id);
  if (t) Object.assign(t, patch);
}

// ── scenarios: each maps the current state to "what GitHub says now" ────────

function frontierOf(state, mapId) {
  return derive(state).tickets.filter((t) => t.frontier && (!mapId || t.mapId === mapId));
}
function newTicket(s, mapId, blockers = [], type) {
  const number = nextNumber++;
  const t = { id: `t:${number}`, number, mapId, type: type ?? TYPES[number % TYPES.length], closed: false, assigned: false, touched: 0, blockers };
  s.tickets.push(t);
  return t;
}
function openTickets(s, mapId) {
  return s.tickets.filter((t) => !t.closed && (!mapId || t.mapId === mapId));
}

const SCENARIOS = {
  small: {
    name: "Small batch (~4)",
    run(s) {
      const f = frontierOf(s);
      if (f[0]) set(s, f[0].id, { closed: true });
      if (f[1]) set(s, f[1].id, { assigned: true });
      const anchor = openTickets(s)[0];
      newTicket(s, anchor?.mapId ?? s.maps[0].id, anchor ? [anchor.id] : []);
      const any = s.tickets[Math.floor(Math.random() * s.tickets.length)];
      any.touched++;
    },
  },
  busy: {
    name: "Busy sync (~10)",
    run(s) {
      const f = frontierOf(s);
      f.slice(0, 3).forEach((t) => set(s, t.id, { closed: true }));
      f.slice(3, 5).forEach((t) => set(s, t.id, { assigned: true }));
      const map = s.maps[Math.floor(Math.random() * s.maps.length)].id;
      const a = newTicket(s, map, openTickets(s, map).slice(-1).map((t) => t.id));
      const b = newTicket(s, map, [a.id]);
      newTicket(s, map, [b.id]);
      const o = openTickets(s);
      if (o.length > 2) o[o.length - 1].blockers.push(o[0].id);
    },
  },
  newMap: {
    name: "New map filed (1 + 7)",
    run(s) {
      const number = nextNumber++;
      const id = `m:${number}`;
      s.maps.push({ id, number });
      const g = newTicket(s, id, [], "grilling");
      const r1 = newTicket(s, id, [g.id], "research");
      const r2 = newTicket(s, id, [g.id], "research");
      const p = newTicket(s, id, [r1.id], "prototype");
      const t1 = newTicket(s, id, [p.id], "task");
      const t2 = newTicket(s, id, [r2.id], "task");
      newTicket(s, id, [t1.id, t2.id], "task");
    },
  },
  complete: {
    name: "A map completes",
    run(s) {
      // Close every open ticket in the map with the fewest open.
      const counts = s.maps.map((m) => ({ m, n: openTickets(s, m.id).length })).filter((x) => x.n > 0);
      counts.sort((a, b) => a.n - b.n);
      const target = counts[0]?.m;
      if (!target) return;
      for (const t of openTickets(s, target.id)) t.closed = true;
    },
  },
  firehose: {
    name: "Firehose (25+)",
    run(s) {
      for (const t of frontierOf(s).slice(0, 6)) set(s, t.id, { closed: true });
      for (const t of frontierOf(s).slice(0, 4)) set(s, t.id, { assigned: true });
      for (const m of s.maps) {
        let prev = openTickets(s, m.id).slice(-1).map((t) => t.id);
        for (let i = 0; i < 4; i++) prev = [newTicket(s, m.id, prev).id];
      }
      for (const t of s.tickets.slice(0, 6)) t.touched++;
    },
  },
};

// ── graph canvas (mirrors src/graph.ts, trimmed) ─────────────────────────────

function nodeBox(node) {
  const pad = 4;
  if (node.data.kind === "map") {
    const half = (`#${node.data.number}`.length * 6.6) / 2 + pad;
    return { l: -half, r: half, t: -node.r - pad, b: node.r + 22 + 6 + pad };
  }
  const width = `#${node.data.number}`.length * 6.2;
  const h = Math.max(node.r, 7) + pad;
  return { l: -node.r - pad, r: node.r + 4 + width + pad, t: -h, b: h };
}

function boxCollide() {
  let nodes = [];
  const force = (alpha) => {
    const boxes = nodes.map(nodeBox);
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j], ba = boxes[i], bb = boxes[j];
        const ax = a.x ?? 0, ay = a.y ?? 0, bx = b.x ?? 0, by = b.y ?? 0;
        const ox = Math.min(ax + ba.r, bx + bb.r) - Math.max(ax + ba.l, bx + bb.l);
        const oy = Math.min(ay + ba.b, by + bb.b) - Math.max(ay + ba.t, by + bb.t);
        if (ox <= 0 || oy <= 0) continue;
        const aFixed = a.fx != null, bFixed = b.fx != null;
        if (aFixed && bFixed) continue;
        const share = aFixed || bFixed ? 1 : 0.5;
        const k = Math.max(0.3, alpha) * 0.9;
        if (ox < oy) {
          const dir = ax + (ba.l + ba.r) / 2 <= bx + (bb.l + bb.r) / 2 ? -1 : 1;
          if (!aFixed) a.vx += dir * ox * share * k;
          if (!bFixed) b.vx -= dir * ox * share * k;
        } else {
          const dir = ay + (ba.t + ba.b) / 2 <= by + (bb.t + bb.b) / 2 ? -1 : 1;
          if (!aFixed) a.vy += dir * oy * share * k;
          if (!bFixed) b.vy -= dir * oy * share * k;
        }
      }
    }
  };
  force.initialize = (n) => (nodes = n);
  return force;
}

function radialLayers(byId) {
  let nodes = [];
  const force = (alpha) => {
    const all = byId();
    for (const node of nodes) {
      const { data } = node;
      if (data.kind !== "ticket" || !data.mapId) continue;
      const hub = all.get(data.mapId);
      if (!hub) continue;
      const dx = node.x - hub.x, dy = node.y - hub.y;
      const dist = Math.hypot(dx, dy) || 1;
      const pull = (RING_BASE + data.ticket.layer * RING_STEP - dist) * 0.12 * alpha;
      node.vx += (dx / dist) * pull;
      node.vy += (dy / dist) * pull;
    }
  };
  force.initialize = (n) => (nodes = n);
  return force;
}

const graph = {
  simNodes: new Map(),
  mapAnchors: new Map(),
  /** Final-state disc radius for maps still being filled in by a staggered sync. */
  plannedRadius: new Map(),
  links: [],
  nodeEls: new Map(),
  nodeSigs: new Map(),
  edgeEls: [],
  prevLinkIds: null,
  lastTopology: null,
  lastKey: null,
  lastMapIds: null,
  view: { x: 0, y: 0, k: 1 },
  waving: false,
  waveTime: 0,
  sim: forceSimulation().stop(),
};
graph.sim.on("tick", () => draw());

const svg = document.querySelector("svg.wf-graph-svg");
const viewport = svgEl(svg, "g", "wf-graph-viewport");
const edgesGroup = svgEl(viewport, "g", "wf-graph-edges");
const nodesGroup = svgEl(viewport, "g", "wf-graph-nodes");

function svgEl(parent, tag, cls) {
  const el = document.createElementNS(SVG_NS, tag);
  el.setAttribute("class", cls);
  parent.appendChild(el);
  return el;
}
const jitter = (n) => (Math.random() - 0.5) * n;
const round = (v) => Math.round((v ?? 0) * 10) / 10;

/**
 * One render, like GraphCanvas.mount(): `changes` says which nodes pulse (and how),
 * which are new (grow in) and which links are new (draw in).
 */
function mount(state, changes = { pulse: new Map(), entering: new Set() }) {
  const g = derive(state);
  const key = g.nodes.map((n) => `${n.id}:${n.closed ? 1 : 0}`).sort().join(",") + "|" + g.links.map((l) => l.id).sort().join(",");
  const topology = g.nodes.map((n) => n.id).sort().join(",") + "|" + g.links.map((l) => l.id).sort().join(",");
  const mapIds = g.maps.map((m) => m.id).join(",");
  const firstLayout = graph.lastKey === null || mapIds !== graph.lastMapIds;
  const reshaped = !firstLayout && topology !== graph.lastTopology;
  const resized = !firstLayout && !reshaped && key !== graph.lastKey;
  const initial = graph.lastKey === null;
  graph.lastKey = key;
  graph.lastTopology = topology;
  graph.lastMapIds = mapIds;

  reconcile(g);
  updateDom(g, changes);
  draw();

  if (firstLayout) {
    graph.sim.alpha(1);
    for (let i = 0; i < 160; i++) graph.sim.tick();
    for (const node of graph.simNodes.values()) {
      if (node.data.kind !== "map" || graph.mapAnchors.has(node.id)) continue;
      graph.mapAnchors.set(node.id, { x: node.x, y: node.y });
      node.fx = node.x;
      node.fy = node.y;
    }
    if (initial) fit();
    else if (tuning.refitOnNewMap) smoothFit();
    graph.sim.restart();
  } else if (reshaped) {
    graph.sim.alpha(0.3).restart();
  } else if (resized) {
    graph.sim.alpha(0.08).restart();
  }

  // Stand-in for the map-complete celebration: flare the hub's ring.
  for (const m of g.maps) {
    const was = graph.progress?.get(m.id);
    if (was && was.resolved < was.total && m.total > 0 && m.resolved === m.total && tuning.animate) {
      const el = graph.nodeEls.get(m.id);
      el?.classList.remove("wf-fx-flare");
      void el?.getBBox();
      el?.classList.add("wf-fx-flare");
    }
  }
  graph.progress = new Map(g.maps.map((m) => [m.id, { resolved: m.resolved, total: m.total }]));
  return g;
}

function reconcile(g) {
  const previous = graph.simNodes;
  const next = new Map();
  const parentOf = new Map();
  for (const link of g.links) if (!parentOf.has(link.target)) parentOf.set(link.target, link.source);
  const mapNodes = g.nodes.filter((n) => n.kind === "map");
  const spread = 150 * Math.sqrt(mapNodes.length);
  for (const data of [...mapNodes, ...g.nodes.filter((n) => n.kind !== "map")]) {
    let node = previous.get(data.id);
    if (!node) {
      node = { id: data.id, data, r: 0, vx: 0, vy: 0 };
      const anchor = next.get(parentOf.get(data.id) ?? "") ?? next.get(data.mapId ?? "");
      if (data.kind === "map") {
        const angle = (mapNodes.indexOf(data) / mapNodes.length) * Math.PI * 2;
        node.x = Math.cos(angle) * spread;
        node.y = Math.sin(angle) * spread;
      } else if (anchor) {
        node.x = anchor.x + jitter(40);
        node.y = anchor.y + jitter(40);
      } else {
        node.x = jitter(spread + 200);
        node.y = jitter(spread + 200);
      }
    }
    node.data = data;
    node.r = data.kind === "map" ? R_MAP : data.closed ? R_CLOSED : R_OPEN;
    const anchor = data.kind === "map" ? graph.mapAnchors.get(data.id) : undefined;
    if (anchor) {
      node.fx = anchor.x;
      node.fy = anchor.y;
    } else {
      node.fx = null;
      node.fy = null;
    }
    next.set(data.id, node);
  }
  graph.simNodes = next;
  graph.links = g.links.map((data) => ({ data, source: data.source, target: data.target }));
  graph.sim
    .nodes([...next.values()])
    .force("link", forceLink(graph.links).id((n) => n.id).distance((l) => (l.data.kind === "root" ? 70 : 60)))
    .force("radial", radialLayers(() => graph.simNodes))
    .force("charge", forceManyBody().strength(-340).distanceMax(450))
    .force("collide", boxCollide())
    .force(
      "separate",
      mapSeparation(
        (n) => (n.data.kind === "map" ? { map: n.id, hub: true } : n.data.mapId ? { map: n.data.mapId, hub: false } : null),
        (hub) => {
          const now = RING_BASE + hub.data.map.maxLayer * RING_STEP + DISC_PAD;
          return Math.max(hub.data.map.total ? now : R_MAP + DISC_PAD, graph.plannedRadius.get(hub.id) ?? 0);
        },
      ),
    )
    .force("x", forceX(0).strength((n) => (n.data.kind === "map" ? 0.16 : 0)))
    .force("y", forceY(0).strength((n) => (n.data.kind === "map" ? 0.16 : 0)));
}

function edgeClass(link) {
  const source = graph.simNodes.get(link.source)?.data;
  const target = graph.simNodes.get(link.target)?.data;
  const c = ["wf-gedge"];
  if (link.kind === "root") c.push("wf-gedge-root");
  else if (source && !source.closed) c.push("wf-gedge-blocking");
  if (target?.ticket?.frontier) c.push("wf-gedge-frontier");
  else if (source?.closed && target?.closed) c.push("wf-gedge-closed");
  else c.push("wf-gedge-open");
  return c.join(" ");
}

function updateDom(g, changes) {
  const prevLinks = graph.prevLinkIds;
  edgesGroup.replaceChildren();
  graph.edgeEls = graph.links.map((link) => {
    const el = svgEl(edgesGroup, "line", edgeClass(link.data));
    if (prevLinks && !prevLinks.has(link.data.id) && tuning.animate && tuning.growIn) el.classList.add("p-edge-enter");
    return { link, el };
  });
  graph.prevLinkIds = new Set(g.links.map((l) => l.id));

  const nextEls = new Map(), nextSigs = new Map();
  const order = [...g.nodes].sort((a, b) => Number(a.kind === "map") - Number(b.kind === "map") || Number(b.closed) - Number(a.closed));
  for (const data of order) {
    const node = graph.simNodes.get(data.id);
    const fresh = buildNode(node);
    const sig = fresh.outerHTML;
    const existing = graph.nodeEls.get(data.id);
    let el;
    if (existing && graph.nodeSigs.get(data.id) === sig) el = existing;
    else {
      if (existing) existing.replaceWith(fresh);
      else if (data.kind === "map") nodesGroup.appendChild(fresh);
      else nodesGroup.insertBefore(fresh, nodesGroup.querySelector(":scope > .wf-gnode-map"));
      el = fresh;
    }
    if (changes.entering.has(data.id) && tuning.animate && tuning.growIn) el.classList.add("p-enter");
    const pulse = changes.pulse.get(data.id);
    if (pulse && tuning.animate) {
      el.querySelector(":scope > .wf-gnode-pulse")?.remove();
      const ring = document.createElementNS(SVG_NS, "circle");
      ring.setAttribute("class", pulse === "claimed" ? "wf-gnode-pulse wf-gnode-pulse-claimed" : "wf-gnode-pulse");
      ring.setAttribute("r", String(node.r + 2));
      el.insertBefore(ring, el.querySelector(":scope > .wf-gnode-dot"));
    }
    nextEls.set(data.id, el);
    nextSigs.set(data.id, sig);
  }
  for (const [id, el] of graph.nodeEls) if (!nextEls.has(id)) el.remove();
  graph.nodeEls = nextEls;
  graph.nodeSigs = nextSigs;
}

function buildNode(node) {
  const data = node.data, ticket = data.ticket;
  const classes = ["wf-gnode", `wf-t-${ticket ? ticket.type : "map"}`];
  if (data.kind === "map") classes.push("wf-gnode-map");
  if (data.closed) classes.push("wf-gnode-closed");
  if (ticket?.frontier) classes.push("wf-gnode-frontier");
  if (!data.closed) classes.push("wf-gnode-open");
  if (ticket && !data.closed && ticket.openBlockers.length > 0) classes.push("wf-gnode-blocked");
  const g = document.createElementNS(SVG_NS, "g");
  g.setAttribute("class", classes.join(" "));
  g.dataset.id = data.id;
  if (data.kind === "map") {
    const ringR = node.r + 5;
    svgEl(g, "circle", "wf-gnode-track").setAttribute("r", ringR);
    const progress = svgEl(g, "circle", "wf-gnode-progress");
    progress.setAttribute("r", ringR);
    const c = 2 * Math.PI * ringR;
    const pct = data.map.total ? data.map.resolved / data.map.total : 0;
    progress.setAttribute("stroke-dasharray", `${c * pct} ${c}`);
    progress.setAttribute("transform", "rotate(-90)");
  }
  if (data.kind === "ticket") svgEl(g, "circle", "wf-gnode-halo").setAttribute("r", node.r + 3);
  svgEl(g, "circle", "wf-gnode-dot").setAttribute("r", node.r);
  if (ticket && !data.closed && ticket.assigned) {
    const s = node.r * 1.3;
    const icon = svgEl(g, "svg", "wf-gnode-claimed");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("x", -s / 2);
    icon.setAttribute("y", -s / 2);
    icon.setAttribute("width", s);
    icon.setAttribute("height", s);
    icon.innerHTML = '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" fill="none" stroke="currentColor"/><circle cx="12" cy="7" r="4" fill="none" stroke="currentColor"/>';
  }
  const label = svgEl(g, "text", "wf-gnode-label");
  label.textContent = `#${data.number}`;
  if (data.kind === "map") {
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("y", node.r + 22);
  } else {
    label.setAttribute("x", node.r + 4);
    label.setAttribute("dy", "0.35em");
  }
  return g;
}

function wobble(node) {
  if (!graph.waving) return [0, 0];
  const t = graph.waveTime;
  const a = node.x * 0.011 + node.y * 0.007 - t * 0.9;
  const b = node.y * 0.013 - node.x * 0.006 - t * 0.65;
  return [WAVE_AMP * (Math.sin(a) + 0.5 * Math.sin(b + 1.7)), WAVE_AMP * (Math.cos(b) + 0.5 * Math.cos(a + 0.9))];
}

function draw() {
  for (const [id, el] of graph.nodeEls) {
    const node = graph.simNodes.get(id);
    if (!node) continue;
    const [ox, oy] = wobble(node);
    el.setAttribute("transform", `translate(${round(node.x + ox)},${round(node.y + oy)})`);
  }
  for (const { link, el } of graph.edgeEls) {
    const s = link.source, t = link.target;
    if (typeof s !== "object" || typeof t !== "object") continue;
    const [sx, sy] = wobble(s), [tx, ty] = wobble(t);
    el.setAttribute("x1", round(s.x + sx));
    el.setAttribute("y1", round(s.y + sy));
    el.setAttribute("x2", round(t.x + tx));
    el.setAttribute("y2", round(t.y + ty));
  }
  checkOffscreen();
}

/**
 * New nodes are watched while the layout is still pushing them into place: if one's
 * dot or label leaves the view, the view eases out to fit everything again.
 */
const OFFSCREEN_WATCH_MS = 2000;
const watch = new Map(); // node id -> { until, entry }
function checkOffscreen() {
  if (!tuning.refitOffscreen || watch.size === 0) return;
  const now = performance.now();
  const { width, height } = svg.getBoundingClientRect();
  const { x, y, k } = graph.view;
  for (const [id, w] of watch) {
    const node = graph.simNodes.get(id);
    if (now > w.until || !node) {
      watch.delete(id);
      continue;
    }
    if (tween) continue; // the running refit re-aims at the live layout every frame
    const b = nodeBox(node);
    const off = x + (node.x + b.l) * k < 0 || y + (node.y + b.t) * k < 0 ||
      x + (node.x + b.r) * k > width || y + (node.y + b.b) * k > height;
    if (!off) continue;
    if (w.entry) w.entry.refit = (w.entry.refit ?? 0) + 1;
    refitCount++;
    renderPanel();
    smoothFit();
    return;
  }
}
let refitCount = 0;

function frame(ms) {
  graph.waveTime = ms / 1000;
  draw();
  if (graph.waving) requestAnimationFrame(frame);
}
function setWaving(on) {
  const was = graph.waving;
  graph.waving = on;
  svg.classList.toggle("is-waving", on);
  document.body.classList.toggle("wf-graph-still", !on);
  if (on && !was) requestAnimationFrame(frame);
  if (!on) draw();
}

function applyView() {
  viewport.setAttribute("transform", `translate(${round(graph.view.x)},${round(graph.view.y)}) scale(${graph.view.k})`);
}
/** The view that fits every node's dot and label, with a margin (so a fit never trips the off-screen check). */
function fitTarget() {
  const { width, height } = svg.getBoundingClientRect();
  const pad = 16;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const n of graph.simNodes.values()) {
    const b = nodeBox(n);
    minX = Math.min(minX, n.x + b.l - pad); maxX = Math.max(maxX, n.x + b.r + pad);
    minY = Math.min(minY, n.y + b.t - pad); maxY = Math.max(maxY, n.y + b.b + pad);
  }
  const k = Math.max(0.15, Math.min(width / (maxX - minX), height / (maxY - minY), 2));
  return { k, x: width / 2 - ((minX + maxX) / 2) * k, y: height / 2 - ((minY + maxY) / 2) * k };
}
function fit() {
  tween = null;
  graph.view = fitTarget();
  applyView();
}

/** Ease to the fit; the target is recomputed each frame since nodes are still moving. */
let tween = null;
function smoothFit() {
  if (!tuning.animate) return fit();
  tween = { from: { ...graph.view }, start: performance.now(), dur: 650 };
  requestAnimationFrame(tweenFrame);
}
function tweenFrame(now) {
  if (!tween) return;
  const { width, height } = svg.getBoundingClientRect();
  const p = Math.min(1, (now - tween.start) / tween.dur);
  const e = 1 - Math.pow(1 - p, 3);
  const to = fitTarget(), from = tween.from;
  // Interpolate the world point at the centre and the zoom (geometrically), not the raw translate.
  const center = (v) => [(width / 2 - v.x) / v.k, (height / 2 - v.y) / v.k];
  const [fx, fy] = center(from), [tx, ty] = center(to);
  const k = from.k * Math.pow(to.k / from.k, e);
  const cx = fx + (tx - fx) * e, cy = fy + (ty - fy) * e;
  graph.view = { k, x: width / 2 - cx * k, y: height / 2 - cy * k };
  applyView();
  if (p < 1) requestAnimationFrame(tweenFrame);
  else {
    tween = null;
    draw();
  }
}

// pan + zoom, so you can look around between runs
svg.addEventListener("wheel", (e) => {
  e.preventDefault();
  tween = null;
  const r = svg.getBoundingClientRect();
  const px = e.clientX - r.left, py = e.clientY - r.top;
  const k = Math.min(4, Math.max(0.15, graph.view.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))));
  const ratio = k / graph.view.k;
  graph.view = { k, x: px - (px - graph.view.x) * ratio, y: py - (py - graph.view.y) * ratio };
  applyView();
}, { passive: false });
let pan = null;
svg.addEventListener("pointerdown", (e) => {
  tween = null;
  pan = { x: e.clientX, y: e.clientY, ox: graph.view.x, oy: graph.view.y };
  svg.setPointerCapture(e.pointerId);
});
svg.addEventListener("pointermove", (e) => {
  if (!pan) return;
  graph.view = { ...graph.view, x: pan.ox + e.clientX - pan.x, y: pan.oy + e.clientY - pan.y };
  applyView();
});
svg.addEventListener("pointerup", () => (pan = null));

// ── playback ─────────────────────────────────────────────────────────────────

let current = makeBase(); // what's on screen
let queue = []; // steps not yet shown: { step, at }
let timers = [];
let log = []; // every step of the last syncs, for the panel
let syncNo = 0;

/** Delay (ms from sync start) at which each step is shown, per variant. */
function schedule(steps) {
  const n = steps.length;
  if (!tuning.animate || variant === "A" || n <= 1) return steps.map(() => 0);
  if (variant === "B") return steps.map((_, i) => i * tuning.gap);
  if (variant === "C") {
    // Ease: early gaps long (you see the first few clearly), later ones shrink; total ≈ budget.
    const weights = steps.map((_, i) => 1 / (1 + i * 0.25));
    const sum = weights.slice(1).reduce((a, b) => a + b, 0) || 1;
    let t = 0;
    return steps.map((_, i) => {
      if (i === 0) return 0;
      const gap = Math.min(tuning.maxGap, Math.max(tuning.minGap, (tuning.budget * weights[i]) / sum));
      return (t += gap);
    });
  }
  // D: group by map (in order of first appearance), quick cascade inside, pause between.
  let t = 0, lastMap = null;
  return steps.map((s, i) => {
    if (i > 0) t += s.mapOf === lastMap ? tuning.innerGap : tuning.mapPause;
    lastMap = s.mapOf;
    return t;
  });
}

function orderForVariant(steps) {
  if (variant !== "D") return steps;
  const firstSeen = new Map();
  steps.forEach((s, i) => { if (!firstSeen.has(s.mapOf)) firstSeen.set(s.mapOf, i); });
  return [...steps].sort((a, b) => firstSeen.get(a.mapOf) - firstSeen.get(b.mapOf) || steps.indexOf(a) - steps.indexOf(b));
}

/** Apply some steps to `current` in one render (one mount() call). */
function show(entries) {
  const changes = { pulse: new Map(), entering: new Set() };
  for (const entry of entries) {
    const { step } = entry;
    step.apply(current);
    entry.status = "done";
    if (step.kind === "addMap" || step.kind === "addTicket") {
      changes.entering.add(step.id);
      watch.set(step.id, { until: performance.now() + OFFSCREEN_WATCH_MS, entry });
    }
    if (step.kind === "removeTicket") continue;
    changes.pulse.set(step.id, step.kind === "claim" ? "claimed" : "changed");
  }
  mount(current, changes);
  if (variant === "D" && tuning.animate && entries.length === 1) spotlight(entries[0].step.mapOf);
  renderPanel();
}

function spotlight(mapId) {
  for (const [id, el] of graph.nodeEls) {
    const node = graph.simNodes.get(id);
    const owner = node.data.kind === "map" ? id : node.data.mapId;
    el.classList.toggle("p-dim", owner !== mapId);
  }
  for (const { link, el } of graph.edgeEls) {
    const owner = graph.simNodes.get(link.data.target)?.data.mapId;
    el.classList.toggle("p-dim", owner !== mapId);
  }
}
function clearSpotlight() {
  for (const el of document.querySelectorAll(".p-dim")) el.classList.remove("p-dim");
}

/** Anything still queued from an earlier sync is shown immediately, in one render. */
function flush() {
  timers.forEach(clearTimeout);
  timers = [];
  const rest = queue.filter((e) => e.status === "pending");
  queue = [];
  if (rest.length) {
    rest.forEach((e) => (e.flushed = true));
    show(rest);
  }
  clearSpotlight();
}

function runSync(scenarioKey) {
  flush();
  const target = clone(current);
  SCENARIOS[scenarioKey].run(target);
  const steps = orderForVariant(diff(current, target));
  syncNo++;
  if (steps.length === 0) {
    log.unshift({ sync: syncNo, empty: true });
    renderPanel();
    return;
  }
  // New maps are placed with their final size so their disc is right from step one.
  for (const m of derive(target).maps) {
    if (!current.maps.some((c) => c.id === m.id)) graph.plannedRadius.set(m.id, RING_BASE + m.maxLayer * RING_STEP + DISC_PAD);
  }
  const at = schedule(steps);
  const entries = steps.map((step, i) => ({ step, at: at[i], status: "pending", sync: syncNo }));
  log = [{ sync: syncNo, header: SCENARIOS[scenarioKey].name, total: at[at.length - 1], n: steps.length }, ...entries, ...log].slice(0, 200);
  queue = entries;
  // Steps sharing a time go out in one render (variant A: all of them).
  const byTime = new Map();
  for (const e of entries) byTime.set(e.at, [...(byTime.get(e.at) ?? []), e]);
  for (const [t, group] of byTime) {
    timers.push(setTimeout(() => {
      show(group);
      if (group.includes(entries[entries.length - 1])) {
        queue = [];
        timers.push(setTimeout(() => { clearSpotlight(); graph.plannedRadius.clear(); }, 700));
      }
    }, t));
  }
  renderPanel();
}

function reset() {
  timers.forEach(clearTimeout);
  timers = [];
  queue = [];
  log = [];
  syncNo = 0;
  current = makeBase();
  watch.clear();
  tween = null;
  refitCount = 0;
  Object.assign(graph, { simNodes: new Map(), mapAnchors: new Map(), plannedRadius: new Map(), nodeEls: new Map(), nodeSigs: new Map(), prevLinkIds: null, lastKey: null, lastTopology: null, lastMapIds: null, progress: null });
  edgesGroup.replaceChildren();
  nodesGroup.replaceChildren();
  mount(current);
  renderPanel();
}

// ── panel + switcher ─────────────────────────────────────────────────────────

const panel = document.getElementById("panel");
const scenarioSel = document.getElementById("scenario");
for (const [k, s] of Object.entries(SCENARIOS)) scenarioSel.add(new Option(s.name, k));
scenarioSel.value = "busy";
document.getElementById("run").onclick = () => runSync(scenarioSel.value);
document.getElementById("reset").onclick = reset;
const animBox = document.getElementById("animate");
animBox.onchange = () => {
  tuning.animate = animBox.checked;
  setWaving(tuning.animate);
};
const growBox = document.getElementById("grow");
growBox.onchange = () => (tuning.growIn = growBox.checked);
const refitBox = document.getElementById("refit");
refitBox.onchange = () => (tuning.refitOnNewMap = refitBox.checked);
const offscreenBox = document.getElementById("refit-offscreen");
offscreenBox.onchange = () => (tuning.refitOffscreen = offscreenBox.checked);
document.getElementById("fit").onclick = fit;

const TUNERS = {
  A: [],
  B: [["gap", "Gap between changes", 100, 1200, 25]],
  C: [["budget", "Whole-batch budget", 1000, 10000, 250], ["minGap", "Fastest gap", 40, 400, 10], ["maxGap", "Slowest gap", 200, 1500, 25]],
  D: [["innerGap", "Gap within a map", 40, 600, 10], ["mapPause", "Pause between maps", 200, 2000, 50]],
};
function renderTuners() {
  const box = document.getElementById("tuners");
  box.replaceChildren();
  for (const [key, label, min, max, stepSize] of TUNERS[variant]) {
    const row = document.createElement("label");
    row.className = "tuner";
    const out = document.createElement("span");
    out.textContent = `${label}: ${tuning[key]} ms`;
    const input = document.createElement("input");
    Object.assign(input, { type: "range", min, max, step: stepSize, value: tuning[key] });
    input.oninput = () => {
      tuning[key] = Number(input.value);
      out.textContent = `${label}: ${tuning[key]} ms`;
    };
    row.append(out, input);
    box.append(row);
  }
  if (!TUNERS[variant].length) box.textContent = "No pacing: everything lands in one render.";
}

function renderPanel() {
  const list = document.getElementById("log");
  list.replaceChildren();
  const pending = queue.filter((e) => e.status === "pending").length;
  document.getElementById("status").textContent = pending
    ? `Playing: ${queue.length - pending}/${queue.length} shown`
    : `Idle · ${current.tickets.length} tickets, ${current.maps.length} maps`;
  document.getElementById("status").textContent += ` · ${refitCount} off-screen refit${refitCount === 1 ? "" : "s"}`;
  for (const e of log) {
    const li = document.createElement("li");
    if (e.header) {
      li.className = "hdr";
      li.textContent = `Sync ${e.sync}: ${e.header} — ${e.n} changes over ${(e.total / 1000).toFixed(1)}s`;
    } else if (e.empty) {
      li.className = "hdr";
      li.textContent = `Sync ${e.sync}: nothing changed`;
    } else {
      li.className = e.status + (e.flushed ? " flushed" : "");
      const s = e.step;
      const extra = s.from ? ` ← ${s.from.replace("t:", "#")}` : "";
      li.textContent = `${(e.at / 1000).toFixed(2)}s  #${s.number} ${KIND_LABEL[s.kind]}${extra}${e.flushed ? " (flushed by next sync)" : ""}${e.refit ? `  ↻ refit${e.refit > 1 ? ` ×${e.refit}` : ""}` : ""}`;
    }
    list.append(li);
  }
}

const bar = document.getElementById("switcher");
function setVariant(v) {
  flush();
  variant = v;
  const url = new URL(location.href);
  url.searchParams.set("variant", v);
  history.replaceState(null, "", url);
  bar.querySelector(".label").textContent = `${v} (${VARIANTS[v].name})`;
  renderTuners();
}
const cycle = (d) => setVariant(KEYS[(KEYS.indexOf(variant) + d + KEYS.length) % KEYS.length]);
bar.querySelector(".prev").onclick = () => cycle(-1);
bar.querySelector(".next").onclick = () => cycle(1);
document.addEventListener("keydown", (e) => {
  if (e.target.closest("input, textarea, select, [contenteditable]")) return;
  if (e.key === "ArrowLeft") cycle(-1);
  if (e.key === "ArrowRight") cycle(1);
  if (e.key === " " || e.key === "Enter") { e.preventDefault(); runSync(scenarioSel.value); }
});

setVariant(variant);
setWaving(true);
reset();
