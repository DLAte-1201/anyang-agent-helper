import assert from "node:assert/strict";
import { test } from "node:test";
import { calendarFile } from "../calendar.js";
import { Desk } from "../desk.js";

const NOW = Date.parse("2026-12-25T03:00:00Z");
const list = (signed, own = true) => { const desk = new Desk({ now: () => NOW }); desk.planMove({ moveDate: "2027-01-29", status: "foreigner", renting: true, signed }); if (own) desk.addTask({ text: "call the bank", due: "2027-01-05" }); return desk; };
const unfold = (text) => text.replace(/\r\n /g, "");

test("the calendar holds the last days the rules set, and nothing else", () => {
  const text = unfold(calendarFile(list("2026-12-22").tasks, "foreigner", "en", NOW));
  assert.deepEqual(text.match(/DTSTART;VALUE=DATE:\d+/g), ["DTSTART;VALUE=DATE:20270215", "DTSTART;VALUE=DATE:20270121"]);
  assert.deepEqual(text.match(/DTEND;VALUE=DATE:\d+/g), ["DTEND;VALUE=DATE:20270216", "DTEND;VALUE=DATE:20270122"]);
  assert.doesNotMatch(text, /VALARM|TRIGGER|bank|확정일자\) on your lease\. *$/); assert.match(text, /Day 15 is Sat\\, Feb 13\\, 2027/); assert.match(text, /law\.go\.kr/);
});
test("without the day of signing the lease has no entry, a ticked task leaves, and an empty file is none", () => {
  const desk = list(""); assert.equal(calendarFile(desk.tasks, "foreigner").match(/BEGIN:VEVENT/g).length, 1);
  desk.setDone("plan-report", true); assert.equal(calendarFile(desk.tasks, "foreigner"), "");
});
test("the form a calendar reads: CRLF, 75 bytes a line, whole letters, in three languages", () => {
  for (const [lang, word] of [["en", "Last day"], ["ko", "마지막 날"], ["es", "Último día"]]) {
    const text = calendarFile(list("2026-12-22").tasks, "foreigner", lang, NOW);
    assert.ok(text.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n") && text.endsWith("END:VCALENDAR\r\n")); assert.doesNotMatch(text, /[^\r]\n|\uFFFD/);
    for (const line of text.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
    assert.match(unfold(text), new RegExp(`SUMMARY:${word}: `)); assert.match(text, /DTSTAMP:20261225T030000Z/);
  }
});
