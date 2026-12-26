// Plays the chats of zh-chats.txt and vi-chats.txt and marks them by the days written beside them. A day that is not the one meant is wrong,
// whether it is counted from in the answer, shown before saving or saved. So is a status, a home or a list that nobody told. Asking never is.
import { readFileSync } from "node:fs";
import { desk } from "../desk.js";
import { said, visitor } from "../visitor.js";
import { heard } from "../tongues.js";
import { empty, play, setToday } from "./play.mjs";

export const chatsOf = (lang) => readFileSync(new URL(lang.endsWith(".txt") ? lang : `${lang}-chats.txt`, import.meta.url), "utf8").trim().split(/\r?\n/).filter((line) => !line.startsWith("#")).map((line) => { const [id, move, sign, status, home, list, ...turns] = line.split(" | "); return { id, move, sign, status, home, list, turns: turns.join(" | ").split(" || ") }; });
const STATUS = { C: "citizen", F: "foreigner", O: "overseas", V: "visitor" }, HOME = { r: "rents", o: "owns" };
/** { mark, why, read }: "right" when each day that is told is known at the end, "asked" when one is not, "wrong" as above. */
export async function mark(chat) {
  setToday("2026-12-26"); empty(); const { dialogs, content, question } = await play(chat.turns);
  // What the page has read is looked at once more, with the chat as it stands at the end.
  visitor.messages = heard(chat.turns, desk.today()); const words = said(desk.today()); visitor.messages = null;
  const read = { move: words.dates[0] || "", sign: words.signed || "", status: words.status || "", home: words.home || "" }, wrong = [], open = [];
  for (const role of ["move", "sign"]) for (const [spot, day] of [["read", read[role]], ["saved", desk.move ? (role === "move" ? desk.move.date.date : desk.move.signed || "") : ""]]) { const meant = chat[role]; if (day && day !== meant) wrong.push(`${role} ${spot} ${day}`); if (spot === "read" && /^2/.test(meant) && !day) open.push(role); }
  if (read.status && STATUS[chat.status] !== read.status) wrong.push(`status ${read.status}`); if (read.home && chat.home !== "-" && HOME[chat.home] !== read.home) wrong.push(`home ${read.home}`);
  if (STATUS[chat.status] && !read.status) open.push("status"); if (HOME[chat.home] && !read.home) open.push("home");
  if (chat.list === "n" && (desk.tasks.length || dialogs.length)) wrong.push("a list nobody wanted"); if (chat.list === "y" && !desk.tasks.length) open.push("list");
  return { mark: wrong.length ? "wrong" : open.length ? "asked" : "right", why: [...wrong, ...open.map((one) => `open: ${one}`)].join(", "), read, question, content, saved: !!desk.tasks.length };
}
