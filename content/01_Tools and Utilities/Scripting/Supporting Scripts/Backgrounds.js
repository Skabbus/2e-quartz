// ===================== BACKGROUNDS.JS (AD&D 2e) =====================
// Balanserat bakgrundssystem författat för Obsidian Templater (tp.user.Backgrounds()).
// Grundat i AD&D 2e PHB (Table 36: Secondary Skills) och DMG (Table 22: Living Expenses,
// Table 60: Medieval Occupations, Table 61: Fields of Study, Table 64: Military Occupations,
// Table 66: Noble Titles, Table 68: Religious Titles, Table 71: Permanent Morale Modifiers).
//
// Designprincip: "Ibland är en bonde en bonde och har alltid varit en bonde."
// - Commoner (lvl 0): ~68% helt jordnära, ~24% vardagsbekymmer, ~8% ovanligt förflutet.
// - Classed (lvl 1-4): ~42% rak karriärväg, ~58% tydlig vändpunkt/kall + krok.
// - Classed (lvl 5+):  ~17% rak veteranbana, ~83% rik vändpunkt, ställning och krok.
// - Strikt NWP-synk: varje yrke definierar exakta NWP-namn ur Proficiencies.js
//   (guaranteedNwps + boostedNwps).

// ===================== HJÄLPFUNKTIONER =====================

function pickRandom(arr) {
	if (!arr || !arr.length) return null;
	return arr[Math.floor(Math.random() * arr.length)];
}

function pickWeighted(items) {
	let total = 0;
	for (const it of items) {
		if (it.weight > 0) total += it.weight;
	}
	if (total <= 0) return items[0] ? items[0].value : null;
	let r = Math.random() * total;
	for (const it of items) {
		if (it.weight <= 0) continue;
		if (r < it.weight) return it.value;
		r -= it.weight;
	}
	return items[items.length - 1].value;
}

function svGenitive(name) {
	if (!name) return "gudens";
	return /[sxz]$/i.test(name) ? name : name + "s";
}

function normalizeAgeStage(ageInput) {
	const s = String(ageInput || "").toLowerCase();
	if (!s) return "adult";
	if (s.includes("ancient") || s.includes("venerable") || s.includes("old") || s.includes("gammal") || s.includes("åldrig")) return "old";
	if (s.includes("middle") || s.includes("medel")) return "middle";
	if (s.includes("young") || s.includes("ung")) return "young";
	return "adult";
}

function normalizeFaithTier(faithInput) {
	const s = String(faithInput || "").toLowerCase();
	if (s.includes("fanatisk")) return 6;
	if (s.includes("zelotisk")) return 5;
	if (s.includes("hängiven")) return 4;
	if (s.includes("troende") && !s.includes("vardag")) return 3;
	if (s.includes("vardagstroende")) return 2;
	if (s.includes("passiv")) return 1;
	return 0;
}

function parseAlignmentAxes(alignment) {
	if (!alignment) return null;
	const s = String(alignment).trim().toUpperCase();
	const shortMap = {
		LG: { lc: "L", ge: "G", label: "Laglydig God" },
		NG: { lc: "N", ge: "G", label: "Neutral God" },
		CG: { lc: "C", ge: "G", label: "Kaotisk God" },
		LN: { lc: "L", ge: "N", label: "Laglydig Neutral" },
		TN: { lc: "N", ge: "N", label: "Sann Neutral" },
		N:  { lc: "N", ge: "N", label: "Sann Neutral" },
		CN: { lc: "C", ge: "N", label: "Kaotisk Neutral" },
		LE: { lc: "L", ge: "E", label: "Laglydig Ond" },
		NE: { lc: "N", ge: "E", label: "Neutral Ond" },
		CE: { lc: "C", ge: "E", label: "Kaotisk Ond" }
	};
	if (shortMap[s]) return shortMap[s];
	const lc = /LAWFUL|LAGLYDIG/.test(s) ? "L" : (/CHAOTIC|KAOTISK/.test(s) ? "C" : "N");
	const ge = /GOOD|GOD/.test(s) ? "G" : (/EVIL|OND/.test(s) ? "E" : "N");
	const code = (lc === "N" && ge === "N") ? "TN" : (lc + ge);
	return shortMap[code] || null;
}

// ===================== SAMHÄLLSKLASSER (DMG TABLE 22 & 66) =====================

const SOCIAL_TIERS = ["Utblottad", "Fattig", "Medelklass", "Välbärgad", "Adlig"];

const SOCIAL_TIER_INFO = {
	"Utblottad": { en: "Squalid",      monthlyGp: 3,   rank: 0 },
	"Fattig":    { en: "Poor",         monthlyGp: 5,   rank: 1 },
	"Medelklass":{ en: "Middle-Class", monthlyGp: 50,  rank: 2 },
	"Välbärgad": { en: "Wealthy",      monthlyGp: 200, rank: 3 },
	"Adlig":     { en: "Noble",        monthlyGp: 400, rank: 4 }
};

const TIER_KEY_ALIASES = {
	"utblottad": "Utblottad", "squalid": "Utblottad",
	"fattig": "Fattig", "poor": "Fattig",
	"medelklass": "Medelklass", "middle": "Medelklass", "middle-class": "Medelklass",
	"välbärgad": "Välbärgad", "wealthy": "Välbärgad",
	"adlig": "Adlig", "noble": "Adlig"
};

const CLASS_SOCIAL_WEIGHTS = {
	"Commoner": { Utblottad: 13, Fattig: 46, Medelklass: 34, Välbärgad: 7,  Adlig: 3 },
	"Fighter":  { Utblottad: 6,  Fattig: 28, Medelklass: 44, Välbärgad: 16, Adlig: 10 },
	"Paladin":  { Utblottad: 1,  Fattig: 8,  Medelklass: 32, Välbärgad: 36, Adlig: 28 },
	"Ranger":   { Utblottad: 12, Fattig: 40, Medelklass: 38, Välbärgad: 8,  Adlig: 4 },
	"Cleric":   { Utblottad: 4,  Fattig: 18, Medelklass: 48, Välbärgad: 24, Adlig: 10 },
	"Druid":    { Utblottad: 16, Fattig: 44, Medelklass: 34, Välbärgad: 6,  Adlig: 2 },
	"Thief":    { Utblottad: 26, Fattig: 44, Medelklass: 22, Välbärgad: 8,  Adlig: 4 },
	"Bard":     { Utblottad: 8,  Fattig: 22, Medelklass: 44, Välbärgad: 22, Adlig: 10 },
	"Wizard":   { Utblottad: 2,  Fattig: 10, Medelklass: 36, Välbärgad: 38, Adlig: 18 }
};

function pickSocialTier(className, level, isNobleFlag, profile) {
	if (isNobleFlag === true) return "Adlig";

	const base = Object.assign({}, CLASS_SOCIAL_WEIGHTS[className] || CLASS_SOCIAL_WEIGHTS["Commoner"]);

	// Högre nivå drar levnadsstandarden något uppåt
	if (level >= 5) {
		base.Utblottad *= 0.4;
		base.Fattig *= 0.65;
		base.Medelklass *= 1.15;
		base.Välbärgad *= 1.5;
		base.Adlig *= 1.2;
	} else if (level >= 2) {
		base.Utblottad *= 0.75;
		base.Medelklass *= 1.1;
		base.Välbärgad *= 1.15;
	}

	// Point 5: lokal profil kan ange egna socialTier-vikter (svenska eller engelska nycklar)
	if (profile && profile.socialTiers && typeof profile.socialTiers === "object") {
		const normalized = {};
		for (const [k, v] of Object.entries(profile.socialTiers)) {
			const mapped = TIER_KEY_ALIASES[String(k).toLowerCase()];
			if (mapped && typeof v === "number" && v >= 0) normalized[mapped] = v;
		}
		if (Object.keys(normalized).length > 0) {
			for (const t of SOCIAL_TIERS) {
				if (normalized[t] !== undefined) base[t] = normalized[t];
			}
		}
	}

	const allowedTiers = isNobleFlag === false
		? ["Utblottad", "Fattig", "Medelklass", "Välbärgad"]
		: SOCIAL_TIERS;

	return pickWeighted(allowedTiers.map(t => ({ value: t, weight: base[t] || 0 }))) || "Medelklass";
}

function pickNobleTitle(gender, className, level, ageStage) {
	const isWoman = String(gender || "").toLowerCase() === "woman" || String(gender || "").toLowerCase() === "kvinna";
	const warriorLike = className === "Fighter" || className === "Paladin" || className === "Ranger";

	const pool = [
		{ value: "Lågadel (sidogren)", weight: 32 },
		{ value: isWoman ? "Lågadlig arvtagerska" : "Lågadlig ättling", weight: ageStage === "young" ? 26 : 12 },
		{ value: "Riddare", weight: warriorLike ? (level >= 3 ? 34 : 18) : 10 },
		{ value: "Väpnare", weight: (warriorLike && (ageStage === "young" || level <= 2)) ? 20 : 2 },
		{ value: isWoman ? "Godsägarinna" : "Lågadlig godsherre", weight: ageStage === "young" ? 6 : 22 },
		{ value: "Baronet", weight: ageStage === "young" ? 4 : 14 },
		{ value: isWoman ? "Friherrinna" : "Friherre", weight: (level >= 5 || ageStage === "middle" || ageStage === "old") ? 12 : 4 },
		{ value: isWoman ? "Grevedotter" : "Greveson", weight: 6 },
		{ value: isWoman ? "Vicomtesse" : "Vicomte", weight: (level >= 6 || ageStage === "old") ? 5 : 1 }
	];
	return pickWeighted(pool);
}

// ===================== GUDOMLIGA YRKESKOPPLINGAR (18 KAMPANJGUDAR) =====================

const GOD_TAG_BOOST = {
	"Altumus":   { healing: 2.2, religious: 1.8, rural: 1.3 },
	"Urila":     { religious: 1.8, scholarly: 1.4 },
	"Reluna":    { scholarly: 2.0, religious: 1.5 },
	"Valentyia": { entertainment: 1.8, craft: 1.3, noble: 1.4 },
	"Absuum":    { scholarly: 2.8, civic: 1.5, religious: 1.5 },
	"Catun":     { military: 2.5, craft: 1.3 },
	"Zhok":      { maritime: 1.8, underworld: 1.6, wilderness: 1.4 },
	"Vilfantur": { wilderness: 2.8, rural: 2.2, healing: 1.4 },
	"Neral":     { rural: 1.8, craft: 1.6, hospitality: 1.8, healing: 1.4 },
	"Bolestus":  { healing: 2.2, scholarly: 1.5, underworld: 1.3 },
	"Mercario":  { merchant: 3.0, maritime: 1.6, civic: 1.4 },
	"Zanatus":   { craft: 3.0, mining: 1.8 },
	"Forsetus":  { civic: 2.6, military: 2.0, noble: 1.4 },
	"Khu'thal":  { wilderness: 2.2, military: 1.8 },
	"Confana":   { underworld: 1.6, religious: 1.5 },
	"Inganna":   { underworld: 2.8, entertainment: 1.6 },
	"Sanoo":     { entertainment: 2.8, underworld: 1.8 },
	"Izgimmer":  { scholarly: 3.0, arcane: 3.0 }
};

// ===================== YRKESKATALOG (PHB TAB. 36 + DMG TAB. 60/61/64/66/68) =====================
// VARJE namn i guaranteedNwps och boostedNwps matchar EXAKT NWP_RAW i Proficiencies.js.
// För att garantera att även en Commoner med låg INT (4 slots totalt) alltid har råd med
// sina guaranteedNwps har varje yrke antingen 1 NWP (kostnad 1-2 slots) eller 2 General-NWPs (kostnad 2 slots).

const OCCUPATIONS = [
	// --- LANDSBYGD, JORDBRUK & SKOG (PHB36 / DMG60) ---
	{
		id: "farmer", sv: "Bonde", en: "Farmer", source: "PHB36",
		tags: ["rural"],
		tiers: { Utblottad: 0.6, Fattig: 2.6, Medelklass: 1.6, Välbärgad: 0.2 },
		commonerWeight: 26,
		classes: { Fighter: 10, Ranger: 10, Druid: 12, Cleric: 6, Thief: 5, Bard: 5, Paladin: 4, Wizard: 3 },
		races: { Halfling: 2.2, Human: 1.2, Elf: 0.3, Dwarf: 0.3 },
		guaranteedNwps: ["Agriculture"],
		boostedNwps: ["Animal Handling", "Carpentry", "Cooking", "Brewing"],
		clothingHint: "jordfläckade stövlar och grov, väderbiten linnetunika",
		everydayWorries: [
			"Orolig över årets magra kornskörd och om förråden räcker över vintern.",
			"Ligger i långdragen tvist med grannen om gärdsgården vid bäckfåran.",
			"Behöver låna en oxe till höstplöjningen sedan den gamla blev halt."
		]
	},
	{
		id: "shepherd", sv: "Herde", en: "Shepherd", source: "DMG60",
		tags: ["rural", "wilderness"],
		tiers: { Utblottad: 0.8, Fattig: 2.4, Medelklass: 0.8 },
		commonerWeight: 12,
		classes: { Ranger: 12, Druid: 14, Fighter: 6, Cleric: 5, Bard: 6, Thief: 4 },
		races: { Halfling: 2.0, Human: 1.1, Elf: 0.6 },
		guaranteedNwps: ["Animal Handling"],
		boostedNwps: ["Animal Lore", "Direction Sense", "Fire-building", "Weaving"],
		clothingHint: "en sliten herdemantel och svag doft av fårull",
		everydayWorries: [
			"Förlorade två tackor till varg i våras och vakar nu nervöst över hjorden.",
			"Klagar på värk i knäna efter alltför många regniga nätter på hedarna."
		]
	},
	{
		id: "miller", sv: "Mjölnare", en: "Miller", source: "DMG60",
		tags: ["rural", "craft"],
		tiers: { Fattig: 0.7, Medelklass: 2.2, Välbärgad: 0.9 },
		commonerWeight: 8,
		classes: { Fighter: 5, Cleric: 5, Thief: 4, Wizard: 3, Bard: 4 },
		races: { Halfling: 1.8, Human: 1.2 },
		guaranteedNwps: ["Agriculture"],
		boostedNwps: ["Carpentry", "Engineering", "Appraising", "Cooking"],
		clothingHint: "mjöldamm i ärmvecken och ett kraftigt tygförkläde",
		everydayWorries: [
			"Kvarnhjulet knarrar illavarslande och en ny ekstock blir dyr att skaffa.",
			"Byborna mumlar om att måttet i kvarnen krympt, vilket gör hen snarstucken."
		]
	},
	{
		id: "forester", sv: "Skogvaktare", en: "Forester", source: "PHB36",
		tags: ["rural", "wilderness"],
		tiers: { Fattig: 1.6, Medelklass: 1.4 },
		commonerWeight: 9,
		classes: { Ranger: 22, Druid: 18, Fighter: 8, Thief: 6, Bard: 4 },
		races: { Elf: 2.8, "Half-elf": 1.8, Human: 1.0, Dwarf: 0.3 },
		guaranteedNwps: ["Direction Sense", "Fire-building"],
		boostedNwps: ["Tracking", "Survival", "Animal Lore", "Carpentry"],
		clothingHint: "barrstänk på manteln och lukt av kåda och skogsrök",
		everydayWorries: [
			"Har hittat tjuvjägares snaror i skogsbrynet och vet inte vem i byn som ligger bakom.",
			"Stormfällda granar har blockerat timmervägen inför höstleveransen."
		]
	},
	{
		id: "woodcutter", sv: "Skogshuggare", en: "Woodcutter", source: "DMG60",
		tags: ["rural", "wilderness"],
		tiers: { Utblottad: 0.9, Fattig: 2.2, Medelklass: 0.9 },
		commonerWeight: 10,
		classes: { Fighter: 10, Ranger: 10, Druid: 6, Thief: 4 },
		races: { Human: 1.2, Dwarf: 0.8, "Half-elf": 0.9 },
		guaranteedNwps: ["Carpentry"],
		boostedNwps: ["Fire-building", "Endurance", "Direction Sense", "Rope Use"],
		clothingHint: "träflis i skjortkragen och förhårdnade, breda händer",
		everydayWorries: [
			"Ådrog sig en seg ryggsträckning under timmerfällningen som inte vill ge med sig.",
			"Väntar fortfarande på betalning för vinterveden från en trög betald uppdragsgivare."
		]
	},
	{
		id: "hunter", sv: "Jägare", en: "Hunter", source: "PHB36",
		tags: ["wilderness", "rural"],
		tiers: { Utblottad: 0.7, Fattig: 2.0, Medelklass: 1.2 },
		commonerWeight: 10,
		classes: { Ranger: 24, Fighter: 10, Druid: 10, Thief: 8, Bard: 4 },
		races: { Elf: 2.2, "Half-elf": 1.6, Human: 1.1, Halfling: 0.9 },
		guaranteedNwps: ["Tracking"],
		boostedNwps: ["Set Snares", "Survival", "Animal Lore", "Fire-building"],
		clothingHint: "väderbitna läderkängor och en sliten skinnväska vid bältet",
		everydayWorries: [
			"Viltet har dragit djupare in i skogen i år och fällorna gapar tomma.",
			"Fogden har höjt jaktskatten och kräver hälften av varje fälld hjort."
		]
	},
	{
		id: "trapper", sv: "Pälsjägare", en: "Trapper / Furrier", source: "PHB36",
		tags: ["wilderness", "rural"],
		tiers: { Utblottad: 0.8, Fattig: 2.0, Medelklass: 1.2 },
		commonerWeight: 7,
		classes: { Ranger: 18, Thief: 10, Fighter: 7, Druid: 8 },
		races: { Human: 1.1, "Half-elf": 1.4, Elf: 1.2, Gnome: 0.9 },
		guaranteedNwps: ["Set Snares"],
		boostedNwps: ["Leatherworking", "Tracking", "Survival", "Fire-building"],
		clothingHint: "pälskantad krage och ett knippe läderremmar i bältet",
		everydayWorries: [
			"Pälspriserna har fallit efter att en stor karavan anlände söderifrån."
		]
	},
	{
		id: "fisher", sv: "Fiskare", en: "Fisher", source: "PHB36",
		tags: ["maritime", "rural"],
		tiers: { Utblottad: 1.0, Fattig: 2.4, Medelklass: 1.0 },
		commonerWeight: 12,
		classes: { Fighter: 7, Ranger: 8, Thief: 7, Cleric: 5, Bard: 5, Druid: 6 },
		races: { Human: 1.2, Halfling: 1.3, "Half-elf": 1.1, Dwarf: 0.3 },
		guaranteedNwps: ["Fishing"],
		boostedNwps: ["Rope Use", "Swimming", "Boat Piloting", "Cooking"],
		clothingHint: "saltfläckad ylletröja och lätt doft av tjära och sjö",
		everydayWorries: [
			"Det stora drivgarnet revs sönder på ett rev och måste lappas före helgen.",
			"Fångsten har varit klen sedan vattnet kallnade oväntat tidigt."
		]
	},
	{
		id: "groom", sv: "Stalldräng", en: "Groom", source: "PHB36",
		tags: ["rural", "urban"],
		tiers: { Utblottad: 1.0, Fattig: 2.2, Medelklass: 0.8 },
		commonerWeight: 8,
		classes: { Fighter: 9, Paladin: 8, Ranger: 8, Thief: 6, Bard: 4 },
		races: { Human: 1.2, Halfling: 1.4 },
		guaranteedNwps: ["Animal Handling"],
		boostedNwps: ["Riding, Land-Based", "Animal Training", "Leatherworking", "Blacksmithing"],
		clothingHint: "halmstrån vid stövelskaften och enkel, sliten linneskjorta",
		everydayWorries: [
			"En värdefull ridhäst i stallet har fått hovböld och husbonden är rasande."
		]
	},
	{
		id: "teamster", sv: "Kusk / Fraktförare", en: "Teamster / Freighter", source: "PHB36",
		tags: ["rural", "merchant"],
		tiers: { Fattig: 1.6, Medelklass: 1.8, Välbärgad: 0.4 },
		commonerWeight: 9,
		classes: { Fighter: 9, Thief: 7, Ranger: 7, Bard: 6, Cleric: 4 },
		races: { Human: 1.2, Dwarf: 1.1, Halfling: 1.2 },
		guaranteedNwps: ["Animal Handling"],
		boostedNwps: ["Riding, Land-Based", "Direction Sense", "Rope Use", "Carpentry"],
		clothingHint: "dammtäckt reserock och en tjock läderrem över axeln",
		everydayWorries: [
			"Ett vagnhjul sprack på landsvägen och nästa körning är redan försenad.",
			"Rykten om stråtrövare längs skogsvägen tvingar hen att överväga eskort."
		]
	},
	{
		id: "miner", sv: "Gruvarbetare", en: "Miner", source: "PHB36",
		tags: ["mining", "rural"],
		tiers: { Utblottad: 0.9, Fattig: 2.2, Medelklass: 1.2 },
		commonerWeight: 8,
		classes: { Fighter: 10, Cleric: 5, Thief: 5, Wizard: 3 },
		races: { Dwarf: 3.5, Gnome: 2.2, Human: 0.9, Elf: 0.2 },
		guaranteedNwps: ["Mining"],
		boostedNwps: ["Stonemasonry", "Endurance", "Direction Sense", "Blacksmithing"],
		clothingHint: "stendamm i klädfållarna och sotstrimmor kring knogarna",
		everydayWorries: [
			"Vatten har börjat sippra in i det djupaste schaktet och pumparna hinner knappt med.",
			"Gruvfogden har skurit ned på ackordet trots längre skift."
		]
	},

	// --- HANTVERK & SKRÅ (PHB36 / DMG60) ---
	{
		id: "weaver", sv: "Vävare", en: "Weaver", source: "PHB36",
		tags: ["craft", "urban", "rural"],
		tiers: { Fattig: 1.5, Medelklass: 2.0, Välbärgad: 0.5 },
		commonerWeight: 10,
		classes: { Bard: 6, Cleric: 5, Thief: 5, Wizard: 5, Fighter: 4, Druid: 4 },
		races: { Human: 1.1, Elf: 1.8, Halfling: 1.5, Gnome: 1.1 },
		guaranteedNwps: ["Weaving"],
		boostedNwps: ["Seamstress-Tailor", "Artistic Ability", "Appraising"],
		clothingHint: "lösa trådar och små garnrester fastnade i kläderna",
		everydayWorries: [
			"Ullleveransen blev fuktskadad på vägen hit och nu saknas fint garn till beställningen.",
			"Har en obetald räkning hos färgaren som måste lösas före månadsskiftet."
		]
	},
	{
		id: "tailor", sv: "Skräddare", en: "Tailor / Seamstress", source: "PHB36",
		tags: ["craft", "urban"],
		tiers: { Fattig: 1.0, Medelklass: 2.2, Välbärgad: 1.0 },
		commonerWeight: 9,
		classes: { Bard: 8, Thief: 7, Wizard: 6, Cleric: 5, Fighter: 3 },
		races: { Human: 1.1, Elf: 1.6, Halfling: 1.4, Gnome: 1.2 },
		guaranteedNwps: ["Seamstress-Tailor"],
		boostedNwps: ["Weaving", "Etiquette", "Appraising", "Artistic Ability"],
		clothingHint: "välpressad dräkt med en liten nåldyna fäst vid ärmen eller bältet",
		everydayWorries: [
			"En kräsen borgarfamilj har ändrat måtten på en festdräkt för tredje gången denna vecka."
		]
	},
	{
		id: "blacksmith", sv: "Smed", en: "Blacksmith", source: "DMG60",
		tags: ["craft", "rural", "urban"],
		tiers: { Fattig: 0.8, Medelklass: 2.4, Välbärgad: 0.9 },
		commonerWeight: 11,
		classes: { Fighter: 14, Paladin: 8, Cleric: 7, Ranger: 5, Thief: 4 },
		races: { Dwarf: 3.2, Human: 1.2, Gnome: 1.0, Elf: 0.4 },
		guaranteedNwps: ["Blacksmithing"],
		boostedNwps: ["Weaponsmithing", "Armorer", "Mining", "Endurance"],
		clothingHint: "sotfläckade händer och ett tjockt, brännmärkt läderförkläde",
		everydayWorries: [
			"Träkolspriserna har skjutit i höjden och äter upp hela vinsten i smedjan.",
			"En gnista brände sönder bälgens läder förra veckan och reparationen drar ut på tiden."
		]
	},
	{
		id: "weaponsmith", sv: "Vapensmed", en: "Weaponsmith", source: "PHB36",
		tags: ["craft", "military", "urban"],
		tiers: { Medelklass: 2.2, Välbärgad: 1.4 },
		commonerWeight: 5,
		classes: { Fighter: 14, Paladin: 10, Ranger: 6, Cleric: 4 },
		races: { Dwarf: 3.0, Human: 1.1, Elf: 1.2 },
		guaranteedNwps: ["Weaponsmithing"],
		boostedNwps: ["Blacksmithing", "Armorer", "Appraising", "Engineering"],
		clothingHint: "oljefläckade ärmar och finslipade metallspån på förklädet",
		everydayWorries: [
			"En beställning på stålklingor dröjer eftersom leveransen av gott myrmalm uteblev."
		]
	},
	{
		id: "armorer", sv: "Rustningssmed", en: "Armorer", source: "PHB36",
		tags: ["craft", "military", "urban"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.5 },
		commonerWeight: 4,
		classes: { Fighter: 12, Paladin: 10, Cleric: 4 },
		races: { Dwarf: 3.0, Human: 1.0, Gnome: 0.8 },
		guaranteedNwps: ["Armorer"],
		boostedNwps: ["Blacksmithing", "Leatherworking", "Weaponsmithing", "Appraising"],
		clothingHint: "kraftiga skinnhandskar instuckna i bältet och hammarärrade knogar",
		everydayWorries: [
			"Skrået granskar hens senaste mästarprov och en avundsjuk kollega söker fel."
		]
	},
	{
		id: "bowyer", sv: "Bågmakare", en: "Bowyer-Fletcher", source: "PHB36",
		tags: ["craft", "wilderness", "military"],
		tiers: { Fattig: 1.0, Medelklass: 2.0, Välbärgad: 0.6 },
		commonerWeight: 5,
		classes: { Ranger: 16, Fighter: 10, Thief: 6, Druid: 5 },
		races: { Elf: 2.8, "Half-elf": 1.8, Human: 1.0, Dwarf: 0.3 },
		guaranteedNwps: ["Bowyer-Fletcher"],
		boostedNwps: ["Carpentry", "Tracking", "Leatherworking", "Animal Lore"],
		clothingHint: "fina träspån i kläderna och ett knippe fjädrar i bältespåsen",
		everydayWorries: [
			"Det torkade idegransvirket slog sig i fukten och månader av arbete gick förlorat."
		]
	},
	{
		id: "carpenter", sv: "Snickare", en: "Carpenter / Cooper", source: "PHB36",
		tags: ["craft", "rural", "urban"],
		tiers: { Fattig: 1.2, Medelklass: 2.2, Välbärgad: 0.6 },
		commonerWeight: 11,
		classes: { Fighter: 8, Ranger: 6, Thief: 6, Cleric: 5, Bard: 4, Wizard: 3 },
		races: { Human: 1.2, Dwarf: 1.3, Halfling: 1.3, Gnome: 1.3 },
		guaranteedNwps: ["Carpentry"],
		boostedNwps: ["Engineering", "Stonemasonry", "Appraising", "Boat Piloting"],
		clothingHint: "sågspån i hårfästet och ett slitet tumstockssnöre i bältet",
		everydayWorries: [
			"En värdshusvärd vägrar betala fullt pris för de nya ektunnorna innan de slutat läcka.",
			"Har lovat laga takstolarna på två gårdar före höstregnen men tiden räcker inte till."
		]
	},
	{
		id: "mason", sv: "Stenhuggare / Murare", en: "Mason", source: "PHB36",
		tags: ["craft", "urban", "mining"],
		tiers: { Fattig: 1.1, Medelklass: 2.2, Välbärgad: 0.8 },
		commonerWeight: 8,
		classes: { Fighter: 9, Cleric: 6, Wizard: 4, Thief: 4 },
		races: { Dwarf: 3.2, Gnome: 1.6, Human: 1.1, Elf: 0.4 },
		guaranteedNwps: ["Stonemasonry"],
		boostedNwps: ["Engineering", "Mining", "Carpentry", "Endurance"],
		clothingHint: "kalkdamm på ärmar och skor och grova, gråfärgade fingrar",
		everydayWorries: [
			"Kalkbruket i senaste muren sprack i nattfrosten och måste göras om på egen bekostnad."
		]
	},
	{
		id: "leatherworker", sv: "Garvare / Lädermakare", en: "Leatherworker / Tanner", source: "PHB36",
		tags: ["craft", "rural", "urban"],
		tiers: { Utblottad: 0.6, Fattig: 1.8, Medelklass: 1.8 },
		commonerWeight: 8,
		classes: { Ranger: 10, Thief: 8, Fighter: 7, Druid: 6 },
		races: { Human: 1.2, Halfling: 1.3, Dwarf: 1.1 },
		guaranteedNwps: ["Leatherworking"],
		boostedNwps: ["Cobbling", "Seamstress-Tailor", "Animal Lore", "Appraising"],
		clothingHint: "svag lukt av garvsyra och ett styvt, barkfärgat skinnförkläde",
		everydayWorries: [
			"Grannarna klagar återigen hos rådet på lukten från garverikar och skrapbänkar."
		]
	},
	{
		id: "cobbler", sv: "Skomakare", en: "Cobbler / Cordwainer", source: "DMG60",
		tags: ["craft", "urban"],
		tiers: { Fattig: 1.6, Medelklass: 1.9, Välbärgad: 0.3 },
		commonerWeight: 8,
		classes: { Thief: 6, Bard: 5, Fighter: 4, Cleric: 4 },
		races: { Halfling: 1.8, Gnome: 1.5, Human: 1.1 },
		guaranteedNwps: ["Cobbling"],
		boostedNwps: ["Leatherworking", "Appraising", "Local History"],
		clothingHint: "vaxfläckade fingertoppar och ett kort läderförkläde",
		everydayWorries: [
			"Hela halva kvarteret lämnar in trasiga stövlar på krita och betalar först vid marknaden."
		]
	},
	{
		id: "potter", sv: "Krukmakare", en: "Potter", source: "DMG60",
		tags: ["craft", "rural", "urban"],
		tiers: { Fattig: 1.7, Medelklass: 1.8, Välbärgad: 0.3 },
		commonerWeight: 7,
		classes: { Druid: 6, Cleric: 5, Bard: 5, Wizard: 4, Fighter: 3 },
		races: { Human: 1.2, Halfling: 1.4, Gnome: 1.2 },
		guaranteedNwps: ["Pottery"],
		boostedNwps: ["Artistic Ability", "Fire-building", "Appraising"],
		clothingHint: "torkad ljus lera på underarmarna och nagelbanden",
		everydayWorries: [
			"Sista bränningen gick för varmt och hälften av krusen sprack i ugnen."
		]
	},
	{
		id: "glassblower", sv: "Glasblåsare", en: "Glassblower", source: "DMG60",
		tags: ["craft", "urban", "arcane"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.5 },
		commonerWeight: 4,
		classes: { Wizard: 12, Bard: 5, Thief: 4, Cleric: 4 },
		races: { Gnome: 2.4, Human: 1.1, Elf: 1.2 },
		guaranteedNwps: ["Glassblowing"],
		boostedNwps: ["Pottery", "Artistic Ability", "Alchemy", "Appraising"],
		clothingHint: "små gamla brännmärken på underarmarna och prydliga, värmetåliga ärmskydd",
		everydayWorries: [
			"En fin beställning på fönsterglas gick i kras under transporten till stadshuset."
		]
	},
	{
		id: "brewer", sv: "Bryggare", en: "Brewer / Vintner", source: "DMG60",
		tags: ["craft", "hospitality", "rural"],
		tiers: { Fattig: 0.9, Medelklass: 2.2, Välbärgad: 1.1 },
		commonerWeight: 9,
		classes: { Cleric: 7, Bard: 8, Fighter: 6, Druid: 6, Thief: 5 },
		races: { Dwarf: 2.4, Halfling: 2.4, Human: 1.1 },
		guaranteedNwps: ["Brewing"],
		boostedNwps: ["Agriculture", "Cooking", "Herbalism", "Appraising"],
		clothingHint: "söt doft av malt och humle samt fläckat linneförkläde",
		everydayWorries: [
			"Senaste tunnan höstöl surnade oförklarligt och måste kasseras före marknadsdagen."
		]
	},
	{
		id: "baker", sv: "Bagare / Kock", en: "Baker / Cook", source: "DMG60",
		tags: ["craft", "hospitality", "urban"],
		tiers: { Fattig: 1.4, Medelklass: 2.0, Välbärgad: 0.5 },
		commonerWeight: 9,
		classes: { Bard: 6, Thief: 5, Fighter: 5, Cleric: 5, Druid: 4 },
		races: { Halfling: 2.8, Human: 1.2, Gnome: 1.1 },
		guaranteedNwps: ["Cooking"],
		boostedNwps: ["Fire-building", "Brewing", "Agriculture", "Herbalism"],
		clothingHint: "mjöliga händer, varm doft av bröd och uppkavlade ärmar",
		everydayWorries: [
			"Mjölnaren har höjt priset på vetemjöl igen och kunderna knotar över mindre limpor."
		]
	},
	{
		id: "jeweler", sv: "Juvelerare / Guldsmed", en: "Jeweler", source: "PHB36",
		tags: ["craft", "merchant", "urban"],
		tiers: { Medelklass: 1.6, Välbärgad: 2.4, Adlig: 0.4 },
		commonerWeight: 4,
		classes: { Thief: 10, Wizard: 8, Bard: 8, Cleric: 4 },
		races: { Dwarf: 2.6, Gnome: 2.8, Elf: 1.6, Human: 0.9 },
		guaranteedNwps: ["Gem Cutting"],
		boostedNwps: ["Appraising", "Artistic Ability", "Blacksmithing", "Mining"],
		clothingHint: "välskurna kläder och ett litet förstoringsglas i kedja runt halsen",
		everydayWorries: [
			"Oroar sig ständigt för inbrott sedan en grannbutik länsades förra månaden."
		]
	},
	{
		id: "locksmith", sv: "Låssmed", en: "Locksmith", source: "DMG60",
		tags: ["craft", "urban"],
		tiers: { Medelklass: 2.2, Välbärgad: 1.0 },
		commonerWeight: 5,
		classes: { Thief: 16, Fighter: 5, Wizard: 5, Bard: 4 },
		races: { Gnome: 2.6, Dwarf: 2.2, Human: 1.0, Halfling: 1.2 },
		guaranteedNwps: ["Locksmithing"],
		boostedNwps: ["Blacksmithing", "Appraising", "Engineering"],
		clothingHint: "oljiga fingertoppar och ett litet knippe nyckelämnen vid bältet",
		everydayWorries: [
			"En rivaliserande smed sprider elaka rykten om att hens lås har hemliga bakdörrar."
		]
	},
	{
		id: "instrument_maker", sv: "Instrumentmakare", en: "Instrument Maker", source: "DMG60",
		tags: ["craft", "entertainment", "urban"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.1 },
		commonerWeight: 4,
		classes: { Bard: 16, Wizard: 5, Thief: 4, Cleric: 4 },
		races: { Elf: 2.0, Gnome: 1.8, "Half-elf": 1.6, Human: 1.0 },
		guaranteedNwps: ["Craft Instrument"],
		boostedNwps: ["Carpentry", "Musical Instrument", "Artistic Ability", "Singing"],
		clothingHint: "svag doft av fernissa och fina träspån på ärmarna",
		everydayWorries: [
			"Väntar på en leverans fina tarmsträngar för att kunna färdigställa en beställd luta."
		]
	},
	{
		id: "painter", sv: "Målare / Konstnär", en: "Limner / Painter", source: "PHB36",
		tags: ["craft", "entertainment", "urban"],
		tiers: { Fattig: 1.1, Medelklass: 1.8, Välbärgad: 1.3 },
		commonerWeight: 5,
		classes: { Bard: 14, Wizard: 9, Thief: 6, Cleric: 5 },
		races: { Elf: 2.2, "Half-elf": 1.6, Gnome: 1.3, Human: 1.0 },
		guaranteedNwps: ["Artistic Ability"],
		boostedNwps: ["Heraldry", "Etiquette", "Appraising", "Local History"],
		clothingHint: "svaga pigmentfläckar på manschetter och tummar",
		everydayWorries: [
			"En förmögen beställare är missnöjd med sitt porträtt och hotar hålla inne halva arvodet."
		]
	},
	{
		id: "bookbinder", sv: "Bokbindare", en: "Bookbinder", source: "DMG60",
		tags: ["craft", "scholarly", "urban"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.1 },
		commonerWeight: 4,
		classes: { Wizard: 14, Cleric: 10, Bard: 8, Thief: 4 },
		races: { Gnome: 1.8, Elf: 1.6, Human: 1.1 },
		guaranteedNwps: ["Bookbinding"],
		boostedNwps: ["Papermaking", "Reading-Writing", "Scribe", "Artistic Ability"],
		clothingHint: "lim- och bläckspår på fingrarna och prydliga, slitna arbetskläder",
		everydayWorries: [
			"Fukt i verkstadskällaren hotar förstöra ett helt parti dyrbart kalvskinn."
		]
	},
	{
		id: "shipwright", sv: "Skeppsbyggare", en: "Shipwright", source: "PHB36",
		tags: ["craft", "maritime"],
		tiers: { Fattig: 0.8, Medelklass: 2.2, Välbärgad: 1.1 },
		commonerWeight: 5,
		classes: { Fighter: 7, Ranger: 6, Thief: 5, Wizard: 4 },
		races: { Human: 1.2, Dwarf: 1.2, "Half-elf": 1.2 },
		guaranteedNwps: ["Carpentry"],
		boostedNwps: ["Seamanship", "Boat Piloting", "Rope Use", "Engineering"],
		clothingHint: "tjärfläckar på stövlarna och grov, saltstänkt arbetsjacka",
		everydayWorries: [
			"Skeppsredaren kräver att skrovet sjösätts före höststormarna men brädorna räcker knappt."
		]
	},
	{
		id: "clockmaker", sv: "Urmakare / Finmekaniker", en: "Clockmaker / Engineer", source: "DMG60",
		tags: ["craft", "scholarly", "urban"],
		tiers: { Medelklass: 1.8, Välbärgad: 1.8 },
		commonerWeight: 3,
		classes: { Wizard: 12, Thief: 9, Bard: 5, Fighter: 4 },
		races: { Gnome: 3.4, Dwarf: 1.8, Human: 0.9 },
		guaranteedNwps: ["Engineering"],
		boostedNwps: ["Locksmithing", "Blacksmithing", "Appraising", "Artistic Ability"],
		clothingHint: "mässingsdamm på förklädet och små precisionsverktyg i bröstfickan",
		everydayWorries: [
			"Ett enda mikroskopiskt kugghjul gick av efter tre veckors filande."
		]
	},

	// --- SJÖFART (PHB36 / DMG60) ---
	{
		id: "sailor", sv: "Sjöman", en: "Sailor", source: "PHB36",
		tags: ["maritime"],
		tiers: { Utblottad: 0.8, Fattig: 2.2, Medelklass: 1.4 },
		commonerWeight: 10,
		classes: { Fighter: 12, Thief: 14, Bard: 10, Ranger: 8, Cleric: 4 },
		races: { Human: 1.3, "Half-elf": 1.3, Halfling: 0.9, Dwarf: 0.4 },
		guaranteedNwps: ["Seamanship", "Rope Use"],
		boostedNwps: ["Swimming", "Navigation", "Fishing", "Gaming"],
		clothingHint: "saltblekt sjömansskjorta och grova, väderbitna knogar",
		everydayWorries: [
			"Skeppet ligger kvar i hamn på grund av motvind och hyran är nästan slut.",
			"Söker en ny besättningsplats innan vintern stänger farlederna."
		]
	},
	{
		id: "boatman", sv: "Färjekarl / Flodskeppare", en: "Boatman / Ferryman", source: "DMG60",
		tags: ["maritime", "rural"],
		tiers: { Fattig: 2.0, Medelklass: 1.5 },
		commonerWeight: 7,
		classes: { Fighter: 7, Ranger: 9, Thief: 8, Bard: 5 },
		races: { Human: 1.2, Halfling: 1.4, "Half-elf": 1.1 },
		guaranteedNwps: ["Boat Piloting"],
		boostedNwps: ["Rope Use", "Swimming", "Fishing", "Direction Sense"],
		clothingHint: "våt fåll på byxorna och en grov oljeduksmantel över axlarna",
		everydayWorries: [
			"Vårfloden slet loss landgången och har kostat flera dagars färjepengar."
		]
	},
	{
		id: "navigator", sv: "Styrman / Navigatör", en: "Navigator", source: "PHB36",
		tags: ["maritime", "scholarly"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.5 },
		commonerWeight: 4,
		classes: { Ranger: 10, Wizard: 9, Bard: 9, Fighter: 8, Thief: 8, Cleric: 4 },
		races: { Human: 1.2, "Half-elf": 1.5, Elf: 1.3 },
		guaranteedNwps: ["Navigation"],
		boostedNwps: ["Seamanship", "Cartography", "Boat Piloting", "Direction Sense"],
		clothingHint: "välskött sjörock med mässingsknappar och ett kartrör vid sidan",
		everydayWorries: [
			"En konkurrent skryter om en snabbare handelsled och hotar ta ifrån hen nästa skepp."
		]
	},

	// --- HANDEL, VÄRDSHUS & VARDAGSSERVICE (PHB36 / DMG60) ---
	{
		id: "innkeeper", sv: "Krögare / Värdshusvärd", en: "Innkeeper / Hosteler", source: "DMG60",
		tags: ["hospitality", "urban", "rural"],
		tiers: { Fattig: 0.7, Medelklass: 2.2, Välbärgad: 1.2 },
		commonerWeight: 9,
		classes: { Bard: 10, Fighter: 7, Thief: 8, Cleric: 5 },
		races: { Halfling: 2.2, Human: 1.2, Dwarf: 1.1 },
		guaranteedNwps: ["Brewing", "Cooking"],
		boostedNwps: ["Local History", "Appraising", "Gaming", "Etiquette"],
		clothingHint: "rent men välanvänt förkläde och en torkduk instucken i bältet",
		everydayWorries: [
			"Två stamgäster har supit på krita i månader och lovar betala 'nästa vecka'.",
			"Skänkrummet läcker rök ur skorstenen så fort vinden vänder mot norr."
		]
	},
	{
		id: "peddler", sv: "Gårdfarihandlare / Krämare", en: "Chapman / Peddler", source: "DMG60",
		tags: ["merchant", "rural"],
		tiers: { Utblottad: 0.7, Fattig: 2.0, Medelklass: 1.6 },
		commonerWeight: 9,
		classes: { Thief: 12, Bard: 12, Ranger: 6, Fighter: 5, Cleric: 4 },
		races: { Halfling: 2.2, Human: 1.2, Gnome: 1.4 },
		guaranteedNwps: ["Appraising"],
		boostedNwps: ["Direction Sense", "Animal Handling", "Local History", "Languages, Modern"],
		clothingHint: "sliten resekappa med många fickor och rasslande småpaket i packningen",
		everydayWorries: [
			"En mulåsna tappade packningen i ett vadställe och hälften av småvarorna förstördes."
		]
	},
	{
		id: "merchant", sv: "Köpman / Handelsman", en: "Merchant / Trader", source: "PHB36",
		tags: ["merchant", "urban"],
		tiers: { Medelklass: 1.8, Välbärgad: 2.5, Adlig: 0.6 },
		commonerWeight: 7,
		classes: { Bard: 10, Thief: 10, Cleric: 8, Wizard: 7, Fighter: 6, Paladin: 4 },
		races: { Human: 1.3, Halfling: 1.4, Dwarf: 1.2, Gnome: 1.2 },
		guaranteedNwps: ["Appraising"],
		boostedNwps: ["Languages, Modern", "Etiquette", "Administration", "Reading-Writing"],
		clothingHint: "välskuren yllekappa med diskret broderi och tung myntpung vid bältet",
		everydayWorries: [
			"En lastkrydda är två veckor försenad och handelspartnern börjar bli otålig."
		]
	},
	{
		id: "apothecary", sv: "Apotekare / Örtkännare", en: "Apothecary / Herbalist", source: "DMG60",
		tags: ["healing", "scholarly", "urban", "rural"],
		tiers: { Fattig: 0.8, Medelklass: 2.2, Välbärgad: 1.3 },
		commonerWeight: 6,
		classes: { Cleric: 14, Druid: 16, Wizard: 14, Ranger: 10, Thief: 6, Bard: 5 },
		races: { Elf: 2.0, Gnome: 1.8, "Half-elf": 1.6, Human: 1.0, Halfling: 1.2 },
		guaranteedNwps: ["Herbalism"],
		boostedNwps: ["Healing", "Brewing", "Alchemy", "Toxicology"],
		clothingHint: "små glasflaskor, örtpåsar vid bältet och skarp doft av torkade örter",
		everydayWorries: [
			"Brist på sällsynta läkeörter gör det svårt att blanda nog med febersalvor inför hösten."
		]
	},
	{
		id: "leech", sv: "Fältskär / Läkare", en: "Barber-Surgeon / Leech", source: "DMG60",
		tags: ["healing", "urban"],
		tiers: { Fattig: 0.9, Medelklass: 2.0, Välbärgad: 1.4 },
		commonerWeight: 5,
		classes: { Cleric: 16, Paladin: 8, Wizard: 10, Fighter: 6, Druid: 8 },
		races: { Human: 1.2, "Half-elf": 1.3, Gnome: 1.2 },
		guaranteedNwps: ["Healing"],
		boostedNwps: ["Anatomy", "Herbalism", "Reading-Writing"],
		clothingHint: "prydlig mörk rock med svag doft av ättika och läkesprit",
		everydayWorries: [
			"En envis hosta går runt i kvarteret och förbandslinnet håller på att ta slut."
		]
	},
	{
		id: "laborer", sv: "Grovarbetare / Bärare", en: "Laborer / Porter", source: "DMG60",
		tags: ["urban", "rural"],
		tiers: { Utblottad: 2.2, Fattig: 2.4, Medelklass: 0.4 },
		commonerWeight: 14,
		classes: { Fighter: 10, Thief: 9, Ranger: 5 },
		races: { Human: 1.3, Dwarf: 1.2 },
		guaranteedNwps: ["Rope Use"],
		boostedNwps: ["Endurance", "Carpentry", "Stonemasonry", "Local History"],
		clothingHint: "grova, lappade arbetskläder och ett tjockt rep eller bärsele över axeln",
		everydayWorries: [
			"Förmannen vid kajen har skurit ner på dagslönerna trots att skeppen är tyngre lastade.",
			"Sliter för att skrapa ihop till vinterhyran i det dragiga vindsrummet."
		]
	},
	{
		id: "beggar", sv: "Tiggare / Gatulöpare", en: "Beggar / Urchin", source: "DMG60",
		tags: ["urban", "underworld"],
		tiers: { Utblottad: 3.2, Fattig: 1.2 },
		commonerWeight: 9,
		classes: { Thief: 18, Bard: 8, Fighter: 5, Cleric: 3, Wizard: 2 },
		races: { Human: 1.2, Halfling: 1.4, "Half-elf": 1.3 },
		guaranteedNwps: ["Local History"],
		boostedNwps: ["Gaming", "Trailing", "Disguise", "Jumping"],
		clothingHint: "lappad, utsliten mantel och smutsiga tygtrasor runt vristerna",
		everydayWorries: [
			"Stadsvakten har börjat köra bort tiggare från det bästa hörnet vid marknadstorget."
		]
	},
	{
		id: "servant", sv: "Tjänare / Hushållerska", en: "Servant / Housekeeper", source: "DMG60",
		tags: ["urban", "hospitality"],
		tiers: { Utblottad: 0.9, Fattig: 2.3, Medelklass: 1.1 },
		commonerWeight: 11,
		classes: { Thief: 8, Bard: 7, Cleric: 6, Wizard: 4, Fighter: 5, Paladin: 4 },
		races: { Human: 1.2, Halfling: 1.8, "Half-elf": 1.2 },
		guaranteedNwps: ["Cooking"],
		boostedNwps: ["Etiquette", "Seamstress-Tailor", "Local History"],
		clothingHint: "enkla men välborstade hushållskläder och prydligt uppsatt hår",
		everydayWorries: [
			"Fruktan för husbondens skarpa humör efter att en porslinskanna råkade spricka."
		]
	},
	{
		id: "falconer", sv: "Djurtränare / Falkenerare", en: "Falconer / Animal Trainer", source: "DMG60",
		tags: ["wilderness", "noble"],
		tiers: { Fattig: 0.8, Medelklass: 1.8, Välbärgad: 1.2, Adlig: 0.8 },
		commonerWeight: 4,
		classes: { Ranger: 16, Druid: 12, Fighter: 7, Paladin: 6, Bard: 6 },
		races: { Elf: 2.0, "Half-elf": 1.6, Human: 1.1 },
		guaranteedNwps: ["Animal Training"],
		boostedNwps: ["Animal Handling", "Animal Lore", "Tracking", "Etiquette"],
		clothingHint: "en tjock, sliten läderhandske instucken i bältet",
		everydayWorries: [
			"En ung jaktfalk är envis och vägrar återvända på visselpipan vid blåst."
		]
	},

	// --- UNDERHÅLLNING & SPEL (PHB36 / DMG60) ---
	{
		id: "minstrel", sv: "Spelman / Trubadur", en: "Minstrel", source: "DMG60",
		tags: ["entertainment", "urban", "hospitality"],
		tiers: { Utblottad: 0.8, Fattig: 1.8, Medelklass: 1.8, Välbärgad: 0.9 },
		commonerWeight: 6,
		classes: { Bard: 34, Thief: 8, Cleric: 4, Wizard: 4, Ranger: 4 },
		activeForClasses: ["Bard"],
		races: { Elf: 1.8, "Half-elf": 2.0, Halfling: 1.5, Human: 1.1 },
		guaranteedNwps: ["Musical Instrument"],
		boostedNwps: ["Singing", "Poetry", "Local History", "Dancing"],
		clothingHint: "färgstark halsduk eller broderad väst med lätt slitna muddar",
		everydayWorries: [
			"Värdshusvärden hotar byta ut hen mot en billigare lutenist om inte publiken ökar."
		]
	},
	{
		id: "actor", sv: "Skådespelare / Gycklare", en: "Actor / Jester", source: "DMG60",
		tags: ["entertainment", "urban"],
		tiers: { Utblottad: 1.0, Fattig: 1.8, Medelklass: 1.6, Välbärgad: 0.7 },
		commonerWeight: 5,
		classes: { Bard: 28, Thief: 14, Wizard: 4 },
		activeForClasses: ["Bard"],
		races: { Human: 1.2, Gnome: 1.6, Halfling: 1.4, "Half-elf": 1.5 },
		guaranteedNwps: ["Acting"],
		boostedNwps: ["Disguise", "Juggling", "Dancing", "Ventriloquism"],
		clothingHint: "uttrycksfulla plagg med kontrasterande färgdetaljer och en teatersjal",
		everydayWorries: [
			"Teatersällskapets kassör smet med biljettpengarna efter senaste marknadsföreställningen."
		]
	},
	{
		id: "acrobat", sv: "Akrobat / Lindansare", en: "Acrobat / Tumbler", source: "DMG60",
		tags: ["entertainment", "urban"],
		tiers: { Utblottad: 1.0, Fattig: 2.0, Medelklass: 1.3 },
		commonerWeight: 4,
		classes: { Thief: 18, Bard: 16, Fighter: 5, Ranger: 4 },
		activeForClasses: ["Bard", "Thief"],
		races: { Halfling: 2.0, Elf: 1.5, "Half-elf": 1.5, Human: 1.1 },
		guaranteedNwps: ["Tumbling"],
		boostedNwps: ["Jumping", "Tighrope Walking", "Juggling", "Rope Use"],
		clothingHint: "smidiga, åtsittande tygkläder och mjuka snörskor",
		everydayWorries: [
			"En stukad fotled från förra föreställningen gör att hen haltar lätt i smyg."
		]
	},
	{
		id: "gambler", sv: "Hasardspelare", en: "Gambler", source: "PHB36",
		tags: ["entertainment", "underworld", "urban"],
		tiers: { Utblottad: 1.2, Fattig: 1.6, Medelklass: 1.6, Välbärgad: 1.2 },
		commonerWeight: 5,
		classes: { Thief: 18, Bard: 16, Fighter: 7, Wizard: 4 },
		races: { Human: 1.2, Halfling: 1.6, "Half-elf": 1.3, Gnome: 1.2 },
		guaranteedNwps: ["Gaming"],
		boostedNwps: ["Appraising", "Local History", "Prestidigitation", "Reading Lips"],
		clothingHint: "något prålig men välsliten rock och snabba, oroliga fingrar",
		everydayWorries: [
			"Hade oflyt med tärningarna förra veckan och måste undvika två bistra borgenärer."
		]
	},
	{
		id: "herald", sv: "Härold / Hovpoet", en: "Herald / Court Poet", source: "DMG60",
		tags: ["entertainment", "noble", "civic"],
		tiers: { Medelklass: 1.6, Välbärgad: 2.0, Adlig: 1.6 },
		commonerWeight: 3,
		classes: { Bard: 24, Paladin: 10, Cleric: 6, Wizard: 6, Fighter: 5 },
		activeForClasses: ["Bard"],
		races: { Human: 1.2, Elf: 1.6, "Half-elf": 1.6 },
		guaranteedNwps: ["Heraldry", "Etiquette"],
		boostedNwps: ["Poetry", "Local History", "Ancient History", "Reading-Writing"],
		clothingHint: "välskuren mantel i klara heraldiska färger med prydliga spännen",
		everydayWorries: [
			"Blandade ihop två adelsätters vapensköldar på en bankett och försöker släta över fadäsen."
		]
	},

	// --- ÄMBETEN & FÖRVALTNING (DMG CH. 12 CIVIC OFFICES) ---
	{
		id: "watchman", sv: "Stadsvakt", en: "Watchman", source: "Civic",
		tags: ["civic", "military", "urban"],
		tiers: { Fattig: 1.5, Medelklass: 2.0 },
		commonerWeight: 9,
		classes: { Fighter: 20, Paladin: 8, Ranger: 6, Thief: 5, Cleric: 4 },
		activeForClasses: ["Fighter"],
		races: { Human: 1.3, Dwarf: 1.4, "Half-elf": 1.1 },
		guaranteedNwps: ["Local History"],
		boostedNwps: ["Endurance", "Direction Sense", "Blind-fighting", "Trailing"],
		clothingHint: "sliten vaktkappa i stadens färger och en nött visselpipa i snöre",
		everydayWorries: [
			"Nattpassen i hamnkvarteren har blivit stökigare och löneutbetalningen är åter försenad."
		]
	},
	{
		id: "scribe", sv: "Skrivare / Kopist", en: "Scribe / Scrivener", source: "PHB36",
		tags: ["civic", "scholarly", "urban"],
		tiers: { Fattig: 0.7, Medelklass: 2.4, Välbärgad: 1.1 },
		commonerWeight: 6,
		classes: { Wizard: 18, Cleric: 14, Bard: 10, Thief: 7, Paladin: 4 },
		races: { Human: 1.2, Elf: 1.6, Gnome: 1.6, "Half-elf": 1.4 },
		guaranteedNwps: ["Reading-Writing"],
		boostedNwps: ["Scribe", "Bureaucracy", "Local History", "Languages, Modern"],
		clothingHint: "bläckfläckade fingertoppar och en läderväska med fjäderpennor vid höften",
		everydayWorries: [
			"Har ont i handleden och ögonen efter att ha kopierat skattelängder i dåligt talgljus."
		]
	},
	{
		id: "bailiff", sv: "Fogde / Skatteindrivare", en: "Bailiff / Tax Collector", source: "Civic",
		tags: ["civic", "urban"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.8, Adlig: 0.7 },
		commonerWeight: 4,
		classes: { Fighter: 8, Cleric: 8, Thief: 8, Paladin: 7, Bard: 5, Wizard: 5 },
		minAge: "adult",
		races: { Human: 1.3, Dwarf: 1.2 },
		guaranteedNwps: ["Bureaucracy"],
		boostedNwps: ["Administration", "Appraising", "Reading-Writing", "Local History"],
		clothingHint: "stram, mörk ämbetsrock och ett förseglat dokumentfodral i bältet",
		everydayWorries: [
			"Räkenskaperna för södra distriktet fattas trettio silver och revisorn kommer nästa vecka."
		]
	},
	{
		id: "customs_agent", sv: "Tullinspektör", en: "Customs Agent", source: "Civic",
		tags: ["civic", "merchant", "maritime"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.5 },
		commonerWeight: 4,
		classes: { Thief: 10, Fighter: 7, Cleric: 7, Bard: 7, Wizard: 5 },
		minAge: "adult",
		races: { Human: 1.3, Halfling: 1.2, "Half-elf": 1.2 },
		guaranteedNwps: ["Appraising"],
		boostedNwps: ["Bureaucracy", "Languages, Modern", "Seamanship", "Reading-Writing"],
		clothingHint: "välborstad tjänsterock och en liten mässingsvåg i bältespåsen",
		everydayWorries: [
			"Misstänker att en av kollegorna vid stadsporten tar mutor men saknar bevis."
		]
	},
	{
		id: "steward", sv: "Förvaltare / Hovmästare", en: "Steward / Chamberlain", source: "Civic",
		tags: ["civic", "noble", "urban"],
		tiers: { Medelklass: 1.5, Välbärgad: 2.2, Adlig: 1.4 },
		commonerWeight: 3,
		classes: { Cleric: 10, Bard: 9, Paladin: 8, Wizard: 7, Fighter: 6, Thief: 5 },
		minAge: "middle",
		races: { Human: 1.2, Elf: 1.3, Dwarf: 1.2 },
		guaranteedNwps: ["Administration"],
		boostedNwps: ["Etiquette", "Bureaucracy", "Heraldry", "Reading-Writing"],
		clothingHint: "oklanderligt skuren yllekappa och en nyckelring av polerad mässing",
		everydayWorries: [
			"Herrskapets fester tär hårt på godsets kassa och vinlagret sinar oroväckande snabbt."
		]
	},
	{
		id: "magistrate", sv: "Rådman / Domare", en: "Magistrate / Alderman", source: "Civic",
		tags: ["civic", "urban", "noble"],
		tiers: { Välbärgad: 2.4, Adlig: 2.0, Medelklass: 0.7 },
		commonerWeight: 2,
		classes: { Cleric: 10, Paladin: 10, Wizard: 8, Bard: 8, Fighter: 6 },
		minAge: "middle",
		races: { Human: 1.3, Dwarf: 1.2, Elf: 1.2 },
		guaranteedNwps: ["Administration"],
		boostedNwps: ["Etiquette", "Bureaucracy", "Local History", "Reading-Writing"],
		clothingHint: "tung, pälskantad ämbetskåpa och en diskret signetring",
		everydayWorries: [
			"Två mäktiga skråmästare drar i varsin ände av ett arvsmål som ingen kan döma utan att skaffa fiender."
		]
	},
	{
		id: "barrister", sv: "Sakförare / Advokat", en: "Barrister", source: "DMG60",
		tags: ["civic", "scholarly", "urban"],
		tiers: { Medelklass: 1.8, Välbärgad: 2.0, Adlig: 1.0 },
		commonerWeight: 3,
		classes: { Bard: 12, Wizard: 10, Cleric: 9, Thief: 8, Paladin: 5 },
		minAge: "adult",
		races: { Human: 1.2, Gnome: 1.4, "Half-elf": 1.3 },
		guaranteedNwps: ["Bureaucracy"],
		boostedNwps: ["Reading-Writing", "Etiquette", "Local History", "Ancient History"],
		clothingHint: "prydlig mörk mantel och en välfylld pergamentväska över axeln",
		everydayWorries: [
			"En envis klient döljer uppenbarligen viktiga fakta inför nästa veckas ting."
		]
	},

	// --- MILITÄRA BANOR (DMG TABLE 64) ---
	{
		id: "militia", sv: "Milissoldat / Fotknekt", en: "Militia / Light Footman", source: "DMG64",
		tags: ["military", "rural", "urban"],
		tiers: { Utblottad: 0.7, Fattig: 2.0, Medelklass: 1.6 },
		commonerWeight: 5,
		classes: { Fighter: 26, Ranger: 10, Paladin: 6, Thief: 6, Cleric: 4 },
		activeForClasses: ["Fighter"],
		races: { Human: 1.3, Dwarf: 1.4, Halfling: 0.8 },
		guaranteedNwps: ["Endurance"],
		boostedNwps: ["Fire-building", "Direction Sense", "Running", "Gaming"],
		clothingHint: "sliten, grov marschrock och välsmorda läderstövlar",
		everydayWorries: [
			"Trött på eviga marschövningar medan gården hemma väntar på reparationer."
		]
	},
	{
		id: "heavy_footman", sv: "Tung infanterist / Legosoldat", en: "Heavy Footman / Mercenary", source: "DMG64",
		tags: ["military"],
		tiers: { Fattig: 1.2, Medelklass: 2.2, Välbärgad: 1.0 },
		commonerWeight: 2,
		classes: { Fighter: 34, Paladin: 10, Ranger: 6, Cleric: 4, Thief: 4 },
		activeForClasses: ["Fighter"],
		races: { Dwarf: 2.0, Human: 1.3, "Half-elf": 0.9 },
		guaranteedNwps: ["Endurance"],
		boostedNwps: ["Armorer", "Weaponsmithing", "Gaming", "Blind-fighting"],
		clothingHint: "grov ylletröja med nötta axlar efter tunga remmar och ett slitet bälte",
		everydayWorries: [
			"Solden dröjer igen och vinterkvarteret kostar mer än kontraktet lovade."
		]
	},
	{
		id: "archer", sv: "Bågskytt / Armborstskytt", en: "Archer / Crossbowman", source: "DMG64",
		tags: ["military", "wilderness"],
		tiers: { Fattig: 1.4, Medelklass: 2.0, Välbärgad: 0.7 },
		commonerWeight: 2,
		classes: { Fighter: 22, Ranger: 22, Thief: 8, Paladin: 4 },
		activeForClasses: ["Fighter", "Ranger"],
		races: { Elf: 2.4, "Half-elf": 1.6, Human: 1.2, Halfling: 0.8 },
		guaranteedNwps: ["Bowyer-Fletcher"],
		boostedNwps: ["Direction Sense", "Endurance", "Tracking", "Camouflage"],
		clothingHint: "förhårdnade fingertoppar och en väderbiten, praktisk reserock",
		everydayWorries: [
			"Söker goda gåsfjädrar och vaxad lintråd för att rusta upp sin utrustning."
		]
	},
	{
		id: "cavalryman", sv: "Ryttare / Kavallerist", en: "Cavalryman", source: "DMG64",
		tags: ["military", "noble"],
		tiers: { Medelklass: 1.6, Välbärgad: 2.0, Adlig: 2.2 },
		commonerWeight: 1,
		classes: { Fighter: 24, Paladin: 26, Ranger: 12, Bard: 4 },
		activeForClasses: ["Fighter", "Paladin"],
		races: { Human: 1.4, Elf: 1.1, "Half-elf": 1.2, Dwarf: 0.2, Halfling: 0.3 },
		guaranteedNwps: ["Riding, Land-Based"],
		boostedNwps: ["Animal Handling", "Jousting", "Heraldry", "Endurance"],
		clothingHint: "höga ridstövlar med slitna skaft och en kort, välskuren ridkappa",
		everydayWorries: [
			"Fodret och skoningen för stridshästen kostar mer än någonsin."
		]
	},
	{
		id: "scout", sv: "Fältspejare / Gränsvakt", en: "Scout / Outrider", source: "DMG64",
		tags: ["military", "wilderness"],
		tiers: { Fattig: 1.4, Medelklass: 1.9, Välbärgad: 0.6 },
		commonerWeight: 2,
		classes: { Ranger: 32, Fighter: 18, Thief: 14, Druid: 6 },
		activeForClasses: ["Ranger", "Fighter"],
		races: { Elf: 2.2, "Half-elf": 1.8, Halfling: 1.5, Human: 1.1 },
		guaranteedNwps: ["Tracking"],
		boostedNwps: ["Survival", "Direction Sense", "Camouflage", "Riding, Land-Based"],
		clothingHint: "jordfärgad huvmantel med tysta, välslitna stövlar",
		everydayWorries: [
			"Har sett färska spår nära gränsvägen som ingen i garnisonen tar på allvar."
		]
	},
	{
		id: "marine", sv: "Skeppssoldat", en: "Marine", source: "DMG64",
		tags: ["military", "maritime"],
		tiers: { Fattig: 1.4, Medelklass: 2.0, Välbärgad: 0.6 },
		commonerWeight: 2,
		classes: { Fighter: 20, Thief: 10, Ranger: 8, Bard: 5 },
		activeForClasses: ["Fighter"],
		races: { Human: 1.3, "Half-elf": 1.2, Dwarf: 0.5 },
		guaranteedNwps: ["Seamanship"],
		boostedNwps: ["Rope Use", "Swimming", "Endurance", "Gaming"],
		clothingHint: "saltstänkt sjörock med uppvikta ärmar och bred läderrem",
		everydayWorries: [
			"Landpermissionen lider mot sitt slut och kaptenen ryktas vara extra sträng."
		]
	},
	{
		id: "sapper", sv: "Sappör / Belägringsingenjör", en: "Sapper / Military Engineer", source: "DMG64",
		tags: ["military", "mining", "craft"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.4 },
		commonerWeight: 1,
		classes: { Fighter: 16, Wizard: 8, Thief: 7, Cleric: 4 },
		activeForClasses: ["Fighter"],
		races: { Dwarf: 2.8, Gnome: 2.4, Human: 1.0 },
		guaranteedNwps: ["Engineering"],
		boostedNwps: ["Mining", "Stonemasonry", "Carpentry", "Endurance"],
		clothingHint: "dammiga knän, mätlinor i bältet och ett slitet ritfodral",
		everydayWorries: [
			"Försöker övertyga befälet om att borgens östra mur behöver förstärkas innan hösten."
		]
	},
	{
		id: "shieldbearer", sv: "Vapendragare / Sköldbärare", en: "Shieldbearer / Squire", source: "DMG64",
		tags: ["military", "noble"],
		tiers: { Medelklass: 1.4, Välbärgad: 1.8, Adlig: 2.4 },
		commonerWeight: 2,
		classes: { Paladin: 28, Fighter: 20, Ranger: 6, Cleric: 5 },
		activeForClasses: ["Paladin", "Fighter"],
		races: { Human: 1.4, "Half-elf": 1.1, Elf: 0.8 },
		guaranteedNwps: ["Riding, Land-Based", "Heraldry"],
		boostedNwps: ["Etiquette", "Armorer", "Jousting", "Animal Handling"],
		clothingHint: "välborstad vapentunika med prydligt polerat läderbälte",
		everydayWorries: [
			"Sliter med att hålla sin herres ridutrustning och räkenskaper fläckfria."
		]
	},

	// --- KYRKA, KLOSTER & NATURKULT (DMG TABLE 68) ---
	{
		id: "novice", sv: "Tempelnovis / Klerk", en: "Novice / Temple Clerk", source: "DMG68",
		tags: ["religious", "scholarly"],
		tiers: { Fattig: 1.2, Medelklass: 2.2, Välbärgad: 1.2, Adlig: 0.8 },
		commonerWeight: 3,
		classes: { Cleric: 28, Paladin: 12, Wizard: 6, Bard: 4 },
		activeForClasses: ["Cleric"],
		races: { Human: 1.2, Elf: 1.1, Dwarf: 1.1, "Half-elf": 1.2 },
		guaranteedNwps: ["Religion"],
		boostedNwps: ["Reading-Writing", "Local History", "Etiquette", "Healing"],
		clothingHint: "enkel, ren tempelkåpa med vävt snöre om midjan",
		everydayWorries: [
			"Har svårt att hinna med både morgonbönerna och församlingens långa bönebrev."
		]
	},
	{
		id: "almoner", sv: "Almosetjänare / Sjukvårdare", en: "Almoner / Hospitaler", source: "DMG68",
		tags: ["religious", "healing"],
		tiers: { Fattig: 1.2, Medelklass: 2.2, Välbärgad: 1.2, Adlig: 0.8 },
		commonerWeight: 3,
		classes: { Cleric: 28, Paladin: 16, Druid: 10, Bard: 4 },
		activeForClasses: ["Cleric", "Paladin"],
		races: { Human: 1.2, Halfling: 1.3, "Half-elf": 1.3 },
		guaranteedNwps: ["Healing"],
		boostedNwps: ["Religion", "Herbalism", "Local History", "Administration"],
		clothingHint: "enkel yllekåpa med rena linnebindor synliga i axelväskan",
		everydayWorries: [
			"Allmoseskrinet ekar nästan tomt inför vintern och nöden i fattigkvarteren växer."
		]
	},
	{
		id: "friar", sv: "Klostermunk / Källarmästare", en: "Friar / Cellarer", source: "DMG68",
		tags: ["religious", "rural", "hospitality"],
		tiers: { Fattig: 1.4, Medelklass: 2.0, Välbärgad: 0.8 },
		commonerWeight: 3,
		classes: { Cleric: 22, Druid: 12, Bard: 6, Fighter: 4 },
		activeForClasses: ["Cleric"],
		races: { Human: 1.2, Halfling: 1.5, Dwarf: 1.2 },
		guaranteedNwps: ["Religion"],
		boostedNwps: ["Brewing", "Agriculture", "Cooking", "Herbalism"],
		clothingHint: "grov klosterkåpa med ett välslitet repbälte",
		everydayWorries: [
			"Klostrets örtagård har drabbats av sniglar och förrådskällaren måste kalkas om."
		]
	},
	{
		id: "archivist", sv: "Skriftlärd / Klosterarkivarie", en: "Monastic Archivist", source: "DMG68",
		tags: ["religious", "scholarly"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.6, Adlig: 0.9 },
		commonerWeight: 2,
		classes: { Cleric: 24, Wizard: 16, Bard: 10 },
		activeForClasses: ["Cleric", "Wizard"],
		races: { Elf: 1.8, Gnome: 1.6, Human: 1.1, "Half-elf": 1.3 },
		guaranteedNwps: ["Reading-Writing"],
		boostedNwps: ["Religion", "Ancient History", "Bookbinding", "Languages, Ancient"],
		clothingHint: "dammiga ärmar, bläckspår och en prydlig pergamentrulle under armen",
		everydayWorries: [
			"En gammal krönika har försvunnit ur arkivet och ingen erkänner att de lånat den."
		]
	},
	{
		id: "temple_guard", sv: "Ordensriddare / Tempelväktare", en: "Knight-Militant / Temple Guard", source: "DMG68",
		tags: ["religious", "military"],
		tiers: { Medelklass: 1.8, Välbärgad: 1.8, Adlig: 2.0 },
		commonerWeight: 1,
		classes: { Paladin: 36, Cleric: 22, Fighter: 14 },
		activeForClasses: ["Paladin", "Cleric"],
		races: { Human: 1.3, Dwarf: 1.3, "Half-elf": 1.0 },
		guaranteedNwps: ["Religion"],
		boostedNwps: ["Riding, Land-Based", "Heraldry", "Endurance", "Healing"],
		clothingHint: "välskött ordensmantel i diskreta färger med rent bältesspänne",
		everydayWorries: [
			"Oroar sig för att yngre rekryter tar ordens löften alltför lättvindigt."
		]
	},
	{
		id: "grove_keeper", sv: "Lundväktare / Natursiare", en: "Grove Keeper / Seer", source: "DMG68",
		tags: ["wilderness", "religious", "healing"],
		tiers: { Utblottad: 0.9, Fattig: 2.0, Medelklass: 1.5 },
		commonerWeight: 2,
		classes: { Druid: 38, Ranger: 18, Cleric: 10 },
		activeForClasses: ["Druid", "Ranger"],
		races: { Elf: 2.4, "Half-elf": 1.8, Human: 1.0, Gnome: 1.1 },
		guaranteedNwps: ["Herbalism"],
		boostedNwps: ["Survival", "Animal Lore", "Omen Reading", "Direction Sense"],
		clothingHint: "mossgrön, väderbiten mantel med torkade kvistar och örter i bältet",
		everydayWorries: [
			"Källan i den gamla lunden har börjat sina och skogens fåglar är ovanligt tysta."
		]
	},

	// --- LÄRDOM & MAGI (DMG TABLE 61 / ARCANE) ---
	{
		id: "mage_apprentice", sv: "Magikerlärling / Studerande", en: "Mage's Apprentice", source: "Arcane",
		tags: ["arcane", "scholarly"],
		tiers: { Fattig: 0.8, Medelklass: 2.0, Välbärgad: 2.0, Adlig: 1.5 },
		commonerWeight: 0,
		classes: { Wizard: 38, Bard: 8, Cleric: 4 },
		activeForClasses: ["Wizard"],
		races: { Elf: 1.8, Gnome: 1.8, "Half-elf": 1.5, Human: 1.1 },
		guaranteedNwps: ["Spellcraft"],
		boostedNwps: ["Reading-Writing", "Arcanology", "Concentration", "Languages, Ancient"],
		clothingHint: "mörk, rymlig studiekappa med bläckstänk och små läderpåsar i bältet",
		everydayWorries: [
			"Försöker skrapa ihop silver till nytt fint bläck och pergament."
		]
	},
	{
		id: "sage", sv: "Lärd / Boklärd", en: "Sage / Scholar", source: "DMG61",
		tags: ["scholarly", "urban"],
		tiers: { Medelklass: 1.8, Välbärgad: 2.2, Adlig: 1.4 },
		commonerWeight: 2,
		classes: { Wizard: 28, Cleric: 18, Bard: 16, Druid: 6 },
		activeForClasses: ["Wizard", "Cleric", "Bard"],
		minInt: 12,
		races: { Elf: 2.0, Gnome: 2.0, "Half-elf": 1.4, Human: 1.1 },
		guaranteedNwps: ["Sage Knowledge"],
		boostedNwps: ["Reading-Writing", "Ancient History", "Languages, Ancient", "Languages, Modern"],
		clothingHint: "lång, välskuren lärdomskappa med nötta armbågar och anteckningsbok i bältet",
		everydayWorries: [
			"En kollega i grannstaden har publicerat en skrift som hånar hens livslånga teorier."
		]
	},
	{
		id: "alchemist", sv: "Alkemist", en: "Alchemist", source: "DMG60",
		tags: ["arcane", "scholarly", "craft"],
		tiers: { Medelklass: 1.8, Välbärgad: 2.2, Adlig: 0.8 },
		commonerWeight: 2,
		classes: { Wizard: 26, Cleric: 8, Thief: 6, Druid: 6 },
		activeForClasses: ["Wizard"],
		minInt: 11,
		races: { Gnome: 2.6, Elf: 1.5, Human: 1.1 },
		guaranteedNwps: ["Alchemy"],
		boostedNwps: ["Herbalism", "Glassblowing", "Reading-Writing", "Spellcraft"],
		clothingHint: "svag doft av svavel och örter samt syramärkta fingertoppar",
		everydayWorries: [
			"En glasretort sprack mitt under destilleringen och förstörde en månads dyrbara reagenser."
		]
	},
	{
		id: "cartographer", sv: "Kartograf", en: "Cartographer", source: "DMG60",
		tags: ["scholarly", "maritime", "wilderness"],
		tiers: { Medelklass: 2.2, Välbärgad: 1.5 },
		commonerWeight: 3,
		classes: { Wizard: 14, Ranger: 14, Bard: 10, Thief: 8, Cleric: 5 },
		races: { Elf: 1.6, Gnome: 1.8, "Half-elf": 1.5, Human: 1.2 },
		guaranteedNwps: ["Cartography"],
		boostedNwps: ["Navigation", "Direction Sense", "Reading-Writing", "Artistic Ability"],
		clothingHint: "ett väderbeständigt kartfodral över ryggen och kolstänk på manschetterna",
		everydayWorries: [
			"En ny kuststräcka stämmer inte alls med de gamla sjökorten och ingen betalar för ny mätning."
		]
	},
	{
		id: "astrologer", sv: "Stjärntydare / Astrolog", en: "Astrologer", source: "DMG60",
		tags: ["scholarly", "arcane", "religious"],
		tiers: { Fattig: 0.7, Medelklass: 2.0, Välbärgad: 1.6, Adlig: 0.9 },
		commonerWeight: 2,
		classes: { Wizard: 20, Cleric: 16, Druid: 12, Bard: 10 },
		activeForClasses: ["Wizard", "Cleric"],
		races: { Elf: 2.0, Gnome: 1.5, "Half-elf": 1.4, Human: 1.1 },
		guaranteedNwps: ["Omen Reading"],
		boostedNwps: ["Reading-Writing", "Ancient History", "Navigation", "Spellcraft"],
		clothingHint: "mörk mantel med diskreta stjärnmönster och en liten mässingskompass",
		everydayWorries: [
			"En adelsfamilj kräver ett lyckobådande horoskop trots att stjärnorna visar motsatsen."
		]
	},

	// --- UNDRE VÄRLDEN & SKUGGYRKEN (GUILD / DMG CH. 12) ---
	{
		id: "cutpurse", sv: "Fickstjuv / Gatutjuv", en: "Cutpurse / Street Thief", source: "Guild",
		tags: ["underworld", "urban"],
		tiers: { Utblottad: 2.2, Fattig: 2.2, Medelklass: 0.9 },
		commonerWeight: 1,
		classes: { Thief: 32, Bard: 10, Fighter: 4 },
		activeForClasses: ["Thief"],
		races: { Halfling: 2.0, Human: 1.2, "Half-elf": 1.4, Gnome: 1.2 },
		guaranteedNwps: ["Trailing"],
		boostedNwps: ["Gaming", "Local History", "Disguise", "Jumping"],
		clothingHint: "diskreta, mörka vardagskläder utan rasslande smycken",
		everydayWorries: [
			"En rivaliserande liga har börjat bevaka samma marknadsgata."
		]
	},
	{
		id: "burglar", sv: "Inbrottstjuv / Låsdyrkare", en: "Burglar", source: "Guild",
		tags: ["underworld", "urban"],
		tiers: { Utblottad: 1.0, Fattig: 2.0, Medelklass: 1.6, Välbärgad: 0.6 },
		commonerWeight: 0,
		classes: { Thief: 34, Bard: 6, Fighter: 4 },
		activeForClasses: ["Thief"],
		races: { Halfling: 2.0, Gnome: 1.6, Elf: 1.3, Human: 1.1 },
		guaranteedNwps: ["Locksmithing"],
		boostedNwps: ["Rope Use", "Jumping", "Trailing", "Appraising"],
		clothingHint: "mörk, tättsittande ylletröja och mjuka, ljudlösa läderskor",
		everydayWorries: [
			"Stadsvakten har bytt patrulltider i köpmannakvarteret."
		]
	},
	{
		id: "smuggler", sv: "Smugglare", en: "Smuggler", source: "Guild",
		tags: ["underworld", "maritime", "merchant"],
		tiers: { Fattig: 1.4, Medelklass: 2.2, Välbärgad: 1.2 },
		commonerWeight: 2,
		classes: { Thief: 24, Fighter: 10, Bard: 10, Ranger: 8 },
		activeForClasses: ["Thief"],
		races: { Human: 1.3, Halfling: 1.5, "Half-elf": 1.4 },
		guaranteedNwps: ["Boat Piloting"],
		boostedNwps: ["Seamanship", "Appraising", "Rope Use", "Direction Sense"],
		clothingHint: "saltfläckad, mörk sjörock med djupa innerfickor",
		everydayWorries: [
			"En ny, nitisk tullinspektör har ställt till trubbel nere vid de gamla bryggorna."
		]
	},
	{
		id: "fence", sv: "Hälare / Pantlånare", en: "Fence / Pawnbroker", source: "Guild",
		tags: ["underworld", "merchant", "urban"],
		tiers: { Medelklass: 2.0, Välbärgad: 1.8 },
		commonerWeight: 2,
		classes: { Thief: 22, Bard: 10, Wizard: 5, Fighter: 4 },
		activeForClasses: ["Thief"],
		races: { Human: 1.2, Halfling: 1.5, Gnome: 1.6, Dwarf: 1.1 },
		guaranteedNwps: ["Appraising"],
		boostedNwps: ["Forgery", "Local History", "Gem Cutting", "Reading Lips"],
		clothingHint: "prydlig men diskret köpmansdräkt och vaksamma ögon",
		everydayWorries: [
			"Sitter på en stulen silverbägare med alltför igenkännlig vapensköld."
		]
	},
	{
		id: "forger", sv: "Förfalskare", en: "Forger", source: "Guild",
		tags: ["underworld", "scholarly", "urban"],
		tiers: { Fattig: 1.0, Medelklass: 2.2, Välbärgad: 1.2 },
		commonerWeight: 0,
		classes: { Thief: 22, Bard: 12, Wizard: 10 },
		activeForClasses: ["Thief"],
		races: { Human: 1.2, Gnome: 1.6, "Half-elf": 1.4 },
		guaranteedNwps: ["Forgery"],
		boostedNwps: ["Reading-Writing", "Scribe", "Bureaucracy", "Cryptography"],
		clothingHint: "välvårdade, bläckstänkta fingrar och en alldaglig skrivardräkt",
		everydayWorries: [
			"Behöver ett äkta råds-sigill i vax innan veckan är slut."
		]
	},
	{
		id: "spy", sv: "Spion / Informatör", en: "Spy / Informer", source: "Guild",
		tags: ["underworld", "civic", "urban"],
		tiers: { Fattig: 1.0, Medelklass: 2.0, Välbärgad: 1.6, Adlig: 1.0 },
		commonerWeight: 0,
		classes: { Thief: 24, Bard: 18, Wizard: 8, Ranger: 6, Cleric: 4 },
		activeForClasses: ["Thief", "Bard"],
		races: { "Half-elf": 1.8, Human: 1.3, Halfling: 1.4, Elf: 1.2 },
		guaranteedNwps: ["Disguise"],
		boostedNwps: ["Reading Lips", "Trailing", "Etiquette", "Cryptography"],
		clothingHint: "helt intetsägande, lätt utbytbara vardagskläder som smälter in",
		everydayWorries: [
			"Misstänker att någon har börjat skugga hens vanliga budbärare."
		]
	},

	// --- ADLIGA ROLLER (DMG TABLE 66) ---
	{
		id: "landed_noble", sv: "Godsägare / Ättling", en: "Landed Noble", source: "DMG66",
		tags: ["noble", "civic"],
		tiers: { Adlig: 3.5, Välbärgad: 0.3 },
		commonerWeight: 12,
		classes: { Fighter: 14, Paladin: 18, Bard: 12, Wizard: 12, Cleric: 10, Ranger: 6, Thief: 4 },
		activeForClasses: ["Paladin", "Fighter", "Bard", "Wizard", "Cleric"],
		races: { Human: 1.3, Elf: 1.3, Dwarf: 1.1 },
		guaranteedNwps: ["Etiquette", "Heraldry"],
		boostedNwps: ["Riding, Land-Based", "Administration", "Local History", "Jousting"],
		clothingHint: "välskuren ylle- eller sammetsmantel med ättens signetring",
		everydayWorries: [
			"Grannbaronen tvistar om skogsgränsen och arrendeinkomsterna har sjunkit i år."
		]
	},
	{
		id: "courtier", sv: "Hovman / Diplomat", en: "Courtier / Envoy", source: "DMG66",
		tags: ["noble", "civic", "urban"],
		tiers: { Adlig: 3.0, Välbärgad: 1.4 },
		commonerWeight: 8,
		classes: { Bard: 20, Wizard: 12, Cleric: 12, Paladin: 10, Thief: 10, Fighter: 6 },
		activeForClasses: ["Bard"],
		races: { Elf: 1.6, "Half-elf": 1.6, Human: 1.3 },
		guaranteedNwps: ["Etiquette"],
		boostedNwps: ["Heraldry", "Languages, Modern", "Local History", "Dancing"],
		clothingHint: "elegant snitt, broderade manschetter och diskret parfymdoft",
		everydayWorries: [
			"Försöker avstyra en skandal kring en bråkig yngre kusin inför nästa gästabud."
		]
	},
	{
		id: "tournament_knight", sv: "Torneringsriddare", en: "Tournament Knight", source: "DMG66",
		tags: ["noble", "military"],
		tiers: { Adlig: 3.0, Välbärgad: 1.0 },
		commonerWeight: 3,
		classes: { Fighter: 24, Paladin: 28, Ranger: 4 },
		activeForClasses: ["Fighter", "Paladin"],
		races: { Human: 1.4, "Half-elf": 1.0, Elf: 0.7 },
		guaranteedNwps: ["Jousting"],
		boostedNwps: ["Riding, Land-Based", "Heraldry", "Etiquette", "Endurance"],
		clothingHint: "välvårdad vapenskjorta i ättens färger och stadiga ridstövlar",
		everydayWorries: [
			"Söker en ny sponsor inför hösttorneringen sedan stridshästen skadade sig."
		]
	}
];

// ===================== VARDAGSBEKYMMER FÖR COMMONERS (JORDNÄRA & ÖPPNA) =====================

const GENERIC_EVERYDAY_WORRIES = {
	rural: [
		"Orolig över vädret, skörden eller skicket på det som ska hålla inför nästa säsong.",
		"Ligger i en segdragen tvist med en granne om gränser, rättigheter eller gamla löften.",
		"Bär på en mindre skuld som börjar kännas mer pressande än väntat.",
		"Dras med en gammal skavank eller krämpa som gör arbetet tyngre för varje år.",
		"Bekymrad över ovanlig oro i trakten som skrämmer både folk och boskap.",
		"Försöker skrapa ihop tillräckligt för att rusta upp något som länge skjutits upp.",
		"Känner att ungdomarna lämnar trakten och undrar vem som ska ta över framöver.",
		"Irriterad på nya pålagor eller krav uppifrån som känns helt verklighetsfrånvända."
	],
	craft: [
		"Sparar ihop till en investering, avgift eller utbildning för sig själv eller en närstående.",
		"Är rädd om sitt goda rykte i skrået och sneglar vaksamt på växande konkurrens.",
		"Väntar på betalning från en trög kund som är svår att pressa öppet.",
		"Saknar en viktig råvara eller ett verktyg som blivit oväntat dyrt på sistone.",
		"Brottas med frågan om man ska hålla fast vid gamla metoder eller pröva nya.",
		"Har tagit på sig lite mer arbete än tiden egentligen räcker till för.",
		"Oroar sig över att lärlingar eller medhjälpare inte håller samma standard som förr.",
		"Funderar på att flytta sin verksamhet till en bättre plats men tvekar inför risken."
	],
	urban: [
		"Irriterad på ökade avgifter, tullar eller nyckfulla regler i stadsdelen.",
		"Försöker få ekonomin att gå ihop när kostnaderna stiger snabbare än inkomsterna.",
		"Dras med en envis trötthet eller småkrämpa som vägrar släppa taget.",
		"Bekymrad över att kvarteret blivit stökigare och mindre tryggt efter mörkrets inbrott.",
		"Hamnat i kläm i en småsint konflikt mellan grannar eller lokala makthavare.",
		"Letar efter ett bättre boende eller en stadigare inkomst utan att tappa fotfästet.",
		"Känner på sig att någon i närheten inte har rent mjöl i påsen, men vill inte blanda sig i.",
		"Försöker hjälpa en släkting eller vän på fötter utan att själv dras ner."
	],
	maritime: [
		"Klagar på hårda hamnavgifter, krångliga befäl eller nyckfulla vindar den här säsongen.",
		"Har ett gammalt löfte eller en skuld kopplad till ett fartyg eller en resa som drar ut på tiden.",
		"Oroar sig över rykten om osäkra farvatten och stigande risker till sjöss.",
		"Saknar något eller någon som blev kvar i en annan hamn.",
		"Känner att kroppen börjar ta stryk av fukt, salt och långa pass.",
		"Väntar på besked om en eftertraktad hyra eller last som kan vända säsongen."
	],
	merchant: [
		"Oroar sig över stigande skatter, osäkra vägar eller försenade leveranser.",
		"Har en affärsförbindelse som börjat krångla och lämnat pengar eller varor i limbo.",
		"Misstänker att en konkurrent sprider illvilliga rykten för att stjäla kunder.",
		"Sitter på en affärsidé eller ett parti varor som antingen kan bli en vinst eller en förlust.",
		"Försöker balansera lönsamhet mot ett rykte som är svårt att bygga men lätt att rasera.",
		"Söker en pålitlig kontakt eller eskort inför en kommande affär."
	],
	noble: [
		"Kämpar i tysthet med att upprätthålla ättens fasad trots tunnare marginaler än folk tror.",
		"Irriterad på en rivaliserande ätt eller uppkomling som tar allt mer plats i salongerna.",
		"Försöker avstyra en växande familjekonflikt innan den blir offentligt skvaller.",
		"Pressas av förväntningar på rätt allianser, giftermål eller politiska ställningstaganden.",
		"Oroar sig för att tappa inflytande i en tid då maktbalansen håller på att skifta.",
		"Söker ett diskret sätt att sköta ett känsligt ärende utan att dra in släktens namn."
	]
};

// ===================== OVANLIGT FÖRFLUTET FÖR COMMONERS (ÖPPNA KROKAR) =====================

const SPICY_COMMONER_PASTS = [
	{
		turningPoint: "Levde en gång ett farligare liv, men lade det bakom sig i hopp om lugn och anonymitet.",
		affiliation: "F.d. vapenförare eller resenär (lever lågt)",
		drive: "Vill bli lämnad ifred, men tecken tyder på att det förflutna börjar hinna ikapp."
	},
	{
		turningPoint: "Bröt upp från sin hemtrakt efter en konflikt eller kris och byggde upp livet på nytt här.",
		affiliation: null,
		drive: "Håller låg profil och lyssnar vaksamt efter nyheter från platsen hen lämnade."
	},
	{
		turningPoint: "Kom av en slump över ett udda, till synes betydelsefullt föremål och har hållit det gömt sedan dess.",
		affiliation: null,
		drive: "Försöker avgöra vem som går att lita på nog för att ta reda på vad fyndet egentligen innebär."
	},
	{
		turningPoint: "Gjorde en gång en avgörande tjänst åt någon långt högre upp i samhället och fick ett löfte i gengäld.",
		affiliation: "Har en oinlöst hållhake eller tjänst i högre kretsar",
		drive: "Väger om det är värt risken att kräva in den gamla tjänsten nu när läget hårdnar."
	},
	{
		turningPoint: "Överlevde en stor olycka eller katastrof i ungdomen och bär fortfarande spåren av den dagen.",
		affiliation: null,
		drive: "Söker svar — eller spår av någon som försvann när allt vändes upp och ner."
	},
	{
		turningPoint: "Har någon närstående på fel sida om lagen och har mer än en gång skyddat personen i tysthet.",
		affiliation: "Tyst koppling till skuggigare kretsar",
		drive: "Vill hålla sina närmaste säkra utan att dra myndigheternas ögon till sig."
	},
	{
		turningPoint: "Såg eller hörde en gång något som inte var menat för utomstående, och valde tystnad framför fara.",
		affiliation: null,
		drive: "Börjar ana att tystnaden kanske inte längre är tillräckligt skydd."
	},
	{
		turningPoint: "Gav en gång husrum åt en gåtfull främling på flykt, som lämnade kvar något oförklarligt.",
		affiliation: null,
		drive: "Vill bli av med arvet efter främlingen — eller äntligen förstå vad det rör sig om."
	},
	{
		turningPoint: "Tappade en gång en betydligt högre ställning eller förmögenhet och lärde sig börja om från botten.",
		affiliation: null,
		drive: "Bär på en stillsam längtan efter upprättelse, utan att riktigt veta om det är värt priset."
	},
	{
		turningPoint: "Bar en gång ett meddelande eller uppdrag som fick större följder än hen någonsin fick reda på.",
		affiliation: null,
		drive: "Har börjat lägga märke till små tecken på att historien inte var avslutad."
	},
	{
		turningPoint: "Var nära att välja ett helt annat, mer äventyrligt liv som ung, men något höll hen kvar.",
		affiliation: null,
		drive: "Följer resenärer och nyheter med en blandning av avund och lättnad."
	},
	{
		turningPoint: "Hjälpte en gång till att dölja ett lokalt misstag eller en skandal som alla helst vill glömma.",
		affiliation: null,
		drive: "Hoppas att det som begravts får ligga kvar — men förbereder sig utifall det grävs upp."
	}
];

// ===================== RAK KARRIÄRVÄG FÖR CLASSED NPCS (GROUNDED & ÖPPEN) =====================

function buildStraightforwardTurningPoint(className, occ, god, ageStage) {
	const gGen = svGenitive(god);
	const universalGrounded = [
		"Växte gradvis in i rollen genom långvarig rutin, lärlingskap och vardaglig nödvändighet.",
		"Följde ett naturligt steg från sin uppväxt utan något enskilt dramatiskt brott.",
		"Plockades upp av en äldre läromästare i närheten och har byggt vidare på den grunden sedan dess.",
		"Valde den här banan av ren pragmatism när andra vägar visade sig smalare.",
		"Började i liten skala i hemtrakten och har långsamt arbetat sig uppåt genom egen envishet."
	];
	const byClass = {
		Fighter: [
			"Tog tjänst som vakt eller soldat tidigt och formades av år av drill och vaktpass.",
			"Följde familjens eller traktens tradition av vapentjänst utan större åthävor.",
			"Lärde sig slåss av praktiska skäl i en hård omgivning och fastnade i rollen.",
			"Gick från enklare eskort- och vaktuppdrag till att göra svärdet till sitt stadiga levebröd."
		],
		Paladin: [
			`Fostrades tidigt i ${gGen} tjänst och växte lugnt in i eden och ansvaret.`,
			"Gick den klassiska vägen via väpnartjänst, prövningar och tyst hängivenhet.",
			`Sökte sig till ${gGen} orden av övertygelse snarare än någon enskild kris.`,
			"Uppmuntrades från unga år att förena tro, disciplin och försvar av de svagare."
		],
		Ranger: [
			"Vuxit upp nära vildmarken och naturligt axlat rollen som stigfinnare och spejare.",
			"Lärde sig skog, spår och överlevnad av äldre vägvisare i gränstrakten.",
			"Trivdes alltid bättre bortom stadsmurarna och gjorde vildmarksvanan till sitt kall.",
			"Har i åratal rört sig i utmarkerna som budbärare, jägare eller tyst väktare."
		],
		Cleric: [
			`Skickades som ung till ${gGen} tempel och växte stillsamt in i kallelsen.`,
			`Har tjänat ${god || "sin gud"} genom vardaglig pliktkänsla, studier och omsorg om församlingen.`,
			`Fann en naturlig hemvist i ${gGen} lära och steg gradvis i graderna.`,
			"Tog över uppgifter i lokala helgedomar och fördjupade sin tro steg för steg."
		],
		Druid: [
			"Lärde sig naturens rytm och lagar genom långvarig lära hos en äldre väktare.",
			"Har stillsamt vigt sitt liv åt balansen i utmarkerna utan dramatik.",
			"Sökte sig bort från städernas larm och fann sin plats i den gamla naturtraditionen.",
			"Växte upp nära heliga marker och ärvde ansvaret att hålla vakt över dem."
		],
		Thief: [
			"Vuxit upp i hårda kvarter och lärt sig yrket steg för steg genom ren överlevnad.",
			"Halkade gradvis in i skuggaffärer när ärligt arbete aldrig riktigt räckte till.",
			"Lärde sig knepen av äldre gillesfolk och har hållit sig flytande på smidighet och omdöme.",
			"Upptäckte tidigt en talang för att gå obemärkt förbi — och gjorde det till ett levebröd."
		],
		Bard: [
			"Gick som lärling hos en kringresande berättare eller musiker och har fortsatt på den vägen.",
			"Skolades i röst, retorik och traditioner och lever på sin förmåga att läsa ett rum.",
			"Hittade tidigt en publik i värdshus och salonger och lärde sig försörja sig på ord och toner.",
			"Reste runt i ungdomen för att samla visor, nyheter och kontakter — och stannade i rollen."
		],
		Wizard: [
			"Visade tidig fallenhet för studier och genomförde en ordnad lärlingstid hos en mästare.",
			"Arbetade tålmodigt med avskrifter, teori och övning tills konsten började svara.",
			"Fick tillgång till böcker och undervisning genom familj, beskyddare eller ren ihärdighet.",
			"Såg magin som ett hantverk bland andra och har slipat den metodiskt över tid."
		]
	};
	const pool = (byClass[className] || byClass.Fighter).concat(universalGrounded);
	let line = pickRandom(pool);
	if (ageStage === "old" && Math.random() < 0.45) {
		line = line.replace(/\.$/, " och bär nu på årtionden av tyst rutin.");
	}
	return line;
}

// ===================== ÖPPNA VÄNDPUNKTER / AVSTAMP FÖR CLASSED NPCS =====================

function buildDramaticTurningPoint(className, occ, isFormerTrade, god, level, socialTier) {
	const gGen = svGenitive(god);
	const shortTrade = occ.sv.split(" / ")[0].toLowerCase();
	const tradePrefix = isFormerTrade ? `Lämnade livet som ${shortTrade} efter att ` : "";

	const universalCatalysts = [
		`${tradePrefix || "Bröt upp från sitt tidigare liv efter att "}ett svek eller en konflikt gjort det omöjligt att stanna kvar.`,
		`${tradePrefix || "Ändrade riktning helt efter att "}ha drabbats av en tung förlust eller plötslig kris.`,
		"Plockades upp tidigt av en mentor eller beskyddare som såg en oväntad talang.",
		"Drevs in på den här banan av skulder, nöd eller ett misstag som fortfarande gör sig påmint.",
		"Valde självmant bort en tryggare väg i jakt på frihet, makt eller större mening.",
		"Kom över något — ett föremål, en hemlighet eller en möjlighet — som ändrade allt.",
		"Hamnade mitt i en lokal konflikt och upptäckte vad hen faktiskt var kapabel till.",
		"Fick en avgörande insikt efter en nära-döden-upplevelse eller ett hårt bakslag.",
		"Tvingades fly eller gå under jorden efter att ha trampat fel person på tårna.",
		"Tog över ansvaret när någon viktig i närheten föll ifrån eller försvann.",
		"Kände sig kvävd av familjens eller skråets förväntningar och slog in på en egen väg.",
		"Blev indragen i ett uppdrag som började litet men växte långt bortom kontroll.",
		"Förödmjukades eller blev förbisedd en gång för mycket och beslöt att aldrig stå maktlös igen.",
		"Gjorde ett medvetet vägval för att skydda någon eller något som inte kunde försvara sig självt.",
		"Råkade befinna sig på fel plats vid fel tid — och kom ut på andra sidan som en annan människa.",
		"Hade egentligen siktet inställt på något helt annat, men omständigheterna styrde om kursen.",
		"Blev vittne till något som raserade gamla föreställningar om hur världen fungerar.",
		"Lät nyfikenhet eller övermod föra hen över en gräns det inte gick att backa tillbaka ifrån.",
		"Gav ett löfte i ett trängt läge som sedan kom att forma resten av livet.",
		"Upptäckte att den gamla rollen inte längre räckte till när tiderna hårdnade.",
		"Släppte taget om sitt gamla namn eller rykte för att kunna börja om på egna villkor.",
		"Fick en andra chans av någon som egentligen inte hade någon skyldighet att ge den."
	];

	const classCatalysts = {
		Fighter: [
			`${tradePrefix || "Tog till vapen efter att "}oroligheter eller våld kommit alltför nära hemmet.`,
			"Lämnade en tidigare tjänst eller grupp efter en bitter oenighet om heder eller order.",
			"Överlevde en strid eller ett bakhåll som satte djupa spår i synen på både mod och överlevnad.",
			"Upptäckte en oväntad kyla under press och insåg att stål talar tydligare än ord.",
			"Blev utmanad eller prövad offentligt och har sedan dess slipat sin skicklighet målmedvetet.",
			"Anlitades för ett enkelt skyddsuppdrag som snabbt förvandlades till något långt allvarligare."
		],
		Paladin: [
			`Fann sitt kall i ${gGen} namn efter en prövning där tron var det enda som höll.`,
			"Sade emot orättvisor i sin egen omgivning och valde eden framför bekvämlighet.",
			`${tradePrefix || "Svor sin ed efter att "}ha sett oskyldiga lämnas utan skydd när makten tittade bort.`,
			"Räddades eller vägleddes i ett avgörande ögonblick och lovade att föra hjälpen vidare.",
			"Upplevde ett stillsamt men omvälvande tecken som gjorde tvivel omöjligt.",
			"Bar länge på skuld över något som hänt tidigare och sökte försoning genom tjänst."
		],
		Ranger: [
			`${tradePrefix || "Sökte sig ut i vildmarken efter att "}ett hot utifrån slagit mot bygden.`,
			"Tvingades klara sig helt på egen hand ute i naturen och kom aldrig riktigt tillbaka till stadslivet.",
			"Valde utmarkernas frihet efter att ha hamnat på kant med lokala makthavare.",
			"Började följa ett spår eller ett hot som ingen annan ville eller vågade ta på allvar.",
			"Hittade sin egentliga tillhörighet i gränslandet snarare än bakom murar och lagar.",
			"Förlorade något viktigt till vildmarken — eller till dem som gömmer sig där — och svor att lära sig dess regler."
		],
		Cleric: [
			`${tradePrefix ? `${tradePrefix}ha sökt tröst i ` : "Sökte sig till "}${gGen} tempel efter en kris där bönen kändes som sista utvägen.`,
			`Fick ett starkt personligt kall som drog hen djupare in i ${gGen} tjänst.`,
			`Tog över en mantel eller ett ansvar inom ${gGen} krets tidigare än planerat.`,
			`Blev desillusionerad av världslig makt och vände sig till ${god || "tron"} för riktning.`,
			"Upplevde något oförklarligt som bara lät sig tolkas genom tron.",
			`Fann fristad hos ${gGen} församling när det gamla livet rämnade.`
		],
		Druid: [
			`${tradePrefix || "Vände staden ryggen efter att "}ha sett människors framfart skada något oersättligt.`,
			"Kom i kontakt med gamla naturkrafter i ett utsatt läge och blev kvar i den gamla läran.",
			"Fick en stark upplevelse i vildmarken som gjorde vardagspolitik och handel meningslösa.",
			"Togs om hand av en avsides levande väktare och stannade kvar för att föra arvet vidare.",
			"Kände en växande obalans i trakten som ingen annan verkade lägga märke till.",
			"Bröt med stadens regler och sökte en mer ursprunglig ordning ute i markerna."
		],
		Thief: [
			`${tradePrefix || "Hamnade i skuggorna sedan "}en ekonomisk smäll eller orättvisa ryckt undan marken.`,
			"Lärde sig både knep och misstro efter att ha hamnat i kläm med lagen.",
			"Fångades upp av någon i undre världen som såg nytta i snabba händer eller skarpt öga.",
			"Insåg efter ett desperat tilltag att hemligheter och smidighet betalar bättre än ärligt slit.",
			"Tröttnade på att reglerna alltid tycktes gynna dem som redan satt på toppen.",
			"Använde sin förmåga att smälta in för att ta sig ur en knipa — och slutade aldrig."
		],
		Bard: [
			`${tradePrefix || "Gav sig ut på vägarna efter att "}ett oförsiktigt ord eller rykte stängt gamla dörrar.`,
			"Smittades av rastlöshet efter ett möte med resande och lämnade hemtrakten bakom sig.",
			"Snackade sig ur en farlig situation och insåg att rätt ord i rätt ögonblick väger tyngre än stål.",
			"Flydde från förväntningar som kändes för trånga och gjorde berättandet till sin frihet.",
			"Började samla på historier, visor och skvaller som både försörjning och skyddsnät.",
			"Upptäckte att dörrar öppnas lättare med charm och minne än med våld eller börd."
		],
		Wizard: [
			`${tradePrefix || "Drogs till magin efter att "}ha kommit i kontakt med en gåtfull text eller artefakt.`,
			"Tvingades bryta upp från sin tidigare studiemiljö efter en konflikt eller ett misslyckat försök.",
			"Saknade rätt börd eller kontakter och har fått kämpa sig till varje bit kunskap på egen hand.",
			"Drabbades av en outsläcklig nyfikenhet efter ett oväntat möte med det okända.",
			"Såg magin som den enda vägen till verkligt oberoende och började studera i det tysta.",
			"Ärvde fragment av någons gamla forskning och kunde inte låta bli att försöka slutföra den."
		]
	};

	const pool = (classCatalysts[className] || []).concat(universalCatalysts);
	let result = pickRandom(pool);
	if (level >= 6 && Math.random() < 0.35) {
		result += " Har sedan dess byggt upp ett stadigt rykte i trakten.";
	} else if (socialTier === "Adlig" && Math.random() < 0.25) {
		result += " Släkten ser fortfarande med blandade känslor på vägvalet.";
	}
	return result;
}

// ===================== TILLHÖRIGHETER (AFFILIATIONS) =====================

function buildAffiliation(className, occ, god, level, socialTier, isGrounded, isFormerTrade, profile) {
	// Point 5: lokala fraktioner har chans att injiceras direkt!
	if (profile && Array.isArray(profile.localFactions) && profile.localFactions.length > 0) {
		const localChance = (className === "Commoner") ? 0.35 : 0.45;
		if (Math.random() < localChance) {
			const f = pickRandom(profile.localFactions);
			if (level >= 5) return `${f} (betrodd veteran)`;
			return f;
		}
	}

	const gGen = svGenitive(god);
	const rankTag = level >= 7 ? " (hög ställning)" : (level >= 5 ? " (erfaren medlem)" : "");

	// Sällsynta sekter/ordnar från 02_Homebrew/02_Religion/Gudarna/ — ENBART för Clerics & Paladins och med låg sannolikhet (~18%)
	if ((className === "Cleric" || className === "Paladin") && god && !isGrounded) {
		const GOD_SECTS = {
			"Absuum": [
				{ name: "Minnesbevararna", heading: "Minnesbevararna (Chronos-arkivarna)", w: 3 },
				{ name: "Sanningssökarna", heading: "Sanningssökarna", w: 2 },
				{ name: "Censur-orden", heading: "Censur-orden", w: 1.2, paladinOk: false }
			],
			"Altumus": [
				{ name: "Vårdarna av de Första Skotten", heading: "Vårdarna av de Första Skotten", w: 3 },
				{ name: "Den Eviga Solens Sällskap", heading: "Den Eviga Solens Sällskap", w: 2.5 },
				{ name: "Ordningens Arkitekter", heading: "Ordningens Arkitekter", w: 2.5 }
			],
			"Bolestus": [
				{ name: "Symptomens Arkivarier", heading: "Symptomens Arkivarier", w: 3, paladinOk: false },
				{ name: "De Immunas Sällskap", heading: "De Immunas Sällskap", w: 2, paladinOk: false },
				{ name: "Den Växande Miasman", heading: "Den Växande Miasman", w: 0.8, paladinOk: false }
			],
			"Catun": [
				{ name: "Höjdens Vandrare", heading: "Höjdens Vandrare", w: 3 },
				{ name: "Järnkedjans Brödraskap", heading: "Järnkedjans Brödraskap", w: 2.2 },
				{ name: "Tronskiftarna", heading: "Tronskiftarna", w: 1.2, paladinOk: false }
			],
			"Confana": [
				{ name: "Försoningsordnarna", heading: "Försoningsordnarna", w: 3, paladinOk: false },
				{ name: "Minnesbevararna", heading: "Minnesbevararna", w: 2, paladinOk: false },
				{ name: "Sönderfallets Väktare", heading: "Sönderfallets Väktare", w: 0.8, paladinOk: false }
			],
			"Forsetus": [
				{ name: "De Oförställda", heading: "De Oförställda (Institutionella grenen)", w: 4 },
				{ name: "Domstolens Skugga", heading: "Domstolens Skugga", w: 1.5, paladinOk: false },
				{ name: "Forsetus Blodsbröder", heading: "Forsetus Blodsbröder", w: 1.2 }
			],
			"Inganna": [
				{ name: "Skugghandlarna", heading: "Skugghandlarna", w: 2.5, paladinOk: false },
				{ name: "Ormtungorna", heading: "Ormtungorna", w: 2, paladinOk: false },
				{ name: "De Tysta Viskarna", heading: "De Tysta Viskarna", w: 0.9, paladinOk: false }
			],
			"Izgimmer": [
				{ name: "Månsigillets Kollegium", heading: null, w: 3.5 },
				{ name: "Kodex-sökarna", heading: null, w: 2 },
				{ name: "Palimpsest-orden", heading: null, w: 1, paladinOk: false }
			],
			"Khu'thal": [
				{ name: "Vaksamhetens Väktare", heading: "Vaksamhetens Väktare", w: 3 },
				{ name: "Smärtans Profeter", heading: "Smärtans Profeter", w: 1.5, paladinOk: false },
				{ name: "Panikens Arkitekter", heading: "Panikens Arkitekter", w: 0.8, paladinOk: false }
			],
			"Mercario": [
				{ name: "Räknemästarnas Orden", heading: "Räknemästarnas Orden", w: 3.5 },
				{ name: "Avtalsbrytarna", heading: "Avtalsbrytarna (Inquisitors of the Clause)", w: 1.5 },
				{ name: "Skuggväxlarna", heading: "Skuggväxlarna", w: 0.9, paladinOk: false }
			],
			"Neral": [
				{ name: "Härdens Väktare", heading: "Härdens Väktare", w: 4 },
				{ name: "Arvtagarna", heading: "Arvtagarna", w: 1.5, paladinOk: false },
				{ name: "Blodsfejden", heading: "Blodsfejden (De Gråtande Mödrarna)", w: 0.7, paladinOk: false }
			],
			"Reluna": [
				{ name: "Pendelns Väktare", heading: "Pendelns Väktare", w: 3.5 },
				{ name: "De Blinda Vävarna", heading: "De Blinda Vävarna", w: 1.5 },
				{ name: "Slumpens Profeter", heading: "Slumpens Profeter", w: 1, paladinOk: false }
			],
			"Sanoo": [
				{ name: "Spegelvändarna", heading: "Spegelvändarna", w: 2.5, paladinOk: false },
				{ name: "Gökarna", heading: "Gökarna (De infiltrerande clownerna)", w: 1.2, paladinOk: false },
				{ name: "De Tomma Skallarna", heading: "De Tomma Skallarna", w: 0.7, paladinOk: false }
			],
			"Urila": [
				{ name: "Sista Andetagets Brödraskap", heading: "Sista Andetagets Brödraskap", w: 4 },
				{ name: "Ossuariets Väktare", heading: "Ossuariets Väktare", w: 2.5 },
				{ name: "Korpbästarna", heading: "Skördesekts-Extremisterna (Korpbästarna)", w: 0.6, paladinOk: false }
			],
			"Valentyia": [
				{ name: "Amor Vincit", heading: "Amor Vincit", w: 3.5 },
				{ name: "Sorgeföljet", heading: "Sorgeföljet", w: 2.5 },
				{ name: "De Fria Hjärtana", heading: "De Fria Hjärtana", w: 1.5, paladinOk: false }
			],
			"Vilfantur": [
				{ name: "Det Tysta Kretsloppet", heading: "Det Tysta Kretsloppet", w: 3 },
				{ name: "Skogsrötan", heading: "Skogsrötan (Vildmarkens immunsystem)", w: 1.2, paladinOk: false },
				{ name: "Vargflocken", heading: "Vargflocken", w: 0.8, paladinOk: false }
			],
			"Zanatus": [
				{ name: "De Gyllene Snitten", heading: "De Gyllene Snitten", w: 3.5 },
				{ name: "Skrotbröderna", heading: "Skrotbröderna", w: 2 },
				{ name: "Monoliterna", heading: "Monoliterna", w: 1, paladinOk: false }
			],
			"Zhok": [
				{ name: "Skakarna", heading: "Skakarna", w: 2.5, paladinOk: false },
				{ name: "Slumpens Brödraskap", heading: "Slumpens Brödraskap", w: 1.5, paladinOk: false },
				{ name: "Ouroboros-följarna", heading: "Ouroboros-följarna", w: 0.7, paladinOk: false }
			]
		};
		const sectList = (GOD_SECTS[god] || []).filter(s => className !== "Paladin" || s.paladinOk !== false);
		const sectChance = level >= 6 ? 0.22 : 0.16;
		if (sectList.length > 0 && Math.random() < sectChance) {
			const totalW = sectList.reduce((acc, s) => acc + s.w, 0);
			let r = Math.random() * totalW;
			let chosen = sectList[0];
			for (const s of sectList) {
				r -= s.w;
				if (r <= 0) { chosen = s; break; }
			}
			const sectLink = chosen.heading
				? `[[02_Homebrew/02_Religion/Gudarna/${god}#${chosen.heading}|${chosen.name}]]`
				: `${chosen.name} ([[02_Homebrew/02_Religion/Gudarna/${god}|${god}]])`;
			return sectLink + rankTag;
		}
	}

	if (socialTier === "Adlig" && Math.random() < 0.35) {
		return "Ättens hushåll och lokala adelsnätverk" + rankTag;
	}

	const classAff = {
		Fighter: [
			"Stadsvakten / den lokala garnisonen",
			"Fristående legokompani",
			"Adlig livvakt och eskorttjänst",
			"Oberoende vapenförare"
		],
		Paladin: [
			`${gGen} ordensriddare`,
			`Tempelvakt under ${gGen} baner`,
			"Kringvandrande rättsskipare i kyrkans tjänst"
		],
		Ranger: [
			"Gränsvakt och lokala skogvaktare",
			"Oberoende vildmarksguide och spejare",
			"Jägarförbundet i gränstrakten"
		],
		Cleric: [
			`${gGen} tempelorden`,
			`Lokala församlingen för ${god || "sin gud"}`,
			`Klostergemenskap vigd åt ${god || "tron"}`
		],
		Druid: [
			"Traktens dolda druidcirkel",
			"Ensam väktare av en gammal lund",
			"Vandrande medlare mellan bygd och vildmark"
		],
		Thief: [
			"Lokala tjuvgillet",
			"Hamnens smugglarnätverk",
			"Fristående gatuliga",
			"Oberoende (undviker gillesavgifter)"
		],
		Bard: [
			"Spelmans- och häroldsgillet",
			"Kringresande teatersällskap",
			"Hovets och värdshusens informella ryktesnätverk",
			"Oberoende trubadur"
		],
		Wizard: [
			"Lokal magikercirkel / kollegium",
			"Ensam forskare under adlig beskyddare",
			"Oberoende lärd och formelsamlare",
			"Tempelbibliotekets och arkivens kretsar"
		],
		Commoner: [
			"Lokala hantverkarskrået",
			"Byalaget och grannskapet",
			"Köpmansgillet",
			"Stadens vakt- och ämbetskår"
		]
	};

	let base = pickRandom(classAff[className] || classAff.Commoner);
	if (!isFormerTrade) {
		if (occ.tags.includes("civic") && Math.random() < 0.5) {
			base = "Stadens ämbetsverk och råd";
		} else if (occ.tags.includes("craft") && className === "Commoner") {
			base = "Lokala hantverkarskrået";
		} else if (occ.tags.includes("merchant") && Math.random() < 0.45) {
			base = "Köpmansgillet";
		} else if (occ.tags.includes("maritime") && Math.random() < 0.45) {
			base = "Hamnens skeppar- och sjömansskrå";
		}
	}

	return (isGrounded && level < 5) ? base : (base + rankTag);
}

// ===================== ÖPPNA DRIVKRAFTER & KROKAR (CLASSED NPCS) =====================

function buildClassedDrive(className, occ, god, level, socialTier) {
	const gGen = svGenitive(god);
	const highLvl = level >= 5;

	const generalDrives = [
		"Behöver få ihop en större summa för att lösa en tryckande skuld.",
		"Söker upprättelse efter en gammal oförrätt eller ett nederlag som fortfarande skaver.",
		"Letar efter spår av någon — eller något — som försvann utan förklaring.",
		"Sparar ihop tillräckligt för att en dag kunna dra sig tillbaka på egna villkor.",
		"Försöker i tysthet skydda någon i sin närhet utan att dra onödiga blickar till sig.",
		"Står i tacksamhetsskuld till någon inflytelserik och väntar på att tjänsten ska krävas tillbaka.",
		"Vill bygga sig ett eget namn och lämna skuggan av sin nuvarande roll.",
		"Söker tillträde till en krets, titel eller position som hittills hållit dörren stängd.",
		"Bär på en gammal rivalitet som aldrig riktigt fått sitt avslut.",
		"Försöker hålla balansen mellan sina principer och vad vardagen kräver för att överleva.",
		"Sitter på en bit kunskap eller ett rykte som kan bli mycket värdefullt — eller farligt — i rätt händer.",
		"Känner att något är i görningen i trakten som ingen annan tar på riktigt allvar.",
		"Vill ställa ett gammalt misstag till rätta innan konsekvenserna hinner ikapp.",
		"Letar efter en pålitlig allierad eller uppdragsgivare i en miljö där få går att lita på.",
		"Försöker ta sig ur ett avtal eller ett beroende som blivit trängre än väntat.",
		"Jagar ett eftertraktat föremål, dokument eller bevis som sägs finnas i omlopp.",
		"Vill säkra framtiden för sin familj eller sina närmaste innan tiderna blir hårdare.",
		"Drivs av rastlöshet och letar ständigt efter nästa prövning som känns värd mödan.",
		"Försöker hålla en känslig del av sitt förflutna borta från fel öron.",
		"Söker svar på en fråga som gnagt i bakhuvudet i åratal.",
		"Vill bevisa sitt värde inför någon vars erkännande betyder mer än hen vill medge.",
		"Bevakar sina intressen i en lokal maktkamp som sakta håller på att dra ihop sig.",
		"Söker bot, lindring eller en lösning på ett problem som vanliga medel inte rått på.",
		"Försöker vinna tillbaka något — förtroende, egendom eller status — som gått förlorat.",
		"Vill lära sig mer av någon som besitter en sällsynt kunskap eller färdighet.",
		"Känner sig kluven mellan lojaliteten mot sin grupp och sitt eget samvete.",
		"Söker en trygg plats eller ett nytt kapitel långt borta från gamla förväntningar.",
		"Försöker genomskåda vem som egentligen drar i trådarna bakom ett lokalt problem."
	];

	const classDrives = {
		Fighter: [
			"Söker en värdig tjänst, befälspost eller uppdragsgivare som ger stadga.",
			"Vill ställa någon från sitt förflutna till svars för ett svek eller misslyckande.",
			highLvl ? "Bygger rykte och kontakter för att en dag leda sitt eget förband eller fäste." : "Vill pröva sin förmåga på riktigt och inte bara stå i bakgrunden.",
			"Kämpar med frågan om vad man gör av sitt liv den dag svärdet inte längre räcker.",
			"Letar efter en värdig motståndare eller lärare som kan ta skickligheten vidare.",
			"Försöker hålla ihop disciplinen och moralen bland dem hen har ansvar för."
		],
		Paladin: [
			`Strävar efter att stärka eller återupprätta något som försummats i ${gGen} namn.`,
			"Följer oroväckande rykten om orättvisor eller mörker som ingen annan ingriper mot.",
			"Kämpar med att förena sin stränga ed med de smutsiga kompromisser som vardagen kräver.",
			"Vill pröva om den egna övertygelsen håller när plikten krockar med medkänsla.",
			"Söker vägledning i ett dilemma där alla val har ett högt pris.",
			"Försöker vara ett föredöme utan att bli hård eller dömande mot vanliga människor."
		],
		Ranger: [
			"Följer oroväckande spår och rörelser i utmarkerna som kryper närmare bygden.",
			"Vakar i tysthet över avlägsna bosättningar eller leder som makthavarna glömt bort.",
			"Söker avslut på en gammal jakt eller en oförrätt ute i gränslandet.",
			"Försöker varna folk i trakten för ett växande hot innan det blir för sent.",
			"Letar efter en bortglömd plats, led eller passage i vildmarken.",
			"Slits mellan viljan att hålla sig ensam och ansvaret mot dem som behöver en vägvisare."
		],
		Cleric: [
			`Försöker stärka ${gGen} inflytande utan att väcka onödig friktion med världsliga makter.`,
			"Granskar en känslig fråga eller hemlighet som kan skaka förtroendet i församlingen.",
			`Samlar stöd och resurser för ett behjärtansvärt — eller kontroversiellt — ändamål i ${gGen} namn.`,
			"Brottas med olika tolkningar av tron och hur strängt läran egentligen ska tillämpas.",
			"Söker en försvunnen relik, skrift eller tradition kopplad till sin gudom.",
			"Försöker nå fram till människor som vänt templen ryggen."
		],
		Druid: [
			"Motarbetar i det tysta intrång som hotar balansen kring en känslig eller helig plats.",
			"Undersöker ett onaturligt tecken i djur- eller växtlivet som bådar illa.",
			"Söker en värdig lärling eller efterträdare att föra gammal kunskap vidare till.",
			"Försöker medla i en växande spänning mellan bygdens behov och vildmarkens gränser.",
			"Vakar över en uråldrig överenskommelse som stadens folk nästan glömt.",
			"Spårar källan till en störning i trakten som inte verkar ha naturliga orsaker."
		],
		Thief: [
			"Planerar ett stort klipp som äntligen ska ge frihet från skulder eller beroenden.",
			"Väntar på rätt ögonblick att omsätta en känslig upplysning i mynt eller tjänster.",
			"Försöker ta sig ur en obekväm skuld eller allians i undre världen utan att bränna alla broar.",
			"Håller utkik efter en sällsynt chans som är för bra för att passa vidare.",
			"Bevakar sitt revir och sitt rykte mot nya aktörer som kliver in på samma mark.",
			"Söker någon med resurser men dåligt omdöme — eller någon som betalar för diskret arbete."
		],
		Bard: [
			"Samlar bitar till en berättelse eller sanning som någon helst vill hålla undangömd.",
			"Söker en generös beskyddare eller rätt publik innan kassan sinar.",
			"Letar efter en bortglömd visa, släkthistoria eller legend som sägs ha rötter i trakten.",
			"Vill få sitt namn ihågkommet för något större än bara värdshusunderhållning.",
			"Lyssnar efter skiftningar i rykten och stämningar som avslöjar vad som är på väg att hända.",
			"Försöker prata sig in i en krets där dörrarna vanligtvis hålls stängda."
		],
		Wizard: [
			"Jagar en sällsynt formel, anteckning eller ledtråd som sägs finnas i någons ägo.",
			"Söker finansiering, tid eller ovanliga komponenter för att komma vidare i sina studier.",
			highLvl ? "Håller ett vakande öga på ambitiösa rivaler och skyddar frukterna av sitt arbete." : "Vill bevisa sig värdig inträde i en mer ansedd krets av lärda.",
			"Försöker lösa en teoretisk eller magisk gåta som gäckat hen länge.",
			"Undersöker ett ovanligt fenomen i trakten som inte riktigt följer kända lagar.",
			"Söker en trygg plats att forska ifred utan nyfikna grannar eller misstänksamma myndigheter."
		]
	};

	const pool = (classDrives[className] || []).concat(generalDrives);
	if (socialTier === "Adlig") {
		pool.push("Försöker återställa eller befästa ättens ställning efter politiska svängningar.");
		pool.push("Vaktar ättens rykte mot en känslig historia som hotar att bubbla upp till ytan.");
		pool.push("Försöker driva igenom en egen linje trots stark press från äldre släktingar.");
	}
	return pickRandom(pool);
}

// ===================== DMG TABLE 71 MORALE =====================

function computeMorale({ className = "Commoner", level = 0, myFaith = null, alignment = null, isGrounded = true } = {}) {
	let base = 10; // DMG standard hireling / commoner
	let baseReason = "Standard";

	const faithTier = normalizeFaithTier(myFaith);

	if (className === "Paladin" || faithTier >= 5 || level >= 5) {
		base = 12;
		baseReason = (className === "Paladin" || faithTier >= 5) ? "Hängiven/Veteran" : "Veteran";
	} else if (className !== "Commoner" && level >= 1) {
		base = 11;
		baseReason = "Erfaren";
	} else if (faithTier >= 4) {
		base = 11;
		baseReason = "Hängiven";
	}

	const align = parseAlignmentAxes(alignment);
	if (!align) {
		return {
			baseMorale: base,
			moraleNote: `${baseReason} — justera med alignment: L +1, G +1, E -1, C -1`
		};
	}

	let mod = 0;
	if (align.lc === "L") mod += 1;
	if (align.lc === "C") mod -= 1;
	if (align.ge === "G") mod += 1;
	if (align.ge === "E") mod -= 1;

	const finalMorale = Math.max(2, Math.min(20, base + mod));
	const modStr = mod > 0 ? `+${mod}` : (mod < 0 ? `${mod}` : "±0");
	return {
		baseMorale: finalMorale,
		moraleNote: `${baseReason}, bas ${base} ${modStr} [${align.label}]`
	};
}

// Hjälpfunktion för core-integrator om alignment rullas EFTER bakgrunden (t.ex. i PersonalityTraits)
function applyAlignmentToBackground(bg, alignment) {
	if (!bg) return bg;
	const m = computeMorale({
		className: bg._meta ? bg._meta.className : "Commoner",
		level: bg._meta ? bg._meta.level : 0,
		myFaith: bg._meta ? bg._meta.myFaith : null,
		alignment,
		isGrounded: bg.isGrounded
	});
	bg.baseMorale = m.baseMorale;
	bg.moraleNote = m.moraleNote;
	bg.formattedLines = buildFormattedLines(bg);
	return bg;
}

// ===================== FORMATERADE OBSIDIAN-RADER =====================

function buildFormattedLines(bg) {
	const lines = [];
	const tierLine = bg.nobleTitle
		? `${bg.socialTier} (${bg.nobleTitle})`
		: bg.socialTier;
	lines.push(`> > * **Samhällsklass:** ${tierLine}`);

	const roleLabel = bg.isFormerTrade ? "Tidigare yrke" : "Yrke / Roll";
	lines.push(`> > * **${roleLabel}:** ${bg.occupation} (*${bg.occupationEn}*)`);

	if (bg.turningPoint) {
		lines.push(`> > * **Vändpunkt:** ${bg.turningPoint}`);
	}
	if (bg.affiliation) {
		lines.push(`> > * **Tillhörighet:** ${bg.affiliation}`);
	}
	const driveText = bg.drive || "Sköta sitt och ta hand om sin familj.";
	lines.push(`> > * **Drivkraft / Krok:** ${driveText}`);
	lines.push(`> > * **Bas-morale:** ${bg.baseMorale} (${bg.moraleNote})`);
	return lines;
}

const PLAIN_EVERYDAY_DRIVES = [
	"Sköta sitt och ta hand om sin familj.",
	"Hålla vardagen rullande och undvika onödigt krångel.",
	"Göra ett hederligt dagsverke och få lugn och ro om kvällarna.",
	"Klara nästa säsong utan större motgångar.",
	"Spara ihop en liten marginal för sämre tider.",
	"Se till att de närmaste har tak över huvudet och mat på bordet.",
	"Göra rätt för sig och behålla ett gott namn i grannskapet.",
	"Leva ett stillsamt liv utan att dra makthavarnas blickar till sig.",
	"Lära sig sitt värv ännu bättre och känna stolthet i det dagliga arbetet.",
	"Hålla sams med grannarna och sköta sitt eget.",
	"Säkra en trygg ålderdom utan att ligga någon till last.",
	"Njuta av små glädjeämnen i vardagen så länge freden varar.",
	"Få arbetet gjort ordentligt och komma hem i tid till kvällsvarden.",
	"Hålla sig frisk, skuldfri och utanför andras bråk.",
	"Ta en dag i taget och hoppas att tiderna förblir lugna.",
	"Göra nytta i bygden utan att behöva sticka ut."
];

// ===================== YRKESVAL =====================

function pickOccupation({ className, level, race, socialTier, ageStage, stats, myGod, myFaith, isStraightforward, profile }) {
	const isCommoner = className === "Commoner" || level === 0;
	const faithTier = normalizeFaithTier(myFaith);
	const godBoosts = (myGod && (className === "Cleric" || faithTier >= 3)) ? (GOD_TAG_BOOST[myGod] || null) : null;
	const tagMults = (profile && profile.backgroundTagMult) ? profile.backgroundTagMult : null;
	const intVal = stats && stats.Intelligence ? Number(stats.Intelligence) : 10;
	const strVal = stats && stats.Strength ? (String(stats.Strength).startsWith("18/") ? 19 : Number(stats.Strength)) : 10;

	const candidates = [];
	for (const occ of OCCUPATIONS) {
		// Åldersspärr för tunga ämbeten
		if (occ.minAge === "adult" && ageStage === "young") continue;
		if (occ.minAge === "middle" && (ageStage === "young" || ageStage === "adult")) continue;
		// Intelligensspärr för akademiska roller (t.ex. Sage)
		if (occ.minInt && intVal < occ.minInt) continue;

		// Basvikt utifrån klass eller Commoner
		let w = isCommoner
			? (occ.commonerWeight || 0)
			: ((occ.classes && occ.classes[className]) ? occ.classes[className] : 0);

		if (w <= 0) continue;

		// Social klass-kompatibilitet
		const tierMult = (occ.tiers && occ.tiers[socialTier] !== undefined) ? occ.tiers[socialTier] : 0;
		if (tierMult <= 0) continue;
		w *= tierMult;

		// Rasviktning
		if (occ.races && occ.races[race] !== undefined) {
			w *= occ.races[race];
		}

		// Rak karriärväg för klassade NPC:er gynnar roller direkt kopplade till klassen
		if (!isCommoner) {
			const isActiveRole = occ.activeForClasses && occ.activeForClasses.includes(className);
			if (isStraightforward && isActiveRole) w *= 3.5;
			if (!isStraightforward && !isActiveRole) w *= 1.35;
		}

		// Lätt stat-synergi
		if (strVal >= 15 && (occ.tags.includes("military") || occ.id === "blacksmith" || occ.id === "mason" || occ.id === "miner" || occ.id === "laborer")) {
			w *= 1.3;
		}
		if (intVal >= 14 && (occ.tags.includes("scholarly") || occ.tags.includes("arcane") || occ.id === "clockmaker")) {
			w *= 1.4;
		}
		if (intVal <= 8 && (occ.tags.includes("scholarly") || occ.tags.includes("arcane") || occ.id === "barrister" || occ.id === "scribe")) {
			w *= 0.25;
		}

		// Gudaviktning
		if (godBoosts && occ.tags) {
			for (const tag of occ.tags) {
				if (godBoosts[tag]) w *= godBoosts[tag];
			}
		}

		// Point 5: regional/stadsprofilens tagg-multiplikatorer
		if (tagMults && occ.tags) {
			for (const tag of occ.tags) {
				if (typeof tagMults[tag] === "number" && tagMults[tag] >= 0) {
					w *= tagMults[tag];
				}
			}
		}

		if (w > 0) candidates.push({ value: occ, weight: w });
	}

	if (candidates.length > 0) return pickWeighted(candidates);

	// Fallback om t.ex. extrem profil eller sällsynt kombination filtrerade bort allt
	const fallbackPool = OCCUPATIONS.filter(o => isCommoner ? (o.commonerWeight > 0) : (o.classes && o.classes[className] > 0));
	return pickRandom(fallbackPool.length ? fallbackPool : OCCUPATIONS);
}

// Alfabetiskt sorterad svensk lista för UI-modal (NpcPromptModal.js)
const OCCUPATION_LIST = OCCUPATIONS
	.slice()
	.sort((a, b) => a.sv.localeCompare(b.sv, "sv"))
	.map(o => ({ id: o.id, label: `${o.sv} (${o.en})` }));

function isExplicitOverride(val) {
	if (val === undefined || val === null) return false;
	const s = String(val).trim();
	return s.length > 0 && s.toUpperCase() !== "RANDOM";
}

function pickEverydayWorry(occ) {
	const specific = (occ.everydayWorries && occ.everydayWorries.length && Math.random() < 0.65)
		? pickRandom(occ.everydayWorries)
		: null;
	if (specific) return specific;
	const tagPool = [];
	for (const t of occ.tags) {
		if (GENERIC_EVERYDAY_WORRIES[t]) tagPool.push(...GENERIC_EVERYDAY_WORRIES[t]);
	}
	return pickRandom(tagPool.length ? tagPool : GENERIC_EVERYDAY_WORRIES.rural);
}

// ===================== HUVUDFUNKTION: generateBackground(ctx) =====================

function generateBackground(ctx = {}) {
	const race = ctx.race || "Human";
	const className = ctx.className || "Commoner";
	const level = Number(ctx.level !== undefined ? ctx.level : (ctx.lvl !== undefined ? ctx.lvl : (className === "Commoner" ? 0 : 1)));
	const gender = ctx.gender || "Man";
	const ageStage = normalizeAgeStage(ctx.ageTier || ctx.age);
	const isCommoner = (className === "Commoner" || level === 0);
	const stats = ctx.stats || null;
	const myGod = ctx.myGod || null;
	const myFaith = ctx.myFaith || null;
	const alignment = ctx.alignment || null;
	const profile = ctx.profile || null;

	// 1. Samhällsklass & eventuell adelstitel (med stöd för explicit ctx.socialTier)
	let socialTier = null;
	if (isExplicitOverride(ctx.socialTier)) {
		const mappedTier = TIER_KEY_ALIASES[String(ctx.socialTier).trim().toLowerCase()];
		if (mappedTier) socialTier = mappedTier;
	}
	if (!socialTier) {
		socialTier = pickSocialTier(className, level, ctx.isNoble, profile);
	}
	const isNoble = socialTier === "Adlig";
	const nobleTitle = isNoble ? pickNobleTitle(gender, className, level, ageStage) : null;

	// 2. Jordnära vs dramatisk profil ("Ibland är en bonde en bonde", med stöd för ctx.spiceMode)
	const rawSpice = isExplicitOverride(ctx.spiceMode) ? String(ctx.spiceMode).trim().toLowerCase() : "auto";
	const forcedSpice = (rawSpice === "plain" || rawSpice === "everyday" || rawSpice === "spicy") ? rawSpice : null;

	let mode; // "plain" | "everyday" | "spicy" | "straightforward" | "dramatic"
	if (forcedSpice === "plain") {
		mode = isCommoner ? "plain" : "straightforward";
	} else if (forcedSpice === "everyday") {
		mode = isCommoner ? "everyday" : "straightforward";
	} else if (forcedSpice === "spicy") {
		mode = isCommoner ? "spicy" : "dramatic";
	} else {
		const roll = Math.random();
		if (isCommoner) {
			if (roll < 0.68) mode = "plain";         // ~68% helt vanlig, ingen drama
			else if (roll < 0.92) mode = "everyday"; // ~24% litet vardagsbekymmer
			else mode = "spicy";                     // ~8% ovanligt förflutet
		} else if (level <= 4) {
			mode = (roll < 0.42) ? "straightforward" : "dramatic"; // ~42% rak väg, ~58% vändpunkt
		} else {
			mode = (roll < 0.17) ? "straightforward" : "dramatic"; // ~17% rak veteran, ~83% rik historia
		}
	}

	const isGrounded = (mode === "plain" || mode === "everyday" || mode === "straightforward");

	// 3. Yrke / Tidigare värv med garanterade + boostade NWP:er (med stöd för explicit ctx.occupationId)
	let occ = null;
	if (isExplicitOverride(ctx.occupationId)) {
		const targetId = String(ctx.occupationId).trim();
		occ = OCCUPATIONS.find(o => o.id === targetId) || null;
	}
	if (!occ) {
		occ = pickOccupation({
			className,
			level,
			race,
			socialTier,
			ageStage,
			stats,
			myGod,
			myFaith,
			isStraightforward: (mode === "straightforward"),
			profile
		});
	}

	const isFormerTrade = !isCommoner && !(occ.activeForClasses && occ.activeForClasses.includes(className));

	// 4. Vändpunkt, Tillhörighet & Drivkraft
	let turningPoint = null;
	let affiliation = null;
	let drive = null;

	if (mode === "plain") {
		// Helt jordnära commoner: ren och avskalad bio, men alltid med en jordnära vardagsdrivkraft
		turningPoint = null;
		affiliation = null;
		drive = pickRandom(PLAIN_EVERYDAY_DRIVES);
	} else if (mode === "everyday") {
		// Litet vardagsbekymmer, ingen dramatisk vändpunkt
		turningPoint = null;
		affiliation = (occ.tags.includes("civic") || occ.tags.includes("noble"))
			? buildAffiliation(className, occ, myGod, level, socialTier, true, isFormerTrade, profile)
			: null;
		drive = pickEverydayWorry(occ);
	} else if (mode === "spicy") {
		// Sällsynt commoner med ovanlig historia (~8%, eller explicit spiceMode: "spicy")
		const spicy = pickRandom(SPICY_COMMONER_PASTS);
		turningPoint = spicy.turningPoint;
		affiliation = spicy.affiliation || ((forcedSpice === "spicy" || Math.random() < 0.3)
			? buildAffiliation(className, occ, myGod, level, socialTier, false, isFormerTrade, profile)
			: null);
		drive = spicy.drive;
	} else if (mode === "straightforward") {
		// Classed med rak, okomplicerad karriärväg
		turningPoint = buildStraightforwardTurningPoint(className, occ, myGod, ageStage);
		affiliation = buildAffiliation(className, occ, myGod, level, socialTier, true, isFormerTrade, profile);
		if (forcedSpice === "plain") {
			drive = pickRandom(PLAIN_EVERYDAY_DRIVES);
		} else if (forcedSpice === "everyday") {
			drive = pickEverydayWorry(occ);
		} else {
			// Lvl 5+ har alltid aktiv krok; lvl 1-4 på rak väg får aktiv krok ~45% och annars lugn vardagsdrivkraft
			drive = (level >= 5 || Math.random() < 0.45)
				? buildClassedDrive(className, occ, myGod, level, socialTier)
				: pickRandom(PLAIN_EVERYDAY_DRIVES);
		}
	} else {
		// Classed med tydlig vändpunkt / kall
		turningPoint = buildDramaticTurningPoint(className, occ, isFormerTrade, myGod, level, socialTier);
		affiliation = buildAffiliation(className, occ, myGod, level, socialTier, false, isFormerTrade, profile);
		drive = buildClassedDrive(className, occ, myGod, level, socialTier);
	}

	// 5. DMG Table 71 Morale
	const { baseMorale, moraleNote } = computeMorale({
		className,
		level,
		myFaith,
		alignment,
		isGrounded
	});

	const bg = {
		socialTier,
		nobleTitle,
		isNoble,
		occupation: occ.sv,
		occupationEn: occ.en,
		isFormerTrade,
		clothingHint: occ.clothingHint,
		guaranteedNwps: occ.guaranteedNwps.slice(),
		boostedNwps: occ.boostedNwps.slice(),
		turningPoint,
		affiliation,
		drive,
		baseMorale,
		moraleNote,
		isGrounded,
		formattedLines: [],
		_meta: { occupationId: occ.id, mode, className, level, myFaith, tags: occ.tags.slice() }
	};

	bg.formattedLines = buildFormattedLines(bg);
	return bg;
}

module.exports = () => ({
	generateBackground,
	applyAlignmentToBackground,
	computeMorale,
	SOCIAL_TIERS,
	SOCIAL_TIER_INFO,
	OCCUPATIONS,
	OCCUPATION_LIST
});
