import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

// The app is a plain script without modules, so the two functions are read from the file.
const source = readFileSync(new URL("../app.js", import.meta.url), "utf8");
const start = source.indexOf("function normalizeText");
const end = source.indexOf("function scheduleReminder");
const context = vm.createContext({});
vm.runInContext(source.slice(start, end), context);
const parse = (text) => context.parseIntent(text);

test("reads Persian digits and the weekday", () => {
  const intent = parse("دوشنبه ساعت ۱۰ یه قرار دکتر ثبت کن");
  assert.equal(intent.isReminder, true);
  assert.equal(intent.time.h, 10);
  assert.equal(intent.date.getDay(), 1);
});

test("knows every weekday, also when it is written in two words", () => {
  const names = ["یکشنبه", "دوشنبه", "سه شنبه", "چهارشنبه", "پنج شنبه", "جمعه", "شنبه"];
  names.forEach((name, day) => assert.equal(parse(`${name} جلسه`).date.getDay(), day, name));
  assert.equal(parse("سه\u200cشنبه جلسه").date.getDay(), 2);
});

test("reads tomorrow and the time of day", () => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const intent = parse("فردا ۸ صبح قرص یادم بنداز");
  assert.equal(intent.date.getDate(), tomorrow.getDate());
  assert.equal(intent.time.h, 8);
  assert.equal(parse("امروز ۸ شب یادم بنداز").time.h, 20);
  assert.equal(parse("ساعت ۷:۳۰ عصر جلسه").time.h, 19);
  assert.equal(parse("ساعت ۷:۳۰ عصر جلسه").time.m, 30);
});

test("treats other sentences as a new task", () => {
  assert.equal(parse("۱۵ دقیقه HIIT اضافه کن").isReminder, false);
});
