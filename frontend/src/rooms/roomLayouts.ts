/** Hotspot centre, in percent of the scene canvas. */
export interface Placement {
  left: number
  top: number
}

const layouts: Record<string, Placement> = {
  r1_camera: { left: 51, top: 11 },
  r1_drawer: { left: 17, top: 70 },
  r1_shift_board: { left: 28, top: 34 },
  r1_terminal: { left: 72, top: 61 },
  r1_door: { left: 86, top: 34 },

  r2_relay_panel: { left: 47, top: 46 },
  r2_diagnostic: { left: 20, top: 24 },
  r2_manual: { left: 20, top: 76 },
  r2_cabinet: { left: 70, top: 78 },
  r2_core_door: { left: 86, top: 36 },

  r3_core_screen: { left: 50, top: 16 },
  r3_emergency_terminal: { left: 50, top: 50 },
  r3_manufacturer_plate: { left: 17, top: 54 },
  r3_shutdown_port: { left: 83, top: 54 },
  r3_exit: { left: 50, top: 84 },
}

const fallbackSteps = [14, 38, 62, 86]
const fallbackSlots: Placement[] = fallbackSteps.flatMap((top) => fallbackSteps.map((left) => ({ left, top })))

// 1 means two hotspots are about one marker plus label apart.
function clearance(slot: Placement, placed: Placement[]): number {
  return Math.min(Infinity, ...placed.map((other) => (
    Math.max(Math.abs(slot.left - other.left) / 22, Math.abs(slot.top - other.top) / 24)
  )))
}

/**
 * Positions for one scene. An ID without a layout entry takes the slot furthest
 * from everything placed so far, in ID order, so the result depends only on the
 * set of IDs.
 */
export function placeHotspots(ids: string[]): Record<string, Placement> {
  const result: Record<string, Placement> = {}
  for (const id of ids) {
    if (Object.hasOwn(layouts, id)) result[id] = layouts[id]
  }
  for (const id of ids.filter((candidate) => !Object.hasOwn(layouts, candidate)).sort()) {
    const placed = Object.values(result)
    let best = fallbackSlots[0]
    for (const slot of fallbackSlots) {
      if (clearance(slot, placed) > clearance(best, placed)) best = slot
    }
    result[id] = best
  }
  return result
}
