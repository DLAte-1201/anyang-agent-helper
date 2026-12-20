/* Anyang Agent Helper runtime
   Loads the published agent manifest + network, renders the agents,
   routes questions from the front-man to specialist agents, exposes
   declared site actions, and can call a visitor-supplied
   OpenAI-compatible LLM. No key is ever sent to this site. */
(function () {
  'use strict';
  var GUIDES = {
    recycling: '♻️ 분리배출 가이드\n• 투명 페트병: 내용물 비우고 라벨 제거 후 압축해 뚜껑 닫아 투명페트병 전용 수거함에 배출\n• 캔·고철: 내용물 비우고 이물질 제거\n• 종이: 물에 젖지 않게 묶어서 배출, 코팅·영수증은 일반쓰레기\n• 음식물: 물기 제거 후 음식물 전용 봉투/수거함\n정확한 배출 요일·장소는 거주 동 주민센터 안내를 확인하세요.',
    bulky: '🛋️ 대형폐기물 가이드\n1) 안양시 대형폐기물 인터넷 신고 또는 동 주민센터에서 스티커 구매\n2) 품목·수량·배출 장소 입력 후 수수료 납부\n3) 신고번호를 적어 지정 장소에 배출\n냉장고·세탁기·TV 등 가전은 무상 방문수거(1599-0903)도 가능합니다.',
    transit: '🚇 대중교통 가이드\n• 안양역(1호선) → 금정역 환승 → 범계역(4호선), 약 15~20분\n• 범계역은 평촌 학원가·안양시청 방면, 안양역은 안양일번가·만안구청 방면\n• 막차·배차는 코레일/서울교통공사 앱에서 실시간 확인하세요.',
    moving: '✅ 이사·전입 체크리스트\n□ 전입신고(정부24 또는 주민센터, 14일 이내)\n□ 확정일자 받기\n□ 전기·가스·수도 명의 변경\n□ 인터넷 이전 신청\n□ 대형폐기물·분리배출 요일 확인\n□ 교통카드·주차 등록 확인'
  };
  function route(q) {
    q = q.toLowerCase();
    if (/분리|페트|재활용|쓰레기|recycl|plastic|bottle/.test(q)) return ['recycling_agent', GUIDES.recycling];
    if (/대형|가구|소파|냉장고|bulky|sofa|fridge/.test(q)) return ['recycling_agent', GUIDES.bulky];
    if (/역|버스|지하철|범계|평촌|transit|subway|bus|station/.test(q)) return ['transit_agent', GUIDES.transit];
    if (/이사|체크리스트|전입|moving|checklist/.test(q)) return ['checklist_agent', GUIDES.moving];
    return ['front_man', '안녕하세요! 안양 에이전트 도우미입니다. 분리배출, 대형폐기물, 대중교통(예: 안양역→범계역), 이사 체크리스트를 물어보세요.\nHello! Ask me about recycling, bulky waste, transit, or a moving checklist in Anyang.'];
  }
  var chat = document.getElementById('chat');
  function add(text, who) {
    var d = document.createElement('div');
    d.className = 'msg ' + who; d.textContent = text;
    chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
    return d;
  }
  function modelSettings() {
    try { return JSON.parse(localStorage.getItem('aah-model') || 'null'); } catch (e) { return null; }
  }
  function askLLM(q, agent, localAnswer) {
    var s = modelSettings();
    if (!s || !s.key || !s.endpoint || !s.model) return Promise.resolve(null);
    return fetch(s.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + s.key },
      body: JSON.stringify({ model: s.model, messages: [
        { role: 'system', content: 'You are ' + agent + ' of Anyang Agent Helper, an agentic website for Anyang, South Korea. Answer helpfully in the user language. Local reference: ' + localAnswer },
        { role: 'user', content: q }
      ] })
    }).then(function (r) { return r.json(); }).then(function (j) {
      return j && j.choices && j.choices[0] && j.choices[0].message ? j.choices[0].message.content : null;
    }).catch(function () { return null; });
  }
  function ask(q) {
    if (!q.trim()) return;
    add(q, 'user');
    var r = route(q);
    var pending = add('🤖 ' + r[0] + ' is thinking…', 'bot');
    askLLM(q, r[0], r[1]).then(function (llm) {
      pending.textContent = '🤖 ' + r[0] + '\n' + (llm || r[1]);
      chat.scrollTop = chat.scrollHeight;
    });
  }
  /* Declared site actions (see agent-manifest.json) */
  window.AgentActions = {
    get_local_guide: function (args) {
      var topic = (args && args.topic) || 'recycling';
      return { ok: true, topic: topic, guide: GUIDES[topic] || GUIDES.recycling };
    },
    create_checklist: function (args) {
      var title = (args && args.title) || 'Checklist';
      var items = (args && args.items) || [];
      if (!window.confirm('Create checklist "' + title + '" with ' + items.length + ' items? It will be saved only in this browser.')) {
        return { ok: false, reason: 'user_declined' };
      }
      var all = [];
      try { all = JSON.parse(localStorage.getItem('aah-checklists') || '[]'); } catch (e) {}
      var entry = { title: title, items: items, created: new Date().toISOString() };
      all.push(entry);
      localStorage.setItem('aah-checklists', JSON.stringify(all));
      return { ok: true, checklist: entry };
    }
  };
  /* Load manifest + network and render agents */
  Promise.all([
    fetch('agent-manifest.json').then(function (r) { return r.json(); }),
    fetch('anyang_helper.network.json').then(function (r) { return r.json(); })
  ]).then(function (res) {
    var manifest = res[0], network = res[1];
    window.AgentManifest = manifest; window.AgentNetwork = network;
    document.getElementById('status').textContent =
      '✓ Agent manifest loaded · ' + manifest.agents.length + ' agents · ' +
      manifest.site_actions.length + ' site actions · network: ' + network.name;
    var box = document.getElementById('agents');
    manifest.agents.forEach(function (a) {
      var d = document.createElement('div'); d.className = 'card';
      d.innerHTML = '<span class="tag"></span><h3></h3><p></p>';
      d.querySelector('.tag').textContent = a.role;
      d.querySelector('h3').textContent = a.name;
      d.querySelector('p').textContent = a.description;
      box.appendChild(d);
    });
  }).catch(function () {
    document.getElementById('status').textContent = 'Manifest could not be loaded (open via http/https).';
  });
  document.getElementById('askForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var q = document.getElementById('q'); ask(q.value); q.value = '';
  });
  document.querySelectorAll('.quick').forEach(function (b) {
    b.addEventListener('click', function () { ask(b.getAttribute('data-q')); });
  });
  document.getElementById('guideBtn').addEventListener('click', function () {
    var out = window.AgentActions.get_local_guide({ topic: document.getElementById('topic').value });
    document.getElementById('guideOut').textContent = out.guide;
  });
  document.getElementById('clBtn').addEventListener('click', function () {
    var items = document.getElementById('clItems').value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var out = window.AgentActions.create_checklist({ title: document.getElementById('clTitle').value, items: items });
    document.getElementById('clOut').textContent = out.ok
      ? '✓ Saved: ' + out.checklist.title + ' — ' + out.checklist.items.map(function (i) { return '□ ' + i; }).join('  ')
      : 'Cancelled by user.';
  });
  var saved = modelSettings();
  if (saved) {
    document.getElementById('endpoint').value = saved.endpoint || '';
    document.getElementById('model').value = saved.model || '';
    document.getElementById('modelState').textContent = 'Custom model saved in this browser: ' + (saved.model || '');
  }
  document.getElementById('saveModel').addEventListener('click', function () {
    var s = { endpoint: document.getElementById('endpoint').value.trim(),
              model: document.getElementById('model').value.trim(),
              key: document.getElementById('apikey').value.trim() };
    localStorage.setItem('aah-model', JSON.stringify(s));
    document.getElementById('modelState').textContent = 'Saved. Agents will now answer with ' + s.model + '.';
  });
  document.getElementById('clearModel').addEventListener('click', function () {
    localStorage.removeItem('aah-model');
    document.getElementById('modelState').textContent = 'Demo mode (no key).';
  });
  add('🤖 front_man\n안녕하세요! 안양 생활 도우미 에이전트입니다. 아래 버튼을 누르거나 질문을 입력하세요.\nHello! I route your question to recycling, transit and checklist specialist agents.', 'bot');
})();
