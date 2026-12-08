/**
 * 3D campus model data, traced from the university's 2D "Navigation Map"
 * (source/Home/campus-map.png, by the Department of Political Science and International Relations).
 * Units are pixels of that 640×480 map; x → east, y → south. Heights are visual only (storeys guessed
 * from the map's building style, not survey data). Names are exactly as printed on the map.
 */
export const MAP_SIZE = { x0: 245, y0: 0, x1: 640, y1: 470 };

// campus boundary (walkable ground)
export const BOUNDARY = [
  [262, 30], [395, 30], [420, 40], [620, 72], [624, 140], [632, 142], [636, 462], [462, 468],
  [300, 452], [278, 445], [268, 120], [252, 108],
];

// [x1, y1, x2, y2, storeys]  kind: academic | admin | hostel | service | highlight
export const BUILDINGS = [
  { id: 'cs-it', name: 'CS & IT', kind: 'highlight', r: [393, 277, 422, 368], h: 3, note: 'Institute of Computer Science & IT' },
  { id: 'mcom', name: 'M.Com · CCAA · Admin Office', kind: 'admin', r: [293, 32, 312, 80], h: 2 },
  { id: 'guest-house', name: 'Guest House', kind: 'service', r: [350, 32, 378, 80], h: 2 },
  { id: 'guest-house-2', name: 'Guest House', kind: 'service', r: [378, 45, 408, 77], h: 1, label: false },
  { id: 'bus-office', name: 'Bus Office', kind: 'service', r: [437, 62, 452, 105], h: 1 },
  { id: 'maths', name: 'Maths', kind: 'academic', r: [522, 105, 617, 138], h: 2 },
  { id: 'cafeteria', name: 'Cafeteria', kind: 'service', r: [270, 127, 330, 142], h: 1 },
  { id: 'cafeteria-2', name: 'Cafeteria', kind: 'service', r: [270, 142, 285, 198], h: 1, label: false },
  { id: 'eng', name: 'Eng. · Eco. · Pak St.', kind: 'academic', r: [345, 163, 403, 220], h: 3 },
  { id: 'psy', name: 'Psy. / Phy.', kind: 'academic', r: [415, 160, 458, 173], h: 2 },
  { id: 'psy-2', name: 'Psy. / Phy.', kind: 'academic', r: [440, 173, 458, 202], h: 2, label: false },
  { id: 'ims', name: 'IMS', kind: 'academic', r: [415, 202, 458, 217], h: 2 },
  { id: 'vdc', name: 'VDC', kind: 'service', r: [423, 222, 445, 233], h: 1 },
  { id: 'fjh', name: 'Fatima Jinnah Hall', kind: 'admin', r: [417, 235, 467, 272], h: 2 },
  { id: 'library', name: 'Central Library', kind: 'academic', r: [280, 216, 308, 272], h: 2 },
  { id: 'chem', name: 'Chem.', kind: 'academic', r: [280, 297, 360, 315], h: 2 },
  { id: 'old-hall', name: 'Old Hall · Soc.', kind: 'academic', r: [280, 315, 302, 427], h: 2 },
  { id: 'chem-2', name: 'Chem.', kind: 'academic', r: [307, 353, 360, 375], h: 2 },
  { id: 'arabic', name: 'Arabic', kind: 'academic', r: [302, 407, 360, 427], h: 2 },
  { id: 'fine-arts', name: 'Fine Arts', kind: 'academic', r: [302, 432, 333, 445], h: 1 },
  { id: 'extra-rooms', name: 'Extra Rooms · Bank', kind: 'service', r: [372, 435, 422, 447], h: 1 },
  { id: 'sports-centre', name: 'Sports Centre', kind: 'service', r: [393, 372, 413, 387], h: 1 },
  { id: 'isl-urdu', name: 'Isl. · Urdu', kind: 'academic', r: [390, 403, 460, 427], h: 2 },
  { id: 'dsa', name: 'DSA Office', kind: 'admin', r: [497, 342, 508, 365], h: 2 },
  { id: 'admin', name: 'Admin Office', kind: 'admin', r: [508, 342, 585, 365], h: 3 },
  { id: 'seminar', name: 'Seminar Rooms', kind: 'academic', r: [585, 368, 603, 390], h: 1 },
  { id: 'polsc', name: 'Pol. Sc. & IR · Edu. · Smart Room', kind: 'academic', r: [502, 412, 585, 427], h: 2 },
  { id: 'hostel-1', name: 'Hostel', kind: 'hostel', r: [512, 160, 615, 190], h: 4 },
  { id: 'hostel-2', name: 'Hostel', kind: 'hostel', r: [512, 215, 560, 320], h: 4, label: false },
  { id: 'hostel-3', name: 'Hostel', kind: 'hostel', r: [572, 215, 620, 320], h: 4, label: false },
];

// open grounds / lawns [x1,y1,x2,y2]
export const GREENS = [
  { name: 'Ground', r: [327, 83, 377, 108] },
  { name: 'Ground', r: [528, 75, 617, 100] },
  { name: 'Sports Ground', r: [424, 290, 470, 388], sport: true },
  { name: 'L-Block · Admin Block Ground', r: [502, 375, 580, 410] },
  { r: [312, 322, 365, 348] },
  { r: [312, 377, 365, 400] },
  { r: [308, 227, 322, 260] },
  { r: [332, 228, 350, 257] },
  { r: [388, 242, 405, 268] },
];

export const PARKING = [
  [262, 5, 293, 33], [452, 60, 518, 92], [613, 363, 633, 417],
];

// road centre-lines (polyline, width)
export const ROADS = [
  { w: 7, p: [[252, 113], [483, 113], [522, 113]] },
  { w: 7, p: [[483, 113], [483, 447], [483, 468]] },
  { w: 6, p: [[483, 143], [624, 143]] },
  { w: 6, p: [[300, 155], [330, 140], [473, 137]] },
  { w: 5, p: [[328, 150], [328, 232]] },
  { w: 5, p: [[408, 140], [408, 215]] },
  { w: 6, p: [[327, 283], [473, 283]] },
  { w: 6, p: [[375, 270], [375, 440]] },
  { w: 6, p: [[290, 433], [470, 433]] },
  { w: 6, p: [[483, 433], [620, 433]] },
  { w: 5, p: [[487, 337], [607, 337], [612, 360]] },
];

export const GATES = [
  { name: 'Main Gate', at: [480, 462] },
  { name: 'University Gate', at: [620, 446] },
  { name: 'University Gate', at: [256, 105] },
];

// a few trees, placed along roads and lawns (decorative)
export const TREES = [
  [352, 95], [575, 86], [318, 244], [341, 242], [396, 255], [338, 335], [338, 388], [560, 392], [298, 100],
  [430, 125], [460, 125], [510, 125], [560, 152], [600, 152], [366, 300], [455, 278], [392, 395], [530, 330],
  [600, 330], [495, 300], [495, 200], [295, 290], [338, 446], [440, 446], [545, 446], [360, 238], [470, 240],
];
