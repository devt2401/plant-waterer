// Waters a plant when its soil gets dry, and stops if the water isn't reaching it.

const byte BUTTON = 2, PUMP = 7, WARNING = 13, SOIL = A0;

// Set these for your own sensor. The README explains how.
const int DRY_READING = 600;    // sensor in dry air
const int WET_READING = 280;    // sensor in a glass of water
const int WATER_BELOW = 30;     // percent

const byte MAX_TRIES = 3;       // waterings in a row before it gives up

#ifndef PUMP_MS
#define PUMP_MS 3000UL          // how long each watering lasts
#endif
#ifndef SOAK_MS
#define SOAK_MS 600000UL        // time for water to soak in before checking again
#endif
#ifndef CHECK_MS
#define CHECK_MS 2000UL
#endif

bool pumping = false, watered = false, gaveUp = false, buttonWasDown = false;
byte tries = 0;
unsigned long pumpChangedAt = 0, checkedAt = 0, buttonAt = 0;

// Soil moisture in percent, or -1 if the reading can't be right
int readMoisture() {
  long total = 0;
  for (byte i = 0; i < 16; i++) total += analogRead(SOIL);
  int reading = total / 16;
  if (reading < 100 || reading > 900) return -1;
  return constrain(map(reading, DRY_READING, WET_READING, 0, 100), 0, 100);
}

void setPump(bool on) {
  pumping = on;
  pumpChangedAt = millis();
  digitalWrite(PUMP, on);
  if (on) watered = true;
  Serial.println(on ? "Pump on" : "Pump off");
}

bool buttonPressed() {
  if (millis() - buttonAt < 50) return false;   // ignores the button's bounce
  buttonAt = millis();
  bool down = digitalRead(BUTTON) == LOW, pressed = down && !buttonWasDown;
  buttonWasDown = down;
  return pressed;
}

void checkSoil() {
  int moisture = readMoisture();
  if (moisture < 0) {
    Serial.println("Check the soil sensor");
    digitalWrite(WARNING, HIGH);
    return;
  }
  Serial.print("Moisture: "); Serial.print(moisture); Serial.println("%");

  if (moisture >= WATER_BELOW) {
    tries = 0;
    gaveUp = false;
  } else if (!gaveUp && (!watered || millis() - pumpChangedAt >= SOAK_MS)) {
    if (tries < MAX_TRIES) { tries++; setPump(true); }
    else { gaveUp = true; Serial.println("Still dry. Check the water tank and pipe"); }
  }
  digitalWrite(WARNING, gaveUp);
}

void setup() {
  digitalWrite(PUMP, LOW);
  pinMode(PUMP, OUTPUT);
  pinMode(WARNING, OUTPUT);
  pinMode(BUTTON, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  bool pressed = buttonPressed();
  if (pumping) {
    if (millis() - pumpChangedAt >= PUMP_MS) setPump(false);
    return;
  }
  if (pressed) {                 // the button waters now and clears the warning
    tries = 0;
    gaveUp = false;
    digitalWrite(WARNING, LOW);
    setPump(true);
  } else if (millis() - checkedAt >= CHECK_MS) {
    checkedAt = millis();
    checkSoil();
  }
}
