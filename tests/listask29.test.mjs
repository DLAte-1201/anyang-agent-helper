import assert from "node:assert/strict";
import { test } from "node:test";
import { empty, play, setToday } from "./play.mjs";

const FILM = "I am a registered foreign resident. I rent. I signed the lease on December 22, 2026, and I move in on January 29, 2027. Make my checklist, and how do I get rid of an old mattress?";
const said = async (texts, more = {}) => { setToday("2026-12-28"); empty(); return play(texts, more); };
test("the film's one message brings both last days and the price of the mattress", async () => {
  for (const more of [{ thing: "mattress" }, {}, { thing: "old mattress" }, { thing: "moving in" }]) {
    const { content, question } = await said([FILM], more);
    for (const word of [/Mon, Feb 15, 2027/, /Thu, Jan 21, 2027/, /5,000/, /8,000/, /인터넷 신고완료/]) assert.match(content, word, JSON.stringify(more));
    assert.doesNotMatch(content, /Which of these/); assert.notEqual(question?.slot, "thing");
  }
});
test("asking for the checklist in the same breath hides no thing", async () => {
  for (const text of ["Make my checklist, and how do I get rid of a mattress?", "Plan my move, and how do I throw out my old bed?", "Could you please give me a moving checklist, and how do I throw away a sofa?", "이사 체크리스트 만들어 주시고, 매트리스는 어떻게 버려요?", "Haz mi lista, y ¿cómo tiro un colchón viejo?"]) assert.notEqual((await said([text])).question?.slot, "thing", text);
});
test("an unknown thing beside the asked checklist is still asked about", async () => {
  for (const text of ["Make my checklist, and how do I throw away a hydraulic mattress press?", "체크리스트 만들어 주시고 유압 매트리스 프레스는 어떻게 버려요?"]) assert.equal((await said([text], { thing: "mattress" })).question?.slot, "thing", text);
});
