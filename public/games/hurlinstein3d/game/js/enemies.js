// D-05: enemy state machine. States are idle, patrol, (D-05b) chase and
// (D-53) investigate.
// Positions are in cells, like the player. Speeds are cells per 60 Hz ticker
// unit, so they are multiplied by ticker.deltaTime.

const ticksPerSecond = 60;
const enemyIdleSeconds = 2;
const enemyIdleTicks = enemyIdleSeconds * ticksPerSecond;
const enemyPatrolSpeed = 1 / ticksPerSecond;
const enemyChaseSpeed = 2 / ticksPerSecond;
const enemySightDistance = maxRayDistance;
const enemyLoseSightTicks = ticksPerSecond;
// D-53: after losing sight, the enemy walks to the remembered spot at chase
// speed and searches there for this long before returning to patrol
const enemyInvestigateSpeed = enemyChaseSpeed;
const enemyInvestigateTicks = 5 * ticksPerSecond;
// D-53: getting this close to the remembered spot counts as arriving, like
// the chase stop distance enemyStopDistance (js/config.js)
const enemyInvestigateStopDistance = 0.5;
// D-53: a full second without moving ends a blocked investigation early
const enemyInvestigateStuckTicks = ticksPerSecond;
// D-53: the walk back to the saved patrol route gets the same cutoff
const enemyPatrolStuckTicks = ticksPerSecond;
// D-55: how far a shot is heard, in cells. Sound crosses walls, so hearing
// does not reuse the sight DDA; an enemy behind a wall still turns toward the
// shot. Ten cells is well under the 24 cell sight distance.
const enemyHearingRange = 10;
// D-57: how far an enemy's shout reaches, in cells. A shout carries less than
// a shotgun blast, crosses walls like any sound, and never bounces onward.
const enemyAlertShareDistance = 8;
// D-58: bounded local navigation. The search stays within this many cells of
// the enemy, so it always ends quickly and never builds a global graph of the
// infinite world. Team decision: a square window of eight cells.
const enemyNavigationRadius = 8;
// D-58: a fully blocked chase steps aside after this long, so a doorway jam
// resolves instead of pressing forever
const enemyNavStuckTicks = ticksPerSecond;
// D-58: the four orthogonal neighbours in the tie-break order north, east,
// south, west. Y grows downward, so north is Y minus one.
const navigationNeighbourOffsets = [[0, -1], [1, 0], [0, 1], [-1, 0]];
// TDD 6.6: the enemy keeps half its width away from walls, so its body never
// crosses a wall even when it cuts a corner
const enemyCollisionRadius = enemyWidth / 2;

// D-27c / TDD 2.3.1: contact damage comes in whole hit points. An enemy closer
// than contactDistance hits once as soon as its wait is over, then waits a
// second. D-19c: the amount is per enemy, one for a regular, two for the boss.
const contactDistance = 0.6;
const contactHitWaitTicks = ticksPerSecond;

// D-23 / TDD 3.6: only the chunks this close to the player's chunk are active.
// Two chunks (32 cells) cover maxRayDistance (24 cells) from anywhere in the
// player's chunk, so every enemy the player can see or touch is inside the
// 5 by 5 block. The rest stay frozen in place until the player comes back.
const activeChunkRadius = Math.ceil(maxRayDistance / chunkSize);

// D-23: the enemy lists to update and draw this frame, at most 25 lists read
// from the Map, so the cost does not grow with the explored world. With the
// admin toggle off it is every loaded chunk, as before D-23, to compare FPS.
function getActiveEnemyLists(player) {
  if (!gameSettings.activeAreaOnly) {
    return enemiesByChunk.values();
  }
  const playerChunkX = Math.floor(player.posX / chunkSize);
  const playerChunkY = Math.floor(player.posY / chunkSize);
  const lists = [];
  for (let cy = playerChunkY - activeChunkRadius; cy <= playerChunkY + activeChunkRadius; cy += 1) {
    for (let cx = playerChunkX - activeChunkRadius; cx <= playerChunkX + activeChunkRadius; cx += 1) {
      const enemies = enemiesByChunk.get(getChunkKey(cx, cy));
      if (enemies !== undefined) {
        lists.push(enemies);
      }
    }
  }
  return lists;
}

// D-25: the chunk the player stood in the last time far enemies were gathered
let gatheredChunkX = null;
let gatheredChunkY = null;

// D-25 and D-38 / TDD 2.3.2: when the player enters another chunk, every live
// enemy out of play moves to a room of the four door neighbors of the new
// chunk, to the one with the fewest enemies, with the same rules as the start
// of the game (js/world.js). The ones still alive, the boss included, stay one
// door away in the infinite world. With no free cell left, an enemy waits
// where it is.
function gatherFarEnemies(player) {
  const playerChunkX = Math.floor(player.posX / chunkSize);
  const playerChunkY = Math.floor(player.posY / chunkSize);
  if (playerChunkX === gatheredChunkX && playerChunkY === gatheredChunkY) {
    return;
  }
  gatheredChunkX = playerChunkX;
  gatheredChunkY = playerChunkY;

  const areas = getSpawnAreas(player);
  let freeCells = 0;
  for (const area of areas) {
    freeCells += area.roomCells.length + area.corridorCells.length;
  }
  const outOfPlay = collectOutOfPlayEnemies(player, freeCells);
  for (const enemy of outOfPlay) {
    const cell = takeSpreadSpawnCell(areas);
    moveEnemyToCell(enemy, cell.x, cell.y);
  }
}

// D-38: at most limit enemies out of play, one per free cell. Collected first
// and moved after, so no list changes while it is being walked. Stopping at
// the limit keeps a chunk change cheap with 100,000 enemies and full rooms.
function collectOutOfPlayEnemies(player, limit) {
  const outOfPlay = [];
  if (limit === 0) {
    return outOfPlay;
  }
  for (const enemies of enemiesByChunk.values()) {
    for (const enemy of enemies) {
      if (isEnemyOutOfPlay(enemy, player)) {
        outOfPlay.push(enemy);
        if (outOfPlay.length === limit) {
          return outOfPlay;
        }
      }
    }
  }
  return outOfPlay;
}

// D-38: an enemy is in play in the player's chunk or a door neighbor (chunk
// distance 0 or 1 counting only straight steps), while it chases, or while
// the player could see it. Only the hidden ones move, so nobody sees one vanish.
function isEnemyOutOfPlay(enemy, player) {
  if (enemy.state === "chase") {
    return false;
  }
  const playerChunkX = Math.floor(player.posX / chunkSize);
  const playerChunkY = Math.floor(player.posY / chunkSize);
  const chunkSteps = Math.abs(enemy.chunkX - playerChunkX) + Math.abs(enemy.chunkY - playerChunkY);
  if (chunkSteps <= 1) {
    return false;
  }
  return isHiddenFromPlayer(enemy.posX, enemy.posY, player);
}

// D-25: the enemy reappears idle at the center of the new cell, listed in its
// new chunk and cell
function moveEnemyToCell(enemy, cellX, cellY) {
  removeEnemyFromCell(enemy);
  removeEnemyFromChunk(enemy);
  enemy.posX = cellX + 0.5;
  enemy.posY = cellY + 0.5;
  enemy.cellX = cellX;
  enemy.cellY = cellY;
  enemy.chunkX = Math.floor(cellX / chunkSize);
  enemy.chunkY = Math.floor(cellY / chunkSize);
  enemy.state = "idle";
  enemy.stateTime = 0;
  enemy.lastSeenPosition = null;
  addEnemyToChunk(enemy);
  registerEnemyAtCell(enemy);
}

// D-27c: the hit points the active enemies take from the player this frame
function getContactDamage(player, deltaTime) {
  if (isBossFalling()) {
    return 0;
  }
  let damage = 0;
  for (const enemies of getActiveEnemyLists(player)) {
    for (const enemy of enemies) {
      damage += updateContactHit(enemy, player, deltaTime);
    }
  }
  return damage;
}

// D-27c: each enemy keeps its own wait, which runs down in and out of contact,
// so stepping in and out never gives more than one hit per second
function updateContactHit(enemy, player, deltaTime) {
  enemy.hitWait = Math.max(0, enemy.hitWait - deltaTime);
  const touching = Math.hypot(enemy.posX - player.posX, enemy.posY - player.posY) < contactDistance;
  if (!touching || enemy.hitWait > 0) {
    return 0;
  }
  enemy.hitWait = contactHitWaitTicks;
  return enemy.contactDamage;
}

// D-23: only the active enemies move. An enemy that crossed into another chunk
// changes lists after the loop, so no list changes while it is being walked.
function updateEnemies(player, deltaTime) {
  const changedChunk = [];
  for (const enemies of getActiveEnemyLists(player)) {
    for (const enemy of enemies) {
      updateEnemyState(enemy, player, deltaTime);
      if (hasLeftItsChunk(enemy)) {
        changedChunk.push(enemy);
      }
    }
  }
  for (const enemy of changedChunk) {
    moveEnemyToItsChunk(enemy);
  }
}

// D-05a and D-05b: idle waits, patrol walks a route and scans for the player,
// chase follows the player until it loses sight for a full second, then
// (D-53) investigates the remembered spot.
function updateEnemyState(enemy, player, deltaTime) {
  if (enemy.state === "idle") {
    enemy.stateTime += deltaTime;
    if (enemy.stateTime >= enemyIdleTicks) {
      startPatrol(enemy);
    }
  } else if (enemy.state === "patrol") {
    updatePatrol(enemy, player, deltaTime);
  } else if (enemy.state === "chase") {
    updateChase(enemy, player, deltaTime);
  } else if (enemy.state === "investigate") {
    updateInvestigate(enemy, player, deltaTime);
  }
}

// D-05b: 360 degree line of sight. The ray direction points straight at the
// player, so the player sits at parameter 1 of the ray. A wall closer than that
// (perpWallDist < 1) blocks the view. Same DDA used for rendering and shooting.
function hasLineOfSight(enemy, player) {
  const rayDirX = player.posX - enemy.posX;
  const rayDirY = player.posY - enemy.posY;
  if (Math.hypot(rayDirX, rayDirY) > enemySightDistance) {
    return false;
  }
  const ray = castRay(enemy.posX, enemy.posY, rayDirX, rayDirY);
  return !ray.hit || ray.perpWallDist >= 1;
}

// D-52: retain a copy of the player's world position only after the existing
// DDA confirms visibility. A copied point cannot drift with the player object.
function updateEnemyLastSeenPosition(enemy, player) {
  if (!hasLineOfSight(enemy, player)) {
    return false;
  }
  enemy.lastSeenPosition = { x: player.posX, y: player.posY };
  return true;
}

// D-05b: chase follows the player while the sight holds. D-58: a fully
// blocked line takes a bounded detour, and a full second pressed into a jam
// makes the enemy step aside, so a group never blocks a doorway for good.
function updateChase(enemy, player, deltaTime) {
  if (updateEnemyLastSeenPosition(enemy, player)) {
    enemy.stateTime = 0;
    // D-58: finish the side step first: the jam only clears when one yields
    if (enemy.stepAsideTarget) {
      updateStepAside(enemy, player, deltaTime);
      return;
    }
    if (moveEnemyWithNavigation(enemy, { x: player.posX, y: player.posY }, getChaseStep(enemy, player, deltaTime))) {
      enemy.navStuckTime = 0;
    } else {
      enemy.navStuckTime += deltaTime;
      if (enemy.navStuckTime >= enemyNavStuckTicks) {
        startStepAside(enemy, player);
      }
    }
    updateEnemyCell(enemy);
    return;
  }
  enemy.stepAsideTarget = null;
  enemy.stateTime += deltaTime;
  if (enemy.stateTime >= enemyLoseSightTicks) {
    startInvestigate(enemy);
  }
}

// D-59: the boss chase speed of each phase, in cells per second. Team
// decision: it grows with every phase but stays under the player's 3.125
// cells per second, so even a desperate boss can be outrun, barely.
const bossPhaseChaseSpeeds = [2, 2.5, 3];

// D-59: the boss phase for its current health. The phase is derived, never
// stored, so a respawned boss keeps it and a fresh one starts full.
// D-66b: the milestones are shares of the boss hit points of the admin panel
// (D-19c): full above three fifths, wounded above one fifth, desperate below.
// With the default 5 that is full at 5 and 4, wounded at 3 and 2, desperate
// at 1, and a boss given 20 points stays full only down to 13. Multiplying
// both sides by 5 keeps the comparison in whole numbers.
function getBossPhase(health, maxHealth = gameSettings.bossHealth) {
  if (health * 5 > maxHealth * 3) {
    return 0;
  }
  if (health * 5 > maxHealth) {
    return 1;
  }
  return 2;
}

// D-27b / TDD 2.3.2: the step is cut to what is left until enemyStopDistance,
// so the enemy stops in front of the player and never walks into its body.
// The move is along the line to the player, so it never ends closer than that.
// D-59: the boss runs at its phase speed.
function getChaseStep(enemy, player, deltaTime) {
  const speed = enemy.isBoss ? bossPhaseChaseSpeeds[getBossPhase(enemy.health)] / ticksPerSecond : enemyChaseSpeed;
  const distance = Math.hypot(player.posX - enemy.posX, player.posY - enemy.posY);
  const room = Math.max(0, distance - enemyStopDistance);
  return Math.min(speed * deltaTime, room);
}

// D-53: losing sight for a full second sends the enemy to look where it last
// knew the player: seen through the DDA (D-52) or heard from a shot (D-55).
// Without a remembered spot it returns to its saved route.
function startInvestigate(enemy) {
  if (!enemy.lastSeenPosition) {
    resumePatrol(enemy);
    return;
  }
  enemy.state = "investigate";
  enemy.stateTime = 0;
  enemy.investigateStuckTime = 0;
}

// D-53: walk to the remembered spot, then return to the saved patrol route:
// on arriving, when the search time runs out, or when nothing moved for a
// full second because a wall blocks the way. Seeing the player again goes
// back to chase and warns its neighbours (D-57).
function updateInvestigate(enemy, player, deltaTime) {
  if (updateEnemyLastSeenPosition(enemy, player)) {
    enemy.state = "chase";
    enemy.stateTime = 0;
    enemy.navStuckTime = 0;
    shareSightingWithNeighbours(enemy, player);
    return;
  }
  const target = enemy.lastSeenPosition;
  if (!target) {
    resumePatrol(enemy);
    return;
  }
  const distance = Math.hypot(target.x - enemy.posX, target.y - enemy.posY);
  if (distance <= enemyInvestigateStopDistance) {
    resumePatrol(enemy);
    return;
  }
  const beforeX = enemy.posX;
  const beforeY = enemy.posY;
  moveEnemyWithNavigation(enemy, target, enemyInvestigateSpeed * deltaTime);
  updateEnemyCell(enemy);
  if (enemy.posX === beforeX && enemy.posY === beforeY) {
    enemy.investigateStuckTime += deltaTime;
    if (enemy.investigateStuckTime >= enemyInvestigateStuckTicks) {
      resumePatrol(enemy);
      return;
    }
  } else {
    enemy.investigateStuckTime = 0;
  }
  enemy.stateTime += deltaTime;
  if (enemy.stateTime >= enemyInvestigateTicks) {
    resumePatrol(enemy);
  }
}

// D-55: a successful shot is heard within enemyHearingRange of the weapon,
// walls or not. Whoever hears it investigates the firing position with the
// D-53 rules; an enemy already chasing is left alone, it knows already. The
// newest shot wins: hearing again re-targets the search and restarts its timer.
function alertEnemiesToShot(player) {
  const originX = player.posX;
  const originY = player.posY;
  const rangeSquared = enemyHearingRange * enemyHearingRange;
  for (const enemies of getActiveEnemyLists(player)) {
    for (const enemy of enemies) {
      if (enemy.state === "chase") {
        continue;
      }
      const dx = enemy.posX - originX;
      const dy = enemy.posY - originY;
      if (dx * dx + dy * dy > rangeSquared) {
        continue;
      }
      enemy.lastSeenPosition = { x: originX, y: originY };
      startInvestigate(enemy);
    }
  }
}

// D-57: an enemy that just saw the player shouts. Neighbours within
// enemyAlertShareDistance of the shouter investigate the position it saw,
// with the same rules as hearing a shot: chasing enemies are left alone (the
// shouter itself is already chasing when it calls) and the newest report
// wins. The shout never cascades: investigating a shout never starts another.
function shareSightingWithNeighbours(enemy, player) {
  const shoutX = enemy.posX;
  const shoutY = enemy.posY;
  const rangeSquared = enemyAlertShareDistance * enemyAlertShareDistance;
  for (const enemies of getActiveEnemyLists(player)) {
    for (const other of enemies) {
      if (other === enemy || other.state === "chase") {
        continue;
      }
      const dx = other.posX - shoutX;
      const dy = other.posY - shoutY;
      if (dx * dx + dy * dy > rangeSquared) {
        continue;
      }
      other.lastSeenPosition = { x: player.posX, y: player.posY };
      startInvestigate(other);
    }
  }
}

// D-54: the room an enemy lives in, if its cell is inside one. It reads the
// cached room list like the renderer does; a live enemy's chunk is always
// generated, so this never forces a generation.
function getEnemyRoom(enemy) {
  const cx = Math.floor(enemy.cellX / chunkSize);
  const cy = Math.floor(enemy.cellY / chunkSize);
  const rooms = roomsByChunk.get(getChunkKey(cx, cy)) || [];
  return rooms.find((room) =>
    enemy.cellX >= room.x && enemy.cellX < room.x + room.width &&
    enemy.cellY >= room.y && enemy.cellY < room.y + room.height) || null;
}

// A patrol route is a loop of air cell centers, walked one point after the
// other. A corridor enemy paces its own cell and one neighbour (D-05a); a room
// enemy walks three to five points of its room (D-54). With no route to walk
// it stays idle instead of pacing a wall.
function startPatrol(enemy) {
  const room = getEnemyRoom(enemy);
  const route = room === null ? buildCorridorPatrolRoute(enemy) : buildRoomPatrolRoute(enemy, room);
  if (route === null || route.length < 2) {
    enemy.state = "idle";
    enemy.stateTime = 0;
    return;
  }
  enemy.patrolRoute = route;
  enemy.patrolTargetIndex = 1;
  enemy.state = "patrol";
  enemy.stateTime = 0;
  enemy.patrolStuckTime = 0;
}

// D-05a: the corridor route, the enemy's own cell and one open neighbour
function buildCorridorPatrolRoute(enemy) {
  const neighbour = choosePatrolNeighbour(enemy);
  if (neighbour === null) {
    return null;
  }
  return [{ x: enemy.cellX + 0.5, y: enemy.cellY + 0.5 }, neighbour];
}

// D-54: the room route, a loop over the enemy's own cell plus two to four
// more cells of the room, drawn without repeats with the same partial shuffle
// the spawn uses, so the same seed walks the same route. Rooms are carved
// rectangles, so every point is air and no step between points crosses a wall.
function buildRoomPatrolRoute(enemy, room) {
  const candidates = [];
  for (let y = room.y; y < room.y + room.height; y += 1) {
    for (let x = room.x; x < room.x + room.width; x += 1) {
      if (x !== enemy.cellX || y !== enemy.cellY) {
        candidates.push({ x: x + 0.5, y: y + 0.5 });
      }
    }
  }
  const picks = Math.min(2 + Math.floor(gameRandom() * 3), candidates.length);
  const route = [{ x: enemy.cellX + 0.5, y: enemy.cellY + 0.5 }];
  for (let index = 0; index < picks; index += 1) {
    route.push(pickRandomCell(candidates, index));
  }
  return route;
}

// D-53: after the search, back to the route the enemy walked before the
// chase, from wherever the search left it. Without a saved route it picks a
// fresh one around the current cell.
function resumePatrol(enemy) {
  if (enemy.patrolRoute) {
    enemy.state = "patrol";
    enemy.stateTime = 0;
    enemy.patrolStuckTime = 0;
    return;
  }
  startPatrol(enemy);
}

function choosePatrolNeighbour(enemy) {
  const options = [];
  const neighbours = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [offsetX, offsetY] of neighbours) {
    if (getCell(enemy.cellX + offsetX, enemy.cellY + offsetY) === 0) {
      options.push({ x: enemy.cellX + offsetX + 0.5, y: enemy.cellY + offsetY + 0.5 });
    }
  }
  if (options.length === 0) {
    return null;
  }
  return options[Math.floor(gameRandom() * options.length)];
}

// D-41d: an enemy that spots the player growls once, as it starts the chase.
// D-57: the sighting is shouted to the enemies near the spotter.
// D-53: a resumed route can be far away, so a full second without moving
// gives up on it and picks a fresh route around the current cell.
function updatePatrol(enemy, player, deltaTime) {
  if (updateEnemyLastSeenPosition(enemy, player)) {
    enemy.state = "chase";
    enemy.stateTime = 0;
    enemy.navStuckTime = 0;
    playEnemySound("enemyAlert", enemy, player);
    shareSightingWithNeighbours(enemy, player);
    return;
  }
  const target = enemy.patrolRoute[enemy.patrolTargetIndex];
  const beforeX = enemy.posX;
  const beforeY = enemy.posY;
  moveEnemyToward(enemy, target, enemyPatrolSpeed * deltaTime);
  updateEnemyCell(enemy);
  if (enemy.posX === beforeX && enemy.posY === beforeY) {
    enemy.patrolStuckTime += deltaTime;
    if (enemy.patrolStuckTime >= enemyPatrolStuckTicks) {
      startPatrol(enemy);
      return;
    }
  } else {
    enemy.patrolStuckTime = 0;
  }
  if (Math.abs(enemy.posX - target.x) < 0.001 && Math.abs(enemy.posY - target.y) < 0.001) {
    enemy.posX = target.x;
    enemy.posY = target.y;
    enemy.patrolTargetIndex = (enemy.patrolTargetIndex + 1) % enemy.patrolRoute.length;
  }
}

function moveEnemyToward(enemy, target, distance) {
  const offsetX = target.x - enemy.posX;
  const offsetY = target.y - enemy.posY;
  const length = Math.hypot(offsetX, offsetY);
  if (length === 0) {
    return;
  }
  const step = Math.min(distance, length);
  const moveX = offsetX / length * step;
  const moveY = offsetY / length * step;

  // Slide by axis against the walls, like the player, so the enemy never walks
  // into a wall it is chasing past
  if (canEnemyStandAt(enemy.posX + moveX, enemy.posY) &&
      canEnemyKeepDistance(enemy, enemy.posX + moveX, enemy.posY)) {
    enemy.posX += moveX;
  }
  if (canEnemyStandAt(enemy.posX, enemy.posY + moveY) &&
      canEnemyKeepDistance(enemy, enemy.posX, enemy.posY + moveY)) {
    enemy.posY += moveY;
  }
}

// D-27e: check nearby registered enemies before accepting either axis.
function canEnemyKeepDistance(enemy, posX, posY) {
  const radius = enemy.width / 2;
  // Include every cell that could contain a colliding regular enemy or boss.
  const searchRadius = radius + bossWidth / 2;
  const minX = Math.floor(posX - searchRadius);
  const maxX = Math.floor(posX + searchRadius);
  const minY = Math.floor(posY - searchRadius);
  const maxY = Math.floor(posY + searchRadius);
  for (let x = minX; x <= maxX; x += 1) {
    for (let y = minY; y <= maxY; y += 1) {
      for (const other of getEnemiesAtCell(x, y)) {
        if (other === enemy) continue;
        const minDistance = radius + other.width / 2;
        const dx = posX - other.posX;
        const dy = posY - other.posY;
        if (dx * dx + dy * dy < minDistance * minDistance) return false;
      }
    }
  }
  return true;
}

// TDD 6.6: a square footprint, side 2 * enemyCollisionRadius, must not touch a
// wall cell
function canEnemyStandAt(posX, posY) {
  const minX = Math.floor(posX - enemyCollisionRadius);
  const maxX = Math.floor(posX + enemyCollisionRadius);
  const minY = Math.floor(posY - enemyCollisionRadius);
  const maxY = Math.floor(posY + enemyCollisionRadius);

  for (let x = minX; x <= maxX; x += 1) {
    for (let y = minY; y <= maxY; y += 1) {
      if (getCell(x, y) !== 0) {
        return false;
      }
    }
  }
  return true;
}

// D-58: squared distance between two cells, to compare without a root
// (CLAUDE.md 4.2)
function navigationDistanceSquared(x1, y1, x2, y2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy;
}

// D-58: a cell the enemy may route through: air, and no other enemy's body
// registered on it. Bodies are coarse blockers; the movement spacing still
// decides the final positions.
function isNavigationCellFree(enemy, cellX, cellY) {
  if (getCell(cellX, cellY) !== 0) {
    return false;
  }
  for (const other of getEnemiesAtCell(cellX, cellY)) {
    if (other !== enemy) {
      return false;
    }
  }
  return true;
}

// D-58: the passable neighbours of a cell, closest to the goal first, ties
// broken north, east, south, west. The order only breaks ties: every step
// costs the same, so the route found is still a shortest one.
function getNavigationNeighbours(enemy, cell, startX, startY, goalX, goalY) {
  const neighbours = [];
  for (let index = 0; index < navigationNeighbourOffsets.length; index += 1) {
    const x = cell.x + navigationNeighbourOffsets[index][0];
    const y = cell.y + navigationNeighbourOffsets[index][1];
    if (Math.abs(x - startX) > enemyNavigationRadius || Math.abs(y - startY) > enemyNavigationRadius) {
      continue;
    }
    if (!isNavigationCellFree(enemy, x, y)) {
      continue;
    }
    const distance = navigationDistanceSquared(x, y, goalX, goalY);
    neighbours.push({ x, y, prev: cell, distance, order: distance * 4 + index });
  }
  neighbours.sort((first, second) => first.order - second.order);
  return neighbours;
}

// D-58: the first step of a bounded breadth first search over air cells.
// Walls and cells held by another enemy's body do not pass, so the route
// bends around corners and jams. When the goal cannot be reached the search
// steps toward the closest reachable cell, so a distant target keeps its
// direction as the window moves with the enemy. Returns null when the enemy
// stands on the goal's cell or has nowhere to go.
function getNavigationWaypoint(enemy, targetX, targetY) {
  const startX = Math.floor(enemy.posX);
  const startY = Math.floor(enemy.posY);
  const goalX = Math.floor(targetX);
  const goalY = Math.floor(targetY);
  if (startX === goalX && startY === goalY) {
    return null;
  }

  const start = { x: startX, y: startY, prev: null };
  const visited = new Map();
  visited.set(getChunkKey(startX, startY), start);
  const queue = [start];
  let head = 0;
  let best = start;
  let bestDistance = navigationDistanceSquared(startX, startY, goalX, goalY);

  while (head < queue.length) {
    const cell = queue[head];
    head += 1;
    if (cell.x === goalX && cell.y === goalY) {
      best = cell;
      break;
    }
    for (const neighbour of getNavigationNeighbours(enemy, cell, startX, startY, goalX, goalY)) {
      const key = getChunkKey(neighbour.x, neighbour.y);
      if (visited.has(key)) {
        continue;
      }
      visited.set(key, neighbour);
      queue.push(neighbour);
      if (neighbour.distance < bestDistance) {
        bestDistance = neighbour.distance;
        best = neighbour;
      }
    }
  }

  let step = best;
  if (step.prev === null) {
    return null;
  }
  while (step.prev.prev !== null) {
    step = step.prev;
  }
  return { x: step.x + 0.5, y: step.y + 0.5 };
}

// D-58: straight first; only a fully blocked line takes the bounded search.
// The found step sticks until its cell is reached, so the detour is walked
// instead of fighting the straight pull every tick, and the waypoint is
// dropped when the target moves to another cell. Returns false when nothing
// moved. A step of zero means the enemy already stands at the stop distance:
// that is the goal, not a jam.
function moveEnemyWithNavigation(enemy, target, step) {
  if (step <= 0) {
    return true;
  }
  const goalX = Math.floor(target.x);
  const goalY = Math.floor(target.y);
  const beforeX = enemy.posX;
  const beforeY = enemy.posY;

  if (enemy.navWaypoint && enemy.navWaypoint.goalX === goalX && enemy.navWaypoint.goalY === goalY) {
    moveEnemyToward(enemy, enemy.navWaypoint, step);
    // D-58: the detour completes at the waypoint's center. Dropping it at the
    // cell edge leaves the enemy grinding the wall face it meant to avoid.
    if (Math.abs(enemy.posX - enemy.navWaypoint.x) < 0.001 &&
        Math.abs(enemy.posY - enemy.navWaypoint.y) < 0.001) {
      enemy.navWaypoint = null;
    }
    return enemy.posX !== beforeX || enemy.posY !== beforeY;
  }
  enemy.navWaypoint = null;

  moveEnemyToward(enemy, target, step);
  if (enemy.posX !== beforeX || enemy.posY !== beforeY) {
    return true;
  }
  const waypoint = getNavigationWaypoint(enemy, target.x, target.y);
  if (waypoint === null) {
    return false;
  }
  enemy.navWaypoint = { x: waypoint.x, y: waypoint.y, goalX, goalY };
  moveEnemyToward(enemy, enemy.navWaypoint, step);
  return enemy.posX !== beforeX || enemy.posY !== beforeY;
}

// D-58: the cells of one ring, in a fixed scan order: the north row west to
// east, then the east, south and west sides, so the same ring always yields
// the same side cell.
function getRingOffsets(ring) {
  const offsets = [];
  for (let dx = -ring + 1; dx <= ring; dx += 1) {
    offsets.push([dx, -ring]);
  }
  for (let dy = -ring + 1; dy <= ring; dy += 1) {
    offsets.push([ring, dy]);
  }
  for (let dx = ring - 1; dx >= -ring; dx -= 1) {
    offsets.push([dx, ring]);
  }
  for (let dy = ring - 1; dy >= -ring; dy -= 1) {
    offsets.push([-ring, dy]);
  }
  return offsets;
}

// D-58: a side cell for a jammed chase: the nearest free cell that does not
// get closer to the player, ring by ring in the fixed scan order. With no such
// cell the enemy keeps waiting where it is.
function findStepAsideCell(enemy, playerX, playerY) {
  const startX = Math.floor(enemy.posX);
  const startY = Math.floor(enemy.posY);
  const goalX = Math.floor(playerX);
  const goalY = Math.floor(playerY);
  const current = navigationDistanceSquared(startX, startY, goalX, goalY);
  for (let ring = 1; ring <= enemyNavigationRadius; ring += 1) {
    for (const [offsetX, offsetY] of getRingOffsets(ring)) {
      const x = startX + offsetX;
      const y = startY + offsetY;
      if (navigationDistanceSquared(x, y, goalX, goalY) < current) {
        continue;
      }
      if (!isNavigationCellFree(enemy, x, y)) {
        continue;
      }
      return { x: x + 0.5, y: y + 0.5 };
    }
  }
  return null;
}

// D-58: pressed for a full second, the chase yields: it steps to the nearest
// free cell that does not get closer to the player and holds there, out of
// the doorway, until the blocker clears.
function startStepAside(enemy, player) {
  enemy.navStuckTime = 0;
  const aside = findStepAsideCell(enemy, player.posX, player.posY);
  if (aside !== null) {
    enemy.stepAsideTarget = aside;
  }
}

// D-58: walks to the side cell and drops it on arrival. D-65b: the side cell
// is chosen by distance alone, so another body can stand in the way or a
// wall can hide it; a full second without moving drops it too, and the
// chase takes over again instead of pressing there while it sees the player.
function updateStepAside(enemy, player, deltaTime) {
  const target = enemy.stepAsideTarget;
  const beforeX = enemy.posX;
  const beforeY = enemy.posY;
  moveEnemyToward(enemy, target, getChaseStep(enemy, player, deltaTime));
  updateEnemyCell(enemy);
  if (Math.abs(enemy.posX - target.x) < 0.001 && Math.abs(enemy.posY - target.y) < 0.001) {
    enemy.stepAsideTarget = null;
    enemy.navStuckTime = 0;
    return;
  }
  if (enemy.posX !== beforeX || enemy.posY !== beforeY) {
    enemy.navStuckTime = 0;
    return;
  }
  enemy.navStuckTime += deltaTime;
  if (enemy.navStuckTime >= enemyNavStuckTicks) {
    enemy.stepAsideTarget = null;
    enemy.navStuckTime = 0;
  }
}

// D-05a: the per-cell registry (minimap, D-04b) follows the enemy as it crosses
// cell boundaries. Math.floor keeps negative cells correct.
function updateEnemyCell(enemy) {
  const cellX = Math.floor(enemy.posX);
  const cellY = Math.floor(enemy.posY);
  if (cellX === enemy.cellX && cellY === enemy.cellY) {
    return;
  }
  removeEnemyFromCell(enemy);
  enemy.cellX = cellX;
  enemy.cellY = cellY;
  registerEnemyAtCell(enemy);
}

function removeEnemyFromCell(enemy) {
  const cellKey = getChunkKey(enemy.cellX, enemy.cellY);
  const list = enemiesByCell.get(cellKey);
  if (list === undefined) {
    return;
  }
  const index = list.indexOf(enemy);
  if (index !== -1) {
    list.splice(index, 1);
  }
}

// D-23: an enemy is listed in the chunk it stands in, so the active area finds
// an enemy that chased the player far from the chunk where it was created.
// Math.floor keeps negative chunks correct.
function hasLeftItsChunk(enemy) {
  const chunkX = Math.floor(enemy.cellX / chunkSize);
  const chunkY = Math.floor(enemy.cellY / chunkSize);
  return chunkX !== enemy.chunkX || chunkY !== enemy.chunkY;
}

function moveEnemyToItsChunk(enemy) {
  removeEnemyFromChunk(enemy);
  enemy.chunkX = Math.floor(enemy.cellX / chunkSize);
  enemy.chunkY = Math.floor(enemy.cellY / chunkSize);
  addEnemyToChunk(enemy);
}

function removeEnemyFromChunk(enemy) {
  const chunkKey = getChunkKey(enemy.chunkX, enemy.chunkY);
  const list = enemiesByChunk.get(chunkKey);
  if (list === undefined) {
    return;
  }
  const index = list.indexOf(enemy);
  if (index !== -1) {
    list.splice(index, 1);
  }
}

// D-13b / D-42: one projectile hit (TDD 2.3.1). The enemy loses one point of
// health and, at zero, it leaves play, starts to fall and is counted (or wins
// the game). D-39f: a hit sprays a few drops and a death sprays more.
// D-41d / D-41f: each plays its sound from where the enemy is.
function damageEnemy(target, player) {
  // D-59: the hit that crosses into the next boss phase roars the change,
  // reusing the sound that already announces the boss
  if (target.isBoss && getBossPhase(target.health - 1) !== getBossPhase(target.health)) {
    playSound("bossAppear");
  }
  target.health -= 1;
  if (target.health > 0) {
    sprayBlood(target, player, bloodDropsPerHit);
    playEnemySound("enemyHit", target, player);
    return;
  }
  removeEnemy(target);
  startEnemyDeath(target);
  sprayBlood(target, player, bloodDropsPerDeath);
  playEnemySound("enemyDeath", target, player);
  if (target.isBoss) {
    // D-19d / D-39c: killing the boss wins the game. updateDyingEnemies shows
    // the victory screen once the boss lies on the floor.
    return;
  }
  addKill();
  // D-19c: the last regular enemy spawns the boss. D-38: a live boss stays
  // where it is; killing it ends the game, so it spawns once.
  if (getKillCount() >= gameSettings.enemiesPerGame && findBoss() === null) {
    spawnBoss(player);
  }
}

// D-41d / D-41f: an enemy sound placed at the enemy, quieter with distance and
// panned to its side. The boss plays the same sounds slower, so deeper.
function playEnemySound(name, enemy, player) {
  playSoundAt(name, enemy.posX, enemy.posY, player, { rate: enemy.isBoss ? bossSoundRate : 1 });
}

// A hit removes the enemy from its cell and its chunk.
function removeEnemy(enemy) {
  removeEnemyFromCell(enemy);
  removeEnemyFromChunk(enemy);
}

// D-39c / TDD 2.3.1: a killed enemy leaves its cell and its chunk in the frame
// it dies, so it blocks nothing, hits nothing and takes no shots. It moves to
// this list, which is only drawn: it falls where it died, one death frame
// every 0.2 s (1 s in all), lies 2 s on the last frame, fading out in the last
// half second, and leaves the list. Times are 60 Hz ticker units, like deltaTime.
const enemyDeathFrameTicks = 0.2 * ticksPerSecond;
const enemyDeathTicks = enemyDeathFrameCount * enemyDeathFrameTicks;
const enemyCorpseTicks = 2 * ticksPerSecond;
const enemyCorpseFadeTicks = 0.5 * ticksPerSecond;
const dyingEnemies = [];

// D-39d: the enemy leaves a stain in the cell where it dies, kept for the session
function startEnemyDeath(enemy) {
  dyingEnemies.push({ enemy, time: 0 });
  addStain(Math.floor(enemy.posX), Math.floor(enemy.posY));
}

// D-39c: the death frame for the time since the kill, held on the last one
function getDeathFrame(time) {
  return Math.min(Math.floor(time / enemyDeathFrameTicks), enemyDeathFrameCount - 1);
}

// D-39c: 1 until the last half second of the corpse, then down to 0
function getCorpseAlpha(time) {
  const endTime = enemyDeathTicks + enemyCorpseTicks;
  return Math.min(Math.max((endTime - time) / enemyCorpseFadeTicks, 0), 1);
}

// D-39c: advances every fall and drops the ones that faded out. The boss wins
// the game when it lies on the floor, so the victory screen waits for its fall.
// Walked backwards, so removing an entry never skips the next one.
function updateDyingEnemies(deltaTime) {
  for (let index = dyingEnemies.length - 1; index >= 0; index -= 1) {
    const dying = dyingEnemies[index];
    dying.time += deltaTime;
    if (dying.enemy.isBoss && dying.time >= enemyDeathTicks) {
      setGameState(gameStateVictory);
    }
    if (dying.time >= enemyDeathTicks + enemyCorpseTicks) {
      dyingEnemies.splice(index, 1);
    }
  }
}

// D-39c: the kill already won the game, so while the boss falls no enemy
// hits the player
function isBossFalling() {
  return dyingEnemies.some((dying) => dying.enemy.isBoss);
}

// D-39c / TDD 2.3.4: a new game discards the falls of the last one
function clearDyingEnemies() {
  dyingEnemies.length = 0;
}
