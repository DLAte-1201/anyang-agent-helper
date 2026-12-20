# 안양 에이전트 도우미 · Anyang Agent Helper

An open agentic website for daily life in Anyang, South Korea, built for the **Open Agentic Web Challenge** (Cognizant AI Labs, on Devpost).

**Live site:** https://dlate-1201.github.io/anyang-agent-helper/

## What it is
A front-man agent routes visitor questions to specialist agents:
- `recycling_agent` — recycling separation and bulky-waste disposal
- `transit_agent` — subway routes around Anyang, Beomgye and Pyeongchon
- `checklist_agent` — moving-in and everyday checklists

## Agentic web pieces
- `agent-manifest.json` — discovery manifest: agents, site actions, permissions
- `anyang_helper.network.json` — agent network definition with instructions and tools
- `runtime.js` — browser runtime: loads the manifest/network, renders agents, routes questions, exposes site actions, and can call a visitor-supplied OpenAI-compatible LLM (bring your own key; stored only in the visitor's browser)
- `index.html` — human interface with chat, quick actions and AI model settings

## Site actions
- `get_local_guide(topic)` — read-only, no confirmation
- `create_checklist(title, items)` — write, requires explicit user confirmation, saved only in the visitor's browser

Demo mode answers instantly from built-in local knowledge, so judges can try it without any API key. AI-assisted development is disclosed in the Devpost submission.
