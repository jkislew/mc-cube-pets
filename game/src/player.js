// The player: a box that walks the island in first person. It accelerates towards the wanted
// direction, falls under gravity and is pushed out of any block it would enter, one axis at a time.
// The camera's yaw and pitch live here too, because the mouse only ever nudges them.

(function (NS) {
  const P = NS.CONFIG.PLAYER;

  NS.createPlayer = function (world, spawn) {
    const player = {
      x: spawn.x,
      y: spawn.y,
      z: spawn.z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw: Math.PI,
      pitch: -0.08,
      onGround: false,
    };

    /** Whether the player's box, placed with its feet at (x, y, z), overlaps any solid block. */
    function collides(x, y, z) {
      const r = P.radius;
      const x0 = Math.floor(x - r);
      const x1 = Math.floor(x + r);
      const y0 = Math.floor(y + 0.001);
      const y1 = Math.floor(y + P.height - 0.001);
      const z0 = Math.floor(z - r);
      const z1 = Math.floor(z + r);
      for (let by = y0; by <= y1; by += 1) {
        for (let bz = z0; bz <= z1; bz += 1) {
          for (let bx = x0; bx <= x1; bx += 1) {
            if (world.isSolid(bx, by, bz)) return true;
          }
        }
      }
      return false;
    }

    /**
     * Advance one step. moveX and moveZ are the wanted walking direction on the ground plane
     * (already normalised), jump is whether the jump key is held.
     */
    function step(dt, moveX, moveZ, jump) {
      const grip = Math.min(1, P.accel * dt);
      player.vx += (moveX * P.speed - player.vx) * grip;
      player.vz += (moveZ * P.speed - player.vz) * grip;

      if (jump && player.onGround) {
        player.vy = P.jump;
        player.onGround = false;
      }
      player.vy = Math.max(-P.maxFall, player.vy - P.gravity * dt);

      // Horizontal movement, one axis at a time so a wall stops only that axis.
      player.x += player.vx * dt;
      if (collides(player.x, player.y, player.z)) {
        player.x -= player.vx * dt;
        player.vx = 0;
      }
      player.z += player.vz * dt;
      if (collides(player.x, player.y, player.z)) {
        player.z -= player.vz * dt;
        player.vz = 0;
      }

      // Falling and landing.
      if (player.vy < 0) player.onGround = false;
      player.y += player.vy * dt;
      if (collides(player.x, player.y, player.z)) {
        player.y -= player.vy * dt;
        if (player.vy < 0) player.onGround = true;
        player.vy = 0;
      }

      // Keep the look angles sane even if something else writes them.
      player.pitch = Math.max(-1.5, Math.min(1.5, player.pitch));
    }

    return { player, step, collides };
  };

  /** The eye's place in the world, from the player's feet. */
  NS.eyePosition = function (player) {
    return { x: player.x, y: player.y + P.eye, z: player.z };
  };

  /** The unit vector the camera looks along, from yaw and pitch. */
  NS.viewDir = function (yaw, pitch) {
    const cosPitch = Math.cos(pitch);
    return {
      x: Math.sin(yaw) * cosPitch,
      y: Math.sin(pitch),
      z: -Math.cos(yaw) * cosPitch,
    };
  };
})(window.CUBE_PETS);
