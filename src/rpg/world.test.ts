import { describe, expect, it } from "vitest";
import { buildTileMap, findPath, INTERACTABLES, isWalkable, ZONES } from "./world";

describe("Gen 3 overworld map", () => {
  const grid = buildTileMap();
  const homeSpawn = ZONES[0]!;

  it("places every fast-travel zone spawn on a walkable tile", () => {
    for (const zone of ZONES) {
      expect(isWalkable(grid, zone.spawnX, zone.spawnY)).toBe(true);
    }
  });

  it("ensures every interactable is reachable from Town Square spawn", () => {
    for (const item of INTERACTABLES) {
      const path = findPath(grid, homeSpawn.spawnX, homeSpawn.spawnY, item.x, item.y);
      const alreadyAdjacent =
        Math.abs(homeSpawn.spawnX - item.x) + Math.abs(homeSpawn.spawnY - item.y) === 1;
      expect(
        path.length > 0 || alreadyAdjacent,
        `Interactable "${item.id}" at (${item.x}, ${item.y}) must be reachable`,
      ).toBe(true);
    }
  });
});
