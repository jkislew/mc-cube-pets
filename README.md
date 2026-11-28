[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/jkislew/mc-cube-pets/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/jkislew/mc-cube-pets/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

# Cube Pets

Cube Pets is a small browser voxel sandbox. You drop into a blocky island and walk it in first
person, mining block by block — but nothing you mine is ever lost.

**Every block you mine becomes a pet.** Instead of vanishing, the block shrinks into a little cube
that pops out of the ground, hops with a squash-and-stretch bounce, and then falls into a loose
trailing line behind you as you explore. A counter in the corner keeps score: *Pets following*.

That is the twist: the world is your score, and the longer you dig, the longer your little parade
gets. It never gets in your way — pets are friends, not obstacles.

## Play

Open `game/index.html` in a desktop browser. There is no build step, no install and no network
request: the page runs straight off the files on disk.

## Controls

| Input | Action |
| --- | --- |
| Click the world | Lock the mouse and start looking around |
| Mouse | Look around |
| `W` `A` `S` `D` | Walk |
| `Space` | Jump |
| Left click | Mine the block under the crosshair |
| `Esc` | Release the mouse (click again to carry on) |

The crosshair outlives the block you aim at: a white outline shows which block is in reach.

## What is in the world

- A rolling island of grass, dirt, stone and sandy low ground, scattered with blocky trees.
- A thin bedrock floor you cannot mine, and invisible edges that keep you on the island.
- Six block kinds: grass, dirt, stone, sand, wood and leaves. Each one becomes a pet in its own
  colour, so a stone pet is grey and a leaf pet is green.
- A world seed in the address bar: open `game/index.html?seed=7` for another island.

## Files

- `game/index.html` — the page, the HUD and the start card.
- `game/style.css` — the cheerful UI around the canvas.
- `game/src/config.js` — every tuning number and the block table.
- `game/src/world.js` — the block grid, its seeded generation, trees, and block reads/writes.
- `game/src/player.js` — first-person movement, gravity and AABB collision.
- `game/src/pick.js` — the voxel raycast that finds the block under the crosshair.
- `game/src/pets.js` — the pet trail, following and the hop with squash and stretch.
- `game/src/render.js` — a small hand-written WebGL renderer: world mesh, grid highlight, pet cubes.
- `game/src/input.js` — keyboard, pointer lock and mouse look.
- `game/src/main.js` — boot and the single game loop.

Everything is plain HTML, CSS and JavaScript with no libraries, no images and no audio files: the
world is drawn from data, and the art is flat block colour with shaded faces and distance fog.

## License

MIT — see `LICENSE`.
