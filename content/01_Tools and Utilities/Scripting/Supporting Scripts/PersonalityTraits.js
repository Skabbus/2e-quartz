// ===================== PERSONALITY TRAITS v2 =====================
// Spelbar personlighetsmotor för AD&D 2e NPC-generatorn (Obsidian Templater).
// 100% bakåtkompatibel med v1-exporterna (getMoralCompass, getTemperament,
// getSocialStyle, getTalent, getSecret, getFear) + ny rik buildPersonalityProfile(ctx).

// ---------- Hjälpfunktioner ----------
function pickRandom(arr) {
	return arr[Math.floor(Math.random() * arr.length)];
}

function weightedPick(items, weights) {
	let total = 0;
	for (let i = 0; i < weights.length; i++) total += Math.max(0, weights[i] || 0);
	if (total <= 0) return pickRandom(items);
	let r = Math.random() * total;
	for (let i = 0; i < items.length; i++) {
		const w = Math.max(0, weights[i] || 0);
		if (r < w) return items[i];
		r -= w;
	}
	return items[items.length - 1];
}

function parseStatVal(v, fallback = 10) {
	if (v === undefined || v === null || v === "") return fallback;
	if (typeof v === "number") return Number.isFinite(v) ? v : fallback;
	const s = String(v).trim();
	if (/^18\/\d+/.test(s)) return 19; // Exceptionell styrka (18/xx) räknas som >18
	const n = Number(s);
	return Number.isFinite(n) ? n : fallback;
}

function normalizeStats(ctx) {
	const src = (ctx && (ctx.stats || ctx.charStats)) || ctx || {};
	return {
		STR: parseStatVal(src.Strength !== undefined ? src.Strength : src.STR, 10),
		DEX: parseStatVal(src.Dexterity !== undefined ? src.Dexterity : src.DEX, 10),
		CON: parseStatVal(src.Constitution !== undefined ? src.Constitution : src.CON, 10),
		INT: parseStatVal(src.Intelligence !== undefined ? src.Intelligence : src.INT, 10),
		WIS: parseStatVal(src.Wisdom !== undefined ? src.Wisdom : src.WIS, 10),
		CHA: parseStatVal(src.Charisma !== undefined ? src.Charisma : src.CHA, 10),
		PCP: parseStatVal(src.Pcp !== undefined ? src.Pcp : (src.Perception !== undefined ? src.Perception : src.PCP), 10)
	};
}

function parseFaithRank(myFaith) {
	const s = String(myFaith || "").toLowerCase();
	if (!s) return 2;
	if (s.startsWith("ignorant")) return 0;
	if (s.startsWith("passiv")) return 1;
	if (s.startsWith("vardagstroende")) return 2;
	if (s.startsWith("troende")) return 3;
	if (s.startsWith("hängiven")) return 4;
	if (s.startsWith("zelotisk")) return 5;
	if (s.startsWith("fanatisk")) return 6;
	return 2;
}

function parseAgeTier(age) {
	const s = String(age || "").toLowerCase();
	if (s.includes("young") || s.includes("ung")) return "Young Adult";
	if (s.includes("early middle") || s.includes("early_middle") || s.includes("tidig medel")) return "Early Middle Age";
	if (s.includes("late middle") || s.includes("late_middle") || s.includes("sen medel")) return "Late Middle Age";
	if (s.includes("middle") || s.includes("medel")) return "Early Middle Age";
	if (s.includes("venerable") || s.includes("vördnad")) return "Venerable";
	if (s.includes("ancient") || s.includes("uråld") || s.includes("urgam")) return "Ancient";
	if (s.includes("old") || s.includes("gammal") || s.includes("äldre")) return "Old";
	return "Adult";
}

function normalizeNwps(nwps) {
	if (!Array.isArray(nwps)) return new Set();
	const out = new Set();
	for (const item of nwps) {
		if (!item) continue;
		const name = typeof item === "string" ? item : (item.name || item.base || "");
		if (name) out.add(String(name).trim().toLowerCase());
	}
	return out;
}

function makeAbbr(label, desc) {
	return `<abbr title="${desc.replace(/"/g, "&quot;")}">${label}</abbr>`;
}

function getProfileMult(profile, key) {
	if (!profile || !profile.traitWeightMultipliers) return 1;
	const v = profile.traitWeightMultipliers[key];
	return typeof v === "number" && v >= 0 ? v : 1;
}

// ---------- Alignment-vägledning (mjuk personlighetskompass) ----------
const ALIGNMENTS = {
	LG: { code: "LG", name: "Laglydig god", flavor: "heder, plikt och beskydd av ordningen" },
	NG: { code: "NG", name: "Neutral god", flavor: "välvilja och medkänsla framför stela regler" },
	CG: { code: "CG", name: "Kaotisk god", flavor: "frihet, hjärta och motstånd mot förtryck" },
	LN: { code: "LN", name: "Laglydig neutral", flavor: "lag, tradition och disciplin över allt annat" },
	TN: { code: "TN", name: "Sann neutral", flavor: "balans, självbevarelse och pragmatisk distans" },
	CN: { code: "CN", name: "Kaotisk neutral", flavor: "egen vilja, nycker och personlig frihet" },
	LE: { code: "LE", name: "Laglydig ond", flavor: "makt, hierarki och kall beräkning inom systemet" },
	NE: { code: "NE", name: "Neutral ond", flavor: "ren egennytta utan samvetskval" },
	CE: { code: "CE", name: "Kaotisk ond", flavor: "hänsynslöshet, destruktiv lust och förakt för ordning" }
};
const ALL_ALIGNMENT_CODES = Object.keys(ALIGNMENTS);

// Kampanjens 18 gudar (från GOD_DATA i 2e_NPC_Generator_v6.md)
const DEITY_ALIGNMENTS = {
	"Altumus":   { primary: ["LG", "NG", "CG"], secondary: ["LN"], moralBias: ["adel", "empatisk", "barmhartig", "generos", "ansvarstagande", "modig"] },
	"Urila":     { primary: ["LN", "TN", "LE"], secondary: ["NE"], moralBias: ["pragmatisk", "kallsinnig", "principfast", "plikttrogen", "nihilistisk"] },
	"Reluna":    { primary: ["LN", "TN"], secondary: ["LG", "CN"], moralBias: ["principfast", "pragmatisk", "rattvis", "kallsinnig", "plikttrogen"] },
	"Valentyia": { primary: ["NG", "CG"], secondary: ["CN", "LG"], moralBias: ["empatisk", "generos", "forlatande", "barmhartig", "hedonistisk", "lojal"] },
	"Absuum":    { primary: ["LN", "TN", "NG"], secondary: ["LG", "NE"], moralBias: ["pragmatisk", "arlig", "principfast", "kallsinnig", "idealistisk"] },
	"Catun":     { primary: ["CN", "CG", "TN", "LN"], secondary: ["LE", "NG"], moralBias: ["modig", "arelysten", "lojal", "principfast", "hansynslos"] },
	"Zhok":      { primary: ["CN", "CE", "CG"], secondary: ["NE"], moralBias: ["opportunistisk", "hedonistisk", "nihilistisk", "hansynslos", "sjalvisk"] },
	"Vilfantur": { primary: ["TN", "NG", "CG"], secondary: ["CN"], moralBias: ["pragmatisk", "odmjuk", "empatisk", "principfast", "rattvis"] },
	"Neral":     { primary: ["LG", "NG", "LN"], secondary: ["CG"], moralBias: ["lojal", "ansvarstagande", "generos", "barmhartig", "samvetsgrann", "plikttrogen"] },
	"Bolestus":  { primary: ["NE", "LE", "CE"], secondary: ["TN"], moralBias: ["kallsinnig", "grym", "nihilistisk", "hansynslos", "cynisk"] },
	"Mercario":  { primary: ["TN", "LN", "CN"], secondary: ["NG", "NE"], moralBias: ["pragmatisk", "opportunistisk", "girig", "arelysten", "sjalvisk", "rattvis"] },
	"Zanatus":   { primary: ["LN", "LG", "TN"], secondary: ["NG"], moralBias: ["plikttrogen", "ansvarstagande", "principfast", "samvetsgrann", "odmjuk", "arlig"] },
	"Forsetus":  { primary: ["LG", "LN"], secondary: ["NG"], moralBias: ["rattvis", "plikttrogen", "principfast", "arlig", "adel", "samvetsgrann"] },
	"Khu'thal":  { primary: ["CE", "NE", "CN"], secondary: ["LE"], moralBias: ["hansynslos", "grym", "sjalvisk", "opportunistisk", "cynisk"] },
	"Confana":   { primary: ["NE", "LE", "CE"], secondary: ["TN"], moralBias: ["nihilistisk", "grym", "kallsinnig", "cynisk", "hansynslos"] },
	"Inganna":   { primary: ["NE", "CE", "LE"], secondary: ["CN"], moralBias: ["korrupt", "opportunistisk", "sjalvisk", "hansynslos", "cynisk", "girig"] },
	"Sanoo":     { primary: ["CN", "CE", "CG"], secondary: ["NE"], moralBias: ["hedonistisk", "opportunistisk", "nihilistisk", "cynisk", "sjalvisk"] },
	"Izgimmer":  { primary: ["TN", "LN", "CN"], secondary: ["NG", "NE"], moralBias: ["pragmatisk", "arelysten", "kallsinnig", "principfast", "idealistisk"] }
};

function pickAlignment(normCtx) {
	if (normCtx.forcedAlignment && ALIGNMENTS[normCtx.forcedAlignment]) {
		return normCtx.forcedAlignment;
	}
	const cls = normCtx.className;
	if (cls === "Paladin") return "LG";
	if (cls === "Druid") return "TN";

	// Grundvikter per klass (mjuk AD&D 2e-vägledning)
	let base;
	if (cls === "Ranger") {
		base = { LG: 22, NG: 45, CG: 33, LN: 0, TN: 0, CN: 0, LE: 0, NE: 0, CE: 0 };
	} else if (cls === "Thief") {
		base = { LG: 0, NG: 10, CG: 18, LN: 10, TN: 20, CN: 24, LE: 6, NE: 9, CE: 3 };
	} else if (cls === "Bard") {
		base = { LG: 0, NG: 26, CG: 0, LN: 14, TN: 22, CN: 30, LE: 0, NE: 8, CE: 0 };
	} else if (cls === "Commoner") {
		base = { LG: 14, NG: 24, CG: 11, LN: 18, TN: 22, CN: 6, LE: 2, NE: 2.5, CE: 0.5 };
	} else if (cls === "Cleric") {
		base = { LG: 16, NG: 18, CG: 10, LN: 18, TN: 14, CN: 8, LE: 7, NE: 6, CE: 3 };
	} else if (cls === "Wizard") {
		base = { LG: 10, NG: 14, CG: 10, LN: 18, TN: 20, CN: 10, LE: 8, NE: 7, CE: 3 };
	} else {
		// Fighter m.fl.
		base = { LG: 14, NG: 16, CG: 12, LN: 18, TN: 16, CN: 10, LE: 6, NE: 5, CE: 3 };
	}

	const deity = normCtx.myGod ? DEITY_ALIGNMENTS[normCtx.myGod] : null;
	const weights = ALL_ALIGNMENT_CODES.map(code => {
		let w = base[code] || 0;
		if (w <= 0) return 0;

		if (deity) {
			if (cls === "Cleric") {
				if (deity.primary.includes(code)) w *= 6;
				else if (deity.secondary.includes(code)) w *= 1.8;
				else w *= 0.08;
			} else if (normCtx.faithRank >= 4) {
				if (deity.primary.includes(code)) w *= 2.4;
				else if (deity.secondary.includes(code)) w *= 1.3;
				else w *= 0.55;
			}
		}

		if (normCtx.isNoble) {
			if (code.startsWith("L")) w *= 1.45;
			if (code === "CE") w *= 0.5;
		}
		if (normCtx.race === "Dwarf" && code.startsWith("L")) w *= 1.4;
		if (normCtx.race === "Elf" && code.startsWith("C")) w *= 1.4;
		if (normCtx.race === "Halfling" && code.endsWith("G")) w *= 1.35;

		w *= getProfileMult(normCtx.profile, code);
		return w;
	});

	return weightedPick(ALL_ALIGNMENT_CODES, weights);
}

// ---------- 1. MORALISK KOMPASS (alla 28 från v1, uppgraderade) ----------
const MORALS = [
	{
		id: "adel",
		label: "Ädel",
		desc: "Handlar alltid efter en hög moralisk kod och sätter andras välmående framför sin egen vinning.",
		alignments: ["LG", "NG", "CG"],
		conflicts: ["manipulativ", "grym", "apatisk"],
		voice: "Klar, rak och värdig röst som vädjar till heder snarare än hot.",
		mannerism: "Håller rak rygg, möter blicken öppet och lyssnar klart innan svar.",
		sampleLine: "Det finns ingen ära i en seger som köpts till priset av oskyldigas lidande.",
		drive: "Sätter heder, värdighet och de svagas skydd före egen bekvämlighet.",
		leverage: "Vädja till heder, skuldskyldighet och ansvar; avvisar mutor och smygvägar direkt.",
		microTell: "rak, värdig hållning och öppen blick",
		weightMod: c => (c.className === "Paladin" ? 3.5 : 1) * (c.isNoble ? 1.5 : 1) * (c.stats.WIS >= 13 ? 1.2 : 1)
	},
	{
		id: "lojal",
		label: "Lojal",
		desc: "Håller fast vid sina vänner, sin familj eller sin herre oavsett omständigheter; sviker aldrig ett förtroende.",
		alignments: ["LG", "LN", "NG", "LE", "TN"],
		conflicts: ["avvisande"],
		voice: "Stadig, varm eller bestämd ton som ofta talar i vi-form.",
		mannerism: "Ställer sig naturligt ett halvt steg nära sina egna och bevakar deras rygg.",
		sampleLine: "Går det åt skogen så går vi igenom det ihop — jag lämnar inte mina egna.",
		drive: "Står fast vid familj, kamrater eller herre även när det kostar dyrt.",
		leverage: "Skapa förtroende eller visa välvilja mot hens nära; hot mot dem gör hen farlig.",
		microTell: "stadig, trofast blick som ständigt kollar till sina närmaste",
		weightMod: c => (c.race === "Dwarf" ? 1.4 : 1) * (c.className === "Fighter" || c.className === "Paladin" ? 1.3 : 1)
	},
	{
		id: "sjalvisk",
		label: "Självisk",
		desc: "Sätter alltid sina egna behov och begär först; ser världen som ett verktyg för personlig vinning.",
		alignments: ["NE", "CN", "CE", "LE"],
		conflicts: ["empatisk_s", "skyddande"],
		voice: "Avvägande ton som snabbt vänder samtalet tillbaka till egen nytta.",
		mannerism: "Skannar snabbt rummet efter fördelar och lutar sig bara fram när något ligger i potten.",
		sampleLine: "Låter rörande, verkligen — men vad exakt får jag ut av det?",
		drive: "Räknar alltid hem egen trygghet, vinst eller bekvämlighet först.",
		leverage: "Erbjud konkret betalning, tjänster eller skydd; vädjanden till samvete biter inte.",
		microTell: "beräknande sidoblick som snabbt väger vinst mot besvär",
		weightMod: c => (c.className === "Thief" ? 1.4 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "pragmatisk",
		label: "Pragmatisk",
		desc: "Fokuserar på vad som fungerar i praktiken snarare än vad som är moraliskt rätt eller fel.",
		alignments: ["TN", "LN", "NE", "NG", "CN"],
		conflicts: [],
		voice: "Saklig, jordnära röst utan krusiduller eller stora ord.",
		mannerism: "Nickar kort, mäter läget och skär snabbt rakt in i kärnfrågan.",
		sampleLine: "Vackra principer håller ingen varm om vintern — säg mig vad som faktiskt funkar.",
		drive: "Väljer den lösning som ger bäst resultat med minst onödig risk.",
		leverage: "Kom med nyktra fakta, tydliga villkor och praktisk nytta — inte känsloargument.",
		microTell: "nykter, prövande blick utan onödiga krusiduller",
		weightMod: c => (c.className === "Commoner" || c.className === "Druid" ? 1.5 : 1) * (c.stats.INT >= 13 || c.stats.WIS >= 13 ? 1.25 : 1)
	},
	{
		id: "korrupt",
		label: "Korrupt",
		desc: "Redo att överge sina principer eller lagar för mutor, makt eller personliga fördelar.",
		alignments: ["NE", "LE", "CE"],
		conflicts: ["empatisk_s", "skyddande"],
		voice: "Smidig, dämpad ton som antyder att allt har ett pris och en bakväg.",
		mannerism: "Sänker rösten ett snäpp, lutar sig in och låter fingrarna dröja vid bältespungen.",
		sampleLine: "Regler är till för folk som inte har råd med undantag.",
		drive: "Böjer gärna regler, tystnad eller befogenheter så länge betalningen är rätt.",
		leverage: "Mutor, hållhakar och tysta överenskommelser; fruktar avslöjande inför överheten.",
		microTell: "slipat halvleende och vaksamma ögon",
		weightMod: c => (c.isNoble ? 1.3 : 1) * (c.className === "Commoner" ? 0.5 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "idealistisk",
		label: "Idealistisk",
		desc: "Styrs av visionen om en perfekt värld och vägrar kompromissa med sina höga mål.",
		alignments: ["LG", "NG", "CG", "LN"],
		conflicts: ["apatisk", "bitter"],
		voice: "Engagerad, brinnande röst som lyfter blicken mot hur saker borde vara.",
		mannerism: "Gestikulerar öppet när hen talar om sina drömmar och lutar sig ivrigt fram.",
		sampleLine: "Om vi ger upp tanken på att det kan bli bättre, vad kämpar vi ens för?",
		drive: "Drivs av en klar övertygelse om en bättre ordning och vägrar sälja ut den.",
		leverage: "Knyt förslaget till en högre sak eller ett löfte om verklig förändring.",
		microTell: "brinnande, framåtblickande blick",
		weightMod: c => (c.ageTier === "Young Adult" ? 1.5 : 1) * (c.className === "Paladin" || c.className === "Bard" ? 1.4 : 1)
	},
	{
		id: "nihilistisk",
		label: "Nihilistisk",
		desc: "Tror inte att moral eller lagar har någon egentlig mening; ser tillvaron som meningslös och tom.",
		alignments: ["CN", "NE", "CE", "TN"],
		conflicts: ["entusiastisk", "optimistisk", "gladlynt", "skyddande"],
		voice: "Matt eller torrt ironisk ton, som om utgången redan vore förlorad.",
		mannerism: "Rycker lätt på axlarna och låter blicken driva förbi den som talar.",
		sampleLine: "Kalla det rätt eller fel om du vill — om hundra år är vi ändå bara damm.",
		drive: "Saknar tro på större mening och bryr sig föga om normer eller skam.",
		leverage: "Omedelbar överlevnad, nyfikenhet eller ett avbrott från ledan; moralpredikan rinner av.",
		microTell: "tom, avmätt blick och trött axelrörelse",
		weightMod: c => (c.className === "Commoner" ? 0.45 : 1) * (c.faithRank >= 4 ? 0.25 : 1)
	},
	{
		id: "plikttrogen",
		label: "Plikttrogen",
		desc: "Följer lagar, order och sina givna löften till punkt och pricka utan att ifrågasätta dem.",
		alignments: ["LG", "LN", "LE"],
		conflicts: ["impulsiv"],
		voice: "Korrekt, jämn och disciplinerad röst utan onödiga utvikningar.",
		mannerism: "Står stadigt, för händer bakom ryggen eller vid bältet och följer procedur.",
		sampleLine: "En order är en order och ett givet ord står fast — svårare än så är det inte.",
		drive: "Sätter uppdrag, ordning och givna förpliktelser före egna känslor.",
		leverage: "Hänvisa till giltiga påbud, officiella sigill, ed och tydliga förpliktelser.",
		microTell: "stram, samlad hållning och allvarlig min",
		weightMod: c => (c.className === "Paladin" ? 2.5 : 1) * (c.className === "Fighter" || c.className === "Cleric" ? 1.4 : 1)
	},
	{
		id: "opportunistisk",
		label: "Opportunistisk",
		desc: "Anpassar sin moral efter situationen för att alltid hamna på den vinnande eller mest lönsamma sidan.",
		alignments: ["CN", "NE", "TN", "CE"],
		conflicts: ["underdanig"],
		voice: "Kvick, anpasslig ton som speglar den starkaste parten i rummet.",
		mannerism: "Ögonen läser stämningen snabbt; byter lätt kroppsspråk efter vem som har övertaget.",
		sampleLine: "Varför välja sida i förtid när man kan se vart vinden blåser först?",
		drive: "Läser av maktbalansen och kliver alltid över på den sida som ger bäst utdelning.",
		leverage: "Visa att ni sitter på övertaget eller kan erbjuda en säkrare vinst än motståndaren.",
		microTell: "kvick, läsande blick som väger vem som leder rummet",
		weightMod: c => (c.className === "Thief" || c.className === "Bard" ? 1.5 : 1) * (c.stats.INT >= 12 ? 1.15 : 1)
	},
	{
		id: "fanatisk",
		label: "Fanatisk",
		desc: "Besatt av en specifik tro eller ideologi; skyr inga medel för att tvinga sin övertygelse på andra.",
		alignments: ["LG", "LN", "LE", "CE", "CG"],
		conflicts: ["apatisk", "flirtig"],
		voice: "Intensiv, kompromisslös röst som återkommer till den enda sanna läran.",
		mannerism: "Fäster en ofrånvänd blick på motparten och spänner knogarna när läran ifrågasätts.",
		sampleLine: "Tvekan är bara ett annat ord för förräderi — välj din sida nu.",
		drive: "Allt i tillvaron mäts mot hens tro eller övertygelse; inga kompromisser godtas.",
		leverage: "Tala i termer av hens egen lära och fiender; ifrågasättande väcker direkt vrede.",
		microTell: "intensiv, brinnande blick och spända käkar",
		weightMod: c => {
			if (c.faithRank >= 6) return 4.5;
			if (c.faithRank === 5) return 2.8;
			if (c.faithRank <= 2) return 0.25;
			return c.className === "Cleric" || c.className === "Paladin" ? 1.5 : 0.6;
		}
	},
	{
		id: "empatisk",
		label: "Empatisk",
		desc: "Känner andras smärta som sin egen och vägleds alltid av medlidande och förståelse.",
		alignments: ["NG", "CG", "LG"],
		conflicts: ["kylig", "apatisk", "avvisande"],
		voice: "Mjuk, uppmärksam ton som fångar upp det outsagda i rummet.",
		mannerism: "Lutar huvudet lätt på sned, slappnar av i axlarna och läser av andras ansikten.",
		sampleLine: "Du behöver inte spela stark inför mig — jag ser ju att du haft det tungt.",
		drive: "Kan sällan gå förbi någon som lider utan att försöka lätta bördan.",
		leverage: "Ärlighet om nöd, skuld eller sårbarhet öppnar dörrar; grymhet stänger dem helt.",
		microTell: "mjuk, lyhörd blick som läser av stämningen",
		weightMod: c => (c.stats.WIS >= 13 ? 1.3 : 1) * (c.stats.CHA >= 12 ? 1.2 : 1)
	},
	{
		id: "kallsinnig",
		label: "Kallsinnig",
		desc: "Helt oberörd av andras lidande; fattar beslut baserat på ren logik utan känslomässig inblandning.",
		alignments: ["LE", "NE", "LN", "TN"],
		conflicts: ["entusiastisk", "gladlynt", "empatisk_s", "vanskaplig", "skyddande", "sarbar"],
		voice: "Jämn, avmätt och iskallt saklig ton även när ämnet är brutalt.",
		mannerism: "Rör knappt en min; händerna vilar stilla medan hen räknar kallt på utfall.",
		sampleLine: "Känslor löser inga problem — siffror och konsekvenser gör det.",
		drive: "Ser människor som brickor och fattar beslut helt utan medlidande.",
		leverage: "Kall logik, tydlig kostnad-nytta och maktbalans; vädjanden till medkänsla är meningslösa.",
		microTell: "stelt, känslokallt ansiktsuttryck och stilla blick",
		weightMod: c => (c.stats.INT >= 13 ? 1.35 : 1) * (c.className === "Wizard" ? 1.4 : 1) * (c.className === "Commoner" ? 0.5 : 1)
	},
	{
		id: "hedonistisk",
		label: "Hedonistisk",
		desc: "Drivs uteslutande av sökandet efter njutning och bekvämlighet; skyr allt som innebär uppoffring.",
		alignments: ["CN", "CG", "CE", "NE"],
		conflicts: ["stoisk", "apatisk", "formell"],
		voice: "Avslappnad, njutningslysten ton med lätt skratt nära till hands.",
		mannerism: "Lutar sig bekvämt tillbaka, snurrar på bägaren och söker bästa platsen vid elden.",
		sampleLine: "Livet är alldeles för kort för surt öl och tråkigt sällskap.",
		drive: "Söker god mat, vin, sällskap och bekvämlighet och undviker onödigt slit.",
		leverage: "Bjud på gott vin, bekvämlighet, nöjen eller lätta pengar; ogillar hårda uppoffringar.",
		microTell: "avspänd hållning och njutningslystet småleende",
		weightMod: c => (c.className === "Bard" ? 1.8 : 1) * (c.isNoble ? 1.35 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "principfast",
		label: "Principfast",
		desc: "Har en fast uppsättning interna regler och vägrar bryta mot dem, även om det leder till personlig förlust.",
		alignments: ["LG", "LN", "TN", "LE"],
		conflicts: ["impulsiv"],
		voice: "Fast, välavvägd röst som markerar gränser lugnt men orubbligt.",
		mannerism: "Knäpper händerna eller lägger en fast hand på bordet när en gräns dras.",
		sampleLine: "Alla har en linje man inte kliver över — och du står precis på min.",
		drive: "Följer sin egen hårda hederskod även när det kostar vänner, guld eller lugn.",
		leverage: "Respektera hens regler och ordning; bryter man sitt ord är förtroendet förlorat.",
		microTell: "fast, obruten blick och bestämd hållning",
		weightMod: c => (c.stats.WIS >= 13 ? 1.3 : 1) * (c.race === "Dwarf" ? 1.35 : 1)
	},
	{
		id: "rattvis",
		label: "Rättvis",
		desc: "Tror på absolut balans och att alla ska få vad de förtjänar, oavsett rang eller börd.",
		alignments: ["LG", "LN", "NG", "TN"],
		conflicts: [],
		voice: "Balanserad, tydlig röst som väger båda sidor innan dom faller.",
		mannerism: "Lyssnar noggrant på motparten och markerar poänger med korta nickningar.",
		sampleLine: "Jag bryr mig inte om vad din far hette — lika mått gäller för alla här.",
		drive: "Tål inte orättvisor eller särbehandling och kräver att skuld och lön ska stämma.",
		leverage: "Presentera hederliga bevis och rättvisa villkor; favorisering väcker motstånd.",
		microTell: "granskande men balanserad blick",
		weightMod: c => (c.className === "Paladin" ? 2.0 : 1) * (c.stats.WIS >= 13 ? 1.25 : 1)
	},
	{
		id: "arlig",
		label: "Ärlig",
		desc: "Vägrar att ljuga eller dölja sanningen, även när en lögn skulle vara enklare eller säkrare.",
		alignments: ["LG", "NG", "LN", "CG"],
		conflicts: ["manipulativ"],
		voice: "Rak, okonstlad ton — ibland nästan obekvämt rakt på sak.",
		mannerism: "Ser samtalspartnern stadigt i ögonen och skruvar på sig vid halvsanningar.",
		sampleLine: "Du kanske inte vill höra det, men jag tänker inte linda in det åt dig.",
		drive: "Säger som det är och tål illa smussel, krokiga avtal och halvsanningar.",
		leverage: "Lägg korten på bordet direkt; blir någon ertappad med en lögn slutar hen lyssna.",
		microTell: "rak, oförställd blick",
		weightMod: c => (c.className === "Thief" ? 0.35 : 1) * (c.className === "Paladin" ? 1.8 : 1)
	},
	{
		id: "barmhartig",
		label: "Barmhärtig",
		desc: "Visar nåd även mot sina fiender och väljer försoning framför straff.",
		alignments: ["NG", "LG", "CG"],
		conflicts: ["manipulativ", "provokativ"],
		voice: "Lugn, mild röst som försöker dämpa spänningar och ge utrymme för ånger.",
		mannerism: "Håller händerna synliga och öppna; kliver emellan om tonläget blir hårt.",
		sampleLine: "Blod tvättar aldrig rent blod — ge människan en chans att bättra sig.",
		drive: "Föredrar nåd, försoning och fredliga utvägar framför hämnd.",
		leverage: "Visa ånger eller sök en lösning där ingen kommer till skada; grymhet gör hen sträng.",
		microTell: "milt, försonande uttryck kring ögonen",
		weightMod: c => (c.className === "Cleric" ? 1.4 : 1) * (c.stats.WIS >= 13 ? 1.2 : 1)
	},
	{
		id: "grym",
		label: "Grym",
		desc: "Njuter av att orsaka lidande eller utöva makt genom skräck och smärta.",
		alignments: ["CE", "LE", "NE"],
		conflicts: ["gladlynt", "optimistisk", "drommande", "vanskaplig", "empatisk_s", "skyddande", "charmig", "flirtig", "sarbar"],
		voice: "Vass, lågmäld eller hånfull ton som letar efter den ömmaste punkten.",
		mannerism: "Dröjer med ett kallt leende när någon ryggar och kliver gärna för nära.",
		sampleLine: "Det är så mycket lättare att förhandla när den andre vet vad som väntar.",
		drive: "Söker övertag genom rädsla, förnedring och andras svaghet.",
		leverage: "Rå styrka, ömsesidigt egenintresse eller chans att dominera en gemensam fiende.",
		microTell: "kallt, roat drag kring munnen och hård blick",
		weightMod: c => (c.className === "Commoner" ? 0.3 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "ansvarstagande",
		label: "Ansvarstagande",
		desc: "Tar på sig skulden för sina handlingar och ser det som sin plikt att städa upp efter sina misstag.",
		alignments: ["LG", "NG", "LN"],
		conflicts: ["impulsiv"],
		voice: "Tung, pålitlig röst som hellre tar i än skyller ifrån sig.",
		mannerism: "Klämmer nacken lätt när bekymmer hopas och kavlar bokstavligen upp ärmarna.",
		sampleLine: "Mitt misstag, min börda — ställ er åt sidan så reder jag ut det här.",
		drive: "Bär gärna mer än sin del av ansvaret och vägrar lämna ett problem halvgjort.",
		leverage: "Vädja till vem som annars råkar illa ut; skuldkänslor är en kraftfull hävstång.",
		microTell: "allvarlig, jordnära blick och tunga men stadiga axlar",
		weightMod: c => (c.className === "Commoner" ? 1.4 : 1) * (c.ageTier !== "Young Adult" ? 1.2 : 0.9)
	},
	{
		id: "modig",
		label: "Modig",
		desc: "Konfronterar faror och orättvisor trots rädsla; sätter sig själv i skottlinjen för en god sak.",
		alignments: ["LG", "NG", "CG", "CN"],
		conflicts: ["apatisk", "underdanig"],
		voice: "Fast, oförskräckt röst som blir tydligare ju mer pressat läget blir.",
		mannerism: "Lyfter hakan mot fara och tar instinktivt ett steg fram när andra ryggar.",
		sampleLine: "Om någon måste gå först ner i mörkret så är det lika bra att jag gör det.",
		drive: "Viker inte för hot eller övermakt när något viktigt står på spel.",
		leverage: "Respekt, rak utmaning och modiga handlingar; skrämseltaktik får motsatt effekt.",
		microTell: "lyft haka och oförskräckt blick",
		weightMod: c => (c.className === "Fighter" || c.className === "Paladin" || c.className === "Ranger" ? 1.6 : 1)
	},
	{
		id: "odmjuk",
		label: "Ödmjuk",
		desc: "Söker inte beröm eller status och ser sig själv som varken mer eller mindre värd än någon annan.",
		alignments: ["NG", "LG", "TN", "CG"],
		conflicts: ["dominant", "manipulativ", "provokativ"],
		voice: "Lågmäld, jämlik ton utan skryt eller stora åthävor.",
		mannerism: "Viftar bort komplimanger med en liten handrörelse och tackar tyst.",
		sampleLine: "Jag gjorde bara det vem som helst borde ha gjort — inget att orda om.",
		drive: "Gör nytta i det tysta och misstror skryt, pompa och fåfänga.",
		leverage: "Enkel, respektfull ton utan fjäsk; överdrivet smicker gör hen obekväm.",
		microTell: "lågmäld, anspråkslös uppsyn",
		weightMod: c => (c.className === "Commoner" || c.className === "Druid" ? 1.4 : 1) * (c.isNoble ? 0.5 : 1)
	},
	{
		id: "generos",
		label: "Generös",
		desc: "Ger villkorslöst av sina resurser och sin tid för att hjälpa andra.",
		alignments: ["NG", "CG", "LG"],
		conflicts: ["avvisande"],
		voice: "Gästfri, inbjudande röst som gärna bjuder på både mat och goda råd.",
		mannerism: "Skjuter fram bägare, bröd eller stol utan att vänta på att bli tillfrågad.",
		sampleLine: "Sitt ner och ät först — vi kan prata affärer när du fått värme i kroppen.",
		drive: "Delar instinktivt med sig av mat, tid och skydd till den som behöver.",
		leverage: "Tacksamhet och enkel gästfrihet tillbaka; ogillar snålhet och utnyttjande.",
		microTell: "öppet, gästfritt uttryck",
		weightMod: c => (c.race === "Halfling" ? 1.5 : 1) * (c.stats.CHA >= 12 ? 1.2 : 1)
	},
	{
		id: "girig",
		label: "Girig",
		desc: "En osläcklig törst efter mer rikedom och ägodelar; kan aldrig få nog.",
		alignments: ["NE", "LE", "CN", "CE"],
		conflicts: [],
		voice: "Skarp, värderande ton som ofta cirklar kring pris, skuld och värde.",
		mannerism: "Blicken fastnar ofrivilligt på smycken, mynt och fina tyger.",
		sampleLine: "Visst kan jag hjälpa till — men min tid mäts i silver, inte i tack.",
		drive: "Samlar på mynt, ägodelar och fördelar och har svårt att släppa en chans till vinst.",
		leverage: "Guld, exklusiva varor och löften om vinst; snålhet kan också lockas i fällor.",
		microTell: "värderande ögon som snabbt skannar kläder och smycken",
		weightMod: c => (c.className === "Thief" ? 1.5 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "cynisk",
		label: "Cynisk",
		desc: "Tror att alla människor i grunden styrs av själviskhet och misstror därför alla goda gärningar.",
		alignments: ["TN", "NE", "CN", "LN"],
		conflicts: ["optimistisk"],
		voice: "Torr, världstrött röst som möter stora löften med ett snett leende.",
		mannerism: "Höjer ett ögonbryn vid vackra ord och korsar armarna över bröstet.",
		sampleLine: "När någon erbjuder hjälp gratis är det alltid något man betalar dyrare för sen.",
		drive: "Räknar alltid med dolda motiv och skyddar sig genom att aldrig bli naiv.",
		leverage: "Erkänn egennytta öppet och ge konkreta garantier — idealism avfärdas som spel.",
		microTell: "torrt, misstroget lyft på ena ögonbrynet",
		weightMod: c => (c.ageTier !== "Young Adult" ? 1.25 : 0.8) * (c.className === "Thief" ? 1.3 : 1)
	},
	{
		id: "hansynslos",
		label: "Hänsynslös",
		desc: "Gör vad som krävs för att nå sina mål utan att ta hänsyn till de liv som krossas på vägen.",
		alignments: ["LE", "NE", "CE"],
		conflicts: ["vanskaplig", "empatisk_s", "skyddande", "sarbar"],
		voice: "Kort, skarp och obeveklig ton som skär igenom tvekan.",
		mannerism: "Tittar rakt igenom hinder och människor; tålamodet tar slut på sekunder.",
		sampleLine: "Om muren står i vägen river man den — oavsett vem som lutar sig mot den.",
		drive: "Når sitt mål till varje pris och ser samvetsbetänkligheter som svaghet.",
		leverage: "Visa tydlig styrka eller erbjuda snabbaste vägen till hens mål.",
		microTell: "hård, obeveklig blick och sammanbiten käke",
		weightMod: c => (c.className === "Commoner" ? 0.35 : 1) * (c.lvl >= 5 ? 1.3 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "samvetsgrann",
		label: "Samvetsgrann",
		desc: "Noggrann med att göra rätt för sig och plågas av dåligt samvete om hen brister i sin moral.",
		alignments: ["LG", "NG", "LN"],
		conflicts: [],
		voice: "Omsorgsfull, något försiktig ton som noga väger rätt och fel.",
		mannerism: "Rättar till detaljer i sin närhet och rynkar lätt pannan vid slarv.",
		sampleLine: "Låt oss göra det ordentligt från början så ingen behöver ligga vaken sen.",
		drive: "Vill kunna se sig själv i spegeln och plågas genuint av slarv eller svek.",
		leverage: "Vädja till samvete, noggrannhet och vad som är rättvist på sikt.",
		microTell: "omsorgsfull, lätt bekymrad panna",
		weightMod: c => (c.className === "Commoner" || c.className === "Cleric" ? 1.35 : 1)
	},
	{
		id: "forlatande",
		label: "Förlåtande",
		desc: "Hyser inget agg och ger människor en andra chans, oavsett hur djupt de har felat.",
		alignments: ["NG", "CG", "LG"],
		conflicts: ["provokativ", "bitter"],
		voice: "Varm, lugnande röst utan bitterhet eller anklagande undertoner.",
		mannerism: "Släpper spänningen i axlarna och möter även skamsna blickar med värme.",
		sampleLine: "Alla snubblar någon gång — det som räknas är hur man reser sig igen.",
		drive: "Släpper gammalt groll och tror att folk kan bättra sig med rätt stöd.",
		leverage: "Ärlig ursäkt och vilja att bättra sig väger tyngre än gamla meriter.",
		microTell: "varm, rofylld blick utan hårdhet",
		weightMod: c => (c.stats.WIS >= 13 ? 1.25 : 1) * (c.className === "Cleric" ? 1.3 : 1)
	},
	{
		id: "arelysten",
		label: "Ärelysten",
		desc: "Drivs av en brinnande önskan att klättra i status och få sitt namn inskrivet i historieböckerna.",
		alignments: ["LN", "LE", "CN", "NE", "LG"],
		conflicts: ["apatisk", "underdanig"],
		voice: "Självsäker, bärande ton som gärna nämner namn, bedrifter och rang.",
		mannerism: "Rätar på sig inför publik och noterar noga vem i rummet som har inflytande.",
		sampleLine: "Den som nöjer sig med skuggorna blir aldrig ihågkommen när visorna sjungs.",
		drive: "Söker rykte, titlar, erkännande och en större plats i världen.",
		leverage: "Erbjud ära, kontakter, erkännande eller en scen för att glänsa; förakt sårar djupt.",
		microTell: "stolt, högburen haka och hungrig blick",
		weightMod: c => (c.isNoble ? 1.8 : 1) * (c.className === "Bard" || c.className === "Wizard" || c.className === "Fighter" ? 1.35 : 1) * (c.className === "Commoner" ? 0.55 : 1)
	}
];

// ---------- 2. TEMPERAMENT (alla 20 från v1, uppgraderade) ----------
const TEMPERAMENTS = [
	{
		id: "lugn",
		label: "Lugn",
		desc: "Håller huvudet kallt i alla situationer och reagerar sällan med starka emotioner.",
		conflicts: [],
		voice: "Jämn, långsam och samlad röst som aldrig höjs i onödan.",
		mannerism: "Andas lugnt, rör händerna avmätt och tar en kort paus före varje svar.",
		sampleLine: "Lugn nu — vi löser ingenting genom att skrika över varandra.",
		leverage: "Sakliga argument och lugn ton; hets och stress biter inte.",
		microTell: "samlad, avspänd uppsyn",
		weightMod: c => (c.stats.WIS >= 14 ? 1.5 : 1) * (c.className === "Druid" ? 1.5 : 1)
	},
	{
		id: "hetlevrad",
		label: "Hetlevrad",
		desc: "Explosivt humör; minsta provokation kan leda till ett känsloutbrott.",
		conflicts: ["underdanig"],
		voice: "Stark, skiftande röst som snabbt stiger när något skaver.",
		mannerism: "Spänner käkarna, pekar tvärt och slår lätt näven i bordet vid mothugg.",
		sampleLine: "Säg om det där en gång till så får vi se hur modig du är!",
		leverage: "Lätt att provocera till förhastade misstag; lugnas bäst genom rak respekt utan hån.",
		microTell: "spända käkar och kort stubin i blicken",
		weightMod: c => (c.stats.WIS <= 9 ? 1.35 : 1) * (c.className === "Fighter" ? 1.3 : 1)
	},
	{
		id: "melankolisk",
		label: "Melankolisk",
		desc: "Bär på en djup, stillsam sorg och ser ofta världen genom en lins av nostalgi.",
		conflicts: ["flirtig"],
		voice: "Dämpad, mjuk ton med små pauser som om tankarna dröjer i det förflutna.",
		mannerism: "Suckar nästan ohörbart och låter blicken stanna vid fönster eller glöd.",
		sampleLine: "Det var vackrare förr — innan åren hann ifatt oss alla.",
		leverage: "Stillsam närvaro, delade minnen och omtanke; hetsigt skoj stänger hen ute.",
		microTell: "tunga ögonlock och en strimma vemod i blicken",
		weightMod: c => (c.ageTier === "Old" || c.ageTier === "Venerable" || c.ageTier === "Ancient" ? 1.45 : 1)
	},
	{
		id: "optimistisk",
		label: "Optimistisk",
		desc: "Ser alltid glaset som halvfullt och förväntar sig att allt ordnar sig.",
		conflicts: ["avvisande"],
		voice: "Ljus, uppåttonad röst som snabbt hittar ljusglimten i mörka besked.",
		mannerism: "Ler lätt, nickar uppmuntrande och slår ut med händerna i öppna gester.",
		sampleLine: "Äsch, det ser värre ut än det är — det här reder vi ut innan kvällen!",
		leverage: "Måla upp hopp och goda utsikter; kan ibland underskatta reella faror.",
		microTell: "lätt, hoppfullt leende i mungipan",
		weightMod: c => (c.stats.CHA >= 13 ? 1.3 : 1) * (c.race === "Halfling" ? 1.4 : 1)
	},
	{
		id: "orolig",
		label: "Orolig",
		desc: "Ständigt på helspänn; ser potentiella faror och problem i varje gathörn.",
		conflicts: ["karismatisk"],
		voice: "Snabb, lätt spänd röst som ofta inflikar följdfrågor och förbehåll.",
		mannerism: "Kastar korta blickar mot dörren och vrider omedvetet på en ring eller ärmkant.",
		sampleLine: "Hörde ni det där? Och är vi verkligen säkra på att låset håller?",
		leverage: "Erbjud tydliga säkerhetsgarantier och klara planer — eller spela på rädslan för fara.",
		microTell: "lätt rynkad panna och vaksamma ögon",
		weightMod: c => (c.stats.PCP >= 14 ? 1.3 : 1) * (c.stats.WIS <= 9 ? 1.25 : 1)
	},
	{
		id: "kylig",
		label: "Kylig",
		desc: "Emotionellt distanserad och rationell; kan uppfattas som hjärtlös.",
		conflicts: ["vanskaplig", "empatisk_s", "pratsam", "sarbar"],
		voice: "Skarp, kontrollerad och helt oberörd röst utan värme.",
		mannerism: "Håller avstånd, blinkar sällan och mäter folk med stilla distans.",
		sampleLine: "Bespara mig utbrotten och håll dig till vad som faktiskt har hänt.",
		leverage: "Ren logik och skarp kompetens; känslosamhet väcker bara kyla.",
		microTell: "stelt, oberört ansiktsuttryck",
		weightMod: c => (c.stats.INT >= 14 ? 1.4 : 1) * (c.stats.CHA <= 9 ? 1.3 : 1) * (c.className === "Wizard" ? 1.35 : 1)
	},
	{
		id: "impulsiv",
		label: "Impulsiv",
		desc: "Handlar först och tänker sen; styrs helt av sina omedelbara ingivelser.",
		conflicts: ["formell"],
		voice: "Kvick, otålig röst som ofta avbryter sig själv med en ny idé.",
		mannerism: "Lutar sig fram, trummar med foten och har svårt att vänta ut långa utläggningar.",
		sampleLine: "Sluta snacka — vi provar nu och ser vad som händer!",
		leverage: "Snabba erbjudanden, spänning och knappa tidsramar; långbänk gör hen uttråkad.",
		microTell: "ivriga, snabba gester och otålig blick",
		weightMod: c => (c.stats.WIS <= 9 ? 1.6 : 1) * (c.stats.WIS >= 14 ? 0.55 : 1) * (c.ageTier === "Young Adult" ? 1.35 : 1)
	},
	{
		id: "eftertanksam",
		label: "Eftertänksam",
		desc: "Väger varje ord och beslut noggrant; agerar aldrig utan en plan.",
		conflicts: [],
		voice: "Metodisk, prövande röst där varje mening tycks genomtänkt i förväg.",
		mannerism: "Stryker sig över hakan eller lägger fingrarna mot varandra innan hen svarar.",
		sampleLine: "Vänta lite — om vi gör så, vad händer då i nästa steg?",
		leverage: "Ge tid, detaljer och logiska skäl; tål illa att bli pressad till snabba beslut.",
		microTell: "eftertänksamt kisande blick",
		weightMod: c => (c.stats.INT >= 14 || c.stats.WIS >= 14 ? 1.55 : 1) * (c.className === "Wizard" || c.className === "Druid" ? 1.3 : 1)
	},
	{
		id: "bitter",
		label: "Bitter",
		desc: "Ärrad av gamla oförrätter och har svårt att se andras lycka utan förakt.",
		conflicts: ["karismatisk", "charmig", "vanskaplig"],
		voice: "Sträv, syrlig röst som lätt drar fram gamla oförrätter.",
		mannerism: "Drar ner mungiporna och fnyser torrt åt andras framgång.",
		sampleLine: "Jaha, ännu en som tror att världen kommer vara snällare mot just dem.",
		leverage: "Bekräfta gamla oförrätter utan att tycka synd om hen — eller erbjud upprättelse.",
		microTell: "hårt dragna mungipor och trött, skarp blick",
		weightMod: c => (c.stats.CHA <= 9 ? 1.4 : 1) * (c.ageTier === "Young Adult" ? 0.5 : 1.15)
	},
	{
		id: "entusiastisk",
		label: "Entusiastisk",
		desc: "Sjuder av energi och kastar sig in i nya upptåg och sysslor med full kraft.",
		conflicts: ["tystlaten", "avvisande"],
		voice: "Livlig, snabb och medryckande röst som smittar av sig.",
		mannerism: "Rör hela händerna när hen berättar och studsar nästan upp från stolen.",
		sampleLine: "Åh, det där måste jag få se på nära håll — när ger vi oss av?!",
		leverage: "Dela hens entusiasm och bjud in till nytt äventyr eller nytt upptåg.",
		microTell: "glittrande, ivrig blick",
		weightMod: c => (c.stats.CHA >= 13 ? 1.35 : 1) * (c.ageTier === "Young Adult" ? 1.4 : 1) * (c.race === "Gnome" ? 1.4 : 1)
	},
	{
		id: "apatisk",
		label: "Apatisk",
		desc: "Brist på engagemang; verkar helt likgiltig inför vad som händer.",
		conflicts: ["karismatisk", "charmig", "pratsam", "dominant", "flirtig", "provokativ", "overdrivet_artig", "empatisk_s", "skyddande"],
		voice: "Monoton, låg röst där varje svar kommer ett slag för sent.",
		mannerism: "Hänger lätt med axlarna och fäster blicken på en punkt strax bredvid.",
		sampleLine: "Gör som ni vill — det spelar ändå ingen större roll för mig.",
		leverage: "Kräver något som rubbar bekvämligheten direkt eller väcker en gammal gnista.",
		microTell: "trött, uttryckslös blick",
		weightMod: c => (c.className === "Paladin" || c.className === "Bard" ? 0.1 : 1) * (c.stats.CHA <= 9 ? 1.3 : 0.7)
	},
	{
		id: "vresig",
		label: "Vresig",
		desc: "Lättretlig och svår att behaga; svarar oftast med en snäst kommentar.",
		conflicts: ["charmig", "vanskaplig"],
		voice: "Grov, kort och småbutter röst med vassa kanter.",
		mannerism: "Kisar surmulet och suckar demonstrativt när någon stör mitt i sysslan.",
		sampleLine: "Om du inte har något vettigt att säga kan du lika gärna stänga dörren utifrån.",
		leverage: "Var kortfattad, respektera hens tid och visa handlingskraft snarare än fjäsk.",
		microTell: "surmulen rynka mellan ögonbrynen",
		weightMod: c => (c.race === "Dwarf" ? 1.45 : 1) * (c.stats.CHA <= 9 ? 1.4 : 1)
	},
	{
		id: "drommande",
		label: "Drömmande",
		desc: "Ofta mentalt någon annanstans; fokuserad på visioner eller fantasier.",
		conflicts: [],
		voice: "Lätt, svävande ton som ibland tappar tråden mitt i en mening.",
		mannerism: "Blicken glider upp mot takbjälkar eller moln; ler för sig själv åt egna tankar.",
		sampleLine: "Förlåt, vad sa du? Jag tyckte bara ljuset föll precis som i en gammal visa...",
		leverage: "Fånga fantasin med mystik, sagor och ovanliga syner; tappar fokus vid torrt prat.",
		microTell: "lätt frånvarande, drömmande blick",
		weightMod: c => (c.stats.PCP <= 9 ? 1.4 : 1) * (c.race === "Elf" || c.className === "Bard" || c.className === "Wizard" ? 1.3 : 1)
	},
	{
		id: "rastlos",
		label: "Rastlös",
		desc: "Kan inte sitta still; letar ständigt efter förändring eller stimulans.",
		conflicts: ["formell"],
		voice: "Snabb, ivrig ton som gärna hoppar vidare till nästa punkt.",
		mannerism: "Trummar med fingrarna, skiftar tyngd från fot till fot och tittar mot vägen.",
		sampleLine: "Hur länge ska vi stå här och vänta egentligen? Det händer ju ingenting!",
		leverage: "Håll tempot uppe och erbjud rörelse, nyheter eller ett konkret uppdrag.",
		microTell: "rastlösa fingrar och flackande blick",
		weightMod: c => (c.className === "Ranger" || c.className === "Thief" || c.className === "Bard" ? 1.35 : 1)
	},
	{
		id: "stoisk",
		label: "Stoisk",
		desc: "Uthärdar smärta och svårigheter utan att klaga eller visa känslor.",
		conflicts: ["pratsam", "flirtig", "sarbar"],
		voice: "Tät, djupt samlad röst som aldrig gnäller över väder, sår eller slit.",
		mannerism: "Står stadigt som en påle, kniper knappt ögonen i kyla och nickar kargt.",
		sampleLine: "Det gör bara ont tills man vänjer sig — framåt.",
		leverage: "Uthållighet, respekt och tyst lojalitet; klagan och drama väcker tyst förakt.",
		microTell: "stenhårt, oberört lugn i dragen",
		weightMod: c => (c.stats.CON >= 14 ? 1.5 : 1) * (c.race === "Dwarf" ? 1.4 : 1) * (c.className === "Paladin" || c.className === "Druid" ? 1.3 : 1)
	},
	{
		id: "nyfiken",
		label: "Nyfiken",
		desc: "Drivs av en outsinlig törst efter kunskap och vill veta hur allt fungerar.",
		conflicts: [],
		voice: "Pigg, frågvis ton som gärna gräver i små detaljer andra missar.",
		mannerism: "Lutar sig närmare ovanliga föremål och ställer följdfråga på följdfråga.",
		sampleLine: "Vänta — var fick du tag på det där spännet? Och hur funkar låset?",
		leverage: "Erbjud ovanlig information, rykten, hemligheter eller udda föremål att syna.",
		microTell: "nyfiket granskande ögon",
		weightMod: c => (c.stats.INT >= 13 ? 1.5 : 1) * (c.race === "Gnome" || c.className === "Wizard" || c.className === "Bard" ? 1.4 : 1)
	},
	{
		id: "irriterad",
		label: "Irriterad",
		desc: "Ligger på gränsen till ett utbrott; småsaker upplevs som störningsmoment.",
		conflicts: ["charmig", "vanskaplig"],
		voice: "Spänd, avhuggen ton som låter som om tålamodet redan är slut.",
		mannerism: "Kniper ihop ögonen, gnider pannan och avbryter omständliga utläggningar.",
		sampleLine: "Kom till saken innan jag tappar det sista vettet jag har kvar.",
		leverage: "Var snabb, konkret och undvik småprat — eller reta medvetet för att få hen ur balans.",
		microTell: "sammanbitna käkar och irriterad rynka i pannan",
		weightMod: c => (c.stats.CHA <= 9 ? 1.35 : 0.9)
	},
	{
		id: "gladlynt",
		label: "Gladlynt",
		desc: "Sprider god stämning och har nära till skratt även under svåra tider.",
		conflicts: ["avvisande"],
		voice: "Varm, sjungande röst med ett lätt skrockande skratt bakom orden.",
		mannerism: "Ler med hela ansiktet och klappar gärna vänner lätt på axeln.",
		sampleLine: "Skratta medan tänderna sitter kvar — bekymren hinner alltid fram ändå!",
		leverage: "Gott humör, skämt och gemenskap; bister hotfullhet rinner ofta av med ett skämt.",
		microTell: "varma skrattlinjer kring ögonen",
		weightMod: c => (c.stats.CHA >= 13 ? 1.4 : 1) * (c.race === "Halfling" ? 1.45 : 1)
	},
	{
		id: "angslig",
		label: "Ängslig",
		desc: "Plågas av inre tvivel och rädsla för att göra fel eller misslyckas.",
		conflicts: ["karismatisk", "provokativ"],
		voice: "Tvekande, mjuk röst som ofta ursäktar sig i förväg.",
		mannerism: "Kramar händerna framför sig och söker bekräftelse i andras ögon.",
		sampleLine: "Är du helt säker på att det här är rätt? Tänk om jag ställer till det...",
		leverage: "Uppmuntran, trygg ledning och tydliga instruktioner; hårda ord får hen att låsa sig.",
		microTell: "spända axlar och osäker blick",
		weightMod: c => (c.className === "Commoner" ? 1.25 : 0.85) * (c.lvl >= 5 ? 0.55 : 1)
	},
	{
		id: "bestamd",
		label: "Bestämd",
		desc: "När ett beslut väl är fattat finns det inget som kan rubba denna person.",
		conflicts: ["underdanig"],
		voice: "Klar, bestämd röst som avslutar meningar utan frågetecken.",
		mannerism: "Sätter ner foten, lutar sig inte tillbaka och släpper inte blicken i en tvist.",
		sampleLine: "Det är redan avgjort — antingen hänger ni med eller så står ni ur vägen.",
		leverage: "Visa ny avgörande fakta innan beslutet låser sig; tjafs efteråt är lönlöst.",
		microTell: "fast blick och bestämd haka",
		weightMod: c => (c.className === "Paladin" || c.className === "Fighter" ? 1.4 : 1) * (c.lvl >= 4 ? 1.25 : 1)
	}
];

// ---------- 3. SOCIAL STIL (alla 20 från v1, uppgraderade) ----------
const SOCIAL_STYLES = [
	{
		id: "karismatisk",
		label: "Karismatisk",
		desc: "Utstrålar ett naturligt självförtroende som drar till sig folks uppmärksamhet och förtroende.",
		conflicts: [],
		voice: "Varm, fyllig och självklar röst som får rummet att tystna och lyssna.",
		mannerism: "Möter varje persons blick som om just de vore viktigast i rummet.",
		sampleLine: "Hör på mig ett ögonblick — jag lovar att det här är värt din tid.",
		leverage: "Respekt, jämbördig ton och god publik; ogillar att bli avbruten eller förminskad.",
		microTell: "självklart leende och magnetisk blick",
		chaSensitive: "highOnly",
		weightMod: c => {
			if (c.stats.CHA <= 10) return 0;
			if (c.stats.CHA >= 15) return 2.8;
			if (c.stats.CHA >= 13) return 1.5;
			return 0.4;
		}
	},
	{
		id: "butter",
		label: "Butter",
		desc: "Korthuggen och ovillig att delta i konversationer; utstrålar en allmän ovilja.",
		conflicts: [],
		voice: "Korthuggen, dov ton med enstaviga svar och tvära avslut.",
		mannerism: "Fortsätter med sitt medan hen svarar och grymtar hellre än förklarar.",
		sampleLine: "Mm. Kanske. Har du nåt mer, eller får jag jobba ifred?",
		leverage: "Skär bort småpratet och säg vad du vill direkt; visa respekt för hens syssla.",
		microTell: "sammanbiten min och knappt lyft blick",
		weightMod: c => (c.stats.CHA <= 9 ? 1.8 : 1) * (c.race === "Dwarf" ? 1.35 : 1)
	},
	{
		id: "flirtig",
		label: "Flirtig",
		desc: "Använder blickar, komplimanger och ett charmigt tonläge för att få sin vilja igenom eller skapa kontakt.",
		conflicts: [],
		voice: "Lekfull, varm och lite retfull ton med dröjande leenden.",
		mannerism: "Lutar sig lätt in, håller blicken ett slag längre och strör små komplimanger.",
		sampleLine: "Så allvarlig min på ett så trevligt ansikte — kan jag inte få bjuda på ett glas?",
		leverage: "Spela med i charmen eller ge ärlig uppskattning; stelhet kan ibland roa hen.",
		microTell: "lekfullt snedställd blick och dröjande leende",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.stats.CHA >= 13 ? 1.6 : (c.stats.CHA <= 8 ? 0.35 : 0.9)) * (c.className === "Bard" ? 1.6 : 1)
	},
	{
		id: "misstanksam",
		label: "Misstänksam",
		desc: "Ifrågasätter dolda motiv och litar aldrig på vad som sägs vid första anblicken.",
		conflicts: [],
		voice: "Låg, avvaktande ton full av kontrollfrågor och tysta pauser.",
		mannerism: "Kisar lätt, håller ryggen mot väggen och synar händer snarare än ansikten.",
		sampleLine: "Vem har skickat er egentligen — och varför frågar ni just mig?",
		leverage: "Öppenhet, handfasta bevis och att aldrig ljuga; hemlighetsmakeri slår igen dörren.",
		microTell: "vaksam, kisande blick som synar allt",
		weightMod: c => (c.className === "Thief" || c.className === "Ranger" ? 1.5 : 1) * (c.stats.PCP >= 14 ? 1.3 : 1)
	},
	{
		id: "tystlaten",
		label: "Tystlåten",
		desc: "Svarar med så få ord som möjligt och föredrar att lyssna framför att prata.",
		conflicts: [],
		voice: "Sparsam, låg röst där varje yttrat ord får extra tyngd.",
		mannerism: "Nickar eller skakar tyst på huvudet och låter andra fylla tystnaden.",
		sampleLine: "Hm. Se upp norr om bron.",
		leverage: "Tål tystnaden utan att pladdra; ställ raka, enkla frågor som kräver korta svar.",
		microTell: "sluten mun och tyst, lyssnande blick",
		weightMod: c => (c.className === "Ranger" || c.className === "Druid" ? 1.5 : 1) * (c.stats.CHA <= 9 ? 1.35 : 1)
	},
	{
		id: "pratsam",
		label: "Pratsam",
		desc: "Kan prata oavbrutet om allt och inget, ofta snabbare än mottagaren hinner smälta informationen.",
		conflicts: [],
		voice: "Snabb, bubblande röst som hoppar mellan sidospår och lokalt skvaller.",
		mannerism: "Pratar med händerna och fyller varenda tyst sekund med en ny detalj.",
		sampleLine: "Åh, du påminner om min svågers kusin — jo förresten, hörde du vad som hände vid kvarnen?",
		leverage: "Låt hen prata så råkar guldkorn och hemligheter lätt slinka ur av sig själva.",
		microTell: "livlig mimik och ivrigt spelande händer",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.className === "Commoner" || c.className === "Bard" ? 1.35 : 1) * (c.race === "Gnome" || c.race === "Halfling" ? 1.3 : 1)
	},
	{
		id: "dominant",
		label: "Dominant",
		desc: "Tar kontroll över samtalet, avbryter gärna och förväntar sig att andra följer deras ledning.",
		conflicts: [],
		voice: "Bärande, befallande ton som naturligt tar över rummet.",
		mannerism: "Ställer sig bredbent, pekar med rak hand och avbryter tvekande röster.",
		sampleLine: "Nog med tjafs — så här gör vi, och jag förväntar mig att alla hänger med.",
		leverage: "Visa styrka och pondus utan att fjäska; utmanas lätt i stoltheten.",
		microTell: "befallande blick och rak, platskrävande hållning",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.isNoble ? 1.65 : 1) * (c.lvl >= 5 ? 1.35 : 1) * (c.stats.CHA <= 8 ? 0.45 : 1)
	},
	{
		id: "underdanig",
		label: "Underdånig",
		desc: "Undviker konflikt till varje pris och anpassar sina svar för att vara till lags.",
		conflicts: [],
		voice: "Låg, mjuk och inställsam ton som snabbt ger motparten rätt.",
		mannerism: "Böjer nacken lätt, viker med blicken och knäpper händerna tätt mot kroppen.",
		sampleLine: "Självklart, herre — precis som ni säger, jag vill inte vara till besvär.",
		leverage: "Vänlig fasthet ger ärliga svar; hård press får hen att säga vad hen tror du vill höra.",
		microTell: "lätt sänkt blick och böjda axlar",
		weightMod: c => (c.className === "Commoner" ? 1.4 : 0.65) * (c.isNoble ? 0.2 : 1) * (c.lvl >= 5 ? 0.35 : 1)
	},
	{
		id: "sarbar",
		label: "Sårbar",
		desc: "Visar öppet sina känslor och brister, vilket ofta skapar en snabb men skör koppling till andra.",
		conflicts: [],
		voice: "Oskyddad, ärlig röst som lätt skälver när ämnet bränns.",
		mannerism: "Håller handen mot bröstet eller halsen och läser oroligt av om du dömer hen.",
		sampleLine: "Jag vet att det låter dumt, men jag orkar knappt bära det här själv längre.",
		leverage: "Äkta omtanke och trygghet ger djupt förtroende; hån får hen att dra sig helt undan.",
		microTell: "öppen, lite skör blick",
		weightMod: c => (c.className === "Commoner" ? 1.25 : 0.8) * (c.lvl >= 5 ? 0.6 : 1)
	},
	{
		id: "manipulativ",
		label: "Manipulativ",
		desc: "Vänder skickligt samtalet för att plantera idéer eller få andra att agera till deras fördel.",
		conflicts: [],
		voice: "Smidig, mjuk och prövande röst som ställer ledande frågor.",
		mannerism: "Lutad lätt framåt med uppmärksamt leende medan blicken räknar ut nästa drag.",
		sampleLine: "Förstås bestämmer du själv — jag tänkte bara på hur tråkigt det vore om du gick miste om det.",
		leverage: "Låt inte hen styra frågan; syna baktankar eller erbjud ett ömsesidigt spel.",
		microTell: "halvt, prövande leende och kalkylerande blick",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.stats.INT >= 13 || c.stats.CHA >= 13 ? 1.4 : 0.65) * (c.className === "Thief" || c.className === "Bard" ? 1.45 : 1) * (c.className === "Paladin" ? 0 : 1)
	},
	{
		id: "vanskaplig",
		label: "Vänskaplig",
		desc: "Öppen, varm och bjuder in till samtal med en genuin vilja att lära känna personen framför sig.",
		conflicts: [],
		voice: "Hjärtlig, välkomnande röst som snabbt får främlingar att slappna av.",
		mannerism: "Möter folk med öppna handflator, varm blick och ett äkta leende.",
		sampleLine: "Välkommen in! Kom, sätt dig vid elden och berätta varifrån vägarna fört dig.",
		leverage: "Ömsesidig vänlighet, ett ärligt samtal och gott uppsåt öppnar alla dörrar.",
		microTell: "varmt, välkomnande leende",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.stats.CHA >= 12 ? 1.4 : 0.85) * (c.race === "Halfling" ? 1.4 : 1)
	},
	{
		id: "avvisande",
		label: "Avvisande",
		desc: "Kallt avståndstagande; visar tydligt att de inte är intresserade av social interaktion.",
		conflicts: [],
		voice: "Kort, sval och avslutande ton som markerar att samtalet är över.",
		mannerism: "Vänder axeln halvt bort och ser demonstrativt förbi den som talar.",
		sampleLine: "Jag känner er inte, och jag har ingen önskan att ändra på det.",
		leverage: "Kom med något som direkt angår hens intressen eller status — småprat faller platt.",
		microTell: "kylig, bortvänd blick och sluten hållning",
		weightMod: c => (c.stats.CHA <= 9 ? 1.65 : 0.85) * (c.isNoble ? 1.25 : 1)
	},
	{
		id: "overdrivet_artig",
		label: "Överdrivet artig",
		desc: "Använder nästan komiskt formella titlar och etikett, vilket kan kännas både fint och distanserande.",
		conflicts: [],
		voice: "Sirlig, noggrant artikulerad röst full av titlar och utsökta fraser.",
		mannerism: "Bockar eller niger ett snäpp djupare än nödvändigt med välvårdade gester.",
		sampleLine: "Om ers högvälborna nåd tillåter en ödmjuk invändning i allra största vördnad...",
		leverage: "Svara med gott skick och respektfulla former; rå burdushet möts med isande hövlighet.",
		microTell: "sirligt leende och strikt, hövlig hållning",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.isNoble ? 1.8 : 0.85) * (c.className === "Wizard" || c.className === "Bard" ? 1.2 : 1)
	},
	{
		id: "sarkastisk",
		label: "Sarkastisk",
		desc: "Använder ironi och bitande kommentarer som döljer deras sanna åsikt bakom ett lager av humor.",
		conflicts: [],
		voice: "Torr, rapp och lagom syrlig ton med perfekt tajmade pauser.",
		mannerism: "Drar snett på ena mungipan och lyfter lätt på ögonbrynet åt stora ord.",
		sampleLine: "Vilken lysande plan — vad skulle någonsin kunna gå fel med det?",
		leverage: "Ta pikarna med glimten i ögat och svara lika rappt; surhet gör dig till lätt byte.",
		microTell: "snett, ironiskt leende i mungipan",
		weightMod: c => (c.stats.INT >= 12 ? 1.3 : 1) * (c.className === "Thief" || c.className === "Bard" ? 1.4 : 1)
	},
	{
		id: "empatisk_s",
		label: "Empatisk",
		desc: "Lyssnar aktivt och speglar andras känslor, vilket får folk att känna sig djupt förstådda.",
		conflicts: [],
		voice: "Lugn, varm och följsam röst som stannar upp och verkligen hör efter.",
		mannerism: "Nickar mjukt medan andra talar och speglar stillsamt deras uttryck.",
		sampleLine: "Jag hör vad du säger — ta den tid du behöver, jag lyssnar.",
		leverage: "Uppriktighet och mänskliga skäl; cyniska eller grymma argument stöter bort hen.",
		microTell: "varm, uppmärksam och lyssnande blick",
		weightMod: c => (c.stats.WIS >= 13 || c.stats.CHA >= 13 ? 1.4 : 0.9) * (c.className === "Cleric" ? 1.3 : 1)
	},
	{
		id: "reserverad",
		label: "Reserverad",
		desc: "Håller sitt privatliv och sina sanna tankar bakom en mur av artig men intetsägande konversation.",
		conflicts: [],
		voice: "Väluppfostrad men neutral ton som aldrig avslöjar för mycket.",
		mannerism: "Håller händerna stilla, ler sparsamt och styr skickligt bort personliga frågor.",
		sampleLine: "Det är vänligt av er att fråga, men vi håller oss helst till sakfrågan.",
		leverage: "Tålamod, diskretion och att inte tränga sig på; vinner förtroende först över tid.",
		microTell: "sluten, behärskad min",
		weightMod: c => (c.race === "Elf" ? 1.45 : 1) * (c.isNoble ? 1.3 : 1)
	},
	{
		id: "provokativ",
		label: "Provokativ",
		desc: "Söker konfrontation genom att medvetet säga saker som utmanar eller upprör motparten.",
		conflicts: [],
		voice: "Utmanande, skarp och högljudd ton som gärna trycker på ömma tår.",
		mannerism: "Lutar hakan framåt med ett utmanande flin för att se hur mycket du tål.",
		sampleLine: "Så ni kallar er äventyrare? Jag har sett mjölnardrängar med mer ryggrad.",
		leverage: "Håll huvudet kallt och svara med skärpa eller mod — att tappa fattningen är att förlora.",
		microTell: "utmanande flin och trotsig blick",
		chaSensitive: "frictionOnLow",
		weightMod: c => (c.className === "Fighter" || c.className === "Thief" ? 1.35 : 0.85) * (c.className === "Commoner" ? 0.65 : 1)
	},
	{
		id: "charmig",
		label: "Charmig",
		desc: "Har en naturlig förmåga att behaga andra och få sociala situationer att flyta smidigt.",
		conflicts: [],
		voice: "Mjuk, smidig och lättsam röst som smörjer stämningen utan ansträngning.",
		mannerism: "Leende ögon, lediga gester och en förmåga att säga exakt rätt sak i rätt ögonblick.",
		sampleLine: "Kom igen nu, vänner — ett gott ord och ett gott avtal tjänar vi alla på.",
		leverage: "Goda manér, ömsesidig fördel och humor; grova hot förstör bara stämningen.",
		microTell: "lätt, avväpnande leende",
		chaSensitive: "highOnly",
		weightMod: c => {
			if (c.stats.CHA <= 9) return 0;
			if (c.stats.CHA >= 14) return 2.4;
			if (c.stats.CHA >= 12) return 1.3;
			return 0.45;
		}
	},
	{
		id: "formell",
		label: "Formell",
		desc: "Följer strikta sociala protokoll och håller en professionell distans utan personliga inslag.",
		conflicts: [],
		voice: "Vårdad, korrekt och saklig röst som håller tydlig rang och ordning.",
		mannerism: "Står rakt, använder efternamn eller titlar och undviker familjära gester.",
		sampleLine: "Var god ange ert ärende och vem som står i borgen för er.",
		leverage: "Korrekt uppträdande, brev, sigill och att följa rätt gång i ärendet.",
		microTell: "stram, korrekt hållning och saklig blick",
		weightMod: c => (c.isNoble ? 1.8 : 1) * (c.className === "Paladin" || c.className === "Cleric" ? 1.4 : 1) * (c.className === "Commoner" ? 0.55 : 1)
	},
	{
		id: "skyddande",
		label: "Skyddande",
		desc: "Mån om andras välmående i rummet och tar instinktivt på sig rollen som försvarare.",
		conflicts: [],
		voice: "Stadig, lugnande mot svaga — men omedelbart vass mot den som hotar dem.",
		mannerism: "Placerar sig naturligt mellan dörren och sitt sällskap och vakar över rummet.",
		sampleLine: "Håll dig bakom mig — ska någon förbi här får de ta sig igenom mig först.",
		leverage: "Visa att du värnar om samma människor eller bygd; hot mot skyddslingar väcker raseri.",
		microTell: "vaksam men trygg blick över rummet",
		weightMod: c => (c.className === "Paladin" || c.className === "Fighter" || c.className === "Ranger" ? 1.5 : 1)
	}
];

// ---------- 4. SPÄNNING / SAMSPEL (kurerade kontraster + CHA/tro-friktion) ----------
const TENSION_PAIRS = [
	{ a: "empatisk", b: "butter", text: "Bryr sig på riktigt om hur folk mår, men har noll tålamod med gnäll — hjälper först och muttrar surt efteråt." },
	{ a: "empatisk", b: "vresig", text: "Låter som om allt är till besvär, men släpper ändå allt för att hjälpa någon i verklig nöd." },
	{ a: "empatisk", b: "reserverad", text: "Känner starkt med andra men håller distans; visar omsorg genom tysta handlingar snarare än varma ord." },
	{ a: "empatisk", b: "sarkastisk", text: "Döljer ett mjukt hjärta bakom vassa skämt — ju mer hen retas, desto mer bryr hen sig egentligen." },
	{ a: "empatisk", b: "stoisk", text: "Visar knappt egna känslor, men bär tyst andras bördor utan att begära ett ord till tack." },
	{ a: "modig", b: "angslig", text: "Tvivlet och rädslan sitter ständigt i bröstet, men hen kliver ändå fram — modet är ett hårt val varje gång." },
	{ a: "modig", b: "orolig", text: "Ser varenda möjlig katastrof i förväg, men går likväl först in när någon måste göra det." },
	{ a: "cynisk", b: "lojal", text: "Förväntar sig svek från hela världen, utom från den lilla krets hen valt att försvara till döden." },
	{ a: "cynisk", b: "skyddande", text: "Tror det värsta om folk — just därför ställer hen sig envist mellan de svaga och faran." },
	{ a: "lojal", b: "misstanksam", text: "Tar lång tid att vinna över, men när tilliten väl sitter är den orubblig." },
	{ a: "lojal", b: "butter", text: "Slösar inte på stora ord eller beröm, men dyker alltid upp först när en vän sitter i knipa." },
	{ a: "arlig", b: "sarkastisk", text: "Säger alltid sanningen, men klär in den i så torr ironi att folk sällan vet om de just blivit hånade." },
	{ a: "arlig", b: "tystlaten", text: "Ljuger aldrig — håller hellre helt tyst och låter folk dra sina egna förhastade slutsatser." },
	{ a: "generos", b: "butter", text: "Skjuter över mat, mynt eller hjälp med en sur grimas och fräser åt folk som försöker tacka." },
	{ a: "generos", b: "vresig", text: "Ger bort mer än hen egentligen har råd med, samtidigt som hen klagar högljutt över allas oförmåga." },
	{ a: "generos", b: "reserverad", text: "Hjälper gärna i det tysta men blir synbart obekväm av tacksamhet och byter snabbt ämne." },
	{ a: "bitter", b: "barmhartig", text: "Har själv blivit bränd och bär på ärr, men vägrar bli lika hård som dem som skadade hen." },
	{ a: "hetlevrad", b: "overdrivet_artig", text: "Håller en stel, oklanderligt artig fasad tills något tippar över kanten — då smäller det hårt." },
	{ a: "hetlevrad", b: "formell", text: "Pansrar sitt korta humör med strikt etikett, men minsta oförrätt får fasaden att spricka." },
	{ a: "hetlevrad", b: "samvetsgrann", text: "Brusar upp blixtsnabbt men skäms efteråt och försöker klumpigt ställa allt till rätta." },
	{ a: "hetlevrad", b: "ansvarstagande", text: "Tappar lätt humöret under press, men tar alltid efteråt fullt ansvar för skadan." },
	{ a: "dominant", b: "orolig", text: "Försöker styra varje samtal just för att hen känner att minsta tappade kontroll leder till katastrof." },
	{ a: "girig", b: "charmig", text: "Varm, leende och lätt att tycka om — tills man märker att notan alltid landar i ens eget knä." },
	{ a: "girig", b: "vanskaplig", text: "Genuint sällskaplig, men glömmer aldrig ett lån och håller stenkoll på varenda kopparmynt." },
	{ a: "girig", b: "overdrivet_artig", text: "Bockar, ler och smickrar medan blicken snabbt värderar varenda silverknapp på gästens rock." },
	{ a: "kallsinnig", b: "overdrivet_artig", text: "Sammetslen hövlighet över isande beräkning — artigheten blir bara mer obehaglig när hotet skymtar." },
	{ a: "kallsinnig", b: "charmig", text: "En avväpnande, polerad fasad som gör det nästan omöjligt att se när kniven redan är dragen." },
	{ a: "kylig", b: "skyddande", text: "Visar inga mjuka känslor, men räknar iskallt på risker för att hålla sina skyddslingar vid liv." },
	{ a: "idealistisk", b: "vresig", text: "Drömmer om en bättre värld och är ständigt småsur över att verkligheten vägrar leva upp till den." },
	{ a: "idealistisk", b: "butter", text: "Bär på höga ideal men har tröttnat på fagert prat — kräver handling istället för tal." },
	{ a: "melankolisk", b: "vanskaplig", text: "Har en stillsam, tröstande värme — någon som verkligen förstår hur tungt livet kan kännas." },
	{ a: "melankolisk", b: "empatisk_s", text: "Lyssnar med en djup, sorgsen förståelse som får folk att lätta sina hjärtan utan att märka det." },
	{ a: "tystlaten", b: "nyfiken", text: "Säger nästan ingenting själv, men suger åt sig varenda detalj och småler när pusselbitar faller på plats." },
	{ a: "pratsam", b: "misstanksam", text: "Pratar oavbrutet för att fylla tystnaden och fiska efter motsägelser i andras berättelser." },
	{ a: "ansvarstagande", b: "misstanksam", text: "Litar inte på att någon annan gör jobbet ordentligt, så hen tar hellre på sig hela bördan själv." },
	{ a: "odmjuk", b: "bestamd", text: "Skryter aldrig och kräver ingen titel, men viker inte en tum när ett beslut väl är fattat." },
	{ a: "adel", b: "sarkastisk", text: "Gör alltid det rätta till slut, men kan inte låta bli att raljera över hur klumpiga alla andra är." },
	{ a: "rattvis", b: "hetlevrad", text: "Tål inte orättvisor ens i småsaker och tappar lätt humöret mot översittare." },
	{ a: "arelysten", b: "overdrivet_artig", text: "Bockar djupt för överordnade idag medan hen i tysthet planerar att sitta på deras stol imorgon." },
	{ a: "nihilistisk", b: "sarkastisk", text: "Ser tillvaron som ett dåligt skämt och möter allvaret med torr, mörk galghumor." },
	{ a: "hedonistisk", b: "pragmatisk", text: "Njuter gärna av gott vin och bekvämlighet, men aldrig på ett sätt som hotar skinnet eller pungen." },
	{ a: "fanatisk", b: "lugn", text: "Ingen skrikande svärmare — tvärtom skrämmande samlad, tålmodig och helt omöjlig att resonera bort från sin tro." },
	{ a: "fanatisk", b: "eftertanksam", text: "Håller fast vid sin lära med kall, metodisk skärpa snarare än blint raseri." },
	{ a: "opportunistisk", b: "charmig", text: "Får även folk som nyss blivit överlistade att undra om det inte ändå var en trevlig affär." },
	{ a: "barmhartig", b: "stoisk", text: "Visar sällan mildhet med ord, men skonar fiender och sköter sårade utan stora gester." }
];

const LOW_CHA_FRICTION = {
	flirtig: "Låg CHA: Försöker flirta och spela på charm, men tajmingen haltar och replikerna landar lätt klumpigt.",
	dominant: "Låg CHA: Försöker ta befälet i samtalet men saknar naturlig pondus — blir lätt stel eller högljudd när folk inte lyder.",
	manipulativ: "Låg CHA: Försöker styra samtalet i smyg, men baktankarna lyser lätt igenom för den som lyssnar noga.",
	overdrivet_artig: "Låg CHA: Den överdrivna artigheten låter mer spänd och obekväm än världsvan.",
	pratsam: "Låg CHA: Pratar på utan att märka när lyssnaren tappat tålamodet eller försöker byta ämne.",
	provokativ: "Låg CHA: Försöker vara vass och utmanande, men landar ofta i plumpa eller klumpiga pikar.",
	vanskaplig: "Låg CHA: Menar väl och vill gärna vara trevlig, men har en kantig eller lite tafatt framtoning."
};

function computeTension(moral, temp, social, normCtx) {
	const ids = new Set([moral.id, temp.id, social.id]);

	// 1. Låg-CHA social friktion har hög spelbarhet när den slår in
	if (normCtx.stats.CHA <= 8 && LOW_CHA_FRICTION[social.id]) {
		return LOW_CHA_FRICTION[social.id];
	}

	// 2. Kurerat samspel mellan valda drag
	const matches = TENSION_PAIRS.filter(p => ids.has(p.a) && ids.has(p.b));
	if (matches.length > 0) return pickRandom(matches).text;

	// 3. Tro / moral-friktion (stark tro + krass eller egennyttig moral)
	if (normCtx.faithRank >= 5 && ["pragmatisk", "cynisk", "opportunistisk", "hedonistisk", "sjalvisk", "girig"].includes(moral.id)) {
		return "Spänning i tron: Starkt hängiven sin gud, men tolkar läran genom en tydligt krass eller egennyttig lins.";
	}
	if (normCtx.faithRank <= 1 && moral.id === "fanatisk") {
		return "Spänning: Hängiven inte en gud utan en världslig sak, orden eller övertygelse.";
	}
	return null;
}

// ---------- 5. HEMLIGHETER (rensade, anakronismfria, tier-uppdelade) ----------
const SECRETS = [
	// --- EVERYDAY (jordnära medeltida vardagshemligheter) ---
	{ id: "sec_debt_local", tier: "everyday", text: "Har en obetald skuld till den lokale mjölnaren eller värdshusvärden", hook: "Blir spänd om skulder eller lokala handlare kommer på tal." },
	{ id: "sec_hidden_silver", tier: "everyday", text: "Gömmer en liten silvergömma som inte ens den egna familjen känner till", hook: "Vakar svartsjukt över en viss golvtilja, kista eller skogsglänta." },
	{ id: "sec_petty_theft", tier: "everyday", text: "Stal spannmål eller ett verktyg under ett nödår och skyllde på en luffare", hook: "Byter ämne om gammal stöld eller rättvisa nämns." },
	{ id: "sec_forbidden_crush", tier: "everyday", text: "Hyser en förbjuden förälskelse i någon i trakten som redan är bortlovad", hook: "Tappar lätt fokus när personen nämns i förbigående." },
	{ id: "sec_cheated_dice", tier: "everyday", text: "Fuskade i tärningsspel och vann ett värdefullt föremål som gnager på samvetet", hook: "Undviker numera spelbord eller blir nervös kring gamla spelkamrater." },
	{ id: "sec_false_age", tier: "everyday", text: "Ljuger om sin ålder eller sitt ursprung för att slippa skvaller och frågor", hook: "Ger lätt motsägelsefulla svar om sin ungdom." },
	{ id: "sec_poacher_cover", tier: "everyday", text: "Känner till en lokal tjuvskytt men håller tyst i utbyte mot kött ibland", hook: "Försvarar jägare lite för ivrigt när skogvaktaren kommer på tal." },
	{ id: "sec_unopened_letter", tier: "everyday", text: "Gömmer ett oöppnat brev från en försvunnen släkting som hen inte vågar läsa", hook: "Bär brevet insytt i fodret eller gömt i sin packning." },
	{ id: "sec_broke_tool", tier: "everyday", text: "Skadade av misstag en grannes boskap eller redskap och har tigit om det", hook: "Undviker den drabbade grannen och erbjuder överdrivet gärna småtjänster." },
	{ id: "sec_secret_drink", tier: "everyday", text: "Smygdricker billigt brännvin i ensamhet för att orka med vardagen", hook: "Har ibland en svag doft av sprit trots prydlig yta." },
	{ id: "sec_watered_goods", tier: "everyday", text: "Spädde ut varor eller fuskade med mått en gång när kassan sinade", hook: "Blir påtagligt defensiv om någon granskar vikter eller kvalitet." },
	{ id: "sec_bastard_child", tier: "everyday", text: "Har ett oäkta barn i en grannby som få här känner till", hook: "Skickar i smyg mynt eller gåvor med förbifarande resenärer." },
	{ id: "sec_illiterate", tier: "everyday", text: "Låtsas kunna läsa och skriva bättre än hen faktiskt kan", hook: "Skyller på dåligt ljus eller trötta ögon när ett brev ska läsas.", excludedClasses: ["Wizard", "Cleric", "Bard", "Druid"] },
	{ id: "sec_hid_runaway", tier: "everyday", text: "Gömde en rymling i ladan en natt och vågar aldrig berätta det", hook: "Stelnar till när stadsvakter frågar efter försvunna personer." },
	{ id: "sec_family_grudge", tier: "everyday", text: "Bär på ett djupt, tyst agg mot ett syskon efter en gammal arvstvist", hook: "Kallnar genast i tonen om familjenamnet eller arvet berörs." },
	{ id: "sec_pawned_heirloom", tier: "everyday", text: "Förlorade ett släktföremål på spel och har ersatt det med en billig kopia", hook: "Får panik om någon vill syna föremålet på nära håll." },
	{ id: "sec_informed_bailiff", tier: "everyday", text: "Angav en illa omtyckt granne till fogden för länge sedan", hook: "Känner obehag när grannens familj korsar hens väg." },
	{ id: "sec_tax_skim", tier: "everyday", text: "Undanhöll en del av skörden eller förtjänsten från skatteindrivaren", hook: "Blir genast misstänksam mot skrivare, fogdar och främlingar med räkenskaper." },
	{ id: "sec_strange_charm", tier: "everyday", text: "Bär i smyg en vidskepelseamulett som byprästen skulle fördöma", hook: "Trevar omedvetet under kragen när något otäckt sker.", excludedClasses: ["Paladin", "Cleric"] },
	{ id: "sec_hidden_ailment", tier: "everyday", text: "Döljer en envis krämpa eller gammal skada för att inte verka svag", hook: "Döljer en svag hälta eller stelhet i handen efter ansträngning." },
	{ id: "sec_bad_favor", tier: "everyday", text: "Står i tacksamhetsskuld till en person hen inte längre litar på", hook: "Räds dagen då tjänsten ska krävas tillbaka." },
	{ id: "sec_tall_tales", tier: "everyday", text: "Har skarvat ordentligt om sina gamla resor och bedrifter för att få respekt", hook: "Svamlar till om någon som faktiskt varit på platsen ställer följdfrågor." },
	{ id: "sec_found_ring", tier: "everyday", text: "Hittade ett värdefullt smycke längs vägen och behöll det utan att efterlysa ägaren", hook: "Vågar varken bära eller sälja smycket i hemtrakten." },
	{ id: "sec_secret_meetings", tier: "everyday", text: "Smyger ut om kvällarna för att träffa någon från fel sida av ståndsskillnaden", hook: "Har dåliga bortförklaringar för var hen varit efter skymning." },

	// --- DRAMATIC (tyngre äventyrshemligheter med tydliga krav) ---
	{ id: "sec_murder", tier: "dramatic", text: "Har mördat någon i hemlighet och gömt spåren", hook: "En borttappad detalj eller ett oväntat vittne kan avslöja allt.", minLevel: 1, excludedAlignments: ["LG", "NG", "CG"], excludedClasses: ["Paladin"] },
	{ id: "sec_wanted", tier: "dramatic", text: "Är efterlyst i ett annat län under ett annat namn", hook: "Håller sig undan främmande kurirer och efterlysningsplakat.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_stolen_relic", tier: "dramatic", text: "Har stulit en helig relik eller dyrgrip från ett tempel", hook: "Ett tempel följer fortfarande spåren efter det försvunna föremålet.", minLevel: 1, excludedAlignments: ["LG"], excludedClasses: ["Paladin"] },
	{ id: "sec_deserter", tier: "dramatic", text: "Deserterade från en furstes eller barons här under en blodig kampanj", hook: "Reagerar hårt på fälttecken och gamla regementsnamn.", minLevel: 0, allowedClasses: ["Fighter", "Ranger", "Thief", "Commoner"] },
	{ id: "sec_spy", tier: "dramatic", text: "Har fungerat som spejare eller hemlig budbärare åt en främmande makt", hook: "Sitter på kodade meddelanden och kontakter som fortfarande kan vakna.", minLevel: 2, excludedClasses: ["Paladin"] },
	{ id: "sec_secret_order", tier: "dramatic", text: "Tillhör i hemlighet ett dolt brödraskap eller en hemlig orden", hook: "Känner igen ett diskret tecken eller lösen som öppnar dolda dörrar.", minLevel: 2 },
	{ id: "sec_broken_vow", tier: "dramatic", text: "Har brutit ett heligt löfte och döljer det av skam och fruktan", hook: "Plågas i tysthet och söker botgöring utan att avslöja brottet.", minLevel: 1, allowedClasses: ["Cleric", "Paladin", "Druid"] },
	{ id: "sec_secret_faith", tier: "dramatic", text: "Dyrkar i hemlighet en annan gud än den hen öppet bekänner sig till", hook: "Har en dold helig symbol och undviker att svära vid den officiella guden.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_noble_bastard", tier: "dramatic", text: "Är oäkta barn till en högadlig ätt men döljer sitt blod", hook: "Bär ett diskret arvegods eller liknar en känd adelsman för mycket.", minLevel: 0, excludeNoble: true },
	{ id: "sec_forged_lineage", tier: "dramatic", text: "Familjens adelsbrev och börd vilar på en gammal förfalskning", hook: "Fruktar släktforskare och rivaler som gräver i arkiven.", minLevel: 0, requireNoble: true },
	{ id: "sec_betrayed_comrade", tier: "dramatic", text: "Svek en kamrat i strid för att rädda sitt eget skinn", hook: "Lever med vissheten att kamraten — eller hens syskon — kan leva.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_stolen_identity", tier: "dramatic", text: "Stal en död främlings namn och lever under lånad identitet", hook: "Kan få svårt om någon från det riktiga namnets hemtrakt dyker upp.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_family_curse", tier: "dramatic", text: "Bär på en gammal förbannelse vars första tecken börjat visa sig", hook: "Söker i smyg efter en lärd, örtkunnig eller präst som kan bryta den.", minLevel: 1 },
	{ id: "sec_unknown_artifact", tier: "dramatic", text: "Gömmer ett märkligt magiskt föremål vars sanna kraft hen inte förstår", hook: "Föremålet reagerar ibland oväntat och någon annan letar efter det.", minLevel: 1 },
	{ id: "sec_guild_debt", tier: "dramatic", text: "Står i djup blodsskuld till ett tjuvgille eller en skum beskyddare", hook: "Måste ibland utföra obehagliga tjänster utan att kunna förklara varför.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_witnessed_murder", tier: "dramatic", text: "Bevittnade ett politiskt mord men teg för att skydda sin familj", hook: "Känner igen mördarens röst eller sigill om det dyker upp igen.", minLevel: 0 },
	{ id: "sec_former_cultist", tier: "dramatic", text: "Hade en gång samröre med en förbjuden kult och flydde därifrån", hook: "Känner till kultens tecken — och de har inte glömt avhopparen.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_forbidden_tome", tier: "dramatic", text: "Gömmer en förbjuden skrift eller kättarsk formelsamling", hook: "Vågar varken bränna boken eller visa den för fel ögon.", minLevel: 2, allowedClasses: ["Wizard", "Cleric", "Bard"] },
	{ id: "sec_sold_out_town", tier: "dramatic", text: "Sålde ut en karavan eller befästning till fienden i en tidigare konflikt", hook: "Blev rikare den vintern, men vågar aldrig återvända till platsen.", minLevel: 2, excludedAlignments: ["LG", "NG", "CG"], excludedClasses: ["Paladin"] },
	{ id: "sec_ruin_map", tier: "dramatic", text: "Äger en sliten karta till en glömd gravkammare som hen aldrig vågat uppsöka", hook: "Kan dela kartan i utbyte mot beskydd eller en del av bytet.", minLevel: 1 },
	{ id: "sec_escaped_serf", tier: "dramatic", text: "Var en gång livegen eller träl men rymde och byggde ett nytt liv här", hook: "Stelnar till vid adliga ryttare från hemprovinsen.", minLevel: 0, excludeNoble: true },
	{ id: "sec_outlaw_kin", tier: "dramatic", text: "Försörjer i smyg en fredlös släkting som gömmer sig i skogarna", hook: "Saknar ibland matförråd eller förband som försvunnit utan förklaring.", minLevel: 0 },
	{ id: "sec_two_masters", tier: "dramatic", text: "Har svurit lojalitet till två herrar vars intressen snart kommer att krocka", hook: "Försöker desperat spela båda sidor innan lojaliteten sätts på prov.", minLevel: 2 },
	{ id: "sec_dark_healing", tier: "dramatic", text: "Överlevde en dödlig skada genom förbjuden magi och känner ännu kylan i ärret", hook: "Ärret smärtar i närheten av mörk magi eller odöda.", minLevel: 3 },
	{ id: "sec_stolen_ledgers", tier: "dramatic", text: "Kom över komprometterande räkenskaper eller brev om en mäktig adelsätt", hook: "Håller dem gömda som livförsäkring om något skulle hända.", minLevel: 1, allowedClasses: ["Thief", "Bard", "Wizard"] },
	{ id: "sec_smuggler_ties", tier: "dramatic", text: "Samarbetade en gång med smugglare och de har nyss hört av sig igen", hook: "Känner till hemliga vägar, bryggor eller lösenord i trakten.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_hidden_brand", tier: "dramatic", text: "Bär ett dolt brännmärke eller en förbjuden tatuering under kläderna", hook: "Håller alltid handleder och axlar täckta även i sommarvärme.", minLevel: 1, excludedClasses: ["Paladin"] },
	{ id: "sec_failed_rebellion", tier: "dramatic", text: "Deltog i ett krossat uppror i en grannprovins och kom undan med nöd och näppe", hook: "Reagerar starkt på skattefogdar och garnisonssoldater.", minLevel: 2 }
];

function secretMatches(s, normCtx) {
	if (s.minLevel !== undefined && normCtx.lvl < s.minLevel) return false;
	if (s.allowedClasses && !s.allowedClasses.includes(normCtx.className)) return false;
	if (s.excludedClasses && s.excludedClasses.includes(normCtx.className)) return false;
	if (s.requireNoble && !normCtx.isNoble) return false;
	if (s.excludeNoble && normCtx.isNoble) return false;
	if (s.allowedAlignments && !s.allowedAlignments.includes(normCtx.alignment)) return false;
	if (s.excludedAlignments && s.excludedAlignments.includes(normCtx.alignment)) return false;
	return true;
}

function pickSecretForCtx(normCtx) {
	const mode = normCtx.secretMode || "auto";
	if (mode === "none") return null;

	// Point 5: eventuella lokala krokar från region-/stadsprofil
	const localHooks = (normCtx.profile && Array.isArray(normCtx.profile.localHooks))
		? normCtx.profile.localHooks.map((h, i) => typeof h === "string"
			? { id: "local_hook_" + i, tier: "everyday", text: h, hook: "Lokal förankring i trakten." }
			: { id: h.id || ("local_hook_" + i), tier: h.tier || "everyday", text: h.text, hook: h.hook || "Lokal förankring i trakten." })
		: [];
	const allSecrets = SECRETS.concat(localHooks);

	let targetTier;
	if (mode === "everyday" || mode === "dramatic") {
		targetTier = mode;
	} else {
		// Balanserad sannolikhet (synk med "ibland är en bonde bara en bonde")
		let chance, dramaticShare;
		if (normCtx.className === "Commoner" && !normCtx.isNoble) {
			chance = 0.18;
			dramaticShare = 0.08;
		} else if (normCtx.lvl >= 5 || normCtx.isNoble) {
			chance = 0.55;
			dramaticShare = normCtx.className === "Commoner" ? 0.5 : 0.7;
		} else {
			// Klassad lvl 1-4
			chance = 0.40;
			dramaticShare = 0.35;
		}

		if (Math.random() >= chance) return null;
		targetTier = (Math.random() < dramaticShare) ? "dramatic" : "everyday";
	}

	let pool = allSecrets.filter(s => s.tier === targetTier && secretMatches(s, normCtx));
	if (!pool.length && (mode === "everyday" || mode === "dramatic")) {
		// Garanterad tier vid explicit modal-override även om nivå/klass-filter skulle bli tomt
		pool = allSecrets.filter(s => s.tier === targetTier);
	}
	if (!pool.length) {
		pool = allSecrets.filter(s => secretMatches(s, normCtx));
	}
	if (!pool.length) return null;
	const weights = pool.map(s => (s.id && s.id.startsWith("local_hook_")) ? 4 : 1);
	const chosen = weightedPick(pool, weights);
	return { id: chosen.id, text: chosen.text, tier: chosen.tier, hook: chosen.hook };
}

// ---------- 6. RÄDSLOR (rensade från dubbletter, kravfiltrerade + beteendetrigger) ----------
const FEARS = [
	// Fysiska & miljömässiga rädslor
	{ id: "fear_heights", text: "Höjder", trigger: "Stelnar till, undviker kanter och griper hårt om räcken eller väggar." },
	{ id: "fear_fire", text: "Eld och vådeld", trigger: "Håller sig borta från öppna härdar och bevakar facklor och gnistor vaksamt." },
	{ id: "fear_dark", text: "Beckmörker", trigger: "Tänder alltid en lykta i god tid och blir spänd när skuggorna tätnar." },
	{ id: "fear_water", text: "Djupa vatten och drunkning", trigger: "Blir blek vid broar och båtar och vägrar släppa relingen." },
	{ id: "fear_tight", text: "Trånga utrymmen och att bli instängd", trigger: "Andas tyngre i källare och valv; placerar sig alltid närmast dörren." },
	{ id: "fear_storms", text: "Åska och svåra oväder", trigger: "Söker skydd inomhus långt innan ovädret når fram och kryper ihop vid blixtar." },
	{ id: "fear_fog", text: "Tät dimma och förlorad sikt", trigger: "Saktar ned, håller handen nära bältet och ropar lätt oroligt efter sällskapet." },
	{ id: "fear_underground", text: "Grottor, gruvor och gångar under jord", trigger: "Slänger ständigt blickar upp mot taket och lyssnar nervöst efter ras.", excludedRaces: ["Dwarf", "Gnome"] },
	{ id: "fear_open_sea", text: "Öppna havet och skeppsbrott", trigger: "Vägrar gå ombord på skepp utan tvingande skäl och bleknar redan vid kajkanten." },
	{ id: "fear_blood", text: "Blod och öppna sår", trigger: "Vänder bort blicken och blir synbart illamående när någon blöder.", excludedClasses: ["Fighter", "Paladin", "Ranger"] },
	{ id: "fear_blades", text: "Vassa klingor och knivar nära kroppen", trigger: "Spänner sig synligt så fort någon drar ett vapen eller leker med en dolk.", excludedClasses: ["Fighter", "Paladin", "Ranger", "Thief"] },
	{ id: "fear_cold", text: "Extrem kyla och förfrysning", trigger: "Bär alltid ett extra plagg och söker direkt platsen närmast elden." },
	{ id: "fear_lost_woods", text: "Att gå vilse i djupa skogar", trigger: "Markerar stigar noga och tappar modet så fort vägen försvinner.", excludedClasses: ["Ranger", "Druid"], excludedRaces: ["Elf"] },
	{ id: "fear_ruins", text: "Förfallna ruiner och öde byggnader", trigger: "Sänker rösten i tomma salar och vill därifrån så fort som möjligt." },

	// Sociala & existentiella rädslor
	{ id: "fear_alone", text: "Ensamhet och att bli övergiven", trigger: "Söker sällskap i onödan och reagerar starkt när någon drar sig undan." },
	{ id: "fear_authority", text: "Fogdar, vakter och stränga auktoriteter", trigger: "Sänker blicken, talar tystare och blir plötsligt överdrivet foglig inför överheten.", excludeNoble: true, excludedClasses: ["Paladin"] },
	{ id: "fear_death", text: "Döden och förgängligheten", trigger: "Undviker kyrkogårdar och blir oväntat tyst när dödliga risker nämns." },
	{ id: "fear_failure", text: "Att misslyckas och göra andra besvikna", trigger: "Dubbelkollar detaljer i det oändliga och tar minsta kritik hårt." },
	{ id: "fear_lose_control", text: "Kontrollförlust över sig själv", trigger: "Håller hårt i rutiner och avstår gärna stark dryck eller riskabla medel." },
	{ id: "fear_betrayal", text: "Att bli sviken av någon hen litar på", trigger: "Prövar ofta folks lojalitet med små tester innan hen ger bort något av vikt." },
	{ id: "fear_poison", text: "Att bli förgiftad", trigger: "Luktar diskret på mat och dryck och låter gärna värden ta första klunken." },
	{ id: "fear_family_harm", text: "Att se sin familj eller sina nära lida", trigger: "Reagerar blixtsnabbt — ibland oproportionerligt — på minsta hot mot de sina." },
	{ id: "fear_humiliation", text: "Att bli offentligt förnedrad eller utskrattad", trigger: "Spänner sig vid skämt på sin bekostnad och minns oförrätter länge." },
	{ id: "fear_destitution", text: "Att förlora allt och hamna i armod", trigger: "Räknar mynt noga och håller hårt i varje liten säkerhetsmarginal." },
	{ id: "fear_disease", text: "Farsoter och vanställande sjukdomar", trigger: "Håller avstånd till hostande främlingar och tvättar händerna ofta." },
	{ id: "fear_crowds", text: "Att tala inför stora folkmassor", trigger: "Tappar rösten eller stammar till så fort fler än några få lyssnar samtidigt.", excludedClasses: ["Bard"] },
	{ id: "fear_touch", text: "Oväntad beröring från främlingar", trigger: "Tar genast ett halvt steg bakåt om någon lägger en hand på axeln." },
	{ id: "fear_silence", text: "Total tystnad utan bakgrundsljud", trigger: "Nynnar, trummar eller småpratar för att slippa höra tystnaden." },
	{ id: "fear_blindness", text: "Att förlora synen eller hörseln", trigger: "Skyddar ansiktet instinktivt och blir panikslagen om sikten skyms." },
	{ id: "fear_forgetting", text: "Att tappa minnet eller glömma dem hen älskat", trigger: "Bär små minnessaker och upprepar gärna gamla berättelser för att hålla dem levande." },
	{ id: "fear_forgotten", text: "Att lämna världen helt bortglömd", trigger: "Jagar erkännande och vill gärna att folk ska minnas hens namn." },
	{ id: "fear_aging", text: "Åldrande och tynande krafter", trigger: "Prövar sin egen ork i onödan och blir stött av skämt om ålder.", excludedAgeTiers: ["Old", "Venerable", "Ancient"] },
	{ id: "fear_growing_up", text: "Att fastna i ansvar och ett inrutat liv", trigger: "Byter snabbt ämne så fort talet faller på plikter, arv eller stadgande.", allowedAgeTiers: ["Young Adult"] },
	{ id: "fear_forced_kill", text: "Att bli tvingad att ta ett liv", trigger: "Tvekar in i det längsta när våld hotar och söker alltid en fredlig utväg.", allowedClasses: ["Commoner", "Bard", "Cleric", "Wizard"], excludedAlignments: ["LE", "NE", "CE"] },

	// Kravstyrda identitets- och klassrädslor
	{ id: "fear_exposed_mage", text: "Att bli avslöjad eller förföljd som magiker", trigger: "Döljer komponenter och byter snabbt ämne när magi kommer på tal.", requireArcane: true },
	{ id: "fear_lose_magic", text: "Att förlora sin magiska gåva eller sitt förstånd", trigger: "Bevakar sin formelbok eller sitt fokus svartsjukt och ryser vid tal om antimagi.", requireCaster: true },
	{ id: "fear_exposed_noble", text: "Att bli avslöjad som adlig i fel sällskap", trigger: "Döljer sin signetring och försöker tona ned sitt bildade tal.", requireNoble: true },
	{ id: "fear_exposed_nonhuman", text: "Att frysas ut eller dömas för sitt icke-mänskliga blod", trigger: "Drar gärna upp huvan i människodominerade miljöer och vaktar på blickar.", requireNonHuman: true },
	{ id: "fear_exposed_fraud", text: "Att bli avslöjad som bedragare", trigger: "Blir snabbt defensiv mot närgångna frågor och håller alltid en flyktväg i sikte.", requireSecretOrRogue: true },
	{ id: "fear_break_oath", text: "Att bryta sin ed och förlora sin nåd eller heder", trigger: "Tvekar märkbart inför moraliska gråzoner och rannsakar sitt samvete högt.", allowedClasses: ["Paladin", "Cleric", "Druid"] },

	// Varelser & vidunder
	{ id: "fear_spiders", text: "Spindlar och krälande kryp", trigger: "Skakar ur stövlar och filtar noggrant och ryggar synligt för minsta kryp." },
	{ id: "fear_snakes", text: "Ormar och giftiga reptiler", trigger: "Tittar ständigt på marken i högt gräs och fryser vid väsande ljud." },
	{ id: "fear_rats", text: "Råttor och ohyra", trigger: "Ryser vid skrapljud i väggarna och vägrar gå ned i mörka källare." },
	{ id: "fear_undead", text: "Odöda, skelett och vandrande lik", trigger: "Blir iskall nära gravplatser och tappar fattningen vid synen av odöda." },
	{ id: "fear_predators", text: "Vargar, björnar och stora rovdjur", trigger: "Blir rastlös vid skymning i skogen och blickar ständigt mot trädbrynet." },
	{ id: "fear_swarms", text: "Svärmar av stickande insekter", trigger: "Viftar nervöst vid minsta surr och håller sig undan sankmarker." },
	{ id: "fear_dragons", text: "Drakar och uråldriga vidunder", trigger: "Tystnar vid sägner om odjur och skannar omedvetet horisonten." },
	{ id: "fear_hags", text: "Häxor och vildmarkens oknytt", trigger: "Undviker ensamma stugor i skogen och litar aldrig på gåvor från främlingar." },

	// Fantasy & magiska rädslor
	{ id: "fear_magic", text: "Mörk och okänd magi", trigger: "Ryggar tillbaka vid besvärjelser och gör avvärjande tecken i tysthet.", excludeCaster: true },
	{ id: "fear_mind_magic", text: "Mental påverkan, förtrollningar och illusioner", trigger: "Kisar misstänksamt mot alltför vackra ord och prövar om saker är verkliga." },
	{ id: "fear_possession", text: "Gastar och att bli besatt av en ande", trigger: "Bär gärna en enkel skyddsamulett och vägrar sova i öde hus." },
	{ id: "fear_curses", text: "Förbannelser och onda förebud", trigger: "Spottar över axeln vid dåliga tecken och tar spådomar på blodigt allvar." },
	{ id: "fear_divine_wrath", text: "Präster och gudomlig vrede", trigger: "Tystnar när tempelfolk passerar och undviker att svära vid gudarnas namn.", excludedClasses: ["Cleric", "Paladin"] },
	{ id: "fear_shadows", text: "Skuggor som rör sig fel i mörkret", trigger: "Kastar snabba sidoblickar mot dunkla hörn och sitter helst med ryggen mot väggen." }
];

function fearMatches(f, normCtx, hasSecret) {
	const isArcane = normCtx.className === "Wizard" || (normCtx.className === "Bard" && normCtx.lvl >= 2);
	const isCaster = isArcane || normCtx.className === "Cleric" || normCtx.className === "Druid" || (normCtx.className === "Paladin" && normCtx.lvl >= 9) || (normCtx.className === "Ranger" && normCtx.lvl >= 8);

	if (f.requireArcane && !isArcane) return false;
	if (f.requireCaster && !isCaster) return false;
	if (f.excludeCaster && isCaster) return false;
	if (f.requireNoble && !normCtx.isNoble) return false;
	if (f.excludeNoble && normCtx.isNoble) return false;
	if (f.requireNonHuman && normCtx.race === "Human") return false;
	if (f.requireSecretOrRogue && !(hasSecret || normCtx.className === "Thief" || normCtx.className === "Bard")) return false;
	if (f.allowedClasses && !f.allowedClasses.includes(normCtx.className)) return false;
	if (f.excludedClasses && f.excludedClasses.includes(normCtx.className)) return false;
	if (f.excludedRaces && f.excludedRaces.includes(normCtx.race)) return false;
	if (f.allowedAgeTiers && !f.allowedAgeTiers.includes(normCtx.ageTier)) return false;
	if (f.excludedAgeTiers && f.excludedAgeTiers.includes(normCtx.ageTier)) return false;
	if (f.excludedAlignments && f.excludedAlignments.includes(normCtx.alignment)) return false;
	return true;
}

function pickFearForCtx(normCtx, hasSecret) {
	const pool = FEARS.filter(f => fearMatches(f, normCtx, hasSecret));
	const weights = pool.map(f => {
		let w = 1;
		// Klass- och identitetsnära rädslor får en lätt skjuts när de väl passar
		if (f.id === "fear_break_oath" && normCtx.className === "Paladin") w *= 3;
		if (f.id === "fear_lose_magic" && normCtx.className === "Wizard") w *= 2.5;
		if (f.id === "fear_exposed_mage" && normCtx.className === "Wizard") w *= 1.8;
		if (f.id === "fear_exposed_noble" && normCtx.isNoble) w *= 2;
		if (f.id === "fear_exposed_fraud" && hasSecret) w *= 1.8;
		return w;
	});
	const chosen = weightedPick(pool, weights);
	return { id: chosen.id, text: chosen.text, trigger: chosen.trigger };
}

// ---------- 7. TALANGER (rensade från dubbletter, stat-/klass- och NWP-filtrerade) ----------
const TALENTS = [
	{ id: "tal_instrument", text: "Spelar ett enkelt musikinstrument på gehör", nwpOverlap: ["Musical Instrument"] },
	{ id: "tal_languages", text: "Snappar upp främmande ord och dialekter på nolltid", minStat: { INT: 12 }, nwpOverlap: ["Languages, Modern"] },
	{ id: "tal_lucky", text: "Ovanligt tursam i tärningsspel och små vågspel", nwpOverlap: ["Gaming"] },
	{ id: "tal_memory", text: "Minns namn, ansikten och detaljer åratal senare", minStat: { INT: 13 } },
	{ id: "tal_animals", text: "Har en lugnande hand med skygga eller ilskna djur", nwpOverlap: ["Animal Handling", "Animal Training"] },
	{ id: "tal_children", text: "Får genast förtroende hos barn och oroliga själar", minStat: { CHA: 11 } },
	{ id: "tal_puzzles", text: "Löser gåtor och kluriga problem i huvudet", minStat: { INT: 14 } },
	{ id: "tal_boardgames", text: "Skicklig på brädspel som schack och kvarn", minStat: { INT: 13 }, nwpOverlap: ["Gaming"] },
	{ id: "tal_mimic", text: "Härmar röster, dialekter och djurläten på pricken", minStat: { CHA: 13 }, nwpOverlap: ["Acting", "Ventriloquism"] },
	{ id: "tal_sketch", text: "Tecknar träffsäkra kolskisser på några minuter", nwpOverlap: ["Artistic Ability"] },
	{ id: "tal_singing", text: "Sjunger med en röst som tystar ett helt värdshus", minStat: { CHA: 14 }, nwpOverlap: ["Singing"] },
	{ id: "tal_drinking", text: "Dricker de flesta under bordet utan att sluddra", minStat: { CON: 14 } },
	{ id: "tal_carving", text: "Snidar livstrogna små träfigurer på lediga stunder", nwpOverlap: ["Carpentry", "Artistic Ability"] },
	{ id: "tal_cooking", text: "Får enkel gryta och färdkost att smaka festmåltid", nwpOverlap: ["Cooking"] },
	{ id: "tal_throwing", text: "Kastar kniv, pil eller sten med kuslig träffsäkerhet", minStat: { DEX: 15 }, nwpOverlap: ["Throwing"] },
	{ id: "tal_sleight", text: "Gör kvicka mynttrick och enkla fingerkonster", minStat: { DEX: 14 }, nwpOverlap: ["Juggling", "Prestidigitation"] },
	{ id: "tal_dancing", text: "Född dansare med osviklig taktkänsla", minStat: { DEX: 13 }, nwpOverlap: ["Dancing"] },
	{ id: "tal_cant", text: "Känner igen tjuvars tecken och gatujargong", allowedClasses: ["Thief", "Bard", "Commoner"] },
	{ id: "tal_poetry", text: "Reciterar gamla kväden och ordspråk ur minnet", minStat: { INT: 11 }, nwpOverlap: ["Poetry"] },
	{ id: "tal_folklore", text: "Känner till traktens obskyra sägner och skrock", nwpOverlap: ["Local History"] },
	{ id: "tal_storyteller", text: "Fängslande berättare som får folk att luta sig framåt", minStat: { CHA: 13 } },
	{ id: "tal_maps", text: "Skissar förvånansvärt träffsäkra kartor ur minnet", minStat: { INT: 14 }, nwpOverlap: ["Cartography"] },
	{ id: "tal_herbs", text: "Blandar välgörande örtteer och huskurer mot krämpor", nwpOverlap: ["Herbalism", "Healing"] },
	{ id: "tal_weather", text: "Förutser väderomslag på vind, moln och luftens doft", minStat: { WIS: 13 }, nwpOverlap: ["Survival"] },
	{ id: "tal_whistle", text: "Visslar klara melodier och naturtrogna fågellock" },
	{ id: "tal_braiding", text: "Flätar hår och snörar invecklade mönster på ett ögonblick", minStat: { DEX: 12 } },
	{ id: "tal_tinker", text: "Lagar trasiga vardagsprylar med snöre, trä och påhittighet" },
	{ id: "tal_time", text: "Vet ungefärlig tid på dygnet utan solur eller klocka", minStat: { WIS: 12 } },
	{ id: "tal_genealogy", text: "Håller reda på lokala släktträd och gamla vapensköldar", minStat: { INT: 12 }, nwpOverlap: ["Heraldry"] },
	{ id: "tal_rhyme", text: "Hittar på fyndiga rim och smädesvisor på stående fot", minStat: { CHA: 13 }, nwpOverlap: ["Poetry"] },
	{ id: "tal_forage", text: "Känner igen fåglar, spår och ätliga svampar i skogen", minStat: { WIS: 12 }, nwpOverlap: ["Tracking", "Survival", "Herbalism"] },
	{ id: "tal_read_lies", text: "Läser av lögner och skiftningar i folks ansiktsuttryck", minStat: { WIS: 14 } },
	{ id: "tal_haggle", text: "Skicklig och seg förhandlare på marknaden", minStat: { CHA: 13 }, nwpOverlap: ["Appraising"] },
	{ id: "tal_direction", text: "Hittar alltid rätt väderstreck även i tät skog eller gränd", minStat: { WIS: 13 }, nwpOverlap: ["Direction Sense", "Navigation"] },
	{ id: "tal_knots", text: "Knyter sjömans- och lastknopar som aldrig glider upp", nwpOverlap: ["Rope Use", "Seamanship"] },
	{ id: "tal_fire", text: "Får fart på en eld även med sur ved i regn", nwpOverlap: ["Fire-building"] },
	{ id: "tal_water", text: "Hittar dricksvatten där andra bara ser torr mark", minStat: { WIS: 13 }, nwpOverlap: ["Survival"] },
	{ id: "tal_stars", text: "Känner igen stjärnbilderna och deras gamla namn", minStat: { INT: 12 }, nwpOverlap: ["Navigation"] },
	{ id: "tal_stamina", text: "Outtröttlig på långa marscher och tunga dagsverken", minStat: { CON: 15 }, nwpOverlap: ["Endurance", "Running"] },
	{ id: "tal_stealth", text: "Smyger fram nästan ljudlöst på knarrande golv", minStat: { DEX: 15 } },
	{ id: "tal_swim", text: "Simmar starkt och orädd även i kallt, strömt vatten", minStat: { STR: 13 }, nwpOverlap: ["Swimming"] },
	{ id: "tal_climb", text: "Klättrar vigare än folk hälften så tunga", minStat: { DEX: 15 }, nwpOverlap: ["Mountaineering"] },
	{ id: "tal_strength", text: "Lyfter och bär tyngder som får grova karlar att häpna", minStat: { STR: 15 } },
	{ id: "tal_pokerface", text: "Håller masken helt obekymrat när hen drar en vals", minStat: { CHA: 13 }, excludedAlignments: ["LG"] },
	{ id: "tal_math", text: "Räknar skatter, räntor och mått blixtsnabbt i huvudet", minStat: { INT: 14 } },
	{ id: "tal_runes", text: "Tydar gamla inskriptioner och nötta sigill med tränat öga", minStat: { INT: 14 }, nwpOverlap: ["Ancient History", "Reading-Writing"] },
	{ id: "tal_ciphers", text: "Skapar och knäcker enkla chiffer och hemliga märken", minStat: { INT: 14 }, nwpOverlap: ["Cryptography"] },
	{ id: "tal_omens", text: "Spår i kort eller benknotor med kuslig inlevelse", minStat: { WIS: 12 }, nwpOverlap: ["Omen Reading"] },
	{ id: "tal_brew", text: "Brygger eget öl eller mjöd som grannarna gärna köper", nwpOverlap: ["Brewing"] },
	{ id: "tal_leather", text: "Lappar stövlar, seldon och läderremmar snyggt och stadigt", nwpOverlap: ["Cobbling", "Leatherworking"] },
	{ id: "tal_jokes", text: "Får spända rum att slappna av med en välvald vits", minStat: { CHA: 13 } },
	{ id: "tal_hearing", text: "Hör viskningar och fotsteg långt innan andra reagerar", minStat: { PCP: 14 } },
	{ id: "tal_smell", text: "Känner igen kryddor, örter och rök på långt håll", minStat: { PCP: 14 } },
	{ id: "tal_sight", text: "Skarp blick som urskiljer detaljer på långt avstånd", minStat: { PCP: 14 } },
	{ id: "tal_balance", text: "Balanserar obekymrat på smala spänger och taknockar", minStat: { DEX: 15 }, nwpOverlap: ["Tighrope Walking", "Tumbling"] },
	{ id: "tal_horses", text: "Lugnar och styr nervösa hästar på ett par sekunder", nwpOverlap: ["Riding, Land-Based", "Animal Handling"] },
	{ id: "tal_tactics", text: "Har en skarp känsla för taktik och hur terräng kan utnyttjas", minStat: { INT: 13 }, allowedClasses: ["Fighter", "Paladin", "Ranger"] },
	{ id: "tal_fast_learner", text: "Får snabbt kläm på nya hantverk och redskap", minStat: { INT: 13 } }
];

function talentMatches(t, normCtx) {
	if (t.minStat) {
		for (const [k, minV] of Object.entries(t.minStat)) {
			if ((normCtx.stats[k] || 10) < minV) return false;
		}
	}
	if (t.allowedClasses && !t.allowedClasses.includes(normCtx.className)) return false;
	if (t.excludedAlignments && t.excludedAlignments.includes(normCtx.alignment)) return false;
	if (t.nwpOverlap && normCtx.nwps.size > 0) {
		for (const n of t.nwpOverlap) {
			if (normCtx.nwps.has(n.toLowerCase())) return false;
		}
	}
	return true;
}

function pickTalentForCtx(normCtx) {
	const chance = normCtx.className === "Commoner" ? 0.35 : (normCtx.lvl >= 5 ? 0.55 : 0.45);
	if (Math.random() >= chance) return null;
	const pool = TALENTS.filter(t => talentMatches(t, normCtx));
	if (!pool.length) return null;
	const chosen = pickRandom(pool);
	return { id: chosen.id, text: chosen.text };
}

// ---------- MODAL-LISTOR (sorterade för NpcPromptModal.js) ----------
const ALIGNMENT_LIST = ALL_ALIGNMENT_CODES.map(code => ({
	id: code,
	label: `${ALIGNMENTS[code].code} – ${ALIGNMENTS[code].name}`
}));

const MORAL_LIST = MORALS
	.map(m => ({ id: m.id, label: m.label }))
	.sort((a, b) => a.label.localeCompare(b.label, "sv"));

const TEMPERAMENT_LIST = TEMPERAMENTS
	.map(t => ({ id: t.id, label: t.label }))
	.sort((a, b) => a.label.localeCompare(b.label, "sv"));

const SOCIAL_STYLE_LIST = SOCIAL_STYLES
	.map(s => ({ id: s.id, label: s.label }))
	.sort((a, b) => a.label.localeCompare(b.label, "sv"));

function cleanOverride(val) {
	if (val === undefined || val === null) return null;
	const s = String(val).trim();
	if (!s) return null;
	const lc = s.toLowerCase();
	if (lc === "random" || lc === "x" || lc === "auto") return null;
	return s;
}

function findTraitOverride(list, raw) {
	const cleaned = cleanOverride(raw);
	if (!cleaned) return null;
	const q = cleaned.toLowerCase();
	return list.find(item => item.id.toLowerCase() === q || item.label.toLowerCase() === q) || null;
}

function normalizeSecretMode(raw) {
	if (raw === undefined || raw === null) return "auto";
	const lc = String(raw).trim().toLowerCase();
	if (lc === "none" || lc === "everyday" || lc === "dramatic") return lc;
	return "auto";
}

// ---------- 8. TALVANOR (abstrakta, spelbara verbala vanor istället för låsta manuscitat) ----------
const SPEECH_HABITS = [
	// Tro, öde & tradition
	{ id: "sh_god_metaphors", text: "Väver ofta in sin gudom eller religiösa liknelser i vardagliga samtal.", weightMod: c => (c.className === "Cleric" || c.className === "Paladin" ? 3.5 : (c.faithRank >= 4 ? 2.5 : (c.faithRank <= 1 ? 0.1 : 0.7))) },
	{ id: "sh_proverbs", text: "Använder gärna gamla ordspråk och talesätt för att slippa säga något alltför rakt.", weightMod: c => (c.ageTier === "old" || c.ageTier === "venerable" || c.stats.WIS >= 13 ? 1.8 : 1.0) },
	{ id: "sh_titles", text: "Håller noga reda på titlar och tilltalar folk formellt tills förtroende förtjänats.", weightMod: c => (c.alignment.startsWith("L") || c.isNoble ? 2.2 : 0.8) },
	{ id: "sh_archaic", text: "Blandar in ålderdomliga eller högtidliga uttryck när samtalet blir på allvar.", weightMod: c => (c.isNoble || c.ageTier === "old" || c.ageTier === "venerable" || c.className === "Paladin" ? 1.9 : 0.8) },
	{ id: "sh_oaths", text: "Kryddar talet med små vardagseder, välsignelser eller korta utrop.", weightMod: c => (c.faithRank >= 3 ? 1.6 : 1.0) },
	{ id: "sh_folklore", text: "Drar ofta paralleller till gamla sägner, historier eller lokala rykten.", weightMod: c => (c.className === "Bard" ? 2.4 : 1.0) },

	// Tempo, pauser & rytm
	{ id: "sh_weighs_words", text: "Drar ut på svaren med korta pauser som om varje ord först måste vägas.", weightMod: c => (c.stats.WIS >= 12 ? 1.6 : 1.0) },
	{ id: "sh_straight_to_point", text: "Kliver rakt på sak och tappar synligt tålamodet vid långa utläggningar.", weightMod: c => (c.stats.CHA <= 10 ? 1.4 : 1.0) },
	{ id: "sh_self_interrupt", text: "Avbryter sig själv mitt i meningar när en ny tanke hinner före.", weightMod: c => (c.alignment.startsWith("C") || c.stats.INT >= 13 ? 1.5 : 0.9) },
	{ id: "sh_trail_off", text: "Låter ofta meningar klinga ut oavslutade när poängen redan är underförstådd.", weightMod: () => 1.0 },
	{ id: "sh_fast_talker", text: "Pratar snabbt och tätt när ämnet fångar intresset, men tystnar tvärt annars.", weightMod: () => 1.0 },
	{ id: "sh_steady_voice", text: "Håller rösten märkligt lugn och jämn — särskilt när stämningen hettar till.", weightMod: c => (c.alignment.startsWith("L") || c.stats.WIS >= 13 ? 1.6 : 1.0) },
	{ id: "sh_lowers_voice", text: "Sänker rösten när något viktigt sägs, även i ett helt tomt rum.", weightMod: c => (c.className === "Thief" ? 2.2 : 1.1) },
	{ id: "sh_sigh_ending", text: "Avrundar gärna meningar med en liten suck, ett kort 'nåja' eller en axelryckning.", weightMod: () => 1.0 },
	{ id: "sh_clears_throat", text: "Harklar sig lätt eller upprepar namnet på den hen talar med inför svåra besked.", weightMod: () => 1.0 },
	{ id: "sh_short_sentences", text: "Talar i korta, avhuggna meningar och lämnar tystnaden hängande efter sig.", weightMod: c => (c.stats.CHA <= 11 ? 1.4 : 0.9) },
	{ id: "sh_tangents", text: "Tar gärna små omvägar och sidospår innan hen slutligen landar i sin poäng.", weightMod: c => (c.className === "Bard" || c.ageTier === "old" ? 1.7 : 0.9) },
	{ id: "sh_dramatic_pause", text: "Stannar upp precis före nyckelordet för att se om lyssnaren hänger med.", weightMod: c => (c.stats.CHA >= 13 ? 1.7 : 0.8) },

	// Samtalsstrategi & maktspel
	{ id: "sh_counter_question", text: "Svarar ofta med en motfråga innan hen ger sitt eget besked.", weightMod: c => (c.className === "Thief" || c.stats.INT >= 12 ? 1.6 : 1.0) },
	{ id: "sh_echoes_words", text: "Upprepar gärna den andres sista ord som en fråga medan hen tänker.", weightMod: () => 1.0 },
	{ id: "sh_asks_more", text: "Talar om sig själv i förbigående men ställer desto fler frågor om andra.", weightMod: c => (c.stats.CHA >= 12 || c.className === "Bard" ? 1.6 : 1.0) },
	{ id: "sh_hedges", text: "Garderar nästan varje påstående med 'kanske', 'oftast' eller 'så vitt jag vet'.", weightMod: () => 1.0 },
	{ id: "sh_tests_reactions", text: "Överdriver medvetet ibland bara för att se hur folk i rummet reagerar.", weightMod: c => (c.alignment.startsWith("C") ? 1.6 : 0.9) },
	{ id: "sh_agrees_then_turns", text: "Håller artigt med i början av en mening innan hen sakta vänder på hela slutsatsen.", weightMod: c => (c.stats.CHA >= 12 ? 1.5 : 0.9) },
	{ id: "sh_names_often", text: "Använder samtalspartnerns namn ovanligt ofta för att skapa närhet eller tyngd.", weightMod: c => (c.stats.CHA >= 12 ? 1.5 : 0.8) },
	{ id: "sh_never_promises", text: "Undviker noggrant hårda löften och formulerar sig i villkor och förbehåll.", weightMod: c => (c.alignment.startsWith("L") || c.alignment === "TN" ? 1.6 : 0.9) },
	{ id: "sh_speaks_in_we", text: "Talar ofta i 'vi' eller 'man' istället för 'jag' för att sprida ansvar eller bjuda in.", weightMod: () => 1.0 },
	{ id: "sh_blunt_summary", text: "Sammanfattar andras långa förklaringar i en enda, ibland obekvämt rak mening.", weightMod: c => (c.stats.INT >= 12 || c.stats.WIS >= 12 ? 1.5 : 0.9) },
	{ id: "sh_finishes_sentences", text: "Fyller ibland i ord åt den som tvekar, halvt av hjälpsamhet och halvt av otålighet.", weightMod: () => 1.0 },

	// Bildspråk & yrkesfärg
	{ id: "sh_trade_terms", text: "Talar gärna i prislappar, byten och praktisk nytta även om sådant som inte kan köpas.", weightMod: c => (c.alignment === "TN" || c.alignment.endsWith("E") ? 1.5 : 0.9) },
	{ id: "sh_craft_metaphors", text: "Lånar bildspråk från hantverk, verktyg och vardagligt slit istället för fina ord.", weightMod: c => (c.isNoble ? 0.3 : 1.4) },
	{ id: "sh_nature_metaphors", text: "Jämför gärna människor och problem med väder, årstider eller djurs beteenden.", weightMod: c => (c.className === "Ranger" || c.className === "Druid" ? 2.8 : 0.9) },
	{ id: "sh_tactical_terms", text: "Beskriver vardagssituationer som om de vore vaktpass, flanker eller styrkeförhållanden.", weightMod: c => (c.className === "Fighter" || c.className === "Paladin" || c.className === "Ranger" ? 2.4 : 0.5) },
	{ id: "sh_scholarly_words", text: "Slänger in lärda facktermer eller exakta definitioner och förklarar dem gärna kort.", weightMod: c => (c.className === "Wizard" || c.stats.INT >= 14 ? 2.5 : 0.4) },
	{ id: "sh_slang", text: "Använder ledigt gatutugg och lokala smeknamn även i finare sällskap.", weightMod: c => (c.isNoble ? 0.25 : (c.className === "Thief" ? 2.2 : 1.1)) },
	{ id: "sh_food_metaphors", text: "Drar oväntat ofta liknelser till mat, dryck eller gästfrihet.", weightMod: () => 1.0 },
	{ id: "sh_gambling_terms", text: "Pratar i termer av odds, insatser och tur även när det gäller allvarliga beslut.", weightMod: c => (c.alignment.startsWith("C") || c.className === "Thief" || c.className === "Bard" ? 1.8 : 0.7) },

	// Humor, ton & känsloläge
	{ id: "sh_dry_irony", text: "Skämtar bort allvarliga eller tunga ämnen med torr ironi och ett knappt synligt leende.", weightMod: () => 1.2 },
	{ id: "sh_understatement", text: "Tonar medvetet ner katastrofer och faror med svala underdrifter.", weightMod: c => (c.lvl >= 4 ? 1.5 : 1.0) },
	{ id: "sh_warm_nicknames", text: "Ger snabbt folk familjära tilltal som 'vännen', 'du' eller lätta smeknamn.", weightMod: c => (c.stats.CHA >= 12 && !c.alignment.endsWith("E") ? 1.6 : 0.7) },
	{ id: "sh_warns_first", text: "Ger gärna råd i form av varningar om vad som brukar gå fel först.", weightMod: c => (c.stats.WIS >= 12 || c.ageTier === "old" ? 1.5 : 0.9) },
	{ id: "sh_corrects_details", text: "Rättar gärna små fel i namn, årtal eller ordval — ibland utan att märka att det stör.", weightMod: c => (c.stats.INT >= 13 ? 1.8 : 0.7) },
	{ id: "sh_thinks_aloud", text: "Resonerar högt med sig själv i korta steg innan beslutet faller på plats.", weightMod: c => (c.stats.INT >= 12 ? 1.4 : 1.0) },
	{ id: "sh_rhetorical", text: "Ställer retoriska frågor som hen sedan själv besvarar direkt.", weightMod: c => (c.stats.CHA >= 12 ? 1.4 : 0.9) },
	{ id: "sh_polite_edge", text: "Blir påfallande artigare och mer korrekt ju mer irriterad eller misstänksam hen blir.", weightMod: c => (c.isNoble || c.alignment.startsWith("L") ? 1.9 : 0.9) },
	{ id: "sh_lists_three", text: "Lägger gärna fram argument i tydliga punkter och räknar dem på fingrarna.", weightMod: c => (c.alignment.startsWith("L") || c.stats.INT >= 12 ? 1.6 : 0.9) },
	{ id: "sh_memory_anchor", text: "Knyter ofta det som händer nu till något hen sett eller varit med om tidigare.", weightMod: c => (c.ageTier === "middle" || c.ageTier === "old" || c.ageTier === "venerable" ? 1.9 : 0.8) },
	{ id: "sh_soft_compliments", text: "Börjar ofta med en uppriktig eller beräknad komplimang innan ärendet kommer på tal.", weightMod: c => (c.stats.CHA >= 13 ? 1.7 : 0.7) },
	{ id: "sh_mumbles_asides", text: "Mumlar små sidoanmärkningar i skägget eller för sig själv som bara knappt hörs.", weightMod: () => 1.0 },
	{ id: "sh_vivid_descriptions", text: "Målar gärna upp detaljer med gester och konkreta bilder som om scenen utspelade sig just nu.", weightMod: c => (c.className === "Bard" || c.stats.CHA >= 13 ? 1.8 : 0.9) },
	{ id: "sh_skeptical_hum", text: "Inleder ofta svar med ett prövande 'hm' eller en tyst blick innan orden kommer.", weightMod: () => 1.1 },
	{ id: "sh_quotes_others", text: "Hänvisar gärna till vad 'en gammal mästare', 'mor brukade säga' eller 'folk i trakten' menar.", weightMod: () => 1.1 },
	{ id: "sh_switches_topic", text: "Byter tvärt spår när samtalet kommer för nära något personligt eller obekvämt.", weightMod: () => 1.1 },
	{ id: "sh_plain_honesty", text: "Uttrycker sig okonstlat och utan omskrivningar, även när artigare ord hade varit lättare.", weightMod: () => 1.1 },
	{ id: "sh_dramatic_sigh", text: "Betonar utvalda ord extra tydligt som om samtalspartnern borde ha insett det själv.", weightMod: () => 1.0 },
	{ id: "sh_calm_reassurance", text: "Fäller ofta lugnande små inpass och försöker dämpa spänningen när röster höjs.", weightMod: c => (c.alignment.endsWith("G") ? 1.6 : 0.7) }
];

function pickSpeechHabitForCtx(ctx, moralRaw, tempRaw, socialRaw) {
	const weights = SPEECH_HABITS.map(h => {
		let w = h.weightMod ? h.weightMod(ctx) : 1.0;
		if (socialRaw && (socialRaw.id === "faordig" || socialRaw.id === "tillbakadragen" || socialRaw.id === "korthuggen")) {
			if (["sh_fast_talker", "sh_tangents", "sh_vivid_descriptions"].includes(h.id)) w *= 0.25;
			if (["sh_short_sentences", "sh_weighs_words", "sh_trail_off", "sh_skeptical_hum"].includes(h.id)) w *= 1.8;
		}
		if (socialRaw && (socialRaw.id === "pratsam" || socialRaw.id === "karismatisk" || socialRaw.id === "varm")) {
			if (["sh_short_sentences", "sh_mumbles_asides"].includes(h.id)) w *= 0.3;
			if (["sh_tangents", "sh_vivid_descriptions", "sh_warm_nicknames", "sh_asks_more"].includes(h.id)) w *= 1.6;
		}
		if (moralRaw && (moralRaw.id === "pragmatisk" || moralRaw.id === "girig" || moralRaw.id === "kallsinnig")) {
			if (["sh_trade_terms", "sh_never_promises", "sh_blunt_summary"].includes(h.id)) w *= 1.7;
		}
		if (tempRaw && (tempRaw.id === "hetlevrad" || tempRaw.id === "otålig" || tempRaw.id === "impulsiv")) {
			if (["sh_straight_to_point", "sh_self_interrupt", "sh_finishes_sentences"].includes(h.id)) w *= 1.7;
			if (["sh_weighs_words", "sh_steady_voice"].includes(h.id)) w *= 0.35;
		}
		return Math.max(0.05, w);
	});
	const picked = weightedPick(SPEECH_HABITS, weights);
	return picked ? picked.text : "Talar rakt och utan större krusiduller.";
}

// ---------- KORTA TROSUTTRYCK (FÖR HÄNGIVNA, ZELOTER, FANATIKER, CLERICS & PALADINS) ----------
const DEITY_HABITS = {
	"Altumus": [
		"Planterar ett frö i jorden inför viktiga val eller som stilla tack efter en framgång.",
		"Tänder alltid ett litet ljus i gryningen och vänder ogärna ryggen åt sjuka eller behövande."
	],
	"Absuum": [
		"Håller en timmes total tystnad varje dag för att sortera sina tankar och rensa bort fördomar.",
		"Skriver ner nya sanningar på små pergamentlappar som förseglas och bränns rituellt som offer till gudens minne."
	],
	"Urila": [
		"Vidrör diskret en dold benbit i fickan under tyst bön och ser döden som en nödvändig vila.",
		"Tänder svarta ljus vid sitt lilla hemaltare för bortgångna fränder och hyser ett iskallt förakt för nekromanti."
	],
	"Reluna": [
		"Singlar slant eller rullar tärning inför vardagsval och accepterar utfallet omedelbart som ödets vilja.",
		"Talar stundtals om nuet i dåtid eller framtid och kan sitta helt orörlig i djup tystnad under långa stunder."
	],
	"Valentyia": [
		"Lämnar gärna ett fönster eller en dörr på glänt om natten och ger små gåvor av blommor eller handskrivna ord.",
		"Följer känslans styrka framför stela konventioner och engagerar sig lätt i omgivningens relationer."
	],
	"Catun": [
		"Nekar aldrig en utmaning och gör sig gärna av med gamla trygga ägodelar efter varje stor framgång för att fortsätta klättra.",
		"Läser snabbt av rangordningen i varje rum och föraktar stillastående och ursäkter."
	],
	"Zhok": [
		"Singlar mynt eller rullar tärning om vardagsbeslut och planerar sällan mer än ett dygn framåt.",
		"Blir märkbart rastlös av rutiner och byter gärna vanor, vägar eller tilltalsnamn så fort allt känns förutsägbart."
	],
	"Vilfantur": [
		"Gräver noggrant ner rester efter jakt eller slakt som tack till kretsloppet och misstror konstgjorda bekvämligheter.",
		"Ingriper ogärna i naturens gång om inte något onaturligt har rubbat balansen."
	],
	"Neral": [
		"Nekar aldrig en släkting eller edsvuren frände mat och husrum, oavsett hur ansträngd relationen är.",
		"Vårdar familjens minnen och bär med sig små tecken på hemhärden vart hen än reser."
	],
	"Bolestus": [
		"Observerar krämpor, utslag och symptom med kall, klinisk nyfikenhet snarare än medlidande.",
		"Samlar diskret små prover och dokumenterar noggrant hur sjukdomar och gifter sprids."
	],
	"Mercario": [
		"Väger ett mynt i handflatan inför en affär och låter aldrig utomstående veta hur mycket guld hen egentligen bär på.",
		"Stänker en droppe bläck eller vin på viktiga avtal och håller stenhårt på det skrivna ordet."
	],
	"Zanatus": [
		"Stryker ofta med handen över väggar, fogar och verktyg för att bedöma hantverkets kvalitet.",
		"Förstör hellre ett halvfärdigt eller bristfälligt arbete än släpper ut slarv i världen."
	],
	"Forsetus": [
		"Låter alltid båda sidor tala till punkt innan hen fäller ett omdöme, och respekterar en rak tvist.",
		"Kan stanna upp mitt i ett meningsutbyte för att stilla fråga om det som sker faktiskt är rättvist."
	],
	"Khu'thal": [
		"Sover lätt, skannar alltid utgångar och skuggor och undviker bekvämlighet som slöar ner instinkterna.",
		"Prövar medvetet sina gränser genom små risker och kyla för att hålla vaksamheten knivskarp."
	],
	"Confana": [
		"Klagar aldrig och ger inte ifrån sig ett ljud vid smärta — rör ibland i tystnad vid ett gammalt ärr som påminnelse.",
		"Möter andras lidande som ett lugnt vittne snarare än en tröstare och avstår medvetet från överflödig bekvämlighet."
	],
	"Inganna": [
		"Mumlar ibland en liten lögn för sig själv direkt efter en obekväm sanning för att 'neutralisera' den.",
		"Håller gärna tillbaka sitt riktiga namn och sina verkliga motiv — sanningen ses som en onödig blotta."
	],
	"Sanoo": [
		"Svarar gärna på allvarliga frågor med en gåta, ett rim eller en absurd vändning för att störa logiken.",
		"Hittar på små, meningslösa spratt utan egen vinning bara för att se stela människor tappa fattningen."
	],
	"Izgimmer": [
		"Skriver ofta om och rättar över sina egna marginalanteckningar hellre än att riva ut en sida.",
		"Håller sitt fulla kunnande bakom slöja och talar ibland om forntiden med märklig visshet, som om historien alltid sett ut just så."
	]
};

function pickDeityHabit(myGod, faithRank, className) {
	if (!myGod || !DEITY_HABITS[myGod]) return null;
	if (faithRank < 4 && className !== "Cleric" && className !== "Paladin") return null;
	return pickRandom(DEITY_HABITS[myGod]);
}

// ---------- HUVUDFUNKTION: buildPersonalityProfile(ctx) ----------
function buildPersonalityProfile(ctx) {
	const c = ctx || {};
	const rawAlign = cleanOverride(c.alignment);
	const forcedAlignment = rawAlign && ALIGNMENTS[rawAlign.toUpperCase()] ? rawAlign.toUpperCase() : null;
	const normCtx = {
		stats: normalizeStats(c),
		className: c.className || "Commoner",
		wizSpec: c.wizSpec || null,
		lvl: Number.isFinite(Number(c.lvl)) ? Number(c.lvl) : (c.className === "Commoner" ? 0 : 1),
		race: c.race || "Human",
		gender: c.gender || "Man",
		ageTier: parseAgeTier(c.ageTier || c.ageCategory || c.age),
		isNoble: Boolean(c.isNoble),
		socialTier: c.socialTier || null,
		myGod: c.myGod || null,
		myFaith: c.myFaith || "",
		faithRank: parseFaithRank(c.myFaith),
		nwps: normalizeNwps(c.nwps),
		forcedAlignment,
		secretMode: normalizeSecretMode(c.secretMode),
		profile: c.profile || null
	};

	// 1. Mjuk alignment-vägledning
	const alignment = pickAlignment(normCtx);
	normCtx.alignment = alignment;
	const alignObj = ALIGNMENTS[alignment];
	const alignmentLabel = `${alignObj.code} – ${alignObj.name} (${alignObj.flavor})`;

	// 2. Moralisk kompass (respekterar explicit moralId-override, annars viktad)
	const forcedMoral = findTraitOverride(MORALS, c.moralId !== undefined ? c.moralId : (typeof c.moral === "string" ? c.moral : null));
	let moralRaw;
	if (forcedMoral) {
		moralRaw = forcedMoral;
	} else {
		const deity = normCtx.myGod ? DEITY_ALIGNMENTS[normCtx.myGod] : null;
		const moralWeights = MORALS.map(m => {
			let w = m.alignments.includes(alignment) ? 4.5 : 0.15;
			// Paladin/Good/Evil-hårdspärrar så vi aldrig skapar absurda kombinationer
			if (alignment.endsWith("G") && ["grym", "korrupt", "hansynslos", "sjalvisk"].includes(m.id)) w = 0;
			if (alignment.endsWith("E") && ["adel", "empatisk", "barmhartig", "generos", "forlatande"].includes(m.id)) w = 0;
			if (normCtx.className === "Paladin" && !["adel", "lojal", "idealistisk", "plikttrogen", "principfast", "rattvis", "arlig", "barmhartig", "ansvarstagande", "modig", "samvetsgrann", "fanatisk", "odmjuk"].includes(m.id)) w = 0;
			if (w <= 0) return 0;

			if (deity && deity.moralBias.includes(m.id)) {
				w *= (normCtx.className === "Cleric" ? 2.4 : (normCtx.faithRank >= 4 ? 1.6 : 1.1));
			}
			if (m.weightMod) w *= m.weightMod(normCtx);
			w *= getProfileMult(normCtx.profile, m.id);
			return w;
		});
		moralRaw = weightedPick(MORALS, moralWeights);
	}

	// 3. Temperament (respekterar explicit temperamentId-override, annars filtrerat mot moral.conflicts)
	const forcedTemp = findTraitOverride(TEMPERAMENTS, c.temperamentId !== undefined ? c.temperamentId : (typeof c.temperament === "string" ? c.temperament : null));
	let tempRaw;
	if (forcedTemp) {
		tempRaw = forcedTemp;
	} else {
		const tempPool = TEMPERAMENTS.filter(t => !moralRaw.conflicts.includes(t.id) && !t.conflicts.includes(moralRaw.id));
		const tempWeights = tempPool.map(t => {
			let w = 1;
			if (t.weightMod) w *= t.weightMod(normCtx);
			w *= getProfileMult(normCtx.profile, t.id);
			return w;
		});
		tempRaw = weightedPick(tempPool.length ? tempPool : TEMPERAMENTS, tempWeights);
	}

	// 4. Social stil (respekterar explicit socialStyleId-override, annars konfliktfiltrerad + CHA-viktad)
	const forcedSocial = findTraitOverride(SOCIAL_STYLES, c.socialStyleId !== undefined ? c.socialStyleId : (typeof c.socialStyle === "string" ? c.socialStyle : null));
	let socialRaw;
	if (forcedSocial) {
		socialRaw = forcedSocial;
	} else {
		const socialPool = SOCIAL_STYLES.filter(s =>
			!moralRaw.conflicts.includes(s.id) &&
			!tempRaw.conflicts.includes(s.id) &&
			!s.conflicts.includes(moralRaw.id) &&
			!s.conflicts.includes(tempRaw.id)
		);
		const socialWeights = socialPool.map(s => {
			let w = 1;
			if (s.weightMod) w *= s.weightMod(normCtx);
			w *= getProfileMult(normCtx.profile, s.id);
			return w;
		});
		socialRaw = weightedPick(socialPool.length ? socialPool : SOCIAL_STYLES, socialWeights);
	}

	// 5. Sammanväv spelbar DM-vägledning
	const voiceAndManner = `${socialRaw.voice} ${tempRaw.mannerism}`;
	const speechHabit = pickSpeechHabitForCtx(normCtx, moralRaw, tempRaw, socialRaw);
	const sampleLine = speechHabit;
	const driveAndLeverage = `${moralRaw.drive} | Påverkas via: ${moralRaw.leverage}`;
	const tension = computeTension(moralRaw, tempRaw, socialRaw, normCtx);
	const microTell = Math.random() < 0.6 ? tempRaw.microTell : socialRaw.microTell;

	// 6. Hemlighet, Rädsla & Talang
	const secret = pickSecretForCtx(normCtx);
	const fear = pickFearForCtx(normCtx, Boolean(secret));
	const talent = pickTalentForCtx(normCtx);

	// 7. Paketera rena objekt
	const packTrait = t => ({
		id: t.id,
		label: t.label,
		abbr: makeAbbr(t.label, t.desc),
		desc: t.desc,
		voice: t.voice,
		mannerism: t.mannerism,
		sampleLine: t.sampleLine,
		drive: t.drive || null,
		leverage: t.leverage,
		microTell: t.microTell
	});
	const moral = packTrait(moralRaw);
	const temperament = packTrait(tempRaw);
	const socialStyle = packTrait(socialRaw);

	const deityHabit = pickDeityHabit(normCtx.myGod, normCtx.faithRank, normCtx.className);

	// 8. Färdiga Obsidian-callout-rader för 2e_NPC_Generator_v7.md
	const formattedLines = [
		`> > * **Livssyn (vägledning):** ${alignObj.code} – ${alignObj.name} *(${alignObj.flavor})*`,
		`> > * **Moral:** ${moral.abbr} — *${moral.drive}*`,
		`> > * **Temperament:** ${temperament.abbr}`, 
		`> > * **Social stil:** ${socialStyle.abbr}`,
		`> > * **Spelstöd (röst & manér):** ${voiceAndManner}`,
		`> > * **Talvana:** ${speechHabit}`,
		...(deityHabit ? [`> > * **Trosuttryck:** ${deityHabit}`] : []),
		`> > * **Påverkas via:** ${moral.leverage}`,
		...(tension ? [`> > * **Samspel:** *${tension}*`] : []),
		`> > * **Rädsla:** ${fear.text} *(${fear.trigger})*`,
		`> > * **Hemlighet:** ${secret ? `${secret.text} *(${secret.hook})*` : "Ingen särskild"}`,
		`> > * **Talang:** ${talent ? talent.text : "Ingen"}`
	];

	return {
		alignment,
		alignmentLabel,
		moral,
		temperament,
		socialStyle,
		voiceAndManner,
		speechHabit,
		deityHabit,
		sampleLine,
		driveAndLeverage,
		tension,
		fear,
		secret,
		talent,
		microTell,
		formattedLines
	};
}

// ---------- BAKÅTKOMPATIBLA v1-EXPORTER ----------
function getMoralCompass() {
	const m = pickRandom(MORALS);
	return makeAbbr(m.label, m.desc);
}

function getTemperament() {
	const t = pickRandom(TEMPERAMENTS);
	return makeAbbr(t.label, t.desc);
}

function getSocialStyle() {
	const s = pickRandom(SOCIAL_STYLES);
	return makeAbbr(s.label, s.desc);
}

function getTalent(ctx) {
	if (ctx) {
		const res = pickTalentForCtx({
			stats: normalizeStats(ctx),
			className: ctx.className || "Commoner",
			lvl: Number(ctx.lvl) || 0,
			alignment: ctx.alignment || "TN",
			nwps: normalizeNwps(ctx.nwps)
		});
		return res ? res.text : "Inget";
	}
	return Math.random() < 0.25 ? pickRandom(TALENTS).text : "Inget";
}

function getSecret(ctx) {
	if (ctx) {
		const res = pickSecretForCtx({
			className: ctx.className || "Commoner",
			lvl: Number(ctx.lvl) || 0,
			isNoble: Boolean(ctx.isNoble),
			alignment: ctx.alignment || "TN",
			profile: ctx.profile || null
		});
		return res ? res.text : "Har ingen hemlighet";
	}
	if (Math.random() < 0.5) return "Har ingen hemlighet";
	return pickRandom(SECRETS).text;
}

function getFear(ctx) {
	if (ctx) {
		const res = pickFearForCtx({
			className: ctx.className || "Commoner",
			lvl: Number(ctx.lvl) || 0,
			race: ctx.race || "Human",
			ageTier: parseAgeTier(ctx.ageTier || ctx.ageCategory || ctx.age),
			isNoble: Boolean(ctx.isNoble),
			alignment: ctx.alignment || "TN"
		}, Boolean(ctx.hasSecret));
		return res.text;
	}
	const genericFears = FEARS.filter(f => !f.requireArcane && !f.requireCaster && !f.requireNoble && !f.requireNonHuman && !f.allowedClasses);
	return pickRandom(genericFears).text;
}

module.exports = () => {
	return {
		getSocialStyle,
		getTemperament,
		getMoralCompass,
		getFear,
		getSecret,
		getTalent,
		buildPersonalityProfile,
		ALIGNMENTS,
		DEITY_ALIGNMENTS,
		ALIGNMENT_LIST,
		MORAL_LIST,
		TEMPERAMENT_LIST,
		SOCIAL_STYLE_LIST
	};
};
