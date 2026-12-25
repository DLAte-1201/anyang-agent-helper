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

- Dates are worked out in code. A plan is refused when the date does not fall on the weekday the visitor named, when two moving days are named, or when the moving day, the status or whether they rent is missing. The page asks one short question instead. A day without a year is read from the tense: "I moved on September 1" lies behind, "I move" ahead. The lease report is counted from the day of signing, never from the move.
- A last day on a Saturday, Sunday or public holiday moves to the next working day, for the move report and for the lease report, in the answer and in the calendar file. A foreign resident whose last day has passed is sent to the immigration office, which alone takes a late report. The holidays stand in `data.js` through 2028 and a test compares them with the decree and the lunar calendar.
- The checklist's deadlines can be saved as a calendar file (`calendar.js`). It holds only the last days the rules set, with their official pages, and no reminder.
- Before every change an agent makes to the checklist, the page shows where it goes and what it writes, and the visitor presses yes or no. A note may hold only the visitor's own words and day.
- The model chooses which desk, which lookup and which match. No sentence of it is shown in English, Korean or Spanish: on a topic without data the answer is a fixed line with the city's phone number. In English, Korean and Spanish the whole answer is written by code from the data files (`answers.js`, `plain.js`, `spanish.js`). In any other language the model gets the checked text alone and tries to translate it; a sentence with a price, or with a figure the checked text does not hold, is dropped, and the checked facts always follow in English.
- What a visitor claims, such as a price, is never repeated as a fact.
- Moving day, signing day, status and renting are read from the visitor's own words (`visitor.js`), and "not a foreigner" or "my wife is a citizen" does not count as theirs. After a no, nothing is written until their next message. When the visitor says not to change the list, nothing changes it until they ask for a change.
- A question about another city gets no rules from Anyang. The page says so and names the government help line, 110. A place it does not know is asked about first.
- When the site has no answer, such as collection hours, the agents say so and give the city's phone number. Where two official pages differ, the answer says that too. Prices for bulky things people often ask about are copied from the city's list with the day they were read, and the list is linked. Where no line of the list surely fits the thing, no price is given.
- The lookup and the buttons know English, Korean and Spanish.

## Tested, with the misses

An AI model from another company marked our answers against the official pages. It marked builds before the present one, and the present build repairs what it found. Thirty errands: the agents three times each, the buttons once.

- Agents: 77 of 90 right (build `eb4a04b`). The 13 misses: broken glass sent to the wrong bag (3), wire hangers sent to scrap metal (3), milk cartons without the place to bring them (3), leftover paint answered with a phone number only (3), a half-translated Spanish answer (1).
- Buttons: 22 of 30 right (build `f5b6284`). The 8 misses: batteries with cartons, a foreign resident's plan and a spray can with English steps for a Korean speaker, paint, a list filled although the visitor wanted it left alone, broken glass, a lease report worked out from an invented moving day, a Spanish mattress question that needed the English word.
- The same check found worse faults outside the thirty: a false price from the visitor repeated as a fact, "not a foreigner" read as a foreigner, a list written to after the visitor had said no, Anyang's rules given for another city. Each has a test now (`tests/check3.test.mjs`).
- A fourth reading of build `6618189` by the same outside model found more: a lease report whose last day fell on a holiday, late foreign residents sent to the wrong office, the price of a bed for a bed frame, "Korean with a foreign wife" read as a foreigner. Each has a test now (`tests/strict4.test.mjs`).
- These checks read words by rules. A sentence nobody thought of can still be misread, which is why each answer links its official page.
- The present build has not been marked yet. No residents have tested the site.

## Where the facts come from

Anyang City's own pages, the national free appliance pickup service, Government24, the ministries' guides, the fire agency, the Anyang Urban Corporation, which sells the city bags, and the laws themselves. Links are in `data.js`, next to the Korean wording of each rule. This is not an official city site.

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
