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

How an answer is made. The agents choose the desks, look things up and carry out changes to the list. The page writes the answer. In English, Korean and Spanish it reads the visitor's own words (`visitor.js`, `things.js`) and is built to show a fee, a day, a fine or an office only when what it depends on is certain: the event, the person, the town, the one day, the row of the city's table. When something is missing or can be read in two ways, it asks one question with buttons, or gives a phone number (`reply.js`). No sentence of the model is shown, in any language.

- Days. Two possible days ("or", "between", "tomorrow or the day after"), a weekday that does not fit its date, a weekday alone or "next month" are asked back before any day is worked out or saved. A day without a year follows the tense, and when it is more than half a year away both years are offered. The lease report is counted from the day of signing, never from the move.
- A last day on a Saturday, Sunday or public holiday moves to the next working day. The holiday list in `data.js` runs from October 2025 to December 2028. A test compares it with the calendar data of the Korea Astronomy and Space Science Institute, with May 1 and July 17, 2026 added from the amended law. Beyond that span no day is worked out.
- Persons. When a message names more than one person or status, or a status is denied, pending or somebody else's, the page assigns nobody. It shows the rules side by side by status: registered foreigner, F-4 with a domestic residence card, Korean citizen, and no card yet, which has only the number of the Immigration Contact Center. Each has its last day when the day is known. For the checklist it asks which status counts.
- Prices. The words beside a thing count: a stone sofa is no sofa. When a word is not in the city's row, the rows with a like name are shown to choose from.
- Fines. A fine belongs to its report. For births, marriages and other reports the site has no facts and says so.
- Towns. The town is looked at before every local fact: waste, bags, stickers, water, stamps, reports. The last water bill belongs to the town somebody leaves. For another town in Korea the answer is 110, the government help line, for one abroad only that this site knows nothing about it. The page knows Korea's cities and counties and some hundred places abroad by name. It asks about a name it does not know.
- The checklist. Before each change an agent makes, the page shows the inputs and lines it writes or deletes, with their days and offices, and the visitor presses yes or no. If the day turns over while that preview is open, it is shown anew. A note is the visitor's own clause with its own day. A no typed in words counts like the button: nothing is written until the next wish. The list is read with today's date, so a late task names the right office. Its last days can be saved as a calendar file, without a reminder.
- Another language. The agents look the thing up, and the answer is the checked English text. It gives no day for the visitor's own case and no single price.
- Where two official pages differ, the answer says so. This is not legal advice, and each answer links its official pages.

## Tested, and what that does not show

- `npm test` runs 183 checks. One group puts 9,827 messages together from building blocks (event, person, town, wording of the day, thing with its qualifier, negation, two errands, three languages), works out the right answer from the blocks and the official tables, and plays each through the page with a deliberately careless model. In 5,786 the answer was given, in 2,428 the page asked back, in 1,613 it referred, such as for a sofa in another town. None was wrong. In 60 it asked back although the message held the answer.
- These messages are ours. A sentence nobody thought of can still be misread, which is why each answer links its page.
- An AI model from another company read earlier builds against the official pages and found faults each time. The last time it wrote 450 messages before it looked at the code: 294 answers were right, 79 asked back, 48 referred, 29 wrong. Those 450 are a test now (`tests/strict6.test.mjs`): by our own marking of the present build 381 are right, 38 ask, 31 refer, none is wrong. Of its 138 everyday ones 137 are right. That model has not read the present build.
- Before that repair we wrote 325 more messages with the facts their answers must hold. The old build got 73 of them wrong, the first run after the repair 4, two of these by an error of the marking. After the repair we wrote 121 others: 6 were marked wrong at first sight. All were repaired, so the zero in the tests is no forecast: a new sentence can still be misread, by the look of these numbers about one in twenty of the hard kinds. Of the 48 everyday ones among the 121 none was wrong and 44 were right at once.
- A second reader, an AI that had not seen the code, tried 918 messages of its own on an earlier build. The kinds of fault that gave a wrong fee, day, fine or note have tests (`tests/fresh.test.mjs`). No residents have tested the site.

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
