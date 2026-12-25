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

How an answer is made. The agents choose the desks, look things up and carry out changes to the list. The page writes the answer. In English, Korean and Spanish it reads the visitor's own words (`visitor.js`, `things.js`) and is meant to show a fee, a day, a fine or an office only when it has read what that depends on: the event, the person, the town, the one day, the row of the city's table. When something is missing or can be read in two ways, it is meant to ask a question, often with buttons, or to give a phone number (`reply.js`). It reads patterns of words, not meaning, so it can misread a sentence. No sentence of the model is shown, in any language.

- Days. A day is read as January 9, 1/9 or 01.09 in Korean text, 20270109, or in words. A day that does not exist, two possible days ("or", "between", "yesterday, no, the day before"), a weekday that does not fit its date, a weekday alone or "next month" are asked back before a day is worked out or saved. A day that is denied ("not yesterday but eleven days ago") is dropped, and when no other day can be read the page asks. A count from another day ("two days after December 9") is offered as a button and asked for, not worked out alone. A day without a year follows the tense, and when it is more than half a year away both years are offered. The lease report is counted from the day of signing, never from the move.
- A last day on a Saturday, Sunday or public holiday moves to the next working day. The holiday list in `data.js` runs from October 2025 to December 2028. A test compares it with the calendar data of the Korea Astronomy and Space Science Institute, with May 1 and July 17, 2026 added from the amended law. Beyond that span no day is worked out.
- Persons. When a message names more than one person or status, a foreigner without a card or status, or a status that is denied, pending or somebody else's, the page assigns nobody. It shows the rules side by side by status: registered foreigner, F-4 with a domestic residence card, Korean citizen, and no card yet, which has only the number of the Immigration Contact Center. Each has its last day when the day is known. For the checklist it asks which status counts.
- Prices. The words beside a thing count: a stone sofa is no sofa, the wheels of a chair are no chair, and a sofa that stays or is already gone gets no price. For some materials the tables do not name, such as bricks or cement, the page says so and gives the number of the city. When a word is not in the city's row, the rows with a like name are shown to choose from.
- Fines. A fine belongs to its report. For births, marriages and other reports the site has no facts and says so.
- Towns. The town is looked at before every local fact: waste, bags, stickers, water, stamps, reports. `towns.js` holds the 244 names of other cities, counties and districts from the government's list of November 25, 2026. That is a list of names, no proof that each way to write a place is noticed. Of the others, names of cities and counties such as 구리 (also copper) are asked about, and names of districts such as 수정 (also a correction) count only with 구. Neighborhoods, villages, stations and most places abroad are not in a list. Two things stand in for one. An answer that names a fee, an office, a phone number or a booking of Anyang starts with a line that says so: whole in the first such answer of a visit, with whom to ask elsewhere, and short ("For Anyang only") in the later ones. The line is in English, Korean or Spanish. For a message in any other language it is in English. Rules and numbers that are the same in all of Korea, such as 1345, stand without it. And a word shaped like a place (ending in 읍, 면, 리, 동, 역, 마을 or 입구, standing before 에서 or after "in", or written in Chinese or Latin letters inside a Korean question) that is not one of Anyang's own is asked about before a fee is named, and a no ends the question. This check works for messages in the three languages only. A bare name with no such sign can still be missed, and then the first line is all there is. For another town in Korea the answer is 110, the government help line, for one abroad only that this site knows nothing about it. The last water and gas bills belong to the town somebody leaves, so moving out of Anyang is an errand of Anyang.
- City gas, electricity and bags. For gas at a move the page gives the number of Samchully, the company that supplies Anyang, and for electricity 123, the number of KEPCO in all of Korea. For city bags it gives the city's price row, and it says so when a size is not sold.
- The 15 days of a registered foreigner are meant only for somebody who says they are registered or have the card, and the 14 days of an F-4 for somebody with a domestic residence report. A visa, a student, an application under way or a registration that has ended gets a question or 1345. The page looks for words, so a status that is told in other words can be missed.
- The checklist. Before each change an agent makes, the page shows the inputs and lines it writes or deletes, with their days and offices, and the visitor presses yes or no. If the day turns over while that preview is open, it is shown anew. A note is the visitor's own clause with its own day. A no typed in words counts like the button: nothing is written until the next wish. The list is read with today's date, so a late task names the right office. Its last days can be saved as a calendar file, without a reminder.
- Another language. The agents look the thing up, and the answer is the checked English text. It gives no day for the visitor's own case and no single price.
- Several errands in one message are answered one by one. One that the page notices and cannot answer is named as not answered. One that it does not notice is missing without a word. What the visitor puts aside ("not the move, only the lease fine") is left out where the page reads it as put aside.
- Where two official pages differ, the answer says so. This is not legal advice. Answers with steps, prices or deadlines link the pages they come from. Questions, referrals and short replies have no link.

## Tested, and what that does not show

- `npm test` runs 221 checks. One group puts 9,827 messages together from building blocks (event, person, town, wording of the day, thing with its qualifier, negation, two errands, three languages), works out the right answer from the blocks and the official tables, and plays each through the page with a deliberately careless model. In 5,792 the answer was given, in 2,422 the page asked back, in 1,613 it referred, such as for a sofa in another town. By that test's own marking none was wrong. The marker files 60 of them under "asked although the message held the answer". That is a category of the marker, which looks for phrases: some of the 60 give the answer and put a doubt beside it, and a few can really be read in two ways.
- These messages are ours. A sentence nobody thought of can still be misread, which is why answers with steps, prices or deadlines link their page.
- An AI model from another company has read build after build against the official pages and found faults each time. The last build it read is 01f38f6, with 1,650 messages, 400 of them new, and 40 conversations. By its marks 1,208 messages were right, 153 asked back, 244 referred, 10 gave Anyang's terms for an outside place under the line that they hold for Anyang only, and 35 were wrong. Of the 280 new everyday messages 13 were wrong, of the 120 new hard ones 20, and of the 164 turns in the conversations 22. The faults were a last day worked out from a day that was only half read, a foreigner's rule for somebody who had not said they are registered, steps or a price for a thing that was kept, gone or only a part, and errands left out. That model has not read the present build.
- The present build mends those four kinds by a rule each. Before that repair we wrote 200 messages and 30 conversations that try to break the rules, and 100 plain questions that must still get a direct answer (42e1872). By our own marking the 200 went from 38 wrong to none, with 145 right, 51 asked and 4 referred, and among the 81 everyday ones from 7 wrong to none. The plain ones stayed at 99 answered and 1 asked. In the conversations 13 of 86 marked turns were wrong before and 4 are now, and those 4 are errors in what we had written down as expected. We repaired the page with these in view, so they show that the rules hold there and not how a stranger fares.
- For that we wrote 40 more after the repair and kept their first run as it came out (`tests/blind10-first-run.txt`): 27 right, 9 asked, 1 referred, 3 wrong. The build before gets 9 of the 40 wrong. Two of the three are repaired. The third is marked wrong because our pattern allows no steps at all for leftover paint. We knew the rules when we wrote them, so expect more faults from a stranger.
- An earlier build was also tried with messages of a second AI reader. The faults it named have tests (`tests/fresh.test.mjs`). No residents have tested the site.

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
