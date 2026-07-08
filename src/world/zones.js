// Generic XZ axis-aligned hazard zone with an optional Y ceiling (e.g. the
// swamp hurts at ground level but not while standing on the bridge deck
// above it). Returns the active hazard (or null) so callers can surface a
// "why am I losing health" prompt instead of damaging the player silently.
export function checkHazards(player, dt, hazards) {
  let activeHazard = null;

  for (const hazard of hazards) {
    const { bounds, dps, slowFactor, maxY } = hazard;
    const { x, y, z } = player.position;
    const inBounds = x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ;
    const belowCeiling = maxY === undefined || y <= maxY;

    if (inBounds && belowCeiling) {
      player.takeDamage(dps * dt);
      player.externalSpeedMultiplier = slowFactor;
      activeHazard = hazard;
    }
  }

  if (!activeHazard) {
    player.externalSpeedMultiplier = 1;
  }

  return activeHazard;
}
