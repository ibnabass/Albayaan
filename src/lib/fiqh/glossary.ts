/**
 * Glossaire français / anglais → termes arabes du fiqh malikite, pour chercher dans les textes
 * quand la question n'est pas en arabe (et comme renfort des mots-clés proposés par l'assistant).
 */
const G: [string[], string][] = [
  // Purification
  [["ablution", "ablutions", "wudu", "woudou", "wudhu"], "الوضوء"],
  [["grande ablution", "ghusl", "lavage rituel", "bain rituel", "major ablution"], "الغسل الجنابة"],
  [["tayammum", "ablution seche", "dry ablution"], "التيمم"],
  [["janaba", "impurete majeure", "major impurity"], "الجنابة الغسل"],
  [["menstrues", "regles", "menstruation", "period", "hayd"], "الحيض"],
  [["lochies", "accouchement", "postpartum", "nifas"], "النفاس"],
  [["impurete", "najasa", "souillure", "impurity"], "النجاسة"],
  [["chaussettes", "khuff", "khouff", "bottines", "socks", "leather socks"], "المسح على الخفين"],
  [["annule", "annulent", "annulation", "invalide", "nullifiers", "invalidate"], "ينقض نواقض"],
  [["eau", "water"], "الماء"],
  [["urine", "selles", "toilettes", "toilet"], "البول الحدث الاستنجاء"],
  // Prière
  [["priere", "prieres", "salat", "salah", "prayer", "prayers"], "الصلاة"],
  [["appel a la priere", "adhan", "azan", "athan", "call to prayer"], "الأذان"],
  [["iqama", "iqamah"], "الإقامة"],
  [["imam"], "الإمام"],
  [["en groupe", "jamaa", "collective", "congregation", "congregational"], "صلاة الجماعة"],
  [["vendredi", "jumua", "joumoua", "friday"], "الجمعة"],
  [["voyage", "voyageur", "travel", "traveller", "traveler"], "السفر القصر"],
  [["raccourcir", "raccourcie", "qasr", "shorten"], "القصر"],
  [["regrouper", "combiner", "jam", "combine"], "الجمع بين الصلاتين"],
  [["oubli", "oublie", "sahw", "prosternation de l oubli", "forgetfulness"], "سجود السهو"],
  [["qibla", "direction"], "القبلة"],
  [["tachahhud", "tashahhud"], "التشهد"],
  [["witr"], "الوتر"],
  [["aid", "eid", "fete"], "العيدين"],
  [["funerailles", "janaza", "defunt", "mort", "deces", "funeral", "deceased"], "الجنائز الميت"],
  [["eclipse"], "الكسوف"],
  [["pluie", "istisqa", "rain"], "الاستسقاء"],
  [["rattraper", "rattrapage", "qada", "manquee", "missed", "make up"], "القضاء الفوائت"],
  [["horaires", "heure", "temps", "times", "time"], "الوقت أوقات"],
  [["fatiha", "fatihah"], "الفاتحة أم القرآن"],
  [["genuflexion", "ruku", "inclinaison", "bowing"], "الركوع"],
  [["prosternation", "sujud", "sujood", "prostration"], "السجود"],
  [["nafila", "surerogatoire", "voluntary", "optional"], "النافلة"],
  [["tarawih", "taraweeh", "qiyam"], "قيام رمضان"],
  // Jeûne
  [["jeune", "jeuner", "sawm", "siyam", "fasting", "fast"], "الصيام"],
  [["ramadan", "ramadhan"], "رمضان الصيام"],
  [["rompre", "rupture", "iftar", "break the fast"], "الفطر"],
  [["expiation", "kaffara", "kaffarah", "expiate"], "الكفارة"],
  [["retraite spirituelle", "itikaf", "i tikaf", "retreat"], "الاعتكاف"],
  [["croissant", "lune", "nouvelle lune", "moon", "crescent"], "الهلال رؤية"],
  [["enceinte", "pregnant"], "الحامل"],
  [["allaitante", "allaitement", "nursing", "breastfeeding"], "المرضع الرضاع"],
  [["malade", "maladie", "sick", "illness"], "المريض"],
  [["vieillard", "age", "elderly"], "الشيخ الكبير"],
  // Zakat
  [["zakat", "zakah", "aumone legale", "almsgiving"], "الزكاة"],
  [["zakat al fitr", "zakat el fitr", "fitr", "fitra"], "زكاة الفطر"],
  [["or", "gold"], "الذهب"],
  [["argent metal", "silver"], "الفضة"],
  [["bijoux", "jewelry", "jewellery"], "الحلي"],
  [["betail", "troupeau", "moutons", "chameaux", "vaches", "livestock", "camels", "cattle", "sheep"], "الماشية الإبل البقر الغنم"],
  [["recolte", "cereales", "grains", "crops", "harvest"], "الحرث الحبوب"],
  [["marchandises", "commerce", "trade goods"], "عروض التجارة"],
  [["nisab"], "النصاب"],
  // Hajj
  [["hajj", "pelerinage", "pilgrimage"], "الحج"],
  [["omra", "umra", "umrah"], "العمرة"],
  [["ihram"], "الإحرام"],
  [["tawaf", "circumambulation"], "الطواف"],
  [["sai", "safa", "marwa"], "السعي بين الصفا والمروة"],
  [["arafat", "arafa"], "عرفة الوقوف"],
  [["mina", "lapidation", "jamarat", "stoning"], "رمي الجمار منى"],
  [["sacrifice", "udhiya", "oudhiya", "tabaski", "mouton de l aid"], "الضحايا الأضحية"],
  [["hady", "offrande"], "الهدي"],
  // Famille
  [["mariage", "marier", "nikah", "marriage", "marry"], "النكاح"],
  [["dot", "mahr", "sadaq", "dowry"], "الصداق"],
  [["tuteur", "wali", "guardian"], "الولي"],
  [["temoin", "temoins", "witness", "witnesses"], "الشهود البينة"],
  [["divorce", "divorcer", "repudiation", "talaq", "talak"], "الطلاق"],
  [["trois divorces", "triple divorce", "trois fois"], "الطلاق الثلاث البتة"],
  [["divorce revocable", "retour", "raja", "revocable"], "الرجعة"],
  [["khul", "khol", "divorce par compensation"], "الخلع المبارأة"],
  [["idda", "iddah", "delai de viduite", "viduite", "waiting period"], "العدة"],
  [["veuve", "widow"], "المتوفى عنها زوجها العدة"],
  [["pension", "nafaqa", "entretien", "maintenance"], "النفقة"],
  [["garde des enfants", "hadana", "custody"], "الحضانة"],
  [["polygamie", "epouses", "coepouses", "wives"], "الزوجات القسم"],
  [["ila", "serment de continence"], "الإيلاء"],
  [["zihar", "dhihar"], "الظهار"],
  [["lian", "anathème"], "اللعان"],
  [["option", "takhyir", "tamlik"], "التخيير والتمليك"],
  [["enfant", "enfants", "child", "children"], "الولد الصبي"],
  // Successions et biens
  [["heritage", "succession", "inheritance", "heritiers", "heirs"], "المواريث الفرائض"],
  [["testament", "legs", "wasiyya", "will", "bequest"], "الوصايا"],
  [["vente", "vendre", "achat", "acheter", "sale", "buy", "sell"], "البيوع البيع"],
  [["usure", "riba", "interet", "interets", "interest", "usury"], "الربا"],
  [["change", "devises", "sarf", "currency exchange"], "الصرف"],
  [["salam", "vente a terme", "forward sale"], "السلم"],
  [["pret", "emprunt", "loan"], "القرض السلف"],
  [["dette", "dettes", "debt", "debts"], "الدين المديان"],
  [["gage", "hypotheque", "pledge"], "الرهن"],
  [["location", "louer", "loyer", "salaire", "ijara", "rent", "hire"], "الإجارة الكراء"],
  [["association", "societe", "partenariat", "partnership"], "الشركة"],
  [["qirad", "mudaraba", "moudaraba"], "القراض"],
  [["don", "donation", "cadeau", "hiba", "gift"], "الهبة"],
  [["waqf", "habous", "habus", "endowment"], "الحبس الوقف"],
  [["depot", "deposit"], "الوديعة"],
  [["pret d objet", "ariya"], "العارية"],
  [["usurpation", "ghasb", "vol de bien"], "الغصب"],
  [["preemption", "shufa"], "الشفعة"],
  // Divers
  [["serment", "jurer", "yamin", "oath"], "الأيمان"],
  [["voeu", "nadhr", "vow"], "النذور"],
  [["abattage", "egorger", "dhabiha", "halal", "slaughter"], "الذبائح الذكاة"],
  [["chasse", "hunting"], "الصيد"],
  [["alcool", "vin", "khamr", "alcohol", "wine"], "الأشربة الخمر"],
  [["vol", "voleur", "theft"], "السرقة"],
  [["adultere", "zina", "fornication"], "الزنا الحد"],
  [["meurtre", "homicide", "qisas", "murder"], "القتل القصاص"],
  [["prix du sang", "diya", "blood money"], "الدية"],
  [["juge", "tribunal", "proces", "judge", "court"], "الأقضية القاضي"],
  [["preuve", "proof", "evidence"], "البينة"],
  [["esclave", "affranchissement", "slave", "manumission"], "العتق"],
  [["chien", "dog"], "الكلب"],
  [["porc", "pork", "pig"], "الخنزير"],
  [["mosquee", "mosque"], "المسجد"],
  [["coran", "quran", "koran"], "القرآن"],
  [["femme", "femmes", "woman", "women"], "المرأة"],
  [["mari", "epoux", "husband"], "الزوج"],
  [["epouse", "wife"], "الزوجة"],
];

const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ʿʾ'’`-]/g, " ").replace(/[^a-z0-9\u0600-\u06ff\s]/g, " ").replace(/\s+/g, " ").trim();

/** Termes arabes correspondant à une question en français ou en anglais (la partie arabe éventuelle est gardée telle quelle) */
export function toArabicQuery(q: string): string {
  const f = ` ${fold(q)} `;
  const out: string[] = [];
  const arabic = q.match(/[\u0600-\u06FF][\u0600-\u06FF\s]*/g);
  if (arabic) out.push(arabic.join(" "));
  // expressions longues d'abord, pour que « grande ablution » l'emporte sur « ablution »
  const entries = G.flatMap(([keys, ar]) => keys.map((k) => [fold(k), ar] as const)).sort((a, b) => b[0].length - a[0].length);
  let rest = f;
  for (const [k, ar] of entries) {
    const needle = ` ${k} `;
    if (rest.includes(needle)) { out.push(ar); rest = rest.replace(needle, " "); }
    else if (k.length >= 5 && rest.includes(` ${k}s `)) { out.push(ar); rest = rest.replace(` ${k}s `, " "); }
  }
  return [...new Set(out.join(" ").split(/\s+/).filter(Boolean))].join(" ");
}

export const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s);
