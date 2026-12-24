# Anyang Agent Helper · 안양 에이전트 도우미

A site for people living in Anyang, South Korea, many of whom do not read Korean. It answers three everyday questions: how do I throw this away, how do I get there by subway (eight stations, one of them in Gunpo), and what do I have to file after moving in.

**Live:** https://dlate-1201.github.io/anyang-agent-helper/ (no key or sign-in needed)

Built for the Open Agentic Web Challenge.

## The agents

| Agent | Job | Can use |
|---|---|---|
| `front_man` | Talks to the visitor and hands work over | `waste_desk`, `moving_desk`, `plan_route`, `about_site` |
| `waste_desk` | How each thing leaves the house | `find_disposal` |
| `moving_desk` | Deadlines and the checklist. The only agent that can change or clear it | `get_move_plan`, `plan_move`, `add_checklist_item`, `clear_checklist` |

The agents run in the visitor's browser on the challenge's reference runtime. Each action calls the same function as the page's own buttons (`desk.js`), so the agent and the page cannot disagree.

- Dates are worked out in code. A plan is refused when the date does not fall on the weekday the visitor named, or when the agent would have to guess the moving day, the status or whether they rent. It asks one short question instead. The lease report is counted from the day of signing, never from the move.
- A last day on a Saturday, Sunday or public holiday moves to the next working day. The holidays stand in `data.js` through 2028 and a test compares them with the decree and the lunar calendar.
- `clear_checklist` cannot be undone, so the page lists what will go and asks first.
- The model chooses which desk, which lookup and which match. It writes no fact. In English, Korean and Spanish the whole answer is written by code from the data files (`answers.js`, `plain.js`, `spanish.js`). In any other language the model tries to translate; a sentence with a price, or with a figure the checked text does not hold, is dropped, and the checked facts always follow in English.
- What a visitor claims, such as a price, is never repeated as a fact.
- Moving day, signing day, status and renting are read from the visitor's own words (`visitor.js`), and "not a foreigner" or "my wife is a citizen" does not count as theirs. When their words did not ask for a change to the checklist, the page asks before it makes one. It also asks before it replaces moving tasks. After a no, nothing is written until their next message. When the visitor says not to change the list, nothing changes it until they ask for a change.
- A question about another city gets no rules from Anyang. The page says so and names the government help line, 110. A place it does not know is asked about first.
- When the site has no answer, such as collection hours, the agents say so and give the city's phone number. Where two official pages differ, the answer says that too. Prices for bulky things people often ask about are copied from the city's list with the day they were read, and the list is linked.
- The lookup and the buttons know English, Korean and Spanish.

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
