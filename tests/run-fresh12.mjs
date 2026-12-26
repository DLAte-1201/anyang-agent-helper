// node tests/run-fresh12.mjs [file]: plays each line ("kind, facts, message || next message") and prints mark, message and answer.
import { readFileSync } from "node:fs";
import { grade } from "./grade.mjs";
import { empty, play, setToday } from "./play.mjs";
const file = process.argv[2] || "tests/fresh12-messages.txt", count = {}, all = { p: {}, "-": {} };
setToday("2026-12-26");
for (const [i, line] of readFileSync(file, "utf8").trim().split(/\r?\n/).entries()) {
  const [kind, want, text] = line.split("\t"); empty();
  const turns = text.split(/ (?:\|\||>>) /), reply = await play(turns), [mark, why] = grade(want, reply, turns.length > 1);
  count[mark] = (count[mark] || 0) + 1; all[kind][mark] = (all[kind][mark] || 0) + 1;
  console.log(`## ${i + 1} ${mark}${why ? ` (${why})` : ""} [${want}] ${text}\n${reply.content}${reply.question ? `\n?? ${JSON.stringify(reply.question)}` : ""}\n`);
}
console.log("TOTAL", JSON.stringify(count), "everyday", JSON.stringify(all.p), "hard", JSON.stringify(all["-"]));
