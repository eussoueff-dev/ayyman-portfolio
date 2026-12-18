import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PORTFOLIO, type Project } from "../../data/portfolio";
import { sfx } from "../../rpg/sfx";
import {
  drawBuilding,
  drawCapsule,
  drawNpc,
  drawOyenCat,
  drawPlayer,
  drawSign,
  drawTile,
  drawTrophy,
  TILE_SIZE,
  type Direction,
} from "../../rpg/sprites";
import {
  BUILDINGS,
  buildTileMap,
  findPath,
  getInteractableAt,
  getZoneAt,
  INTERACTABLES,
  isWalkable,
  MAP_HEIGHT,
  MAP_WIDTH,
  rollSkillEncounter,
  TOTAL_DISCOVERABLES,
  ZONES,
  type Interactable,
  type SkillEncounter,
  type ZoneInfo,
} from "../../rpg/world";

export interface Gen3PortfolioProps {
  /** Map of asset filename (from PORTFOLIO) -> resolved Astro image URL. */
  images: Record<string, string>;
  /** Profile portrait URL for the About modal. */
  profileImage: string;
}

interface DialogueState {
  speaker: string;
  lines: readonly string[];
  lineIndex: number;
  charIndex: number;
  onComplete?: () => void;
}

interface PlayerState {
  tx: number;
  ty: number;
  fromX: number;
  fromY: number;
  px: number;
  py: number;
  moving: boolean;
  moveProgress: number;
  dir: Direction;
  stepCount: number;
  // Oyen cat follower smoothly trails 1 tile behind
  catTx: number;
  catTy: number;
  catFromX: number;
  catFromY: number;
  catPx: number;
  catPy: number;
  catDir: Direction;
  pathQueue: { x: number; y: number }[];
  pendingInteract: Interactable | null;
}

function directionBetween(fx: number, fy: number, tx: number, ty: number): Direction {
  const dx = tx - fx;
  const dy = ty - fy;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx < 0 ? "left" : "right";
  }
  return dy < 0 ? "up" : "down";
}

function offsetForDirection(dir: Direction): { dx: number; dy: number } {
  switch (dir) {
    case "up":
      return { dx: 0, dy: -1 };
    case "down":
      return { dx: 0, dy: 1 };
    case "left":
      return { dx: -1, dy: 0 };
    case "right":
      return { dx: 1, dy: 0 };
  }
}

export default function Gen3Portfolio({ images, profileImage }: Gen3PortfolioProps) {
  const grid = useMemo(() => buildTileMap(), []);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isVisible, setIsVisible] = useState(true);
  const [currentZone, setCurrentZone] = useState<ZoneInfo>(ZONES[0]!);
  const [zoneBanner, setZoneBanner] = useState<string | null>(ZONES[0]!.name);
  const [discovered, setDiscovered] = useState<ReadonlySet<string>>(() => new Set());
  const [onBike, setOnBike] = useState(false);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [activeModal, setActiveModal] = useState<Interactable | null>(null);
  const [encounter, setEncounter] = useState<SkillEncounter | null>(null);
  const [encounterInspected, setEncounterInspected] = useState(false);
  const [encountersPaused, setEncountersPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [nearbyLabel, setNearbyLabel] = useState<string | null>(null);

  // Refs synced for the 60fps animation loop
  const keysRef = useRef<Set<string>>(new Set());
  const onBikeRef = useRef(onBike);
  const discoveredRef = useRef(discovered);
  const uiBlockedRef = useRef(false);
  const encountersPausedRef = useRef(encountersPaused);
  const grassStepsRef = useRef(0);
  const zoneIdRef = useRef(currentZone.id);
  const cameraRef = useRef({ x: 0, y: 0, scale: 3 });

  const playerRef = useRef<PlayerState>({
    tx: ZONES[0]!.spawnX,
    ty: ZONES[0]!.spawnY,
    fromX: ZONES[0]!.spawnX,
    fromY: ZONES[0]!.spawnY,
    px: ZONES[0]!.spawnX * TILE_SIZE,
    py: ZONES[0]!.spawnY * TILE_SIZE,
    moving: false,
    moveProgress: 0,
    dir: "down",
    stepCount: 0,
    catTx: ZONES[0]!.spawnX - 1,
    catTy: ZONES[0]!.spawnY,
    catFromX: ZONES[0]!.spawnX - 1,
    catFromY: ZONES[0]!.spawnY,
    catPx: (ZONES[0]!.spawnX - 1) * TILE_SIZE,
    catPy: ZONES[0]!.spawnY * TILE_SIZE,
    catDir: "right",
    pathQueue: [],
    pendingInteract: null,
  });

  useEffect(() => {
    onBikeRef.current = onBike;
  }, [onBike]);

  useEffect(() => {
    discoveredRef.current = discovered;
  }, [discovered]);

  useEffect(() => {
    encountersPausedRef.current = encountersPaused;
  }, [encountersPaused]);

  useEffect(() => {
    uiBlockedRef.current = Boolean(dialogue || activeModal || encounter || !isVisible);
  }, [dialogue, activeModal, encounter, isVisible]);

  // Listen for Astro dual-mode switching events
  useEffect(() => {
    const syncInitialMode = () => {
      const params = new URLSearchParams(window.location.search);
      const modeParam = params.get("mode");
      const hash = window.location.hash;
      const stored = window.sessionStorage.getItem("portfolio-mode");

      // Respect explicit URL ?mode=rpg, ?mode=classic, or section hashes (#work, #about, etc.)
      let showRpg = true;
      if (modeParam === "classic") {
        showRpg = false;
      } else if (modeParam === "rpg") {
        showRpg = true;
      } else if (hash && hash !== "#rpg") {
        showRpg = false;
      } else if (stored === "classic") {
        showRpg = false;
      }

      setIsVisible(showRpg);
      document.documentElement.classList.toggle("rpg-active", showRpg);
    };

    syncInitialMode();

    const onModeChange = (event: Event) => {
      const detail = (event as CustomEvent<{ mode: "rpg" | "classic" }>).detail;
      const showRpg = detail?.mode === "rpg";
      setIsVisible(showRpg);
      document.documentElement.classList.toggle("rpg-active", showRpg);
      window.sessionStorage.setItem("portfolio-mode", showRpg ? "rpg" : "classic");
      if (showRpg) {
        sfx.playTeleport();
      }
    };

    window.addEventListener("portfolio:mode", onModeChange);
    return () => {
      window.removeEventListener("portfolio:mode", onModeChange);
      document.documentElement.classList.remove("rpg-active");
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  const showBanner = useCallback((name: string) => {
    setZoneBanner(name);
    window.setTimeout(() => {
      setZoneBanner((prev) => (prev === name ? null : prev));
    }, 2400);
  }, []);

  // Show welcome banner briefly on first mount
  useEffect(() => {
    const timer = window.setTimeout(() => setZoneBanner(null), 2600);
    return () => window.clearTimeout(timer);
  }, []);

  const switchToClassic = useCallback(() => {
    sfx.playCancel();
    window.dispatchEvent(new CustomEvent("portfolio:mode", { detail: { mode: "classic" } }));
  }, []);

  const markDiscovered = useCallback(
    (item: Interactable) => {
      if (!item.discoverable) return;
      setDiscovered((prev) => {
        if (prev.has(item.id)) return prev;
        const next = new Set(prev);
        next.add(item.id);
        if (next.size === TOTAL_DISCOVERABLES) {
          showToast(`ALL ${TOTAL_DISCOVERABLES} LANDMARKS DISCOVERED! MASTER EXPLORER!`);
        }
        return next;
      });
    },
    [showToast],
  );

  const interactWith = useCallback(
    (item: Interactable) => {
      if (item.visual === "capsule") {
        sfx.playItemGet();
      } else {
        sfx.playConfirm();
      }

      markDiscovered(item);

      const opensModal =
        item.kind === "about" ||
        item.kind === "project" ||
        item.kind === "experiment" ||
        item.kind === "experience" ||
        item.kind === "community" ||
        item.kind === "achievement" ||
        item.kind === "contact";

      setDialogue({
        speaker: item.speaker,
        lines: item.dialogue,
        lineIndex: 0,
        charIndex: 0,
        ...(opensModal ? { onComplete: () => setActiveModal(item) } : {}),
      });
    },
    [markDiscovered],
  );

  const tryInteractInFront = useCallback(() => {
    if (uiBlockedRef.current) return;
    const p = playerRef.current;
    const { dx, dy } = offsetForDirection(p.dir);
    const direct = getInteractableAt(p.tx + dx, p.ty + dy);
    if (direct) {
      interactWith(direct);
      return;
    }

    // Fallback: check any adjacent interactable and turn toward it
    const dirs: Direction[] = ["up", "down", "left", "right"];
    for (const d of dirs) {
      const off = offsetForDirection(d);
      const found = getInteractableAt(p.tx + off.dx, p.ty + off.dy);
      if (found) {
        p.dir = d;
        interactWith(found);
        return;
      }
    }
  }, [interactWith]);

  const advanceDialogue = useCallback(() => {
    setDialogue((prev) => {
      if (!prev) return null;
      const fullLine = prev.lines[prev.lineIndex] ?? "";
      if (prev.charIndex < fullLine.length) {
        return { ...prev, charIndex: fullLine.length };
      }
      if (prev.lineIndex + 1 < prev.lines.length) {
        sfx.playConfirm();
        return { ...prev, lineIndex: prev.lineIndex + 1, charIndex: 0 };
      }
      sfx.playConfirm();
      const cb = prev.onComplete;
      if (cb) {
        window.setTimeout(cb, 0);
      }
      return null;
    });
  }, []);

  // Dialogue typewriter timer
  useEffect(() => {
    if (!dialogue) return;
    const currentLine = dialogue.lines[dialogue.lineIndex] ?? "";
    if (dialogue.charIndex >= currentLine.length) return;

    const timer = window.setTimeout(() => {
      setDialogue((prev) => {
        if (!prev) return null;
        const line = prev.lines[prev.lineIndex] ?? "";
        if (prev.charIndex >= line.length) return prev;
        if (prev.charIndex % 3 === 0) sfx.playBlip();
        return { ...prev, charIndex: prev.charIndex + 1 };
      });
    }, 18);

    return () => window.clearTimeout(timer);
  }, [dialogue]);

  const teleportToZone = useCallback(
    (zone: ZoneInfo) => {
      sfx.playTeleport();
      setDialogue(null);
      setActiveModal(null);
      setEncounter(null);

      const p = playerRef.current;
      p.tx = zone.spawnX;
      p.ty = zone.spawnY;
      p.fromX = zone.spawnX;
      p.fromY = zone.spawnY;
      p.px = zone.spawnX * TILE_SIZE;
      p.py = zone.spawnY * TILE_SIZE;
      p.moving = false;
      p.moveProgress = 0;
      p.dir = zone.facing;
      p.pathQueue = [];
      p.pendingInteract = null;

      // Place Oyen cat cleanly next to player on a walkable tile
      const catSpot = isWalkable(grid, zone.spawnX - 1, zone.spawnY)
        ? { x: zone.spawnX - 1, y: zone.spawnY }
        : { x: zone.spawnX, y: zone.spawnY + 1 };
      p.catTx = catSpot.x;
      p.catTy = catSpot.y;
      p.catFromX = catSpot.x;
      p.catFromY = catSpot.y;
      p.catPx = catSpot.x * TILE_SIZE;
      p.catPy = catSpot.y * TILE_SIZE;
      p.catDir = directionBetween(catSpot.x, catSpot.y, zone.spawnX, zone.spawnY);

      zoneIdRef.current = zone.id;
      setCurrentZone(zone);
      showBanner(zone.name);
    },
    [grid, showBanner],
  );

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isVisible) return;

      const key = e.key.toLowerCase();
      if (
        ["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d", " "].includes(key)
      ) {
        if (!activeModal) e.preventDefault();
      }

      if (key === "escape") {
        if (activeModal) {
          sfx.playCancel();
          setActiveModal(null);
          return;
        }
        if (encounter) {
          sfx.playCancel();
          setEncounter(null);
          setEncounterInspected(false);
          return;
        }
        if (dialogue) {
          setDialogue(null);
          return;
        }
      }

      if (key === " " || key === "enter" || key === "e") {
        if (encounter) {
          sfx.playCancel();
          setEncounter(null);
          setEncounterInspected(false);
          return;
        }
        if (dialogue) {
          advanceDialogue();
          return;
        }
        if (!activeModal) {
          tryInteractInFront();
          return;
        }
      }

      if (key === "shift" && !e.repeat && !uiBlockedRef.current) {
        setOnBike((prev) => {
          sfx.playBike(!prev);
          return !prev;
        });
      }

      keysRef.current.add(key);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [isVisible, activeModal, encounter, dialogue, advanceDialogue, tryInteractInFront]);

  // Canvas tap-to-walk handler
  const handleCanvasPointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (uiBlockedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      const { x: camX, y: camY, scale } = cameraRef.current;
      const worldPx = clickX / scale + camX;
      const worldPy = clickY / scale + camY;
      const targetTx = Math.floor(worldPx / TILE_SIZE);
      const targetTy = Math.floor(worldPy / TILE_SIZE);

      const p = playerRef.current;
      const clickedItem = getInteractableAt(targetTx, targetTy);

      // If already adjacent to clicked interactable, face and interact immediately
      if (
        clickedItem &&
        Math.abs(p.tx - clickedItem.x) + Math.abs(p.ty - clickedItem.y) === 1 &&
        !p.moving
      ) {
        p.dir = directionBetween(p.tx, p.ty, clickedItem.x, clickedItem.y);
        interactWith(clickedItem);
        return;
      }

      const path = findPath(grid, p.tx, p.ty, targetTx, targetTy);
      if (path.length > 0) {
        p.pathQueue = [...path];
        p.pendingInteract = clickedItem;
      }
    },
    [grid, interactWith],
  );

  // Main 60fps Game & Render Loop
  useEffect(() => {
    if (!isVisible) return;
    let rafId = 0;
    let lastTime = performance.now();

    const stepLoop = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      const animFrame = Math.floor(now / 360);

      const p = playerRef.current;

      // Update player movement
      if (!uiBlockedRef.current) {
        if (p.moving) {
          const duration = onBikeRef.current ? 92 : 160;
          p.moveProgress += dt / duration;
          if (p.moveProgress >= 1) {
            p.moveProgress = 0;
            p.moving = false;
            p.px = p.tx * TILE_SIZE;
            p.py = p.ty * TILE_SIZE;
            p.catPx = p.catTx * TILE_SIZE;
            p.catPy = p.catTy * TILE_SIZE;

            // Update zone banner if crossed into a new zone
            const newZone = getZoneAt(p.tx, p.ty);
            if (newZone.id !== zoneIdRef.current) {
              zoneIdRef.current = newZone.id;
              setCurrentZone(newZone);
              showBanner(newZone.name);
            }

            // Check tall-grass skill encounter
            const landedTile = grid[p.ty]?.[p.tx];
            if (landedTile === "tall_grass" && !encountersPausedRef.current) {
              grassStepsRef.current += 1;
              if (grassStepsRef.current >= 3 && Math.random() < 0.28) {
                grassStepsRef.current = 0;
                p.pathQueue = [];
                p.pendingInteract = null;
                sfx.playEncounter();
                setEncounterInspected(false);
                setEncounter(rollSkillEncounter());
              }
            } else {
              grassStepsRef.current = 0;
            }

            // Trigger pending tap-to-interact when arrived
            if (p.pathQueue.length === 0 && p.pendingInteract) {
              const target = p.pendingInteract;
              p.pendingInteract = null;
              p.dir = directionBetween(p.tx, p.ty, target.x, target.y);
              interactWith(target);
            }
          } else {
            const t = p.moveProgress;
            p.px = (p.fromX + (p.tx - p.fromX) * t) * TILE_SIZE;
            p.py = (p.fromY + (p.ty - p.fromY) * t) * TILE_SIZE;
            p.catPx = (p.catFromX + (p.catTx - p.catFromX) * t) * TILE_SIZE;
            p.catPy = (p.catFromY + (p.catTy - p.catFromY) * t) * TILE_SIZE;
          }
        }

        if (!p.moving) {
          let nextX = p.tx;
          let nextY = p.ty;
          let nextDir: Direction | null = null;

          const keys = keysRef.current;
          if (keys.has("arrowup") || keys.has("w")) {
            nextY -= 1;
            nextDir = "up";
          } else if (keys.has("arrowdown") || keys.has("s")) {
            nextY += 1;
            nextDir = "down";
          } else if (keys.has("arrowleft") || keys.has("a")) {
            nextX -= 1;
            nextDir = "left";
          } else if (keys.has("arrowright") || keys.has("d")) {
            nextX += 1;
            nextDir = "right";
          }

          if (nextDir) {
            // Manual key cancels any tap-to-walk queue
            p.pathQueue = [];
            p.pendingInteract = null;
            p.dir = nextDir;
            if (isWalkable(grid, nextX, nextY)) {
              p.catFromX = p.catTx;
              p.catFromY = p.catTy;
              p.catTx = p.tx;
              p.catTy = p.ty;
              p.catDir = directionBetween(p.catFromX, p.catFromY, p.catTx, p.catTy);

              p.fromX = p.tx;
              p.fromY = p.ty;
              p.tx = nextX;
              p.ty = nextY;
              p.moving = true;
              p.moveProgress = 0;
              p.stepCount += 1;
              sfx.playStep(grid[nextY]?.[nextX] === "tall_grass");
            }
          } else if (p.pathQueue.length > 0) {
            const nextStep = p.pathQueue.shift()!;
            p.dir = directionBetween(p.tx, p.ty, nextStep.x, nextStep.y);
            if (isWalkable(grid, nextStep.x, nextStep.y)) {
              p.catFromX = p.catTx;
              p.catFromY = p.catTy;
              p.catTx = p.tx;
              p.catTy = p.ty;
              p.catDir = directionBetween(p.catFromX, p.catFromY, p.catTx, p.catTy);

              p.fromX = p.tx;
              p.fromY = p.ty;
              p.tx = nextStep.x;
              p.ty = nextStep.y;
              p.moving = true;
              p.moveProgress = 0;
              p.stepCount += 1;
              sfx.playStep(grid[nextStep.y]?.[nextStep.x] === "tall_grass");
            } else {
              p.pathQueue = [];
              p.pendingInteract = null;
            }
          }

          // Update nearby interactable label
          const front = offsetForDirection(p.dir);
          const inFront = getInteractableAt(p.tx + front.dx, p.ty + front.dy);
          setNearbyLabel((prev) => {
            const next = inFront ? inFront.name : null;
            return prev === next ? prev : next;
          });
        }
      }

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = canvas.clientWidth;
        const cssH = canvas.clientHeight;
        if (cssW > 0 && cssH > 0) {
          const targetW = Math.floor(cssW * dpr);
          const targetH = Math.floor(cssH * dpr);
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
          }

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.save();
            ctx.scale(dpr, dpr);
            ctx.imageSmoothingEnabled = false;

            const scale = cssW < 640 ? 2.5 : 3;
            const viewW = cssW / scale;
            const viewH = cssH / scale;
            const worldW = MAP_WIDTH * TILE_SIZE;
            const worldH = MAP_HEIGHT * TILE_SIZE;

            let camX = p.px + TILE_SIZE / 2 - viewW / 2;
            let camY = p.py + TILE_SIZE / 2 - viewH / 2;
            camX = Math.max(0, Math.min(Math.max(0, worldW - viewW), camX));
            camY = Math.max(0, Math.min(Math.max(0, worldH - viewH), camY));

            if (worldW < viewW) camX = -(viewW - worldW) / 2;
            if (worldH < viewH) camY = -(viewH - worldH) / 2;

            cameraRef.current = { x: camX, y: camY, scale };

            ctx.fillStyle = "#183822";
            ctx.fillRect(0, 0, cssW, cssH);

            ctx.scale(scale, scale);
            ctx.translate(-Math.floor(camX), -Math.floor(camY));

            // 1. Visible terrain tiles
            const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
            const endTx = Math.min(MAP_WIDTH - 1, Math.ceil((camX + viewW) / TILE_SIZE) + 1);
            const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
            const endTy = Math.min(MAP_HEIGHT - 1, Math.ceil((camY + viewH) / TILE_SIZE) + 1);

            for (let ty = startTy; ty <= endTy; ty++) {
              const row = grid[ty];
              if (!row) continue;
              for (let tx = startTx; tx <= endTx; tx++) {
                const tile = row[tx];
                if (tile) {
                  drawTile(ctx, tile, tx, ty, tx * TILE_SIZE, ty * TILE_SIZE, animFrame);
                }
              }
            }

            // 2. Depth-sorted entities (buildings, interactables, Oyen cat, player)
            type RenderItem = { sortY: number; draw: () => void };
            const entities: RenderItem[] = [];

            for (const b of BUILDINGS) {
              entities.push({
                sortY: (b.y + b.h) * TILE_SIZE,
                draw: () =>
                  drawBuilding(ctx, b.x * TILE_SIZE, b.y * TILE_SIZE, b.w, b.h, b.theme, b.label),
              });
            }

            for (const item of INTERACTABLES) {
              const ix = item.x * TILE_SIZE;
              const iy = item.y * TILE_SIZE;
              const isVisited = discoveredRef.current.has(item.id);
              entities.push({
                sortY: iy + TILE_SIZE,
                draw: () => {
                  if (item.visual === "npc") {
                    drawNpc(
                      ctx,
                      ix,
                      iy,
                      item.npcStyle ?? "ayyman",
                      animFrame,
                      item.discoverable && !isVisited,
                    );
                  } else if (item.visual === "sign-wood") {
                    drawSign(ctx, ix, iy, "wood");
                  } else if (item.visual === "sign-steel") {
                    drawSign(ctx, ix, iy, "steel");
                  } else if (item.visual === "capsule") {
                    drawCapsule(ctx, ix, iy, isVisited, animFrame);
                  } else if (item.visual === "trophy") {
                    drawTrophy(ctx, ix, iy, isVisited, animFrame);
                  }
                },
              });
            }

            // Oyen Cat follower
            entities.push({
              sortY: p.catPy + TILE_SIZE - 1,
              draw: () => drawOyenCat(ctx, p.catPx, p.catPy, p.catDir, animFrame, p.moving),
            });

            // Player Trainer
            const stepFrame = p.moving ? (p.stepCount % 2 === 0 ? 1 : 2) : 0;
            entities.push({
              sortY: p.py + TILE_SIZE,
              draw: () => drawPlayer(ctx, p.px, p.py, p.dir, stepFrame, onBikeRef.current),
            });

            entities.sort((a, b) => a.sortY - b.sortY);
            for (const ent of entities) {
              ent.draw();
            }

            ctx.restore();
          }
        }
      }

      rafId = window.requestAnimationFrame(stepLoop);
    };

    rafId = window.requestAnimationFrame(stepLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, [isVisible, grid, interactWith, showBanner]);

  const setVirtualKey = (key: string, down: boolean) => {
    if (down) keysRef.current.add(key);
    else keysRef.current.delete(key);
  };

  const copyEmail = async () => {
    const email = PORTFOLIO.links.email.replace("mailto:", "");
    try {
      await navigator.clipboard.writeText(email);
      sfx.playItemGet();
      showToast(`COPIED ${email}!`);
    } catch {
      showToast(email);
    }
  };

  const renderModalContent = (item: Interactable) => {
    if (item.kind === "about") {
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">TRAINER CARD // ABOUT</div>
              <div className="rpg-modal__title">{PORTFOLIO.profile.name}</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            <div className="rpg-modal__profile">
              <img
                className="rpg-modal__avatar"
                src={profileImage}
                alt={PORTFOLIO.profile.name}
              />
              <div>
                <strong>{PORTFOLIO.profile.title}</strong> · {PORTFOLIO.profile.location}
                <p style={{ marginTop: "0.35rem" }}>{PORTFOLIO.profile.about.lead}</p>
              </div>
            </div>
            {PORTFOLIO.profile.about.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <div className="rpg-chips">
              {PORTFOLIO.facts.map((fact) => (
                <span key={fact.label} className="rpg-chip rpg-chip--gold">
                  {fact.label}: {fact.value}
                </span>
              ))}
            </div>
            <div className="rpg-chips">
              {PORTFOLIO.profile.interests.map((interest) => (
                <span key={interest} className="rpg-chip">
                  {interest}
                </span>
              ))}
            </div>
            <div className="rpg-modal__links">
              <a className="rpg-link-btn" href={PORTFOLIO.resumeUrl}>
                View Résumé →
              </a>
              <button type="button" className="rpg-link-btn rpg-link-btn--secondary" onClick={switchToClassic}>
                Open Classic Portfolio
              </button>
            </div>
          </div>
        </>
      );
    }

    if (item.kind === "project" && item.refIndex !== undefined) {
      const proj: Project | undefined = PORTFOLIO.projects[item.refIndex];
      if (!proj) return null;
      const imgUrl = proj.image ? images[proj.image] : undefined;
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">
                PROJECT {proj.index} // {proj.kind} {proj.year ? `· ${proj.year}` : ""}
              </div>
              <div className="rpg-modal__title">{proj.title}</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            {imgUrl && (
              <div className="rpg-modal__media">
                <img src={imgUrl} alt={proj.imageAlt || proj.title} />
              </div>
            )}
            <p>{proj.detail}</p>
            {proj.role && (
              <p>
                <strong>Role:</strong> {proj.role}
              </p>
            )}
            {proj.contributions && (
              <div>
                <strong>{proj.contributionsLabel}:</strong>
                <ul className="rpg-list" style={{ marginTop: "0.35rem" }}>
                  {proj.contributions.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {proj.recognition.length > 0 && (
              <div className="rpg-chips">
                {proj.recognition.map((rec) => (
                  <span key={rec} className="rpg-chip rpg-chip--gold">
                    ★ {rec}
                  </span>
                ))}
              </div>
            )}
            <div className="rpg-chips">
              {proj.stack.map((tech) => (
                <span key={tech} className="rpg-chip">
                  {tech}
                </span>
              ))}
            </div>
            <div className="rpg-modal__links">
              {proj.caseStudy && (
                <a className="rpg-link-btn" href={proj.caseStudy}>
                  Read Case Study →
                </a>
              )}
              {proj.live && (
                <a
                  className="rpg-link-btn rpg-link-btn--secondary"
                  href={proj.live.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {proj.live.label} ↗
                </a>
              )}
              {proj.repository && (
                <a
                  className="rpg-link-btn rpg-link-btn--secondary"
                  href={proj.repository.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {proj.repository.label} ↗
                </a>
              )}
            </div>
          </div>
        </>
      );
    }

    if (item.kind === "experiment" && item.refIndex !== undefined) {
      const exp = PORTFOLIO.experiments[item.refIndex];
      if (!exp) return null;
      const imgUrl = exp.image ? images[exp.image] : undefined;
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">EXPERIMENT CAPSULE // DISCOVERED</div>
              <div className="rpg-modal__title">{exp.title}</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            {imgUrl && (
              <div className="rpg-modal__media">
                <img src={imgUrl} alt={exp.title} />
              </div>
            )}
            <p>{exp.summary}</p>
            <div className="rpg-chips">
              {exp.stack.map((tech) => (
                <span key={tech} className="rpg-chip">
                  {tech}
                </span>
              ))}
            </div>
            <div className="rpg-modal__links">
              {exp.caseStudy && (
                <a className="rpg-link-btn" href={exp.caseStudy}>
                  Read Case Study →
                </a>
              )}
              {exp.live && (
                <a
                  className="rpg-link-btn"
                  href={exp.live.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {exp.live.label} ↗
                </a>
              )}
              {exp.repository && (
                <a
                  className="rpg-link-btn rpg-link-btn--secondary"
                  href={exp.repository.href}
                  target="_blank"
                  rel="noreferrer"
                >
                  {exp.repository.label} ↗
                </a>
              )}
            </div>
          </div>
        </>
      );
    }

    if (item.kind === "experience" && item.refIndex !== undefined) {
      const entry = PORTFOLIO.experience[item.refIndex];
      if (!entry) return null;
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">
                CAREER GUILD // {entry.type} {entry.period ? `· ${entry.period}` : ""}
              </div>
              <div className="rpg-modal__title">{entry.organization}</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            <p>
              <strong>{entry.role}</strong>
              {entry.location ? ` · ${entry.location}` : ""}
            </p>
            <p>{entry.description}</p>
            <div className="rpg-chips">
              {entry.focus.map((f) => (
                <span key={f} className="rpg-chip">
                  {f}
                </span>
              ))}
            </div>
          </div>
        </>
      );
    }

    if (item.kind === "community") {
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">COMMUNITY // ORGANISING</div>
              <div className="rpg-modal__title">Hackathons &amp; Build Days</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            {PORTFOLIO.community.map((c) => (
              <div key={c.organization}>
                <strong>
                  {c.title} — {c.organization} ({c.period})
                </strong>
                <p style={{ marginTop: "0.2rem" }}>{c.description}</p>
              </div>
            ))}
          </div>
        </>
      );
    }

    if (item.kind === "achievement" && item.refIndex !== undefined) {
      const award = PORTFOLIO.achievements[item.refIndex];
      if (!award) return null;
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">BADGE PLAZA // {award.period}</div>
              <div className="rpg-modal__title">{award.title}</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            <p>
              <strong>{award.organization}</strong>
            </p>
            <p>Recognised for {award.description}</p>
            <div className="rpg-modal__links">
              <a className="rpg-link-btn" href="/work/autoconstruct/">
                View AutoConstruct Case Study →
              </a>
            </div>
          </div>
        </>
      );
    }

    if (item.kind === "contact") {
      const email = PORTFOLIO.links.email.replace("mailto:", "");
      return (
        <>
          <div className="rpg-modal__header">
            <div>
              <div className="rpg-modal__eyebrow">HARBOR POST OFFICE // TRANSMISSION OPEN</div>
              <div className="rpg-modal__title">Let&apos;s Build Something Real</div>
            </div>
            <button
              type="button"
              className="rpg-btn"
              onClick={() => {
                sfx.playCancel();
                setActiveModal(null);
              }}
            >
              CLOSE [ESC]
            </button>
          </div>
          <div className="rpg-modal__body">
            <p>
              {PORTFOLIO.profile.availability} — based in {PORTFOLIO.profile.location}.
            </p>
            <div className="rpg-modal__links">
              <a className="rpg-link-btn" href={PORTFOLIO.links.email}>
                Email {email}
              </a>
              <button
                type="button"
                className="rpg-link-btn rpg-link-btn--secondary"
                onClick={() => void copyEmail()}
              >
                Copy Email
              </button>
              <a
                className="rpg-link-btn rpg-link-btn--secondary"
                href={PORTFOLIO.links.github}
                target="_blank"
                rel="noreferrer"
              >
                GitHub ↗
              </a>
              <a
                className="rpg-link-btn rpg-link-btn--secondary"
                href={PORTFOLIO.links.linkedin}
                target="_blank"
                rel="noreferrer"
              >
                LinkedIn ↗
              </a>
              <a className="rpg-link-btn rpg-link-btn--secondary" href={PORTFOLIO.resumeUrl}>
                Résumé Page →
              </a>
              <a className="rpg-link-btn rpg-link-btn--secondary" href={PORTFOLIO.resumePdfUrl}>
                Download PDF ↓
              </a>
            </div>
          </div>
        </>
      );
    }

    return null;
  };

  return (
    <div
      className="rpg-root"
      hidden={!isVisible}
      role="application"
      aria-label="Ayyman Eussoueff Gen 3 Interactive RPG Portfolio"
    >
      {/* Slim Gen 3 Top HUD */}
      <header className="rpg-hud">
        <div className="rpg-hud__brand">
          <span className="rpg-hud__zone">
            <span className="rpg-hud__dot" aria-hidden="true" />
            {currentZone.name}
          </span>
          <span className="rpg-hud__progress" title="Landmarks & Experiment Capsules Discovered">
            ★ {discovered.size}/{TOTAL_DISCOVERABLES}
          </span>
        </div>

        <nav className="rpg-hud__zones" aria-label="Fast-travel zones">
          {ZONES.map((zone) => (
            <button
              key={zone.id}
              type="button"
              className="rpg-btn rpg-btn--zone"
              data-active={currentZone.id === zone.id}
              onClick={() => teleportToZone(zone)}
            >
              {zone.label}
            </button>
          ))}
        </nav>

        <div className="rpg-hud__actions">
          <button
            type="button"
            className="rpg-btn rpg-btn--toggle"
            aria-pressed={onBike}
            onClick={() => {
              setOnBike((prev) => {
                sfx.playBike(!prev);
                return !prev;
              });
            }}
            title="Toggle Bike Speed (Shift)"
          >
            {onBike ? "BIKE ON" : "BIKE"}
          </button>
          <button
            type="button"
            className="rpg-btn rpg-btn--toggle"
            aria-pressed={sfxEnabled}
            onClick={() => {
              const next = sfx.toggle();
              setSfxEnabled(next);
            }}
            title="Toggle Chiptune SFX"
          >
            {sfxEnabled ? "SFX ON" : "SFX OFF"}
          </button>
          <button type="button" className="rpg-btn rpg-btn--classic" onClick={switchToClassic}>
            Classic Portfolio →
          </button>
        </div>
      </header>

      {/* Main Playable Canvas Stage */}
      <div className="rpg-stage">
        <canvas
          ref={canvasRef}
          className="rpg-canvas"
          onPointerDown={handleCanvasPointerDown}
        />

        {zoneBanner && <div className="rpg-zone-banner">{zoneBanner}</div>}

        {toast && (
          <div className="rpg-toast" role="status">
            {toast}
          </div>
        )}

        {!dialogue && !activeModal && !encounter && (
          <div className="rpg-hint">
            {nearbyLabel
              ? `Press SPACE or tap to inspect ${nearbyLabel}`
              : "WASD / Arrows or Click to walk · Shift = Bike · Step in tall grass for Skills"}
          </div>
        )}

        {/* Mobile On-Screen GBA Controls */}
        {!dialogue && !activeModal && !encounter && (
          <div className="rpg-touch-controls" aria-label="Touch movement controls">
            <div className="rpg-dpad">
              <button
                type="button"
                className="rpg-dpad__btn rpg-dpad__up"
                aria-label="Move up"
                onPointerDown={() => setVirtualKey("arrowup", true)}
                onPointerUp={() => setVirtualKey("arrowup", false)}
                onPointerLeave={() => setVirtualKey("arrowup", false)}
              >
                ▲
              </button>
              <button
                type="button"
                className="rpg-dpad__btn rpg-dpad__left"
                aria-label="Move left"
                onPointerDown={() => setVirtualKey("arrowleft", true)}
                onPointerUp={() => setVirtualKey("arrowleft", false)}
                onPointerLeave={() => setVirtualKey("arrowleft", false)}
              >
                ◀
              </button>
              <button
                type="button"
                className="rpg-dpad__btn rpg-dpad__right"
                aria-label="Move right"
                onPointerDown={() => setVirtualKey("arrowright", true)}
                onPointerUp={() => setVirtualKey("arrowright", false)}
                onPointerLeave={() => setVirtualKey("arrowright", false)}
              >
                ▶
              </button>
              <button
                type="button"
                className="rpg-dpad__btn rpg-dpad__down"
                aria-label="Move down"
                onPointerDown={() => setVirtualKey("arrowdown", true)}
                onPointerUp={() => setVirtualKey("arrowdown", false)}
                onPointerLeave={() => setVirtualKey("arrowdown", false)}
              >
                ▼
              </button>
            </div>
            <div className="rpg-action-pad">
              <button
                type="button"
                className="rpg-action-btn"
                aria-label="Interact"
                onClick={tryInteractInFront}
              >
                A
              </button>
            </div>
          </div>
        )}

        {/* Classic GBA Bottom Dialogue Box */}
        {dialogue && (
          <div className="rpg-dialogue-wrap">
            <div
              className="rpg-dialogue"
              role="dialog"
              aria-label={dialogue.speaker}
              onClick={advanceDialogue}
            >
              <span className="rpg-dialogue__speaker">{dialogue.speaker}</span>
              <p className="rpg-dialogue__text">
                {(dialogue.lines[dialogue.lineIndex] ?? "").slice(0, dialogue.charIndex)}
              </p>
              <div className="rpg-dialogue__footer">
                <span>
                  {dialogue.lineIndex + 1}/{dialogue.lines.length} · SPACE / TAP
                </span>
                <span className="rpg-dialogue__arrow" aria-hidden="true">
                  ▼
                </span>
              </div>
            </div>
          </div>
        )}

        {/* GBA-Framed Dossier Modal */}
        {activeModal && (
          <div
            className="rpg-modal-backdrop"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                sfx.playCancel();
                setActiveModal(null);
              }
            }}
          >
            <div className="rpg-modal" role="dialog" aria-modal="true" aria-label={activeModal.name}>
              {renderModalContent(activeModal)}
            </div>
          </div>
        )}

        {/* Tall-Grass Skill Encounter Card */}
        {encounter && (
          <div className="rpg-modal-backdrop">
            <div className="rpg-battle" role="dialog" aria-modal="true" aria-label="Skill Encounter">
              <div className="rpg-battle__arena">
                <div className="rpg-battle__hud">
                  <div className="rpg-battle__name-row">
                    <span className="rpg-battle__name">{encounter.skill}</span>
                    <span className="rpg-battle__lv">Lv.{encounter.level}</span>
                  </div>
                  <div className="rpg-battle__hp">
                    <div className="rpg-battle__hp-fill" />
                  </div>
                  <div style={{ marginTop: "0.3rem", fontSize: "0.68rem", color: "#486054" }}>
                    TYPE: {encounter.group.toUpperCase()}
                  </div>
                </div>
                <div className="rpg-battle__orb" aria-hidden="true">
                  {encounter.skill.slice(0, 2).toUpperCase()}
                </div>
              </div>
              <div className="rpg-battle__panel">
                <p>
                  A wild <strong>{encounter.skill}</strong> appeared in the tall grass!
                </p>
                {encounterInspected ? (
                  <div>
                    <p style={{ color: "#365042" }}>{encounter.note}</p>
                    <div className="rpg-chips" style={{ marginTop: "0.45rem" }}>
                      {encounter.evidence.length > 0 ? (
                        encounter.evidence.map((ev) => (
                          <span key={ev} className="rpg-chip rpg-chip--gold">
                            Used in: {ev}
                          </span>
                        ))
                      ) : (
                        <span className="rpg-chip">Active toolkit skill</span>
                      )}
                    </div>
                  </div>
                ) : (
                  <p style={{ color: "#4a6054", fontSize: "0.78rem" }}>
                    Inspect to see where Ayyman uses it, or press RUN to keep exploring.
                  </p>
                )}
                <div className="rpg-battle__actions">
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    {!encounterInspected && (
                      <button
                        type="button"
                        className="rpg-link-btn"
                        onClick={() => {
                          sfx.playConfirm();
                          setEncounterInspected(true);
                        }}
                      >
                        INSPECT
                      </button>
                    )}
                    <button
                      type="button"
                      className="rpg-link-btn rpg-link-btn--secondary"
                      onClick={() => {
                        sfx.playCancel();
                        setEncounter(null);
                        setEncounterInspected(false);
                      }}
                    >
                      RUN [ESC]
                    </button>
                  </div>
                  <label className="rpg-battle__mute">
                    <input
                      type="checkbox"
                      checked={encountersPaused}
                      onChange={(e) => setEncountersPaused(e.target.checked)}
                    />
                    Pause grass encounters
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
