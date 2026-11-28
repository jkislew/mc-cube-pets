// The block under the crosshair: a walk in small steps from the eye along the view direction,
// cell by cell (Amanatides and Woo), that stops at the first solid block within reach.

(function (NS) {
  /**
   * Cast a ray through the grid and return the first block it hits as
   * { x, y, z, id, nx, ny, nz, distance }, or null when nothing is in reach.
   */
  NS.raycast = function (world, origin, dir, maxDistance) {
    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const deltaX = dir.x === 0 ? Infinity : Math.abs(1 / dir.x);
    const deltaY = dir.y === 0 ? Infinity : Math.abs(1 / dir.y);
    const deltaZ = dir.z === 0 ? Infinity : Math.abs(1 / dir.z);

    let maxX = dir.x === 0 ? Infinity : (stepX > 0 ? x + 1 - origin.x : origin.x - x) / Math.abs(dir.x);
    let maxY = dir.y === 0 ? Infinity : (stepY > 0 ? y + 1 - origin.y : origin.y - y) / Math.abs(dir.y);
    let maxZ = dir.z === 0 ? Infinity : (stepZ > 0 ? z + 1 - origin.z : origin.z - z) / Math.abs(dir.z);

    let distance = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;

    for (let guard = 0; guard < 256 && distance <= maxDistance; guard += 1) {
      const id = world.get(x, y, z);
      if (id !== 0) return { x, y, z, id, nx, ny, nz, distance };
      if (y < 0) return null;

      if (maxX < maxY && maxX < maxZ) {
        x += stepX;
        distance = maxX;
        maxX += deltaX;
        nx = -stepX;
        ny = 0;
        nz = 0;
      } else if (maxY < maxZ) {
        y += stepY;
        distance = maxY;
        maxY += deltaY;
        nx = 0;
        ny = -stepY;
        nz = 0;
      } else {
        z += stepZ;
        distance = maxZ;
        maxZ += deltaZ;
        nx = 0;
        ny = 0;
        nz = -stepZ;
      }
    }
    return null;
  };
})(window.CUBE_PETS);
