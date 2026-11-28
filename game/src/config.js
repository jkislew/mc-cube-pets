// Every tuning number of Cube Pets in one place: the world's size and shape, the block kinds, the
// player's body and speed, how far mining reaches, and how the pets hop and trail behind.

window.CUBE_PETS = window.CUBE_PETS || {};

(function (NS) {
  const AIR = 0;
  const GRASS = 1;
  const DIRT = 2;
  const STONE = 3;
  const SAND = 4;
  const WOOD = 5;
  const LEAF = 6;
  const BEDROCK = 7;

  /**
   * Each block kind: its name, its face colour as red, green and blue from 0 to 1, whether it is
   * solid, and whether the player can mine it. A mined block becomes a pet in its own colour.
   */
  const BLOCKS = [
    { name: 'Air', color: null, solid: false, mineable: false },
    { name: 'Grass', color: [0.47, 0.76, 0.32], solid: true, mineable: true },
    { name: 'Dirt', color: [0.56, 0.39, 0.25], solid: true, mineable: true },
    { name: 'Stone', color: [0.56, 0.58, 0.63], solid: true, mineable: true },
    { name: 'Sand', color: [0.89, 0.81, 0.56], solid: true, mineable: true },
    { name: 'Wood', color: [0.62, 0.43, 0.25], solid: true, mineable: true },
    { name: 'Leaf', color: [0.32, 0.63, 0.29], solid: true, mineable: true },
    { name: 'Bedrock', color: [0.24, 0.25, 0.30], solid: true, mineable: false },
  ];

  NS.CONFIG = {
    BLOCK: { AIR, GRASS, DIRT, STONE, SAND, WOOD, LEAF, BEDROCK },
    BLOCKS,

    /** The grid, in blocks; y runs up, and the island's average ground height sits near the middle. */
    WORLD: { x: 72, y: 36, z: 72, baseHeight: 13 },

    /** The body is a box of this radius and height; the eye sits this far above the feet. */
    PLAYER: {
      radius: 0.3,
      height: 1.75,
      eye: 1.6,
      speed: 5.6,
      jump: 8.8,
      gravity: 26,
      accel: 14,
      reach: 6,
      maxFall: 40,
    },

    /** Pets are small cubes that follow the player's breadcrumb trail, hopping as they go. */
    PET: {
      size: 0.44,
      maxPets: 240,
      maxTrail: 360,
      trailStep: 0.3,
      followGap: 0.85,
      speed: 9,
      hopRate: 10,
      hopRateIdle: 3.4,
      hopHeight: 0.55,
    },

    CAMERA: { fov: 1.15, near: 0.08, far: 150 },
    COLORS: { sky: [0.63, 0.85, 0.97] },
  };
})(window.CUBE_PETS);
