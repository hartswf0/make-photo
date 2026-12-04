// Standalone levels enter through doors on existing islands. Offsets are in metres
// from surveyed places, so the gates move with the island when the atlas is rebuilt.
const gates = [
  { levelId: 'up-back', name: 'Up Back', entry: '../up-back/', island: 'teton', anchor: 'Moraine Switchback', offset: [-70, -50],
    note: 'Start in the Tennessee den. Enter the photograph to visit Hackberry or take the trough past the Airstream to return.' },
  { levelId: 'billy-upback', name: 'Billy Upback', entry: '../billy-upback/', island: 'teton', anchor: 'Sage Bench', offset: [-104, -56],
    note: 'Open the garage fridge in the Tennessee yard. Catch a runaway Billy can, shake it, and crack it open.' },
  { levelId: 'hackberry', name: 'Hackberry', entry: '../hackberry/', island: 'teton', anchor: 'Cottonwood Oxbow', offset: [-65, -60],
    note: 'Enter the desert corral for Uncle Frank’s square dance. The standing picture frame leads to the den in Up Back.' },
  { levelId: 'mesa', name: 'MESA CHIP', entry: '../mesa/', island: 'mars', anchor: 'Main Street', offset: [-90, 30],
    note: 'Ride through the glass canyon. The trough beside the ziggurat returns you to Ethiopia on Mars.' }
];

export const railModes = [
  { id: 'sealed-line', name: 'The Sealed Line', entry: '../train/index.html?world', note: 'Ride between island halts and step off at the next stop.' },
  { id: 'spam-heist', name: 'SPAM Heist', entry: '../train/index.html', note: 'Search the carriages and bring 20 tins to the engine.' },
  { id: 'spam-on-a-train', name: 'SPAM on a Train', entry: '../train/spam.html', note: 'Walk through eight carriage doors as a living SPAM can.' },
  { id: 'can-racers', name: 'SPAM Wars · Can Racers', entry: '../train/racers.html', note: 'Race on the salt flat with two can engines, solo or in co-op.' }
];

export function railEntry(mode, station) {
  const separator = mode.entry.includes('?') ? '&' : '?';
  return mode.entry + separator + 'from=' + encodeURIComponent(station);
}

export async function levelDoors(places) {
  const doors = [];
  for (const gate of gates) {
    const anchor = places.find(p => p.island === gate.island && p.name === gate.anchor);
    if (!anchor) continue;
    doors.push({ levelId: gate.levelId, name: gate.name, world: gate.name, entry: gate.entry, island: gate.island,
      note: gate.note, x: anchor.x + gate.offset[0], z: anchor.z + gate.offset[1] });
  }
  try {
    const res = await fetch(new URL('../train/line.json', import.meta.url));
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const line = await res.json();
    for (const halt of line.stations) {
      doors.push({ ...halt, station: halt.id, levelId: 'sealed-line', world: 'The Sealed Line',
        entry: railEntry(railModes[0], halt.id), note: 'Board the train or choose a SPAM game at this halt.' });
    }
  } catch (error) {
    console.warn('Train timetable unavailable', error);
  }
  return doors;
}
