// A simulated Arduino Uno that runs a compiled .hex file.
import fs from 'node:fs';
import {CPU, avrInstruction, AVRIOPort, portBConfig, portDConfig, AVRTimer, timer0Config, AVRADC, adcConfig, AVRUSART, usart0Config} from 'avr8js';

export const HZ = 16e6;

export function chip(path) {
  const bytes = new Uint8Array(0x8000);
  for (const line of fs.readFileSync(path, 'utf8').split('\n')) {
    if (line[0] !== ':' || line.slice(7, 9) !== '00') continue;
    const count = parseInt(line.slice(1, 3), 16), at = parseInt(line.slice(3, 7), 16);
    for (let i = 0; i < count; i++) bytes[at + i] = parseInt(line.slice(9 + i * 2, 11 + i * 2), 16);
  }
  const cpu = new CPU(new Uint16Array(bytes.buffer));
  const B = new AVRIOPort(cpu, portBConfig), D = new AVRIOPort(cpu, portDConfig);
  new AVRTimer(cpu, timer0Config);
  const adc = new AVRADC(cpu, adcConfig), serial = new AVRUSART(cpu, usart0Config, HZ);
  const uno = {
    cpu, adc, text: '',
    now: () => cpu.cycles / HZ,
    after: (us, fn) => cpu.addClockEvent(fn, Math.round(us * HZ / 1e6)),
    isHigh: pin => (pin < 8 ? D : B).pinState(pin % 8) === 1,
    setPin: (pin, high) => (pin < 8 ? D : B).setPin(pin % 8, high),
    // Calls fn(isHigh) each time an output pin changes
    watch(pin, fn) {
      let last = false;
      (pin < 8 ? D : B).addListener(() => { const high = uno.isHigh(pin); if (high !== last) { last = high; fn(high); } });
    },
    runUntil(seconds) { while (cpu.cycles < seconds * HZ) { avrInstruction(cpu); cpu.tick(); } }
  };
  serial.onByteTransmit = byte => { uno.text += String.fromCharCode(byte); };
  return uno;
}
