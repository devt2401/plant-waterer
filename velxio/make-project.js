// Puts the code and its circuit into one file that Velxio can open.
// Run after changing the code: node velxio/make-project.js
const fs = require('fs'), path = require('path');
const NAME = 'plant-waterer';
// Online, it waits 15 seconds between waterings instead of 10 minutes
const code = '#define SOAK_MS 15000UL\n' + fs.readFileSync(path.join(__dirname, '..', NAME, NAME + '.ino'), 'utf8').replace(/\r\n/g, '\n');

// Velxio has no soil sensor or pump, so a knob stands in for the soil and a blue light for the pump
const parts = [
  {id: 'soil', metadataId: 'potentiometer', x: 60, y: 60, properties: {min: '0', max: '1023', value: '330'}},
  {id: 'pump', metadataId: 'led', x: 600, y: 20, properties: {color: 'blue'}},
  {id: 'resistor', metadataId: 'resistor', x: 500, y: 80, properties: {value: '220'}},
  {id: 'button', metadataId: 'pushbutton', x: 640, y: 190, properties: {color: 'green', label: 'Water now'}}
];
// [from part:pin, to part:pin, colour, corners of the wire]
const wires = [
  ['arduino-uno:5V', 'soil:VCC', '#ff0000', [[320, 546], [115, 546]]],
  ['arduino-uno:A0', 'soil:SIG', '#ffdd00', [[368, 558], [105, 558]]],
  ['arduino-uno:GND.1', 'soil:GND', '#000000', [[275.5, 200], [95, 200]]],
  ['arduino-uno:7', 'resistor:1', '#00aaff', [[349, 91.7]]],
  ['resistor:2', 'pump:A', '#00aaff', [[631, 91.7]]],
  ['pump:C', 'arduino-uno:GND.2', '#000000', [[621, 80], [590, 80], [590, 534], [329.5, 534]]],
  ['arduino-uno:2', 'button:1.l', '#00cc00', [[396.5, 262], [615, 262], [615, 209]]],
  ['button:2.l', 'arduino-uno:GND.3', '#000000', [[630, 228], [630, 522], [339, 522]]]
];
const end = (componentId, pinName) => ({componentId, pinName, x: 0, y: 0});
const project = {
  format: 'velxio-project', version: 1, exportedAt: new Date().toISOString(), name: 'Plant waterer',
  boards: [{id: 'arduino-uno', name: 'Arduino Uno', boardKind: 'arduino-uno', x: 160, y: 300, activeFileGroupId: 'group-arduino-uno',
    languageMode: 'arduino', serialBaudRate: 9600, libraries: []}],
  fileGroups: {'group-arduino-uno': [{name: 'sketch.ino', content: code}]},
  components: parts,
  wires: wires.map(([from, to, color, corners], i) => ({id: 'w' + i, start: end(...from.split(':')), end: end(...to.split(':')), waypoints: corners.map(([x, y]) => ({x, y})), color})),
  activeBoardId: 'arduino-uno'
};
fs.writeFileSync(path.join(__dirname, NAME + '.vlx'), JSON.stringify(project, null, 2) + '\n');
console.log(NAME + '.vlx written');
