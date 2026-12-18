/**
 * Original 16-bit Gen 3 GBA-style pixel art renderer.
 * Every tile (16x16) and sprite (16x22 / 16x16) is drawn onto crisp pixel grids
 * using an authentic Ruby/Sapphire/Emerald-inspired palette.
 */

export const TILE_SIZE = 16;

export type Direction = "down" | "up" | "left" | "right";

export type TileKind =
  | "grass"
  | "tall_grass"
  | "path"
  | "water"
  | "tree"
  | "flower"
  | "cliff"
  | "stairs"
  | "bridge"
  | "sand"
  | "plaza"
  | "fence"
  | "rock";

export type BuildingTheme = "red" | "blue" | "teal" | "amber";

export type NpcStyle = "ayyman" | "engineer" | "host" | "postmaster";

export const PALETTE = {
  grassBase: "#78c858",
  grassLight: "#94dc6c",
  grassMid: "#62b444",
  grassDark: "#468e32",
  tallDark: "#245420",
  tallMid: "#387c2c",
  tallBright: "#58aa3e",
  tallTip: "#80cc58",
  pathBase: "#ebd49e",
  pathLight: "#f6e7be",
  pathShade: "#d4b678",
  pathEdge: "#b89658",
  waterDeep: "#3478d0",
  waterMid: "#4894e8",
  waterLight: "#72b8ff",
  waterFoam: "#cce8ff",
  cliffTop: "#c89660",
  cliffMid: "#9c6c40",
  cliffDark: "#6e4828",
  cliffLine: "#442a16",
  stairLight: "#e0e6ec",
  stairMid: "#b2bcc8",
  stairDark: "#7a8694",
  bridgeLight: "#dca864",
  bridgeMid: "#b88242",
  bridgeDark: "#845628",
  bridgeOutline: "#4e3014",
  plazaLight: "#e2e6dc",
  plazaMid: "#c8d0c4",
  plazaDark: "#9aa498",
  ink: "#1c2420",
  white: "#f8faf4",
} as const;

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(w), Math.floor(h));
}

/** Deterministic pseudo-random helper for subtle natural grass/path variation. */
function tileHash(tx: number, ty: number): number {
  const n = Math.sin(tx * 127.1 + ty * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

/** Draws a single 16x16 terrain tile at pixel coordinates (ox, oy). */
export function drawTile(
  ctx: CanvasRenderingContext2D,
  kind: TileKind,
  tx: number,
  ty: number,
  ox: number,
  oy: number,
  animFrame: number,
): void {
  const h = tileHash(tx, ty);

  // Base grass for tiles that sit on grass
  if (
    kind === "grass" ||
    kind === "tall_grass" ||
    kind === "tree" ||
    kind === "flower" ||
    kind === "fence" ||
    kind === "rock"
  ) {
    px(ctx, ox, oy, 16, 16, PALETTE.grassBase);
    // Subtle GBA grass blades
    if (h > 0.35) {
      px(ctx, ox + 3, oy + 4, 2, 1, PALETTE.grassLight);
      px(ctx, ox + 4, oy + 5, 1, 1, PALETTE.grassMid);
    }
    if (h < 0.65) {
      px(ctx, ox + 10, oy + 11, 2, 1, PALETTE.grassMid);
      px(ctx, ox + 11, oy + 10, 1, 1, PALETTE.grassLight);
    }
    if (h > 0.72) {
      px(ctx, ox + 12, oy + 3, 1, 2, PALETTE.grassMid);
    }
  }

  switch (kind) {
    case "grass":
      break;

    case "tall_grass": {
      const sway = animFrame % 2 === 0 ? 0 : 1;
      px(ctx, ox + 1, oy + 11, 14, 4, PALETTE.tallDark);
      for (let i = 0; i < 4; i++) {
        const bx = ox + 1 + i * 3 + (i % 2);
        px(ctx, bx, oy + 4, 3, 9, PALETTE.tallMid);
        px(ctx, bx + sway, oy + 2, 2, 5, PALETTE.tallBright);
        px(ctx, bx + sway, oy + 2, 1, 2, PALETTE.tallTip);
        px(ctx, bx + 2, oy + 9, 1, 4, PALETTE.tallDark);
      }
      // Second layered row in front
      for (let i = 0; i < 3; i++) {
        const bx = ox + 2 + i * 4;
        px(ctx, bx, oy + 8, 3, 6, PALETTE.tallBright);
        px(ctx, bx + 1 - sway, oy + 7, 2, 2, PALETTE.tallTip);
        px(ctx, bx, oy + 13, 3, 2, PALETTE.tallDark);
      }
      break;
    }

    case "path": {
      px(ctx, ox, oy, 16, 16, PALETTE.pathBase);
      if (h > 0.5) {
        px(ctx, ox + 3, oy + 3, 2, 1, PALETTE.pathLight);
        px(ctx, ox + 11, oy + 12, 2, 1, PALETTE.pathShade);
      } else {
        px(ctx, ox + 9, oy + 5, 2, 1, PALETTE.pathShade);
        px(ctx, ox + 4, oy + 11, 2, 1, PALETTE.pathLight);
      }
      if (h > 0.8) {
        px(ctx, ox + 7, oy + 8, 1, 1, PALETTE.pathEdge);
      }
      break;
    }

    case "sand": {
      px(ctx, ox, oy, 16, 16, "#f2dca4");
      px(ctx, ox + 2, oy + 6, 3, 1, "#fff0c8");
      px(ctx, ox + 10, oy + 12, 3, 1, "#d8bc80");
      break;
    }

    case "plaza": {
      px(ctx, ox, oy, 16, 16, PALETTE.plazaMid);
      px(ctx, ox + 1, oy + 1, 14, 14, PALETTE.plazaLight);
      px(ctx, ox, oy + 15, 16, 1, PALETTE.plazaDark);
      px(ctx, ox + 15, oy, 1, 16, PALETTE.plazaDark);
      px(ctx, ox + 7, oy + 1, 1, 14, PALETTE.plazaMid);
      px(ctx, ox + 1, oy + 7, 14, 1, PALETTE.plazaMid);
      break;
    }

    case "water": {
      const shift = (animFrame % 4) * 2;
      px(ctx, ox, oy, 16, 16, PALETTE.waterMid);
      // Animated horizontal GBA wave glints
      px(ctx, ox + ((2 + shift) % 12), oy + 3, 4, 1, PALETTE.waterLight);
      px(ctx, ox + ((3 + shift) % 12), oy + 4, 2, 1, PALETTE.waterFoam);
      px(ctx, ox + ((8 + shift) % 12), oy + 10, 4, 1, PALETTE.waterLight);
      px(ctx, ox + ((1 + shift) % 12), oy + 13, 3, 1, PALETTE.waterDeep);
      px(ctx, ox + ((9 + shift) % 12), oy + 6, 3, 1, PALETTE.waterDeep);
      break;
    }

    case "flower": {
      const sway = animFrame % 2;
      const petal =
        (tx + ty) % 3 === 0 ? "#f05848" : (tx + ty) % 3 === 1 ? "#f8d448" : "#ffffff";
      const center = petal === "#f8d448" ? "#e86830" : "#f8d448";
      const positions = [
        [3 + sway, 3],
        [10 - sway, 9],
      ] as const;
      for (const [fx, fy] of positions) {
        px(ctx, ox + fx + 1, oy + fy + 3, 1, 2, PALETTE.grassDark);
        px(ctx, ox + fx, oy + fy + 1, 3, 2, petal);
        px(ctx, ox + fx + 1, oy + fy, 1, 4, petal);
        px(ctx, ox + fx + 1, oy + fy + 1, 1, 1, center);
      }
      break;
    }

    case "cliff": {
      px(ctx, ox, oy, 16, 16, PALETTE.cliffMid);
      px(ctx, ox, oy, 16, 3, PALETTE.cliffTop);
      px(ctx, ox, oy + 3, 16, 1, PALETTE.cliffLine);
      px(ctx, ox, oy + 13, 16, 3, PALETTE.cliffDark);
      px(ctx, ox + 3, oy + 5, 4, 3, PALETTE.cliffTop);
      px(ctx, ox + 10, oy + 7, 4, 3, PALETTE.cliffDark);
      px(ctx, ox + 7, oy + 10, 3, 2, PALETTE.cliffTop);
      break;
    }

    case "stairs": {
      px(ctx, ox, oy, 16, 16, PALETTE.stairDark);
      for (let step = 0; step < 4; step++) {
        const sy = oy + step * 4;
        px(ctx, ox + 1, sy, 14, 2, PALETTE.stairLight);
        px(ctx, ox + 1, sy + 2, 14, 1, PALETTE.stairMid);
        px(ctx, ox + 1, sy + 3, 14, 1, PALETTE.stairDark);
      }
      // Side rails
      px(ctx, ox, oy, 1, 16, PALETTE.cliffLine);
      px(ctx, ox + 15, oy, 1, 16, PALETTE.cliffLine);
      break;
    }

    case "bridge": {
      px(ctx, ox, oy, 16, 16, PALETTE.bridgeMid);
      for (let i = 0; i < 4; i++) {
        const bx = ox + i * 4;
        px(ctx, bx, oy + 1, 3, 14, PALETTE.bridgeLight);
        px(ctx, bx + 2, oy + 1, 1, 14, PALETTE.bridgeMid);
        px(ctx, bx + 3, oy, 1, 16, PALETTE.bridgeOutline);
      }
      // Top & bottom rail trim
      px(ctx, ox, oy, 16, 2, PALETTE.bridgeDark);
      px(ctx, ox, oy + 14, 16, 2, PALETTE.bridgeDark);
      break;
    }

    case "fence": {
      px(ctx, ox, oy + 6, 16, 2, "#d8a868");
      px(ctx, ox, oy + 11, 16, 2, "#b48244");
      px(ctx, ox + 2, oy + 4, 3, 11, "#e8be80");
      px(ctx, ox + 4, oy + 4, 1, 11, "#845828");
      px(ctx, ox + 11, oy + 4, 3, 11, "#e8be80");
      px(ctx, ox + 13, oy + 4, 1, 11, "#845828");
      break;
    }

    case "rock": {
      px(ctx, ox + 2, oy + 12, 12, 3, PALETTE.grassDark);
      px(ctx, ox + 2, oy + 5, 12, 8, "#8c969c");
      px(ctx, ox + 4, oy + 3, 8, 10, "#aab4ba");
      px(ctx, ox + 5, oy + 4, 5, 3, "#d4dce0");
      px(ctx, ox + 3, oy + 11, 10, 2, "#5e6870");
      break;
    }

    case "tree": {
      // Ground shadow
      px(ctx, ox + 2, oy + 13, 12, 3, PALETTE.grassDark);
      // Trunk
      px(ctx, ox + 6, oy + 10, 4, 5, "#784c28");
      px(ctx, ox + 7, oy + 10, 2, 5, "#9c683c");
      // Lush Gen 3 rounded tree canopy
      px(ctx, ox + 1, oy + 2, 14, 10, "#1e4822");
      px(ctx, ox + 2, oy + 1, 12, 10, "#2c6c2e");
      px(ctx, ox + 2, oy + 2, 12, 7, "#44943c");
      px(ctx, ox + 4, oy + 1, 8, 5, "#68ba48");
      px(ctx, ox + 5, oy + 2, 5, 2, "#8cd860");
      // Leaf scallops
      px(ctx, ox + 3, oy + 8, 3, 2, "#2c6c2e");
      px(ctx, ox + 10, oy + 8, 3, 2, "#2c6c2e");
      break;
    }
  }
}

/** Draws a multi-tile Gen 3 building (width & height in tiles). */
export function drawBuilding(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  tilesW: number,
  tilesH: number,
  theme: BuildingTheme,
  label: string,
): void {
  const w = tilesW * TILE_SIZE;
  const h = tilesH * TILE_SIZE;

  const roofs: Record<BuildingTheme, { light: string; mid: string; dark: string; trim: string }> = {
    red: { light: "#e86454", mid: "#c83c34", dark: "#8e2220", trim: "#f8b4a0" },
    blue: { light: "#5c9ce8", mid: "#3670c0", dark: "#204884", trim: "#a8d4ff" },
    teal: { light: "#4cc4a4", mid: "#28947c", dark: "#186054", trim: "#a4f0dc" },
    amber: { light: "#ecae4c", mid: "#c88228", dark: "#885214", trim: "#fce09c" },
  };
  const r = roofs[theme];

  // Drop shadow
  px(ctx, ox + 2, oy + h - 3, w, 5, "rgba(24, 48, 28, 0.35)");

  const roofH = Math.floor(h * 0.48);
  const wallY = oy + roofH;
  const wallH = h - roofH;

  // Roof body
  px(ctx, ox, oy + 2, w, roofH, PALETTE.ink);
  px(ctx, ox + 1, oy + 3, w - 2, roofH - 2, r.dark);
  px(ctx, ox + 2, oy + 2, w - 4, roofH - 4, r.mid);
  px(ctx, ox + 3, oy + 3, w - 6, 4, r.light);
  // Shingle horizontal ridges
  for (let sy = oy + 7; sy < wallY - 2; sy += 4) {
    px(ctx, ox + 2, sy, w - 4, 1, r.dark);
    px(ctx, ox + 3, sy + 1, w - 6, 1, r.light);
  }
  // Roof overhang lip
  px(ctx, ox, wallY - 2, w, 3, PALETTE.ink);
  px(ctx, ox + 1, wallY - 2, w - 2, 2, r.trim);

  // Cream stucco walls
  px(ctx, ox + 2, wallY + 1, w - 4, wallH - 2, PALETTE.ink);
  px(ctx, ox + 3, wallY + 1, w - 6, wallH - 3, "#f4f0e2");
  // Under-eave shadow
  px(ctx, ox + 3, wallY + 1, w - 6, 2, "#cfc8b4");
  // Foundation trim
  px(ctx, ox + 3, oy + h - 5, w - 6, 3, "#8a9490");

  // Door (centered)
  const doorW = 12;
  const doorH = 14;
  const doorX = ox + Math.floor((w - doorW) / 2);
  const doorY = oy + h - doorH - 2;
  px(ctx, doorX - 1, doorY - 1, doorW + 2, doorH + 1, PALETTE.ink);
  px(ctx, doorX, doorY, doorW, doorH, "#583c26");
  px(ctx, doorX + 1, doorY + 1, doorW - 2, 5, "#80c4f8");
  px(ctx, doorX + 2, doorY + 2, 3, 2, "#d8f2ff");
  px(ctx, doorX + doorW - 3, doorY + 8, 2, 2, "#f8d448");
  // Welcome mat
  px(ctx, doorX, oy + h - 1, doorW, 2, r.mid);

  // Left & right windows if wide enough
  if (w >= 48) {
    const winY = wallY + 5;
    const winPositions = [ox + 6, ox + w - 16];
    for (const wx of winPositions) {
      px(ctx, wx, winY, 10, 9, PALETTE.ink);
      px(ctx, wx + 1, winY + 1, 8, 7, "#58a0e8");
      px(ctx, wx + 2, winY + 2, 3, 2, "#c8ecff");
      px(ctx, wx + 4, winY + 1, 1, 7, "#f4f0e2");
      px(ctx, wx + 1, winY + 4, 8, 1, "#f4f0e2");
    }
  }

  // Tiny sign plaque on roof
  if (label) {
    const plaqueW = Math.min(w - 8, label.length * 4 + 6);
    const plaqueX = ox + Math.floor((w - plaqueW) / 2);
    const plaqueY = oy + roofH - 9;
    px(ctx, plaqueX, plaqueY, plaqueW, 7, PALETTE.ink);
    px(ctx, plaqueX + 1, plaqueY + 1, plaqueW - 2, 5, "#f8f4e4");
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "bold 5px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, ox + w / 2, plaqueY + 4);
  }
}

/** Draws a readable wooden or steel signpost on a 16x16 tile. */
export function drawSign(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  variant: "wood" | "steel" = "wood",
): void {
  px(ctx, ox + 4, oy + 13, 8, 2, "rgba(24, 48, 28, 0.35)");
  if (variant === "wood") {
    px(ctx, ox + 7, oy + 10, 2, 4, "#6c4424");
    px(ctx, ox + 2, oy + 3, 12, 8, PALETTE.ink);
    px(ctx, ox + 3, oy + 4, 10, 6, "#d49c5c");
    px(ctx, ox + 4, oy + 5, 8, 1, "#f0c888");
    px(ctx, ox + 4, oy + 7, 7, 1, "#8c5c2c");
    px(ctx, ox + 4, oy + 9, 5, 1, "#8c5c2c");
  } else {
    px(ctx, ox + 7, oy + 10, 2, 4, "#5c6874");
    px(ctx, ox + 2, oy + 2, 12, 9, PALETTE.ink);
    px(ctx, ox + 3, oy + 3, 10, 7, "#dce4ec");
    px(ctx, ox + 4, oy + 4, 8, 2, "#3c7cd0");
    px(ctx, ox + 4, oy + 7, 7, 1, "#5c6874");
  }
}

/** Draws a Pokeball-style collectible item capsule. */
export function drawCapsule(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  collected: boolean,
  animFrame: number,
): void {
  const bob = !collected && animFrame % 2 === 1 ? -1 : 0;
  px(ctx, ox + 4, oy + 12, 8, 2, "rgba(24, 48, 28, 0.38)");

  const cy = oy + 4 + bob;
  px(ctx, ox + 5, cy, 6, 8, PALETTE.ink);
  px(ctx, ox + 4, cy + 1, 8, 6, PALETTE.ink);

  const topColor = collected ? "#8a9498" : "#e84038";
  const topHighlight = collected ? "#b4bcc0" : "#ff8878";
  const bottomColor = collected ? "#c8d0d0" : "#f8faf4";

  px(ctx, ox + 5, cy + 1, 6, 3, topColor);
  px(ctx, ox + 6, cy + 1, 2, 1, topHighlight);
  px(ctx, ox + 5, cy + 4, 6, 1, PALETTE.ink);
  px(ctx, ox + 5, cy + 5, 6, 2, bottomColor);
  // Center button
  px(ctx, ox + 7, cy + 3, 2, 2, collected ? "#dce0e0" : "#f8f8f0");

  // Uncollected sparkle
  if (!collected && animFrame % 4 === 0) {
    px(ctx, ox + 12, cy - 1, 2, 1, "#fff8a8");
    px(ctx, ox + 13, cy - 2, 1, 3, "#fff8a8");
  }
}

/** Draws a golden Gym-Badge Trophy pedestal. */
export function drawTrophy(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  visited: boolean,
  animFrame: number,
): void {
  px(ctx, ox + 3, oy + 13, 10, 2, "rgba(24, 48, 28, 0.35)");
  // Stone pedestal
  px(ctx, ox + 3, oy + 9, 10, 5, PALETTE.ink);
  px(ctx, ox + 4, oy + 10, 8, 3, "#cfd8dc");
  px(ctx, ox + 4, oy + 10, 8, 1, "#f0f4f8");
  // Gold cup
  px(ctx, ox + 5, oy + 2, 6, 7, PALETTE.ink);
  px(ctx, ox + 6, oy + 3, 4, 4, "#f4c430");
  px(ctx, ox + 6, oy + 3, 2, 2, "#fff090");
  px(ctx, ox + 7, oy + 7, 2, 2, "#c89018");
  // Handles
  px(ctx, ox + 4, oy + 4, 1, 2, "#f4c430");
  px(ctx, ox + 11, oy + 4, 1, 2, "#f4c430");

  if (!visited && animFrame % 2 === 0) {
    px(ctx, ox + 11, oy + 1, 2, 1, "#fff8a8");
    px(ctx, ox + 12, oy, 1, 3, "#fff8a8");
  }
}

/** Draws the player trainer sprite (16x22) with optional Gen 3 bicycle! */
export function drawPlayer(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: Direction,
  stepFrame: number,
  onBike: boolean,
): void {
  // Align feet to bottom of 16x16 tile (sprite rises 6px above tile top)
  const sy = oy - 6;
  const stride = stepFrame === 1 ? -1 : stepFrame === 2 ? 1 : 0;

  // Ground shadow
  px(ctx, ox + 3, oy + 13, 10, 3, "rgba(20, 40, 24, 0.38)");

  // Bike wheels behind/below player when riding
  if (onBike) {
    const wheelY = oy + 10;
    if (dir === "left" || dir === "right") {
      px(ctx, ox + 1, wheelY, 5, 5, PALETTE.ink);
      px(ctx, ox + 2, wheelY + 1, 3, 3, "#d8e0e8");
      px(ctx, ox + 10, wheelY, 5, 5, PALETTE.ink);
      px(ctx, ox + 11, wheelY + 1, 3, 3, "#d8e0e8");
      px(ctx, ox + 4, wheelY + 1, 8, 2, "#e0483c");
    } else {
      px(ctx, ox + 6, wheelY + 1, 4, 5, PALETTE.ink);
      px(ctx, ox + 7, wheelY + 2, 2, 3, "#d8e0e8");
      px(ctx, ox + 4, oy + 6, 8, 2, "#b8c4d0");
    }
  }

  // Feet / shoes
  const leftFootY = oy + 12 + (onBike ? -1 : stride);
  const rightFootY = oy + 12 + (onBike ? -1 : -stride);
  px(ctx, ox + 4, leftFootY, 3, 3, PALETTE.ink);
  px(ctx, ox + 5, leftFootY + 1, 2, 1, "#e84838");
  px(ctx, ox + 9, rightFootY, 3, 3, PALETTE.ink);
  px(ctx, ox + 9, rightFootY + 1, 2, 1, "#e84838");

  // Legs (dark trousers)
  px(ctx, ox + 4, oy + 8, 8, 5, "#283440");
  px(ctx, ox + 7, oy + 10, 2, 3, PALETTE.ink);

  // Torso (Emerald green Gen 3 jacket + white collar)
  px(ctx, ox + 3, sy + 10, 10, 7, PALETTE.ink);
  px(ctx, ox + 4, sy + 11, 8, 5, "#2ea054");
  px(ctx, ox + 6, sy + 11, 4, 5, "#f4f6ec");
  // Arms
  px(ctx, ox + 2, sy + 11 + (stride > 0 ? 1 : 0), 2, 4, "#248044");
  px(ctx, ox + 12, sy + 11 + (stride < 0 ? 1 : 0), 2, 4, "#248044");

  // Head
  px(ctx, ox + 3, sy + 2, 10, 9, PALETTE.ink);
  px(ctx, ox + 4, sy + 3, 8, 7, "#f4c89c");

  // Gen 3 styled white-and-emerald cap/bandana + dark hair
  px(ctx, ox + 3, sy + 1, 10, 4, "#f4f8f0");
  px(ctx, ox + 3, sy + 4, 10, 2, "#2ea054");
  px(ctx, ox + 4, sy + 1, 8, 1, PALETTE.ink);

  if (dir === "up") {
    // Back of hair & backpack
    px(ctx, ox + 4, sy + 5, 8, 5, "#262228");
    px(ctx, ox + 5, sy + 11, 6, 5, "#d88c38");
    px(ctx, ox + 6, sy + 12, 4, 3, "#f0b45c");
  } else if (dir === "down") {
    // Hair tufts & eyes
    px(ctx, ox + 4, sy + 5, 2, 2, "#262228");
    px(ctx, ox + 10, sy + 5, 2, 2, "#262228");
    px(ctx, ox + 5, sy + 7, 2, 2, PALETTE.ink);
    px(ctx, ox + 9, sy + 7, 2, 2, PALETTE.ink);
  } else if (dir === "left") {
    px(ctx, ox + 8, sy + 5, 4, 4, "#262228");
    px(ctx, ox + 5, sy + 7, 2, 2, PALETTE.ink);
  } else {
    px(ctx, ox + 4, sy + 5, 4, 4, "#262228");
    px(ctx, ox + 9, sy + 7, 2, 2, PALETTE.ink);
  }
}

/** Draws the Oyen / Calico Pixel Cat follower (16x16). */
export function drawOyenCat(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  dir: Direction,
  animFrame: number,
  moving: boolean,
): void {
  const bob = moving && animFrame % 2 === 1 ? -1 : 0;
  const earTwitch = !moving && animFrame % 6 === 0 ? 1 : 0;
  const tailWag = animFrame % 2 === 0 ? 0 : 1;

  // Ground shadow
  px(ctx, ox + 4, oy + 13, 8, 2, "rgba(20, 40, 24, 0.34)");

  const cy = oy + bob;

  // Tail
  if (dir === "left") {
    px(ctx, ox + 12, cy + 7 + tailWag, 3, 2, "#d87020");
    px(ctx, ox + 13, cy + 5 + tailWag, 2, 3, "#f49838");
  } else if (dir === "right") {
    px(ctx, ox + 1, cy + 7 + tailWag, 3, 2, "#d87020");
    px(ctx, ox + 1, cy + 5 + tailWag, 2, 3, "#f49838");
  } else if (dir === "up") {
    px(ctx, ox + 7 + tailWag, cy + 10, 2, 4, "#f49838");
    px(ctx, ox + 7 + tailWag, cy + 12, 2, 2, "#fff4dc");
  }

  // Body (ginger orange + cream belly)
  px(ctx, ox + 4, cy + 7, 8, 6, PALETTE.ink);
  px(ctx, ox + 5, cy + 8, 6, 4, "#f49838");
  px(ctx, ox + 6, cy + 9, 4, 3, "#fff4dc");
  // Tabby stripes
  px(ctx, ox + 5, cy + 8, 2, 1, "#c86018");
  px(ctx, ox + 9, cy + 8, 2, 1, "#c86018");

  // Little white paws
  px(ctx, ox + 5, cy + 12, 2, 2, "#fff4dc");
  px(ctx, ox + 9, cy + 12, 2, 2, "#fff4dc");

  // Head
  px(ctx, ox + 4, cy + 2, 8, 6, PALETTE.ink);
  px(ctx, ox + 5, cy + 3, 6, 4, "#f49838");
  // Cute ears
  px(ctx, ox + 4, cy + 1 + earTwitch, 2, 2, "#d87020");
  px(ctx, ox + 10, cy + 1, 2, 2, "#d87020");
  px(ctx, ox + 5, cy + 2 + earTwitch, 1, 1, "#f8b4b4");
  px(ctx, ox + 10, cy + 2, 1, 1, "#f8b4b4");

  if (dir !== "up") {
    // Muzzle & eyes
    px(ctx, ox + 6, cy + 5, 4, 2, "#fff4dc");
    if (dir === "left") {
      px(ctx, ox + 5, cy + 4, 1, 2, PALETTE.ink);
      px(ctx, ox + 8, cy + 4, 1, 2, PALETTE.ink);
    } else if (dir === "right") {
      px(ctx, ox + 7, cy + 4, 1, 2, PALETTE.ink);
      px(ctx, ox + 10, cy + 4, 1, 2, PALETTE.ink);
    } else {
      px(ctx, ox + 6, cy + 4, 1, 2, PALETTE.ink);
      px(ctx, ox + 9, cy + 4, 1, 2, PALETTE.ink);
      px(ctx, ox + 7, cy + 6, 2, 1, "#f08890");
    }
  } else {
    // Tabby back stripes
    px(ctx, ox + 6, cy + 4, 4, 1, "#c86018");
  }
}

/** Draws a town NPC sprite (16x22). */
export function drawNpc(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  style: NpcStyle,
  animFrame: number,
  unvisited: boolean,
): void {
  const sy = oy - 6;
  const palettes: Record<NpcStyle, { hair: string; shirt: string; accent: string }> = {
    ayyman: { hair: "#242028", shirt: "#1e7a48", accent: "#a8e86c" },
    engineer: { hair: "#342820", shirt: "#3468b8", accent: "#88d0ff" },
    host: { hair: "#44241c", shirt: "#d04438", accent: "#f8d458" },
    postmaster: { hair: "#28303c", shirt: "#384c68", accent: "#f4c848" },
  };
  const p = palettes[style];

  // Ground shadow
  px(ctx, ox + 3, oy + 13, 10, 3, "rgba(20, 40, 24, 0.36)");

  // Feet & legs
  px(ctx, ox + 5, oy + 12, 2, 2, PALETTE.ink);
  px(ctx, ox + 9, oy + 12, 2, 2, PALETTE.ink);
  px(ctx, ox + 4, oy + 8, 8, 4, "#2c3440");

  // Torso
  px(ctx, ox + 3, sy + 10, 10, 7, PALETTE.ink);
  px(ctx, ox + 4, sy + 11, 8, 5, p.shirt);
  px(ctx, ox + 6, sy + 11, 4, 4, p.accent);

  // Head
  px(ctx, ox + 3, sy + 2, 10, 9, PALETTE.ink);
  px(ctx, ox + 4, sy + 3, 8, 7, "#f0c294");
  // Hair / cap
  px(ctx, ox + 3, sy + 1, 10, 4, p.hair);
  px(ctx, ox + 4, sy + 5, 2, 2, p.hair);
  px(ctx, ox + 10, sy + 5, 2, 2, p.hair);
  // Eyes
  px(ctx, ox + 5, sy + 7, 2, 2, PALETTE.ink);
  px(ctx, ox + 9, sy + 7, 2, 2, PALETTE.ink);

  // Subtle floating "!" indicator for unvisited NPCs
  if (unvisited) {
    const bob = animFrame % 2 === 0 ? 0 : -1;
    px(ctx, ox + 6, sy - 8 + bob, 4, 7, PALETTE.ink);
    px(ctx, ox + 7, sy - 7 + bob, 2, 5, "#fff8e0");
    px(ctx, ox + 7, sy - 6 + bob, 2, 2, "#e04038");
    px(ctx, ox + 7, sy - 3 + bob, 2, 1, "#e04038");
  }
}
