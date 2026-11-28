// The block grid: seeded generation of a rolling island with sandy low ground and blocky trees,
// reading and writing single blocks, and the questions the rest of the game asks of it.

(function (NS) {
  const C = NS.CONFIG;
  const { AIR, GRASS, DIRT, STONE, SAND, WOOD, LEAF, BEDROCK, } = C.BLOCK;

  /** A cheap, stable hash of two integers and a seed, returned between 0 and 1. */
  function hash2(x, z, seed) {
    let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  function smooth(t) {
    return t * t * (3 - 2 * t);
  }

  /** Value noise: a bumpy surface that repeats on whole coordinates, blended smoothly between them. */
  function valueNoise(x, z, seed) {
    const x0 = Math.floor(x);
    const z0 = Math.floor(z);
    const fx = smooth(x - x0);
    const fz = smooth(z - z0);
    const a = hash2(x0, z0, seed);
    const b = hash2(x0 + 1, z0, seed);
    const c = hash2(x0, z0 + 1, seed);
    const d = hash2(x0 + 1, z0 + 1, seed);
    const near = a + (b - a) * fx;
    const far = c + (d - c) * fx;
    return near + (far - near) * fz;
  }

  NS.createWorld = function (seed) {
    const SX = C.WORLD.x;
    const SY = C.WORLD.y;
    const SZ = C.WORLD.z;
    const cells = new Uint8Array(SX * SY * SZ);
    const index = (x, y, z) => (y * SZ + z) * SX + x;

    function inside(x, y, z) {
      return x >= 0 && y >= 0 && z >= 0 && x < SX && y < SY && z < SZ;
    }

    /** The block at a cell, or air outside the grid (above all, under the floor stays solid). */
    function get(x, y, z) {
      if (!inside(x, y, z)) return AIR;
      return cells[index(x, y, z)];
    }

    function set(x, y, z, id) {
      if (inside(x, y, z)) cells[index(x, y, z)] = id;
    }

    /**
     * Whether a cell stops the player. The island is walled in: outside its sides and below it is
     * solid, so nobody walks off the edge or falls out of the world.
     */
    function isSolid(x, y, z) {
      if (y < 0) return true;
      if (y >= SY) return false;
      if (x < 0 || z < 0 || x >= SX || z >= SZ) return true;
      return C.BLOCKS[cells[index(x, y, z)]].solid;
    }

    /** The topmost solid block of a column, or 0. */
    function heightAt(x, z) {
      for (let y = SY - 1; y >= 0; y -= 1) {
        if (isSolid(x, y, z)) return y;
      }
      return 0;
    }

    const heights = new Uint8Array(SX * SZ);

    function plantTree(x, z, groundY) {
      const trunk = 3 + Math.floor(hash2(x, z, seed + 13) * 3);
      for (let i = 0; i < trunk; i += 1) set(x, groundY + i, z, WOOD);
      const crown = groundY + trunk;
      for (let dy = -2; dy <= 1; dy += 1) {
        const r = dy <= -1 ? 2 : 1;
        for (let dx = -r; dx <= r; dx += 1) {
          for (let dz = -r; dz <= r; dz += 1) {
            if (Math.abs(dx) === r && Math.abs(dz) === r) continue;
            if (get(x + dx, crown + dy, z + dz) === AIR) set(x + dx, crown + dy, z + dz, LEAF);
          }
        }
      }
    }

    /** Lay a new island: hills, a stone core, sandy low ground, a bedrock floor, then trees. */
    function generate() {
      cells.fill(AIR);
      for (let z = 0; z < SZ; z += 1) {
        for (let x = 0; x < SX; x += 1) {
          const broad = valueNoise(x * 0.045, z * 0.045, seed) - 0.5;
          const fine = valueNoise(x * 0.14, z * 0.14, seed + 91) - 0.5;
          let h = Math.round(C.WORLD.baseHeight + broad * 13 + fine * 3);
          h = Math.max(4, Math.min(SY - 10, h));
          heights[z * SX + x] = h;
          for (let y = 0; y < h; y += 1) {
            let id;
            if (y === 0) id = BEDROCK;
            else if (y < h - 4) id = STONE;
            else if (y < h - 1) id = DIRT;
            else id = h <= C.WORLD.baseHeight - 3 ? SAND : GRASS;
            set(x, y, z, id);
          }
        }
      }

      // Trees, kept away from the middle so the player always starts on open ground.
      for (let z = 3; z < SZ - 3; z += 1) {
        for (let x = 3; x < SX - 3; x += 1) {
          if (hash2(x, z, seed + 7) < 0.985) continue;
          if (Math.abs(x - SX / 2) < 6 && Math.abs(z - SZ / 2) < 6) continue;
          const ground = heights[z * SX + x];
          if (get(x, ground - 1, z) !== GRASS) continue;
          plantTree(x, z, ground);
        }
      }
    }

    /** A safe place to stand: the middle of the island, on top of the ground. */
    function spawnPoint() {
      const x = Math.floor(SX / 2) + 0.5;
      const z = Math.floor(SZ / 2) + 0.5;
      return { x, y: heightAt(Math.floor(x), Math.floor(z)) + 1, z };
    }

    generate();
    return { get, set, isSolid, heightAt, spawnPoint, seed, width: SX, height: SY, depth: SZ };
  };
})(window.CUBE_PETS);
