# Plant waterer

An Arduino Uno that waters a plant when its soil gets dry. If the soil is still dry after three waterings, it stops and turns on a warning light, so an empty tank or a loose pipe doesn't leave the pump running.

**Status:** it passes its tests on a simulated Uno. It hasn't been built with real parts yet.

## What it does

- Checks the soil every 2 seconds and waters for 3 seconds when moisture drops below 30%
- Waits 10 minutes for the water to soak in before checking whether it needs more
- Doesn't water when the sensor's reading is impossible, which usually means a wiring fault
- Waters once when you press the button, which also clears the warning

## Parts and wiring

You need an Arduino Uno, a capacitive soil moisture sensor, a 5 V relay module, a small 5 V pump with its own supply, a push button and a 1N4007 diode.

| Part | Uno pin |
| :- | :- |
| Soil sensor signal | A0 |
| Relay module IN | 7 |
| Button | 2, with its other side to GND |
| Warning light | 13, already on the Uno |

Connect the sensor and relay module to 5V and GND. Run the pump's supply through the relay's COM and NO contacts.

- **Don't power the pump from the Uno.** It can draw more current than the board can give.
- **Fit the diode across the pump**, with the striped end to the pump's positive wire. It absorbs the spike when the pump stops.
- **Check which way your relay switches.** This code turns the pump on by setting pin 7 high. Many relay modules work the other way round and would run the pump all the time, so test with the tank empty.
- Keep the Uno, relay and supply away from the water, and higher than the tank.

## Try it online

![The plant waterer circuit in Velxio: an Arduino Uno, a knob, a blue light and a button](images/circuit.png)

1. Download [plant-waterer.vlx](velxio/plant-waterer.vlx).
2. Go to [velxio.dev/editor](https://velxio.dev/editor/), choose Open project and pick the file.
3. Press Run, then open Serial and turn the knob to about the middle to dry the soil out.

Velxio has no soil sensor or pump, so the knob stands in for the soil and the blue light for the pump. The online version waits 15 seconds between waterings instead of 10 minutes. After three waterings the warning light on the Uno comes on. Hold the green button for a moment to water again.

This circuit is only for trying the code. Real parts need the relay, diode and separate pump supply described above.

If you change the code, run `node velxio/make-project.js` to update the project file.

## Set it up

1. Open `plant-waterer/plant-waterer.ino` in the Arduino IDE. Leave the pump unplugged.
2. In a new sketch, run `Serial.println(analogRead(A0));` in a loop. Note the number with the sensor in dry air, then in a glass of water up to its line.
3. Put those numbers in `DRY_READING` and `WET_READING`.
4. Upload it and watch the Serial Monitor at 9600 baud. Connect the pump once the moisture looks right.

A disconnected sensor can sometimes give a believable reading, so don't leave it alone for days until you've watched it work.

## Run the tests

You need Node.js and [arduino-cli](https://arduino.github.io/arduino-cli/). One build uses short waits, so the tests don't take half an hour.

```
arduino-cli compile -b arduino:avr:uno --output-dir build/normal plant-waterer
arduino-cli compile -b arduino:avr:uno --output-dir build/fast --build-property "compiler.cpp.extra_flags=-DPUMP_MS=500UL -DSOAK_MS=2000UL -DCHECK_MS=200UL" plant-waterer
cd test
npm install
npm test
```

[Changelog](CHANGELOG.md)
