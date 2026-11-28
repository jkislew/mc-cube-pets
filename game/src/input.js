// Keyboard, mouse and pointer lock. Clicking the world locks the mouse; while it is locked the
// movement of the mouse turns the view and a left click mines. If the browser refuses pointer lock
// (some do on file:// addresses), holding the mouse and dragging still looks around.

(function (NS) {
  const SENSITIVITY = 0.0023;

  NS.createInput = function (canvas, player) {
    const keys = Object.create(null);
    let locked = false;
    let mineQueued = false;
    let dragging = false;
    let dragTravel = 0;

    function look(dx, dy) {
      player.yaw += dx * SENSITIVITY;
      player.pitch -= dy * SENSITIVITY;
      const limit = Math.PI / 2 - 0.02;
      player.pitch = Math.max(-limit, Math.min(limit, player.pitch));
    }

    function requestLock() {
      if (typeof canvas.requestPointerLock !== 'function') return;
      try {
        canvas.requestPointerLock();
      } catch (error) {
        // Dragging is the fallback; nothing to do here.
      }
    }

    window.addEventListener('mousemove', (event) => {
      if (locked) {
        look(event.movementX || 0, event.movementY || 0);
      } else if (dragging) {
        look(event.movementX || 0, event.movementY || 0);
        dragTravel += Math.abs(event.movementX || 0) + Math.abs(event.movementY || 0);
      }
    });

    canvas.addEventListener('mousedown', (event) => {
      if (event.button !== 0) return;
      if (locked) {
        mineQueued = true;
        return;
      }
      dragging = true;
      dragTravel = 0;
      requestLock();
    });

    window.addEventListener('mouseup', (event) => {
      if (event.button !== 0 || !dragging) return;
      dragging = false;
      // A click without much dragging is a mine, even when the mouse cannot be locked.
      if (!locked && dragTravel < 8) mineQueued = true;
    });

    document.addEventListener('pointerlockchange', () => {
      locked = document.pointerLockElement === canvas;
      if (locked) dragTravel = 0;
    });

    document.addEventListener('pointerlockerror', () => {
      locked = false;
    });

    window.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
      keys[event.code] = true;
    });

    window.addEventListener('keyup', (event) => {
      keys[event.code] = false;
    });

    // A key held while the window loses focus would otherwise stay held forever.
    window.addEventListener('blur', () => {
      for (const code in keys) keys[code] = false;
      dragging = false;
    });

    function moveAxis() {
      const forward = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
      return { forward, strafe };
    }

    function takeMine() {
      const wanted = mineQueued;
      mineQueued = false;
      return wanted;
    }

    return {
      keys,
      moveAxis,
      takeMine,
      requestLock,
      isLocked: () => locked,
    };
  };
})(window.CUBE_PETS);
