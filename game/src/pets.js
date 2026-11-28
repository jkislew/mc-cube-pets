// The pets. The player leaves a breadcrumb trail wherever they walk; pet number i aims at the
// crumb a little further back than pet i-1, so the pets settle into a loose line behind them.
// A pet's height is never the trail's height: each pet stands on the highest block under its own
// feet (falling into a dug hole, stepping up a block), and only the hop arc lifts it off the
// ground. Each hop is on its own clock and squashes the pet when it lands. Pets are never solid,
// so a parade of them can never block the player.

(function (NS) {
  const C = NS.CONFIG;
  const P = C.PET;
  const FALL_ACCEL = 34;
  const TERRAIN = { Grass: true, Dirt: true, Stone: true, Sand: true, Bedrock: true };

  NS.createPets = function (world) {
    const pets = [];
    const trail = [];
    let lastX = null;
    let lastZ = null;

    /** Drop a crumb whenever the player has moved far enough since the last one. */
    function recordTrail(player) {
      const moved = lastX === null || Math.hypot(player.x - lastX, player.z - lastZ) >= P.trailStep;
      if (!moved) return;
      trail.unshift({ x: player.x, z: player.z });
      if (trail.length > P.maxTrail) trail.pop();
      lastX = player.x;
      lastZ = player.z;
    }

    /**
     * The terrain height under a pet: the first solid block of the column it stands in, ignoring
     * leaves and wood so a pet under a tree stays on the grass instead of climbing the canopy.
     * The height is always the ground itself, never the pet's own height, so a pet can neither
     * hover nor sink into a block.
     */
    function terrainUnder(x, z) {
      for (let y = world.height - 1; y >= 0; y -= 1) {
        const id = world.get(x, y, z);
        if (id !== C.BLOCK.AIR && TERRAIN[C.BLOCKS[id].name]) return y + 1;
      }
      return 1;
    }

    /** A mined block turns into a pet: it pops out of the ground where the block was. */
    function spawn(x, y, z, color, time) {
      const pet = {
        x: x + 0.5,
        y,
        z: z + 0.5,
        fallSpeed: 0,
        color: [
          Math.min(1, color[0] * 1.12 + 0.12),
          Math.min(1, color[1] * 1.12 + 0.12),
          Math.min(1, color[2] * 1.12 + 0.12),
        ],
        phase: Math.random() * Math.PI * 2,
        wobble: Math.random() * Math.PI * 2,
        size: 0.38 + Math.random() * 0.12,
        squash: 0.9,
        born: time,
        // Presentation fields, filled in by update: where it is drawn and how it is stretched.
        drawX: x + 0.5,
        drawY: y,
        drawZ: z + 0.5,
        scaleXZ: 0.01,
        scaleY: 0.01,
      };
      pets.push(pet);
      if (pets.length > P.maxPets) pets.shift();
      return pets.length;
    }

    /** How far back along the trail pet `i` should be walking. */
    function targetOf(i) {
      if (trail.length === 0) return null;
      const steps = Math.round(((i + 1) * P.followGap) / P.trailStep);
      return trail[Math.min(trail.length - 1, steps)];
    }

    function update(dt, time) {
      for (let i = 0; i < pets.length; i += 1) {
        const pet = pets[i];

        // Follow on the ground plane: step towards the crumb, quickly when it has fallen behind.
        const target = targetOf(i);
        let moving = false;
        if (target) {
          const dx = target.x - pet.x;
          const dz = target.z - pet.z;
          const distance = Math.hypot(dx, dz);
          if (distance > 0.04) {
            const pace = P.speed * Math.min(1.6, 0.4 + distance * 0.7);
            const stride = Math.min(distance, pace * dt);
            pet.x += (dx / distance) * stride;
            pet.z += (dz / distance) * stride;
            moving = distance > 0.18;
          }
        }

        // Stay on the terrain under its own feet: step up or down at once, fall into a hole.
        const ground = terrainUnder(Math.floor(pet.x), Math.floor(pet.z));
        if (pet.y <= ground) {
          pet.y = ground;
          pet.fallSpeed = 0;
        } else {
          pet.fallSpeed += FALL_ACCEL * dt;
          pet.y -= pet.fallSpeed * dt;
          if (pet.y <= ground) {
            pet.y = ground;
            pet.fallSpeed = 0;
            pet.squash = 1;
          }
        }

        // Hop on its own clock, above the ground; landing (the hop's falling half passing zero)
        // squashes it.
        const wasUp = Math.sin(pet.phase) > 0;
        pet.phase = (pet.phase + dt * (moving ? P.hopRate : P.hopRateIdle)) % (Math.PI * 2);
        const hop = Math.max(0, Math.sin(pet.phase));
        if (wasUp && Math.sin(pet.phase) <= 0) pet.squash = 1;
        pet.squash = Math.max(0, pet.squash - dt * 5);

        // A young pet grows out of the ground with a small pop.
        const age = Math.min(1, (time - pet.born) / 0.3);
        const pop = 0.35 + 0.65 * (1 - Math.pow(1 - age, 3));

        pet.scaleY = pet.size * pop * (1 + hop * 0.24 - pet.squash * 0.38);
        pet.scaleXZ = pet.size * pop * (1 - hop * 0.14 + pet.squash * 0.24);
        pet.drawX = pet.x + Math.sin(time * 1.6 + pet.wobble) * 0.15;
        pet.drawZ = pet.z + Math.cos(time * 1.2 + pet.wobble) * 0.15;
        pet.drawY = pet.y + hop * (moving ? P.hopHeight : P.hopHeight * 0.45);
      }
    }

    function count() {
      return pets.length;
    }

    return { spawn, update, recordTrail, count, list: pets };
  };
})(window.CUBE_PETS);
