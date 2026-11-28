// Boot and the one loop: read the input, walk the player, record the trail, mine what the crosshair
// points at and paint the frame. The seed in the address bar picks the island.

(function (NS) {
  const C = NS.CONFIG;

  const params = new URLSearchParams(window.location.search);
  const seedParam = Number.parseInt(params.get('seed') || '', 10);
  const seed = Number.isInteger(seedParam) ? seedParam : 20261128;

  const canvas = document.getElementById('game');
  const petCount = document.getElementById('pet-count');
  const startScreen = document.getElementById('start');

  const world = NS.createWorld(seed);
  const spawn = world.spawnPoint();
  const { player, step } = NS.createPlayer(world, spawn);
  const input = NS.createInput(canvas, player);
  const pets = NS.createPets(world);

  let renderer;
  try {
    renderer = NS.createRenderer(canvas);
  } catch (error) {
    startScreen.innerHTML = '<h1>Cube Pets</h1><p class="tagline">' + error.message + '</p>';
    return;
  }

  let started = false;
  let elapsed = 0;

  /** Mine the block under the crosshair: it becomes a pet, in that block's colour. */
  function mine() {
    const eye = NS.eyePosition(player);
    const dir = NS.viewDir(player.yaw, player.pitch);
    const hit = NS.raycast(world, eye, dir, C.PLAYER.reach);
    if (!hit) return;
    const block = C.BLOCKS[hit.id];
    if (!block.mineable) return;
    world.set(hit.x, hit.y, hit.z, C.BLOCK.AIR);
    renderer.invalidate();
    pets.spawn(hit.x, hit.y, hit.z, block.color, elapsed);
    petCount.textContent = String(pets.count());
  }

  function begin() {
    started = true;
    startScreen.classList.add('hidden');
    input.requestLock();
  }

  startScreen.addEventListener('click', begin);
  window.addEventListener('keydown', (event) => {
    if (!started && (event.code === 'Space' || event.code === 'Enter')) begin();
  });

  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    elapsed += dt;

    if (started) {
      const axis = input.moveAxis();
      let moveX = 0;
      let moveZ = 0;
      if (axis.forward !== 0 || axis.strafe !== 0) {
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        moveX = sin * axis.forward + cos * axis.strafe;
        moveZ = -cos * axis.forward + sin * axis.strafe;
        const length = Math.hypot(moveX, moveZ) || 1;
        moveX /= length;
        moveZ /= length;
      }
      step(dt, moveX, moveZ, input.keys.Space === true);
      pets.recordTrail(player);
      if (input.takeMine()) mine();
    }

    pets.update(dt, elapsed);

    const eye = NS.eyePosition(player);
    const dir = NS.viewDir(player.yaw, player.pitch);
    renderer.draw({
      world,
      camera: { x: eye.x, y: eye.y, z: eye.z, yaw: player.yaw, pitch: player.pitch },
      target: started ? NS.raycast(world, eye, dir, C.PLAYER.reach) : null,
      pets: pets.list,
      time: elapsed,
    });
  }

  requestAnimationFrame(frame);
})(window.CUBE_PETS);
