# Anyang Agent Helper · 안양 에이전트 도우미

A site for people living in Anyang, South Korea, many of whom do not read Korean. It answers three everyday questions: how do I throw this away, how do I get there by subway (eight stations, one of them in Gunpo), and what do I have to file after moving in.

**Live:** https://dlate-1201.github.io/anyang-agent-helper/ (no key or sign-in needed)

Built for the Open Agentic Web Challenge.

## How many people it is for

At the end of September 2026, 12,686 foreign nationals were registered in Anyang: 7,156 as [registered foreigners](https://www.moj.go.kr/bbs/immigration/227/611546/artclView.do) and 5,530 with an F-4 residence report ([both together, by district](https://www.moj.go.kr/bbs/immigration/227/611549/artclView.do), Ministry of Justice: Manan-gu 9,577, Dongan-gu 3,109). 6,982 of them are ethnic Koreans from China. The figures do not say who reads Korean, so they are the size of the group, not a count of users. The two groups have two rules for a move: 15 days for a registered foreigner, 14 for somebody with an F-4 residence report. Which one holds for one person depends on their status.

## The agents

| Agent | Job | Can use |
|---|---|---|
| `front_man` | Talks to the visitor and hands work over | `waste_desk`, `moving_desk`, `plan_route`, `about_site` |
| `waste_desk` | How each thing leaves the house | `find_disposal` |
| `moving_desk` | Deadlines and the checklist. The only agent that can change or clear it | `get_move_plan`, `plan_move`, `add_checklist_item`, `clear_checklist` |

The agents run in the visitor's browser on the challenge's reference runtime. Each action calls the same function as the page's own buttons (`desk.js`), so both work from the same rules.

How an answer is made. For most questions the agents choose the desks, look things up and carry out changes to the list. A question that fixed words answer runs no model. The page writes every answer. In English, Korean and Spanish it reads the visitor's own words (`visitor.js`, `things.js`). Two gates (`day-gate.js`, `thing-gate.js`) then decide whether what was read may be used. They hold short lists of words that are known to be harmless. A word that is not on the list means a question, often with buttons, or a phone number (`reply.js`). The page reads patterns of words, not meaning, so it can still misread a sentence. No sentence of the model is shown, in any language.

- Days. A last day is worked out only when the message holds one plain day (January 9, 1/9 in Korean text, 2027-01-09, today, yesterday, tomorrow), no other day in the chat, no amount of time, and no word outside the list. Everything else is asked back: "ten days ago", "last Saturday", "Dec 29, no, Dec 9", two days for two things, or a sofa in the same message. The buttons name the days that were found, and a date box takes any other. Where the words move, count or put right a day, the bare day is never offered alone. If there is one date, one plain amount and one word for earlier or later, the worked-out day stands beside it with the visitor's own words ("December 16, a week earlier"). Otherwise no day stands on a button and the date box asks. A button settles the day until a later message casts doubt on it. A day from an earlier message is shown again before it is used. Every last day names the day it was counted from in the same sentence. The lease report is counted from the day of signing, never from the move.
- A last day on a Saturday, Sunday or public holiday moves to the next working day. The holiday list in `data.js` runs from October 2025 to December 2028. A test compares it with the calendar data of the Korea Astronomy and Space Science Institute, with May 1 and July 17, 2026 added from the amended law. Beyond that span no day is worked out.
- Persons. When a message names more than one person or status, a foreigner without a card or status, or a status that is denied, pending or somebody else's, the page assigns nobody. It shows the rules side by side by status: registered foreigner, F-4 with a domestic residence card, Korean citizen, and no card yet, which has only the number of the Immigration Contact Center. Each has its last day when the day is known. For the checklist it asks which status counts.
- Things and prices. Steps and a price are given only for a whole, ordinary thing that is to be thrown away. An appliance said to be damaged, taken apart or without a part gets no free pickup but the number of the city, and so does any other damaged thing. A part, a thing that stays, two names side by side or a word that is not on the list means a question. Every appliance answer says that the city takes no damaged one free of charge. For some materials the tables do not name, such as bricks or cement, the page says so and gives the number of the city. When a word is not in the city's row, the rows with a like name are shown to choose from.
- Fines. A fine belongs to its report. For births, marriages and other reports the site has no facts and says so.
- Towns. The town is looked at before every local fact: waste, bags, stickers, water, stamps, reports. `towns.js` holds the 244 names of other cities, counties and districts from the government's list of November 25, 2026. That is a list of names, no proof that each way to write a place is noticed. Of the others, names of cities and counties such as 구리 (also copper) are asked about, and names of districts such as 수정 (also a correction) count only with 구. Neighborhoods, villages, stations and most places abroad are not in a list. Two things stand in for one. An answer that names a fee, an office, a phone number or a booking of Anyang starts with a line that says so: whole in the first such answer of a visit, with whom to ask elsewhere, and short ("For Anyang only") in the later ones. A place that is not noticed therefore gets Anyang's prices under that line. The line is in English, Korean or Spanish. For a message in any other language it is in English. Rules and numbers that are the same in all of Korea, such as 1345, stand without it. And a word shaped like a place (ending in 읍, 면, 리, 동, 역, 마을 or 입구, standing before 에서 or after "in", or written in Chinese or Latin letters inside a Korean question) that is not one of Anyang's own is asked about before a fee is named, and a no ends the question. This check works for messages in the three languages only. A bare name with no such sign can still be missed, and then the first line is all there is. For another town in Korea the answer is 110, the government help line, for one abroad only that this site knows nothing about it. The last water and gas bills belong to the town somebody leaves, so moving out of Anyang is an errand of Anyang.
- City gas, electricity and bags. For gas at a move the page gives the number of Samchully, the company that supplies Anyang, and for electricity 123, the number of KEPCO in all of Korea. For city bags it gives the city's price rows (standard, food waste, reusable, home workshop, and the 20 L sack for waste that does not burn, 1,000 won), and it says so when a size is not sold.
- The 15 days of a registered foreigner are meant only for somebody who says they are registered or have the card, and the 14 days of an F-4 for somebody with a domestic residence report. A visa, a student, an application under way or a registration that has ended gets a question or 1345. The page looks for words, so a status that is told in other words can be missed.
- The checklist. Before each change an agent makes, the page shows the inputs and lines it writes or deletes, with their days and offices, and the visitor presses yes or no. If the day turns over while that preview is open, it is shown anew. A note is the visitor's own clause with its own day. A no typed in words counts like the button: nothing is written until the next wish. The list is read with today's date, so a late task names the right office. Its last days can be saved as a calendar file, without a reminder.
- Another language. The agents look the thing up, and the answer is the checked English text. It gives no day for the visitor's own case and no single price.
- Several errands in one message are answered one by one. One that the page notices and cannot answer is named as not answered. One that it does not notice is missing without a word. What the visitor puts aside ("not the move, only the lease fine") is left out where the page reads it as put aside.
- Where two official pages differ, the answer says so. This is not legal advice. Answers with steps, prices or deadlines link the pages they come from. Most questions, referrals and short replies have no link.

## Tested, and what that does not show

- `npm test` runs 232 checks. One group puts 9,827 messages together from building blocks (event, person, town, wording of the day, thing with its qualifier, negation, two errands, three languages), works out the right answer from the blocks and the official tables, and plays each through the page with a deliberately careless model. By that test's own marking 4,562 were right, 3,499 were asked back, 1,766 were referred and none was wrong. Before the gates 60 were asked although the message held the answer. Now that is a large part of them, because two errands in one message are asked about. Of the 1,805 messages with one person, one plain day and one errand, or one thing of the city's table, 1,782 were answered directly.
- These messages are ours. A sentence nobody thought of can still be misread, which is why answers with steps, prices or deadlines link their page.
- An AI model from another company has read build after build against the official pages and found faults each time. The last build it read is 1a31a7a. Of its 200 new everyday messages 139 were right, 44 asked back, 7 referred and 10 wrong, the same as on the build that is live. Of its 100 new hard ones 32 were right, 45 asked, 11 referred, 2 fell under the line about Anyang and 10 were wrong. Of 103 turns in 30 new conversations 63, 22, 12, 0 and 6. The faults: a last day counted from a day the visitor had taken back, the price of a bag for the sack, free pickup for a damaged appliance, and the price of a thing that had been changed for another. These numbers are the only ones we have for messages of a stranger. That model has not read the present build.
- The present build answers those faults with the two gates instead of more wordings. The cost is more questions. Of our 100 plain questions 96 get a direct answer and 4 are asked back, before it was 99 and 1.
- Before that repair we wrote 150 messages, 60 of them with days told in odd ways, in Korean, English, Chinese, Vietnamese and Spanish. The build before got 23 of them wrong. The first run after the repair is kept as it came out (`tests/fresh12-first-run.txt`): 87 right, 48 asked back, 15 referred, none wrong, by our own marking. We had seen the list of the 23 before we repaired. In that run the right day was missing from the buttons for 20 of the 36 odd days that were asked back. Now 22 of 37 have it, and the other 15 show only the date box.
- No residents have tested the site.

## Where the facts come from

Anyang City's own pages, the national free appliance pickup service, Government24, the ministries' guides, the fire agency, the Anyang Urban Corporation, which sells the city bags, and the laws themselves. Links are in `data.js`, next to the Korean wording of each rule. They were read between 22 and 26 December 2026. This is not an official city site.

## The model

`router/` is a small Cloudflare Worker that pays for the visitor's model calls. It runs one open model, `gpt-oss-20b`, on Workers AI and stores no messages. It has a daily cap, a share per visitor and a rate limit. It also makes each agent look something up before its first answer. When a call may not run, it answers with an ordinary streamed message that says why (the visitor's share, one question too large, room held by running calls, or the day's total) and names the way on, and no model runs. Visitors can use their own key instead. It goes only to the provider they choose, never to this router, and is forgotten with the tab unless they ask the page to remember that one key (`own-key.js`).

## Run it

```sh
npm run build   # writes the manifest, network, actions and links files
npm test        # our own checks; Node 24, no packages to install
```

Serve the folder with any static server.

## Files we did not write

`runtime/` is copied unchanged from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache 2.0). The rest is MIT. We built this with AI coding tools.
