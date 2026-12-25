# Anyang Agent Helper · 안양 에이전트 도우미

A site for people living in Anyang, South Korea, many of whom do not read Korean. It answers three everyday questions: how do I throw this away, how do I get there by subway (eight stations, one of them in Gunpo), and what do I have to file after moving in.

**Live:** https://dlate-1201.github.io/anyang-agent-helper/ (no key or sign-in needed)

Built for the Open Agentic Web Challenge.

## How many people it is for

At the end of September 2026, 12,686 foreign nationals were registered in Anyang: 7,156 as [registered foreigners](https://www.moj.go.kr/bbs/immigration/227/611546/artclView.do) and 5,530 with an F-4 residence report ([both together, by district](https://www.moj.go.kr/bbs/immigration/227/611549/artclView.do), Ministry of Justice: Manan-gu 9,577, Dongan-gu 3,109). 6,982 of them are ethnic Koreans from China. The figures do not say who reads Korean, so they are the size of the group, not a count of users. Each of these people has to report every move, within 15 days, or 14 with an F-4 card.

## The agents

| Agent | Job | Can use |
|---|---|---|
| `front_man` | Talks to the visitor and hands work over | `waste_desk`, `moving_desk`, `plan_route`, `about_site` |
| `waste_desk` | How each thing leaves the house | `find_disposal` |
| `moving_desk` | Deadlines and the checklist. The only agent that can change or clear it | `get_move_plan`, `plan_move`, `add_checklist_item`, `clear_checklist` |

The agents run in the visitor's browser on the challenge's reference runtime. Each action calls the same function as the page's own buttons (`desk.js`), so both work from the same rules.

How an answer is made. The agents choose the desks, look things up and carry out changes to the list. The page writes the answer. In English, Korean and Spanish it reads the visitor's own words (`visitor.js`, `things.js`) and shows a fee, a day, a fine or an office only when what it depends on is certain: the event, the person, the town, the one day, the row of the city's table. When something is missing or can be read in two ways, it asks one question with buttons, or gives a phone number (`reply.js`). No sentence of the model is shown, in any language.

- Days. Two possible days, a weekday that does not fit its date, a weekday alone or "next month" are asked back. A day without a year follows the tense, and when it is more than half a year away both years are offered. The lease report is counted from the day of signing, never from the move.
- A last day on a Saturday, Sunday or public holiday moves to the next working day. The holiday list in `data.js` runs from October 2025 to December 2028. A test compares it with the calendar data of the Korea Astronomy and Space Science Institute, with May 1 and July 17, 2026 added from the amended law. Beyond that span no day is worked out.
- Persons. Each person in a message with a status of their own gets their own rule. Someone who is not registered gets none, only the number of the Immigration Contact Center.
- Prices. The words beside a thing count: a stone sofa is no sofa. When a word is not in the city's row, the rows with a like name are shown to choose from.
- Fines. A fine belongs to its report. For births, marriages and other reports the site has no facts and says so.
- Towns. A thing in another town gets no price and no steps from Anyang, only 110, the government help line.
- The checklist. Before each change an agent makes, the page shows every input and every line it writes, and the visitor presses yes or no. A note is the visitor's own clause, whole. After a no, nothing is written until their next message. The list is read with today's date, so a late task names the right office. Its last days can be saved as a calendar file, without a reminder.
- Another language. The agents look the thing up, and the answer is the checked English text. It gives no day for the visitor's own case and no single price.
- Where two official pages differ, the answer says so. This is not legal advice, and each answer links its official pages.

## Tested, and what that does not show

- `npm test` runs 170 checks. One of them puts 9,827 messages together from building blocks (event, person, town, wording of the day, thing with its qualifier, negation, two errands, three languages), works out the right answer from the blocks and the official tables, and plays each through the page with a deliberately careless model. In 5,313 the answer was given, in 2,576 the page asked back, in 1,938 it referred, such as for a sofa in another town. None was wrong. In 72 it asked back although the message held the answer.
- These messages are ours. A sentence nobody thought of can still be misread, which is why each answer links its page.
- An AI model from another company read earlier builds against the official pages and found faults each time. Each fault it reported has a test now (`tests/check3.test.mjs`, `strict4`, `strict5`). It has not read the present build, and there is no score for it yet.
- A second reader, an AI that had not seen the code, tried 918 messages of its own and found some 25 kinds of fault, such as the day of the last payment taken for the moving day. The kinds that gave a wrong fee, day, fine or note were repaired and have tests (`tests/fresh.test.mjs`). It has not read the repaired build. No residents have tested the site.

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
