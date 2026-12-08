import type { RoomId } from '../types/game'

/**
 * Scene geometry, measured on the real artwork in public/assets/scenes/.
 *
 * Every room image carries black letterbox bars baked into the file (and Room 1
 * has stray text in its bottom bar). Each room therefore declares a crop
 * rectangle, in fractions of the full image, that removes the bars and leaves a
 * shared 2:1 frame. Hotspots are stored in the same full-image fractions, so
 * they stay attached to the drawn objects at any rendered size: the scene frame
 * keeps the crop's aspect ratio and both the image and the hotspots are placed
 * with percentages of that frame.
 */
/** above-start: above the marker, extending leftwards (for objects at the right edge). */
export type LabelSide = 'below' | 'above' | 'above-start' | 'left' | 'right'

export interface Point {
  /** 0–1 across the full source image. */
  x: number
  /** 0–1 down the full source image. */
  y: number
  /** Where the label sits relative to the marker; defaults to below. */
  label?: LabelSide
}

export interface CropRect {
  x: number
  y: number
  width: number
  height: number
}

export interface SceneArt {
  /** Source image size in pixels, for reference and QA. */
  source: { width: number; height: number }
  crop: CropRect
  hotspots: Record<string, Point>
}

/** Frame aspect ratio shared by all rooms (width / height). */
export const SCENE_ASPECT = 2

const px = (width: number, height: number) => (x: number, y: number, label?: LabelSide): Point => ({ x: x / width, y: y / height, label })
const crop = (width: number, height: number, left: number, top: number, cropWidth: number, cropHeight: number): CropRect => ({
  x: left / width,
  y: top / height,
  width: cropWidth / width,
  height: cropHeight / height,
})

const room1 = px(1920, 1072)
const room2 = px(1920, 1072)
const room3 = px(1600, 893)

export const sceneArt: Record<RoomId, SceneArt> = {
  // Content rows 78–999; 2:1 crop keeps the centre 1844 px.
  room_01: {
    source: { width: 1920, height: 1072 },
    crop: crop(1920, 1072, 38, 78, 1844, 922),
    hotspots: {
      r1_camera: room1(885, 158), // ceiling-mounted unit above the centre door
      r1_shift_board: room1(1185, 297), // row of three wall boards
      r1_drawer: room1(565, 470, 'left'), // storage locker left of the door
      r1_terminal: room1(695, 485, 'right'), // wall keypad
      r1_door: room1(945, 585), // centre security door
    },
  },
  // Content rows 60–1002; 2:1 crop keeps the centre 1886 px.
  room_02: {
    source: { width: 1920, height: 1072 },
    crop: crop(1920, 1072, 17, 60, 1886, 943),
    hotspots: {
      r2_diagnostic: room2(920, 515), // central diagnostic screen
      r2_relay_panel: room2(577, 598), // console with dials and switches
      r2_manual: room2(1308, 530), // amber checklist board
      r2_cabinet: room2(565, 752), // cabinet under the desk
      r2_core_door: room2(1762, 610, 'above-start'), // door on the right wall
    },
  },
  // Content rows 40–859; 2:1 crop keeps rows 50–850.
  room_03: {
    source: { width: 1600, height: 893 },
    crop: crop(1600, 893, 0, 50, 1600, 800),
    hotspots: {
      r3_core_screen: room3(800, 488), // central monitor
      r3_emergency_terminal: room3(800, 622), // desk console below it
      r3_manufacturer_plate: room3(497, 575), // plaque on the left wall
      r3_shutdown_port: room3(1280, 692), // red floor unit by the power bar
      r3_exit: room3(800, 810, 'above'), // armoured floor hatch
    },
  },
}

/** Percent position inside the cropped frame. */
export interface Placement {
  left: number
  top: number
  label: LabelSide
}

export function toFrame(point: Point, rect: CropRect): Placement {
  return {
    left: ((point.x - rect.x) / rect.width) * 100,
    top: ((point.y - rect.y) / rect.height) * 100,
    label: point.label ?? 'below',
  }
}

/** CSS box for the full image inside the frame so that only the crop shows. */
export function imageBox(rect: CropRect) {
  return {
    width: `${100 / rect.width}%`,
    height: `${100 / rect.height}%`,
    left: `${(-rect.x / rect.width) * 100}%`,
    top: `${(-rect.y / rect.height) * 100}%`,
  }
}

const fallbackSteps = [14, 38, 62, 86]
const fallbackSlots: Placement[] = fallbackSteps.flatMap((top) => fallbackSteps.map((left) => ({ left, top, label: 'below' as const })))

// 1 means two hotspots are about one marker plus label apart.
function clearance(slot: Placement, placed: Placement[]): number {
  return Math.min(Infinity, ...placed.map((other) => (
    Math.max(Math.abs(slot.left - other.left) / 22, Math.abs(slot.top - other.top) / 24)
  )))
}

/**
 * Frame positions for one scene. IDs measured on the artwork use those
 * positions; an ID without an entry (new content) takes the free slot furthest
 * from everything placed so far, in ID order, so it is still reachable.
 */
export function placeHotspots(roomId: RoomId, ids: string[]): Record<string, Placement> {
  const art = sceneArt[roomId]
  const result: Record<string, Placement> = {}
  for (const id of ids) {
    const point = art?.hotspots[id]
    if (point) result[id] = toFrame(point, art.crop)
  }
  for (const id of ids.filter((candidate) => !result[candidate]).sort()) {
    const placed = Object.values(result)
    let best = fallbackSlots[0]
    for (const slot of fallbackSlots) {
      if (clearance(slot, placed) > clearance(best, placed)) best = slot
    }
    result[id] = best
  }
  return result
}
