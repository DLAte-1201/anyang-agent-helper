# Anyang Agent Helper · 안양 에이전트 도우미

A site for people living in Anyang, South Korea, many of whom do not read Korean. It answers three everyday questions: how do I throw this away, how do I get there by subway, and what do I have to file after moving in.

**Live:** https://dlate-1201.github.io/anyang-agent-helper/ (no key or sign-in needed)

Built for the Open Agentic Web Challenge.

## The agents

| Agent | Job | Can use |
|---|---|---|
| `front_man` | Talks to the visitor and hands work over | `waste_desk`, `moving_desk`, `plan_route`, `about_site` |
| `waste_desk` | How each thing leaves the house | `find_disposal` |
| `moving_desk` | Deadlines and the checklist. The only agent that can change or clear it | `get_move_plan`, `plan_move`, `add_checklist_item`, `clear_checklist` |

The agents run in the visitor's browser on the challenge's reference runtime. Each action calls the same function as the page's own buttons (`desk.js`), so the agent and the page cannot disagree.

- Dates are worked out in code. A plan is refused when the date does not fall on the weekday the visitor named, or when the agent would have to guess whether they rent.
- `clear_checklist` cannot be undone, so the page lists what will go and asks first.
- The model chooses: which desk, which lookup, which match, and one opening sentence. The steps, fees, dates and links of an English or Korean answer are written by code from what the page's functions returned (`answers.js`, `plain.js`). In other languages the model translates, and the checked facts follow in English.
- Date, status and renting are read from the visitor's own words (`visitor.js`). When their words did not ask for a change to the checklist, the page asks before it makes one.
- When the site has no answer, such as collection hours or label prices, the agents say so and give the city's phone number.

## Where the facts come from

Anyang City's own pages, the national free appliance pickup service, and Article 36 of the Immigration Act. Links are in `data.js`, next to the Korean wording of each rule. This is not an official city site.

## The model

`router/` is a small Cloudflare Worker that pays for the visitor's model calls. It runs one open model, `gpt-oss-20b`, on Workers AI and stores no messages. It has a daily cap, a share per visitor and a rate limit. It also makes each agent look something up before its first answer. When the free use is over, it answers with an ordinary streamed message that says so and names the way on, and no model runs. Visitors can use their own key instead. It goes only to the provider they choose, never to this router, and is forgotten with the tab unless they ask the page to remember it (`own-key.js`).

## Run it

```sh
npm run build   # writes the manifest, network, actions and links files
npm test        # our own checks; Node 24, no packages to install
```

Serve the folder with any static server.

## Files we did not write

`runtime/` is copied unchanged from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (Apache 2.0). The rest is MIT. We built this with AI coding tools.
