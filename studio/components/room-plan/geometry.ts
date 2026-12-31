// Room geometry in the floor plan's 960 x 600 coordinate system (schematic, not to scale).
// The floor slab spans x 76–884, y 65–540; the front of the room is at the top.
export type Point = {x: number; y: number};
/** angle: chair rotation in degrees; 0 faces the front of the room. */
export type Seat = Point & {id: string; angle: number};
export type Table = Point & {w: number; h: number; radius?: number};
export type Layout = {id: string; name: string; detail: string; seats: Seat[]; tables: Table[]};

/** Builds a layout and numbers its seats S01, S02, … in the order given. */
export function seatingLayout(id: string, name: string, detail: string, chairs: Omit<Seat, 'id'>[], tables: Table[]): Layout {
  return {id, name, detail, seats: chairs.map((s, i) => ({...s, id: `S${String(i + 1).padStart(2, '0')}`})), tables};
}

const rows = [225, 325, 425];
const classroom = rows.flatMap(y => Array.from({length: 8}, (_, i) => ({x: 235 + i * 70, y, angle: 0})));
const split = rows.flatMap(y => [195, 255, 315, 375, 585, 645, 705, 765].map(x => ({x, y, angle: 0})));
const uSeats = [
  ...Array.from({length: 7}, (_, i) => ({x: 220, y: 195 + i * 42, angle: 90})),
  ...Array.from({length: 7}, (_, i) => ({x: 740, y: 195 + i * 42, angle: -90})),
  ...Array.from({length: 8}, (_, i) => ({x: 305 + i * 50, y: 470, angle: 0})),
];
const boardSeats = Array.from({length: 8}, (_, i) => [{x: 385, y: 195 + i * 36, angle: 90}, {x: 575, y: 195 + i * 36, angle: -90}]).flat();
const pods = [{x: 280, y: 220}, {x: 650, y: 220}, {x: 280, y: 330}, {x: 650, y: 330}, {x: 280, y: 440}, {x: 650, y: 440}];

/** Five classroom arrangements. Capacities and positions are design assumptions, not survey data. */
export const defaultLayouts: Layout[] = [
  seatingLayout('u', 'U-shape', 'Open center · 22 seats', uSeats, [{x: 250, y: 170, w: 50, h: 270}, {x: 660, y: 170, w: 50, h: 270}, {x: 250, y: 415, w: 460, h: 35}]),
  seatingLayout('classroom', 'Classroom', '3 rows · 8 students per row', classroom, rows.map(y => ({x: 205, y: y - 42, w: 560, h: 24}))),
  seatingLayout('split', 'Center aisle', '3 rows · 4 left + 4 right', split, rows.flatMap(y => [{x: 170, y: y - 42, w: 230, h: 24}, {x: 560, y: y - 42, w: 230, h: 24}])),
  seatingLayout('boardroom', 'Boardroom', 'Facing pairs · 16 seats', boardSeats, [{x: 420, y: 160, w: 120, h: 320, radius: 28}]),
  seatingLayout('flipped', 'Flipped classroom', '6 collaborative pods · 24 seats', pods.flatMap(p => [{x: p.x - 65, y: p.y, angle: 90}, {x: p.x + 65, y: p.y, angle: -90}, {x: p.x, y: p.y - 42, angle: 180}, {x: p.x, y: p.y + 42, angle: 0}]), pods.map(p => ({x: p.x - 42, y: p.y - 25, w: 84, h: 50, radius: 14}))),
];

export type Framing = 'Wide' | 'Medium' | 'Tight';
export type DisplaySource = 'Program' | 'Laptop' | 'Room overview';
export type Camera = Point & {id: number; name: string; online: boolean; framing: Framing};
/** gain in dB (−12…+12); cameraId is the preferred shot when this mic detects speech. */
export type Mic = Point & {id: number; name: string; online: boolean; muted: boolean; gain: number; cameraId: number};
export type Display = Point & {id: number; name: string; power: boolean; source: DisplaySource};

const cameraPositions: Point[] = [{x: 180, y: 42}, {x: 480, y: 42}, {x: 780, y: 42}, {x: 44, y: 150}, {x: 44, y: 260}, {x: 44, y: 370}, {x: 44, y: 480}, {x: 916, y: 150}, {x: 916, y: 260}, {x: 916, y: 370}, {x: 916, y: 480}, {x: 320, y: 558}, {x: 640, y: 558}];
/** Up to 13 wall cameras; camera 13 (rear) is the wide room overview. */
export const defaultCameras: Camera[] = cameraPositions.map((p, i) => ({...p, id: i + 1, name: `Camera ${String(i + 1).padStart(2, '0')}`, online: true, framing: i === 12 ? 'Wide' : 'Medium'}));
/** Four ceiling microphones, each with a preferred camera. */
export const defaultMics: Mic[] = [{x: 320, y: 245}, {x: 640, y: 245}, {x: 320, y: 390}, {x: 640, y: 390}].map((p, i) => ({...p, id: i + 1, name: ['Front left', 'Front right', 'Rear left', 'Rear right'][i], online: true, muted: false, gain: 0, cameraId: [8, 4, 10, 6][i]}));
/** Two front displays and a rear confidence display. */
export const defaultDisplays: Display[] = [
  {id: 1, name: 'Front left display', x: 340, y: 92, power: true, source: 'Laptop'},
  {id: 2, name: 'Front right display', x: 600, y: 92, power: true, source: 'Program'},
  {id: 3, name: 'Confidence display', x: 480, y: 520, power: true, source: 'Program'},
];
