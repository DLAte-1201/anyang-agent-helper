// Which clause of a message may touch which fact. Every reader of the day of the move, the day of signing and of renting asks here first.
//
//   clause                                      move      signing     renting
//   "I do not rent", "no soy inquilino"         as read   as read     no, before anything else
//   "I have not signed the lease yet"           nothing   taken back  nothing
//   "I have not signed the job contract yet"    as read   as read     as read: it is no lease, and gets no rule of its own
//   anything else                               as read   as read     as read
//
// "As read" is what the page did before there was this table. A clause counts as "not signed yet" only when each of its words is known here:
// one word more, such as "employment", "rent or" or "any", and it is left to the readers. So a sentence nobody thought of changes nothing.

const words = (list) => new Set(list.split(" "));
const SIGNING = {
  en: {
    known: words("i we i've we've have has had haven't hasn't hadn't not didn't did do don't is isn't was wasn't been be got get no yet still actually so far just the my our a an rental rent tenancy lease contract agreement sign signed signing for of on flat apartment home house new place there there's to need"),
    no: /\b(?:not|no|\w+n't)\b|\byet to sign\b/, sign: /\bsign(?:ed|ing)?\b/, lease: /\b(?:lease|tenancy|rental (?:contract|agreement)|rent (?:contract|agreement))\b/, bare: /\b(?:contract|agreement)\b/, yet: /\b(?:yet|still|so far)\b/, own: /\b(?:the|my|our)\b/,
  },
  es: {
    known: words("yo todavía todavia aún aun no he hemos ha sido firmado firmada firmé firme firmo firmamos el la mi nuestro un contrato de del alquiler arrendamiento piso casa apartamento está esta tengo tenemos hay sin firmar"),
    no: /(?<!\p{L})(?:no|sin)(?!\p{L})/u, sign: /(?<!\p{L})firm\p{L}+/u, lease: /\bcontrato de (?:alquiler|arrendamiento)\b/, bare: /\bcontrato\b/, yet: /(?<!\p{L})(?:todavía|todavia|aún|aun)(?!\p{L})/u, own: /\b(?:el|mi|nuestro)\b/,
  },
};
/** Korean writes its endings on the word, so a whole clause is described: "아직", whose contract, the contract, "not signed". */
const SIGNING_KO = /^(?:저는|제가|우리는|저희는|사실|근데|그런데)?\s*(?:아직)?\s*(?:집|전셋집|월셋집)?\s*(임대차|월세|전세|부동산|집)?\s*계약(?:서)?(?:에|은|는|을|를|이|가|도)?\s*(?:아직)?\s*(?:도|은|는)?\s*(?:(?:서명|사인|도장)(?:을|은|도)?)?\s*(?:(?:안|못)\s?(?:했|햇|썼|맺|찍|하고|한)\S*|(?:하|쓰|맺|찍)지\s?(?:않|못)\S*|아직(?:이에요|이요|요|입니다|이야)?|전(?:이에요|입니다|이야|이라)|없(?:어요|습니다|어))?$/u, NOT_KO = /안\s?|못\s?|지\s?(?:않|못)|아직|전이|없/u;
/** Contracts, papers and signatures that belong to no home. Where one is named in the chat, "the contract" alone can mean it. */
const OTHER = /\b(?:employment|employer|jobs?|work|labou?r|internet|broadband|wifi|phone|mobile|sim|insurance|service|gym|car|loan|credit|purchase|sales?|freelance|package|parcel|deliver\w*|courier|school|nda)\b|(?<!\p{L})(?:trabajo|laboral|empleo|internet|teléfono|telefono|móvil|movil|seguro|servicio|gimnasio|coche|préstamo|prestamo|compraventa|paquete|envío|envio|escuela)(?!\p{L})|근로|고용|취업|회사|인터넷|통신|휴대폰|핸드폰|보험|헬스|대출|매매|렌터카|용역|택배|소포/iu;
/** A plain denial of being the tenant. "I do not rent" is read where homes are read; these name the person. */
const NO_TENANT = /\b(?:i am|i'm|we are|we're) not (?:a |the )?(?:tenants?|renters?)\b|(?<!\p{L})no (?:soy|somos) (?:el |la |un |una )?(?:inquilin|arrendatari)\p{L}+|(?:임차인|세입자)(?:이|가|은|는)?\s?(?:아니|아닙|아녜|아냐)/iu;

/** The clauses of a message with what stands between them. */
const partsOf = (text) => text.split(/((?<=[.!?;,\n])\s+|\s+(?:and|but|so|y|pero|e)\s+)/iu);
/** "lease" when a clause says of the lease that it is not signed yet, "bare" when it says so of "the contract" alone, or "". */
function openLease(part) {
  const plain = part.toLowerCase().replace(/[’`]/g, "'").replace(/[.!,;~\s]+$/u, "").trim(); if (!plain || /[?\d]/.test(plain)) return "";
  if (/[가-힣]/.test(plain)) { const korean = SIGNING_KO.exec(plain); return !korean || !NOT_KO.test(plain) || (/없(?:어요|습니다|어)?$/.test(plain) && !/아직/.test(plain)) ? "" : korean[1] ? "lease" : "bare"; }
  for (const { known, no, sign, lease, bare, yet, own } of Object.values(SIGNING)) {
    if (!(plain.match(/[\p{L}']+/gu) || []).every((word) => known.has(word)) || !no.test(plain)) continue;
    const signs = sign.test(plain), late = yet.test(plain) || /\byet to\b/.test(plain);
    // "No lease yet" needs its "yet": "no lease" alone says that there is none. Signing needs "yet" or "the lease": "I never signed a lease" can be an owner's.
    if (lease.test(plain)) return late || (signs && own.test(plain)) || (signs && /\bsin firmar\b/.test(plain)) ? "lease" : "";
    return bare.test(plain) || signs ? (late || (bare.test(plain) && own.test(plain)) ? "bare" : "") : "";
  }
  return "";
}
/** Whether this clause takes back the day of signing. `chat`: all messages, for "the contract" that can be another one. */
export const takesBackSigning = (part, chat = []) => { const kind = openLease(part); return kind === "lease" || (kind === "bare" && !chat.some((text) => OTHER.test(text))); };
/** The message as the reader of one fact gets it: without the clauses that may not touch it. Unchanged when there is none. */
export function heardFor(fact, text, chat = [text]) {
  if (fact === "sign") return text;
  const parts = partsOf(text); if (!parts.some((part) => takesBackSigning(part, chat))) return text;
  return parts.filter((part) => !takesBackSigning(part, chat)).join("").trim().replace(/^(?:and|but|so|y|pero|e)\s+|[,\s]+$|\s+(?:and|but|so|y|pero|e)$/giu, "");
}
/** The clauses that were taken out for the reader of homes. Where that reader hears "rents" in one of them ("the lease hasn't been signed yet", "월세 계약은 아직이에요") and nothing else is said, it holds. */
export const openClauses = (text, chat = [text]) => partsOf(text).filter((part) => takesBackSigning(part, chat));
/** Whether a message says that the lease is still to be signed. */
export const leaseOpen = (text, chat = [text]) => partsOf(text).some((part) => takesBackSigning(part, chat));
export const deniesRenting = (text) => NO_TENANT.test(text.replace(/’/g, "'"));
