// Writes the answer to one message from the visitor's own words and the page's own functions. The agents choose the desks
// and carry out the changes. A fee, a day, a fine or an office stands here only when everything it depends on is certain.
// If something is missing or can be read in two ways, the answer ends with one question and its buttons.
import { FEES, ITEMS, PAID, PHONES, SOURCES, STATIONS } from "./data.js";
import { bagPrices, cancelDue, desk, elsewhere, koreanTown, otherNamed, otherTown, strangePlace, townOf, waterTown } from "./desk.js";
import { about, askFor, bagText, byStatus, checklist, dayAgain, feeText, noEntry, noFacts, pick, plainAnswer, refusalText, route, rules, scopeOf, shortScope, stillCounts, topicsText, waste, wasteNotice } from "./plain.js";
import { missingFor, openNotes, readPlan } from "./site-actions.js";
import { ITEMS_ES } from "./spanish.js";
import { besideThings } from "./thing-gate.js";
import { TOWNS } from "./towns.js";
import { certainDay } from "./day-gate.js";
import { doubtful, keyOf, mentions, setAside, withoutWhole } from "./things.js";
import { SAY, daysNamed, stationsIn, statusIn } from "./visitor.js";

// ---- What a message asks for.
const THROWS = /폐기|\bthrow|\bdispos|\bdiscard|\bget rid\b|\bput\b[^.?!]{0,40}\bout\b|\brecycl|\btrash\b|\bwaste\b|\bcollect|\bpick(?:ed)? ?up\b|\btake\b[^.?!]{0,30}\baway\b|\bwhich (?:bin|bag)|\bsort\b|버리|버려|버릴|배출|내놓|내놔|내다|수거|분리|\btoss|\bdump|\btir(?:o|ar|e)|\bdesech|\bdeshac|\brecicl|\bbotar/i;
const PRICES = /비용|(?<![가-힣])값|버리는 ?값|가격|딱지|스티커 ?값|\bhow much\b|\bfees?\b|\bprices?\b|\bcosts?\b|수수료|얼마|요금|\bcu[aá]nto (?:cuesta|vale|es)|\btarifa|\bprecio/i;
const LEASES = /\bleases?\b|전월세|(?:전세|월세) ?(?:계약|신고|미신고)|(?:전세|월세|보증금)[^.?!]{0,30}(?:재계약|갱신|신규|계약했|신고 ?대상)|\b(?:rental|rent|jeonse|wolse) (?:contract|agreement|report)|\brent(?:al)? reporting|\breport (?:my |the |our )?rent\b|(?<!\p{L})(?:declar|registr|firm)(?:ar|o|é|e|as|amos|arlo)?(?!\p{L})[^.?!]{0,25}\balquiler\b|\bcontrato de alquiler|\bdeposit\b|보증금|임대차|전월세 ?신고|계약 ?신고|계약서|확정 ?일[자짜]|\bfixed[- ]date|\bcontrato\b/iu;
const MOVES = /방 ?(?:옮|바꿨|바꾸|바꿔)|집 ?바(?:꿈|뀜)|\bmov(?:e|es|ed|ing)\b|\b(?:change of|changed?) residence\b|\bresidence change\b|\bdomicilio\b|집 ?(?:옮|바꾸|바꿔|바꼈)|\baddress\b|이사|전입|입주|체류지|거소|주소|\bmud(?:o|é|e|a|ar|amos|anza)|\bdirección\b/iu;
const FILES = /\breport|\bhow many days\b|\bcuántos días\b|(?<!\p{L})avis(?:o|ar|e)(?!\p{L})|\bwhere do i go\b|몇 ?일|\bregist(?:er|ration)\b|\bfiled?\b|\bdeadline|\bby when\b|\bwhen\b|\bhow long\b|\bcheck ?list|\bpaperwork|\bplan\b|\bdocuments?\b|신고|기한|언제|며칠|체크리스트|계획|서류|\bdeclar|\bplazo|\bcuándo\b|\blista\b|\btrámites?\b/iu;
const BY_WHEN = /\blast day\b|마감|마지막 ?날|최종일|(?<!\p{L})último día|\bhasta cuándo\b|\bdeadline|\bhow long (?:do|have|can)\b|\bby when\b|\buntil when\b|\bwhen (?:must|do|should|is)\b|\bplan\b|check ?list|언제까지|기한|체크리스트|계획|\bplazo|\bcuándo\b|\blista\b/iu;
const FINES = /처벌|(?:거짓|허위)[^.?!]{0,12}(?:얼마|금액)|\bmultan\b|\bsanci[oó]n|\bfined?s?\b(?! (?:with|by) )|\blate (?:fees?|charges?|penalt)|\bpenalt|과태료|벌금|범칙금|\bmultas?\b/i, NO_FINE = /\b(?:am|is|are|was|be|it['’]s|that['’]s|i['’]m) fine\b|\bfine[.,!]? (?:thanks|thank)/i;
const ONLINE = /컴퓨터|집에서|\bonline\b|\binternet\b|\bwebsite\b|\bgov\.?kr\b|정부24|온라인|인터넷|\ben línea\b/iu, STAMP = /확정 ?일[자짜]|\bfecha cierta\b|\bfixed[- ]date|(?:\b(?:lease|contract|rental)\b[^.?!]*\bstamp\b|\bstamp\b[^.?!]*\b(?:lease|contract|rental)\b|\bsello\b[^.?!]*\b(?:contrato|alquiler|fecha)\b|\bcontrato\b[^.?!]*\bsello\b)/i;
/** Words of the report itself. A fine for "a late lease payment" or "my car's address" is no fine of ours. */
const REPORTS = /\bnotice\b|\bcambio de domicilio|(?:address|residence) (?:change|update)|(?:거소|주소|체류지) ?(?:이전|변경)|(?<!\p{L})avis(?:o|ar|e|é)(?!\p{L})|\breport|\bregist|\bfil(?:e|ed|ing)\b|\bnotif|신고|\bdeclar|\bregistr/iu, OTHER_THING = /\b(?:car|driver|business|company|bank|phone|motorcycle|furniture|elevator|payment|coche|conducir|moto|empresa)\b|자동차|차량|오토바이|강아지|사업자|법인|우편|은행|면허/i;
const CARDS = /\bpassport|\bresidence card|\bARC\b|\balien registration|여권|외국인 ?등록증|\bpasaporte|\btarjeta de residencia/i, BRING = /\bneed|\bbring|\bwithout\b|\bshow\b|\benough\b|필요|가져|있어야|없이|내야|제출|\bnecesit|\bllev|\bsin\b|\bbasta/i;
const WATER = /집 ?수도(?=랑|하고|와|는|도|요|를|\s|$)|수도(?=(?:랑|하고|와|,)? ?(?:가스|전기))|(?:가스|전기)(?:랑|하고|와|,)? ?수도|(?:수도|수돗|물) ?(?:요금|요굼|세|값|료)|수도[^.?!가-힣]{0,2}(?:이사 ?)?(?:정산|검침|끊|이체|자동)|검침|이사수도|\bwater (?:meter )?reading\b|(?:\bpiso\b|\bcasa\b|\bmud|\bdejo\b|\bme voy\b)[^.?!]{0,40}\b(?:el|del) agua\b|\bwater\b[^.?!]{0,30}\b(?:settle\w*|bills?|account)\b|\bwater (?:account|service|phone|number|company)\b|\b(?:gas and water|water and gas)\b|(?:수도|물) ?(?:값|세)|수도 ?(?:정산|비)|(?:pag|liquid)\p{L}*[^.?!]{0,20}\bagua\b|\bagua\b[^.?!]{0,20}\b(?:mudarme|liquid|pag)|\bwater (?:and sewage )?(?:bills?|fees?|charges?|costs?|meter)\b|\b(?:bills?|pay|settle)\b[^.?!]{0,30}\bwater\b(?! bottle)|(?:상하)?수도 ?(?:요금|세|계량)|\b(?:factura|recibo|cuenta)s?\b[^.?!]{0,20}\bagua\b/iu;
const BAGS = /\bbags?\b|봉투|\bbolsas?\b/i, OLD_BAGS = /타 ?(?:시|지역)|(?:예전|이전|옛|전) ?(?:동네|도시|집|에 ?(?:쓰던|살던))|(?:다른|딴) ?(?:시|지역|도시|동네|구|곳|데)|전에 ?(?:살던|쓰던)|\bold (?:bags?|bag stickers?)\b|전입 ?스티커|\b(?:old|other|another|previous|former|last|different) (?:city|town|district|place|address|home|neighbou?rhood)|\b(?:bought|buy|got|used) (?:them )?(?:in|from)\b|\bbags? from\b|\bus(?:e|ing)\b[^.?!]{0,20}\b(?:old|leftover|remaining|previous)\b[^.?!]{0,15}\bbags?\b|(?:쓰던|남은|남았) ?(?:종량제 ?)?봉투|다른 ?(?:시|지역|도시|동네|구|곳)|(?:전|이전|예전)에 ?살던|이사 ?(?:오기 )?전|[가-힣]+에서 ?(?:쓰던|사용하던|산|샀던|가져온|구입한)|\b(?:otra|anterior|antigua) ciudad\b|\bciudad anterior\b|\bbolsas? de (?!basura|pl)\p{Lu}/iu;
const RIDES = /subway|\btrain\b|metro|\bride\b|station|\bline [1-9]|지하철|전철|역에서|역까지|호선|\btren\b|\bestaci[oó]n/i;
const SICK = /\bfever\b|\bpharmac|\bdoctor\b|\bhospital\b|\bclinic\b|\bambulance\b|\bemergency\b|열이 (?:나|있)|소아과|약국|응급|병원|\bfarmacia|\bmédico\b|\bfiebre\b|\burgencias?\b/i;
const HELLO = /^\s*(?:hello|hi|hey|good (?:morning|afternoon|evening)|thanks?|thank you|안녕|감사|고마|고맙|hola|buen[oa]s|gracias)(?!\p{L}{4})/iu;
const LISTS = /(?:남은|내) ?일정|(?:일정|할 ?일)(?:을|를|이)? ?(?:다시 ?)?(?:보여|뭐)|\b(?:check ?list|list)\b|목록|리스트|\blista\b/i;
// Errands people bring to a city office that this site holds nothing about.
const OUTSIDE = /(?:주민 ?센터|행정복지센터|동사무소|구청|시청)[^.?!]{0,6}(?:주소|위치|전화|번호)|확인서|증명서|등본|초본|\b(?:birth|newborn|born|baby|married|cars?|vehicles?|driver licen[cs]e|regist\w* (?:my|our|a|the) (?:\w+ )?(?:baby|son|daughter|child)|marriage|marry|wedding|divorce|death|dead|funeral|passport|visa (?:extension|renewal)|extend my visa|driv(?:er'?s|ing) licen[cs]e|health insurance|pension|tax(?:es)?|school|kindergarten|day ?care|parking|internet (?:line|contract|provider)|bank account|seal certificate|dog|cat (?:regist|licen)|pet registration|job|library)\b|출생|출산|태어|혼인|자동차 ?등록|차량 ?등록|결혼 ?신고|이혼|사망|장례|여권|비자 ?연장|운전면허|건강보험|국민연금|세금|재산세|주민세|학교|유치원|어린이집|주차|누수|체납|가스 ?요금|인감|반려동물 ?등록|도서관|통장 ?개설|\b(?:nacimiento|recién nacid[oa]|beb[eé](?!\p{L})|matrimonio|divorcio|defunción|pasaporte|renovar (?:mi |el )?visado|carné de conducir|seguro (?:médico|de salud)|impuestos?|escuela|colegio|guardería|aparcamiento|biblioteca)\b/iu;
const ASKS_US = /\b(?:can|could|will|would) you\b[^.?!]*\b(?:book|pay|file|submit|apply|order|arrange|call|report|register)\b|\b(?:book|pay|file|submit|arrange|order)\b[^.?!]*\bfor me\b|(?:예약|신청|신고|납부|결제|접수)\s?(?:좀 |대신 )?(?:해\s?(?:줘|주|줄)|대신)|\b(?:puedes|podrías|podéis) [^.?!]*(?:reservar|pagar|pedir|solicitar|declarar)/i;

/** The gas line of a home, not a stove, a heater or a can. */
const GAS = /도시 ?(?:가스|까스)|삼천리|가스(?=[^.?!]{0,14}(?:이사|전출|전입|연결|철거|끊|정산|예약|번호|전화|막|해지|신청|요금|연락|기사))(?!레인지[^.?!]{0,6}버|렌지[^.?!]{0,6}버|오븐|보일러|난로|통|캔|버너)|(?:이사|전출|짐)[^.?!]{0,20}가스(?!오븐|보일러|난로|통|캔|버너)|\bgas (?:company|bill|supplier|line|service|number|phone|meter|account|and water)\b|\b(?:disconnect|connect|settle|call|about|water and|cancel)\b[^.?!]{0,30}\bgas\b(?! (?:stove|can|range|oven|cooker|burner|boiler|heater))|\b(?:llam|cambi|baja|mud|número|compañía|cuenta|factura)\p{L}*[^.?!]{0,40}\bgas\b(?! butano)/iu;
/** The electricity bill of a home, and the bills of a home taken together. */
const POWER = /전깃세|\bpower bills?\b|\b(?:water|gas) and power\b|한전|한국전력|전기(?: ?(?:요금|세|료)|(?=랑|와|하고|,| ?(?:이사|정산|연락|해지|끊|명의|어디|번호)))|\belectric(?:ity)? (?:bill|account|company|meter|and)\b|\b(?:gas|water|close|settle|cancel)\b[^.?!]{0,30}\belectricity\b|\belectricity\b[^.?!]{0,30}\b(?:gas|water|settle|bill|leave|move)\b|\b(?:factura|cuenta|recibo)s? de (?:la )?(?:luz|electricidad)\b|\b(?:luz|electricidad)\b[^.?!]{0,20}\b(?:gas|agua|mud\p{L}*)|\b(?:gas|agua)\b[^.?!]{0,20}\b(?:luz|electricidad)\b/iu;
/** A direct debit or a booking at KEPCO. The settlement on moving day is another matter. */
const POWER_BILL = /(?:한전|한국전력|전기)[^.?!,]{0,8}(?<!(?:랑|하고|와) ?[가-힣 ]{0,8})(?:자동 ?(?:납부|이체)|예약[^.?!]{0,6}(?:취소|변경))|\belectric\w*[^.?!]{0,20}\b(?:autopay|direct debit|automatic payment)\b|\b(?:autopay|direct debit|automatic payment)\b[^.?!]{0,24}\belectric|(?<!\p{L})domicilia\p{L}*[^.?!]{0,24}(?:luz|electricidad)/iu;
const UTILITIES = /공과금|(?:관리비|각종 ?요금)[^.?!]{0,8}정산|\butilit(?:y|ies)\b|\bfacturas? de (?:la|mi) casa\b|\bservicios de (?:la|mi) casa\b|\bbills\b[^.?!]{0,30}\b(?:mov(?:e|ing) out|leav\w+)\b/i;
/** A price or a size of a city bag. */
const BAG_PRICE = /(?:봉투|봉지|종량[제재]|마대|자루)/, SACK = /마대|자루|불연성|매립용|\b(?:non-?|un|in)(?:burnable|combustible|flammable)\b|\bno combustibles?\b|\bsacks?\b/i, BAG_WORDS = /\bsacks?\b|\b(?:trash|garbage|city|waste|rubbish) bags?\b|\bbolsas? (?:de basura|oficial(?:es)?)\b/i, SIZES = /(\d{1,3}(?:\.\d)?) ?(?:리터|리타|ℓ|l\b|liters?|litres?|litros?)/giu;
const BAG_ASK = /얼마|가격|값|비용|(?:몇|제일|가장)[^.?!]{0,8}(?:리터|큰|작은)|크기|종류|있나|없어|있어요|장\b|\bhow much|\bcosts?\b|\bprices?\b|\bsizes?\b|\bcu[aá]nto|\bprecio|\btamaños?/i;
const FOOD_BAG = /음식물?|음쓰|\bfood\b|\bcomida\b|\borgánic/i, PLAIN_BAG = /일반|종량[제재]|쓰레기 ?봉투|\bgeneral\b|\bstandard\b|\btrash\b|\bgarbage\b/i;
/** The kinds and sizes of city bags a text asks for, or null. */
function bagsAsked(given) {
  // "1리터 반" is one and a half.
  const text = given.replace(/(\d) ?(?:리터|리타|ℓ|l) ?반(?=짜리|$|[^가-힣])/giu, "$1.5리터").replace(/(\d) ?½/g, "$1.5");
  const sizes = [...text.matchAll(SIZES)];
  if (!(BAG_PRICE.test(text) || BAG_WORDS.test(text) || (sizes.length && /일반|음식물|음쓰/.test(text))) || !(BAG_ASK.test(text) || sizes.length)) return null;
  const plain = text.replace(/음식물? ?쓰레기 ?봉투/g, "음식물봉투"), food = FOOD_BAG.test(plain), general = PLAIN_BAG.test(plain.replace(/음식물 ?(?:종량[제재] ?)?봉투/g, food ? " " : "$&"));
  // The sack for what does not burn, the bag shops give for reuse and the one of a workshop have rows of their own.
  const own = SACK.test(plain) ? "sack" : /재사용|\breus/i.test(plain) ? "reuse" : /가내 ?공업|공업용|공장|\bworkshop\b/i.test(plain) ? "workshop" : "";
  if (own) return { kinds: [own], sizes: sizes.map((match) => ({ liters: Number(match[1]), kind: own })) };
  const kinds = food && !general ? ["food"] : general && !food ? ["general"] : ["general", "food"];
  // "일반 10리터랑 음식물 3리터": each size belongs to the kind named last before it.
  return { kinds, sizes: sizes.map((match) => { const lead = plain.slice(0, plain.indexOf(match[0]) < 0 ? match.index : plain.indexOf(match[0])), f = Math.max(lead.lastIndexOf("음식"), lead.lastIndexOf("음쓰"), lead.search(/\bfood\b/i)), g = Math.max(lead.lastIndexOf("일반"), lead.lastIndexOf("종량"), lead.search(/\bgeneral\b/i)); return { liters: Number(match[1]), kind: kinds.length === 1 ? kinds[0] : f > g ? "food" : g > f ? "general" : "" }; }) };
}
/** Words around the day a cancellation became final that change nothing about it. */
const CANCEL_WORDS = /^(?:(?:합의 ?)?(?:해제|취소|파기)(?:가|를|는|됐어요|되었어요|됐는데요?|됐고|했어요|했는데|확정|확정됐어요|확정됐는데|신고|신고는|신고를|된|한|일|일은)?|확정(?:됐어요|됐는데요?|됐고|된|일|일은)?|신고한|신고했던|신고된|계약(?:이|을|은)?|became|final|finally|cancel(?:l?ed|lation)?|reported|report|that|had|been|the|anul(?:ó|ado|ación|amos)|definitiv[ao]|declaramos|declarado|fue|se|lo|que)$/iu;
const CANCELLED = /해제|해지|취소|파기|\bcancel|\bterminat|\brescind|(?<!\p{L})anul/iu, SHOP = /상가|점포|가게|사무실|\bshops?\b|\bstore\b|\boffices? (?:lease|space)\b|\bcommercial\b|\bbusiness (?:premises|lease)\b|\blocal(?:es)? comercial|\btienda\b|\boficina\b/i;

/** Names of cards and statuses. They hold "거소", "등록" and "registered" without speaking of a move or a report. */
const CARD_NAMES = /국내 ?거소 ?신고증|거소신고증|국내거소증|거소증|외국인 ?등록증|외국인 ?등록|등록 ?외국인|\bdomestic residence (?:card|report)|\bresidence card|\balien registration(?: card)?|\bregistered foreign\w*(?: resident)?|\bforeign registration card|\bextranjer[oa]s? registrad[oa]s?|\btarjeta de residencia(?: nacional)?|\bregistrad[oa]s?\b/giu;
const MONEY = /얼마|비용|돈|공짜|무료|면제|수수료|요금|내야|내나|\bfree\b|\bexempt|\bwaive|\bpay\b|\bcosts?\b|\bfees?\b|\bhow much\b|\bprice|\bcu[aá]nto|\bcuesta|\bgratis|\bexent|\bpagu?[aeo]|\bcobra/i;
/** Bulky waste as such, with no thing named. */
const BULKY = /이사 ?쓰레기|(?:쓰레기|폐기물) ?스티커|대형 ?(?:폐기물|쓰레기)|폐가구|큰 ?(?:쓰레기|가구)|\bbulky (?:waste|items?|trash|garbage)|\blarge item (?:sticker|waste)|\b(?:residuos|muebles|objetos) (?:voluminosos|grandes)/i;

const T = {
  help: ["I have not looked anything up for that. Ask me how to throw something away in Anyang, how to ride between its subway stations, or what to report when you move in. For anything else, call the city: 031-8045-7000.", "그것에 대해서는 찾아본 것이 없습니다. 안양에서 물건을 버리는 방법, 지하철 이용, 이사할 때 하는 신고를 물어봐 주세요. 다른 문의는 안양시 콜센터 031-8045-7000으로 하세요.", "No he consultado nada sobre eso. Pregúntame cómo tirar algo en Anyang, cómo ir entre sus estaciones de metro o qué declarar al mudarte. Para lo demás, llama a la ciudad: 031-8045-7000."],
  hello: ["Hello! ", "안녕하세요. ", "¡Hola! "],
  sick: [`This site cannot help with illness. In an emergency call ${PHONES.emergency.number}. Pharmacies open at night and on holidays, in Korean: http://www.pharm114.or.kr`, `이 사이트는 진료 안내를 하지 않습니다. 응급이면 ${PHONES.emergency.number}에 전화하세요. 밤이나 휴일에 문을 여는 약국은 http://www.pharm114.or.kr 에서 찾을 수 있습니다.`, `Este sitio no puede ayudar con enfermedades. En una emergencia llama al ${PHONES.emergency.number}. Farmacias abiertas de noche y en festivos, en coreano: http://www.pharm114.or.kr`],
  cannot: ["This site cannot book, pay or file anything for you. Here is how to do it yourself.", "이 사이트는 예약, 수수료 납부, 신고를 대신할 수 없습니다. 직접 하는 방법은 다음과 같습니다.", "Este sitio no puede reservar, pagar ni declarar nada por ti. Así puedes hacerlo tú."],
  thing: ["Which thing do you want to throw away? Name it, such as a sofa or a milk carton.", "무엇을 버리시나요? 소파, 우유팩처럼 물건 이름을 적어 주세요.", "¿Qué quieres tirar? Escribe el nombre, por ejemplo sofá o cartón de leche."],
  guess: ["Which of these do you mean? If it is something else, write its name.", "어느 것을 말씀하시나요? 다른 것이면 이름을 적어 주세요.", "¿A cuál te refieres? Si es otra cosa, escribe su nombre."],
  unknown: ["I cannot tell which entry that is. Write the thing in another word, or ask the city: 031-8045-7000.", "어느 품목인지 알 수 없습니다. 다른 말로 적어 주거나 안양시 031-8045-7000에 물어보세요.", "No sé qué cosa es. Escríbela con otra palabra o pregunta a la ciudad: 031-8045-7000."],
  fine: ["Which report is late? Each has its own fine.", "어느 신고가 늦었나요? 신고마다 과태료가 다릅니다.", "¿Qué declaración llega tarde? Cada una tiene su propia multa."],
  stations: ["Name the station you start from and the one you go to. I know these eight: ", "출발역과 도착역을 적어 주세요. 이 사이트가 아는 역은 여덟 곳입니다: ", "Escribe la estación de salida y la de llegada. Conozco estas ocho: "],
  note: ["I added nothing. Write the note alone, such as: Add call the bank to my list.", "아무것도 추가하지 않았습니다. 넣을 말만 적어 주세요. 예: 은행에 전화하기 추가해 줘.", "No he añadido nada. Escribe solo la nota, por ejemplo: Añade llamar al banco a mi lista."],
  undone: ["Your checklist was not changed. Please ask for that again on its own, or use the form on this page.", "체크리스트는 바뀌지 않았습니다. 그것만 따로 다시 부탁하거나 이 페이지의 양식을 써 주세요.", "Tu lista no ha cambiado. Pídelo otra vez por separado o usa el formulario de esta página."],
  takeOff: ["To take one item off your checklist, press Remove beside it on this page. To mark it done, tick its box.", "체크리스트에서 한 항목을 없애려면 이 페이지에서 그 옆의 ‘지우기’를 누르세요. 끝낸 일은 네모 칸에 표시하세요.", "Para quitar un punto de tu lista, pulsa Quitar a su lado en esta página. Para marcarlo como hecho, usa su casilla."],
  water: ["Is the home you are leaving in Anyang? Water and gas are settled where that home is.", "떠나는 집이 안양에 있나요? 수도와 가스는 그 집이 있는 곳에서 정산합니다.", "¿La casa que dejas está en Anyang? El agua y el gas se liquidan donde está esa casa."],
  english: ["I read English, Korean and Spanish only, so I cannot be sure of your question. These are the checked facts in English."],
};
const say = (key, lang) => T[key][{ en: 0, ko: 1, es: 2 }[lang]] ?? T[key][0];
const nameOf = (id, lang) => { const fee = FEES.find((one) => one.en === id); if (fee) return fee[lang]; const item = ITEMS.find((one) => one.id === id); return lang === "ko" ? item.ko : lang === "es" ? ITEMS_ES[id].name : item.en; };
const askThing = (id, lang, fee = null) => { const name = fee?.[lang] || nameOf(id, lang); return pick(lang, `How do I throw this away: ${name}?`, `${name} 어떻게 버려요?`, `¿Cómo tiro esto: ${name}?`); };

/** The sentences of our own buttons, each with the one thing it stands for. It is known to be whole. */
const BUTTONS = new Map(["en", "ko", "es"].flatMap((lang) => [
  ...ITEMS.map((item) => [askThing(item.id, lang), { id: item.id, said: nameOf(item.id, lang), fee: null, count: null, from: 0, to: 0 }]),
  ...FEES.map((fee) => [askThing(fee.en, lang), { id: ITEMS.find((item) => fee.words.some((word) => item.words.includes(word)))?.id, said: fee[lang], fee: { sure: true, lines: [fee] }, count: null, from: 0, to: 0 }]),
]));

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

/** The rules by status, with the last day of each when the one moving day is certain. */
function sideBySide(words, lang) {
  const plans = words.dates.length ? Object.fromEntries(["foreigner", "overseas", "citizen"].map((status) => [status, desk.previewMove({ moveDate: words.dates[0], status, renting: false, past: words.past })])) : {};
  return byStatus(plans, lang);
}

// ---- "Not that but this", "that one is done": the errand put aside is no part of the question.
const START = "(?<=^|[.,!?\\n]\\s*|(?:(?<!신)고|인데|는데|에요|예요|어요|아요|니다|아니|아뇨|아니요)(?:요)?\\s+)", PIECE = "(?:(?!(?:(?<!신)고|인데|는데|에요|예요|어요|아요|니다)(?:요)?\\s)[^.,!?\\n])*?";
const ASIDE = [
  new RegExp(`${START}${PIECE}(?:은|는|을|를|이|가|도)?\\s*(?:말고|말구|됐고|빼고|제외하고|필요 ?없고|아니고|아니라|관두고)(?:요)?(?=[,\\s])`, "gu"),
  new RegExp(`${START}${PIECE}(?:신고|변경|정산|전입|이전|수도|가스|요금|계약)(?:은|는|을|를|도)?\\s*(?:다 |이미 |벌써 |잘 )*(?:했고|했어요|했습니다|했음|했는데|했으니|함|끝냈고|끝냈어요|끝났고|끝|마쳤고|마쳤어요|마침|완료)(?:요)?(?=[,.\\s])`, "gu"),
  /\bnot (?:about )?(?:the |my |a |an )?[^.,;!?]{2,40}?,? but\b/gi, /\b(?:not|forget|skip|instead of|except) (?:about )?(?:the |my |that )[^.,;!?]{2,40}[,;.]/gi, /\bnever ?mind the \w+/gi, /\bi(?:['’]ve| have)? already (?:reported|registered|filed|paid|settled|did|done)\b[^.,;!?]*[.,;]/gi, /, (?:but )?not (?:about )?(?:the|my) [^.,;!?]{2,40}(?=[.?!]*\s*$)/gi,
  /(?<!\p{L})no (?!me |nos )[^.;!?]{2,60}?(?<!\p{L})sino(?!\p{L})/giu, /(?<!\p{L})(?:no (?:quiero|necesito)|en vez de|olvida)(?!\p{L}) [^.,;!?]{2,50}[,;.]/giu, /(?<!\p{L})ya (?:declaré|registré|pagué|hice)(?!\p{L})[^.,;!?]*[.,;]/giu, /, no (?:la|el|lo de)(?!\p{L}) [^.,;!?]{2,40}(?=[.?!]*\s*$)/giu,
];
/** "가스 말고", "not the gas": put aside, the bare word is the gas errand. */
const BARE_GAS = /가스 ?(?:은|는|이|가)? ?(?:말|아니|빼|됐)|\bgas\b(?! (?:stove|can|range|oven|cooker|burner|boiler|heater))/i;
/** "모터 빼고": a part that was taken out of the thing, not an errand put aside. */
const PART = /(?:부품|모터|기판|냉각기|컴프레서|콤프레샤|문짝|드럼|열교환기|뚜껑|다리|매트리스)\S* (?:빼|제외)/;
/** The errands a text speaks of. */
const errandsIn = (text, spanish, aside = false) => {
  const plain = text.replace(CARD_NAMES, " "), all = new Set();
  if (/전입|이사 ?(?:신고|벌금|과태료)|체류지|거소|주소|\baddress\b|\bmov(?:e|ing) report|\breport[^.?!]{0,20}\bmov|\bthe move\b|\bmudanza\b|\bdirección\b/iu.test(plain)) all.add("move");
  if (LEASES.test(plain)) all.add("lease");
  if (GAS.test(text) || (aside && BARE_GAS.test(text))) all.add("gas"); if (POWER.test(text)) all.add("power"); if (UTILITIES.test(text)) all.add("bills"); if (bagsAsked(text)) all.add("bagprice");
  if (WATER.test(text) || /수도|\bwater\b|\bagua\b/i.test(text)) all.add("water");
  if (STAMP.test(text)) all.add("stamp"); if (BAGS.test(text) && OLD_BAGS.test(text)) all.add("bags");
  for (const { id } of mentions(text, spanish)) { all.add("thing"); all.add(`thing ${id}`); } if (OUTSIDE.test(text) || OTHER_THING.test(plain)) all.add("other");
  return all;
};
/** The request without what the visitor puts aside, when another errand is left in it. */
export function wantedIn(text, spanish = false) {
  let left = text;
  for (const pattern of ASIDE) left = left.replace(pattern, (hit) => {
    if (PART.test(hit)) return hit;
    const gone = errandsIn(hit, spanish, true), rest = errandsIn(left.replace(hit, " "), spanish);
    return gone.size && [...rest].some((one) => !gone.has(one)) ? " " : hit;
  });
  return left;
}
/** An appliance that is no longer whole: outside the free pickup, whatever it is. */
const APART = /분해(?! ?(?:안|하지|없이|금지))|해체|뜯어|(?:부품|모터|기판|냉각기|컴프레서|콤프레샤|문짝|드럼|열교환기)[^.?!]{0,8}(?:빠|없|(?<!안 ?)(?:뺀|빼|뺐|떼|뗐|뗀|팔))|껍데기만|몸통만|\bdismantl|\bdisassembl|\b(?:took|taken|take)\b[^.?!]{0,20}\bapart\b|\bin (?:pieces|parts)\b|\bmissing parts\b|\bdesmont|\bdesarm|\bdespiez|\ben piezas\b/i;
const APPLIANCES = ["large-appliance", "other-appliance", "small-appliance", "tiny-appliance", "tv"];
const PAID_WAY = /유료|돈 ?(?:내고|주고|내서)|\bpaid\b|\bde pago\b/i;
/** Things people ask for that neither the city's pages nor this site's list settle. */
const UNLISTED = /석고 ?보드|(?<![가-힣])(?:시너|신나(?=$|[ ,.?!]|를|랑|하고|통))|\bthinner\b|\bdisolvente\b|벽돌|시멘트|콘크리트|(?<![가-힣])(?:화분 ?)?흙|타일|아크릴 ?판?|대리석(?! ?식탁)|안테나|전기 ?매트 ?코드|\b(?:plasterboard|drywall|bricks?|cement|concrete|tiles?|soil)\b|\b(?:ladrillos?|cemento|azulejos?|baldosas?|escayola)\b|커피 ?(?:찌꺼기|가루|박)|\bcoffee grounds?\b|\bposos de café\b|형광등|전구|\b(?:fluorescent (?:lamp|tube)|light ?bulb)s?\b|\btubos? fluorescentes?\b|\bbombillas?\b/i;
/** The thing named before stays or goes to somebody else. */
const KEPT = /기부|그냥 ?(?:쓸|쓰)|안 ?버(?:릴|려|리)|\b(?:keep|donate|donating)\b|\b(?:donar|me lo quedo)/iu;
/** The day and the hour the bins are emptied, which this site does not hold. */
const COLLECTION_DAY = /언제 ?(?:내놔|내놓|배출)|(?:버리는|내놓는|배출) ?시간|(?:시간|요일|몇 ?시|저녁|아침|밤에|새벽)[^.?!]{0,14}(?:배출|내놓|내놔|버려|버리|돼|되)|(?:배출|내놓|내놔|버리)[^.?!]{0,8}(?:시간|요일|몇 ?시)|\bwhat (?:day|time)\b|\bqué (?:día|hora)\b/i;
const SETTLED_MOVE = /전입(?:신고)?(?:은|는|를|도)? ?(?:이미 |벌써 |다 )?(?:했|해 ?놨|끝|마쳤|말고|빼고|됐|아니|완료)/;
/** A booking, an application or a sticker that exists already and is to be cancelled, moved or paid back. Its office does that, not a new application. */
const BOOKED = /(?:대형 ?폐기물|폐가전|폐기물|수거|배출|출입국|스티커|접수|신청(?:한|했)|(?<!전입 ?)(?<!임대차 ?)예약|방문)[^.?!]{0,20}(?:취소|변경|바꾸|바꿀|미루|환불)|전입 ?신고[^.?!]{0,4}(?:취소|철회|정정)|(?:취소|환불|변경)[^.?!]{0,16}(?:접수|신청) ?(?:함|했)|(?:신청했|접수했|예약했)[^.?!]{0,12}취소|\b(?:cancel|change|move|reschedule|refund)\w*\b[^.?!]{0,40}\b(?:booking|appointment|pick ?up|collection|application|sticker)\b|(?<!\p{L})(?:cancel|cambi|anul|aplaz)\p{L}*[^.?!]{0,30}(?:cita|recogida|reserva|solicitud)/iu, IMMIGRATION = /출입국|외국인|체류|\bimmigration\b|\barc\b|\bresidence card\b|inmigraci/iu;
const CANCELLED_LEASE = /(?:전세|월세|임대차|전월세) ?계약|\blease\b(?! report)|\bcontrato\b/i;
/** The free pickup asked for as such. */
const PICKUP = /폐가전|가전 ?(?:제품 ?)?(?:무상|방문|무료)? ?수거|\bappliance pick ?up/i;
const LEFT_OUT = { power: ["the electricity bill", "전기요금 정산", "la factura de la luz"], bills: ["the last bills of the home", "공과금 정산", "las últimas facturas de la casa"], gas: ["the gas when moving", "이사할 때 도시가스", "el gas al mudarse"], bagprice: ["the price of the bags", "봉투 값", "el precio de las bolsas"], water: ["the water bill", "수도요금 정산", "la factura del agua"], bags: ["the bags of the old town", "전에 살던 곳의 종량제봉투", "las bolsas de la ciudad anterior"], lease: ["the lease report", "임대차신고", "la declaración del contrato"], stamp: ["the fixed-date stamp", "확정일자", "el sello de fecha"], move: ["the report of the move", "이사 신고", "la declaración de la mudanza"], thing: ["the thing to throw away", "버릴 물건", "la cosa para tirar"] };
/** What in an answer shows that an errand was dealt with. */
const DEALT = { power: /KEPCO|한국전력/, bills: /2445[^]*1544-3002|1544-3002[^]*2445/, gas: /1544-3002/, bagprice: /2,100|1,000|50(?:원| won| wones)/, water: /2445/, bags: /5448/, lease: /30일|30 days|30 días|상가나 사무실|shop or an office|local comercial/, leaseshop: /./, stamp: /600(?:원| won| wones)|iros\.go\.kr/, move: /제36조|Article 36|artículo 36|1[45] ?(?:일|days|días)|기한은|by [A-Z][a-z]{2}, |[Ll]ast day|último día|a más tardar/, thing: /key=80|key=2\d{3}|15990903|key=5440|contentsNo|visualNews|flSeq=158|policyNews/ };

/** Matters that look like the report of a move or like bulky waste and are not. They are looked at before the general advice, and take its place. */
const NAMED_MOVE = /이사|전입|체류지|\bmov(?:e|ed|ing)\b|\bmud/iu, LOST = /분실|잃어|도난|재발급|\blost\b|\bstolen\b|\breplace|\bperd(?:í|ido|ida|idas?)(?!\p{L})/iu;
const SPECIAL = [
  ["lostarc", "move", (text) => LOST.test(text) && /외국인 ?등록증|거소증|거소신고증|\b(?:arc|residence card|alien registration card)\b|tarjeta de residencia/iu.test(text) && !NAMED_MOVE.test(text) && !/주소|거소 ?(?:이전|변경)|아니라|아니고|안 ?잃어|\baddress\b|\bnot lost\b|\bdirección\b/iu.test(text)],
  ["lostid", "move", (text) => LOST.test(text) && /주민등록증|(?<![가-힣])민증|\bkorean id\b|\bresident registration card\b|\bdocumento de identidad coreano\b/iu.test(text)],
  ["reregister", "move", (text) => /재등록|말소|거주 ?불명|\bre-?regist(?:er|ration)\b/iu.test(text) && /주민등록|전입|거주 ?불명|재등록|\bresident registration\b/iu.test(text) && !/외국인|등록증|거소|봉투|\b(?:alien|foreign\w*|arc)\b/iu.test(text)],
  ["minor", "move", (text) => /미성년|고등학생|중학생|(?<!\d)1[0-7] ?(?:살|세)(?!대)|\b1[0-7][- ]years?[- ]old\b|\b(?:a|only (?:a|the|my)) minor\b|\bunder 1[89]\b|\bmenor de edad\b/iu.test(text) && NAMED_MOVE.test(text) && /온라인|인터넷|정부24|혼자|만 |\bonline\b|\balone\b|\bonly\b|\ben línea\b|\bsol[oa]\b/iu.test(text) && !/같이|함께|가족|저랑|저와|\bwith (?:me|us)\b|\bfamily\b|\bconmigo\b/iu.test(text)],
  ["proxy", "move", (text) => (/(?:전입 ?신고|이사 ?신고)[^.?!]{0,16}(?:대리|위임|대신 ?(?:(?:해|하|할|가|갈)(?! ?(?:줘|주))|가능|누가))|(?:대리|위임)[^.?!]{0,16}(?:전입 ?신고|이사 ?신고)|(?<!그 ?|그거 ?|이거 ?)대신 ?(?:에 ?)?(?:제|내|우리)? ?(?:전입 ?신고|이사 ?신고)(?:를|도)? ?(?:해|하|할|가능|되|돼|될)/u.test(text) && !/전입 ?신고 ?(?:말고|대신에)|대신 ?(?:좀 )?(?:전입 ?신고 ?)?해 ?(?:줘|주세요|줄래)/u.test(text)) || (/\b(?:someone else|somebody else|another person|by proxy|a proxy|on my behalf)\b/i.test(text) && /\b(?:report|register|file)\b/i.test(text) && /\bmov|\baddress\b/i.test(text)) || (/\b(?:can|could|may|is)\b[^.?!]{0,8}\b(?:my (?!move|address|report)\w+|someone|somebody|anyone|a friend)\b[^.?!]{0,16}\b(?:report|register|file)\b[^.?!]{0,40}\bfor (?:me|us)\b/i.test(text) && /\bmov|\baddress\b/i.test(text)) || (/(?:otra persona|en mi nombre|por poder)/i.test(text) && /declar/i.test(text) && /mudanza/i.test(text))],
  // The first registration after the entry is no report of a move: the page has no rule for it and names 1345.
  ["unregistered", "move", (text) => (/외국인 ?등록(?! ?증)/.test(text) && /입국|처음|최초|첫/.test(text) && !/이사|전입|체류지|주소/.test(text)) || (/\b(?:alien|foreign(?:er)?|foreign resident|arc) registration\b|\bregister as a foreign(?:er| resident)\b/i.test(text) && /\b(?:arriv\w*|entry|enter\w*|first|initial)\b/i.test(text) && !/\bmov|\baddress\b/i.test(text))],
  ["bulkycancel", "waste", (text) => /대형 ?(?:폐기물|쓰레기)|폐기물 ?스티커|대형 ?스티커|\bbulky\b|\bvoluminosos?\b/iu.test(text) && /취소|환불|\bcancel|\brefund|\bcancel\p{L}*|devol/iu.test(text) && !/가전|1599/.test(text)],
  ["bagshop", "waste", (text) => /(?:봉투|불연성 ?마대)[^.?!]{0,10}(?:어디서? ?(?:사|팔|구)|파는 ?(?:곳|데|가게)|판매(?:소|처)|살 ?수 ?있|구입 ?(?:처|장소))|(?:어디서?)[^.?!]{0,8}봉투[^.?!]{0,4}(?:사|팔)|\bwhere\b[^.?!]{0,24}\b(?:buy|sold|sell|get)\b[^.?!]{0,24}\b(?:city|trash|garbage|official|waste) bags?\b|\bdónde\b[^.?!]{0,20}\b(?:compr\p{L}*|venden)\b[^.?!]{0,16}\bbolsas?\b/iu.test(text) && !OLD_BAGS.test(text.replace(/에서/g, ""))],
  ["medicine", "waste", (text) => /폐의약품|의약품|(?<![가-힣])(?:알약|물약|감기약|상비약|약)(?=을|은|이|도|를|들|\s(?! ?(?:\d|[한두세네몇일이삼사오십수반]\S*))|$)|\b(?:medicines?|medications?|pills)\b|\b(?:medicamentos?|medicinas?|pastillas)\b/iu.test(text) && (THROWS.test(text) || /수거함|처리|가져가|\bwhere\b|\bdónde\b/iu.test(text)) && !/농약|모기약|쥐약|살충|냉장고|서랍|\b(?:cabinet|fridge|chest|bottles?)\b/i.test(text)],
  ["movewaste", "waste", (text) => (/이사[^.?!]{0,14}(?:쓰레기|폐기물)|(?:쓰레기|폐기물)[^.?!]{0,10}이사/u.test(text) && !/봉투|스티커|딱지|대형|폐기물 ?신고/.test(text)) || /\bmoving(?:[- ]out)? (?:rubbish|trash|garbage|waste|junk)\b|\b(?:rubbish|trash|garbage|waste|junk) from (?:my|the|our) move\b|\bbasura de (?:la|mi) mudanza\b/iu.test(text)],
];
/** An office, a number, a price or a booking of Anyang. */
const RUBBISH = /\b(?:trash|garbage|rubbish|household waste)\b|쓰레기|종량제|\bbasura\b|垃圾|(?<!\p{L})rác(?!\p{L})/iu, WASTE_PAGES = ["bulky", "sorting", "pickup", "bags", "oldbags", "fees", "fees2", "fees3", "fees4"];
const ANYANG_FACT = /031-\d{3,4}-\d{4}|1544-3002|1599-0903|15990903|anyang\.go\.kr|auc\.or\.kr|\d (?:won|wones)\b|\d원/;

/** A remark the page did not understand dropped the days given before. It asks whether they still hold, and one press puts them back. */
const stillThese = (move, sign, lang) => [
  move && pick(lang, `Is ${SAY.day(move, lang)} still the day you move in?`, `이사하는 날은 그대로 ${SAY.day(move, lang)}인가요?`, `¿Sigue siendo el ${SAY.day(move, lang)} el día de la mudanza?`),
  sign && pick(lang, `Is ${SAY.day(sign, lang)} still the day you signed the lease?`, `계약한 날은 그대로 ${SAY.day(sign, lang)}인가요?`, `¿Sigue siendo el ${SAY.day(sign, lang)} el día de la firma?`),
].filter(Boolean).join(" ");

/** Which year was taken for the signing, and how to change it. */
const assumedYear = ([taken, before], lang) => pick(lang, `You gave no year for the day you signed, so I took ${taken.slice(0, 4)}. If it was ${before.slice(0, 4)}, tell me.`, `계약한 해를 알려 주시지 않아 ${taken.slice(0, 4)}년으로 계산했습니다. ${before.slice(0, 4)}년이면 알려 주세요.`, `No has dicho en qué año firmaste, así que he tomado ${taken.slice(0, 4)}. Si fue en ${before.slice(0, 4)}, dímelo.`);

/** The finished answer: { text, question, fixed, empty }. `fixed`: it needed no lookup and no change, so no agent has to be asked. */
export function compose(given, facts, lang) {
  // An entry of a list that somebody wants gone is dealt with first: what is left of the message is read without it.
  const words = given.unplan ? { ...given, request: given.request.replace(given.unplan, " ").trim(), whole: given.whole.replace(given.unplan, " ").trim(), takesOff: true } : given;
  const parts = [], request = wantedIn(words.request, words.language === "es"), aside = request !== words.request;
  let question = null, looked = false, years = null;
  const ask = (slot, text, options = [], years = null) => { if (question && slot !== question.slot && ["moveDay", "signed", "whichDay", "status"].includes(slot)) parts.push(text); question ??= { slot, text, options, years }; };
  /** A signing day without its year, with the two years it can be. */
  const askYear = () => ask("signed", pick(lang, "In which year did you sign the lease?", "계약서에 서명한 해가 몇 년인가요?", "¿En qué año firmaste el contrato?"), words.askSigned.map((day) => SAY.signed(day, lang)), words.askSigned);
  /** What holds in Anyang says so in its first line. A referral to another town needs no such line, unless something of Anyang stands beside it. */
  const scoped = (text) => (ANYANG_FACT.test(text) ? `${words.scoped ? shortScope(lang) : scopeOf(lang)}\n\n${text}` : text);
  /** Beside an answer about waste, and beside a question for its days: the days without collection. */
  const uncollected = () => { const notice = !words.city && !words.town.city && (RUBBISH.test(words.whole) || WASTE_PAGES.some((id) => parts.some((part) => part?.includes(SOURCES[id].url)))) && wasteNotice(desk.today(), lang); return notice ? `${notice.text}\n${notice.source.url}` : ""; };
  const done = (fixed = false) => ({ text: scoped([...new Set([...parts, uncollected(), question?.text].filter(Boolean))].join("\n\n")), question: question && { slot: question.slot, options: question.options, ...(question.years ? { years: question.years } : null) }, fixed, years });

  const writes = facts.filter(({ status, result }) => ["cancelled", "unknown"].includes(status) || result?.removed || ["declined", "kept"].includes(result?.field) || (result?.checklist && !result.rules));
  if (words.language === "other") return foreign(words, facts, writes);

  if (words.no && !words.wished && !desk.tasks.length && words.prior?.length && /^\s*(?:아니(?:요|오)?|아뇨|no|nope)[\s.!]*$/i.test(words.last) && !facts.some(({ result }) => ["declined", "kept"].includes(result?.field))) { parts.push(say("help", lang)); return done(); }
  if (words.no && !writes.length && !(aside && errandsIn(request).size) && !/[?？]|얼마|어떻게|언제|\b(?:how|when|what|where)\b/i.test(request)) { parts.push(plainAnswer([{ result: { ok: false, field: "kept" } }], lang)); return done(); }
  /** What the message says without the names of cards. */
  const bareRequest = request.replace(CARD_NAMES, " ").replace(/\bmov\w+ (?:it|them)\b/gi, " ");
  // The town comes before every local fact: what holds in Anyang is not said of a home, a thing or a bill elsewhere.
  const homeAway = words.homeTown ? "" : words.city || words.town.city || "";
  const refuseTown = (city) => { const away = elsewhere(words.away && !elsewhere(city).known ? "another city" : city), text = refusalText(away, lang); if (!away.known) ask("town", text, SAY.town[lang]); else if (!parts.includes(text)) parts.push(text); };

  // "구리" is a town and copper, "고양" a town and half a cat: which one, before anything of Anyang is said.
  if (words.town.word && !words.homeTown && !RIDES.test(request) && (errandsIn(request, words.language === "es").size || THROWS.test(request) || PRICES.test(request))) { ask("town", pick(lang, `Is this about Anyang, or about the town ${words.town.ask}? This site knows Anyang's rules only.`, `안양에서 하는 일인가요, ${TOWNS.find((one) => one.slice(0, -1) === words.town.ask)}에서 하는 일인가요? 이 사이트는 안양시 규정만 압니다.`, `¿Es en Anyang o en la ciudad de ${words.town.ask}? Este sitio solo conoce las normas de Anyang.`), SAY.town[lang]); return done(); }

  // Something that looks like a place no list here holds: asked once, before a price, a number or an office of Anyang is named.
  const strange = words.away || words.settled || words.homeTown || words.city || words.town.city || words.town.ask ? "" : strangePlace(words.whole);
  if (strange && !(RIDES.test(request) && !errandsIn(request, words.language === "es").size) && (errandsIn(request, words.language === "es").size || THROWS.test(request) || BULKY.test(request) || PICKUP.test(request) || (MOVES.test(request) && (FILES.test(request) || words.wantsPlan)))) { ask("town", pick(lang, `Is ${strange} in Anyang, or is this about a home or thing in Anyang? This site knows Anyang's rules only. Anywhere else in Korea, ask that town's office or 110.`, `“${strange}”, 안양에 있는 곳인가요? 이 사이트는 안양시 규정만 압니다. 안양이 아니면 그곳 시·군·구청이나 110에 물어보세요.`, `¿${strange} está en Anyang? Este sitio solo conoce las normas de Anyang. En otro lugar de Corea, pregunta en la oficina de esa ciudad o al 110.`), SAY.town[lang]); return done(); }

  const special = SPECIAL.filter(([, , test], i, all) => test(request) && !all.slice(0, i).some((one) => one[2](request))).map(([id, kind]) => ({ id, kind: id === "lostid" && NAMED_MOVE.test(request) ? "also" : kind })), instead = (kind) => special.some((one) => one.kind === kind);
  if (instead("waste") && words.town.city) { refuseTown(words.town.city); return done(); }
  // The number of a supplier is for its bill. An electric mat or a tap that is thrown away has none.
  const scrap = THROWS.test(request) && !/이사|정산|전입|전출|\bmov(?:e|ing)\b|\bsettle|\bmud|(?:요금|세|료)(?!팀)(?:을|를|은|는|이|도|랑)? ?(?:얼마|어디|내|납부|정산)|\bpag|\bpay|\bbills?\b|\bfactura|\bcuenta/i.test(request) && mentions(request, words.language === "es").length >= 0;
  const bills = UTILITIES.test(request), power = bills || (!scrap && POWER.test(request));
  const gas = bills || GAS.test(request) && !/가스[^.?!,랑]{0,8}(?:버리|버려|폐기)/.test(request), bagAsk = bagsAsked(request) || (request.length < 24 && (words.prior || []).slice(-3).some((text) => bagsAsked(text)) && (FOOD_BAG.test(request) || PLAIN_BAG.test(request) || new RegExp(SIZES.source, "iu").test(request)) && !THROWS.test(request) ? bagsAsked(`${FOOD_BAG.test(request) ? "음식물" : PLAIN_BAG.test(request) ? "일반" : (words.prior || []).slice(-3).some((text) => FOOD_BAG.test(text)) ? "음식물" : "일반"} 봉투 ${(request.match(SIZES) || (words.prior || []).findLast((text) => text.match(SIZES))?.match(SIZES) || [""]).join(" ")} 얼마`) : null);
  const cancelled = CANCELLED.test(request) && LEASES.test(request.replace(CARD_NAMES, " ")) && !/수도|이체|\bwater\b|\bagua\b/i.test(request), shop = SHOP.test(request) && (LEASES.test(request.replace(CARD_NAMES, " ")) || /임대차|월세|alquiler/.test(request)) && !/주거|살고|\blive\b|\bvivo\b/i.test(request);
  const fine = FINES.test(request) && !NO_FINE.test(request), cards = !instead("move") && CARDS.test(request) && BRING.test(request) && (MOVES.test(request) || /신고/.test(request)) && !OUTSIDE.test(request.replace(new RegExp(CARDS, "gi"), " "));
  const stamp = STAMP.test(request);
  const water = bills || (!scrap && WATER.test(request)), bags = BAGS.test(request) && !(bagAsk && !OLD_BAGS.test(request)) && (OLD_BAGS.test(request) || (/쓰|쓸|써|사용|\bus[ae]|\busar|\bsirve|\bvale/i.test(request) && !!otherTown(request))), ride = (RIDES.test(request) && !(THROWS.test(request) && stationsIn(request).length < 2 && mentions(request, words.language === "es").length)) || (stationsIn(request).length === 2 && /\bhow\b|\bget\b|\bgo\b|어떻게|가요|가려|\bir\b|\bvoy\b/i.test(request));
  // "Bed?" and then "frame only", or "how much?": the thing is the one before, and a word added to it leaves the row open.
  // An answer to our question can take a thing out of the request: "책상은 됐어".
  const later = words.answers.flatMap((text) => setAside(text, words.language === "es").gone), button = BUTTONS.get(request.trim()), named = button ? [button] : mentions(request, words.language === "es").filter((one) => !later.includes(keyOf(one))), short = request.trim().split(/\s+/).length <= 7 && !/^\s*(?:and|y|what about|how about|그리고|그럼|또)\b|도\s*(?:요)?[?.!]*$/iu.test(request) && !THROWS.test(request) && !LEASES.test(request) && !MOVES.test(request);
  const es = words.language === "es", active = (words.prior || []).slice(-4).reduce((list, text) => {
    // What was named, without what a later message took out of it. A message with a no in it adds to the rest, any other starts anew.
    const own = mentions(text, es), { gone, part } = setAside(text, es), rest = list.filter((one) => ![...gone, ...part].includes(keyOf(one)));
    return !own.length ? rest : gone.length ? [...rest.filter((one) => !own.some((other) => keyOf(other) === keyOf(one))), ...own] : own;
  }, []);
  const earlier = short && !bagAsk ? active : [], same = !named.length && (PRICES.test(request) || /전화|번호|어디|언제|어떻게|신청|\b(?:phone|number|where|when|how)\b|\b(?:teléfono|número|dónde|cuándo|cómo)\b/iu.test(request));
  // What this message rejects is out, and so is what the one before named beside it: "소파 말고 의자요", "forget the desk".
  const aside2 = setAside(request, words.language === "es"), out = [...aside2.gone, ...aside2.part], still = active.filter((one) => !out.includes(keyOf(one)));
  // A thing that this message names takes the place of the one before it. Only a word for a piece of it is read together with it.
  const PIECE = /^(?:frame|marco|유리|서랍|drawer|shelf|cushion|쿠션|방석)$/, anew = named.length > 0 && !named.every((one) => PIECE.test(one.said) || earlier.some((other) => keyOf(other) === keyOf(one)));
  const list0 = !named.length && short && KEPT.test(request) ? [] : anew ? named : named.length && PRICES.test(request) ? named : out.length ? (named.length ? named : still) : !earlier.length || (named.length && named.every((one) => earlier.some((other) => keyOf(other) === keyOf(one)))) ? named : same ? earlier : earlier.map((one) => ({ ...one, either: null, vague: !one.fee, fee: one.fee && doubtful(one.fee.lines[0]) }));
  const list = list0.filter((one) => !(gas && ["gas-appliance", "gas-can"].includes(one.id)) && !(bagAsk && ["food", "plastic-bag", "book"].includes(one.id)) && !(UNLISTED.test(request) && one.id === "food"));
  const booked = !special.length && BOOKED.test(request) && !POWER_BILL.test(request) && (!words.pending || /(?:예약|약속)[^.?!]{0,6}(?:취소|변경|바꾸)|\bcancel\w*[^.?!]{0,24}\bappointment\b|cancel\p{L}*[^.?!]{0,10}cita/iu.test(request)) && !CANCELLED_LEASE.test(request), nothing = (!named.length && active.length > 0 && short && KEPT.test(request)) || (out.length > 0 && !list.length && ![...errandsIn(request, es)].some((one) => !one.startsWith("thing")));
  const bulky = BULKY.test(request) && !list.length && !nothing, whole = PICKUP.test(request) && !list.length && !nothing, things = whole ? [/소형|작은|\bsmall\b/i.test(request) ? { id: "small-appliance", count: Number(/(\d+) ?(?:개|대)/.exec(request)?.[1]) || null, fee: null } : { id: "large-appliance", bulky: true, fee: null }] : bulky ? [{ id: "furniture", bulky: true, fee: null }] : list.filter((one) => !((water || bags) && ["pet-bottle", "plastic-bag"].includes(one.id)) && !(bags && one.id === "book"));
  const dropped = later.length > 0 && !named.length;
  const throws = !booked && !(instead("waste") && (!list.length || special.some((one) => one.id === "medicine"))) && !(dropped && !nothing) && (nothing || !words.unplan && UNLISTED.test(request) || !((gas || power) && !things.length) && !(bagAsk && !things.length) && !ride && (!fine || (things.length > 0 && /폐기|버리|버릴|수수료|\bthrow|\bdispos|\btirar/i.test(request) && errandsIn(request).size > 1)) && !words.takesOff && (!bags || things.length > 0) && !(stamp && !things.length) && (bulky || whole || THROWS.test(request) || (PRICES.test(request) && things.length > 0)) || (things.length > 0 && !words.takesOff && !MOVES.test(request) && !LEASES.test(request) && !ride && !fine && !words.wantsPlan && !bags));
  const online = stamp && ONLINE.test(request);
  const lease = LEASES.test(bareRequest), move = MOVES.test(bareRequest) || (words.request === words.last && !lease && (words.status || words.mixed) && FILES.test(bareRequest) && !OUTSIDE.test(request) && !OTHER_THING.test(request) && Object.keys(statusIn(request)).length > 0), bare = !booked && !gas && !power && !bagAsk && !cancelled && !shop && !throws && !fine && !ride && !water && !bags && !cards;
  // "How much for a sofa and the stamp?": without a thing the money word belongs to the stamp.
  const stampFee = stamp && MONEY.test(request);
  // Water bills, old bags and things to throw away name a move only in passing.
  const asksMove = !instead("move") && !(instead("waste") && !FILES.test(bareRequest)) && move && !booked && !ride && (fine || cards ? BY_WHEN.test(request) && !/^[^.?!]*$/.test(request.trim()) || words.wantsPlan : FILES.test(bareRequest) && (!throws && !water && !gas && !power && !bagAsk && !bags || BY_WHEN.test(request) || /\breport|신고|\bdeclar|paperwork|서류/i.test(bareRequest) && !lease && !(bulky)) || (bare && !OUTSIDE.test(request) && !stampFee && !online)) || (stampFee && /전입/.test(request) && !SETTLED_MOVE.test(request));
  const asksLease = lease && !cancelled && !shop && !fine && !(stampFee && !FILES.test(bareRequest)) && !(online && !stampFee && !/\breport|\bfiled?\b|\bregister|신고|\bdeclar|\bregistrar|landlord|집주인|임대인|casero/i.test(bareRequest)) && !(words.wantsPlan && move);
  const reading = LISTS.test(request) && !words.wantsPlan && !words.notes.length && !words.clears && !words.keepList && /\bwhat|\bshow|\bread|\bsee\b|\bempty\b|비었|뭐|무엇|보여|있어|\bqué\b|\bmuestra/iu.test(request);

  // ---- Something booked already. The office that holds it is named, and no new application is shown.
  if (booked) { looked = true; parts.push(IMMIGRATION.test(request) ? pick(lang, `Call the Immigration Contact Center: ${PHONES.immigration.number}.`, `외국인종합안내센터 ${PHONES.immigration.number}에 물어보세요.`, `Llama al centro de atención de inmigración: ${PHONES.immigration.number}.`) : noFacts(lang)); }
  if (!booked && ASKS_US.test(words.whole)) parts.push(say("cannot", lang));
  // ---- Changes to the list, as the page made them.
  if (writes.length) parts.push(plainAnswer(writes, lang));
  else if (words.noteUnsure) { parts.push(say("note", lang)); looked = true; }
  else if (openWrites(words, facts).length) { parts.push(say("undone", lang)); looked = true; }
  const full = facts.find(({ result }) => result?.ok === false && !result.missing && ["moveDate", "text", "due", "expectedVersion"].includes(result.field));
  if (full && !writes.length && !words.notes.length) parts.push(refusalText(full.result, lang));

  // ---- Things to throw away: the visitor's own words, each with its own row.
  if (throws) {
    looked = !words.town.city;
    if (words.town.city) refuseTown(words.town.city);
    else if (words.town.ask) ask("town", pick(lang, `Is the thing in Anyang, or still in ${words.town.ask}? This site knows Anyang's rules only.`, `버릴 물건이 안양에 있나요, 아직 ${koreanTown(words.town.ask)}에 있나요? 이 사이트는 안양시 규정만 압니다.`, `¿La cosa está en Anyang o todavía en ${words.town.ask}? Este sitio solo conoce las normas de Anyang.`), SAY.town[lang]);
    else {
      // A price or a step needs a whole, ordinary thing: every other word of the message, and of the one that named the thing, is known to change nothing.
      const past = (words.prior || []).slice(-4), from = named.length || whole || bulky ? past.length : past.findLastIndex((text) => mentions(text, es).length), beside = whole || bulky || !things.length || button ? "" : [...(from < 0 ? [] : past.slice(from)), request].map((text) => besideThings(text, things, es, words.homeTown ? strangePlace(text) : "")).reduce((worst, one) => (worst === "damaged" || one === "damaged" ? "damaged" : worst || one), "");
      const apart0 = beside === "damaged" || APART.test(withoutWhole(request)), broken = apart0 ? things.filter((one) => !APPLIANCES.includes(one.id)) : [], guarded = beside === "unknown" && !apart0;
      const sure = guarded ? [] : things.filter((one) => !one.either && !one.vague && !broken.includes(one)), open = guarded ? things[0] : things.find((one) => !apart0 && (one.vague || one.either && !sure.some((other) => one.either.includes(other.id))));
      const apart = apart0 ? things.filter((one) => APPLIANCES.includes(one.id)) : [];
      if (apart.length) parts.push(topicsText(["apart"], lang));
      if (broken.length) parts.push(topicsText(["broken"], lang));
      parts.push(...desk.answered(sure.filter((one) => !apart.includes(one))).map((item) => waste(item, lang)));
      if (PAID_WAY.test(request) && !apart.length) for (const row of PAID) if (sure.some((one) => APPLIANCES.includes(one.id)) && row.words.test(request)) parts.push(`${feeText({ sure: true, lines: [row] }, lang)}\n${SOURCES.fees4.url}`);
      if (open) ask("thing", say("guess", lang), guarded ? [...new Set(things.slice(0, 4).flatMap((one) => (one.either ? one.either.map((id) => askThing(id, lang)) : [askThing(one.id, lang, one.fee?.lines[0] || (lang === "es" ? null : { [lang]: one.said }))])))] : open.vague ? [askThing(open.id, lang, open.fee?.lines[0])] : open.either.map((id) => askThing(id, lang)));
      // "페인트랑 시너", "tiles and a chair": the one without an entry is named beside the one that has one.
      const alone = things.length > 0 && UNLISTED.exec(request);
      if (alone && (/^(?:이?랑|하고|와|과|,| ?(?:and|y|or|o)\b)/i.test(request.slice(alone.index + alone[0].length)) || /(?:랑|하고|와|과|,|\b(?:and|y|or|o)(?: (?:some|a|the|old|unos?|unas?|los|las))*) ?$/i.test(request.slice(0, alone.index)))) parts.push(noEntry(alone[0], lang));
      if (!things.length) {
        const found = UNLISTED.test(request) || COLLECTION_DAY.test(request) ? [] : facts.filter(({ result }) => result?.matches).flatMap(({ result }) => result.matches.slice(0, 2).map((one) => one.id)).filter((id) => id !== "furniture"), missing = facts.find(({ result }) => result?.field === "item");
        if (nothing) { if (aside2.part.length) ask("thing", say("unknown", lang)); else if (!parts.length) ask("thing", say("thing", lang)); }
        else if (found.length) ask("thing", say("guess", lang), [...new Set(found)].slice(0, 4).map((id) => askThing(id, lang)));
        else if (UNLISTED.test(request)) parts.push(noEntry(UNLISTED.exec(request)[0], lang));
        else if (COLLECTION_DAY.test(request)) parts.push(noFacts(lang));
        else if (missing) parts.push(noEntry(request.toLowerCase().includes(String(missing.result.asked).toLowerCase()) ? missing.result.asked : "", lang));
        else if (facts.some(({ result }) => result?.matches)) ask("thing", say("unknown", lang));
        else ask("thing", say("thing", lang));
      }
      const elseTown = otherNamed(request);
      if (elseTown && !words.going && !words.town.city && /\b(?:and|or) (?:in )?|이랑|하고|와|과|\by\b/i.test(request) && sure.length && !townFrom(request, elseTown)) parts.unshift(pick(lang, `This holds for Anyang, not for ${elseTown}.`, `아래 내용은 안양시 규정이고 ${koreanTown(elseTown)}에는 맞지 않을 수 있습니다.`, `Esto vale para Anyang, no para ${elseTown}.`));
    }
  }

  // ---- Fixed answers. A fine belongs to its report, and to the person who makes it.
  const topics = []; let table = false;
  if (fine) {
    const chosen = words.answers.map((text) => Object.values(SAY.fine).map((list) => list.indexOf(text.trim())).find((at) => at >= 0)).findLast((at) => at >= 0);
    const asked = [request, ...words.answers].join("\n"), plainWords = asked.replace(CARD_NAMES, " "), told = REPORTS.test(plainWords) || (MOVES.test(plainWords) && !OTHER_THING.test(plainWords) && !!(words.status || words.mixed));
    const events = chosen >= 0 ? [["move", "lease", "other"][chosen]] : [told && MOVES.test(plainWords) && !(OTHER_THING.test(asked) && !/이사(?:하고)? ?신고|전입|체류지|거소|\bmov|\bmud/i.test(plainWords)) && "move", told && LEASES.test(plainWords) && "lease", (OUTSIDE.test(asked) || OTHER_THING.test(asked)) && "other"].filter(Boolean);
    if (homeAway && events[0] !== "other") refuseTown(homeAway);
    else if (!events.length && (THROWS.test(request) || /\btrash|\bbags?\b|쓰레기|\bbasura/i.test(request))) parts.push(noFacts(lang));
    else if (!events.length || (events.length > 1 && events.includes("other"))) ask("fine", say("fine", lang), SAY.fine[lang]);
    else {
      // One person with one status gets that fine. In every other case the fines stand side by side.
      if (events.includes("move") && words.status && !words.mixed) topics.push(`fine${words.status}`);
      else if (events.includes("move")) table = true;
      if (events.includes("lease")) topics.push("finelease");
      if (events.includes("other")) parts.push(noFacts(lang));
    }
  }
  if (cards && homeAway) refuseTown(homeAway);
  else if (cards && words.mixed) table = !booked;
  else if (cards) topics.push(...(words.status === "citizen" || words.status === "overseas" ? [] : ["papers"]));
  if ((stampFee || (stamp && !online && !asksLease && !words.wantsPlan)) && homeAway) refuseTown(homeAway);
  else if (stampFee || (stamp && !online && !asksLease && !words.wantsPlan)) topics.push("stampfee");
  if (online && !stampFee) topics.push("stamponline");
  if (special.length) { looked = true; if (homeAway && instead("move")) refuseTown(homeAway); else topics.push(...special.map((one) => one.id)); }
  if (gas) {
    const at = words.homeTown ? {} : waterTown(request), city = at.city || (!at.ask && !words.going && words.city && !/anyang|안양/i.test(request) ? words.city : "");
    if (city) refuseTown(city); else if (at.ask) ask("town", say("water", lang), SAY.town[lang]); else topics.push("gas");
  }
  if (bagAsk && !(special.some((one) => one.id === "bagshop") && !PRICES.test(request))) { if (words.town.city) refuseTown(words.town.city); else parts.push(bagText(bagPrices(bagAsk.kinds, bagAsk.sizes), lang)); }
  if (cancelled || shop) { if (homeAway) refuseTown(homeAway); else topics.push(...(cancelled ? ["leasecancel"] : []), ...(shop ? ["leaseshop"] : [])); }
  if (water) {
    const at = words.homeTown ? {} : waterTown(request), city = at.city || (!at.ask && !words.going && Object.keys(at).length === 0 && words.city && !/anyang|안양/i.test(request) ? words.city : "");
    if (city) refuseTown(city); else if (at.ask) ask("town", say("water", lang), SAY.town[lang]); else topics.push("water");
  }
  if (power) topics.push(...(bills || !POWER_BILL.test(request) || /정산|\bsettle/i.test(request) ? ["power"] : []), ...(POWER_BILL.test(request) ? ["powerbill"] : []));
  // "The old flat's water and the new one's": the bill of the new home belongs to the town one moves to.
  if ((water || gas) && words.going && /새 ?집|각각|\bnew (?:home|flat|house|place|apartment)\b|\bcasa nueva\b/i.test(request)) { const next = words.city || otherNamed(request); if (next) refuseTown(next); }
  if (bags) {
    const used = /([가-힣]+?)(?:시)?에서(?:도)?\s*(?:계속 )?(?:쓸|써|쓰(?!던)|사용(?!하던))/.exec(request)?.[1], now = (used && !/안양/.test(used) && otherTown(used)) || (/안양(?:시)? ?(?:종량제 ?|쓰레기 ?)*봉투|\banyang (?:\w+ )?bags?\b|\bbolsas? de (?:basura de )?anyang\b/i.test(request) && otherTown(request)) || townOf(request.replace(/[가-힣]+에서 ?(?:쓰던|사용하던|산|샀던|샀|가져온|구입한)|\b(?:bought|got|used) (?:them )?(?:in|from) \w+|\b\p{Lu}\w+ (?:city )?bags?\b|\bbolsas? de \p{Lu}\w+|\bcompr\w+ en \w+/giu, " ")).city || (words.city && !townOf(request).city ? words.city : "");
    if (now) refuseTown(now); else topics.push("oldbags");
  }
  // What the lease report itself costs stands on no page this site holds.
  let filing = false;
  if (LEASES.test(request) && !stamp && !fine && !cancelled && !shop && /신고 ?(?:하는 ?)?(?:비용|수수료|값|돈)|돈 ?(?:들|내|받)|\b(?:fee|cost|charge)s? (?:of|for|to) (?:the |my |a )?(?:lease report|report)/i.test(request)) filing = true;
  // The hour or the day to put something out is asked beside another thing: this site does not hold it.
  if (parts.length && !parts.includes(noFacts(lang)) && !question && ((COLLECTION_DAY.test(request) && !things.some((one) => one.fee || one.bulky || /appliance|tv|furniture/.test(one.id))) || (bagAsk && /(?:음식물|쓰레기) ?통/.test(request)))) parts.push(noFacts(lang, true));
  if (topics.length) parts.push(topicsText([...new Set(topics)], lang));
  // The 30 days of a cancelled lease run from the day the cancellation is final. One day beside that word is worked out, any other is asked for.
  if (cancelled && topics.includes("leasecancel") && /언제|기한|마감|마지막|계산|며칠|\bwhen\b|\bdeadline\b|\blast day\b|\bcuándo\b|\bplazo\b|último día/iu.test(request)) {
    const near = daysNamed(request, desk.today()).filter(({ tail, lead }) => /^\s*(?:에|날)?\s*(?:합의 ?)?(?:해제|취소|파기)/.test(tail) || /(?:cancel\w*|final|anul\p{L}*|definitiv\p{L}*)[^.?!]{0,25}$/iu.test(lead)), due = near.length === 1 && daysNamed(request, desk.today()).length === 1 && certainDay(request, near[0].date, "cancel", { more: CANCEL_WORDS }) ? cancelDue(near[0].date) : null;
    parts.push(due ? pick(lang, `If the cancellation was final on ${SAY.day(near[0].date, lang)}, the last day is ${SAY.day(due.date, lang)}.`, `해제가 ${SAY.day(near[0].date, lang)}에 확정됐다면 마지막 날은 ${SAY.day(due.date, lang)}입니다.`, `Si la anulación fue definitiva el ${SAY.day(near[0].date, lang)}, el último día es el ${SAY.day(due.date, lang)}.`) : pick(lang, "For the last day, ask again with the day the cancellation became final, such as: The lease we reported was cancelled on December 5. When is the last day to report that?", "마지막 날이 궁금하면 해제가 확정된 날을 넣어 다시 물어봐 주세요. 예: 신고한 전세 계약이 12월 5일에 해제 확정됐어요. 언제까지 신고해요?", "Para saber el último día, pregunta otra vez con el día en que la anulación fue definitiva, por ejemplo: El contrato que declaramos se anuló el 5 de diciembre. ¿Hasta cuándo lo declaro?"));
  }

  // ---- Moving and the lease. Who the rules are for is settled at this one place.
  const wrote = writes.some(({ result }) => result?.move && result.checklist) || writes.some(({ result }) => result?.preview);
  if (asksMove || asksLease || (cards && ["citizen", "overseas"].includes(words.status)) || (words.wantsPlan && !writes.length)) {
    looked = true;
    if (homeAway && !(words.town.city && !words.city && throws)) refuseTown(homeAway);
    else {
      const leaseOnly = asksLease && !asksMove && !words.wantsPlan, own = { ...words, leaseOnly }, plan = readPlan();
      if (!wrote && !leaseOnly && words.dayBefore && (words.mixed || words.status)) parts.push(dayAgain("move", SAY.day(words.dates[0], lang), lang, words.dayPicked, words.mixed ? "" : words.status));
      if (!wrote && words.signedBefore && (asksLease || words.home !== "owns") && plan.leaseCase) parts.push(dayAgain("sign", SAY.day(words.signed, lang), lang, words.signedPicked));
      const mixed = words.mixed && !leaseOnly, lost = mixed && words.status === "visitor";
      if (mixed) { table = true; if (!wrote && (asksLease || (words.wantsPlan && words.home === "rents"))) parts.push(rules(plan, lang, { ...own, leaseOnly: true })); }
      // A plain day and no status: the table shows the last day of each, and the status is asked behind it.
      else if (!wrote && !leaseOnly && !words.wantsPlan && !words.status && words.dates.length && !special.length) { table = true; if (asksLease || words.home === "rents") parts.push(rules(plan, lang, { ...own, leaseOnly: true })); }
      else if (!wrote) parts.push(!leaseOnly && plan.yourCase ? checklist(plan.yourCase, lang, true) : rules(plan, lang, own));
      if (!wrote && !lost) {
        const missing = words.reopened && !words.wantsPlan ? [words.reopened] : words.pending && !words.wantsPlan ? [] : leaseOnly ? [!words.signed && "signed"].filter(Boolean) : words.wantsPlan ? missingFor(words) : [!words.dates.length && (words.askDay || (BY_WHEN.test(request) && !mixed)) && "moveDay", words.askSigned && asksLease && "signed", !words.status && !mixed && "status"].filter(Boolean);
        const slot = missing[0];
        if (words.whichDay) ask("whichDay", pick(lang, `Is ${SAY.day(words.whichDay, lang)} the day you move in, or the day you signed the lease?`, `${SAY.day(words.whichDay, lang)}은 이사하는 날인가요, 계약서에 서명한 날인가요?`, `¿El ${SAY.day(words.whichDay, lang)} es el día en que te mudas o el día en que firmaste el contrato?`), [SAY.moveDay(words.whichDay, lang), SAY.signed(words.whichDay, lang)]);
        else if ((slot === "moveDay" || slot === "signed") && words.still[slot === "signed" ? "sign" : "move"]) { const { move, sign } = words.still, both = slot === "moveDay" && move && sign; ask(slot, stillThese(slot === "moveDay" ? move : "", both || slot === "signed" ? sign : "", lang), [both ? SAY.both(move, sign, lang) : SAY[slot](slot === "signed" ? sign : move, lang)]); }
        else if (slot === "signed" && words.signYear) askYear();
        else if (slot) ask(slot, askFor(missing, lang), slot === "moveDay" || slot === "signed" ? (words.swapped ? [SAY.both(words.swapped.move, words.swapped.sign, lang)] : ((slot === "signed" ? words.askSigned : words.askDay) || []).map((day) => SAY[slot](day, lang))) : SAY[slot][lang]);
      }
    }
  }
  // "Both days are incorrect": the two questions stand open again, one after the other.
  if (words.reopened && !question && !words.wantsPlan) { looked = true; if (words.reopened === "signed" && words.signYear) askYear(); else ask(words.reopened, askFor(words.reopened === "moveDay" ? ["moveDay", "signed"] : ["signed"], lang)); }
  // This year was taken for a signing day that came without one: said where a last day was counted from it.
  if (words.assumed && (writes.some(({ result }) => result?.move?.signed === words.signed) || parts.some((part) => part.includes(SAY.day(words.signed, "en").replace(/^\w+, (\w{3})\w*/, "$1")) || part.includes(words.signed.replace(/^(\d+)-0?(\d+)-0?(\d+)$/, "$1년 $2월 $3일")) || part.includes(SAY.day(words.signed, "es"))))) { years = words.assumed; parts.push(assumedYear(years, lang)); }
  // The two days are said to be exchanged: asked at once, also when nothing else was wanted.
  if (words.swapped && !question && words.newest.move === "?") { looked = true; ask("moveDay", askFor(["moveDay"], lang), [SAY.both(words.swapped.move, words.swapped.sign, lang)]); }
  // A list that was saved from a day the visitor has since disputed says so. It is theirs, and nothing changes it without them.
  for (const [role, dropped, sure] of [["move", words.droppedDay, words.dates.length], ["sign", words.droppedSign, words.signed]]) if (dropped && !sure && desk.move?.doubt?.includes(role) && dropped === (role === "move" ? desk.move.date.date : desk.move.signed) && desk.tasks.some((task) => task.id === (role === "move" ? "plan-report" : "plan-lease-report"))) parts.push(stillCounts(SAY.day(dropped, lang), lang));
  if (table && !booked) parts.unshift(words.pending ? topicsText([words.pending], lang) : sideBySide(words, lang));

  if (filing) parts.push(noFacts(lang, true));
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

  // The "car" of a car seat is no car.
  const beyond = list.filter((one) => one.to > one.from).toReversed().reduce((text, one) => `${text.slice(0, one.from)} ${text.slice(one.to)}`, request);
  const other = OUTSIDE.test(beyond) && !cards && !(fine && !question);
  if (!parts.some(Boolean) && !question) {
    if (SICK.test(request)) return { ...done(true), text: say("sick", lang) };
    if (other) { parts.push(noFacts(lang)); return done(true); }
    if (words.keepList && !/[?？]/.test(request)) { parts.push(plainAnswer([{ result: { ok: false, field: "kept" } }], lang)); return done(); }
    if (words.city) { parts.push(refusalText(elsewhere(words.city), lang)); return done(true); }
    parts.push(HELLO.test(request) && request.length < 40 ? say("hello", lang) + about(desk.about(), lang) : say("help", lang));
    return { ...done(), empty: true };
  }
  if (other && !(fine && parts.includes(noFacts(lang)))) parts.push(noFacts(lang, true));
  // No errand is passed over in silence: what this answer does not touch is named.
  const text = parts.join("\n"), away = /\b110\b|named [A-Z]|이야기를 하셨습니다|has nombrado/.test(text), missed = away || writes.length || words.wantsPlan ? [] : [...errandsIn(request, words.language === "es")].filter((one) => DEALT[one] && !DEALT[one].test(text) && !(scrap && ["power", "water", "gas"].includes(one)) && !(one === "thing" && (dropped || nothing || throws || bagAsk || (!PRICES.test(request) && !THROWS.test(request)))) && !(one === "lease" && !((REPORTS.test(bareRequest) || FILES.test(bareRequest) || fine) && LEASES.test(bareRequest.replace(new RegExp(STAMP, "gi"), " ")))) && !(one === "move" && !(REPORTS.test(bareRequest) || FILES.test(bareRequest))) && !(question && ["town", "fine", "stations"].includes(question.slot)));
  if (missed.length && !/^[^]*031-8045-7000[^]*$/.test(parts.length === 1 && parts[0] === noFacts(lang) ? parts[0] : "")) parts.push(pick(lang, `I have not answered this part: ${missed.map((one) => LEFT_OUT[one][0]).join(", ")}. Please ask it on its own.`, `이 부분에는 답하지 않았습니다: ${missed.map((one) => LEFT_OUT[one][1]).join(", ")}. 그것만 따로 물어봐 주세요.`, `No he respondido a esta parte: ${missed.map((one) => LEFT_OUT[one][2]).join(", ")}. Pregúntalo por separado.`));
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
    const notice = items.length > 0 && wasteNotice(desk.today(), "en"); if (notice) parts.push(`${notice.text}\n${notice.source.url}`);
    if (!found.length && facts.some(({ result }) => result?.field === "item")) parts.push(noEntry("", "en"));
    if (facts.some(({ result }) => result?.rules || result?.field === "language" || result?.missing)) parts.push(rules(desk.getPlan(), "en", { home: null }), "To work out your own last day, use the form “Moving in?” on this page.");
    if (facts.some(({ result }) => result?.rides)) parts.push(...facts.filter(({ result }) => result?.rides).map(({ result }) => route(result, "en")));
    if (facts.some(({ result }) => result?.field === "text")) parts.push(say("note", "en"));
  }
  const text = parts.filter(Boolean);
  const about = text.join("\n\n"), scope = !city && ANYANG_FACT.test(about) ? [words.scoped ? shortScope("en") : scopeOf("en")] : [];
  return { text: text.length ? [...scope, say("english", "en"), ...text].join("\n\n") : `${words.scoped ? shortScope("en") : scopeOf("en")}\n\n${say("english", "en")}\n\n${say("help", "en")}`, question: null, fixed: !!city, empty: !text.length };
}
