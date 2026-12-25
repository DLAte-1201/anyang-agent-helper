// Writes the answer to one message from the visitor's own words and the page's own functions. The agents choose the desks
// and carry out the changes. A fee, a day, a fine or an office stands here only when everything it depends on is certain.
// If something is missing or can be read in two ways, the answer ends with one question and its buttons.
import { ITEMS, MOVE, PHONES, STATIONS } from "./data.js";
import { desk, elsewhere, otherNamed, townOf } from "./desk.js";
import { about, askFor, checklist, dateIn, noEntry, noFacts, pick, plainAnswer, refusalText, route, rules, topicsText, waste } from "./plain.js";
import { missingFor, openNotes, readPlan } from "./site-actions.js";
import { ITEMS_ES } from "./spanish.js";
import { doubtful, mentions } from "./things.js";
import { SAY, stationsIn } from "./visitor.js";

// ---- What a message asks for.
const THROWS = /\bthrow|\bdispos|\bdiscard|\bget rid\b|\bput\b[^.?!]{0,40}\bout\b|\brecycl|\btrash\b|\bwaste\b|\bcollect|\bpick(?:ed)? ?up\b|\btake\b[^.?!]{0,30}\baway\b|\bwhich (?:bin|bag)|\bsort\b|버리|버려|버릴|배출|내놓|내놔|내다|수거|분리|\btoss|\bdump|\btir(?:o|ar|e)|\bdesech|\bdeshac|\brecicl|\bbotar/i;
const PRICES = /\bhow much\b|\bfees?\b|\bprices?\b|\bcosts?\b|수수료|얼마|요금|\bcu[aá]nto (?:cuesta|vale|es)|\btarifa|\bprecio/i;
const LEASES = /\blease\b|\bdeposit\b|보증금|임대차|전월세 ?신고|계약 ?신고|계약서|확정 ?일자|\bfixed[- ]date|\bcontrato\b/i;
const MOVES = /\bmov(?:e|es|ed|ing)\b|\baddress\b|이사|전입|입주|체류지|거소|주소|\bmud(?:o|é|e|a|ar|amos|anza)|\bdirección\b/iu;
const FILES = /\breport|\bregist(?:er|ration)\b|\bfiled?\b|\bdeadline|\bby when\b|\bwhen\b|\bhow long\b|\bcheck ?list|\bpaperwork|\bplan\b|\bdocuments?\b|신고|기한|언제|며칠|체크리스트|계획|서류|\bdeclar|\bplazo|\bcuándo\b|\blista\b|\btrámites?\b/iu;
const BY_WHEN = /\bdeadline|\bhow long (?:do|have|can)\b|\bby when\b|\buntil when\b|\bwhen (?:must|do|should|is)\b|\bplan\b|check ?list|언제까지|기한|체크리스트|계획|\bplazo|\bcuándo\b|\blista\b/iu;
const FINES = /\bfined?s?\b(?! (?:with|by) )|\blate (?:fees?|charges?|penalt)|\bpenalt|과태료|벌금|범칙금|\bmultas?\b/i, NO_FINE = /\b(?:am|is|are|was|be|it['’]s|that['’]s|i['’]m) fine\b|\bfine[.,!]? (?:thanks|thank)/i;
const ONLINE = /\bonline\b|\binternet\b|\bwebsite\b|\bgov\.?kr\b|정부24|온라인|인터넷|\ben línea\b/iu, STAMP = /확정 ?일자|\bfixed[- ]date|(?:\b(?:lease|contract|rental)\b[^.?!]*\bstamp\b|\bstamp\b[^.?!]*\b(?:lease|contract|rental)\b|\bsello\b[^.?!]*\b(?:contrato|alquiler|fecha)\b|\bcontrato\b[^.?!]*\bsello\b)/i;
/** Words of the report itself. A fine for "a late lease payment" or "my car's address" is no fine of ours. */
const REPORTS = /\breport|\bregist|\bfil(?:e|ed|ing)\b|\bnotif|신고|\bdeclar|\bregistr/i, OTHER_THING = /\b(?:car|driver|business|company|bank|phone|motorcycle|furniture|elevator|payment|coche|conducir|moto|empresa)\b|자동차|차량|오토바이|강아지|사업자|법인|우편|은행|면허/i;
const CARDS = /\bpassport|\bresidence card|\bARC\b|\balien registration|여권|외국인 ?등록증|\bpasaporte|\btarjeta de residencia/i, BRING = /\bneed|\bbring|\bwithout\b|\bshow\b|\benough\b|필요|가져|있어야|없이|내야|제출|\bnecesit|\bllev|\bsin\b|\bbasta/i;
const WATER = /\bwater (?:and sewage )?(?:bills?|fees?|charges?|costs?|meter)\b|\b(?:bills?|pay|settle)\b[^.?!]{0,30}\bwater\b(?! bottle)|(?:상하)?수도 ?(?:요금|세|계량)|\b(?:factura|recibo|cuenta)s?\b[^.?!]{0,20}\bagua\b/i;
const BAGS = /\bbags?\b|봉투|\bbolsas?\b/i, OLD_BAGS = /\b(?:old|other|another|previous|former|last|different) (?:city|town|district|place|address|home|neighbou?rhood)|\b(?:bought|buy|got|used) (?:them )?(?:in|from)\b|\bbags? from\b|\bus(?:e|ing)\b[^.?!]{0,20}\b(?:old|leftover|remaining|previous)\b[^.?!]{0,15}\bbags?\b|(?:쓰던|남은|남았) ?(?:종량제 ?)?봉투|다른 ?(?:시|지역|도시|동네|구|곳)|(?:전|이전|예전)에 ?살던|이사 ?(?:오기 )?전|[가-힣]+에서 ?(?:쓰던|사용하던|산|샀던|가져온|구입한)|\b(?:otra|anterior|antigua) ciudad\b|\bciudad anterior\b|\bbolsas? de (?!basura|pl)\p{Lu}/iu;
const RIDES = /subway|\btrain\b|metro|\bride\b|station|\bline [1-9]|지하철|전철|역에서|역까지|호선|\btren\b|\bestaci[oó]n/i;
const SICK = /\bfever\b|\bpharmac|\bdoctor\b|\bhospital\b|\bclinic\b|\bambulance\b|\bemergency\b|열이 (?:나|있)|소아과|약국|응급|병원|\bfarmacia|\bmédico\b|\bfiebre\b|\burgencias?\b/i;
const HELLO = /^\s*(?:hello|hi|hey|good (?:morning|afternoon|evening)|thanks?|thank you|안녕|감사|고마|고맙|hola|buen[oa]s|gracias)(?!\p{L}{4})/iu;
const LISTS = /\b(?:check ?list|list)\b|목록|리스트|\blista\b/i;
// Errands people bring to a city office that this site holds nothing about.
const OUTSIDE = /\b(?:birth|newborn|born|baby|married|cars?|vehicles?|driver licen[cs]e|regist\w* (?:my|our|a|the) (?:\w+ )?(?:baby|son|daughter|child)|marriage|marry|wedding|divorce|death|funeral|passport|visa (?:extension|renewal)|extend my visa|driv(?:er'?s|ing) licen[cs]e|health insurance|pension|tax(?:es)?|school|kindergarten|day ?care|parking|electric(?:ity)? bill|gas bill|internet (?:line|contract|provider)|bank account|seal certificate|dog|cat (?:regist|licen)|pet registration|job|library)\b|출생|출산|태어|혼인|자동차 ?등록|차량 ?등록|결혼 ?신고|이혼|사망|장례|여권|비자 ?연장|운전면허|건강보험|국민연금|세금|재산세|주민세|학교|유치원|어린이집|주차|전기 ?요금|가스 ?요금|인감|반려동물 ?등록|도서관|통장 ?개설|\b(?:nacimiento|recién nacid[oa]|matrimonio|divorcio|defunción|pasaporte|renovar (?:mi |el )?visado|carné de conducir|seguro (?:médico|de salud)|impuestos?|escuela|colegio|guardería|aparcamiento|biblioteca)\b/iu;
const ASKS_US = /\b(?:can|could|will|would) you\b[^.?!]*\b(?:book|pay|file|submit|apply|order|arrange|call|report|register)\b|\b(?:book|pay|file|submit|arrange|order)\b[^.?!]*\bfor me\b|(?:예약|신청|신고|납부|결제|접수)\s?(?:좀 |대신 )?(?:해\s?(?:줘|주|줄)|대신)|\b(?:puedes|podrías|podéis) [^.?!]*(?:reservar|pagar|pedir|solicitar|declarar)/i;

const T = {
  help: ["I have not looked anything up for that. Ask me how to throw something away in Anyang, how to ride between its subway stations, or what to report when you move in. For anything else, call the city: 031-8045-7000.", "그것에 대해서는 찾아본 것이 없습니다. 안양에서 물건을 버리는 방법, 지하철 이용, 이사할 때 하는 신고를 물어봐 주세요. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.", "No he consultado nada sobre eso. Pregúntame cómo tirar algo en Anyang, cómo ir entre sus estaciones de metro o qué declarar al mudarte. Para lo demás, llama a la ciudad: 031-8045-7000."],
  hello: ["Hello! ", "안녕하세요. ", "¡Hola! "],
  sick: [`This site cannot help with illness. In an emergency call ${PHONES.emergency.number}. Pharmacies open at night and on holidays, in Korean: http://www.pharm114.or.kr`, `이 사이트는 진료 안내를 하지 않습니다. 응급이면 ${PHONES.emergency.number}에 전화하세요. 밤이나 휴일에 문을 여는 약국은 http://www.pharm114.or.kr 에서 찾을 수 있습니다.`, `Este sitio no puede ayudar con enfermedades. En una emergencia llama al ${PHONES.emergency.number}. Farmacias abiertas de noche y en festivos, en coreano: http://www.pharm114.or.kr`],
  cannot: ["This site cannot book, pay or file anything for you. Here is how to do it yourself.", "이 사이트는 예약, 수수료 납부, 신고를 대신할 수 없습니다. 직접 하는 방법은 다음과 같습니다.", "Este sitio no puede reservar, pagar ni declarar nada por ti. Así puedes hacerlo tú."],
  thing: ["Which thing do you want to throw away? Name it, such as a sofa or a milk carton.", "무엇을 버리시나요? 소파, 우유팩처럼 물건 이름을 적어 주세요.", "¿Qué quieres tirar? Escribe el nombre, por ejemplo sofá o cartón de leche."],
  guess: ["Which of these do you mean? If it is something else, write its name.", "어느 것을 말씀하시나요? 다른 것이면 이름을 적어 주세요.", "¿A cuál te refieres? Si es otra cosa, escribe su nombre."],
  fine: ["Which report is late? Each has its own fine.", "어느 신고가 늦었나요? 신고마다 과태료가 다릅니다.", "¿Qué declaración llega tarde? Cada una tiene su propia multa."],
  stations: ["Name the station you start from and the one you go to. I know these eight: ", "출발역과 도착역을 적어 주세요. 이 사이트가 아는 역은 여덟 곳입니다: ", "Escribe la estación de salida y la de llegada. Conozco estas ocho: "],
  note: ["I added nothing. Write the note alone, such as: Add call the bank to my list.", "아무것도 추가하지 않았습니다. 넣을 말만 적어 주세요. 예: 은행에 전화하기 추가해 줘.", "No he añadido nada. Escribe solo la nota, por ejemplo: Añade llamar al banco a mi lista."],
  undone: ["Your checklist was not changed. Please ask for that again on its own, or use the form on this page.", "체크리스트는 바뀌지 않았습니다. 그것만 따로 다시 부탁하거나 이 페이지의 양식을 써 주세요.", "Tu lista no ha cambiado. Pídelo otra vez por separado o usa el formulario de esta página."],
  takeOff: ["To take one item off your checklist, press Remove beside it on this page. To mark it done, tick its box.", "체크리스트에서 한 항목을 없애려면 이 페이지에서 그 옆의 ‘지우기’를 누르세요. 끝낸 일은 네모 칸에 표시하세요.", "Para quitar un punto de tu lista, pulsa Quitar a su lado en esta página. Para marcarlo como hecho, usa su casilla."],
  english: ["I read English, Korean and Spanish only, so I cannot be sure of your question. These are the checked facts in English."],
};
const say = (key, lang) => T[key][{ en: 0, ko: 1, es: 2 }[lang]] ?? T[key][0];
const nameOf = (id, lang) => { const item = ITEMS.find((one) => one.id === id); return lang === "ko" ? item.ko : lang === "es" ? ITEMS_ES[id].name : item.en; };
const askThing = (id, lang, fee = null) => { const name = fee?.[lang] || nameOf(id, lang); return pick(lang, `How do I throw this away: ${name}?`, `${name} 어떻게 버려요?`, `¿Cómo tiro esto: ${name}?`); };

/** Whether the visitor's words ask for a change that the page can make for certain and that has not been made. */
export function openWrites(words, facts) {
  if (!words || words.language === "other" || facts.some(({ status, result }) => status === "cancelled" || status === "unknown" || ["declined", "kept"].includes(result?.field))) return [];
  const planned = facts.some(({ result }) => result?.move && result.ok && !result.rules && !result.preview);
  return [
    ...(words.wantsPlan && !words.city && words.status !== "visitor" && !missingFor(words).length && !planned ? [["plan_move", { moveDate: words.dates[0], weekday: "not_said", status: words.status, home: words.home }]] : []),
    ...openNotes(words).map((note) => ["add_checklist_item", { text: note.text, ...(note.due ? { due: note.due } : null) }]),
    ...(words.clears && desk.tasks.length && !facts.some(({ result }) => result?.removed) ? [["clear_checklist", { expectedVersion: desk.version }]] : []),
  ];
}

const PERSON = { en: { citizen: "a Korean citizen", foreigner: "a registered foreign resident", overseas: "F-4 card" }, ko: { citizen: "대한민국 국민", foreigner: "등록외국인", overseas: "F-4" }, es: { citizen: "nacionalidad coreana", foreigner: "residente extranjero registrado", overseas: "tarjeta F-4" } };
/** The rule of another person in the message: their own days, counted from the same move. */
function another({ who, kind }, words, lang) {
  if (kind === "visitor") return `**${who}**: ${topicsText(["unregistered"], lang)}`;
  const own = PERSON[lang][kind], plan = words.dates.length ? desk.previewMove({ moveDate: words.dates[0], status: kind, renting: false, past: words.past }) : null;
  if (!plan?.ok) return pick(lang, `**${who}** (${own}), if they move too: ${MOVE[kind].days} days from the move.`, `**${who}**(${own})도 함께 이사한다면 이사한 날부터 ${MOVE[kind].days}일 안에 신고합니다.`, `**${who}** (${own}), si también se muda: ${MOVE[kind].days} días desde la mudanza.`);
  const [task] = plan.checklist, due = dateIn(task.due, lang);
  const office = task.late && kind !== "citizen" ? pick(lang, " Only the immigration office takes a late report.", " 늦은 신고는 출입국·외국인관서에서만 받습니다.", " Solo la oficina de inmigración acepta una declaración tardía.") : "";
  return pick(lang, `**${who}** (${own}), if they move on the same day: the last day ${task.late ? "was" : "is"} ${due}.${office}`, `**${who}**(${own})도 같은 날 이사한다면 마지막 날은 ${due}${task.late ? "이었습니다" : "입니다"}.${office}`, `**${who}** (${own}), si se muda el mismo día: el último día ${task.late ? "fue" : "es"} el ${due}.${office}`);
}

/** The finished answer: { text, question, fixed, empty }. `fixed`: it needed no lookup and no change, so no agent has to be asked. */
export function compose(words, facts, lang) {
  const parts = [], { request } = words;
  let question = null, looked = false;
  const ask = (slot, text, options = []) => { question ??= { slot, text, options }; };
  const done = (fixed = false) => ({ text: [...new Set([...parts, question?.text].filter(Boolean))].join("\n\n"), question: question && { slot: question.slot, options: question.options }, fixed });

  const writes = facts.filter(({ status, result }) => ["cancelled", "unknown"].includes(status) || result?.removed || ["declined", "kept"].includes(result?.field) || (result?.checklist && !result.rules));
  if (words.language === "other") return foreign(words, facts, writes);

  const fine = FINES.test(request) && !NO_FINE.test(request), cards = CARDS.test(request) && BRING.test(request) && (MOVES.test(request) || /신고/.test(request)) && !OUTSIDE.test(request.replace(new RegExp(CARDS, "gi"), " "));
  const water = WATER.test(request), bags = BAGS.test(request) && OLD_BAGS.test(request), ride = RIDES.test(request) || (stationsIn(request).length === 2 && /\bhow\b|\bget\b|\bgo\b|어떻게|가요|가려|\bir\b|\bvoy\b/i.test(request));
  // "Bed?" and then "frame only", or "how much?": the thing is the one before, and a word added to it leaves the row open.
  const named = mentions(request, words.language === "es"), short = request.trim().split(/\s+/).length <= 7 && !/^\s*(?:and|y|what about|how about|그리고|그럼|또)\b|도\s*(?:요)?[?.!]*$/iu.test(request) && !THROWS.test(request) && !LEASES.test(request) && !MOVES.test(request);
  const earlier = short && words.before ? mentions(words.before, words.language === "es") : [], same = PRICES.test(request) && !named.length;
  const list = !earlier.length || (named.length && named.every((one) => earlier.some((other) => other.said === one.said))) ? named : same ? earlier : earlier.map((one) => ({ ...one, either: null, vague: !one.fee, fee: one.fee && doubtful(one.fee.lines[0]) }));
  const things = list.filter((one) => !((water || bags) && ["pet-bottle", "plastic-bag"].includes(one.id)) && !(bags && one.id === "book"));
  const throws = !ride && !bags && !fine && !words.takesOff && (THROWS.test(request) || (PRICES.test(request) && things.length > 0 && !water)) || (things.length > 0 && !words.takesOff && !MOVES.test(request) && !LEASES.test(request) && !ride && !fine && !words.wantsPlan && !bags);
  const stampFee = STAMP.test(request) && PRICES.test(request), online = STAMP.test(request) && ONLINE.test(request);
  const lease = LEASES.test(request), move = MOVES.test(request), bare = !throws && !fine && !ride && !water && !bags && !cards;
  // Water bills, old bags and things to throw away name a move only in passing.
  const asksMove = move && !ride && (fine || cards ? BY_WHEN.test(request) && !/^[^.?!]*$/.test(request.trim()) || words.wantsPlan : FILES.test(request) && (!throws && !water && !bags || BY_WHEN.test(request) || /\breport|신고|\bdeclar|paperwork|서류/i.test(request)) || (bare && !OUTSIDE.test(request) && !stampFee && !online));
  const asksLease = lease && !fine && !(stampFee && !FILES.test(request)) && !(online && !stampFee && !/\breport|\bfiled?\b|신고|\bdeclar|landlord|집주인|임대인|casero/i.test(request)) && !(words.wantsPlan && move);
  const reading = LISTS.test(request) && !words.wantsPlan && !words.notes.length && !words.clears && !words.keepList && /\bwhat|\bshow|\bread|\bsee\b|\bempty\b|비었|뭐|무엇|보여|있어|\bqué\b|\bmuestra/iu.test(request);

  if (ASKS_US.test(words.whole)) parts.push(say("cannot", lang));
  // ---- Changes to the list, as the page made them.
  if (writes.length) parts.push(plainAnswer(writes, lang));
  else if (words.noteUnsure) { parts.push(say("note", lang)); looked = true; }
  else if (openWrites(words, facts).length) { parts.push(say("undone", lang)); looked = true; }
  const full = facts.find(({ result }) => result?.ok === false && !result.missing && ["moveDate", "text", "due", "expectedVersion"].includes(result.field));
  if (full && !writes.length && !words.notes.length) parts.push(refusalText(full.result, lang));

  // ---- Things to throw away: the visitor's own words, each with its own row.
  if (throws) {
    looked = !words.town.city;
    if (words.town.city) parts.push(refusalText(elsewhere(words.town.city), lang));
    else if (words.town.ask) ask("town", pick(lang, `Is the thing in Anyang, or still in ${words.town.ask}? This site knows Anyang's rules only.`, `버릴 물건이 안양에 있나요, 아직 ${request.match(/서울|부산|수원|[가-힣]+(?=에서)/)?.[0] || "다른 도시"}에 있나요? 이 사이트는 안양시 규정만 압니다.`, `¿La cosa está en Anyang o todavía en ${words.town.ask}? Este sitio solo conoce las normas de Anyang.`), SAY.town[lang]);
    else {
      const sure = things.filter((one) => !one.either && !one.vague), open = things.find((one) => one.vague || one.either && !sure.some((other) => one.either.includes(other.id)));
      parts.push(...desk.answered(sure).map((item) => waste(item, lang)));
      if (open) ask("thing", say("guess", lang), open.vague ? [askThing(open.id, lang, open.fee?.lines[0])] : open.either.map((id) => askThing(id, lang)));
      if (!things.length) {
        const found = facts.filter(({ result }) => result?.matches).flatMap(({ result }) => result.matches.slice(0, 2).map((one) => one.id)), missing = facts.find(({ result }) => result?.field === "item");
        if (found.length) ask("thing", say("guess", lang), [...new Set(found)].slice(0, 4).map((id) => askThing(id, lang)));
        else if (missing) parts.push(noEntry(request.toLowerCase().includes(String(missing.result.asked).toLowerCase()) ? missing.result.asked : "", lang));
        else ask("thing", say("thing", lang));
      }
      const beside = otherNamed(request);
      if (beside && !words.town.city && /\b(?:and|or) (?:in )?|이랑|하고|와|과|\by\b/i.test(request) && sure.length && !townFrom(request, beside)) parts.unshift(pick(lang, `This holds for Anyang, not for ${beside}.`, `아래 내용은 안양시 규정이고 ${beside}에는 맞지 않을 수 있습니다.`, `Esto vale para Anyang, no para ${beside}.`));
    }
  }

  // ---- Fixed answers. A fine belongs to its report, and to the person who makes it.
  const topics = [];
  if (fine) {
    const chosen = words.answers.map((text) => Object.values(SAY.fine).map((list) => list.indexOf(text.trim())).find((at) => at >= 0)).findLast((at) => at >= 0);
    const asked = [request, ...words.answers].join("\n"), told = REPORTS.test(asked);
    const events = chosen >= 0 ? [["move", "lease", "other"][chosen]] : [told && MOVES.test(asked) && "move", told && LEASES.test(asked) && "lease", (OUTSIDE.test(asked) || OTHER_THING.test(asked)) && "other"].filter(Boolean);
    const visit = !words.status && /\btourists?\b|관광객|\bturistas?\b/i.test(request);
    if (words.city && events[0] !== "other") parts.push(refusalText(elsewhere(words.city), lang));
    else if (!events.length && (THROWS.test(request) || /\btrash|\bbags?\b|쓰레기|\bbasura/i.test(request))) parts.push(noFacts(lang));
    else if (!events.length || (events.length > 1 && events.includes("other"))) ask("fine", say("fine", lang), SAY.fine[lang]);
    else {
      if (visit && events.includes("move")) topics.push("unregistered");
      else if (events.includes("move")) topics.push(...new Set([...(words.status ? [words.status] : words.people.length ? [] : ["citizen", "foreigner", "overseas"]), ...words.people.map((one) => one.kind)].map((kind) => (kind === "visitor" ? "unregistered" : `fine${kind}`))));
      if (events.includes("move") && !words.status && words.people.length) ask("status", askFor(["status"], lang), SAY.status[lang]);
      if (events.includes("lease")) topics.push("finelease");
      if (events.includes("other")) parts.push(noFacts(lang));
    }
  }
  if (cards) topics.push(...(words.status === "visitor" ? ["unregistered"] : words.status === "citizen" || words.status === "overseas" ? [] : ["papers"]));
  if (stampFee) topics.push("stampfee");
  if (online && !stampFee) topics.push("stamponline");
  if (water) topics.push("water");
  if (bags) {
    const now = townOf(request.replace(/[가-힣]+에서 ?(?:쓰던|사용하던|산|샀던|샀|가져온|구입한)|\b(?:bought|got|used) (?:them )?(?:in|from) \w+|\b\p{Lu}\w+ (?:city )?bags?\b|\bbolsas? de \p{Lu}\w+|\bcompr\w+ en \w+/giu, " ")).city || (words.city && !townOf(request).city ? words.city : "");
    if (now) parts.push(refusalText(elsewhere(now), lang)); else topics.push("oldbags");
  }
  if (topics.length) parts.push(topicsText([...new Set(topics)], lang));

  // ---- Moving and the lease.
  const wrote = writes.some(({ result }) => result?.move && result.checklist) || writes.some(({ result }) => result?.preview);
  if (asksMove || asksLease || (cards && ["citizen", "overseas"].includes(words.status)) || (words.wantsPlan && !writes.length)) {
    looked = true;
    if (words.city) parts.push(refusalText(elsewhere(words.city), lang));
    else {
      const leaseOnly = asksLease && !asksMove && !words.wantsPlan, own = { ...words, leaseOnly }, plan = readPlan();
      const unregistered = words.status === "visitor" && !leaseOnly;
      if (unregistered) parts.push(topicsText(["unregistered"], lang), words.home === "rents" || asksLease ? rules(plan, lang, { ...own, leaseOnly: true }) : "");
      else if (!wrote) parts.push(!leaseOnly && plan.yourCase ? checklist(plan.yourCase, lang, true) : rules(plan, lang, own));
      if (!leaseOnly) parts.push(...words.people.filter((one) => one.kind !== words.status || words.status === null).map((one) => another(one, words, lang)));
      if (!wrote && !unregistered) {
        const missing = leaseOnly ? [!words.signed && "signed"].filter(Boolean) : words.wantsPlan ? missingFor(words) : [!words.dates.length && (words.askDay || BY_WHEN.test(request)) && "moveDay", words.askSigned && asksLease && "signed", !words.status && "status"].filter(Boolean);
        const slot = missing[0];
        if (slot) ask(slot, askFor(missing, lang), slot === "moveDay" || slot === "signed" ? ((slot === "signed" ? words.askSigned : words.askDay) || []).map((day) => SAY[slot](day, lang)) : SAY[slot][lang]);
      }
    }
  }

  // ---- Rides: both stations by name.
  if (ride) {
    looked = true;
    const [from, to] = stationsIn(request);
    if (from) parts.push(route(desk.planRoute(from, to), lang));
    else ask("stations", say("stations", lang) + Object.values(STATIONS).map((one) => (lang === "ko" ? one.ko : one.en)).join(", ") + ".");
  }
  if (words.takesOff && !writes.length) { looked = true; parts.push(say("takeOff", lang)); }
  if (words.clears && !desk.tasks.length && !writes.length) { looked = true; parts.push(checklist(desk.getPlan(), lang)); }
  if (reading) { looked = true; parts.push(checklist(desk.getPlan(), lang)); }

  const other = OUTSIDE.test(request) && !cards && !(fine && !question);
  if (!parts.some(Boolean) && !question) {
    if (SICK.test(request)) return { ...done(true), text: say("sick", lang) };
    if (other) { parts.push(noFacts(lang)); return done(true); }
    if (words.keepList) { parts.push(plainAnswer([{ result: { ok: false, field: "kept" } }], lang)); return done(); }
    if (words.city) { parts.push(refusalText(elsewhere(words.city), lang)); return done(true); }
    parts.push(HELLO.test(request) && request.length < 40 ? say("hello", lang) + about(desk.about(), lang) : say("help", lang));
    return { ...done(), empty: true };
  }
  if (other && !(fine && parts.includes(noFacts(lang)))) parts.push(noFacts(lang, true));
  return done(!looked && !words.wantsPlan && !words.notes.length && !words.clears);
}
const townFrom = (text, name) => new RegExp(`\\b(?:from|left|leaving|desde)\\s+${name}`, "i").test(text);

/** A message in a language the page does not read: the entries the agents looked up, under their English names, and the general rules. No day, no fine, no sure price. */
function foreign(words, facts, writes) {
  const parts = [], city = words.city || words.town.city;
  if (city) parts.push(elsewhere(city).reason);
  else {
    const found = facts.filter(({ result }) => result?.matches).flatMap(({ result }) => (result.every ? result.matches : result.matches.slice(0, 1)));
    const items = found.filter((one, i) => found.findIndex((other) => other.id === one.id && other.fee?.lines[0].en === one.fee?.lines[0].en) === i).map((one) => ({ ...one, fee: one.fee && { ...one.fee, sure: false } }));
    parts.push(plainAnswer(writes, "en"), ...items.map((one) => waste(one, "en")));
    if (!found.length && facts.some(({ result }) => result?.field === "item")) parts.push(noEntry("", "en"));
    if (facts.some(({ result }) => result?.rules || result?.field === "language" || result?.missing)) parts.push(rules(desk.getPlan(), "en", { home: null }), "To work out your own last day, use the form “Moving in?” on this page.");
    if (facts.some(({ result }) => result?.rides)) parts.push(...facts.filter(({ result }) => result?.rides).map(({ result }) => route(result, "en")));
    if (facts.some(({ result }) => result?.field === "text")) parts.push(say("note", "en"));
  }
  const text = parts.filter(Boolean);
  return { text: text.length ? [say("english", "en"), ...text].join("\n\n") : `${say("english", "en")}\n\n${say("help", "en")}`, question: null, fixed: !!city, empty: !text.length };
}
