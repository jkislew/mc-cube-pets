// Drawing, with no library: one tiny WebGL program shades flat block faces, the face each way the
// sun does not reach is darker, and distance melts into the sky colour. The world is meshed on the
// CPU (one quad per face that touches air), rebuilt only when a block changes; the pets are one
// small cube drawn over and over with a scale and a tint.

(function (NS) {
  const C = NS.CONFIG;
  const SKY = C.COLORS.sky;
  const BLOCKS = C.BLOCKS;

  const VERTEX_SHADER = [
    'attribute vec3 aPos;',
    'attribute vec3 aColor;',
    'uniform mat4 uViewProj;',
    'uniform mat4 uModel;',
    'uniform vec3 uEye;',
    'uniform vec3 uTint;',
    'varying vec3 vColor;',
    'varying float vFog;',
    'void main() {',
    '  vec4 world = uModel * vec4(aPos, 1.0);',
    '  gl_Position = uViewProj * world;',
    '  vColor = aColor * uTint;',
    '  vFog = clamp((distance(world.xyz, uEye) - 22.0) / 34.0, 0.0, 1.0);',
    '}',
  ].join('\n');

  const FRAGMENT_SHADER = [
    'precision mediump float;',
    'uniform vec3 uFogColor;',
    'varying vec3 vColor;',
    'varying float vFog;',
    'void main() {',
    '  gl_FragColor = vec4(mix(vColor, uFogColor, vFog), 1.0);',
    '}',
  ].join('\n');

  // The six directions a block face can look, the four corners of each face in a ring, and how
  // much light that face catches: tops brightest, undersides darkest.
  const FACES = [
    { dx: 1, dy: 0, dz: 0, shade: 0.86, corners: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]] },
    { dx: -1, dy: 0, dz: 0, shade: 0.68, corners: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]] },
    { dx: 0, dy: 1, dz: 0, shade: 1.0, corners: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]] },
    { dx: 0, dy: -1, dz: 0, shade: 0.52, corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
    { dx: 0, dy: 0, dz: 1, shade: 0.78, corners: [[1, 0, 1], [1, 1, 1], [0, 1, 1], [0, 0, 1]] },
    { dx: 0, dy: 0, dz: -1, shade: 0.72, corners: [[0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]] },
  ];

  const FLOATS_PER_VERTEX = 6;
  const MAX_VERTICES = 480000;
  const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const TRIANGLE_ORDER = [0, 1, 2, 0, 2, 3];

  function perspective(out, fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2);
    const nf = 1 / (near - far);
    out[0] = f / aspect; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = f; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = (far + near) * nf; out[11] = -1;
    out[12] = 0; out[13] = 0; out[14] = 2 * far * near * nf; out[15] = 0;
    return out;
  }

  function lookAt(out, eye, target, up) {
    let zx = eye[0] - target[0];
    let zy = eye[1] - target[1];
    let zz = eye[2] - target[2];
    let length = Math.hypot(zx, zy, zz) || 1;
    zx /= length; zy /= length; zz /= length;

    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    length = Math.hypot(xx, xy, xz) || 1;
    xx /= length; xy /= length; xz /= length;

    const yx = zy * xz - zz * xy;
    const yy = zz * xx - zx * xz;
    const yz = zx * xy - zy * xx;

    out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
    out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
    out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
    out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    out[15] = 1;
    return out;
  }

  function multiply(out, a, b) {
    const result = new Float32Array(16);
    for (let column = 0; column < 4; column += 1) {
      const b0 = b[column * 4];
      const b1 = b[column * 4 + 1];
      const b2 = b[column * 4 + 2];
      const b3 = b[column * 4 + 3];
      result[column * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      result[column * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      result[column * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      result[column * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    out.set(result);
    return out;
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error('Shader failed to compile: ' + gl.getShaderInfoLog(shader));
    }
    return shader;
  }

  function createProgram(gl, vertexSource, fragmentSource) {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
    gl.bindAttribLocation(program, 0, 'aPos');
    gl.bindAttribLocation(program, 1, 'aColor');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error('Program failed to link: ' + gl.getProgramInfoLog(program));
    }
    return program;
  }

  /** Write one face's six vertices into the mesh buffer; returns the new write offset. */
  function writeFace(data, offset, px, py, pz, face, r, g, b) {
    for (let i = 0; i < 6; i += 1) {
      const corner = face.corners[TRIANGLE_ORDER[i]];
      data[offset] = px + corner[0];
      data[offset + 1] = py + corner[1];
      data[offset + 2] = pz + corner[2];
      data[offset + 3] = r;
      data[offset + 4] = g;
      data[offset + 5] = b;
      offset += FLOATS_PER_VERTEX;
    }
    return offset;
  }

  NS.createRenderer = function (canvas) {
    const gl = canvas.getContext('webgl', { antialias: true, alpha: false, depth: true });
    if (!gl) throw new Error('Cube Pets needs WebGL, and this browser did not give it one.');

    const program = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    const aPos = gl.getAttribLocation(program, 'aPos');
    const aColor = gl.getAttribLocation(program, 'aColor');
    const uViewProj = gl.getUniformLocation(program, 'uViewProj');
    const uModel = gl.getUniformLocation(program, 'uModel');
    const uEye = gl.getUniformLocation(program, 'uEye');
    const uTint = gl.getUniformLocation(program, 'uTint');
    const uFogColor = gl.getUniformLocation(program, 'uFogColor');

    const meshBuffer = gl.createBuffer();
    const petBuffer = gl.createBuffer();
    const boxBuffer = gl.createBuffer();
    const meshData = new Float32Array(MAX_VERTICES * FLOATS_PER_VERTEX);
    let vertexCount = 0;
    let dirty = true;

    const projection = new Float32Array(16);
    const view = new Float32Array(16);
    const viewProj = new Float32Array(16);
    const model = new Float32Array(16);

    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.clearColor(SKY[0], SKY[1], SKY[2], 1);
    gl.useProgram(program);

    function buildPetCube() {
      const data = [];
      for (const face of FACES) {
        // The cube stands on y = 0 so a squash keeps its feet on the ground.
        const offset = data.length;
        data.length = offset + 36;
        writeFace(data, offset, -0.5, 0, -0.5, face, face.shade, face.shade, face.shade);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, petBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    }

    function buildBox() {
      const corner = [
        [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1],
        [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1],
      ];
      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      const data = [];
      for (const edge of edges) {
        for (const index of edge) {
          data.push(corner[index][0], corner[index][1], corner[index][2], 1, 1, 1);
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, boxBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    }

    /** Rebuild the world mesh: one quad for every block face that has air on its other side. */
    function buildWorldMesh(world) {
      let offset = 0;
      const limit = meshData.length - 36;
      outer:
      for (let y = 0; y < C.WORLD.y; y += 1) {
        for (let z = 0; z < C.WORLD.z; z += 1) {
          for (let x = 0; x < C.WORLD.x; x += 1) {
            const id = world.get(x, y, z);
            if (id === 0) continue;
            const color = BLOCKS[id].color;
            if (!color) continue;
            for (let f = 0; f < FACES.length; f += 1) {
              const face = FACES[f];
              if (world.get(x + face.dx, y + face.dy, z + face.dz) !== 0) continue;
              if (offset > limit) break outer;
              // A hair of per-block brightness keeps large faces from looking like paint.
              const jitter = 0.94 + ((x * 7 + y * 13 + z * 23 + f * 11) % 9) * 0.012;
              const shade = face.shade * jitter;
              offset = writeFace(meshData, offset, x, y, z, face,
                color[0] * shade, color[1] * shade, color[2] * shade);
            }
          }
        }
      }
      vertexCount = offset / FLOATS_PER_VERTEX;
      gl.bindBuffer(gl.ARRAY_BUFFER, meshBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, meshData.subarray(0, offset), gl.DYNAMIC_DRAW);
      dirty = false;
    }

    function bindMesh(buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(aColor);
      gl.vertexAttribPointer(aColor, 3, gl.FLOAT, false, 24, 12);
    }

    function resize() {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(canvas.clientWidth * scale));
      const height = Math.max(1, Math.floor(canvas.clientHeight * scale));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
    }

    function drawPets(pets, time) {
      bindMesh(petBuffer);
      for (let i = 0; i < pets.length; i += 1) {
        const pet = pets[i];
        model[0] = pet.scaleXZ; model[1] = 0; model[2] = 0; model[3] = 0;
        model[4] = 0; model[5] = pet.scaleY; model[6] = 0; model[7] = 0;
        model[8] = 0; model[9] = 0; model[10] = pet.scaleXZ; model[11] = 0;
        model[12] = pet.drawX; model[13] = pet.drawY; model[14] = pet.drawZ; model[15] = 1;
        gl.uniformMatrix4fv(uModel, false, model);
        gl.uniform3f(uTint, pet.color[0], pet.color[1], pet.color[2]);
        gl.drawArrays(gl.TRIANGLES, 0, 36);
      }
    }

    function drawTarget(target, time) {
      const pulse = 0.55 + 0.35 * Math.sin(time * 6);
      model[0] = 1.012; model[1] = 0; model[2] = 0; model[3] = 0;
      model[4] = 0; model[5] = 1.012; model[6] = 0; model[7] = 0;
      model[8] = 0; model[9] = 0; model[10] = 1.012; model[11] = 0;
      model[12] = target.x - 0.006; model[13] = target.y - 0.006; model[14] = target.z - 0.006;
      model[15] = 1;
      gl.uniformMatrix4fv(uModel, false, model);
      gl.uniform3f(uTint, pulse, pulse, pulse);
      bindMesh(boxBuffer);
      gl.drawArrays(gl.LINES, 0, 24);
    }

    buildPetCube();
    buildBox();

    /** Paint one frame of the world from the camera, with the aimed block and the pets. */
    function draw(scene) {
      resize();
      if (dirty) buildWorldMesh(scene.world);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(SKY[0], SKY[1], SKY[2], 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const camera = scene.camera;
      const cosPitch = Math.cos(camera.pitch);
      const dir = {
        x: Math.sin(camera.yaw) * cosPitch,
        y: Math.sin(camera.pitch),
        z: -Math.cos(camera.yaw) * cosPitch,
      };
      const eye = [camera.x, camera.y, camera.z];
      lookAt(view, eye, [eye[0] + dir.x, eye[1] + dir.y, eye[2] + dir.z], [0, 1, 0]);
      perspective(projection, C.CAMERA.fov, canvas.width / canvas.height, C.CAMERA.near, C.CAMERA.far);
      multiply(viewProj, projection, view);

      gl.useProgram(program);
      gl.uniformMatrix4fv(uViewProj, false, viewProj);
      gl.uniform3f(uEye, eye[0], eye[1], eye[2]);
      gl.uniform3f(uFogColor, SKY[0], SKY[1], SKY[2]);

      gl.uniformMatrix4fv(uModel, false, IDENTITY);
      gl.uniform3f(uTint, 1, 1, 1);
      bindMesh(meshBuffer);
      gl.drawArrays(gl.TRIANGLES, 0, vertexCount);

      if (scene.target) drawTarget(scene.target, scene.time);
      drawPets(scene.pets, scene.time);
    }

    return {
      draw,
      /** Ask for the world mesh to be rebuilt on the next frame. */
      invalidate: () => { dirty = true; },
    };
  };
})(window.CUBE_PETS);
