// What this site knows. Every entry comes from a page named in SOURCES, read on 22, 24, 25 and 26 December 2026.
// `city` is the source's own Korean wording. `steps` is our English version of it.
// `also` names further pages an entry rests on. Where two official pages differ, the entry says so and gives a number to call.
// `koSteps` keeps close to the source's wording where one quoted line does not hold every step.

export const SOURCES = {
  sorting: { title: "Anyang City: how to put out waste", url: "https://www.anyang.go.kr/main/contents.do?key=806" },
  bulky: { title: "Anyang City: bulky waste", url: "https://www.anyang.go.kr/main/contents.do?key=807" },
  food: { title: "Anyang City: food waste", url: "https://www.anyang.go.kr/main/contents.do?key=804" },
  ewaste: { title: "Anyang City: small appliance and battery collection", url: "https://www.anyang.go.kr/main/contents.do?key=5440" },
  pickup: { title: "E-cycle Governance: free appliance pickup", url: "https://www.15990903.or.kr/portal/cnts/userGuide.do" },
  movein: { title: "Anyang City: moving in", url: "https://www.anyang.go.kr/main/contents.do?key=90" },
  foreigners: { title: "Immigration Act, Article 36", url: "https://www.law.go.kr/법령/출입국관리법/제36조" },
  recycling: { title: "Ministry of Environment: how to sort recyclables (PDF)", url: "https://www.law.go.kr/flDownload.do?flSeq=158093009" },
  clearpet: { title: "Anyang City: clear PET bottles", url: "https://www.anyang.go.kr/main/selectBbsNttView.do?bbsNo=62&key=259&nttNo=263533" },
  fees: { title: "Anyang City: bulky waste prices", url: "https://www.anyang.go.kr/main/contents.do?key=2216" },
  fees2: { title: "Anyang City: bulky waste prices, kitchen", url: "https://www.anyang.go.kr/main/contents.do?key=2218" },
  fees3: { title: "Anyang City: bulky waste prices, other things", url: "https://www.anyang.go.kr/main/contents.do?key=2219" },
  bags: { title: "Anyang Urban Corporation: what goes in which bag, with prices", url: "https://www.auc.or.kr/base/contents/view?contentsNo=343&menuLevel=3&menuNo=33" },
  cartons: { title: "Anyang City: cartons are collected separately", url: "https://www.anyang.go.kr/main/selectBbsNttView.do?bbsNo=62&key=259&nttNo=465646" },
  notlisted: { title: "Anyang Urban Corporation: bulky waste and things not on the list", url: "https://www.auc.or.kr/base/contents/view?contentsNo=344&menuLevel=3&menuNo=34" },
  hangers: { title: "Government briefing: hangers and other things people ask about", url: "https://www.korea.kr/multi/visualNewsView.do?newsId=148921965" },
  fire: { title: "National Fire Agency: butane cans", url: "https://www.korea.kr/news/policyNewsView.do?newsId=148923719" },
  gov24: { title: "Government24: moving-in report", url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=13100000016&CappBizSubType=1" },
  gov24foreign: { title: "Government24: foreigner's change of address", url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=12700000026" },
  gov24overseas: { title: "Government24: moving a domestic residence", url: "https://www.gov.kr/mw/AA020InfoCappView.do?CappBizCD=12700000106" },
  leaseact: { title: "Housing Lease Protection Act, Articles 3 and 3-2", url: "https://www.law.go.kr/법령/주택임대차보호법" },
  stampfee: { title: "Court rule on the lease stamp and its fee", url: "https://www.law.go.kr/법령/주택임대차계약증서의확정일자부여및정보제공에관한규칙" },
  leasereport: { title: "Ministry of Land: lease report", url: "https://rtms.molit.go.kr/main/serviceInfo.do" },
  lastday: { title: "Civil Act, Article 161: a last day on a day off", url: "https://www.law.go.kr/법령/민법/제161조" },
  leaselast: { title: "Bupyeong-gu: lease report, a last day on a day off, and what counts as the report", url: "https://www.icbp.go.kr/main/civil/property/lease.jsp" },
  late: { title: "Ministry of Justice: guide for local offices, page 78 (late reports go to immigration)", url: "https://www.immigration.go.kr/bbs/immigration/47/465762/download.do" },
  latefine: { title: "Easy Law: address report of foreign workers and its fine", url: "https://www.easylaw.go.kr/CSA/template/hwp/csm/2042/4-1-1-1/parsed/content.view.html" },
  registeract: { title: "Resident Registration Act, Article 40", url: "https://www.law.go.kr/법령/주민등록법/제40조" },
  water: { title: "Anyang waterworks: questions and answers", url: "https://waterpay.anyang.go.kr/ncoe/board/boardFAQ.do" },
  leasefine: { title: "Ministry of Land: lease report, amounts and fines", url: "https://rtms.molit.go.kr/main/serviceInfo.do" },
  stampwaiver: { title: "Decree to the Housing Lease Protection Act, Article 7: the stamp's fee can be waived", url: "https://www.law.go.kr/법령/주택임대차보호법시행령/제7조" },
  oldbags: { title: "Anyang City: city bags, sticker for new residents", url: "https://www.anyang.go.kr/main/contents.do?key=4993" },
};

export const PHONES = {
  city: { name: "Anyang City call center", number: "031-8045-7000" },
  pickup: { name: "Free appliance pickup (appliances only, no furniture)", number: "1599-0903" },
  ewaste: { name: "Anyang small appliance and battery collection", number: "031-8045-5755" },
  recycling: { name: "Anyang City recycling team", number: "031-8045-5753" },
  bags: { name: "Anyang Urban Corporation, city bags and sacks", number: "031-389-5291" },
  government: { name: "Government help line for every city", number: "110" },
  water: { name: "Anyang water bill team", number: "031-8045-2445" },
  immigration: { name: "Immigration Contact Center", number: "1345" },
  emergency: { name: "Fire and ambulance", number: "119" },
};

/** How each kind of waste leaves the house. */
export const WAYS = {
  recycle: { en: "Recycle it", ko: "재활용" },
  food: { en: "Food waste", ko: "음식물쓰레기" },
  bag: { en: "Standard city bag", ko: "종량제봉투" },
  sack: { en: "Non-burnable waste sack", ko: "불연성마대" },
  ask: { en: "Ask the city first", ko: "안양시에 먼저 문의" },
  sort: { en: "It depends on the kind", ko: "종류에 따라 다름" },
  bulky: { en: "Bulky waste, needs a label", ko: "대형폐기물" },
  pickup: { en: "Free pickup", ko: "무상방문수거" },
  center: { en: "Free drop-off", ko: "행정복지센터" },
};

const BULKY_STEPS = [
  "Log in on the city's site (통합로그인), apply on its bulky waste page and pay for the item. The price depends on the item and its size, and the price list is linked below. If you cannot log in, call 031-8045-7000.",
  "Print the payment label and stick it on. With no printer, write it on A4 paper: the 12-digit approval number, item and size, amount, and the words 인터넷 신고완료. Stick that sheet on the item.",
  "Apartments and officetels: put it at the complex's bulky waste spot (ask the management office). Houses and villas: put it where you leave your city bags.",
  "Collection runs Tuesday to Friday. Items without a label are not collected.",
];
const BULKY_KO = [
  "안양시 누리집에 통합로그인한 뒤 대형폐기물 페이지에서 신청하고 수수료를 결제하세요. 품목별 수수료표는 아래 링크에 있습니다. 로그인이 안 되면 031-8045-7000에 물어보세요.",
  "납부필증을 프린트해서 붙이세요. 프린터가 없으면 A4용지에 승인번호 12자리, 품목과 규격, 금액, “인터넷 신고완료”를 직접 써서 붙이세요.",
  "아파트와 오피스텔은 지정된 배출장소에 내놓으세요(관리사무소 문의). 빌라와 단독주택은 종량제봉투 배출 장소에 내놓으세요.",
  "수거일은 화요일부터 금요일까지입니다. 납부필증이 없으면 수거하지 않습니다.",
];
const HOURS = "Monday to Friday 08:00 to 18:00, closed 12:00 to 13:00, on public holidays and on May 1";
const HOURS_KO = "월요일부터 금요일 08:00~18:00이고 12:00~13:00, 공휴일, 대체공휴일, 5월 1일은 쉽니다";
const HOME = "The crew comes into your home, so someone has to be there. Collection days depend on the area.";
const HOME_KO = "집 안에서 수거할 때는 사람이 있어야 합니다. 수거 요일은 지역마다 다릅니다.";
const WHOLE_KO = "분해되거나 절단된 가전, 가스나 기름을 쓰는 제품은 무상 방문 수거를 하지 않습니다.";
const INK_KO = "프린터와 복사기는 잉크와 토너를 미리 빼서 새지 않게 밀봉하세요.";
const INK = "Take ink and toner out of a printer or copier first and seal them.";
const WHOLE = "Appliances that are broken into parts are not collected, and neither is anything that runs on gas or oil.";
const BULKY_CITY = "대형생활폐기물 신청 후 폐기물품에 납부필증을 필히 부착하여 배출해주시기 바랍니다.";

export const ITEMS = [
  { id: "pet-bottle", en: "Clear plastic drink bottle", ko: "투명 페트병", way: "recycle", source: "clearpet", also: ["recycling", "sorting"],
    words: ["pet", "bottle", "plastic bottle", "water bottle", "clear bottle", "페트", "페트병", "생수병", "플라스틱병"],
    steps: ["Empty it, and rinse it if it held a sweet drink.", "Take the label off.", "Press it flat and put the cap back on.", "Put it in the bin or bag for clear PET bottles (투명 페트병), apart from other plastic."],
    not: "Coloured bottles and other plastic containers do not go in with the clear ones.",
    tip: "The city's older sorting table says to take the cap off. The ministry's guide says to close the bottle after pressing it. If your building asks for something else, call the city's recycling team: 031-8045-5753.",
    koSteps: ["내용물을 비우고, 단 음료였다면 물로 헹구세요.", "라벨을 떼세요.", "눌러서 뚜껑을 닫으세요. 안양시의 분리배출 표에는 뚜껑을 제거하라고 되어 있고 환경부 지침에는 닫으라고 되어 있습니다. 헷갈리면 안양시 재활용 담당 031-8045-5753에 물어보세요.", "다른 플라스틱과 섞지 말고 투명 페트병 수거함이나 봉투에 따로 내놓으세요."],
    city: "내용물을 깨끗이 비우고 부착상표(라벨) 등을 제거한 후 가능한 압착하여 배출" },
  { id: "plastic-container", en: "Plastic container or coloured bottle", ko: "플라스틱 용기", way: "recycle", source: "sorting", also: ["recycling"],
    words: ["plastic", "container", "tub", "tupperware", "shampoo", "shampoo bottle", "detergent bottle", "lotion bottle", "coloured bottle", "colored bottle", "플라스틱", "용기", "샴푸통", "유색페트병", "유색병"],
    steps: ["Empty it and rinse it.", "Take off labels, and a pump with a metal spring in it.", "Press it flat if you can."],
    not: "Ashtrays, tableware, ceramics and toys do not count as recyclable plastic.",
    koSteps: ["내용물을 비우고 물로 헹구세요.", "라벨과, 안에 철제 스프링이 든 펌프를 떼세요.", "가능하면 눌러서 부피를 줄이세요.", "재떨이, 식기, 도자기, 장난감은 플라스틱으로 재활용되지 않습니다."],
    city: "가능하면 압착하여 부피 축소" },
  { id: "can", en: "Drink or food can", ko: "캔", way: "recycle", source: "sorting",
    words: ["can", "tin", "aluminium", "aluminum", "beer can", "캔", "알루미늄", "통조림"],
    steps: ["Empty it and rinse it once.", "Take off any plastic lid.", "Press it flat and put it out in a bag."],
    koSteps: ["내용물을 비우고 물로 한 번 헹구세요.", "플라스틱 뚜껑은 떼세요.", "눌러서 봉투에 넣어 내놓으세요."],
    city: "내용물을 비우고 물로 한번 헹군 후 압착" },
  { id: "gas-can", en: "Gas canister or spray can", ko: "부탄가스·스프레이 캔", way: "recycle", source: "recycling", also: ["fire", "sorting"],
    words: ["gas", "butane", "spray", "spray can", "gas can", "aerosol", "insecticide", "부탄가스", "부탄", "스프레이", "살충제"],
    steps: ["Do not make a hole: a can with gas left in it can explode. The city's page still says to make one, the fire service warns against it.", "Outdoors, away from flames, press the nozzle until nothing comes out.", "Put the empty can out with cans and metal.", "If a can is still part full and will not empty, do not put it out with cans. Ask the city's recycling team first: 031-8045-5753."],
    koSteps: ["구멍을 뚫지 마세요. 가스가 남은 캔은 폭발할 수 있습니다. 안양시 안내에는 아직 구멍을 뚫으라고 되어 있지만 소방청은 위험을 경고합니다.", "불씨가 없는 바깥에서 노즐을 눌러 아무것도 나오지 않을 때까지 비우세요.", "다 비운 캔은 캔류로 내놓으세요.", "내용물이 남아 비워지지 않으면 캔류로 내놓지 말고 안양시 재활용 담당 031-8045-5753에 먼저 물어보세요."],
    city: "가스용기는 가급적 통풍이 잘되는 장소에서 노즐을 누르는 등 내용물을 완전히 제거한 후 배출" },
  { id: "scrap-metal", en: "Scrap metal", ko: "고철", way: "recycle", source: "sorting",
    words: ["metal", "nail", "wire", "tool", "pan", "pot", "steel", "metal chopsticks", "steel chopsticks", "metal spoon", "spoon", "fork", "cutlery", "쇠젓가락", "숟가락", "포크", "고철", "철사", "못", "냄비", "프라이팬", "전선"],
    steps: ["Keep other materials out.", "Put it in a bag or tie it with string."],
    koSteps: ["다른 재질이 섞이지 않게 하세요.", "봉투에 넣거나 끈으로 묶어 내놓으세요."],
    city: "이물질이 섞이지 않도록 한 후 봉투에 넣거나 끈으로 묶어서 배출" },
  { id: "glass-bottle", en: "Glass bottle", ko: "유리병", way: "recycle", source: "sorting", also: ["recycling"],
    words: ["glass", "glass bottle", "jar", "soju", "beer bottle", "wine", "wine bottle", "soju bottle", "glass jar", "병", "유리병", "소주병", "맥주병", "유리"],
    steps: ["Take the cap off.", "Empty it and rinse it. Keep cigarette ends out."],
    not: "Broken glass, drinking glasses, heat-proof glass, window glass and ceramics do not go in with bottles.",
    tip: "Beer and soju bottles that carry a deposit mark can be taken back to a shop for the deposit.",
    koSteps: ["병뚜껑을 떼세요.", "내용물을 비우고 물로 헹구세요. 담배꽁초는 넣지 마세요.", "보증금 표시가 있는 소주병과 맥주병은 가게에 돌려주면 보증금을 받습니다.", "깨진 유리는 유리병과 함께 내놓지 마세요."],
    city: "병뚜껑을 제거 후 내용물을 비우고 물로 헹구어 배출" },
  { id: "broken-glass", en: "Broken glass, drinking glass or ceramics", ko: "깨진 유리·도자기", way: "sack", source: "bags", also: ["recycling", "fees3"],
    words: ["broken glass", "glass shards", "shattered glass", "broken bottle", "broken glass bottle", "broken cup", "drinking glass", "wine glass", "ceramic", "ceramics", "pottery", "mug", "ceramic plate", "깨진유리", "깨진병", "깨진컵", "유리컵", "유리조각", "유리", "도자기", "머그컵"],
    steps: ["Never put it with glass bottles.", "Wrap the pieces in newspaper so that nobody gets cut.", "Put them in the city's non-burnable waste sack (불연성마대), not in the standard city bag. It holds 20 L and costs 1,000 won at the shops that sell city bags.", "Table glass, or broken glass too big for the sack, is bulky waste with a paid label: 3,000 won on the city's price list."],
    tip: "The ministry's national guide names the standard bag. Anyang has this sack for glass and ceramics. To find a shop that has it, or to ask where to leave it, call the Anyang Urban Corporation: 031-389-5291.",
    koSteps: ["유리병과 함께 내놓지 마세요.", "다치지 않게 신문지 등에 싸세요.", "종량제봉투가 아니라 불연성마대에 넣으세요. 20L 한 장에 1,000원이고 종량제봉투 판매소에서 팝니다.", "식탁유리나 마대에 들어가지 않는 큰 깨진 유리는 대형폐기물입니다. 안양시 수수료는 3,000원이고 납부필증을 붙여야 합니다.", "환경부 전국 지침에는 종량제봉투로 되어 있지만 안양시에는 불연성마대가 따로 있습니다. 파는 곳이나 내놓는 곳은 안양도시공사 031-389-5291에 물어보세요."],
    city: "불연성마대: 깨진 유리, 도자기, 연탄재 등 가정 내에서 발생하는 불연성 폐기물 배출" },
  { id: "pesticide", en: "Farm or garden pesticide bottle", ko: "농약병", way: "recycle", source: "sorting", also: ["recycling"],
    words: ["pesticide", "pesticide bottle", "herbicide", "weed killer", "weedkiller", "농약", "농약병"],
    steps: ["Use it up, then rinse the bottle with water.", "Put it out on its own. Never mix it with drink bottles."],
    tip: "Pesticide left in the bottle, or not sure where to leave it: ask the city's recycling team, 031-8045-5753.",
    koSteps: ["남김없이 쓴 뒤 물로 헹구세요.", "음료수병 등과 섞이지 않게 따로 내놓으세요.", "농약이 남았거나 내놓을 곳을 모르면 안양시 재활용 담당 031-8045-5753에 물어보세요."],
    city: "물로 헹군 후 음료수병 등과 섞이지 않도록 별도 배출" },
  { id: "newspaper", en: "Newspaper", ko: "신문지", way: "recycle", source: "sorting",
    words: ["newspaper", "paper", "flyer", "신문", "신문지", "종이", "전단지"],
    steps: ["Keep it dry.", "Stack it flat and tie it."],
    not: "Plastic-coated flyers and wet paper are not recyclable.",
    koSteps: ["물에 젖지 않게 하세요.", "반듯하게 펴서 쌓아 묶으세요.", "비닐 코팅된 전단지와 젖은 종이는 재활용되지 않습니다."],
    city: "반듯하게 펴서 차곡차곡 쌓아서 묶음" },
  { id: "book", en: "Book or notebook", ko: "책자·노트", way: "recycle", source: "sorting",
    words: ["book", "notebook", "magazine", "calendar", "paper bag", "책", "노트", "공책", "잡지", "달력", "쇼핑백"],
    steps: ["Remove plastic-coated covers and metal springs."],
    koSteps: ["비닐 코팅된 표지와 스프링을 떼고 내놓으세요."],
    city: "비닐 코팅지, 공책의 스프링 등은 제거함" },
  { id: "milk-carton", en: "Milk, juice or soy milk carton", ko: "종이팩", way: "recycle", source: "cartons",
    words: ["milk", "carton", "juice box", "tetra pak", "우유팩", "우유갑", "종이팩", "멸균팩", "두유팩"],
    steps: ["Empty it, rinse it and press it flat. You need not dry it or cut it open.", "Keep cartons apart from other paper. Fresh milk cartons and silver-lined ones may go together.", "Apartment complexes and other buildings with a caretaker: put it in the carton box or clear bag in the recycling area.", "Houses and small multi-family buildings: take it to your neighborhood community center (행정복지센터). For 1 kg of cartons you get a roll of toilet paper or a 10 L city bag."],
    tip: "The city asks for this now, and it is compulsory from January 1, 2027. Questions: 031-8045-5755.",
    koSteps: ["내용물을 비우고 헹군 뒤 눌러서 납작하게 하세요. 말리거나 펼치지 않아도 됩니다.", "다른 종이와 섞지 마세요. 일반팩과 멸균팩은 함께 내놓아도 됩니다.", "관리인이 있는 공동주택과 집합건물은 분리배출장의 종이팩 전용 수거함이나 투명 봉투에 넣으세요.", "단독주택과 다세대주택은 행정복지센터에 내세요. 종이팩 1kg을 휴지 1롤이나 10L 종량제봉투로 바꿔 줍니다.", "2027년 1월 1일부터 의무입니다. 문의는 031-8045-5755입니다."],
    city: "종이팩 분리배출제 시행 (`27. 1. 1. 의무화): 내용물을 헹군 후 압착하여 배출" },
  { id: "paper-cup", en: "Paper cup", ko: "종이컵", way: "recycle", source: "sorting",
    words: ["paper cup", "coffee cup", "종이컵"],
    steps: ["Empty it and rinse it once.", "Flatten the cups, then bag or tie them together."],
    koSteps: ["내용물을 비우고 물로 한 번 헹구세요.", "눌러서 봉투에 넣거나 한데 묶으세요."],
    city: "내용물을 비우고 물로 한번 헹군 후 압착하여 봉투에 넣거나 한데 묶음" },
  { id: "cardboard", en: "Cardboard box", ko: "상자", way: "recycle", source: "sorting",
    words: ["cardboard", "box", "parcel", "delivery box", "package", "상자", "박스", "택배", "골판지"],
    steps: ["Take off the tape, staples and any plastic coating.", "Flatten the boxes and tie them together."],
    koSteps: ["테이프, 철핀, 비닐 코팅된 부분을 떼세요.", "눌러서 접은 뒤 함께 묶으세요."],
    city: "상자에 붙어 있는 테이프, 철핀을 제거 후 압착하여 운반이 용이하도록 묶음" },
  { id: "styrofoam", en: "Styrofoam", ko: "스티로폼", way: "recycle", source: "sorting",
    words: ["styrofoam", "foam", "polystyrene", "ice box", "스티로폼", "아이스박스"],
    steps: ["Remove labels and anything stuck to it.", "Put it in a bag or tie it."],
    not: "Building insulation and pressed foam such as instant noodle cups are not recyclable.",
    koSteps: ["부착표와 이물질을 떼세요.", "봉투에 담거나 묶어서 내놓으세요.", "건축용 단열재와 컵라면 용기처럼 압축된 스티로폼은 재활용되지 않습니다."],
    city: "이물질 및 부착표 등을 제거한 후 봉투에 담거나 묶어서 배출" },
  { id: "clothes", en: "Clothes", ko: "의류", way: "recycle", source: "sorting",
    words: ["clothes", "clothing", "shirt", "coat", "jeans", "jacket", "옷", "의류", "겉옷", "외투"],
    steps: ["Wash them.", "Tie them together and bag them so they stay dry."],
    koSteps: ["깨끗이 세탁하세요.", "가지런히 묶어 물에 젖지 않게 봉투에 담아 내놓으세요."],
    city: "깨끗이 세탁한 후 가지런히 묶어 봉투 등에 담아서 물에 젖지 않도록 배출" },
  { id: "plastic-bag", en: "Plastic bag or snack wrapper", ko: "비닐봉지·과자봉지", way: "recycle", source: "sorting",
    words: ["plastic bag", "wrapper", "vinyl", "film", "ramen packet", "snack", "비닐", "비닐봉지", "과자봉지", "라면봉지", "봉지"],
    steps: ["Empty it completely.", "Houses: put wrappers with a recycling mark and plain bags out separately, tied or in a clear bag. Apartments: wrappers go in the net marked for them."],
    not: "Dirty plastic and dry-cleaning covers are not recyclable.",
    koSteps: ["내용물을 깨끗이 비우세요.", "단독주택은 재활용 표시가 있는 봉지류와 일반 비닐을 따로 묶거나 투명 봉투에 넣어 내놓으세요. 공동주택은 봉지류를 봉지류 칸(그물망)에 넣으세요.", "이물질이 묻은 비닐과 세탁소 비닐은 재활용되지 않습니다."],
    city: "내용물은 깨끗이 비우고 배출" },
  { id: "food", en: "Food waste", ko: "음식물쓰레기", way: "food", source: "food",
    words: ["food", "leftovers", "vegetable", "fruit", "kimchi", "peel", "음식물", "음식물쓰레기", "음식", "채소", "과일", "김치"],
    steps: ["Drain as much water as you can. Rinse salty food such as kimchi first.", "Apartments: use the RFID food waste bin, or a food waste bag in the bin. Houses: put the bag in the food waste bin or at your door."],
    not: "Bones, shells, eggshells, fruit stones and tea bags are not food waste. They go in the standard city bag.",
    koSteps: ["물기를 최대한 빼세요. 김치처럼 짠 음식은 먼저 물에 헹구세요.", "공동주택은 RFID 종량기에 버리거나, 음식물 봉투에 넣어 전용수거 용기에 버리세요. 단독주택은 봉투에 넣어 전용수거 용기나 문 앞에 내놓으세요."],
    city: "음식물쓰레기는 최대한 수분을 제거한 후 분리배출" },
  { id: "bones", en: "Bones, shells, eggshells, tea bags", ko: "뼈·조개껍데기·계란껍질", way: "bag", source: "food",
    words: ["bone", "bones", "chicken bones", "shell", "shells", "eggshell", "clam", "tea bag", "nutshell", "seed", "toothpick", "뼈", "조개", "껍데기", "계란껍질", "달걀껍질", "티백", "이쑤시개"],
    steps: ["Put it in the standard city bag (종량제봉투), not with food waste."],
    koSteps: ["음식물쓰레기가 아닙니다. 종량제봉투에 넣으세요."],
    city: "음식물쓰레기가 아닌 것 : 일반종량제봉투에 담아 분리 배출" },
  { id: "chopsticks", en: "Chopsticks", ko: "젓가락", way: "sort", source: "food", also: ["sorting"],
    words: ["chopsticks", "chopstick", "wooden chopsticks", "disposable chopsticks", "젓가락", "나무젓가락"],
    steps: ["Wooden ones go in the standard city bag (종량제봉투).", "Metal ones are scrap metal: put them out for recycling, in a bag or tied with string."],
    koSteps: ["나무젓가락은 종량제봉투에 넣으세요.", "쇠젓가락은 고철입니다. 봉투에 넣거나 끈으로 묶어 재활용으로 내놓으세요."],
    city: "나무젓가락, 병뚜껑, 이쑤시개, 비닐, 종이 등 가축이 먹을 수 없는 것은 일반 종량제봉투에 담아 배출" },
  { id: "hanger", en: "Clothes hanger", ko: "옷걸이", way: "sort", source: "sorting", also: ["hangers"],
    words: ["hanger", "clothes hanger", "coat hanger", "plastic hanger", "wire hanger", "metal hanger", "wooden hanger", "철제옷걸이", "플라스틱옷걸이", "옷걸이"],
    steps: ["Disposable hangers, such as the thin wire ones from a dry cleaner, go in the standard city bag (종량제봉투). You can also ask the dry cleaner to take them back.", "A solid hanger made to be used again, all of metal, is scrap metal: put it out for recycling, in a bag or tied with string.", "A hanger made of one plastic only goes with plastic recycling.", "Mixed materials: take them apart and sort each part. If you cannot, use the standard city bag."],
    tip: "A standing coat rack is bulky waste and needs a label.",
    koSteps: ["세탁소에서 주는 얇은 철사 옷걸이 같은 1회용 옷걸이는 종량제봉투에 넣으세요. 세탁소에 물어보고 돌려줘도 됩니다.", "계속 쓰도록 만든, 전체가 쇠로 된 옷걸이는 고철입니다. 봉투에 넣거나 끈으로 묶어 재활용으로 내놓으세요.", "한 가지 플라스틱으로만 된 옷걸이는 플라스틱으로 내놓으세요.", "여러 재질이 섞였으면 재질별로 나누세요. 나누기 어려우면 종량제봉투에 넣으세요.", "세워 두는 옷걸이(행거)는 대형폐기물이고 납부필증을 붙여야 합니다."],
    city: "이불, 쿠션, 방석, 스펀지, 1회용 옷걸이 등은 ⇒ 종량제봉투에 배출" },
  { id: "bedding", en: "Bedding, cushion or sponge", ko: "이불·쿠션·방석", way: "bag", source: "sorting", also: ["fees3"],
    words: ["bedding", "blanket", "duvet", "quilt", "cushion", "pillow", "sponge", "이불", "쿠션", "방석", "베개", "스펀지"],
    steps: ["Put it in the standard city bag (종량제봉투)."],
    tip: "A duvet too big for a bag: the city's price list also has bedding as bulky waste with a paid label.",
    koSteps: ["종량제봉투에 넣어 내놓으세요.", "봉투에 들어가지 않는 이불은 대형폐기물로 신청할 수 있습니다. 안양시 수수료표에 이불류가 있습니다."],
    city: "이불, 쿠션, 방석, 스펀지, 1회용 옷걸이 등은 ⇒ 종량제봉투에 배출" },
  { id: "furniture", en: "Furniture", ko: "가구", way: "bulky", source: "bulky", also: ["fees"],
    words: ["furniture", "sofa", "couch", "bed", "mattress", "desk", "chair", "table", "wardrobe", "shelf", "bookcase", "drawer", "bed frame", "bed with mattress", "crib", "crib with mattress", "baby bed", "crib mattress", "baby mattress", "stone bed", "stone sofa", "computer desk", "conference table", "meeting table", "회의테이블", "회의용테이블", "회의책상", "아기침대", "아기침대매트리스", "돌침대", "돌소파", "침대틀", "침대프레임", "컴퓨터책상", "회의용책상", "dressing table", "vanity table", "vanity", "shoe cabinet", "shoe rack", "화장대", "신발장", "child desk set", "kids desk set", "유아용책상세트", "유아용책상셋트", "가구", "소파", "침대", "매트리스", "책상", "의자", "식탁", "옷장", "장롱", "책장", "서랍장"],
    steps: BULKY_STEPS, koSteps: BULKY_KO, not: "The free pickup line, 1599-0903, takes appliances only. It does not take furniture.", city: BULKY_CITY },
  { id: "mirror", en: "Mirror, frame, carpet or wood", ko: "거울·액자·카펫·목재", way: "bulky", source: "bulky", also: ["sorting", "fees3"],
    words: ["mirror", "frame", "carpet", "rug", "wood", "glass table top", "table glass", "baby walker", "거울", "액자", "카펫", "목재", "나무", "식탁유리", "책상유리", "판유리", "보행기"],
    steps: BULKY_STEPS, koSteps: BULKY_KO, city: "거울, 식탁유리, 액자, 카펫, 목재, 보행기 등은 ⇒ 대형폐기물 스티커를 구입하여 부착 배출" },
  { id: "other-bulky", en: "Piano, bicycle, tire, suitcase or other large thing", ko: "피아노·자전거·타이어·여행가방", way: "bulky", source: "bulky", also: ["fees3"],
    words: ["piano", "bicycle", "bike", "tire", "tyre", "suitcase", "stroller", "car seat", "tricycle", "potty", "child potty", "standing coat rack", "clothes rack", "toilet", "bathtub", "cat tower", "drying rack", "coat rack", "wheelchair", "ironing board", "fish tank", "aquarium", "피아노", "자전거", "타이어", "여행가방", "여행용가방", "캐리어", "유모차", "카시트", "세발자전거", "유아용변기", "행거", "스탠드옷걸이", "변기", "양변기", "욕조", "캣타워", "빨래건조대", "휠체어", "다리미판", "다림질판", "수족관", "어항"],
    steps: BULKY_STEPS, koSteps: BULKY_KO, not: "The free pickup line, 1599-0903, takes electric appliances only.", city: BULKY_CITY },
  { id: "gas-appliance", en: "Gas stove, gas oven, gas heater or boiler", ko: "가스레인지·보일러", way: "bulky", source: "bulky", also: ["fees2", "fees3", "pickup"],
    words: ["gas stove", "gas range", "gas oven", "gas cooker", "gas burner", "gas boiler", "boiler", "gas heater", "stove", "cooker", "가스레인지", "가스렌지", "가스오븐", "보일러", "가스보일러", "가스난로"],
    steps: ["Have the gas shut off and the appliance disconnected first.", ...BULKY_STEPS], koSteps: ["먼저 가스를 잠그고 제품을 분리해 두세요.", ...BULKY_KO],
    not: "The free pickup line, 1599-0903, does not take anything that runs on gas or oil.",
    tip: "The price list names a gas oven range and a boiler. For another gas appliance the city charges like a similar item of that size: ask 031-8045-7000.", city: BULKY_CITY },
  { id: "oil-appliance", en: "Kerosene or oil heater", ko: "석유난로·기름보일러", way: "bulky", source: "bulky", also: ["fees3", "pickup"],
    words: ["kerosene heater", "kerosene stove", "kerosene", "paraffin heater", "oil heater", "oil stove", "oil boiler", "석유난로", "등유난로", "기름난로", "석유히터", "기름보일러"],
    steps: ["If oil is left in the tank, do not pour it out. Ask the city first where it can go: 031-8045-7000.", ...BULKY_STEPS], koSteps: ["통에 기름이 남아 있으면 쏟아 버리지 말고 어디에 내야 하는지 먼저 안양시 031-8045-7000에 물어보세요.", ...BULKY_KO],
    not: "The free pickup line, 1599-0903, does not take anything that runs on gas or oil.",
    tip: "The price list has no line for an oil heater. The city charges like a similar item of that size: ask 031-8045-7000. An electric radiator that is only filled with oil has a plug: ask the pickup line, 1599-0903.", city: BULKY_CITY },
  { id: "large-appliance", en: "Fridge, washing machine or air conditioner", ko: "냉장고·세탁기·에어컨", way: "pickup", source: "pickup",
    words: ["fridge", "refrigerator", "freezer", "washing machine", "washer", "dryer", "clothes dryer", "air conditioner", "aircon", "냉장고", "냉동고", "세탁기", "건조기", "에어컨"],
    steps: [`Book a free pickup at 15990903.or.kr or call 1599-0903, ${HOURS}.`, `One item is enough. ${HOME}`, "Empty it first. Anything fixed, such as an air conditioner, has to be taken down before they come."],
    koSteps: [`15990903.or.kr 또는 1599-0903에서 무상 방문 수거를 예약하세요. ${HOURS_KO}.`, `한 개부터 됩니다. ${HOME_KO}`, "안에 든 것을 비우세요. 에어컨처럼 고정된 제품은 미리 철거되어 있어야 합니다.", WHOLE_KO],
    not: `${WHOLE} Furniture is not either.`,
    city: "단일 품목 : 1개 부터 가능" },
  { id: "tv", en: "TV or monitor", ko: "TV·모니터", way: "pickup", source: "pickup", also: ["sorting"],
    words: ["tv", "television", "monitor", "computer monitor", "screen", "텔레비전", "티비", "모니터"],
    steps: [`Look up the screen size. 31 inches or more: one is enough for a free pickup. Book at 15990903.or.kr or call 1599-0903, ${HOURS}.`, "30 inches or less: the pickup takes it only when you have five or more small appliances. With fewer, take it to your neighborhood community center (행정복지센터), free.", `Take a wall TV down before they come. ${HOME}`],
    koSteps: [`화면 크기를 확인하세요. 31인치 이상은 한 대부터 무상 방문 수거가 됩니다. 15990903.or.kr 또는 1599-0903에서 예약하세요. ${HOURS_KO}.`, "30인치 이하는 소형가전이 모두 5개 이상일 때만 방문 수거합니다. 5개 미만이면 동 행정복지센터에 무료로 내세요.", `벽걸이 TV는 미리 철거해 두세요. ${HOME_KO}`, WHOLE_KO],
    not: WHOLE, city: "31인치이상 TV, 모니터 등" },
  { id: "other-appliance", en: "Microwave, dishwasher or other electric appliance", ko: "전자레인지·식기세척기 등 전기 제품", way: "pickup", source: "pickup", also: ["sorting"],
    words: ["appliance", "electric appliance", "electronics", "oven", "electric oven", "electric stove", "induction", "microwave", "dishwasher", "treadmill", "air purifier", "water purifier", "massage chair", "copier", "가전", "오븐", "인덕션", "전기레인지", "전자레인지", "식기세척기", "러닝머신", "공기청정기", "정수기", "안마의자", "복사기"],
    steps: [`Measure it: width + height + depth, and weight. 150 cm or more, or 12 kg or more: one is enough for a free pickup. Book at 15990903.or.kr or call 1599-0903, ${HOURS}.`, "Smaller and lighter than that: the pickup takes it only when you have five or more. With fewer, take it to your neighborhood community center (행정복지센터), free.", `Anything fixed or built in has to be taken out before they come. ${HOME}`],
    koSteps: [`가로+세로+높이와 무게를 재세요. 합이 150cm 이상이거나 12kg 이상이면 한 개부터 무상 방문 수거가 됩니다. 15990903.or.kr 또는 1599-0903에서 예약하세요. ${HOURS_KO}.`, "그보다 작고 가벼우면 5개 이상일 때만 방문 수거합니다. 5개 미만이면 동 행정복지센터에 무료로 내세요.", `고정되거나 빌트인인 제품은 미리 떼어 두세요. ${HOME_KO}`, WHOLE_KO, INK_KO, "안마의자는 수거차가 들어올 수 있는 집 밖에 내놓아야 가져갑니다."],
    not: `${WHOLE} A gas stove goes out as bulky waste.`, tip: `${INK} A massage chair is taken only when it stands outside the home, where the truck can reach it.`,
    city: "중형(가로+세로+높이의 합 150~200cm미만 또는 중량 12~ 40kg미만)" },
  { id: "tiny-appliance", en: "Phone, earphones or other very small device", ko: "휴대폰·이어폰 등 초소형 제품", way: "center", source: "sorting", also: ["pickup"],
    words: ["phone", "smartphone", "mobile phone", "cell phone", "earphones", "earbuds", "electric toothbrush", "shaver", "electric shaver", "휴대폰", "핸드폰", "스마트폰", "이어폰", "전동칫솔", "면도기"],
    steps: ["Take it to your neighborhood community center (행정복지센터), free.", "The home pickup, 1599-0903, takes things under 50 cm (width + height + depth) and under 1 kg only along with a larger appliance or five small ones. They do not count toward the five."],
    koSteps: ["동 행정복지센터에 무료로 내세요.", "가로+세로+높이가 50cm 미만이고 1kg 미만인 제품은 큰 가전이나 소형가전 5개와 함께일 때만 방문 수거(1599-0903)가 됩니다. 5개를 셀 때는 들어가지 않습니다."],
    city: "5개미만 소형가전 등 배출 시 : 동행정복지센터에 무상배출" },
  { id: "small-appliance", en: "Small appliance", ko: "소형가전", way: "center", source: "sorting", also: ["pickup"],
    words: ["small appliance", "laptop", "computer", "printer", "fan", "vacuum", "vacuum cleaner", "rice cooker", "humidifier", "heater", "electric heater", "fan heater", "kettle", "electric kettle", "hair dryer", "toaster", "blender", "iron", "coffee maker", "speaker", "노트북", "컴퓨터", "프린터", "선풍기", "청소기", "밥솥", "가습기", "히터", "전기난로", "전기히터", "소형가전", "드라이기", "토스터", "믹서기", "다리미", "커피메이커", "스피커"],
    steps: ["Fewer than five: take them to your neighborhood community center (행정복지센터), free.", `Five or more, each at least 50 cm (width + height + depth) or 1 kg: book a free pickup at 15990903.or.kr or call 1599-0903, ${HOURS}.`, "One that measures 150 cm or more, or weighs 12 kg or more, is collected on its own.", "Some apartment complexes have their own collection sacks. Ask the management office."],
    koSteps: ["5개 미만이면 동 행정복지센터에 무료로 내세요.", `가로+세로+높이가 50cm 이상이거나 1kg 이상인 제품이 5개 이상이면 15990903.or.kr 또는 1599-0903에서 무상 방문 수거를 예약하세요. ${HOURS_KO}.`, "합이 150cm 이상이거나 12kg 이상이면 한 개부터 방문 수거합니다.", "폐가전 수거함이 있는 아파트도 있습니다. 관리사무소에 물어보세요.", WHOLE_KO, INK_KO],
    not: WHOLE,
    tip: `A heater that burns gas or kerosene does not go this way. It is bulky waste. ${INK}`,
    city: "5개미만 소형가전 등 배출 시 : 동행정복지센터에 무상배출",
    // What applies when the visitor has five or more.
    fromFive: { way: "pickup", source: "pickup", also: ["sorting"],
      steps: [`Five or more are collected free at your home when each measures at least 50 cm (width + height + depth) or weighs at least 1 kg. Book at 15990903.or.kr or call 1599-0903, ${HOURS}.`, "Smaller ones do not count toward the five. If that leaves fewer than five, take them all to your neighborhood community center (행정복지센터), free.", `${HOME} To have them collected at your front door or yard instead, ask for that when you book.`],
      koSteps: [`가로+세로+높이가 50cm 이상이거나 1kg 이상인 제품이 5개 이상이면 무료로 방문 수거합니다. 15990903.or.kr 또는 1599-0903에서 예약하세요. ${HOURS_KO}.`, "그보다 작은 제품은 5개에 들어가지 않습니다. 그래서 5개가 안 되면 모두 동 행정복지센터에 무료로 내세요.", `${HOME_KO} 현관문 앞이나 마당에서 가져가기를 원하면 예약할 때 말하세요.`, WHOLE_KO, INK_KO],
      not: `${WHOLE} ${INK}`,
      city: "중소형(가로+세로+높이의 합 50~150cm미만 또는 중량 1~ 12kg미만)" } },
  { id: "paint", en: "Leftover paint", ko: "남은 페인트", way: "ask", source: "notlisted",
    words: ["paint", "wall paint", "paint can", "leftover paint", "varnish", "페인트", "페인트통", "니스"],
    steps: ["I found no rule for paint on the city's pages, so I cannot tell you where it goes.", "Keep it closed, and do not pour it down a drain.", "Ask the city's recycling team before you put it out: 031-8045-5753. If they do not answer, call the city: 031-8045-7000."],
    koSteps: ["안양시 안내에서 페인트에 대한 규정을 찾지 못해 어디에 버리는지 말씀드릴 수 없습니다.", "뚜껑을 닫아 두고 하수구에 붓지 마세요.", "내놓기 전에 안양시 재활용 담당 031-8045-5753에 물어보세요. 연결되지 않으면 안양시 031-8045-7000으로 전화하세요."],
    city: "상기 목록에 기재되지 않은 품목은 행정동별 수거 대행업체에 문의 바랍니다." },
  { id: "battery", en: "Batteries", ko: "폐전지", way: "recycle", source: "ewaste",
    words: ["battery", "batteries", "power bank", "배터리", "건전지", "폐전지", "보조배터리"],
    steps: ["Apartment complexes that joined the city's service have a battery box. Ask the management office.", "No box where you live? Ask the city at 031-8045-5755."],
    not: "A car battery goes back to a garage, not into this box.",
    koSteps: ["안양시 통합수거 서비스에 참여하는 공동주택에는 배터리수거함이 있습니다. 관리사무소에 물어보세요.", "수거함이 없으면 안양시 031-8045-5755에 물어보세요.", "자동차 배터리는 이 수거함에 넣지 말고 정비소에 돌려주세요."],
    city: "폐가전·폐전지 통합 수거 서비스" },
  { id: "tablet", en: "Tablet or navigation device", ko: "태블릿·내비게이션", way: "center", source: "sorting", also: ["pickup"],
    words: ["tablet", "ipad", "navigation device", "태블릿", "내비게이션", "아이패드"],
    steps: ["Fewer than five: take them to your neighborhood community center (행정복지센터), free.", `Five or more: book a free pickup at 15990903.or.kr or call 1599-0903, ${HOURS}. For tablets the pickup page names no least size or weight.`, HOME],
    koSteps: ["5개 미만이면 동 행정복지센터에 무료로 내세요.", `5개 이상이면 15990903.or.kr 또는 1599-0903에서 무상 방문 수거를 예약하세요. ${HOURS_KO}. 태블릿은 수거 안내에 최소 크기나 무게가 없습니다.`, HOME_KO, WHOLE_KO],
    not: WHOLE, city: "디스플레이: 30인치이하 TV, 모니터, 네비게이션, 테블릿PC 등 (5개 이상 부터 가능)" },
  { id: "car-battery", en: "Car battery", ko: "자동차 배터리", way: "ask", source: "ewaste",
    words: ["car battery", "vehicle battery", "자동차 배터리", "차량 배터리", "자동차배터리", "차량배터리", "차배터리"],
    steps: ["Do not put it in the box for household batteries.", "Take it back to a garage. To ask first, call the city: 031-8045-5755."],
    koSteps: ["가정용 폐전지 수거함에 넣지 마세요.", "정비소에 돌려주세요. 먼저 물어보려면 안양시 031-8045-5755로 전화하세요."],
    city: "폐가전·폐전지 통합 수거 서비스" },
  { id: "toy", en: "Toy", ko: "장난감", way: "ask", source: "fees3", also: ["sorting"],
    words: ["toy", "plastic toy", "stuffed toy", "장난감", "플라스틱장난감"],
    steps: ["A plastic toy is not recyclable plastic.", "The city's price list has children's toys as bulky waste with a paid label: 2,000 won.", "For a small toy, ask the city's recycling team whether the standard city bag will do: 031-8045-5753."],
    koSteps: ["플라스틱 장난감은 플라스틱으로 재활용되지 않습니다.", "안양시 수수료표에는 유아용장난감이 대형폐기물로 2,000원입니다. 납부필증을 붙여야 합니다.", "작은 장난감을 종량제봉투에 넣어도 되는지는 안양시 재활용 담당 031-8045-5753에 물어보세요."],
    city: "유아용장난감 모든규격 2,000" },
];

/**
 * The city's bulky waste prices in won, copied from its three price pages on 25 December 2026. Only what people ask about.
 * Each row: the size in English, Korean and Spanish ("" for every size), then the price.
 */
const ANY = "";
export const FEES = [
  { words: ["sofa", "couch", "소파"], page: "fees", en: "sofa", ko: "소파", es: "sofá", most: 3, rows: [["1 seat", "1인용", "1 plaza", 2000], ["2 seats", "2인용", "2 plazas", 3000], ["3 seats", "3인용", "3 plazas", 4000]] },
  { words: ["mattress", "매트리스", "colchon"], page: "fees", en: "mattress", ko: "매트리스", es: "colchón", rows: [["single", "1인용", "individual", 5000], ["double", "2인용", "doble", 8000], ["latex", "라텍스", "látex", 6000]], most: 2 },
  { words: ["bed frame", "침대틀", "침대프레임", "estructura de cama", "somier"], page: "fees", en: "bed frame without mattress", ko: "침대틀", es: "estructura de cama sin colchón", most: 2, rows: [["single", "1인용", "individual", 5000], ["double", "2인용", "doble", 8000]] },
  { words: ["crib mattress", "baby mattress", "아기침대매트리스", "colchon de cuna"], page: "fees", en: "crib mattress", ko: "아기침대 매트리스", es: "colchón de cuna", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["crib", "crib with mattress", "baby bed", "아기침대", "cuna"], page: "fees", en: "crib", ko: "아기침대", es: "cuna", rows: [["wooden frame", "틀(목재)", "estructura de madera", 3000], ["set with mattress", "세트", "con colchón", 5000]] },
  { words: ["stone bed", "돌침대", "cama de piedra"], page: "fees", en: "stone bed", ko: "돌침대", es: "cama de piedra", most: 2, rows: [["single", "1인", "individual", 20000], ["double", "2인", "doble", 40000]] },
  { words: ["stone sofa", "돌소파", "sofa de piedra"], page: "fees", en: "stone sofa", ko: "돌소파", es: "sofá de piedra", rows: [[ANY, ANY, ANY, 20000]] },
  { words: ["computer desk", "컴퓨터책상", "escritorio de ordenador"], page: "fees", en: "computer desk", ko: "컴퓨터 책상", es: "escritorio de ordenador", rows: [["under 80 cm wide", "가로 80cm 미만", "menos de 80 cm de ancho", 4000], ["80 cm or wider", "가로 80cm 이상", "80 cm o más de ancho", 5000]] },
  { words: ["conference table", "meeting table", "회의용책상", "회의테이블", "회의용테이블", "회의책상", "mesa de reuniones"], page: "fees", en: "conference table", ko: "회의용 책상", es: "mesa de reuniones", note: { en: "For a table for exactly six, the city's ordinance names both prices, 4,000 and 5,000 won: ask 031-8045-7000 which one holds.", ko: "꼭 6인용이면 안양시 조례에 4,000원과 5,000원이 함께 나와 있으니 031-8045-7000에 물어보세요.", es: "Para una mesa de justo seis personas, la ordenanza de la ciudad nombra los dos precios, 4,000 y 5,000 wones: pregunta al 031-8045-7000 cuál vale." }, rows: [["under 6 seats", "6인 미만", "menos de 6 personas", 4000], ["6 seats or more", "6인 이상", "6 personas o más", 5000]] },
  { words: ["bed", "bed with mattress", "침대", "침대세트", "cama", "cama con colchon"], page: "fees", en: "bed with mattress", ko: "침대 세트", es: "cama con colchón", most: 2, rows: [["single", "1인용", "individual", 10000], ["double", "2인용", "doble", 15000]] },
  { words: ["chair", "의자", "silla"], page: "fees", en: "chair", ko: "의자", es: "silla", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["table", "식탁", "mesa"], page: "fees", en: "dining table", ko: "식탁", es: "mesa de comedor", rows: [["under 7 seats", "7인용 미만", "menos de 7 personas", 4000], ["7 seats or more", "7인용 이상", "7 personas o más", 5000], ["marble", "대리석", "de mármol", 15000]] },
  { words: ["desk", "책상", "escritorio"], page: "fees", en: "desk", ko: "책상", es: "escritorio", rows: [["drawers on one side", "편수", "cajones a un lado", 4000], ["drawers on both sides", "양수", "cajones a ambos lados", 5000]] },
  { words: ["dressing table", "vanity table", "vanity", "화장대", "tocador"], page: "fees", en: "dressing table", ko: "화장대", es: "tocador", note: { en: "The city's ordinance gives this price for a dressing table without its mirror. A mirror has a line of its own, 2,000 won. With a mirror, ask 031-8045-7000.", ko: "안양시 조례에서 이 금액은 거울을 뺀 화장대의 금액입니다. 거울은 따로 2,000원입니다. 거울이 달려 있으면 031-8045-7000에 물어보세요.", es: "En la ordenanza de la ciudad este precio es el de un tocador sin espejo. El espejo tiene su propia línea, 2,000 wones. Si tiene espejo, pregunta al 031-8045-7000." }, rows: [[ANY, ANY, ANY, 3000]] },
  { words: ["shoe cabinet", "shoe rack", "신발장", "zapatero"], page: "fees", en: "shoe cabinet", ko: "신발장", es: "zapatero", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["child desk set", "kids desk set", "유아용책상세트", "유아용책상셋트", "escritorio infantil con silla"], page: "fees", en: "child's desk set", ko: "유아용 책상 세트", es: "escritorio infantil con silla", rows: [[ANY, ANY, ANY, 5000]] },
  { words: ["wardrobe", "옷장", "장롱", "armario", "ropero"], page: "fees", en: "wardrobe, each section", ko: "장롱 1쪽", es: "armario, cada cuerpo", rows: [["under 110 cm wide", "가로 110cm 미만", "menos de 110 cm de ancho", 10000], ["110 cm or wider", "가로 110cm 이상", "110 cm o más de ancho", 15000]] },
  { words: ["drawer", "서랍장", "comoda"], page: "fees", en: "chest of drawers", ko: "서랍장", es: "cómoda", rows: [["under 5 tiers", "5단 미만", "menos de 5 niveles", 3000], ["5 tiers or more", "5단 이상", "5 niveles o más", 6000]] },
  { words: ["bookcase", "shelf", "책장", "estanteria", "librero"], page: "fees", en: "bookcase", ko: "책장", es: "estantería", rows: [["under 5 tiers", "5단 미만", "menos de 5 niveles", 3000], ["5 tiers or more", "5단 이상", "5 niveles o más", 6000]] },
  { words: ["gas oven", "가스오븐"], page: "fees2", en: "gas oven range", ko: "가스오븐렌지", es: "cocina de gas con horno", least: 100, rows: [["1 m or higher", "높이 1m 이상", "1 m de alto o más", 4000]] },
  { words: ["boiler", "보일러", "caldera"], page: "fees3", en: "boiler", ko: "보일러", es: "caldera", least: 100, rows: [["100 cm or higher, but under 150 cm", "높이 100cm 이상 150cm 미만", "100 cm de alto o más, pero menos de 150 cm", 8000], ["150 cm or higher", "높이 150cm 이상", "150 cm de alto o más", 10000]] },
  { words: ["mirror", "거울", "espejo"], page: "fees3", en: "mirror", ko: "거울", es: "espejo", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["frame", "액자", "marco"], page: "fees3", en: "picture frame", ko: "액자", es: "marco", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["carpet", "rug", "카펫", "alfombra"], page: "fees3", en: "carpet", ko: "카펫", es: "alfombra", rows: [["under 2 x 4 m", "2×4m 미만", "menos de 2 x 4 m", 6000], ["2 x 4 m or more", "2×4m 이상", "2 x 4 m o más", 8000]] },
  { words: ["glass table top", "table glass", "식탁유리", "책상유리"], page: "fees3", en: "table glass or broken glass", ko: "식탁유리·깨진 유리", es: "vidrio de mesa o vidrio roto", rows: [[ANY, ANY, ANY, 3000]] },
  { words: ["baby walker", "보행기", "andador de bebe"], page: "fees3", en: "baby walker", ko: "보행기", es: "andador de bebé", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["piano", "피아노"], page: "fees3", en: "piano", ko: "피아노", es: "piano", rows: [["upright", "업라이트", "vertical", 10000], ["grand", "그랜드", "de cola", 15000], ["electronic", "전자", "electrónico", 5000]] },
  { words: ["bicycle", "bike", "자전거", "bicicleta"], page: "fees3", en: "bicycle", ko: "자전거", es: "bicicleta", rows: [[ANY, ANY, ANY, 4000]] },
  { words: ["tricycle", "세발자전거", "triciclo"], page: "fees3", en: "tricycle", ko: "세발자전거", es: "triciclo", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["potty", "child potty", "유아용변기", "orinal", "orinal infantil"], page: "fees3", en: "child's potty", ko: "유아용 변기", es: "orinal infantil", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["tire", "tyre", "타이어", "neumatico", "llanta"], page: "fees3", en: "tire", ko: "타이어", es: "neumático", rows: [[ANY, ANY, ANY, 3000]] },
  { words: ["suitcase", "여행가방", "여행용가방", "캐리어", "maleta"], page: "fees3", en: "suitcase", ko: "여행가방", es: "maleta", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["stroller", "유모차", "cochecito"], page: "fees3", en: "stroller", ko: "유모차", es: "cochecito", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["car seat", "카시트", "silla de coche", "silla para coche", "silla de auto"], page: "fees3", en: "car seat", ko: "카시트", es: "silla de coche", rows: [[ANY, ANY, ANY, 3000]] },
  { words: ["toilet", "변기", "양변기", "inodoro"], page: "fees3", en: "toilet", ko: "양변기", es: "inodoro", rows: [[ANY, ANY, ANY, 5000]] },
  { words: ["bathtub", "욕조", "banera"], page: "fees3", en: "bathtub", ko: "욕조", es: "bañera", rows: [[ANY, ANY, ANY, 4000]] },
  { words: ["cat tower", "캣타워", "torre para gatos"], page: "fees3", en: "cat tower", ko: "캣타워", es: "torre para gatos", rows: [[ANY, ANY, ANY, 3000]] },
  { words: ["drying rack", "빨래건조대", "tendedero"], page: "fees3", en: "laundry rack", ko: "빨래건조대", es: "tendedero", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["coat rack", "standing coat rack", "clothes rack", "행거", "스탠드옷걸이", "perchero"], page: "fees3", en: "coat rack", ko: "옷걸이", es: "perchero", note: { en: "The city's table says only 옷걸이, which is a clothes hanger or a rack, and its ordinance speaks of a bundle of hangers. For a standing rack, ask 031-8045-7000 before you pay.", ko: "안양시 표에는 ‘옷걸이’라고만 되어 있고, 조례에는 ‘옷걸이 묶음’으로 나와 있습니다. 세워 쓰는 행거는 내기 전에 031-8045-7000에 물어보세요.", es: "La tabla de la ciudad dice solo 옷걸이, que es una percha o un perchero, y su ordenanza habla de un paquete de perchas. Para un perchero de pie, pregunta al 031-8045-7000 antes de pagar." }, rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["wheelchair", "휠체어", "silla de ruedas"], page: "fees3", en: "wheelchair", ko: "휠체어", es: "silla de ruedas", rows: [[ANY, ANY, ANY, 4000]] },
  { words: ["ironing board", "다리미판", "다림질판", "tabla de planchar"], page: "fees3", en: "ironing board", ko: "다리미판", es: "tabla de planchar", rows: [[ANY, ANY, ANY, 2000]] },
  { words: ["fish tank", "aquarium", "수족관", "어항", "acuario"], page: "fees3", en: "fish tank", ko: "수족관", es: "acuario", rows: [["under 1 m wide and high", "가로, 세로 1m 미만", "menos de 1 m de ancho y alto", 3000], ["1 m or more", "가로, 세로 1m 이상", "1 m o más", 5000]] },
];

export const STATIONS = {
  seoksu: { en: "Seoksu", ko: "석수" },
  gwanak: { en: "Gwanak", ko: "관악" },
  anyang: { en: "Anyang", ko: "안양" },
  myeonghak: { en: "Myeonghak", ko: "명학" },
  geumjeong: { en: "Geumjeong", ko: "금정", city: "Gunpo" },
  indeogwon: { en: "Indeogwon", ko: "인덕원" },
  pyeongchon: { en: "Pyeongchon", ko: "평촌" },
  beomgye: { en: "Beomgye", ko: "범계" },
};

/** Stations in order from the Seoul side. Both lines meet at Geumjeong, in Gunpo. */
export const LINES = {
  1: { stops: ["seoksu", "gwanak", "anyang", "myeonghak", "geumjeong"], up: "toward Seoul", down: "toward Suwon" },
  4: { stops: ["indeogwon", "pyeongchon", "beomgye", "geumjeong"], up: "toward Sadang and Seoul", down: "toward Oido" },
};
export const TRANSFER = "geumjeong";

const PROOF = "a paper that shows you live there, such as the lease, a utility bill or your host's confirmation (숙소제공확인서)";

const LATE = "Once the last day has passed, only the immigration office of your area (출입국·외국인관서) takes the report, not the community center.";
const LATE_TASK = "Report your new address at the immigration office of your area (관할 출입국·외국인관서) as soon as you can";
const LATE_WHY = "The last day has passed, so the community center and the city office no longer take this report.";

/** Who reports a move, and within how many days. */
export const MOVE = {
  citizen: { days: 14, source: "movein", also: ["gov24"],
    task: "Report your move at the community center (행정복지센터) of your new neighborhood or on gov.kr",
    bring: "At the center, bring your own ID card and the ID cards of the others moving in. For your husband or wife, parents or children yours is enough. The form takes a signature or a seal, from you and from the household head if that is someone else. The city's page still asks for the household head's ID card and for seals, so if the household head cannot come, call 031-8045-7000 first. On gov.kr, sign in with a simple sign-in (간편인증) or a certificate (공동인증서). No fee.",
    city: "전입신고는 전입한 날로부터 14일 이내에 신거주지 동 행정복지센터에 신고" },
  foreigner: { days: 15, source: "foreigners", also: ["gov24foreign", "gov24overseas", "late"],
    task: "Report your new address at the community center or city office of the new address, or at its immigration office",
    bring: `Bring your residence card (외국인등록증), your passport, and ${PROOF}. No fee. If your card is a domestic residence card for Koreans with a foreign nationality (국내거소신고증, F-4 visa), you have 14 days, not 15. ${LATE}`,
    lateTask: LATE_TASK, lateBring: `${LATE_WHY} Bring your residence card (외국인등록증), your passport, and ${PROOF}.`,
    city: "전입한 날부터 15일 이내에 새로운 체류지의 시ㆍ군ㆍ구 또는 읍ㆍ면ㆍ동의 장이나 … 전입신고를 하여야 한다" },
  overseas: { days: 14, source: "gov24overseas", also: ["late"],
    task: "Report your new residence at the community center or city office of the new address, or at its immigration office",
    bring: `Bring your domestic residence card (국내거소신고증), your passport, and ${PROOF}. No fee. ${LATE}`,
    lateTask: LATE_TASK, lateBring: `${LATE_WHY} Bring your domestic residence card (국내거소신고증), your passport, and ${PROOF}.`,
    city: "신거소 이전일로부터 14일 이내" },
  leaseReport: { source: "leasereport", days: 30, also: ["leaselast"],
    task: "Report the lease (주택임대차신고) if the deposit is over 60 million won or the monthly rent over 300,000 won",
    when: "Do it within 30 days of signing the lease",
    bring: "You and the landlord have to report it. One of you can do it alone with the signed lease, at the community center of the home or on rtms.molit.go.kr. With the lease attached, the fixed-date stamp comes by itself, so you need not ask for it again. If you report your move at the community center within those 30 days and hand in the lease or the lease report form with it, that counts as the lease report too. A renewal at the same price is not reported.",
    city: "계약 체결일로부터 30일 이내에 공동신고 … 계약서 첨부 시 단독신고 가능하고, 확정일자 자동 부여됨" },
  lease: { source: "movein", also: ["leaseact", "stampfee", "stampwaiver"],
    task: "Get the fixed-date stamp (확정일자) on your lease",
    when: "Get it no later than the day you report your move, unless the lease report already gave it",
    bring: "Bring the original lease, signed or sealed by you and the landlord, and 600 won, plus 100 won for every 4 sheets beyond the first 4. The fee can be waived for some people, such as those on basic livelihood support: ask the center. If the home is auctioned, the stamp puts your deposit ahead of later creditors, not of earlier ones. That starts the day after you have both moved in and reported the move, if you have the stamp by then. It does not promise the whole deposit back.",
    city: "전세금을 변제받기 위해서는 전입신고 시 확정일자를 받으셔야 합니다" },
};

/**
 * Public holidays with their substitute days. Sundays are not listed. The decree as amended on 30 April 2026 counts
 * May 1 and July 17 from 2026 on. A day outside HOLIDAY_SPAN is never worked out.
 */
export const HOLIDAY_SPAN = ["2025-10-01", "2028-12-31"];
export const HOLIDAYS = new Set(`
2025-10-03 2025-10-06 2025-10-07 2025-10-08 2025-10-09 2025-12-25
2026-01-01 2026-02-16 2026-02-17 2026-02-18 2026-03-02 2026-05-01 2026-05-05 2026-05-25 2026-06-03 2026-06-06 2026-07-17 2026-08-15 2026-08-17
2026-09-24 2026-09-25 2026-09-26 2026-10-03 2026-10-05 2026-10-09 2026-12-25
2027-01-01 2027-02-06 2027-02-08 2027-02-09 2027-03-01 2027-05-01 2027-05-03 2027-05-05 2027-05-13 2027-07-17 2027-07-19 2027-08-16
2027-09-14 2027-09-15 2027-09-16 2027-10-04 2027-10-09 2027-10-11 2027-12-25 2027-12-27
2028-01-01 2028-01-26 2028-01-27 2028-01-28 2028-03-01 2028-04-12 2028-05-01 2028-05-02 2028-05-05 2028-06-06 2028-07-17 2028-08-15
2028-10-02 2028-10-03 2028-10-04 2028-10-05 2028-10-09 2028-12-25`.trim().split(/\s+/));

/** Anyang's own districts and neighborhoods. */
export const HOME_PLACES = "manan|만안|dongan|동안구|bisan|비산|gwanyang|관양|hogye|호계|bakdal|박달|burim|부림동|buheung|부흥동|pyeongan|평안동|gwiin|귀인|daran|달안|galsan|갈산|sinchon-dong|신촌동|chunghun|충훈|byeongmogan|병목안|hohyeon|호현";

/** Other places people name, so that Anyang's rules are not given for them. The Korean names carry 시 where the bare word means something else. */
export const OTHER_CITIES = {
  Seoul: "서울|ソウル|首尔|Seúl|Gangnam|강남구|Itaewon|이태원|Hongdae|Mapo|마포|Songpa|송파|Jamsil|잠실|Yongsan|용산|Jongno|종로|Yeouido|여의도|Gwanak-?gu|관악구|Guro-?gu|구로구|Geumcheon-?gu|금천구", Busan: "부산|釜山|プサン|Pusan", Incheon: "인천|仁川", Daegu: "대구|大邱", Daejeon: "대전|大田", Gwangju: "광주", Ulsan: "울산|蔚山", Sejong: "세종시",
  Suwon: "수원|水原", Seongnam: "성남", Bundang: "분당", Gunpo: "군포", Sanbon: "산본", Uiwang: "의왕", Gwacheon: "과천", Ansan: "안산", Siheung: "시흥", Gwangmyeong: "광명시", Bucheon: "부천", Goyang: "고양시", Ilsan: "일산", Yongin: "용인", Hwaseong: "화성시", Dongtan: "동탄", Pyeongtaek: "평택", Osan: "오산시", Gimpo: "김포", Paju: "파주", Uijeongbu: "의정부", Namyangju: "남양주", Hanam: "하남시", Icheon: "이천시",
  Jeju: "제주|済州", Changwon: "창원", Cheongju: "청주", Cheonan: "천안", Jeonju: "전주시", Pohang: "포항", Gimhae: "김해", Chuncheon: "춘천", Wonju: "원주시", Gangneung: "강릉", Yeosu: "여수시", Suncheon: "순천", Mokpo: "목포", Gumi: "구미시", Gyeongju: "경주시",
  Sokcho: "속초", Donghae: "동해시", Samcheok: "삼척", Taebaek: "태백", Hongcheon: "홍천", Hoengseong: "횡성", Yeongwol: "영월", Pyeongchang: "평창", Jeongseon: "정선군", Cheorwon: "철원", Hwacheon: "화천", Yanggu: "양구군", Inje: "인제군", Goseong: "고성군", Yangyang: "양양",
  Guri: "구리시", Yangju: "양주시", Dongducheon: "동두천", Pocheon: "포천", Yeoju: "여주시", Anseong: "안성시", Gapyeong: "가평", Yangpyeong: "양평", Yeoncheon: "연천",
  Chungju: "충주", Jecheon: "제천", Boeun: "보은군", Okcheon: "옥천", Yeongdong: "영동군", Jincheon: "진천", Goesan: "괴산", Eumseong: "음성군", Danyang: "단양", Jeungpyeong: "증평",
  Gongju: "공주시", Boryeong: "보령", Asan: "아산시", Seosan: "서산", Nonsan: "논산", Gyeryong: "계룡시", Dangjin: "당진", Geumsan: "금산군", Buyeo: "부여군", Seocheon: "서천", Cheongyang: "청양군", Hongseong: "홍성", Yesan: "예산군", Taean: "태안",
  Gunsan: "군산", Iksan: "익산", Jeongeup: "정읍", Namwon: "남원", Gimje: "김제", Wanju: "완주군", Jinan: "진안군", Muju: "무주", Jangsu: "장수군", Imsil: "임실", Sunchang: "순창", Gochang: "고창군", Buan: "부안",
  Naju: "나주", Gwangyang: "광양", Damyang: "담양", Gokseong: "곡성", Gurye: "구례", Goheung: "고흥", Boseong: "보성군", Hwasun: "화순", Jangheung: "장흥", Gangjin: "강진군", Haenam: "해남", Yeongam: "영암", Muan: "무안군", Hampyeong: "함평", Yeonggwang: "영광군", Jangseong: "장성군", Wando: "완도", "Jindo-gun": "진도군", "Sinan-gun": "신안군",
  Gimcheon: "김천", Andong: "안동시", Yeongju: "영주시", Yeongcheon: "영천시", Sangju: "상주시", Mungyeong: "문경", Gyeongsan: "경산시", Uiseong: "의성군", Cheongsong: "청송", Yeongyang: "영양군", Yeongdeok: "영덕", Cheongdo: "청도군", Goryeong: "고령군", Seongju: "성주군", Chilgok: "칠곡", Yecheon: "예천", Bonghwa: "봉화", Uljin: "울진", Ulleung: "울릉",
  Jinju: "진주시", Tongyeong: "통영", Sacheon: "사천시", Miryang: "밀양", Geoje: "거제", Yangsan: "양산시", Uiryeong: "의령", Haman: "함안", Changnyeong: "창녕", Namhae: "남해군", Hadong: "하동", Sancheong: "산청", Hamyang: "함양", Geochang: "거창", Hapcheon: "합천", Seogwipo: "서귀포",
};

/**
 * Places abroad that people name. Anyang's rules are not given for them, and 110 is no help there. After "|": other spellings.
 * A name that is also a word of its own stands in PLACED and counts only after "in" or "en".
 */
export const ABROAD = {
  Madrid: "마드리드", Barcelona: "바르셀로나", Sevilla: "Seville|세비야", Malaga: "Málaga", Zaragoza: "사라고사", Bilbao: "빌바오", Lisbon: "Lisboa|리스본", London: "Londres|런던", Manchester: "맨체스터", Birmingham: "버밍엄", Liverpool: "리버풀", Edinburgh: "Edimburgo|에든버러", Glasgow: "글래스고", Dublin: "Dublín|더블린",
  Paris: "París|파리(?=에서|에 ?(?:있|살|사)|로 ?(?:이사|가))", Marseille: "마르세유", Lyon: "리옹", Berlin: "Berlín|베를린", Munich: "München|뮌헨", Hamburg: "Hamburgo|함부르크", Frankfurt: "Fráncfort|프랑크푸르트", Cologne: "Köln", Vienna: "Viena|비엔나", Zurich: "Zúrich|취리히", Geneva: "Ginebra|제네바", Brussels: "Bruselas|브뤼셀", Amsterdam: "Ámsterdam|암스테르담", Rotterdam: "로테르담", Copenhagen: "Copenhague|코펜하겐", Stockholm: "Estocolmo|스톡홀름", Oslo: "오슬로", Helsinki: "헬싱키", Warsaw: "Varsovia|바르샤바", Prague: "Praga|프라하", Budapest: "부다페스트", Bucharest: "Bucarest", Athens: "Atenas|아테네", Istanbul: "Estambul|이스탄불", Moscow: "Moscú|모스크바", Kyiv: "Kiev|키이우", Milan: "Milán|밀라노", Naples: "Nápoles|나폴리",
  Tokyo: "Tokio|도쿄|동경에서", Osaka: "오사카", Kyoto: "교토", Yokohama: "요코하마", Fukuoka: "후쿠오카", Nagoya: "나고야", Sapporo: "삿포로", Beijing: "Pekín|베이징|북경에서", Shanghai: "Shanghái|상하이|상해에서", Guangzhou: "광저우", Shenzhen: "선전시", Yanbian: "연변", Shenyang: "선양에서|심양", "Hong Kong": "홍콩", Taipei: "Taipéi|타이베이|타이페이", Singapore: "Singapur|싱가포르", Bangkok: "방콕", Hanoi: "하노이", Saigon: "Ho Chi Minh(?: city)?|호치민|호찌민", "Da Nang": "Danang|다낭", Manila: "마닐라", Cebu: "세부에서", Jakarta: "Yakarta|자카르타", "Kuala Lumpur": "쿠알라룸푸르", Delhi: "델리", Mumbai: "뭄바이", Dhaka: "다카에서", Kathmandu: "카트만두", Colombo: "콜롬보", Tashkent: "Taskent|타슈켄트", Almaty: "알마티", Ulaanbaatar: "Ulan Bator|울란바토르", Dubai: "두바이", Cairo: "카이로", Nairobi: "나이로비", Lagos: "라고스",
  Sydney: "Sídney|시드니", Melbourne: "멜버른", Brisbane: "브리즈번", Auckland: "오클랜드", "New York": "Nueva York|NYC|뉴욕", "Los Angeles": "로스앤젤레스|엘에이", "San Francisco": "샌프란시스코", Chicago: "시카고", Boston: "보스턴", Seattle: "시애틀", Houston: "휴스턴", Dallas: "댈러스", Miami: "마이애미", Atlanta: "애틀랜타", Toronto: "토론토", Vancouver: "밴쿠버", Montreal: "몬트리올", "Mexico City": "Ciudad de México|멕시코시티", Guadalajara: "과달라하라", Monterrey: "몬테레이", Bogota: "Bogotá|보고타", Medellin: "Medellín|메데인", Quito: "키토에서", Guayaquil: "과야킬", Caracas: "카라카스", "Buenos Aires": "부에노스아이레스", Montevideo: "몬테비데오", "Sao Paulo": "São Paulo|상파울루", "Rio de Janeiro": "리우데자네이루", Havana: "La Habana|아바나", "Santo Domingo": "산토도밍고", "San Salvador": "산살바도르", Tegucigalpa: "테구시갈파", Managua: "마나과", Asuncion: "Asunción|아순시온",
};
/** Names abroad that are also other words: "lima" is a file, "granada" a fruit. */
export const PLACED = { Lima: "리마에서", Rome: "Roma|로마에서", Porto: "Oporto|포르투", Nice: "니스에서", Valencia: "발렌시아", Granada: "그라나다", Cordoba: "Córdoba", Santiago: "산티아고", "La Paz": "라파스", Panama: "Panamá|파나마", Leon: "León", Bath: "", Turin: "Turín", Florence: "Florencia|피렌체", Venice: "Venecia|베네치아", Japan: "Japón|일본에서", China: "중국에서", Vietnam: "베트남에서", Thailand: "Tailandia|태국에서", Philippines: "the Philippines|Filipinas|필리핀에서", America: "미국에서", "the US": "the USA|the United States|Estados Unidos|EE\\.? ?UU", "the UK": "England|Inglaterra|영국에서", Canada: "Canadá|캐나다에서", Australia: "호주에서", Spain: "España|스페인에서", Mexico: "México|멕시코에서", Peru: "Perú|페루에서", Colombia: "콜롬비아에서", Argentina: "아르헨티나에서", Chile: "칠레에서", Germany: "Alemania|독일에서", France: "Francia|프랑스에서", Italy: "Italia|이탈리아에서", Portugal: "포르투갈에서", India: "인도에서", Indonesia: "인도네시아에서", Russia: "Rusia|러시아에서", Uzbekistan: "우즈베키스탄에서", Mongolia: "몽골에서", Nepal: "네팔에서" };

/**
 * What people ask about that has no tool: the answer is fixed. Each line rests on the page named in its sources,
 * read on 25 December 2026.
 */
export const TOPICS = {
  water: { sources: ["water"],
    en: "**Last water bill.** When you move out, the water bill is settled for the use up to the day of the move. Call the Anyang water bill team, 031-8045-2445 or 031-8045-2446, or use 이사정산 on the city's waterworks site. If you pay by automatic transfer, cancel it at your bank yourself.",
    ko: "**이사할 때 수도요금.** 이사 당일까지의 사용량으로 정산합니다. 안양시 수도요금팀 031-8045-2445 또는 031-8045-2446에 전화하거나 상하수도사업소 누리집의 ‘이사정산’에서 하세요. 자동납부 중이면 은행에서 직접 해지해야 합니다.",
    es: "**Última factura del agua.** Al mudarte, el agua se liquida según el consumo hasta el día de la mudanza. Llama al equipo de facturas de agua de Anyang, 031-8045-2445 o 031-8045-2446, o usa 이사정산 en la web del servicio de aguas. Si pagas por transferencia automática, cancélala tú en tu banco." },
  oldbags: { sources: ["oldbags"],
    en: "**City bags from your old city.** If you moved into Anyang, you can go on using them with a sticker for new residents (전입자용 종량제봉투 인증스티커) from your dong community center (행정복지센터). Ask for it when you report the move. It is given within 1 month of the day you moved in, for no more bags than you have left. Questions: 031-8045-5448.",
    ko: "**전에 살던 곳의 종량제봉투.** 안양으로 전입했다면 동 행정복지센터에서 전입자용 종량제봉투 인증스티커를 받아 계속 쓸 수 있습니다. 전입신고를 할 때 신청하세요. 전입일로부터 1개월 이내에, 남은 봉투 수만큼만 줍니다. 문의는 031-8045-5448입니다.",
    es: "**Bolsas oficiales de tu ciudad anterior.** Si te has mudado a Anyang, puedes seguir usándolas con una pegatina para nuevos residentes (전입자용 종량제봉투 인증스티커) del centro comunitario de tu barrio (행정복지센터). Pídela al declarar la mudanza. La dan en el plazo de 1 mes desde el día de la mudanza y para no más bolsas de las que te quedan. Preguntas: 031-8045-5448." },
  finecitizen: { sources: ["registeract"],
    en: "**A late moving report, Korean citizens.** You have 14 days from the day you moved in. Without a good reason, a late report can cost up to 50,000 won (과태료). For the sum in your case, ask the city: 031-8045-7000.",
    ko: "**전입신고가 늦었을 때, 대한민국 국민.** 전입한 날부터 14일 안에 신고해야 합니다. 정당한 사유 없이 기간 안에 신고하지 않으면 5만원 이하의 과태료가 나올 수 있습니다. 내 경우의 금액은 안양시 031-8045-7000에 물어보세요.",
    es: "**Declaración tardía de la mudanza, ciudadanos coreanos.** Tienes 14 días desde el día de la mudanza. Sin una causa justificada, declarar tarde la mudanza puede costar hasta 50,000 wones (과태료). Para saber la cantidad en tu caso, pregunta a la ciudad: 031-8045-7000." },
  fineforeigner: { sources: ["latefine", "late"],
    en: "**A late moving report, registered foreign residents.** You have 15 days from the day you moved in. Not reporting can bring a criminal fine (벌금) of up to 1,000,000 won. Once the last day has passed, go to the immigration office of your area (출입국·외국인관서), which also tells you the sum in your case. The community center no longer takes the report.",
    ko: "**체류지 변경신고가 늦었을 때, 등록외국인.** 전입한 날부터 15일 안에 신고해야 합니다. 신고하지 않으면 100만원 이하의 벌금에 처해질 수 있습니다. 마지막 날이 지났으면 행정복지센터가 아니라 관할 출입국·외국인관서로 가세요. 내 경우의 금액도 그곳에 물어보세요.",
    es: "**Declaración tardía de la mudanza, residentes extranjeros registrados.** Tienes 15 días desde el día de la mudanza. No declararla puede traer una multa penal (벌금) de hasta 1,000,000 wones. Pasado el último día, ve a la oficina de inmigración de tu zona (출입국·외국인관서), que también te dice la cantidad en tu caso. El centro comunitario ya no acepta la declaración." },
  fineoverseas: { sources: ["late"],
    en: "**A late moving report, F-4 card.** You have 14 days from the day you moved. After that, go to the immigration office of your area (출입국·외국인관서). A late report can bring a fine (과태료). This site does not have the sum: ask that office.",
    ko: "**거소이전 신고가 늦었을 때, F-4.** 거소를 옮긴 날부터 14일 안에 신고해야 합니다. 지났으면 관할 출입국·외국인관서로 가세요. 과태료 대상이며, 금액은 이 사이트에 없으니 그곳에 물어보세요.",
    es: "**Declaración tardía de la mudanza, tarjeta F-4.** Tienes 14 días desde la mudanza. Después, ve a la oficina de inmigración de tu zona (출입국·외국인관서). Declarar tarde puede traer una multa (과태료). Este sitio no tiene la cantidad: pregunta en esa oficina." },
  finelease: { sources: ["leasefine"],
    en: "**A late lease report.** Not reporting a lease that has to be reported can cost 20,000 to 300,000 won (과태료), by the amount of the lease and the length of the delay. A false report costs up to 1,000,000 won. A lease has to be reported within 30 days of signing when the deposit is over 60 million won or the monthly rent over 300,000 won. For your case, ask the city: 031-8045-7000.",
    ko: "**임대차신고가 늦었을 때.** 신고 대상인 임대차계약을 신고하지 않으면 계약 금액과 지연 기간에 따라 2만원에서 30만원까지 과태료가 나올 수 있습니다. 거짓 신고는 100만원 이하입니다. 보증금이 6천만원을 넘거나 월세가 30만원을 넘으면 계약한 날부터 30일 안에 신고해야 합니다. 내 경우의 금액은 안양시 031-8045-7000에 물어보세요.",
    es: "**Declaración tardía del contrato de alquiler.** No declarar un contrato que hay que declarar puede costar de 20,000 a 300,000 wones (과태료), según el importe del contrato y el retraso. Una declaración falsa cuesta hasta 1,000,000 wones. Hay que declararlo en los 30 días siguientes a la firma si el depósito pasa de 60 millones de wones o el alquiler mensual de 300,000 wones. Para tu caso, pregunta a la ciudad: 031-8045-7000." },
  stampfee: { sources: ["movein", "stampfee", "stampwaiver"],
    en: "**Fee of the fixed-date stamp (확정일자).** At a community center in Anyang it is 600 won, plus 100 won for every 4 sheets beyond the first 4. The fee can be waived for some people, such as those on basic livelihood support (기초생활보장 수급자). If that may be you, ask the center before you pay. Online, at the Internet Registry (www.iros.go.kr), it is 500 won.",
    ko: "**확정일자 수수료.** 안양시 행정복지센터에서는 600원이고, 계약서가 4장을 넘으면 초과 4장마다 100원을 더 냅니다. 국민기초생활보장 수급자 등은 수수료를 면제받을 수 있습니다. 해당될 것 같으면 내기 전에 행정복지센터에 물어보세요. 인터넷등기소(www.iros.go.kr)에서 온라인으로 받으면 500원입니다.",
    es: "**Tarifa del sello de fecha (확정일자).** En un centro comunitario de Anyang son 600 wones, más 100 wones por cada 4 hojas a partir de las primeras 4. Algunas personas pueden quedar exentas, como quienes reciben la ayuda básica de subsistencia (기초생활보장 수급자). Si puede ser tu caso, pregunta en el centro antes de pagar. En línea, en el Registro por Internet (www.iros.go.kr), son 500 wones." },
  papers: { sources: ["foreigners", "gov24foreign"],
    en: "**Passport or residence card.** The Immigration Act says a foreign resident hands in the residence card (외국인등록증) with this report, and the office writes the new address on it (Article 36). Government24 lists the passport or the residence card, and a paper that shows you live there. So bring the residence card and that paper. Take your passport too. If you do not have the card, call 1345 first.",
    ko: "**여권과 외국인등록증.** 출입국관리법 제36조는 신고할 때 외국인등록증을 제출하여야 하고, 기관이 거기에 체류지 변경사항을 적어 돌려준다고 정합니다. 정부24에는 여권 또는 외국인등록증과 체류지 입증 서류로 나와 있습니다. 그러니 외국인등록증과 체류지 입증 서류를 가져가고, 여권도 챙기세요. 등록증이 없으면 먼저 1345에 물어보세요.",
    es: "**Pasaporte o tarjeta de residencia.** La Ley de Inmigración dice que el residente extranjero entrega su tarjeta de residencia (외국인등록증) con esta declaración, y la oficina anota en ella la nueva dirección (artículo 36). Government24 nombra el pasaporte o la tarjeta, y un documento que muestre que vives allí. Así que lleva la tarjeta y ese documento, y también el pasaporte. Si no tienes la tarjeta, llama antes al 1345." },
  unregistered: { sources: ["foreigners"],
    en: "**Not registered in Korea.** The address report in Article 36 of the Immigration Act is for registered foreign residents. This site has no rule, no last day and no fine for someone who is not registered. Ask the Immigration Contact Center: 1345.",
    ko: "**외국인등록을 하지 않은 경우.** 출입국관리법 제36조의 체류지 변경신고는 등록을 한 외국인이 합니다. 등록하지 않은 분에 대한 규정, 기한, 벌금은 이 사이트에 없습니다. 외국인종합안내센터 1345에 물어보세요.",
    es: "**Sin registro en Corea.** La declaración de dirección del artículo 36 de la Ley de Inmigración es para residentes extranjeros registrados. Este sitio no tiene ninguna norma, plazo ni multa para quien no está registrado. Pregunta al centro de atención de inmigración: 1345." },
  stamponline: { sources: ["stampfee"],
    en: "**Fixed-date stamp online.** For a housing lease you can ask for the stamp (확정일자) at the Supreme Court's Internet Registry (인터넷등기소), www.iros.go.kr. The fee there is 500 won. A request made after 16:00 on a weekday can wait until the next working day, and one made after 18:00, or on a Saturday or a public holiday, gets its date on the next working day.",
    ko: "**온라인 확정일자.** 주택 임대차계약서는 대법원 인터넷등기소(www.iros.go.kr)에서 확정일자를 신청할 수 있습니다. 수수료는 500원입니다. 평일 16시 이후에 접수되면 다음 근무일로 넘어갈 수 있고, 18시 이후나 토요일, 공휴일에 접수되면 다음 근무일에 확정일자를 받습니다.",
    es: "**Sello de fecha en línea.** Para un contrato de vivienda puedes pedir el sello (확정일자) en el Registro por Internet del Tribunal Supremo (인터넷등기소), www.iros.go.kr. Allí cuesta 500 wones. Una solicitud hecha después de las 16:00 en un día laborable puede pasar al siguiente día laborable, y una hecha después de las 18:00, o en sábado o festivo, recibe la fecha del siguiente día laborable." },
};
/** For everything this site holds no facts about. No model writes a word here. */
export const NO_FACTS = {
  en: "This site has no facts about that, so I cannot answer it. Ask the Anyang City call center: 031-8045-7000.",
  ko: "이 사이트에는 그에 대한 정보가 없어 답할 수 없습니다. 안양시 콜센터 031-8045-7000에 물어보세요.",
  es: "Este sitio no tiene datos sobre eso, así que no puedo responder. Pregunta al centro de llamadas de la ciudad de Anyang: 031-8045-7000.",
};
