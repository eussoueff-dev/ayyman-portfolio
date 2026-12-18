import { PORTFOLIO } from "../data/portfolio";
import type { BuildingTheme, Direction, NpcStyle, TileKind } from "./sprites";

export const MAP_WIDTH = 36;
export const MAP_HEIGHT = 26;

export type ZoneId = "about" | "work" | "experience" | "awards" | "contact";

export interface ZoneInfo {
  id: ZoneId;
  name: string;
  label: string;
  spawnX: number;
  spawnY: number;
  facing: Direction;
}

export interface BuildingDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  theme: BuildingTheme;
  label: string;
  doorX: number;
  doorY: number;
}

export type InteractableKind =
  | "about"
  | "project"
  | "experiment"
  | "experience"
  | "community"
  | "achievement"
  | "education"
  | "contact"
  | "sign";

export interface Interactable {
  id: string;
  x: number;
  y: number;
  visual: "npc" | "sign-wood" | "sign-steel" | "capsule" | "trophy";
  npcStyle?: NpcStyle;
  kind: InteractableKind;
  name: string;
  speaker: string;
  dialogue: readonly string[];
  /** Index into PORTFOLIO.projects, PORTFOLIO.experiments, PORTFOLIO.experience, etc. */
  refIndex?: number;
  /** Counts toward the HUD discovery badge progress. */
  discoverable: boolean;
}

export interface SkillEncounter {
  group: string;
  note: string;
  skill: string;
  evidence: readonly string[];
  level: number;
}

export const ZONES: readonly ZoneInfo[] = [
  { id: "about", name: "AYYMAN TOWN", label: "About", spawnX: 17, spawnY: 17, facing: "down" },
  { id: "work", name: "PROJECT PLAZA", label: "Work", spawnX: 7, spawnY: 14, facing: "up" },
  {
    id: "experience",
    name: "CAREER GUILD",
    label: "Experience",
    spawnX: 27,
    spawnY: 14,
    facing: "up",
  },
  { id: "awards", name: "BADGE PLAZA", label: "Awards", spawnX: 18, spawnY: 6, facing: "up" },
  { id: "contact", name: "HARBOR DOCK", label: "Contact", spawnX: 28, spawnY: 21, facing: "right" },
];

export const BUILDINGS: readonly BuildingDef[] = [
  {
    id: "home",
    x: 16,
    y: 12,
    w: 4,
    h: 3,
    theme: "amber",
    label: "HOME",
    doorX: 17,
    doorY: 14,
  },
  {
    id: "lab",
    x: 4,
    y: 9,
    w: 4,
    h: 3,
    theme: "red",
    label: "LAB",
    doorX: 5,
    doorY: 11,
  },
  {
    id: "guild",
    x: 26,
    y: 9,
    w: 4,
    h: 3,
    theme: "blue",
    label: "GUILD",
    doorX: 27,
    doorY: 11,
  },
  {
    id: "post",
    x: 25,
    y: 17,
    w: 3,
    h: 3,
    theme: "teal",
    label: "POST",
    doorX: 26,
    doorY: 19,
  },
];

export const INTERACTABLES: readonly Interactable[] = [
  // Town Square (About)
  {
    id: "welcome-sign",
    x: 15,
    y: 16,
    visual: "sign-wood",
    kind: "sign",
    name: "Town Sign",
    speaker: "TOWN SIGN",
    dialogue: [
      "AYYMAN TOWN — A playable Gen 3 portfolio.",
      "Move with WASD/Arrows or click any tile. Hold SHIFT for Bike! Explore landmarks, collect 5 Experiment capsules, or step in tall grass for Skill Encounters.",
    ],
    discoverable: false,
  },
  {
    id: "npc-ayyman",
    x: 19,
    y: 16,
    visual: "npc",
    npcStyle: "ayyman",
    kind: "about",
    name: "Ayyman Eussoueff",
    speaker: "AYYMAN",
    dialogue: [
      `Hey! I'm ${PORTFOLIO.profile.name} — ${PORTFOLIO.profile.title} based in ${PORTFOLIO.profile.location}.`,
      "Walk west to Project Plaza, north up the stairs to Badge Plaza, east to Career Guild, or down to Harbor Dock to say hi!",
    ],
    discoverable: true,
  },

  // Project Plaza (3 Flagship Projects)
  {
    id: "proj-autoconstruct",
    x: 4,
    y: 13,
    visual: "sign-steel",
    kind: "project",
    name: PORTFOLIO.projects[0].title,
    speaker: "PROJECT 01",
    dialogue: [
      `${PORTFOLIO.projects[0].title} (${PORTFOLIO.projects[0].year}) — ${PORTFOLIO.projects[0].kind}.`,
      "Opening full project dossier...",
    ],
    refIndex: 0,
    discoverable: true,
  },
  {
    id: "proj-abbizone",
    x: 7,
    y: 13,
    visual: "sign-steel",
    kind: "project",
    name: PORTFOLIO.projects[1].title,
    speaker: "PROJECT 02",
    dialogue: [
      `${PORTFOLIO.projects[1].title} — ${PORTFOLIO.projects[1].kind}.`,
      "Opening full project dossier...",
    ],
    refIndex: 1,
    discoverable: true,
  },
  {
    id: "proj-java-reg",
    x: 10,
    y: 13,
    visual: "sign-steel",
    kind: "project",
    name: PORTFOLIO.projects[2].title,
    speaker: "PROJECT 03",
    dialogue: [
      `${PORTFOLIO.projects[2].title} — ${PORTFOLIO.projects[2].kind}.`,
      "Opening full project dossier...",
    ],
    refIndex: 2,
    discoverable: true,
  },

  // 5 Collectible Experiment Capsules
  {
    id: "exp-0",
    x: 3,
    y: 19,
    visual: "capsule",
    kind: "experiment",
    name: PORTFOLIO.experiments[0].title,
    speaker: "CAPSULE FOUND!",
    dialogue: [
      `You found the ${PORTFOLIO.experiments[0].title} capsule!`,
      PORTFOLIO.experiments[0].summary,
    ],
    refIndex: 0,
    discoverable: true,
  },
  {
    id: "exp-1",
    x: 11,
    y: 8,
    visual: "capsule",
    kind: "experiment",
    name: PORTFOLIO.experiments[1].title,
    speaker: "CAPSULE FOUND!",
    dialogue: [
      `You found the ${PORTFOLIO.experiments[1].title} capsule!`,
      PORTFOLIO.experiments[1].summary,
    ],
    refIndex: 1,
    discoverable: true,
  },
  {
    id: "exp-2",
    x: 23,
    y: 16,
    visual: "capsule",
    kind: "experiment",
    name: PORTFOLIO.experiments[2].title,
    speaker: "CAPSULE FOUND!",
    dialogue: [
      `You found the ${PORTFOLIO.experiments[2].title} capsule!`,
      PORTFOLIO.experiments[2].summary,
    ],
    refIndex: 2,
    discoverable: true,
  },
  {
    id: "exp-3",
    x: 31,
    y: 8,
    visual: "capsule",
    kind: "experiment",
    name: PORTFOLIO.experiments[3].title,
    speaker: "CAPSULE FOUND!",
    dialogue: [
      `You found the ${PORTFOLIO.experiments[3].title} capsule!`,
      PORTFOLIO.experiments[3].summary,
    ],
    refIndex: 3,
    discoverable: true,
  },
  {
    id: "exp-4",
    x: 19,
    y: 22,
    visual: "capsule",
    kind: "experiment",
    name: PORTFOLIO.experiments[4].title,
    speaker: "CAPSULE FOUND!",
    dialogue: [
      `You found the ${PORTFOLIO.experiments[4].title} capsule!`,
      PORTFOLIO.experiments[4].summary,
    ],
    refIndex: 4,
    discoverable: true,
  },

  // Career Guild (Experience & Community)
  {
    id: "npc-weride",
    x: 26,
    y: 13,
    visual: "npc",
    npcStyle: "engineer",
    kind: "experience",
    name: "WeRide Malaysia",
    speaker: "WERIDE MENTOR",
    dialogue: [
      `Ayyman interned at ${PORTFOLIO.experience[0].organization} as ${PORTFOLIO.experience[0].role}.`,
      "Opening career log...",
    ],
    refIndex: 0,
    discoverable: true,
  },
  {
    id: "npc-community",
    x: 30,
    y: 13,
    visual: "npc",
    npcStyle: "host",
    kind: "community",
    name: "Hackathon Organiser",
    speaker: "COMMUNITY HOST",
    dialogue: [
      "Co-organised Kiro AI Hackathon @ PUO and krackeddevs Build Day: Build & Ship!",
      "Opening community record...",
    ],
    discoverable: true,
  },

  // Badge Plaza (3 Achievements + Education)
  {
    id: "award-0",
    x: 15,
    y: 4,
    visual: "trophy",
    kind: "achievement",
    name: PORTFOLIO.achievements[0].title,
    speaker: "BADGE MONUMENT",
    dialogue: [
      `${PORTFOLIO.achievements[0].title} — ${PORTFOLIO.achievements[0].organization}.`,
      "Awarded for AutoConstruct!",
    ],
    refIndex: 0,
    discoverable: true,
  },
  {
    id: "award-1",
    x: 18,
    y: 4,
    visual: "trophy",
    kind: "achievement",
    name: PORTFOLIO.achievements[1].title,
    speaker: "BADGE MONUMENT",
    dialogue: [
      `${PORTFOLIO.achievements[1].title} — ${PORTFOLIO.achievements[1].organization}.`,
      "Awarded for AutoConstruct!",
    ],
    refIndex: 1,
    discoverable: true,
  },
  {
    id: "award-2",
    x: 21,
    y: 4,
    visual: "trophy",
    kind: "achievement",
    name: PORTFOLIO.achievements[2].title,
    speaker: "BADGE MONUMENT",
    dialogue: [
      `${PORTFOLIO.achievements[2].title} — ${PORTFOLIO.achievements[2].organization}.`,
      "Awarded for AutoConstruct!",
    ],
    refIndex: 2,
    discoverable: true,
  },
  {
    id: "edu-puo",
    x: 18,
    y: 2,
    visual: "sign-steel",
    kind: "education",
    name: "Politeknik Ungku Omar",
    speaker: "EDUCATION PLAQUE",
    dialogue: [
      `${PORTFOLIO.education[0].title} @ ${PORTFOLIO.education[0].organization} (${PORTFOLIO.education[0].period}).`,
      PORTFOLIO.education[0].description,
    ],
    discoverable: false,
  },

  // Harbor Dock (Contact & Resume)
  {
    id: "npc-postmaster",
    x: 29,
    y: 21,
    visual: "npc",
    npcStyle: "postmaster",
    kind: "contact",
    name: "Harbor Postmaster",
    speaker: "POSTMASTER",
    dialogue: [
      "Welcome to Harbor Dock! Ready to send a message or grab Ayyman's résumé?",
      "Opening transmission terminal...",
    ],
    discoverable: true,
  },
];

export const TOTAL_DISCOVERABLES = INTERACTABLES.filter((i) => i.discoverable).length;

/** Builds the 36x26 Gen 3 tile grid. */
export function buildTileMap(): TileKind[][] {
  const grid: TileKind[][] = Array.from({ length: MAP_HEIGHT }, () =>
    Array.from({ length: MAP_WIDTH }, (): TileKind => "grass"),
  );

  const set = (x: number, y: number, kind: TileKind): void => {
    const row = grid[y];
    if (row && x >= 0 && x < MAP_WIDTH) {
      row[x] = kind;
    }
  };

  const fill = (x1: number, y1: number, x2: number, y2: number, kind: TileKind): void => {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        set(x, y, kind);
      }
    }
  };

  // Perimeter tree border
  fill(0, 0, MAP_WIDTH - 1, 0, "tree");
  fill(0, MAP_HEIGHT - 1, MAP_WIDTH - 1, MAP_HEIGHT - 1, "tree");
  fill(0, 0, 1, MAP_HEIGHT - 1, "tree");
  fill(MAP_WIDTH - 2, 0, MAP_WIDTH - 1, MAP_HEIGHT - 1, "tree");

  // Extra natural tree clusters for authentic Gen 3 framing
  fill(2, 1, 11, 3, "tree");
  fill(24, 1, 33, 3, "tree");
  fill(2, 4, 4, 6, "tree");
  fill(32, 4, 33, 5, "tree");
  fill(2, 22, 6, 24, "tree");

  // Water body along the Southeast Harbor & Southern cove
  fill(23, 20, 33, 24, "water");
  fill(20, 23, 24, 24, "water");
  // Small western pond
  fill(2, 20, 5, 22, "water");
  // Sand shoreline border
  fill(22, 20, 22, 22, "sand");
  fill(20, 22, 22, 22, "sand");
  fill(23, 19, 24, 19, "sand");

  // Elevated Badge Plaza cliff wall (y = 7, x = 13..23) with stone stairs at x = 17..18
  fill(13, 7, 23, 7, "cliff");
  fill(13, 1, 13, 6, "cliff");
  fill(23, 1, 23, 6, "cliff");
  set(17, 7, "stairs");
  set(18, 7, "stairs");
  // Paved Badge Plaza floor
  fill(14, 2, 22, 6, "plaza");

  // Main sandy paths connecting every zone smoothly
  // Central vertical spine (Town Square -> Badge Plaza stairs & South overlook)
  fill(17, 8, 18, 21, "path");
  // Main horizontal avenue (Project Plaza <-> Town Square <-> Career Guild)
  fill(4, 14, 31, 15, "path");
  // Project Plaza courtyard
  fill(4, 12, 11, 15, "plaza");
  // Town Square courtyard around Home
  fill(15, 15, 20, 18, "path");
  // Career Guild courtyard
  fill(25, 12, 31, 15, "plaza");
  // Path down from Career Guild / Town Square to Post Office & Harbor Dock
  fill(26, 16, 27, 20, "path");
  fill(20, 17, 25, 18, "path");
  // Wooden Harbor Dock Pier extending over water
  fill(26, 20, 31, 22, "bridge");
  // Scenic western trail to Miss-Compete capsule
  fill(3, 15, 4, 19, "path");
  // Scenic northern trail to Annotation Reviewer capsule
  fill(11, 8, 11, 13, "path");
  // Scenic eastern trail to ChronoRisk capsule
  fill(31, 8, 31, 13, "path");
  // Southern overlook path to This Portfolio capsule
  fill(17, 21, 19, 22, "path");

  // Tall Grass patches (for Skill Encounters!)
  fill(5, 17, 9, 20, "tall_grass");
  fill(9, 6, 12, 9, "tall_grass");
  set(11, 8, "grass"); // keep capsule tile clear
  fill(21, 13, 24, 16, "tall_grass");
  set(23, 16, "grass"); // keep capsule tile clear
  fill(29, 5, 32, 7, "tall_grass");

  // Wildflower clusters (animated!)
  const flowers: readonly [number, number][] = [
    [14, 13],
    [15, 13],
    [20, 13],
    [14, 18],
    [15, 19],
    [20, 19],
    [15, 9],
    [16, 9],
    [19, 9],
    [20, 9],
    [6, 7],
    [7, 7],
    [8, 7],
    [3, 16],
    [3, 17],
    [25, 6],
    [26, 6],
    [27, 6],
    [12, 18],
    [13, 19],
  ];
  for (const [fx, fy] of flowers) {
    set(fx, fy, "flower");
  }

  // Decorative fences & rocks
  fill(12, 16, 14, 16, "fence");
  fill(21, 19, 24, 19, "fence");
  set(12, 21, "rock");
  set(15, 22, "rock");
  set(24, 7, "rock");
  set(8, 10, "rock");

  return grid;
}

const SOLID_TILES = new Set<TileKind>(["tree", "water", "cliff", "fence", "rock"]);

/** Returns true if the player can step onto tile (x, y). */
export function isWalkable(grid: readonly (readonly TileKind[])[], x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= MAP_WIDTH || y >= MAP_HEIGHT) return false;
  const tile = grid[y]?.[x];
  if (!tile || SOLID_TILES.has(tile)) return false;

  // Buildings block movement
  for (const b of BUILDINGS) {
    if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) {
      return false;
    }
  }

  // Interactables block movement (stand adjacent and face them)
  for (const item of INTERACTABLES) {
    if (item.x === x && item.y === y) {
      return false;
    }
  }

  return true;
}

/** Returns which named zone the player is currently standing in. */
export function getZoneAt(x: number, y: number): ZoneInfo {
  if (y <= 7 && x >= 13 && x <= 23) return ZONES[3]!; // Badge Plaza
  if (x <= 12) return ZONES[1]!; // Project Plaza
  if (x >= 24 && y >= 19) return ZONES[4]!; // Harbor Dock
  if (x >= 24) return ZONES[2]!; // Career Guild
  return ZONES[0]!; // Ayyman Town
}

/** Finds an interactable at exact tile (x, y), or null. */
export function getInteractableAt(x: number, y: number): Interactable | null {
  return INTERACTABLES.find((item) => item.x === x && item.y === y) ?? null;
}

/** Finds a building whose door is at (x, y). */
export function getBuildingAt(x: number, y: number): BuildingDef | null {
  return (
    BUILDINGS.find((b) => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) ?? null
  );
}

/** Picks a random skill encounter from PORTFOLIO.skills. */
export function rollSkillEncounter(): SkillEncounter {
  const pool: SkillEncounter[] = [];
  PORTFOLIO.skills.forEach((group, gIdx) => {
    group.items.forEach((item, iIdx) => {
      pool.push({
        group: group.title,
        note: group.note,
        skill: item.name,
        evidence: item.evidence,
        level: 18 + ((gIdx * 7 + iIdx * 5) % 24),
      });
    });
  });
  const picked = pool[Math.floor(Math.random() * pool.length)] ?? pool[0]!;
  return picked;
}

/** Breadth-first shortest path for tap-to-walk on desktop & mobile. */
export function findPath(
  grid: readonly (readonly TileKind[])[],
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
): readonly { x: number; y: number }[] {
  if (startX === goalX && startY === goalY) return [];

  // If user tapped a solid interactable, walk to the closest walkable adjacent tile
  const targetCandidates: { x: number; y: number }[] = [];
  if (isWalkable(grid, goalX, goalY)) {
    targetCandidates.push({ x: goalX, y: goalY });
  } else {
    const dirs = [
      { dx: 0, dy: 1 },
      { dx: 0, dy: -1 },
      { dx: -1, dy: 0 },
      { dx: 1, dy: 0 },
    ];
    for (const d of dirs) {
      const nx = goalX + d.dx;
      const ny = goalY + d.dy;
      if (isWalkable(grid, nx, ny)) {
        targetCandidates.push({ x: nx, y: ny });
      }
    }
  }

  if (targetCandidates.length === 0) return [];

  const goalSet = new Set(targetCandidates.map((t) => `${t.x},${t.y}`));
  if (goalSet.has(`${startX},${startY}`)) return [];

  const queue: { x: number; y: number }[] = [{ x: startX, y: startY }];
  const parent = new Map<string, { x: number; y: number } | null>();
  parent.set(`${startX},${startY}`, null);

  const neighbors = [
    { dx: 0, dy: -1 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
    { dx: 1, dy: 0 },
  ];

  let found: { x: number; y: number } | null = null;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const curKey = `${cur.x},${cur.y}`;
    if (goalSet.has(curKey)) {
      found = cur;
      break;
    }

    for (const n of neighbors) {
      const nx = cur.x + n.dx;
      const ny = cur.y + n.dy;
      const nKey = `${nx},${ny}`;
      if (parent.has(nKey)) continue;
      if (!isWalkable(grid, nx, ny)) continue;
      parent.set(nKey, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  if (!found) return [];

  const path: { x: number; y: number }[] = [];
  let node: { x: number; y: number } | null = found;
  while (node && !(node.x === startX && node.y === startY)) {
    path.push(node);
    node = parent.get(`${node.x},${node.y}`) ?? null;
  }
  path.reverse();
  return path;
}
