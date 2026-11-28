---
obsidianUIMode: preview
cssclasses:
  - wide-page
---

```js
<%*
// ===================== AD&D 2e (D&D 2.n) NPC GENERATOR v7 =====================
// Integrerar: ProgressionStats.js, Spellists.js, Proficiencies.js, Namescript.js,
//             PersonalityTraits.js (v2), AppearanceEngine.js, Backgrounds.js

function roll(max) { return Math.trunc(Math.random() * max + 1); }
function aPick(a) { return a[roll(a.length) - 1]; }
function rollDice(sides, count = 1) {
	let total = 0;
	for (let i = 0; i < count; i++) total += Math.floor(Math.random() * sides) + 1;
	return total;
}
function weightedChoice(options, weights) {
	const totalWeight = weights.reduce((a, b) => a + Math.max(0, b), 0);
	if (totalWeight <= 0) return options[0];
	let r = Math.random() * totalWeight;
	for (let i = 0; i < options.length; i++) {
		const w = Math.max(0, weights[i]);
		if (r < w) return options[i];
		r -= w;
	}
	return options[options.length - 1];
}
function weightedIndex(weights) {
	const tot = weights.reduce((a, b) => a + Math.max(0, b), 0);
	if (tot <= 0) return 0;
	let r = Math.random() * tot;
	for (let i = 0; i < weights.length; i++) {
		r -= Math.max(0, weights[i]);
		if (r < 0) return i;
	}
	return weights.length - 1;
}
function gauss() {
	const u = 1 - Math.random(), v = Math.random();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function parseStrNumeric(val) {
	if (typeof val === "number") return val;
	const m = /^(\d+)/.exec(String(val || "10"));
	return m ? Number(m[1]) : 10;
}

// ===================== POINT 5 SCAFFOLD — REGIONAL / CITY PROFILES =====================
// Framtida stads- och regionprofiler kan ersätta vikter här utan att kärnlogiken skrivs om.
const DEFAULT_PROFILE = {
	id: "default",
	races: { Human: 80, Dwarf: 4, Elf: 4, "Half-elf": 4, Halfling: 4, Gnome: 4 },
	classes: { Fighter: 30, Thief: 25, Bard: 12, Ranger: 10, Cleric: 10, Wizard: 8, Druid: 5, Paladin: 3 },
	gods: null,               // null = använd standardvikterna i GOD_WEIGHTS
	faithMean: 50,
	socialTiers: null,        // null = använd standardvikter i Backgrounds.js
	wealthMult: 1,
	climate: null,            // "cold" | "hot" | "wet" | null
	phenotypeWeights: null,
	traitWeightMultipliers: null,
	localHooks: null,
	backgroundTagMult: null,
	localFactions: null,
	languages: null           // t.ex. { Valdorian: 6, Casean: 3 }
};
const REGION_PROFILES = {};
function resolveProfile(profileKey) {
	const custom = (profileKey && REGION_PROFILES[profileKey]) ? REGION_PROFILES[profileKey] : {};
	return Object.assign({}, DEFAULT_PROFILE, custom);
}
const P = resolveProfile(null);

// ===================== MODULE IMPORTS =====================
const {
	PROGRESSION_DATA, SAVING_THROWS_DATA,
	CONSTITUTION_DATA, STRENGTH_DATA, DEXTERITY_DATA,
	INTELLIGENCE_DATA, WISDOM_DATA, CHARISMA_DATA, PERCEPTION_DATA,
	RACIAL_ABILITY_LIMITS, RACIAL_ABILITY_ADJ, RACIAL_CON_SAVE_BONUS,
	RACIAL_LEVEL_LIMITS, TURN_UNDEAD_TABLE
} = tp.user.ProgressionStats();

PROGRESSION_DATA["Commoner"] = [{ level: 0, hitDice: "1", hitDiceType: "d8", attackBonus: 0 }];

const spellTables = tp.user.Spellists();
const { NWP_RAW, WP_WEAPONS_RAW, NWP_SPEC_RAW, SAGE_PAIRS, NWP_BLANK, INSTRUMENTS_RAW } = tp.user.Proficiencies();
const nameTables = tp.user.Namescript();
const {
	buildPersonalityProfile, ALIGNMENT_LIST, MORAL_LIST, TEMPERAMENT_LIST, SOCIAL_STYLE_LIST
} = tp.user.PersonalityTraits();
const {
	pickHairColor, pickHairstyle, pickFacialHair, pickEyeColor, pickVisibleFeature,
	generateAppearanceDescription, getAgeTier,
	HAIR_COLORS, EYE_COLORS, HAIR_STYLES_MAN, HAIR_STYLES_WOMAN, FACIAL_HAIR_STYLES
} = tp.user.AppearanceEngine();
const {
	generateBackground, applyAlignmentToBackground, OCCUPATION_LIST, SOCIAL_TIERS
} = tp.user.Backgrounds();
const npcModalApi = (tp.user && typeof tp.user.NpcPromptModal === "function") ? tp.user.NpcPromptModal() : null;

// ===================== OBSIDIAN / ROLL20 CONFIG =====================
const ROLL20_EXPORT_VIEW = "01_Tools and Utilities/Scripting/Supporting Scripts/Roll20Export";
const AMBI_TWOWEAPON_WEIGHT = 30;
const ABILITIES_FILE = "01_Tools and Utilities/Scripting/Metadata/Abilities";
const SOA_DATA_FILE = "SoA_data";
const WP_TABLE6 = "Table 6- Master Weapons Chart";

function buildAbilitiesCallout() {
	const BT = "`".repeat(3);
	const q = [
		"TABLE WITHOUT ID",
		"  upper(L.stat) AS Stat,",
		'  L.p1 AS "1", L.p2 AS "2", L.p3 AS "3", L.p4 AS "4", L.p5 AS "5", L.p6 AS "6"',
		'FROM "' + ABILITIES_FILE + '"',
		"FLATTEN file.lists AS L",
		"WHERE L.value AND (",
		'  (L.stat = "str" AND L.value = this.stat_str',
		"     AND L.xmin <= default(this.stat_str_pct, 0) AND L.xmax >= default(this.stat_str_pct, 0))",
		'  OR (L.stat = "dex" AND L.value = this.stat_dex)',
		'  OR (L.stat = "con" AND L.value = this.stat_con)',
		'  OR (L.stat = "int" AND L.value = this.stat_int)',
		'  OR (L.stat = "wis" AND L.value = this.stat_wis)',
		'  OR (L.stat = "chr" AND L.value = this.stat_chr)',
		'  OR (L.stat = "pcp" AND L.value = this.stat_pcp)',
		")"
	];
	return [">", ">> [!stats]- Grundegenskapsmodifikationer", "> > " + BT + "dataview", ...q.map(l => "> > " + l), "> > " + BT];
}

// Stat-cell med Dataview inline-fält, t.ex. (stat_str::16). Strängen "18/50" => (stat_str::18)/(stat_str_pct::50)
function statCell(key, val) {
	const m = /^(\d+)\/(\d+)$/.exec(String(val));
	return m ? "(stat_" + key + "::" + m[1] + ")/(stat_" + key + "_pct::" + m[2] + ")" : "(stat_" + key + "::" + val + ")";
}

// ===================== CLASSES, RACES & REQUIREMENTS =====================
const CLASS_REQUIREMENTS = {
	"Fighter":  { Strength: 9 },
	"Paladin":  { Strength: 12, Constitution: 9, Wisdom: 13, Charisma: 17 },
	"Ranger":   { Strength: 13, Dexterity: 13, Constitution: 14, Wisdom: 14 },
	"Cleric":   { Wisdom: 9 },
	"Druid":    { Wisdom: 12, Charisma: 15 },
	"Thief":    { Dexterity: 9 },
	"Bard":     { Dexterity: 12, Intelligence: 13, Charisma: 15 }, // CORE-7: PHB Table 13 (Dex 12)
	"Wizard":   { Intelligence: 9 },
	"Commoner": {}
};

const RACE_RESTRICTIONS = {
	"Human":    ["Fighter", "Paladin", "Ranger", "Cleric", "Druid", "Thief", "Bard", "Wizard", "Commoner"],
	"Dwarf":    ["Fighter", "Cleric", "Thief", "Commoner"],
	"Elf":      ["Fighter", "Ranger", "Cleric", "Thief", "Wizard", "Commoner"],
	"Halfling": ["Fighter", "Thief", "Cleric", "Commoner"],
	"Gnome":    ["Fighter", "Cleric", "Thief", "Wizard", "Commoner"], // Wizard: endast Illusionist vid slump
	"Half-elf": ["Fighter", "Ranger", "Cleric", "Druid", "Thief", "Bard", "Wizard", "Commoner"]
};

const CLASS_GROUPS = {
	"Fighter": "Warrior", "Paladin": "Warrior", "Ranger": "Warrior",
	"Cleric": "Priest", "Druid": "Priest",
	"Thief": "Rogue", "Bard": "Rogue",
	"Wizard": "Wizard",
	"Commoner": "Commoner"
};

function getClassGroup(className) { return CLASS_GROUPS[className] || "Commoner"; }
function wpGroup(className) { return getClassGroup(className); }

function isRaceClassCompatible(race, className) {
	if (className === "Commoner") return true;
	const allowed = RACE_RESTRICTIONS[race];
	return !allowed || allowed.includes(className);
}

function getRacialLevelLimit(race, className) {
	if (className === "Commoner") return 0;
	const row = RACIAL_LEVEL_LIMITS && RACIAL_LEVEL_LIMITS[race];
	if (!row || row[className] === undefined) return Infinity;
	return row[className];
}

function pickRace(profile) {
	const weightsMap = (profile && profile.races) || DEFAULT_PROFILE.races;
	const races = Object.keys(weightsMap);
	return weightedChoice(races, races.map(r => weightsMap[r]));
}

function pickClass(validClasses = null, profile = P) {
	const cw = (profile && profile.classes) || DEFAULT_PROFILE.classes;
	const entries = Object.entries(cw)
		.map(([name, weight]) => ({ name, weight }))
		.filter(c => !validClasses || validClasses.includes(c.name));
	if (!entries.length) return "Fighter";
	return weightedChoice(entries.map(e => e.name), entries.map(e => e.weight));
}

function pickLevel(className, maxLevel = 16) {
	if (className === "Commoner") return 0;
	const cap = (maxLevel && Number.isFinite(maxLevel)) ? Math.min(20, maxLevel) : 16;
	const levelWeights = [
		{ level: 1, weight: 25 }, { level: 2, weight: 20 }, { level: 3, weight: 15 }, { level: 4, weight: 10 },
		{ level: 5, weight: 8 },  { level: 6, weight: 6 },  { level: 7, weight: 4 },  { level: 8, weight: 3 },
		{ level: 9, weight: 2 },  { level: 10, weight: 2 }, { level: 11, weight: 1 }, { level: 12, weight: 1 },
		{ level: 13, weight: 1 }, { level: 14, weight: 1 }, { level: 15, weight: 0.5 }, { level: 16, weight: 0.5 }
	].filter(x => x.level <= cap);
	if (!levelWeights.length) return 1;
	return weightedChoice(levelWeights.map(x => x.level), levelWeights.map(x => x.weight));
}

function getProgressionData(className, lvl) {
	const groupName = CLASS_GROUPS[className] || className;
	const groupData = PROGRESSION_DATA[groupName];
	if (!groupData) return null;
	return groupData.find(item => item.level === lvl) || null;
}

function getSavingThrows(classGroup, level) {
	const groupData = SAVING_THROWS_DATA[classGroup] || SAVING_THROWS_DATA["Commoner"];
	const bracket = groupData.find(b => level <= b.maxLvl) || groupData[groupData.length - 1];
	return Object.assign({}, bracket);
}

function getRacialConSaveBonus(race, conScore) {
	if (!["Dwarf", "Gnome", "Halfling"].includes(race)) return 0;
	const c = Number(conScore) || 10;
	const row = (RACIAL_CON_SAVE_BONUS || []).find(r => c >= r.min && c <= r.max);
	if (row) return row.bonus;
	if (c > 20) return 5;
	return 0;
}

// ===================== AGE TABLES (PHB TABLE 11 & 12 + KOIBU 2.n AGING) =====================
// agingTier: 0 = ung/vuxen (0), 1 = Middle (-2 fys / +1 ment), 2 = Old (-7 fys / +2 ment), 3 = Venerable+ (-10 fys / +4 ment)
const ageTable = {
	"Human": [
		{ label: "Young Adult (16–25)",  sv: "Ung vuxen (16–25)",   weight: 16,  agingTier: 0 },
		{ label: "Adult (26–44)",        sv: "Vuxen (26–44)",       weight: 44,  agingTier: 0 },
		{ label: "Middle Age (45–59)",   sv: "Medelålders (45–59)", weight: 25,  agingTier: 1 },
		{ label: "Old (60–89)",          sv: "Gammal (60–89)",      weight: 13,  agingTier: 2 },
		{ label: "Venerable (90–109)",   sv: "Vördnadsvärd (90–109)", weight: 1.8, agingTier: 3 },
		{ label: "Ancient (110+)",       sv: "Uråldrig (110+)",     weight: 0.2, agingTier: 3 }
	],
	"Dwarf": [
		{ label: "Young Adult (45–70)",   sv: "Ung vuxen (45–70)",     weight: 12,  agingTier: 0 },
		{ label: "Adult (71–124)",        sv: "Vuxen (71–124)",        weight: 40,  agingTier: 0 },
		{ label: "Middle Age (125–166)",  sv: "Medelålders (125–166)", weight: 28,  agingTier: 1 },
		{ label: "Old (167–249)",         sv: "Gammal (167–249)",      weight: 17,  agingTier: 2 },
		{ label: "Venerable (250–349)",   sv: "Vördnadsvärd (250–349)", weight: 2.7, agingTier: 3 },
		{ label: "Ancient (350+)",        sv: "Uråldrig (350+)",       weight: 0.3, agingTier: 3 }
	],
	"Elf": [
		{ label: "Young Adult (105–130)", sv: "Ung vuxen (105–130)",   weight: 12,  agingTier: 0 },
		{ label: "Adult (131–174)",       sv: "Vuxen (131–174)",       weight: 40,  agingTier: 0 },
		{ label: "Middle Age (175–232)",  sv: "Medelålders (175–232)", weight: 28,  agingTier: 1 },
		{ label: "Old (233–349)",         sv: "Gammal (233–349)",      weight: 17,  agingTier: 2 },
		{ label: "Venerable (350–499)",   sv: "Vördnadsvärd (350–499)", weight: 2.7, agingTier: 3 },
		{ label: "Ancient (500+)",        sv: "Uråldrig (500+)",       weight: 0.3, agingTier: 3 }
	],
	"Half-elf": [
		{ label: "Young Adult (16–30)",   sv: "Ung vuxen (16–30)",     weight: 16,  agingTier: 0 },
		{ label: "Adult (31–61)",         sv: "Vuxen (31–61)",         weight: 44,  agingTier: 0 },
		{ label: "Middle Age (62–82)",    sv: "Medelålders (62–82)",   weight: 25,  agingTier: 1 },
		{ label: "Old (83–124)",          sv: "Gammal (83–124)",       weight: 13,  agingTier: 2 },
		{ label: "Venerable (125–159)",   sv: "Vördnadsvärd (125–159)", weight: 1.8, agingTier: 3 },
		{ label: "Ancient (160+)",        sv: "Uråldrig (160+)",       weight: 0.2, agingTier: 3 }
	],
	"Halfling": [
		{ label: "Young Adult (23–32)",   sv: "Ung vuxen (23–32)",     weight: 16,  agingTier: 0 },
		{ label: "Adult (33–49)",         sv: "Vuxen (33–49)",         weight: 44,  agingTier: 0 },
		{ label: "Middle Age (50–66)",    sv: "Medelålders (50–66)",   weight: 25,  agingTier: 1 },
		{ label: "Old (67–99)",           sv: "Gammal (67–99)",        weight: 13,  agingTier: 2 },
		{ label: "Venerable (100–139)",   sv: "Vördnadsvärd (100–139)", weight: 1.8, agingTier: 3 },
		{ label: "Ancient (140+)",        sv: "Uråldrig (140+)",       weight: 0.2, agingTier: 3 }
	],
	"Gnome": [
		{ label: "Young Adult (63–85)",   sv: "Ung vuxen (63–85)",     weight: 14,  agingTier: 0 },
		{ label: "Adult (86–99)",         sv: "Vuxen (86–99)",         weight: 38,  agingTier: 0 },
		{ label: "Middle Age (100–132)",  sv: "Medelålders (100–132)", weight: 28,  agingTier: 1 },
		{ label: "Old (133–199)",         sv: "Gammal (133–199)",      weight: 17,  agingTier: 2 },
		{ label: "Venerable (200–299)",   sv: "Vördnadsvärd (200–299)", weight: 2.7, agingTier: 3 },
		{ label: "Ancient (300+)",        sv: "Uråldrig (300+)",       weight: 0.3, agingTier: 3 }
	]
};

function performRandomRollEntry(categories) {
	return weightedChoice(categories, categories.map(c => c.weight));
}

function getAgeEntry(race, manualLabel) {
	const categories = ageTable[race] || ageTable["Human"];
	if (!manualLabel || manualLabel.toLowerCase() === "x" || manualLabel.toLowerCase() === "random") {
		return performRandomRollEntry(categories);
	}
	const search = manualLabel.toLowerCase().trim();
	const match = categories.find(c => {
		const en = c.label.toLowerCase();
		const sv = c.sv.toLowerCase();
		if (search === "adult" && en.startsWith("young adult")) return false;
		if (search === "vuxen" && sv.startsWith("ung vuxen")) return false;
		return en === search || en.startsWith(search) || sv === search || sv.startsWith(search);
	});
	return match || performRandomRollEntry(categories);
}

function rollAgeInYears(label) {
	const m = /\((\d+)(?:\s*[–-]\s*(\d+)|\+)\)/.exec(label || "");
	if (!m) return null;
	const lo = Number(m[1]);
	const hi = m[2] ? Number(m[2]) : Math.round(lo * 1.25);
	return lo + Math.floor(Math.random() * (hi - lo + 1));
}

async function readCurrentYear() {
	try {
		const f = tp.file.find_tfile(SOA_DATA_FILE);
		if (!f) return null;
		const text = await app.vault.cachedRead(f);
		const m = /current_year:\s*(\d+)/.exec(text) || /^SoA_year:\s*(\d+)/m.exec(text);
		return m ? Number(m[1]) : null;
	} catch (e) { return null; }
}

function raceExists(raceName) {
	return Object.keys(ageTable).some(r => r.toLowerCase() === String(raceName || "").toLowerCase());
}
function canonicalRace(raceName) {
	return Object.keys(ageTable).find(r => r.toLowerCase() === String(raceName || "").toLowerCase()) || "Human";
}

// ===================== STATS, RACIAL LIMITS, KOIBU 2.n AGING, RACIAL ADJ & 18/XX =====================
let statMethod = "3d6";
function rollStat() {
	if (statMethod === "4d6") {
		const rolls = [roll(6), roll(6), roll(6), roll(6)].sort((a, b) => a - b);
		rolls.shift();
		return rolls.reduce((s, v) => s + v, 0);
	}
	return roll(6) + roll(6) + roll(6);
}

const STAT_KEYS = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma", "Pcp"];
const STAT_ABBR = { Strength: "STR", Dexterity: "DEX", Constitution: "CON", Intelligence: "INT", Wisdom: "WIS", Charisma: "CHA", Pcp: "PCP" };
const STAT_FREAK_CHANCE = 0.05;
const STAT_NOISE_BASE = 1.3;
const STAT_NOISE_PER_LEVEL = 0.05;
const CLASS_STAT_PRIORITY = {
	Fighter: ["Strength", "Constitution", "Dexterity", "Pcp", "Wisdom", "Charisma", "Intelligence"],
	Paladin: ["Charisma", "Wisdom", "Strength", "Constitution", "Dexterity", "Pcp", "Intelligence"],
	Ranger:  ["Strength", "Dexterity", "Constitution", "Wisdom", "Pcp", "Intelligence", "Charisma"],
	Cleric:  ["Wisdom", "Constitution", "Strength", "Charisma", "Pcp", "Dexterity", "Intelligence"],
	Druid:   ["Wisdom", "Charisma", "Constitution", "Pcp", "Dexterity", "Intelligence", "Strength"],
	Thief:   ["Dexterity", "Pcp", "Intelligence", "Charisma", "Constitution", "Wisdom", "Strength"],
	Bard:    ["Charisma", "Dexterity", "Intelligence", "Pcp", "Constitution", "Wisdom", "Strength"],
	Wizard:  ["Intelligence", "Constitution", "Dexterity", "Wisdom", "Pcp", "Charisma", "Strength"]
};

function rollStatPool() { return Array.from({ length: 7 }, () => rollStat()); }

// Pre-adjustment requirements combining class minimums, optional specialist reqs, racial Table 7 mins,
// and offsetting racial -1 penalties so legal combos stay legal after racial adjustments.
function buildPreReqs(race, className, extraReq, enforceRacialLimits) {
	const lim = (RACIAL_ABILITY_LIMITS && RACIAL_ABILITY_LIMITS[race]) || RACIAL_ABILITY_LIMITS.Human;
	const adj = (RACIAL_ABILITY_ADJ && RACIAL_ABILITY_ADJ[race]) || {};
	const classReqs = Object.assign({}, CLASS_REQUIREMENTS[className] || {}, extraReq || {});
	const minMap = {}, maxMap = {};
	for (const st of STAT_KEYS) {
		const [rMin, rMax] = enforceRacialLimits ? (lim[st] || [3, 18]) : [3, 18];
		const cMin = classReqs[st] ? (classReqs[st] + Math.max(0, -(adj[st] || 0))) : 3;
		minMap[st] = Math.min(rMax, Math.max(rMin, cMin));
		maxMap[st] = rMax;
	}
	return { minMap, maxMap };
}

function poolMeetsReqs(pool, className, race = "Human", extraReq = null, enforceRacialLimits = false) {
	const { minMap } = buildPreReqs(race, className, extraReq, enforceRacialLimits);
	const reqs = Object.values(minMap).filter(v => v > 3).sort((a, b) => b - a);
	const v = pool.slice().sort((a, b) => b - a);
	return reqs.every((r, i) => v[i] >= r);
}

function arrangeStats(pool, className, lvl, extraReq, race = "Human", enforceRacialLimits = true) {
	const vals = pool.slice().sort((a, b) => b - a);
	const { minMap, maxMap } = buildPreReqs(race, className, extraReq, enforceRacialLimits);
	let prio = CLASS_STAT_PRIORITY[className];
	const out = {};

	const ok = o => STAT_KEYS.every(s => o[s] >= minMap[s] && o[s] <= maxMap[s]);
	const clampToBounds = o => {
		for (const s of STAT_KEYS) {
			if (o[s] < minMap[s]) o[s] = minMap[s];
			if (o[s] > maxMap[s]) o[s] = maxMap[s];
		}
		return o;
	};

	if (!prio) {
		// Commoner: slumpmässig placering, respekterar rasens Table 7 gränser vid slump
		for (let t = 0; t < 40; t++) {
			const sh = vals.slice().sort(() => Math.random() - 0.5);
			STAT_KEYS.forEach((s, i) => { out[s] = sh[i]; });
			if (ok(out)) return out;
		}
		// Sortera efter högsta minMap om slumpen missade
		const byMin = STAT_KEYS.slice().sort((a, b) => (minMap[b] - minMap[a]) || (Math.random() - 0.5));
		byMin.forEach((s, i) => { out[s] = vals[i]; });
		return clampToBounds(out);
	}

	if (extraReq) {
		const ex = Object.keys(extraReq).filter(k => prio.includes(k) && k !== prio[0]);
		prio = [prio[0], ...ex, ...prio.slice(1).filter(k => !ex.includes(k))];
	}
	const sigma = (Math.random() < STAT_FREAK_CHANCE) ? 4 : Math.max(0.5, STAT_NOISE_BASE - STAT_NOISE_PER_LEVEL * lvl);
	for (let t = 0; t < 80; t++) {
		prio.map((s, i) => ({ s, k: (prio.length - i) + gauss() * sigma }))
			.sort((a, b) => b.k - a.k)
			.forEach((o, i) => { out[o.s] = vals[i]; });
		if (ok(out)) return out;
	}
	// Fallback: sortera prioritetsordning med minMap-boost och klampa mjukt
	const fallbackOrder = prio.slice().sort((a, b) => (minMap[b] > 9 ? 1 : 0) - (minMap[a] > 9 ? 1 : 0) || prio.indexOf(a) - prio.indexOf(b));
	fallbackOrder.forEach((s, i) => { out[s] = vals[i]; });
	return clampToBounds(out);
}

// Exakt Koibu D&D 2.n Aging (appliceras FÖRE rasmodifikationer och håller sig inom rasens Table 7-gränser!)
// Tier 1 (Middle): -2 fys, +1 ment | Tier 2 (Old): -5 till (-7 tot) fys, +1 till (+2 tot) ment | Tier 3 (Venerable+): -3 till (-10 tot) fys, +2 till (+4 tot) ment
// Poängen fördelas flexibelt punkt-för-punkt över STR/DEX/CON resp. INT/WIS/CHA/PCP (t.ex. -1 STR, -2 DEX, -2 CON) med mjuk spridning.
function applyKoibuAging(stats, race, className, extraReq, agingTier, enforceRacialLimits, lockedStats = null) {
	const tierSpecs = { 0: { phys: 0, ment: 0 }, 1: { phys: 2, ment: 1 }, 2: { phys: 7, ment: 2 }, 3: { phys: 10, ment: 4 } };
	const spec = tierSpecs[agingTier] || tierSpecs[0];
	const deltas = {};
	if (!spec.phys && !spec.ment) return { deltas, summary: "" };

	const lim = (RACIAL_ABILITY_LIMITS && RACIAL_ABILITY_LIMITS[race]) || RACIAL_ABILITY_LIMITS.Human;
	const adj = (RACIAL_ABILITY_ADJ && RACIAL_ABILITY_ADJ[race]) || {};
	const classReqs = Object.assign({}, CLASS_REQUIREMENTS[className] || {}, extraReq || {});
	const prio = CLASS_STAT_PRIORITY[className] || STAT_KEYS;
	const isLocked = s => !!(lockedStats && lockedStats[s] !== undefined && lockedStats[s] !== null);

	const physStats = ["Strength", "Dexterity", "Constitution"];
	const mentStats = ["Intelligence", "Wisdom", "Charisma", "Pcp"];

	// Fördela fysiska avdrag (-phys) flexibelt över STR/DEX/CON; skyddar primärstats/minimikrav men sprider naturligt över flera stats
	for (let i = 0; i < spec.phys; i++) {
		const softCands = physStats.filter(s => {
			if (isLocked(s)) return false;
			const rMin = enforceRacialLimits ? (lim[s] ? lim[s][0] : 3) : 3;
			const cMin = classReqs[s] ? (classReqs[s] + Math.max(0, -(adj[s] || 0))) : 3;
			return stats[s] > Math.max(rMin, cMin);
		});
		const hardCands = physStats.filter(s => {
			if (isLocked(s)) return false;
			const rMin = enforceRacialLimits ? (lim[s] ? lim[s][0] : 3) : 3;
			return stats[s] > rMin;
		});
		const pool = softCands.length ? softCands : hardCands;
		if (!pool.length) break;
		// Mjuk spridningsfaktor gör att -5/-7/-10 naturligt fördelas över flera fysiska stats istället för att klumpas ihop
		const weights = pool.map(s => (1 + prio.indexOf(s) * 0.45) / (1 + Math.abs(deltas[s] || 0) * 0.75));
		const chosen = weightedChoice(pool, weights);
		stats[chosen] -= 1;
		deltas[chosen] = (deltas[chosen] || 0) - 1;
	}

	// Fördela mentala bonusar (+ment) flexibelt över INT/WIS/CHA/PCP; hålls inom racial max (vanligen 18, eller 17)
	for (let i = 0; i < spec.ment; i++) {
		const pool = mentStats.filter(s => {
			if (isLocked(s)) return false;
			const rMax = enforceRacialLimits ? (lim[s] ? lim[s][1] : 18) : 18;
			return stats[s] < rMax;
		});
		if (!pool.length) break;
		const weights = pool.map(s => Math.max(0.4, (8 - prio.indexOf(s)) * 0.45 + (s === "Wisdom" ? 0.8 : 0)) / (1 + Math.abs(deltas[s] || 0) * 0.75));
		const chosen = weightedChoice(pool, weights);
		stats[chosen] += 1;
		deltas[chosen] = (deltas[chosen] || 0) + 1;
	}

	const summary = STAT_KEYS
		.filter(s => deltas[s])
		.map(s => STAT_ABBR[s] + " " + (deltas[s] > 0 ? "+" : "") + deltas[s])
		.join(", ");
	return { deltas, summary };
}

// Applicerar PHB Table 8 rasmodifikationer EFTER gränser & åldrande (kan nå 19 / 2; Styrka högst 18 före 18/xx)
// Manuellt låsta stats i statOverrides lämnas orörda.
function applyRacialAdjustments(stats, race, lockedStats = null) {
	const adj = (RACIAL_ABILITY_ADJ && RACIAL_ABILITY_ADJ[race]) || {};
	for (const [stat, delta] of Object.entries(adj)) {
		if (stats[stat] === undefined) continue;
		if (lockedStats && lockedStats[stat] !== undefined && lockedStats[stat] !== null) continue;
		stats[stat] = Number(stats[stat]) + delta;
		if (stat === "Strength" && stats[stat] > 18) stats[stat] = 18;
		if (stats[stat] < 2) stats[stat] = 2;
	}
}

// CORE-3: Exceptional Strength (18/01 – 18/00) för Warriors (ej Halfling) med STR 18
function applyExceptionalStrength(stats, className, race) {
	if (getClassGroup(className) === "Warrior" && race !== "Halfling" && Number(stats.Strength) === 18) {
		const pct = roll(100);
		stats.Strength = "18/" + (pct === 100 ? "00" : String(pct).padStart(2, "0"));
	}
}

// ===================== STAT TABLE LOOKUP =====================
function isWithinSub18Range(playerVal, rangeStr) {
	if (playerVal === rangeStr) return true;
	if (!playerVal || !playerVal.startsWith("18/")) return false;
	const rawPct = parseInt(playerVal.split("/")[1], 10);
	const playerPercent = rawPct === 0 ? 100 : rawPct;
	const [r1, r2] = rangeStr.split("-");
	const minP = parseInt(r1.split("/")[1], 10);
	const maxP = r2 === "00" ? 100 : parseInt(r2, 10);
	return playerPercent >= minP && playerPercent <= maxP;
}

function getStatEntry(statName, value) {
	const tables = {
		Strength: STRENGTH_DATA["Strength"],
		Dexterity: DEXTERITY_DATA["Dexterity"],
		Constitution: CONSTITUTION_DATA["Constitution"],
		Intelligence: INTELLIGENCE_DATA["Intelligence"],
		Wisdom: WISDOM_DATA["Wisdom"],
		Charisma: CHARISMA_DATA["Charisma"],
		Perception: PERCEPTION_DATA["Perception"]
	};
	const dataArray = tables[statName];
	if (!dataArray) return {};
	const valStr = String(value);
	const exact = dataArray.find(entry => String(entry.score) === valStr);
	if (exact) return exact;
	return dataArray.find(entry => {
		const scoreStr = String(entry.score);
		if (!scoreStr.includes("-")) return false;
		if (scoreStr.includes("/")) return isWithinSub18Range(valStr, scoreStr);
		const [minStr, maxStr] = scoreStr.split("-");
		const numVal = parseInt(valStr, 10);
		return numVal >= parseInt(minStr, 10) && numVal <= parseInt(maxStr, 10);
	}) || dataArray[0];
}

// ===================== HIT POINTS (CORE-4, CORE-5, CORE-8) =====================
function calculateHitPoints(hitDiceStr, hitDiceType, conModifier = 0, className = "Commoner") {
	const parts = String(hitDiceStr).split("+");
	const baseDiceCount = parseInt(parts[0], 10);
	const flatBonus = parts[1] ? parseInt(parts[1], 10) : 0;
	const dieSides = parseInt(String(hitDiceType).replace("d", ""), 10);
	const isCommoner = (className === "Commoner");
	const grp = getClassGroup(className);
	// CORE-4: Warriors & Priests stannar på 9 tärningar, Rogues & Wizards på 10 tärningar
	const maxDice = (grp === "Rogue" || grp === "Wizard") ? 10 : 9;
	const diceToRoll = Math.min(baseDiceCount, maxDice);

	let totalHp = 0;
	for (let i = 0; i < diceToRoll; i++) {
		// CORE-5: Alla nivå-1 klasser (ej Commoner) får max på första tärningen
		const baseRoll = (i === 0 && !isCommoner) ? dieSides : (Math.floor(Math.random() * dieSides) + 1);
		// CORE-8: Negativ Con-modifikator klampas per Hit Die (minst 1 HP per tärning)
		totalHp += Math.max(1, baseRoll + conModifier);
	}
	// Fasta HP efter name level (ingen Con-bonus läggs på dessa i AD&D 2e)
	totalHp += flatBonus;
	return Math.max(1, totalHp);
}

// ===================== PHYSICAL DIMENSIONS, HANDEDNESS, HOTNESS, SEXUALITY =====================
function rollHeight(race, gender) {
	const isMan = (gender === "Man");
	let baseInches = 60, modInches = 0;
	if (race === "Human")         { baseInches = isMan ? 60 : 59; modInches = rollDice(10, 2); }
	else if (race === "Dwarf")    { baseInches = isMan ? 43 : 41; modInches = rollDice(10, 1); }
	else if (race === "Elf")      { baseInches = isMan ? 55 : 50; modInches = rollDice(10, 1); }
	else if (race === "Half-elf") { baseInches = isMan ? 60 : 58; modInches = rollDice(6, 2);  }
	else if (race === "Halfling") { baseInches = isMan ? 32 : 30; modInches = rollDice(8, 2);  }
	else if (race === "Gnome")    { baseInches = isMan ? 38 : 36; modInches = rollDice(6, 1);  }
	else                          { baseInches = 60; modInches = rollDice(10, 2); }
	return Math.round((baseInches + modInches) * 2.54);
}
function rollWeight(race, gender) {
	const isMan = (gender === "Man");
	let baseLbs = 140, modLbs = 0;
	if (race === "Human")         { baseLbs = isMan ? 140 : 100; modLbs = rollDice(10, 6); }
	else if (race === "Dwarf")    { baseLbs = isMan ? 130 : 105; modLbs = rollDice(10, 4); }
	else if (race === "Elf")      { baseLbs = isMan ? 90 : 70;   modLbs = rollDice(10, 3); }
	else if (race === "Half-elf") { baseLbs = isMan ? 110 : 85;  modLbs = rollDice(12, 3); }
	else if (race === "Halfling") { baseLbs = isMan ? 52 : 48;   modLbs = rollDice(4, 5);  }
	else if (race === "Gnome")    { baseLbs = isMan ? 72 : 68;   modLbs = rollDice(4, 5);  }
	else                          { baseLbs = 140; modLbs = rollDice(10, 6); }
	return Math.round((baseLbs + modLbs) * 0.4536);
}
function pickHandedness() {
	const r = roll(10); // D&D 2.n: d10 (1–8 Höger, 9 Vänster, 10 Ambidextrös)
	if (r <= 8) return "Högerhänt";
	if (r === 9) return "Vänsterhänt";
	return "Ambidextrös";
}
function pickHotness() { return roll(6) + roll(6) + roll(6); }
function pickSexuality() {
	const r = Math.random();
	if (r < 0.80) return "Heterosexuell";
	if (r < 0.90) return "Bisexuell";
	return "Homosexuell";
}

// ===================== THIEF, BARD & RANGER SKILLS (THIEF-1..6) =====================
const BASE_THIEF_SKILLS = { pp: 15, ol: 10, fr: 5, ms: 10, hs: 5, dn: 15, cw: 60, rl: 0 };
const BASE_BARD_SKILLS  = { pp: 10, ol: 0,  fr: 0, ms: 0,  hs: 0, dn: 20, cw: 50, rl: 5 };

// THIEF-2: Korrigerad enligt PHB Table 27 (Elf: dn +5, cw 0; Half-elf: ms 0)
const THIEF_RACE_MODIFIERS = {
	"Human":    { pp:  0, ol:  0, fr:  0, ms:  0, hs:  0, dn:  0, cw:   0, rl:  0 },
	"Dwarf":    { pp:  0, ol: +10, fr: +15, ms:  0, hs:  0, dn:  0, cw: -10, rl: -5 },
	"Elf":      { pp: +5, ol: -5,  fr:  0, ms: +5, hs: +10, dn: +5, cw:   0, rl:  0 },
	"Gnome":    { pp:  0, ol: +5,  fr: +10, ms: +5, hs: +5, dn: +10, cw: -15, rl:  0 },
	"Half-elf": { pp: +10, ol: 0,  fr:  0, ms:  0, hs: +5, dn:  0, cw:   0, rl:  0 },
	"Halfling": { pp: +5, ol: +5,  fr: +5, ms: +10, hs: +15, dn: +5, cw: -15, rl: -5 }
};

function getDexteritySkillModifiers(dex) {
	const mod = { pp: 0, ol: 0, fr: 0, ms: 0, hs: 0 };
	const d = Number(dex) || 10;
	if (d <= 9)       { mod.pp = -15; mod.ol = -10; mod.fr = -10; mod.ms = -20; mod.hs = -10; }
	else if (d === 10){ mod.pp = -10; mod.ol = -5;  mod.fr = -10; mod.ms = -15; mod.hs = -5;  }
	else if (d === 11){ mod.pp = -5;  mod.ol = 0;   mod.fr = -5;  mod.ms = -10; mod.hs = 0;   }
	else if (d === 12){ mod.pp = 0;   mod.ol = 0;   mod.fr = 0;   mod.ms = -5;  mod.hs = 0;   }
	else if (d === 16){ mod.ol = +5; }
	else if (d === 17){ mod.pp = +5;  mod.ol = +10; mod.ms = +5;  mod.hs = +5; }
	else if (d === 18){ mod.pp = +10; mod.ol = +15; mod.fr = +5;  mod.ms = +10; mod.hs = +10; }
	else if (d >= 19) { mod.pp = +15; mod.ol = +20; mod.fr = +10; mod.ms = +15; mod.hs = +15; }
	return mod;
}

// THIEF-1: PHB Table 29 Armor Adjustments
function getThiefArmorModifiers(armor) {
	if (!armor) {
		return { pp: +5, ol: 0, fr: 0, ms: +10, hs: +5, dn: 0, cw: +10, rl: 0, label: "Ingen rustning" };
	}
	const nm = armor.name;
	if (nm === "Leather armor" || nm === "Cord armor") {
		return { pp: 0, ol: 0, fr: 0, ms: 0, hs: 0, dn: 0, cw: 0, rl: 0, label: nm };
	}
	if (["Padded armor", "Studded leather", "Hide armor", "Wood/bone armor"].includes(nm)) {
		return { pp: -30, ol: -10, fr: -10, ms: -20, hs: -20, dn: -10, cw: -30, rl: 0, label: nm };
	}
	// Ring mail / Chain mail (Bards)
	return { pp: -25, ol: -10, fr: -10, ms: -15, hs: -15, dn: -5, cw: -25, rl: 0, label: nm };
}

function pickWeightedSkillFromArchetype(weights, allowedKeys) {
	const keys = allowedKeys.filter(k => (weights[k] || 0) > 0);
	const use = keys.length ? keys : allowedKeys;
	return weightedChoice(use, use.map(k => weights[k] || 1));
}

// Returnerar { skills, spent, armorNote, rangerHeavyArmor } eller null
function calculateThiefSkills(className, level, race, dexterity, armor) {
	if (level === 0 || (["Warrior", "Priest", "Wizard"].includes(getClassGroup(className)) && className !== "Ranger")) {
		return null;
	}
	const racMod = THIEF_RACE_MODIFIERS[race] || THIEF_RACE_MODIFIERS["Human"];
	const dexMod = getDexteritySkillModifiers(dexterity);
	const armMod = getThiefArmorModifiers(armor);
	const spent = { pp: 0, ol: 0, fr: 0, ms: 0, hs: 0, dn: 0, cw: 0, rl: 0 };

	if (className === "Thief") {
		const allKeys = ["pp", "ol", "fr", "ms", "hs", "dn", "cw", "rl"];
		const base = Object.assign({}, BASE_THIEF_SKILLS);
		// THIEF-4: rl-vikter inlagda i arketyper (ingen gratis +5%/lvl)
		const archetypes = [
			{ name: "Burglar",     weights: { ol: 32, fr: 28, ms: 14, hs: 10, dn: 6, pp: 5, cw: 2, rl: 3 } },
			{ name: "Infiltrator", weights: { ms: 32, hs: 32, ol: 10, dn: 10, fr: 5, pp: 5, cw: 3, rl: 3 } },
			{ name: "Cutpurse",    weights: { pp: 36, cw: 18, ol: 14, ms: 10, hs: 10, dn: 6, fr: 2, rl: 4 } },
			{ name: "Scout",       weights: { dn: 32, ms: 24, hs: 20, cw: 10, fr: 5, ol: 4, pp: 1, rl: 4 } },
			{ name: "Spy",         weights: { rl: 20, dn: 20, hs: 18, ms: 18, ol: 10, pp: 8, fr: 4, cw: 2 } }
		];
		const chosenArchetype = aPick(archetypes);

		// THIEF-3 & THIEF-5: Nivå 1: 60 poäng (max 30/färdighet), nivå 2+: 30 poäng (max 15/färdighet), tak 95% FÖRE rustningsjustering
		for (let lvl = 1; lvl <= level; lvl++) {
			let pointsToSpend = (lvl === 1) ? 60 : 30;
			const maxPerSkill = (lvl === 1) ? 30 : 15;
			const spentThisLevel = {};
			let guard = 0;
			while (pointsToSpend > 0 && guard++ < 400) {
				const eligible = allKeys.filter(k => {
					const lvlRoom = maxPerSkill - (spentThisLevel[k] || 0);
					const curBase = base[k] + (racMod[k] || 0) + (dexMod[k] || 0) + spent[k];
					return lvlRoom > 0 && curBase < 95;
				});
				if (!eligible.length) break;
				const targetSkill = pickWeightedSkillFromArchetype(chosenArchetype.weights, eligible);
				const lvlRoom = maxPerSkill - (spentThisLevel[targetSkill] || 0);
				const curBase = base[targetSkill] + (racMod[targetSkill] || 0) + (dexMod[targetSkill] || 0) + spent[targetSkill];
				const capRoom = Math.max(0, 95 - curBase);
				let blockSize = (Math.random() < 0.3 && pointsToSpend >= 10) ? 10 : 5;
				blockSize = Math.min(blockSize, pointsToSpend, lvlRoom, capRoom);
				if (blockSize <= 0) continue;
				spent[targetSkill] += blockSize;
				spentThisLevel[targetSkill] = (spentThisLevel[targetSkill] || 0) + blockSize;
				pointsToSpend -= blockSize;
			}
		}

		const skills = {};
		for (const k of allKeys) {
			const raw = base[k] + (racMod[k] || 0) + (dexMod[k] || 0) + (armMod[k] || 0) + spent[k];
			skills[k] = Math.max(0, Math.min(95, raw));
		}
		return { skills, spent, armorNote: "Inkluderar rustningsjustering (" + armMod.label + ")", rangerHeavyArmor: false };

	} else if (className === "Bard") {
		const bardKeys = ["pp", "dn", "cw", "rl"];
		const base = Object.assign({}, BASE_BARD_SKILLS);
		const bardWeights = { cw: 28, dn: 30, pp: 24, rl: 18 };
		// Nivå 1: 20 poäng, nivå 2+: 15 poäng per nivå. Tak 95% FÖRE rustningsjustering så inga poäng kastas bort.
		for (let lvl = 1; lvl <= level; lvl++) {
			let pointsToSpend = (lvl === 1) ? 20 : 15;
			let guard = 0;
			while (pointsToSpend > 0 && guard++ < 200) {
				const eligible = bardKeys.filter(k => {
					const curBase = base[k] + (racMod[k] || 0) + (k === "pp" ? (dexMod.pp || 0) : 0) + spent[k];
					return curBase < 95;
				});
				if (!eligible.length) break;
				const targetSkill = pickWeightedSkillFromArchetype(bardWeights, eligible);
				const curBase = base[targetSkill] + (racMod[targetSkill] || 0) + (targetSkill === "pp" ? (dexMod.pp || 0) : 0) + spent[targetSkill];
				const capRoom = Math.max(0, 95 - curBase);
				let blockSize = (Math.random() < 0.3 && pointsToSpend >= 10) ? 10 : 5;
				blockSize = Math.min(blockSize, pointsToSpend, capRoom);
				if (blockSize <= 0) continue;
				spent[targetSkill] += blockSize;
				pointsToSpend -= blockSize;
			}
		}
		const skills = { pp: 0, ol: 0, fr: 0, ms: 0, hs: 0, dn: 0, cw: 0, rl: 0 };
		for (const k of bardKeys) {
			const raw = base[k] + (racMod[k] || 0) + (k === "pp" ? (dexMod.pp || 0) : 0) + (armMod[k] || 0) + spent[k];
			skills[k] = Math.max(0, Math.min(95, raw));
		}
		return { skills, spent, armorNote: "Inkluderar rustningsjustering (" + armMod.label + ")", rangerHeavyArmor: false };

	} else if (className === "Ranger") {
		// THIEF-6: PHB Table 18 direkt (inga Thief ras-/Dex-modifikationer; kräver studded leather eller lättare i naturmiljö)
		const rangerTable = [
			{ hs: 10, ms: 15 }, { hs: 15, ms: 21 }, { hs: 20, ms: 27 }, { hs: 25, ms: 33 },
			{ hs: 31, ms: 40 }, { hs: 37, ms: 47 }, { hs: 43, ms: 55 }, { hs: 49, ms: 62 },
			{ hs: 56, ms: 70 }, { hs: 63, ms: 78 }, { hs: 70, ms: 86 }, { hs: 77, ms: 94 },
			{ hs: 85, ms: 99 }, { hs: 93, ms: 99 }, { hs: 99, ms: 99 }, { hs: 99, ms: 99 }
		];
		const base = rangerTable[Math.min(level, 16) - 1] || rangerTable[rangerTable.length - 1];
		const heavy = !!(armor && !WP_LIGHT_ARMOR.includes(armor.name));
		const skills = { pp: 0, ol: 0, fr: 0, ms: Math.min(99, base.ms), hs: Math.min(99, base.hs), dn: 0, cw: 0, rl: 0 };
		return {
			skills, spent,
			armorNote: heavy
				? "Ej användbar i nuvarande rustning (" + armor.name + ") – kräver studded leather eller lättare i naturmiljö"
				: "Gäller i naturmiljö (studded leather eller lättare)",
			rangerHeavyArmor: heavy
		};
	}
	return null;
}

// ===================== NON-WEAPON PROFICIENCIES (PROF-1, PROF-2 + BACKGROUND SYNC) =====================
const NWP_PATHS = {
	PHB:  "Player's Handbook/Chapter 5- Proficiencies (Optional)/Nonweapon Proficiencies II/Nonweapon Proficiency Descriptions",
	PO_W: "Player's Option- Spells and Magic/Chapter 4- Proficiencies/Wizard Proficiencies/Wizard Proficiencies",
	PO_P: "Player's Option- Spells and Magic/Chapter 4- Proficiencies/Priest Proficiencies",
	PO_S: "Player's Option- Skills and Powers/Chapter 6- Nonweapon Proficiencies/Proficiency Descriptions",
	BARD: "The Complete Bard's Handbook/Chapter 4- Proficiencies/New Proficiencies",
	PAL:  "The Complete Paladin's Handbook/Chapter 5- Proficiencies/New Proficiencies",
	RANG: "The Complete Ranger's Handbook/Chapter 5- Proficiencies/New Proficiencies",
	THIEF:"The Complete Thief's Handbook/Chapter 2- Proficiencies/New Proficiencies",
	NINJA:"The Complete Ninja's Handbook/Chapter 4- Proficiencies and Martial Arts/Nonweapon Proficiencies"
};

const NWP_LIST = NWP_RAW.map(line => {
	const [name, groups, src, stats, mod, cost] = line.split("|");
	return {
		name, groups: groups.split(","),
		path: NWP_PATHS[src] + "/" + name,
		stats: stats ? stats.split(",") : [],
		mod: Number(mod) || 0,
		cost: Number(cost) || 1
	};
});
const NWP_BY_NAME = {};
NWP_LIST.forEach(p => { NWP_BY_NAME[p.name] = p; });

const NWP_GROUP_SIZE = {};
NWP_LIST.forEach(p => p.groups.forEach(g => { NWP_GROUP_SIZE[g] = (NWP_GROUP_SIZE[g] || 0) + 1; }));

const INSTRUMENT_EXCLUDE_ERAS = ["R"];
function instrumentWeight(cost) {
	if (cost <= 10) return 4;
	if (cost <= 40) return 3;
	if (cost <= 80) return 2;
	if (cost < 200) return 1;
	return 0.3;
}

const NWP_SPECS = {};
for (const [pName, rows] of Object.entries(NWP_SPEC_RAW)) {
	NWP_SPECS[pName] = rows.map(r => {
		const [n, w] = r.split("|");
		return { name: n, weight: Number(w) || 1 };
	});
}
NWP_SPECS["Musical Instrument"] = INSTRUMENTS_RAW
	.map(r => { const [n, fam, era, cost] = r.split("|"); return { name: n, family: fam, era, weight: instrumentWeight(Number(cost)) }; })
	.filter(o => !INSTRUMENT_EXCLUDE_ERAS.includes(o.era));

// Rasens eget språk kan inte tas som Languages, Modern (inkl. Gnomish!)
function ownRaceLanguages(race) {
	const r = String(race || "");
	const own = [];
	if (/dwarf/i.test(r)) own.push("Dwarvish");
	if (/elf/i.test(r)) own.push("Elvish");
	if (/gnome/i.test(r)) own.push("Gnomish");
	if (/halfling/i.test(r)) own.push("Halfling");
	return own;
}

function isSpecProf(name) { return !!NWP_SPECS[name]; }
function isMultiProf(name) { return isSpecProf(name) || NWP_BLANK[name] === true; }
function nwpCostFor(p, info) {
	const base = p.cost || 1;
	return p.groups.some(g => info.groups[g] !== undefined) ? base : base + 1;
}

function pickNwpSubject(p, used, chosen, slotsLeft, info, race, profile) {
	let options = (NWP_SPECS[p.name] || []).filter(o => !used.includes(o.name));
	if (p.name === "Languages, Modern") {
		const own = ownRaceLanguages(race);
		options = options.filter(o => !own.includes(o.name));
	}
	const usedFamilies = (NWP_SPECS[p.name] || []).filter(o => o.family && used.includes(o.name)).map(o => o.family);
	const cands = [];
	for (const o of options) {
		let w = o.weight;
		if (p.name === "Languages, Modern" && profile && profile.languages && profile.languages[o.name] !== undefined) {
			w = profile.languages[o.name];
		}
		if (o.family && usedFamilies.includes(o.family)) w *= 4;
		let pairName = null, pairCost = 0;
		if (p.name === "Sage Knowledge" && SAGE_PAIRS[o.name] && NWP_BY_NAME[SAGE_PAIRS[o.name]]) {
			pairName = SAGE_PAIRS[o.name];
			if (chosen[pairName]) { w *= 6; }
			else {
				pairCost = nwpCostFor(NWP_BY_NAME[pairName], info);
				if (pairCost > slotsLeft) continue;
			}
		}
		cands.push({ subject: o.name, weight: w, pairName, pairCost });
	}
	if (!cands.length) return null;
	return weightedChoice(cands, cands.map(c => c.weight));
}

const NWP_SYNERGY_RAW = {
	"Acting": ["Musical Instrument", "Singing", "Dancing", "Disguise", "Ventriloquism", "Poetry", "Etiquette"],
	"Musical Instrument": ["Singing", "Craft Instrument", "Dancing", "Poetry"],
	"Singing": ["Poetry", "Dancing", "Craft Instrument"],
	"Dancing": ["Tumbling", "Etiquette"],
	"Disguise": ["Forgery", "Ventriloquism", "Trailing"],
	"Blacksmithing": ["Armorer", "Weaponsmithing", "Mining", "Engineering"],
	"Armorer": ["Weaponsmithing", "Leatherworking"],
	"Weaponsmithing": ["Bowyer-Fletcher"],
	"Bowyer-Fletcher": ["Carpentry", "Tracking", "Survival"],
	"Tracking": ["Survival", "Animal Lore", "Camouflage", "Set Snares", "Direction Sense", "Trailing"],
	"Survival": ["Fire-building", "Fishing", "Direction Sense", "Set Snares", "Animal Lore", "Endurance", "Mountaineering"],
	"Camouflage": ["Set Snares", "Survival"],
	"Fishing": ["Cooking", "Seamanship", "Swimming", "Boat Piloting"],
	"Animal Handling": ["Animal Training", "Riding, Land-Based", "Animal Lore", "Riding, Airborne", "Agriculture"],
	"Animal Training": ["Riding, Land-Based", "Charioteering", "Animal Lore"],
	"Riding, Land-Based": ["Jousting", "Charioteering", "Heraldry"],
	"Jousting": ["Heraldry", "Etiquette"],
	"Heraldry": ["Etiquette", "Local History", "Ancient History"],
	"Etiquette": ["Local History", "Bureaucracy", "Administration"],
	"Bureaucracy": ["Administration", "Reading-Writing", "Local History", "Forgery"],
	"Administration": ["Reading-Writing", "Local History"],
	"Alchemy": ["Herbalism", "Arcanology", "Glassblowing", "Toxicology", "Spellcraft", "Anatomy"],
	"Herbalism": ["Healing", "Toxicology", "Cooking", "Brewing", "Agriculture"],
	"Healing": ["Anatomy", "Religion", "Undead Lore", "Toxicology"],
	"Anatomy": ["Toxicology"],
	"Reading-Writing": ["Languages, Ancient", "Languages, Modern", "Scribe", "Bookbinding", "Papermaking", "Cryptography", "Ancient History"],
	"Scribe": ["Bookbinding", "Papermaking", "Forgery"],
	"Bookbinding": ["Papermaking"],
	"Forgery": ["Papermaking", "Cryptography"],
	"Religion": ["Undead Lore", "Ancient History", "Languages, Ancient", "Local History", "Omen Reading"],
	"Spellcraft": ["Arcanology", "Concentration", "Languages, Ancient", "Omen Reading"],
	"Arcanology": ["Ancient History", "Sage Knowledge", "Languages, Ancient", "Concentration"],
	"Sage Knowledge": ["Ancient History", "Languages, Ancient", "Languages, Modern"],
	"Ancient History": ["Languages, Ancient", "Local History"],
	"Seamanship": ["Boat Piloting", "Navigation", "Swimming", "Rope Use", "Riding, Sea-based"],
	"Navigation": ["Cartography", "Direction Sense", "Boat Piloting"],
	"Cartography": ["Direction Sense", "Mountaineering"],
	"Direction Sense": ["Mountaineering"],
	"Locksmithing": ["Appraising", "Gem Cutting", "Forgery", "Blacksmithing"],
	"Appraising": ["Gem Cutting", "Gaming", "Local History"],
	"Gem Cutting": ["Mining"],
	"Gaming": ["Prestidigitation", "Juggling"],
	"Tumbling": ["Jumping", "Tighrope Walking", "Juggling", "Rope Use"],
	"Juggling": ["Prestidigitation", "Tighrope Walking", "Throwing"],
	"Jumping": ["Running", "Tighrope Walking"],
	"Prestidigitation": ["Ventriloquism"],
	"Cooking": ["Brewing", "Agriculture"],
	"Brewing": ["Agriculture"],
	"Carpentry": ["Stonemasonry", "Engineering", "Boat Piloting"],
	"Stonemasonry": ["Mining", "Engineering"],
	"Mining": ["Engineering"],
	"Leatherworking": ["Cobbling", "Seamstress-Tailor"],
	"Seamstress-Tailor": ["Weaving"],
	"Pottery": ["Glassblowing", "Artistic Ability"],
	"Artistic Ability": ["Poetry", "Heraldry"],
	"Endurance": ["Running", "Swimming", "Mountaineering"],
	"Mountaineering": ["Rope Use"],
	"Reading Lips": ["Trailing", "Disguise"],
	"Set Snares": ["Trailing"]
};
const NWP_RELATED = {};
Object.entries(NWP_SYNERGY_RAW).forEach(([a, list]) => {
	list.forEach(b => {
		(NWP_RELATED[a] = NWP_RELATED[a] || new Set()).add(b);
		(NWP_RELATED[b] = NWP_RELATED[b] || new Set()).add(a);
	});
});

const NWP_CLASS_INFO = {
	"Fighter":  { initial: 3, every: 3, groups: { Warrior: 10, General: 5 } },
	"Paladin":  { initial: 3, every: 3, groups: { Warrior: 8, Priest: 6, General: 4 } },
	"Ranger":   { initial: 3, every: 3, groups: { Warrior: 8, Wizard: 3, General: 5 } },
	"Cleric":   { initial: 4, every: 3, groups: { Priest: 10, General: 5 } },
	"Druid":    { initial: 4, every: 3, groups: { Priest: 8, Warrior: 4, General: 5 } },
	"Wizard":   { initial: 4, every: 3, groups: { Wizard: 10, General: 5 } },
	"Thief":    { initial: 4, every: 3, groups: { Rogue: 10, General: 5 } },
	"Bard":     { initial: 3, every: 4, groups: { Rogue: 7, Warrior: 3, Wizard: 3, General: 5 } },
	"Commoner": { initial: 3, every: 0, groups: { General: 10 } }
};

function getIntNwpBonus(intScore) {
	const int = Number(intScore);
	if (int <= 1) return 0;
	if (int <= 8) return 1;
	if (int <= 11) return 2;
	if (int <= 13) return 3;
	if (int <= 15) return 4;
	if (int === 16) return 5;
	if (int === 17) return 6;
	if (int === 18) return 7;
	if (int === 19) return 8;
	if (int === 20) return 9;
	if (int === 21) return 10;
	if (int === 22) return 11;
	if (int === 23) return 12;
	if (int === 24) return 15;
	return 20;
}

function getNwpSlots(className, level, intelligence) {
	const info = NWP_CLASS_INFO[className] || NWP_CLASS_INFO["Commoner"];
	// PROF-1: PHB Table 34 ger ny slot på nivå 3, 6, 9... / 4, 8, 12...
	const levelSlots = (info.every && level > 0) ? Math.floor(level / info.every) : 0;
	return info.initial + levelSlots + getIntNwpBonus(intelligence);
}

function nwpStatFactor(p, charStats) {
	if (!p.stats.length) return 1;
	const avg = p.stats.reduce((s, st) => s + parseStrNumeric(charStats[st] || 10), 0) / p.stats.length;
	return Math.max(0.4, Math.min(2.2, 0.4 + (avg - 3) * 0.12));
}

function pickNonweaponProficiencies(className, level, charStats, race, background = null, profile = P) {
	const info = NWP_CLASS_INFO[className] || NWP_CLASS_INFO["Commoner"];
	const totalSlots = getNwpSlots(className, level, charStats.Intelligence);
	let slots = totalSlots;

	const surplus = Math.max(0, totalSlots - 8);
	const outsideWeight = Math.min(1.2, 0.1 + 0.04 * surplus);

	const chosen = {};     // namn -> antal slots (inkl. gratis)
	const freeBonus = {};  // namn -> extra klassbonus utöver slots (t.ex. Ranger Tracking +1/3 lvl)
	const freeGrant = {};  // namn -> true om gratis klass-NWP
	const subjects = {};   // namn -> valda ämnen
	const blocked = {};

	// PROF-2: Gratis klass-NWP (Ranger Tracking gratis +1 per 3 nivåer)
	if (className === "Ranger" && NWP_BY_NAME["Tracking"]) {
		chosen["Tracking"] = 1;
		freeGrant["Tracking"] = true;
		freeBonus["Tracking"] = Math.floor(level / 3);
	}

	// Point 4 sync: Reservera och garantera bakgrundens yrkes-NWPs först!
	const guaranteed = (background && Array.isArray(background.guaranteedNwps)) ? background.guaranteedNwps : [];
	const boostedSet = new Set((background && Array.isArray(background.boostedNwps)) ? background.boostedNwps : []);

	for (const gName of guaranteed) {
		const p = NWP_BY_NAME[gName];
		if (!p || chosen[gName]) continue;
		const cost = nwpCostFor(p, info);
		if (cost > slots) continue;
		if (isSpecProf(gName)) {
			const res = pickNwpSubject(p, subjects[gName] || [], chosen, slots - cost, info, race, profile);
			if (!res) continue;
			(subjects[gName] = subjects[gName] || []).push(res.subject);
			chosen[gName] = (chosen[gName] || 0) + 1;
			slots -= cost;
			if (res.pairName && !chosen[res.pairName]) {
				chosen[res.pairName] = 1;
				slots -= res.pairCost;
			}
		} else {
			chosen[gName] = 1;
			slots -= cost;
		}
	}

	let guard = 0;
	while (slots > 0 && guard++ < 300) {
		const candidates = [];
		for (const p of NWP_LIST) {
			if (blocked[p.name]) continue;
			const have = chosen[p.name] || 0;
			const multi = isMultiProf(p.name);
			if (have >= (multi ? 4 : 3)) continue;

			let weight = 0;
			for (const g of p.groups) {
				if (info.groups[g] !== undefined) {
					weight = Math.max(weight, info.groups[g] * 10 / NWP_GROUP_SIZE[g]);
				}
			}
			const baseCost = nwpCostFor(p, info);
			if (weight === 0) weight = outsideWeight;
			// PROF-2 fix: Flera ämnen i en multi-NWP betalar full baseCost (inkl. +1 cross-group);
			// att förbättra en redan vald icke-multi NWP kostar alltid 1 extra slot.
			let cost = (have > 0 && !multi) ? 1 : baseCost;
			if (have > 0) weight *= multi ? 0.35 : 0.12;
			if (cost > slots) continue;

			weight *= nwpStatFactor(p, charStats);
			// Point 4 sync: ×4 vikt på bakgrundens relaterade NWPs
			if (!have && boostedSet.has(p.name)) weight *= 4;

			const related = NWP_RELATED[p.name];
			if (related) {
				let matches = 0;
				for (const c in chosen) if (related.has(c)) matches++;
				weight *= Math.min(6, 1 + 2 * matches);
			}
			candidates.push({ p, weight, cost });
		}
		if (!candidates.length) break;

		const picked = weightedChoice(candidates, candidates.map(c => c.weight));
		const name = picked.p.name;
		if (isSpecProf(name)) {
			const res = pickNwpSubject(picked.p, subjects[name] || [], chosen, slots - picked.cost, info, race, profile);
			if (!res) { blocked[name] = true; continue; }
			(subjects[name] = subjects[name] || []).push(res.subject);
			chosen[name] = (chosen[name] || 0) + 1;
			slots -= picked.cost;
			if (res.pairName && !chosen[res.pairName]) {
				chosen[res.pairName] = 1;
				slots -= res.pairCost;
			}
		} else {
			chosen[name] = (chosen[name] || 0) + 1;
			slots -= picked.cost;
		}
	}

	const list = NWP_LIST
		.filter(p => chosen[p.name])
		.map(p => ({
			p, count: chosen[p.name],
			subjects: (subjects[p.name] || []).slice().sort(),
			free: !!freeGrant[p.name],
			extraBonus: freeBonus[p.name] || 0
		}))
		.sort((a, b) => a.p.name.localeCompare(b.p.name));

	return { slots: totalSlots, list, names: list.map(e => e.p.name) };
}

function buildNwpCallout(nwp, charStats) {
	const lines = [
		">",
		">> [!nwp]- Non-weapon Proficiencies (" + nwp.slots + " slots)",
		"> > | Proficiency | Ability | Score | Mod |",
		"> > | ----------- | :-----: | :---: | :-: |"
	];
	if (!nwp.list.length) {
		lines.push("> > | *Inga* | | | |");
		return lines;
	}
	const addRow = (p, label, bonus, freeTag) => {
		const link = "[[" + p.path + "\\|" + p.name + "]]" + (label ? " (" + label + ")" : "") + (bonus ? " (+" + bonus + ")" : "") + (freeTag ? " *(gratis)*" : "");
		const ability = p.stats.length ? p.stats.map(s => s.slice(0, 3).toUpperCase()).join("/") : "—";
		const score = p.stats.length ? p.stats.map(s => charStats[s]).join("/") : "—";
		const mod = p.stats.length ? ((p.mod + bonus) >= 0 ? "+" : "") + (p.mod + bonus) : "—";
		lines.push("> > | " + link + " | " + ability + " | " + score + " | " + mod + " |");
	};
	for (const entry of nwp.list) {
		const p = entry.p;
		const bonus = (entry.count - 1) * 2 + (entry.extraBonus || 0);
		if (entry.subjects.length) {
			entry.subjects.forEach(s => addRow(p, s, 0, false));
		} else if (NWP_BLANK[p.name] === true) {
			for (let i = 0; i < entry.count; i++) addRow(p, "_undetermined_", 0, false);
		} else if (NWP_BLANK[p.name] === false) {
			addRow(p, "_undetermined_", bonus, entry.free);
		} else {
			addRow(p, "", bonus, entry.free);
		}
	}
	return lines;
}

// ===================== WEAPON PROFICIENCIES (2N-5, CORE-10, CORE-11, PROF-3) =====================
const WPG_APH = "Axes, Picks, and Hammers";
const WPG_CMF = "Clubs, Maces, and Flails";
const WPG_SW = "Swords";
const WPG_POLE = "Polearms";
const WPG_SPJ = "Spears & Javelins";
const WPG_BOWS = "Bows";

const WP_CLASS_INFO = {
	Warrior:  { initial: 4, every: 3, unprof: -2, fam: -1 },
	Wizard:   { initial: 1, every: 6, unprof: -5, fam: -3 },
	Priest:   { initial: 2, every: 4, unprof: -3, fam: -2 },
	Rogue:    { initial: 2, every: 4, unprof: -3, fam: -2 },
	Commoner: { initial: 1, every: 0, unprof: -5, fam: -3 }
};

const WP_WEAPONS = WP_WEAPONS_RAW.map(line => {
	const f = line.split("|");
	return {
		name: f[0], link: f[1],
		tights: f[2] ? f[2].split(";") : [],
		broads: f[3] ? f[3].split(";") : [],
		kind: f[4], hands: f[5], cost: Number(f[6]), pop: Number(f[7]), flags: f[8] || ""
	};
});
const WP_BY_NAME = {};
WP_WEAPONS.forEach(w => { WP_BY_NAME[w.name] = w; });

const WP_TIGHT_BROADS = {};
WP_WEAPONS.forEach(w => w.tights.forEach(t => {
	WP_TIGHT_BROADS[t] = WP_TIGHT_BROADS[t] || [];
	w.broads.forEach(b => { if (!WP_TIGHT_BROADS[t].includes(b)) WP_TIGHT_BROADS[t].push(b); });
}));

const normKey = x => String(x == null ? "" : x).toLowerCase().replace(/[^a-z0-9]/g, "");
const WP_T6_ALIASES = {};
const WP_T6_EXCLUDE = [];

async function loadWeaponSizes() {
	const map = {};
	try {
		const f = tp.file.find_tfile(WP_TABLE6);
		if (!f) return map;
		const text = await app.vault.cachedRead(f);
		for (const l of text.split(/\r?\n/)) {
			if (!/^\s*\|/.test(l)) continue;
			const c = l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(x => x.trim());
			if (c.length < 6) continue;
			const sz = c[3].replace(/<[^>]*>/g, "").replace(/[*_\s]/g, "").toUpperCase();
			if (!/^[SML]$/.test(sz)) continue;
			const rank = { S: 1, M: 2, L: 3 }[sz];
			const keys = [];
			for (const m of c[0].matchAll(/\[\[([^\]]*)\]\]/g)) {
				const p = m[1].split(/\\?\|/);
				keys.push(p[0], p[0].split("/").pop(), p[p.length - 1]);
			}
			keys.push(c[0].replace(/\[\[([^\]]*)\]\]/g, (_, i) => i.split(/\\?\|/).pop()));
			for (const k of keys) { const n = normKey(k); if (n && !map[n]) map[n] = rank; }
		}
	} catch (e) {}
	return map;
}

async function loadTable6Keys() {
	try {
		const f = tp.file.find_tfile(WP_TABLE6);
		if (!f) return null;
		const text = await app.vault.cachedRead(f);
		const names = new Set(), targetCount = {};
		const addName = s => { const n = normKey(s); if (n) names.add(n); };
		for (const l of text.split(/\r?\n/)) {
			if (!/^\s*\|/.test(l)) continue;
			const c = l.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map(x => x.trim());
			if (c.length < 6) continue;
			const sz = c[3].replace(/<[^>]*>/g, "").replace(/[*_\s]/g, "").toUpperCase();
			if (sz && sz !== "--" && !/^[SML]$/.test(sz)) continue;
			const c0 = c[0].replace(/<[^>]*>/g, "").trim();
			for (const m of c0.matchAll(/\[\[([^\]]*)\]\]/g)) {
				const p = m[1].split(/\\?\|/);
				const tgt = normKey(p[0].split("/").pop());
				targetCount[tgt] = (targetCount[tgt] || 0) + 1;
				addName(p[p.length - 1]);
			}
			const plain = c0.replace(/\[\[([^\]]*)\]\]/g, (_, i) => i.split(/\\?\|/).pop()).replace(/[*_]/g, "").replace(/^\s*-\s*/, "").trim();
			addName(plain);
			const cm = /^([^,]+),\s*([^,]+)$/.exec(plain);
			if (cm) addName(cm[2] + " " + cm[1]);
			plain.split(/\s+or\s+/i).forEach(addName);
			const sl = plain.split("/").map(x => x.trim());
			if (sl.length > 1) {
				sl.forEach(addName);
				const tail = sl[sl.length - 1].split(/\s+/).slice(1).join(" ");
				if (tail) sl.slice(0, -1).forEach(x => addName(x + " " + tail));
			}
		}
		const targets = new Set(Object.keys(targetCount).filter(k => targetCount[k] === 1));
		return { names, targets };
	} catch (e) { return null; }
}

function wpInTable6(w, t6) {
	if (WP_T6_EXCLUDE.includes(w.name)) return false;
	const cand = [w.name];
	if (WP_T6_ALIASES[w.name]) cand.push(WP_T6_ALIASES[w.name]);
	if (cand.some(x => t6.names.has(normKey(x)))) return true;
	if (w.link && w.link !== "=") {
		const p = w.link.split(">");
		if (p.length > 1 && t6.names.has(normKey(p[p.length - 1]))) return true;
		if (t6.targets.has(normKey(p[0].split("/").pop()))) return true;
	}
	return false;
}

async function restrictWeaponsToTable6() {
	const t6 = await loadTable6Keys();
	if (!t6 || t6.names.size < 20) return;
	for (let i = WP_WEAPONS.length - 1; i >= 0; i--) {
		if (!wpInTable6(WP_WEAPONS[i], t6)) WP_WEAPONS.splice(i, 1);
	}
	Object.keys(WP_BY_NAME).forEach(k => delete WP_BY_NAME[k]);
	WP_WEAPONS.forEach(w => { WP_BY_NAME[w.name] = w; });
	Object.keys(WP_TIGHT_BROADS).forEach(k => delete WP_TIGHT_BROADS[k]);
	WP_WEAPONS.forEach(w => w.tights.forEach(t => {
		WP_TIGHT_BROADS[t] = WP_TIGHT_BROADS[t] || [];
		w.broads.forEach(b => { if (!WP_TIGHT_BROADS[t].includes(b)) WP_TIGHT_BROADS[t].push(b); });
	}));
}

function wpLink(w) {
	if (!w.link) return w.name;
	if (w.link === "=") return "[[" + w.name + "]]";
	const p = w.link.split(">");
	return "[[" + p[0] + "\\|" + p[1] + "]]";
}
function wpRank(w) {
	const SZ = globalThis.__WP_SIZES || {};
	const tgt = (w.link && w.link !== "=") ? w.link.split(">")[0] : w.name;
	return SZ[normKey(w.name)] || SZ[normKey(tgt)] || SZ[normKey(tgt.split("/").pop())] || 0;
}
const isDaggerKnife = w => (w.tights || []).includes("Daggers & Knives") || /dagger|knife/i.test(w.name);
const isBowWeapon = w => !!w && w.broads.includes(WPG_BOWS);
const isCrossbowWeapon = w => !!w && w.tights.includes("Crossbows");

function offSizeOk(primary, w, relaxed) {
	if (isDaggerKnife(w)) return true;
	const a = wpRank(primary), b = wpRank(w);
	if (!a || !b) return true;
	return relaxed ? b <= a : b < a;
}

const WP_OFFLIST_WEIGHT = 0.03;
function wpOffList(className, w) {
	if (className !== "Cleric" || !currentGod()) return false;
	return !godAllowsWeapon(globalThis.__NPC_GOD, w);
}

// 2N-5: D&D 2.n vapenkostnader: Armborst = 0 slots (gratis), Bågar = 2 slots, övriga = 1 slot (+1 om Cleric utanför gudens lista)
function wpCostOf(className, w) {
	const off = wpOffList(className, w) ? 1 : 0;
	if (isCrossbowWeapon(w)) return off;       // 0 on-list, 1 off-list
	if (isBowWeapon(w)) return 2 + off;        // 2 on-list, 3 off-list
	return 1 + off;
}

function wpAllowed(className, w) {
	if (className === "Cleric" && currentGod()) return godAllowsWeapon(globalThis.__NPC_GOD, w) || !w.flags.includes("g");
	if (w.flags.includes("g")) return false;
	if (["Fighter", "Paladin", "Ranger", "Bard"].includes(className)) return true;
	const f = { Cleric: "c", Druid: "d", Thief: "t", Wizard: "w", Commoner: "k" }[className];
	return !!f && w.flags.includes(f);
}

// ---------- Rustning & Sköldar (CORE-10) ----------
const WP_ARMOR = [
	{ name: "Padded armor", cost: 4, ac: 2, wt: 10, link: "Padded Armor (AC 8)" },
	{ name: "Leather armor", cost: 5, ac: 2, wt: 15, link: "Leather Armor (AC 8)" },
	{ name: "Cord armor", cost: 10, ac: 2, wt: 15, link: "00_Rulebook/Player's Option- Combat and Tactics/Chapter Seven- Weapons and Armor/Equipment Groups/Armor" },
	{ name: "Studded leather", cost: 20, ac: 3, wt: 25, link: "Studded Leather Armor (AC 7)" },
	{ name: "Hide armor", cost: 35, ac: 4, wt: 30, link: "Hide Armor (AC 6)" },
	{ name: "Ring mail", cost: 40, ac: 3, wt: 30, link: "Ring Mail" },
	{ name: "Wood/bone armor", cost: 50, ac: 3, wt: 20, link: "00_Rulebook/Player's Option- Combat and Tactics/Chapter Seven- Weapons and Armor/Equipment Groups/Armor" },
	{ name: "Scale armor", cost: 60, ac: 4, wt: 40, link: "Scale Mail (AC 6)" },
	{ name: "Chain mail", cost: 75, ac: 5, wt: 40, link: "Chain Mail (AC 5)" },
	{ name: "Light scale", cost: 80, ac: 3, wt: 25, link: "00_Rulebook/Player's Option- Combat and Tactics/Chapter Seven- Weapons and Armor/Equipment Groups/Armor" },
	{ name: "Splint mail", cost: 80, ac: 6, wt: 40, link: "Splint Mail" },
	{ name: "Brigandine", cost: 120, ac: 4, wt: 35, link: "Brigandine Armor (AC 6)" },
	{ name: "Improved mail", cost: 180, ac: 6, wt: 50, link: "00_Rulebook/Player's Option- Combat and Tactics/Chapter Seven- Weapons and Armor/Equipment Groups/Armor" },
	{ name: "Banded mail", cost: 200, ac: 6, wt: 35, link: "Banded Mail (AC 4)" },
	{ name: "Metal lamellar", cost: 250, ac: 5, wt: 35, link: "00_Rulebook/Player's Option- Combat and Tactics/Chapter Seven- Weapons and Armor/Equipment Groups/Armor" },
	{ name: "Bronze plate", cost: 400, ac: 6, wt: 45, link: "Bronze Plate Mail (AC 4)" },
	{ name: "Plate mail", cost: 600, ac: 7, wt: 50, link: "Plate Mail (AC 3)" },
	{ name: "Field plate", cost: 2000, ac: 8, wt: 60, link: "Field Plate Armor (AC 2)" },
	{ name: "Full plate", cost: 4000, ac: 9, wt: 70, link: "Full Plate Armor (AC 1)" }
];
// CORE-10: Bards max Chain Mail (ingen Scale/Light scale/Brigandine); Druid inget metall
const WP_ARMOR_ACCESS = {
	Fighter: null, Paladin: null, Ranger: null, Cleric: null,
	Druid: ["Padded armor", "Leather armor", "Cord armor", "Hide armor", "Wood/bone armor"],
	Thief: ["Padded armor", "Leather armor", "Cord armor", "Studded leather"],
	Bard: ["Padded armor", "Leather armor", "Cord armor", "Studded leather", "Hide armor", "Ring mail", "Wood/bone armor", "Chain mail"],
	Wizard: [], Commoner: []
};
const WP_LIGHT_ARMOR = ["Padded armor", "Leather armor", "Cord armor", "Studded leather"];
const WP_WOODEN_SHIELDS = ["Buckler", "Small shield", "Medium shield"];

function wpBudget(className, lvl, isNoble, socialTier, profile) {
	const tierMult = { Utblottad: 0.35, Fattig: 0.65, Medelklass: 1.0, Välbärgad: 1.8, Adlig: 3.0 }[socialTier] || (isNoble ? 3.0 : 1.0);
	const wMult = (profile && profile.wealthMult) ? profile.wealthMult : 1;
	if (className === "Commoner") return Math.round((isNoble ? 150 : 40) * tierMult * wMult);
	let b = 120 * Math.pow(1.5, Math.max(0, lvl - 1)) * tierMult * wMult;
	if (isNoble) b += 200;
	return b * (0.7 + Math.random() * 0.6);
}

function wpPickArmor(className, isNoble, dex, str, budget, lvl, style) {
	if (className === "Bard" && lvl >= 2 && !globalThis.__BARD_ARMORED) return null;
	const access = (className === "Cleric" && currentGod()) ? godArmorList(currentGod()) : WP_ARMOR_ACCESS[className];
	if (access && access.length === 0) return null;
	if (Math.random() < 0.05) return null;
	const list = WP_ARMOR.filter(a => (!access || access.includes(a.name)) && a.cost <= budget);
	if (!list.length) return null;
	let p = 1.2 + (isNoble ? 0.8 : 0) + (dex <= 9 ? 0.8 : dex <= 11 ? 0.4 : 0) - (dex >= 15 ? 0.6 : 0) - (dex >= 17 ? 0.6 : 0);
	if (className === "Paladin") p += 0.5;
	if (className === "Ranger") p -= 0.5;
	p = Math.max(0.2, p);
	const rangerHeavy = className === "Ranger" ? (style === "twoweapon" ? 0.08 : 0.25) : 1;
	const ws = list.map(a => Math.pow(a.ac, p) * (a.cost > budget * 0.6 ? 0.5 : 1) * ((str <= 8 && a.wt > 40) ? 0.4 : 1)
		* (className === "Ranger" ? (WP_LIGHT_ARMOR.includes(a.name) ? 4 : rangerHeavy) : className === "Bard" ? (WP_LIGHT_ARMOR.includes(a.name) ? 5 : 0.15) : 1));
	return weightedChoice(list, ws);
}

function wpArmorLink(a) { return a.link ? "[[" + a.link + "\\|" + a.name + "]]" : a.name; }

// CORE-10: Förbjud sköld för Bard, Thief, Wizard, Commoner; träsköldar för Druid & Vilfantur
function classAllowsShield(className) {
	if (["Bard", "Thief", "Wizard", "Commoner"].includes(className)) return false;
	if (className === "Cleric" && currentGod() && godShieldList(currentGod()).length === 0) return false;
	return true;
}
function isWoodenShieldOnly(className) {
	return className === "Druid" || (className === "Cleric" && globalThis.__NPC_GOD === "Vilfantur");
}

function wpPickShield(className, isNoble, armor) {
	if (!classAllowsShield(className)) return null;
	const types = ["Buckler", "Small shield", "Medium shield", "Body shield"];
	const w = [2, 3, 4, 3];
	if (armor && armor.ac >= 6) { w[3] *= 2; w[2] *= 1.5; w[0] *= 0.3; }
	if (isNoble) { w[2] *= 1.3; w[3] *= 1.3; }
	if (className === "Ranger") { w[0] *= 2; w[1] *= 1.5; w[3] *= 0.2; }
	let allowed = types;
	if (className === "Druid") allowed = WP_WOODEN_SHIELDS;
	else if (className === "Cleric" && currentGod()) allowed = godShieldList(currentGod());
	const idx = types.map((_, i) => i).filter(i => allowed.includes(types[i]));
	if (!idx.length) return null;
	return weightedChoice(idx.map(i => types[i]), idx.map(i => w[i]));
}

const WP_STYLE_WEIGHTS = {
	Fighter:  { single: 20, twohand: 22, shield: 34, twoweapon: 14, missile: 10 },
	Paladin:  { single: 15, twohand: 20, shield: 55, twoweapon: 5, missile: 5 },
	Ranger:   { single: 10, twohand: 8, shield: 3, twoweapon: 50, missile: 29 },
	Cleric:   { single: 30, twohand: 10, shield: 60 },
	Druid:    { single: 35, twohand: 25, shield: 30, missile: 10 },
	Thief:    { single: 10, twoweapon: 50, missile: 40 },
	Bard:     { single: 25, twoweapon: 45, missile: 30 },
	Wizard:   { single: 40, twohand: 45, missile: 15 },
	Commoner: { single: 50, missile: 20 }
};
const WP_STYLE_INFO = {
	single:    { name: "Single Weapon", spec: "[[One-handed Weapon Style]]" },
	twohand:   { name: "Two-handed Weapon", spec: "[[Two-handed Weapon Style]]" },
	shield:    { name: "Weapon and Shield", spec: "[[00_Rulebook/Player's Option- Combat and Tactics/Chapter Four- Weapon Specialization and Mastery/Fighting Style Specializations/Weapon and Shield Style\\|Weapon and Shield Style]]" },
	twoweapon: { name: "Two Weapon", spec: "[[00_Rulebook/Player's Option- Combat and Tactics/Chapter Four- Weapon Specialization and Mastery/Fighting Style Specializations/Two-Weapon Style\\|Two-Weapon Style]]" },
	missile:   { name: "Missile or Thrown Weapon", spec: "[[Missile or Thrown Weapon Style]]" }
};
const WP_STYLE_FILTER = {
	single:    w => w.kind.includes("M") && (w.hands === "1" || w.hands === "v"),
	shield:    w => w.kind.includes("M") && (w.hands === "1" || w.hands === "v"),
	twoweapon: w => w.kind.includes("M") && w.hands === "1",
	twohand:   w => w.kind.includes("M") && (w.hands === "2" || w.hands === "v"),
	missile:   w => /[RT]/.test(w.kind)
};
// CORE-10: Ingen sköld som extra style för Rogue (Thief/Bard) eller Wizard
const WP_EXTRA_STYLES = {
	Priest: { twoweapon: 100 },
	Rogue:  { twohand: 50 },
	Wizard: { twoweapon: 60 }
};

function wpRole(w) {
	if (w.flags.includes("s")) return "mounted";
	if (w.kind.includes("R") || w.kind === "T") return "ranged";
	if (w.flags.includes("m")) return "sidearm";
	if (w.hands === "2" || w.broads.includes(WPG_POLE)) return "reach";
	return "melee";
}

function wpRaceFactor(race, w) {
	let f = 1;
	const inB = b => w.broads.includes(b);
	if (race === "Dwarf")         { if (inB(WPG_APH)) f *= 3; if (w.tights.includes("Crossbows")) f *= 1.5; if (inB(WPG_BOWS)) f *= 0.5; }
	else if (race === "Elf")      { if (inB(WPG_BOWS)) f *= 2.5; if (inB(WPG_SW)) f *= 1.5; }
	else if (race === "Half-elf") { if (inB(WPG_BOWS)) f *= 1.4; }
	else if (race === "Halfling") { if (w.name === "Sling") f *= 4; if (w.name === "Short Sword" || w.name === "Hand Axe") f *= 2; }
	else if (race === "Gnome")    { if (["War Hammer", "Light Crossbow", "Hand Crossbow"].includes(w.name)) f *= 2.5; if (w.name === "Short Sword") f *= 1.5; }
	return f;
}

function wpWeight(w, ctx) {
	if (w.cost > ctx.budget) return 0;
	let wt = w.pop;
	if (w.cost * 3 > ctx.budget) wt *= 0.25;
	if (w.flags.includes("n")) wt *= ctx.noble ? 3 : 0.7;
	else if (ctx.noble && w.cost <= 2) wt *= 0.5;
	if (w.hands === "2" || w.flags.includes("B")) { if (ctx.str >= 14) wt *= 1.3; else if (ctx.str <= 8) wt *= 0.4; }
	if (/[RT]/.test(w.kind) && !w.kind.includes("M")) { if (ctx.dex >= 14) wt *= 1.3; else if (ctx.dex <= 8) wt *= 0.6; }
	if (ctx.off && ctx.off(w)) wt *= WP_OFFLIST_WEIGHT;
	return wt * wpRaceFactor(ctx.race, w);
}

function wpPick(list, ctx, extra) {
	if (ctx.afford) list = list.filter(ctx.afford);
	if (!list.length) return null;
	const ws = list.map(w => Math.max(0, wpWeight(w, ctx) * (extra ? extra(w) : 1)));
	if (ws.every(x => x === 0)) return null;
	return weightedChoice(list, ws);
}

function pickWeaponProficiencies(className, lvl, race, charStats, isNoble, ambidextrous, background = null, profile = P) {
	const grp = wpGroup(className);
	const info = WP_CLASS_INFO[grp] || WP_CLASS_INFO.Commoner;
	const slots = info.initial + (info.every ? Math.floor(lvl / info.every) : 0);
	const str = parseStrNumeric(charStats.Strength), dex = Number(charStats.Dexterity);
	const warrior = grp === "Warrior", fighter = className === "Fighter";
	const small = race === "Halfling" || race === "Gnome";
	const budget = wpBudget(className, lvl, isNoble, background ? background.socialTier : null, profile);
	const weapons = WP_WEAPONS.filter(w => wpAllowed(className, w) && !(small && w.flags.includes("B")));
	const allowedSet = new Set(weapons.map(w => w.name));
	const ctx = { budget, noble: isNoble, str, dex, race };
	const isOff = w => wpOffList(className, w);
	ctx.off = isOff;

	// PROF-3: Gruppköp/retro-grupper bara om ALLA vapen i gruppen är tillåtna för klassen (och på gudens lista)
	const groupAllowed = (key, n) => {
		const members = WP_WEAPONS.filter(x => x[key].includes(n));
		return members.length > 0 && members.every(x => allowedSet.has(x.name) && !isOff(x));
	};

	const has = (w, f) => w.flags.includes(f);
	const isMissile = w => /[RT]/.test(w.kind);
	const isMelee = w => w.kind.includes("M");
	const sameGroup = (a, b) => a.tights.some(t => b.tights.includes(t)) || a.broads.some(x => b.broads.includes(x));

	const st = { singles: {}, extra: {}, tights: [], broads: [], shield: null, armor: null, styleSpec: null, extraStyle: null, ambiSlot: false };
	let rem = slots;
	let freeXbows = 0;
	ctx.afford = w => wpCostOf(className, w) <= rem;

	// st.extra[namn] = (baseCost - 1): normal=0, bow=+1 (2 slots), xbow=-1 (0 slots!), Cleric off-list=+1
	const buySingle = w => {
		if (!w || st.singles[w.name]) return false;
		const c = wpCostOf(className, w);
		if (c === 0 && freeXbows >= 1) return false; // max 1 gratis armborst
		if (rem < c) return false;
		st.singles[w.name] = 1;
		st.extra[w.name] = c - 1;
		rem -= c;
		if (c === 0) freeXbows++;
		return true;
	};
	const upgrade = (w, capN) => {
		const cur = st.singles[w.name];
		if (!cur || rem < 1 || cur >= capN) return false;
		st.singles[w.name] = cur + 1;
		rem--;
		return true;
	};
	const buyTight = t => {
		if (t === "Crossbows") return false; // 2N-5: armborst kostar 0 slots styck
		if (rem < 2 || st.tights.includes(t)) return false;
		st.tights.push(t); rem -= 2; return true;
	};
	const buyBroad = b => {
		if (rem < 3 || st.broads.includes(b)) return false;
		st.broads.push(b); rem -= 3; return true;
	};
	const covered = w => st.singles[w.name] > 0 || st.tights.some(t => w.tights.includes(t)) || st.broads.some(b => w.broads.includes(b));

	let arch = "balanced";
	if (warrior) arch = weightedChoice(["specialist", "generalist", "balanced"], fighter ? [35, 25, 40] : (className === "Ranger" ? [15, 25, 60] : [25, 20, 55]));
	else if (slots >= 4 && Math.random() < 0.2) arch = "generalist";

	const wantSpec = warrior && slots >= 4 && Math.random() < (arch === "specialist" ? 0.6 : arch === "balanced" ? 0.3 : 0.1);

	// 1. Fighting style + primärvapen
	const sw = WP_STYLE_WEIGHTS[className] || WP_STYLE_WEIGHTS.Commoner;
	const swUse = Object.assign({}, sw);
	if (!classAllowsShield(className)) delete swUse.shield;
	let ambiGrant = false;
	if (ambidextrous && !swUse.twoweapon) { swUse.twoweapon = AMBI_TWOWEAPON_WEIGHT; ambiGrant = true; }
	let style = weightedChoice(Object.keys(swUse), Object.values(swUse));
	const poolFor = s => weapons.filter(w => !isOff(w) && WP_STYLE_FILTER[s](w) && !has(w, "s") && !(has(w, "m") && (grp === "Warrior" || grp === "Priest")));
	let primary = wpPick(poolFor(style), ctx, style === "missile" ? (w => (w.kind.includes("R") ? 3 : 0.4)) : null);
	if (!primary) { style = "single"; primary = wpPick(poolFor("single"), ctx); }
	if (!primary) primary = weapons.find(w => !isOff(w) && isMelee(w) && ctx.afford(w)) || weapons.find(w => !isOff(w) && ctx.afford(w)) || weapons.find(ctx.afford) || weapons[0];

	if (arch === "generalist" && slots >= 5 && primary.broads.length && groupAllowed("broads", primary.broads[0]) && Math.random() < 0.35 && buyBroad(primary.broads[0])) { /* broad */ }
	else if (arch === "generalist" && slots >= 3 && primary.tights.length && groupAllowed("tights", primary.tights[0]) && Math.random() < 0.75 && buyTight(primary.tights[0])) { /* tight */ }
	else buySingle(primary);

	// 2. Rustning
	const armor = wpPickArmor(className, isNoble, dex, str, budget, lvl, style);
	let wantArmor = false;
	if (armor) {
		let p = armor.wt >= 60 ? 0.9 : armor.wt >= 50 ? 0.7 : armor.wt >= 40 ? 0.45 : armor.wt >= 30 ? 0.2 : armor.wt >= 25 ? 0.1 : 0.03;
		if (isNoble) p *= 1.25;
		if (dex <= 9) p *= 1.25; else if (dex >= 16) p *= 0.7;
		if (grp === "Priest") p *= 0.8;
		wantArmor = Math.random() < Math.min(0.95, p);
		if (slots <= 2 && armor.wt < 50) wantArmor = false;
	}
	const buyArmor = () => { if (wantArmor && !st.armor && rem >= 1) { st.armor = armor; rem--; } };
	if (wantArmor && (armor.wt >= 50 || isNoble)) buyArmor();

	// 3. Sköld (BUG-7 fix: dra bara rem-- om sköld faktiskt returnerades)
	if (style === "shield" && rem >= 1 && Math.random() < 0.85) {
		const sh = wpPickShield(className, isNoble, armor);
		if (sh) { st.shield = sh; rem--; }
	}

	// 4. Two-weapon + 2N-5 Ambidexterity (1 slot för Warriors/Rogues om inte naturligt ambidextrös)
	if (style === "twoweapon") {
		const free1 = className === "Ranger";
		const can1 = free1 || wantSpec;
		const relaxed = can1 && rem >= (free1 ? 2 : 3) && Math.random() < 0.5;
		const pool = weapons.filter(w => isMelee(w) && w.hands === "1" && !has(w, "s") && w.name !== primary.name && !covered(w) && offSizeOk(primary, w, relaxed));
		const oh = rem >= 1 ? wpPick(pool, ctx, w => (sameGroup(w, primary) ? 4 : 1) * (has(w, "m") ? 1.5 : 1)) : null;
		if (oh && buySingle(oh)) {
			st.offhand = oh;
			if (free1) { st.styleSpec = style; st.styleSpecFree = true; }
			if (relaxed) {
				if (!st.styleSpec) { st.styleSpec = style; rem--; }
				st.styleSpec2 = true; rem--;
			}
			if (!ambidextrous && (grp === "Warrior" || grp === "Rogue") && rem >= 1 && Math.random() < 0.45) {
				st.ambiSlot = true;
				rem--;
			}
		} else style = "single";
	}

	// 5. CORE-11 (PO:C&T Ch.4): Specialization (+1 slot, 1 vapen) för Fighter; Expertise (+1 slot, 1 vapen) för Paladin/Ranger
	if (arch === "specialist" && warrior) upgrade(primary, 2);
	buyArmor();

	// 6. Style specialization (1 slot)
	if (wantSpec && rem >= 1 && !st.styleSpec) { st.styleSpec = style; rem--; }

	// 7. Reservvapen: distansvapen
	const missileChance = { Ranger: 0.9, Fighter: 0.55, Paladin: 0.3, Thief: 0.65, Bard: 0.5, Cleric: 0.1, Druid: 0.4, Wizard: 0.3, Commoner: 0.2 }[className];
	if (style !== "missile" && Math.random() < (missileChance === undefined ? 0.3 : missileChance)) {
		const pool = weapons.filter(w => isMissile(w) && !has(w, "s") && !covered(w) && !(wpCostOf(className, w) === 0 && freeXbows >= 1));
		buySingle(wpPick(pool, ctx, w => (w.kind.includes("R") ? 2.5 : 0.5) * (className === "Ranger" && isBowWeapon(w) ? 3 : 1)));
	}

	// 8. Sidovapen (dolk/kniv)
	if (style !== "missile" && rem >= 1 && Math.random() < (warrior ? 0.4 : 0.35)) {
		buySingle(wpPick(weapons.filter(w => has(w, "m") && isMelee(w) && !covered(w)), ctx));
	}

	// 8b. Melee-backup för distanskrigare
	if (wpRole(primary) === "ranged" && rem >= 1) {
		const ch = arch === "specialist" ? 0.4 : (grp === "Warrior" ? 0.85 : grp === "Rogue" ? 0.75 : grp === "Priest" ? 0.5 : grp === "Wizard" ? 0.6 : 0.3);
		if (Math.random() < ch) {
			const pool = weapons.filter(w => ["melee", "sidearm"].includes(wpRole(w)) && !has(w, "s") && !covered(w));
			buySingle(wpPick(pool, ctx, w => (wpRole(w) === "melee" ? 2 : 1)));
		}
	}

	// 9. Lans
	const lanceChance = className === "Paladin" ? 0.6 : (warrior ? (isNoble ? 0.4 : 0.08) : 0);
	if (rem >= 1 && Math.random() < lanceChance) {
		buySingle(wpPick(weapons.filter(w => has(w, "s") && !covered(w)), ctx));
	}

	// 9b. Extra fighting style (ej sköld för Rogue/Wizard)
	if (WP_EXTRA_STYLES[grp] && rem >= 2 && Math.random() < 0.15) {
		const ew = WP_EXTRA_STYLES[grp];
		const okFor = { twoweapon: isMelee(primary) && primary.hands === "1", twohand: true };
		const keys = Object.keys(ew).filter(k => k !== style && okFor[k] && !(k === "twoweapon" && (ambidextrous || st.ambiSlot)));
		if (keys.length) {
			const k = weightedChoice(keys, keys.map(x => ew[x]));
			if (k === "twoweapon") {
				const oh = wpPick(weapons.filter(w => !isOff(w) && isMelee(w) && w.hands === "1" && !has(w, "s") && w.name !== primary.name && !covered(w) && offSizeOk(primary, w, false)), ctx, w => (sameGroup(w, primary) ? 4 : 1));
				if (oh && buySingle(oh)) { st.extraStyle = k; rem--; st.offhand = oh; }
			} else if (k === "twohand") {
				const th = wpPick(weapons.filter(w => !isOff(w) && w.kind.includes("M") && w.hands === "2" && !has(w, "s") && !has(w, "m") && !covered(w)), ctx);
				if (th && buySingle(th)) { st.extraStyle = k; rem--; }
			}
		}
	}

	// 10. Resterande slots
	// CORE-11 (PO:C&T Ch.4): Endast single-class Fighter kan ta Mastery (lvl 5+), High Mastery (lvl 6+), Grand Mastery (lvl 9+) — och BARA på 1 vapen!
	// Paladin & Ranger max cap = 2 (Expertise på 1 vapen). Ingen multi-weapon specialization (upOther borttagen!).
	const cap = fighter ? (lvl >= 9 ? 5 : lvl >= 6 ? 4 : lvl >= 5 ? 3 : 2) : (warrior ? 2 : 1);
	let rolesNow = new Set();
	const roleF = w => {
		if (arch === "specialist") return 1;
		const have = rolesNow.has(wpRole(w));
		return arch === "generalist" ? (have ? 0.6 : 2) : (have ? 0.3 : 3);
	};
	const groupCands = (key, minSize) => {
		const g = {};
		weapons.forEach(w => w[key].forEach(n => { (g[n] = g[n] || []).push(w); }));
		return Object.keys(g).filter(n => !(key === "tights" && n === "Crossbows")
			&& g[n].length >= minSize
			&& !(key === "tights" ? st.tights : st.broads).includes(n)
			&& groupAllowed(key, n)
			&& !g[n].some(w => st.singles[w.name])
			&& !g[n].some(w => key === "tights" ? st.broads.some(b => w.broads.includes(b)) : st.tights.some(t => w.tights.includes(t)))
		).map(n => ({ name: n, wt: g[n].reduce((s, w) => s + wpWeight(w, ctx) * roleF(w), 0) })).filter(x => x.wt > 0);
	};
	let guard = 0;
	while (rem > 0 && guard++ < 60) {
		const opts = [], wts = [];
		const owned = Object.keys(st.singles);
		rolesNow = new Set(weapons.filter(covered).map(wpRole));
		if (warrior && st.singles[primary.name] && st.singles[primary.name] < cap) {
			opts.push("upPrimary");
			wts.push(arch === "specialist" ? (fighter ? 55 : 30) : arch === "balanced" ? 15 : 3);
		}
		const singlePool = weapons.filter(w => !covered(w) && !has(w, "s") && ctx.afford(w) && !(wpCostOf(className, w) === 0 && freeXbows >= 1));
		if (singlePool.length) { opts.push("single"); wts.push(arch === "generalist" ? 30 : 38); }
		const tc = rem >= 2 ? groupCands("tights", 2) : [];
		if (tc.length) { opts.push("tight"); wts.push(arch === "generalist" ? 40 : (warrior ? 10 : 14)); }
		const bc = (rem >= 3 && (warrior || className === "Bard")) ? groupCands("broads", 3) : [];
		if (bc.length) { opts.push("broad"); wts.push(arch === "generalist" ? 25 : 3); }
		if (!opts.length) break;
		const act = weightedChoice(opts, wts);
		if (act === "upPrimary") upgrade(primary, cap);
		else if (act === "single") buySingle(wpPick(singlePool, ctx, w => (1 + 3 * owned.filter(n => sameGroup(w, WP_BY_NAME[n])).length) * roleF(w)));
		else if (act === "tight") buyTight(weightedChoice(tc, tc.map(x => x.wt)).name);
		else if (act === "broad") buyBroad(weightedChoice(bc, bc.map(x => x.wt)).name);
	}

	// 10b. Har redan giltigt off-hand + free two-weapon => använd det
	if (style === "single" && !st.offhand && !st.shield && primary.hands === "1" && (grp === "Rogue" || className === "Ranger")) {
		const cands = Object.keys(st.singles).map(n => WP_BY_NAME[n])
			.filter(w => w.name !== primary.name && isMelee(w) && w.hands === "1" && !has(w, "s") && offSizeOk(primary, w, false));
		if (cands.length) {
			cands.sort((a, b) => (sameGroup(b, primary) ? 1 : 0) - (sameGroup(a, primary) ? 1 : 0));
			style = "twoweapon";
			st.offhand = cands[0];
		}
	}

	// 11. PROF-3: Retroaktiva grupper bara när HELA gruppen är tillåten för klassen/guden!
	const own = Object.keys(st.singles).map(n => WP_BY_NAME[n]);
	const tightCount = {};
	own.forEach(w => w.tights.forEach(t => { tightCount[t] = (tightCount[t] || 0) + 1; }));
	const retroTights = Object.keys(tightCount).filter(t => t !== "Crossbows" && tightCount[t] >= 2 && !st.tights.includes(t) && groupAllowed("tights", t));
	const allTights = st.tights.concat(retroTights);
	const broadPts = {};
	own.forEach(w => {
		if (w.tights.some(t => retroTights.includes(t))) return;
		w.broads.forEach(b => { broadPts[b] = (broadPts[b] || 0) + 1; });
	});
	allTights.forEach(t => (WP_TIGHT_BROADS[t] || []).forEach(b => { broadPts[b] = (broadPts[b] || 0) + 2; }));
	const retroBroads = Object.keys(broadPts).filter(b => broadPts[b] >= 3 && !st.broads.includes(b) && groupAllowed("broads", b));
	const allBroads = st.broads.concat(retroBroads);

	// 12. PROF-3: Familiarity endast bland klass- och storlekstillåtna vapen (`weapons`)
	const prof = new Set(own.map(w => w.name));
	weapons.forEach(w => { if (w.tights.some(t => allTights.includes(t)) || w.broads.some(b => allBroads.includes(b))) prof.add(w.name); });
	const familiar = weapons.filter(w => !prof.has(w.name) && w.tights.some(t => own.some(o => o.tights.includes(t)))).map(w => w.name);

	return {
		slots, used: slots - rem, style, primary, st, retroTights, retroBroads,
		armor, familiar, info, arch, offhand: st.offhand || null,
		ambi: (ambiGrant && style === "twoweapon") || st.ambiSlot,
		isFighter: fighter,
		woodenShield: isWoodenShieldOnly(className)
	};
}

const WP_LEVELS_FIGHTER = ["", "Proficient", "Specialized", "[[Effects of Mastery\\|Mastery]]", "[[High Mastery]]", "[[Grand Mastery]]"];
const WP_LEVELS_EXPERT  = ["", "Proficient", "[[Expertise\\|Expertise]]"];
const WP_SHIELD_LINK = "[[00_Rulebook/Player's Option- Combat and Tactics/Chapter Four- Weapon Specialization and Mastery/Weapon Proficiencies/Shield Proficiency\\|Shield Proficiency]]";
const WP_ARMOR_LINK  = "[[00_Rulebook/Player's Option- Combat and Tactics/Chapter Four- Weapon Specialization and Mastery/Weapon Proficiencies/Armor Proficiency\\|Armor Proficiency]]";

function buildWeaponCallout(wp) {
	const L = [
		">",
		">> [!wpn]- Weapon Proficiencies (" + wp.slots + " slots)",
		"> > | Proficiency | Level | Slots |",
		"> > | ----------- | :---: | :---: |"
	];
	const row = (a, b, c) => L.push("> > | " + a + " | " + b + " | " + c + " |");
	const levelsArr = wp.isFighter ? WP_LEVELS_FIGHTER : WP_LEVELS_EXPERT;
	const names = Object.keys(wp.st.singles).sort((a, b) => (wp.st.singles[b] - wp.st.singles[a]) || a.localeCompare(b));
	names.forEach(n => {
		const w = WP_BY_NAME[n];
		const s = wp.st.singles[n];
		const ex = (wp.st.extra && wp.st.extra[n]) || 0;
		const totalSlots = Math.max(0, s + ex);
		const notes = [];
		if (wpOffList(globalThis.__NPC_CLASS, w)) notes.push("utanför gudens lista");
		if (isCrossbowWeapon(w) && totalSlots === 0) notes.push("2.n gratis");
		if (isBowWeapon(w)) notes.push("2.n 2-slot");
		const noteStr = notes.length ? " *(" + notes.join(", ") + ")*" : "";
		row(wpLink(w) + (n === wp.primary.name ? " ★" : "") + noteStr, levelsArr[s] || "Proficient", totalSlots);
	});
	wp.st.tights.forEach(t => row("Tight group: **" + t + "**", "Proficient", 2));
	wp.st.broads.forEach(b => row("Broad group: **" + b + "**", "Proficient", 3));
	wp.retroTights.forEach(t => row("↳ Tight group: *" + t + "* (retroaktivt)", "Proficient", "—"));
	wp.retroBroads.forEach(b => row("↳ Broad group: *" + b + "* (retroaktivt)", "Proficient", "—"));
	if (wp.st.styleSpec) row("Style: " + WP_STYLE_INFO[wp.st.styleSpec].spec + (wp.st.styleSpecFree ? " *(Ranger, gratis)*" : ""), "Specialized", wp.st.styleSpecFree ? "—" : 1);
	if (wp.st.styleSpec2) row("Style: " + WP_STYLE_INFO.twoweapon.spec + " *(andra slotten – vapen av samma storlek)*", "Specialized", 1);
	if (wp.st.extraStyle) row("Extra style (ej gratis): " + WP_STYLE_INFO[wp.st.extraStyle].name, "Trained", 1);
	if (wp.st.ambiSlot) row("Ambidexterity *(2.n)*", "Trained", 1);
	if (wp.st.shield) row(WP_SHIELD_LINK + ": " + wp.st.shield, wp.woodenShield ? "Proficient (träsköld)" : "Proficient", 1);
	if (wp.st.armor) row(WP_ARMOR_LINK + ": " + wp.st.armor.name, "Proficient (halv börda)", 1);
	L.push("> >");
	L.push("> > * **Fighting style:** " + WP_STYLE_INFO[wp.style].name + (wp.ambi ? " (basstil gratis, ambidextrös)" : " (basstil gratis)") + (wp.st.extraStyle ? " + " + WP_STYLE_INFO[wp.st.extraStyle].name + " (inlärd)" : "") + " | **Primärvapen:** " + wpLink(wp.primary) + (wp.offhand ? " | **Off-hand:** " + wpLink(wp.offhand) : ""));
	L.push("> > * **Rustning:** " + (wp.armor ? wpArmorLink(wp.armor) + (globalThis.__BARD_ARMORED ? ' <abbr title="Kan inte casta spells med rustningen på sig. Tar av den när hen inte är på resa, t.ex. på värdshuset.">Kan ej casta i rustning</abbr>' : "") + " (AC +" + wp.armor.ac + ", " + wp.armor.wt + " lbs, full)" + (wp.st.armor ? " – tränad" : " – ej tränad") : "Ingen"));
	L.push("> > * **Unproficient / Familiar:** " + wp.info.unprof + " / " + wp.info.fam + (wp.familiar.length ? " | Familiar med: " + wp.familiar.slice(0, 8).join(", ") + (wp.familiar.length > 8 ? ", …" : "") : ""));
	return L;
}

// ===================== GUDAR, FAITH & PRIEST / DRUID SPELLS (MAG-1..6) =====================
const CLERIC_MIN_FAITH = 40;
const GOD_FOLDER = "02_Homebrew/02_Religion/Gudarna/";
function godLink(godName, section, alias) {
	if (!godName) return "";
	const target = GOD_FOLDER + godName + (section ? "#" + section : "");
	return "[[" + target + "|" + (alias || godName) + "]]";
}

const FAITH_LEVELS = [
	{ max: 10,  label: "Ignorant – känner till guden men bryr sig inte",               weight: 2,    clericWeight: 0  },
	{ max: 25,  label: "Passiv – följer traditioner men utan engagemang",              weight: 12,   clericWeight: 0  },
	{ max: 40,  label: "Vardagstroende – ber ibland, respekterar guden",               weight: 34,   clericWeight: 0  },
	{ max: 55,  label: "Troende – vördar sin gud och följer läran",                    weight: 35,   clericWeight: 30 },
	{ max: 70,  label: "Hängiven – aktiv i kulten, offrar och ber regelbundet",        weight: 13,   clericWeight: 54 },
	{ max: 85,  label: "Zelotisk – missionerande, vill sprida tron",                   weight: 3.5,  clericWeight: 13 },
	{ max: 101, label: "Fanatisk – lever för sin gud, extremt hängiven",               weight: 0.5,  clericWeight: 3  }
];

function getFaithLevel(minFaith, forcedVal, profile = P) {
	if (forcedVal !== undefined && forcedVal !== null && forcedVal !== "" && forcedVal !== "X" && forcedVal !== "RANDOM") {
		const num = Number(forcedVal);
		if (!Number.isNaN(num) && FAITH_LEVELS[num]) return FAITH_LEVELS[num].label;
		const low = String(forcedVal).trim().toLowerCase();
		const byText = FAITH_LEVELS.find(f => f.label.toLowerCase() === low || f.label.toLowerCase().startsWith(low));
		if (byText) return byText.label;
	}
	const isDevoutClass = (minFaith || 0) >= CLERIC_MIN_FAITH;
	const meanShift = (profile && profile.faithMean != null) ? (profile.faithMean - 50) / 20 : 0;
	const eligible = FAITH_LEVELS.filter(f => (f.max - 1) >= (minFaith || 0));
	const weights = eligible.map(f => {
		const baseIdx = FAITH_LEVELS.indexOf(f);
		const baseW = isDevoutClass ? f.clericWeight : f.weight;
		if (baseW <= 0) return 0;
		// Skjut kurvan mjukt om en regionprofil har avvikande faithMean
		const factor = Math.exp(meanShift * (baseIdx - (isDevoutClass ? 4 : 2.6)) * 0.45);
		return baseW * factor;
	});
	const picked = weightedChoice(eligible, weights);
	return (picked || FAITH_LEVELS[3]).label;
}

// Tolkningar av läran (synkade med 02_Homebrew/02_Religion/Gudarna/ + Izgimmer)
const GOD_INTERPRETATIONS = {
	"Altumus": [
		{ name: "Tjänarna", short: "Den vårdande vägen — hjälper sjuka, födande och behövande som helig plikt." },
		{ name: "Livsnjutarna", short: "Den hedonistiska vägen — hedrar livets gåva genom fest, musik, skönhet och njutning." },
		{ name: "Balansens väktare", short: "Den naturliga ordningens väg — accepterar döden som naturlig avslutning och vårdar helheten." }
	],
	"Absuum": [
		{ name: "Upplysarna", short: "Ser det som sin plikt att sprida kunskap och bildning öppet till alla." },
		{ name: "Väktarna", short: "Anser att viss kunskap är för farlig och måste samlas in och låsas bort." },
		{ name: "Akademikerna", short: "Fördjupade i historia, ursprung och dolda mönster mellan dåtid och nutid." }
	],
	"Urila": [
		{ name: "Själavårdarna", short: "Ser Urila som barmhärtig psykopomp som skänker en värdig och fridfull övergång." },
		{ name: "Fatalisterna", short: "Accepterar dödens oundviklighet utan fruktan och lever pragmatiskt i nuet." },
		{ name: "Tröskelväktarna", short: "Hatar det onaturliga och vill utplåna odöda, nekromanti och konstgjord livsförlängning." },
		{ name: "Slaktarna", short: "Vördar Urila som yrkesgud för ett snabbt, värdigt slut utan onödigt lidande.", preferClasses: ["Fighter", "Commoner"] }
	],
	"Reluna": [
		{ name: "Fatalisterna", short: "Har kapitulerat inför ödets väv och ser mänskligt motstånd som högmod." },
		{ name: "Kronologerna", short: "Vakar över klockor, kalendrar och historiens exakta linjära dokumentation.", preferClasses: ["Wizard", "Cleric"] },
		{ name: "Sierskorna", short: "Läser tecken i stjärnor, vatten och vardagsmönster för att förbereda sig på det oundvikliga." },
		{ name: "Timglasen", short: "Hedrar tidens mognande och helande kraft genom extremt tålamod." }
	],
	"Valentyia": [
		{ name: "Romantikerna", short: "Vördar tvåsamhet, trohet och små vardagsgester som håller kärleken levande." },
		{ name: "Hedonisterna", short: "Ser passionen som en eld som måste levas ut i nuet, bortom lagar och konventioner." },
		{ name: "Platonikerna", short: "Hyllar obrottslig lojalitet, vapenbrödraskap och djupa vänskapsband.", preferClasses: ["Fighter", "Paladin", "Ranger"] },
		{ name: "Esteterna", short: "Kanaliserar starka känslor — glädje som hjärtesorg — i konst, dikt och skapande.", preferClasses: ["Bard", "Wizard"] }
	],
	"Catun": [
		{ name: "Tyrannerna", short: "Mäter styrka i dominans, territorium och förmågan att krossa rivaler." },
		{ name: "Stoikerna", short: "Ser självbehärskning och kontroll över egna svagheter och smärta som den sanna styrkan." },
		{ name: "Provokatörerna", short: "Utmanar ständigt andras ställning — den som inte kan försvara sin plats förtjänar den inte." }
	],
	"Zhok": [
		{ name: "Det yttre kaoset", short: "Vill bryta stagnerade lagar, skrån och maktstrukturer som stelnat till tyranni." },
		{ name: "Det inre kaoset", short: "Slutar planera, låter mynt och tärning avgöra och möter med- och motgång med kall jämvikt." }
	],
	"Vilfantur": [
		{ name: "Jägarna", short: "Accepterar sin roll i kretsloppet — dödar aldrig mer än nödvändigt och låter inget byte lida i onödan.", preferClasses: ["Ranger"] },
		{ name: "Bönderna", short: "Respekterar årstidernas hårdhet och accepterar både skörd och träda som naturlig gallring.", preferClasses: ["Commoner"] },
		{ name: "Skogvaktarna", short: "Ser städernas utbredning som ett sår och vakar över gränsen mellan bygd och vildmark.", preferClasses: ["Ranger", "Druid"] },
		{ name: "Balansens upprätthållare", short: "Ingriper endast när onaturliga krafter eller farsoter hotar kretsloppet.", preferClasses: ["Druid", "Cleric", "Wizard"] }
	],
	"Neral": [
		{ name: "Härdväktarna", short: "Vördar hemfrid, den lilla familjens trygghet och elden i härden." },
		{ name: "Dynasterna", short: "Sätter ätten, arvsrätten och förfädernas ära framför individens vilja.", preferSocial: ["Adlig"] },
		{ name: "Stamfäderna", short: "Ser hela klanen och släkten som ett enda blod där alla skyddar varandra." },
		{ name: "De Adopterade", short: "Skapar sin familj genom heliga blodseder bland kamrater, skrån eller krigsbröder.", preferClasses: ["Fighter", "Thief", "Bard"] }
	],
	"Bolestus": [
		{ name: "Pestläkarna", short: "Ser sjukdomar som en gudomlig arkitektur att dokumentera och studera kliniskt." },
		{ name: "Renhets-separatisterna", short: "Ser smitta som en gallringsprocess som rensar bort dödlig svaghet." },
		{ name: "Symbioterna", short: "Söker harmoni med smittor och parasiter snarare än att bekämpa dem." }
	],
	"Mercario": [
		{ name: "Köpmansgillets realister", short: "Vördar marknadsstabilitet, ärliga loggböcker och fungerande handelsvägar." },
		{ name: "Arbitragenärerna", short: "Ser handel som ett intellektuellt spel om prisskillnader och resursflöden." },
		{ name: "Kontraktsväktarna", short: "Håller det skrivna avtalet som heligt — att bryta ett kontrakt är att slita sönder världens väv." },
		{ name: "Spekulanterna", short: "Ser djärva investeringar och kalkylerad risk som den renaste formen av bön." }
	],
	"Zanatus": [
		{ name: "Pragmatikerna", short: "Sätter funktion, balans och tusenårig hållbarhet framför allt pynt." },
		{ name: "Geometrikerna", short: "Hör guden tala i exakta proportioner, symmetri och noggranna ritningar." },
		{ name: "Detaljistsmederna", short: "Hedrar guden genom dolda gravyrer och intrikat finish som knappt syns utifrån." },
		{ name: "Materialisterna", short: "Lyssnar på träets ådring och stenens sprickor istället för att tvinga råvaran." },
		{ name: "Lärlingarna", short: "Ser tålamodet och den utdragna övningen utan genvägar som den sanna bönen." }
	],
	"Forsetus": [
		{ name: "De Oförställda", short: "Ser rättvisa som en objektiv samhällsfunktion byggd på lag, domstol och transparens." },
		{ name: "Vågskålarna", short: "Söker medling, kompromiss och försoning utan onödig blodsutgjutelse." },
		{ name: "Vedergällarna", short: "Anser att individen själv måste skipa rättvisa när samhällets lagar sviker." }
	],
	"Khu'thal": [
		{ name: "Överlevarna", short: "Ser ständig vaksamhet och ärr från gamla kriser som en välsignad sköld mot döden." },
		{ name: "Frontlinjekrigarna", short: "Tämjer sin egen rädsla och projicerar taktisk skräck på fienden.", preferClasses: ["Fighter", "Paladin"] },
		{ name: "Adrenalinjägarna", short: "Söker gudens närvaro i ögonblick av reell livsfara och skärpt puls." },
		{ name: "Primitivisterna", short: "Lyssnar på kroppens smärta och rovdjursinstinkter som gudens direkta varningar.", preferClasses: ["Ranger", "Druid"] }
	],
	"Confana": [
		{ name: "De Härdade", short: "Bär sina fysiska och själsliga sår med stolthet och vägrar knäa för dem." },
		{ name: "De Sökande", short: "Tror att sann klarhet bara nås genom försakelse, prövning och att uthärda smärta." },
		{ name: "De Besatta", short: "Ser lidandet som en universell kraft som ger den som behärskar den makt över världen." }
	],
	"Inganna": [
		{ name: "Opportunisterna", short: "Ber om djupa skuggor och rätt svek i rätt stund för att klara sig undan." },
		{ name: "De Maskerade", short: "Anser att sanningen är ett fängelse och döljer alltid sitt verkliga jag bakom skiftande fasader." },
		{ name: "Strategerna", short: "Använder långsiktiga lögner och desinformation som kirurgiska precisionsvapen." }
	],
	"Sanoo": [
		{ name: "Gycklarna", short: "Använder humor, satir och spratt för att punktera makthavares högmod och hyckleri.", preferClasses: ["Bard", "Thief"] },
		{ name: "De Desperata", short: "Omfamnar det absurda och skruvade som en sköld mot en alltför tung verklighet." },
		{ name: "Gränsöverskridarna", short: "Bryter stagnerade tankemönster genom rituellt kaos, festivaler och kontrollerad galenskap." }
	],
	"Izgimmer": [
		{ name: "Gränssprängarna", short: "Ser magi som en konst utan tak — varje lag i verkligheten finns till för att övervinnas." },
		{ name: "Kodex-skrivarna", short: "Betraktar tillvaron som en levande text som kan studeras och skrivas om genom formler och vilja." },
		{ name: "Slöjans Tjänare", short: "Verklig makt verkar bakom kulisserna, via ombud och användbara verktyg snarare än öppna troner." }
	]
};

function pickGodInterpretation(godName, className, socialTier) {
	const list = GOD_INTERPRETATIONS[godName];
	if (!list || !list.length) return null;
	const weights = list.map(item => {
		let w = 1.0;
		if (item.preferClasses && item.preferClasses.includes(className)) w *= 2.4;
		if (item.preferSocial && item.preferSocial.includes(socialTier)) w *= 3.0;
		return w;
	});
	return weightedChoice(list, weights);
}

// BUG-7: Normaliserade gudsvikter (ingen avrundningsloop)
const GOD_WEIGHTS = {
	"Altumus": 80, "Urila": 80, "Absuum": 80, "Reluna": 80, "Valentyia": 80, "Catun": 80, "Zhok": 80,
	"Izgimmer": 5,
	"Forsetus": 39.5, "Inganna": 39.5, "Vilfantur": 39.5, "Bolestus": 39.5, "Sanoo": 39.5,
	"Mercario": 39.5, "Neral": 39.5, "Confana": 39.5, "Zanatus": 39.5, "Khu'thal": 39.5
};
function getGod(profile = P) {
	const wMap = (profile && profile.gods) ? Object.assign({}, GOD_WEIGHTS, profile.gods) : GOD_WEIGHTS;
	const names = Object.keys(wMap);
	return weightedChoice(names, names.map(n => wMap[n]));
}

// MAG-6: 100% synkad med Gods and Spheres.md (Valentyia.low, Inganna.groups utan Crossbows, Neral.high länk, Vilfantur träsköldar)
const GOD_DATA = {
	"Altumus": { title: "Liv", combat: "Medium", hd: "d8", spells: 87, major: ["Healing", "Protection", "Sun"], minor: ["Plant", "Creation", "Wards"],
		groups: [WPG_CMF, "Spears", "Hammers"], weapons: ["Short Bow", "Quarterstaff", "Sling", "Staff Sling", "Dagger"],
		armor: null, shields: null, turnMode: "Turn",
		high: ["[[Turning Undead]]"], medium: ["[[Laying On of Hands]]"], low: [] },
	"Urila": { title: "Död", combat: "Medium", hd: "d8", spells: 87, major: ["Necromantic", "Guardian", "Astral"], minor: ["Wards", "Time", "War"],
		groups: ["Daggers & Knives", "Short Swords"], weapons: ["Sickle", "Scythe", "Quarterstaff", "Sling", "Lasso"],
		armor: null, shields: null, turnMode: "Command",
		high: ["[[00_Rulebook/Player's Handbook/Chapter 9- Combat/Turning Undead/Evil Priests and Undead|Command Undead]]"],
		medium: ["[[Prophecy]] från level 8 (de dödas viskningar, bara passiv profetia)"], low: ["[[Soothing Word]] på döende och sörjande"] },
	"Reluna": { title: "Tid & Öde", combat: "Poor", hd: "d6", spells: 85, major: ["Time", "Divination", "Astral"], minor: ["Chaos", "Law", "Guardian"],
		groups: ["Daggers & Knives", WPG_CMF], weapons: ["Lasso", "Net", "Mancatcher"],
		armor: null, shields: null,
		high: [], medium: ["[[Prophecy]] (aktiv och passiv)"], low: [] },
	"Valentyia": { title: "Kärlek", combat: "Medium", hd: "d8", spells: 81, major: ["Charm", "Healing", "Thought"], minor: ["Protection", "Creation", "Astral", "Sun"],
		groups: ["Daggers & Knives", "Fencing Weapons", WPG_BOWS], weapons: ["Short Sword", "Sling", "Quarterstaff"],
		armor: null, shields: null,
		high: ["[[Charm, Fascination]] (icke-stridande, villiga måltavlor)"], medium: [],
		low: ["[[Gods, Abilities and Proficiencies]]", "[[Analysis, Detection, Identification|Analysis]] (kärlek och relationer)"] },
	"Absuum": { title: "Kunskap", combat: "Poor", hd: "d6", spells: 102, major: ["Divination", "Thought", "Numbers"], minor: ["Time", "Wards", "Charm"],
		groups: ["Daggers & Knives"], weapons: ["Quarterstaff", "Dart", "Sling"],
		armor: null, shields: null,
		high: [], medium: ["Language and Communication"], low: ["[[Analysis, Detection, Identification|Analysis]] (identifiera föremål och deras syfte, analysera skrifter och identifiera magi)"] },
	"Catun": { title: "Styrka", combat: "Good", hd: "d8", spells: 85, major: ["Combat", "War", "Guardian"], minor: ["Protection", "Healing"],
		groups: [WPG_APH, WPG_CMF, "Ancient Swords", "Medium Swords", "Large Swords", "Poleaxes", "Glaives", "Lances", WPG_BOWS, WPG_SPJ], weapons: ["Dagger"],
		armor: null, shields: null,
		high: [], medium: ["[[Incite Berserker Rage]]"], low: ["[[Low Immunities]] +2 mot fear"] },
	"Zhok": { title: "Kaos", combat: "Medium", hd: "d8", spells: 90, major: ["Chaos", "Weather", "Summoning"], minor: ["Elemental", "Time", "Charm"],
		groups: ["Clubs", "Chain & Rope", "Axes"], weapons: ["Dagger", "Javelin", "Sling", "Net", "Whip", "Bolas", "Cutlass"],
		armor: null, shields: null,
		high: [], medium: ["[[Defiance of Restriction or Obstacle]] (fasthållande attacker som lasso och nät)"], low: ["[[Low Immunities]] +2 mot Hold, Geas och Binding"] },
	"Vilfantur": { title: "Natur", combat: "Poor", hd: "d6", spells: 102, major: ["Animal", "Plant", "Weather"], minor: ["Elemental", "Healing", "Sun"],
		groups: ["Spears", "Clubs"], weapons: ["Knife", "Short Bow", "Sling"],
		armor: ["Padded armor", "Leather armor", "Cord armor", "Hide armor", "Wood/bone armor"], shields: WP_WOODEN_SHIELDS,
		high: ["[[Shapechanging]] (level 5, 3/dag)"], medium: ["[[Defiance of Restriction or Obstacle]] (växtlighet)", "Language and Communication (naturliga språk)"], low: ["[[Soothing Word]] (på naturliga djur)"] },
	"Neral": { title: "Familj", combat: "Medium", hd: "d8", spells: 82, major: ["Protection", "Creation", "Travelers"], minor: ["Healing", "Charm", "Wards"],
		groups: [WPG_CMF, "Hammers", "Spears"], weapons: ["Quarterstaff", "Hand Axe", "Sickle", "Sling", "Knife"],
		armor: null, shields: null, turnMode: "Turn",
		high: ["[[Turning Undead]]"], medium: ["[[Laying On of Hands]]"], low: ["[[Soothing Word]]", "Language and Communication"] },
	"Bolestus": { title: "Sjukdom", combat: "Medium", hd: "d8", spells: 85, major: ["Necromantic", "Healing"], minor: ["Weather", "Plant", "Time"],
		groups: [WPG_BOWS, "Daggers & Knives"], weapons: ["Blowgun", "Dart", "Scourge", "Sickle", "Scythe", "Whip", "Stinkpot", "Sling"],
		armor: null, shields: null,
		high: ["[[High Immunities]] (sjukdom)"], medium: ["[[Laying On of Hands]] (omvänd, skadar)"], low: ["[[Analysis, Detection, Identification|Analysis]] (sjukdom, stadium och prognos)"] },
	"Mercario": { title: "Handel", combat: "Medium", hd: "d8", spells: 84, major: ["Travelers", "Numbers", "Charm"], minor: ["Creation", "Wards", "Divination"],
		groups: ["Fencing Weapons", "Crossbows", "Daggers & Knives"], weapons: ["Short Sword", "Cutlass", "Quarterstaff", "Sling", "Dart"],
		armor: null, shields: null,
		high: ["[[Charm, Fascination]] (icke-stridande, förhandlingar)"], medium: [], low: ["[[Analysis, Detection, Identification|Analysis]] (värdera föremål)"] },
	"Zanatus": { title: "Hantverk", combat: "Medium", hd: "d8", spells: 93, major: ["Creation", "Elemental"], minor: ["Protection", "Wards"],
		groups: [WPG_APH, "Maces"], weapons: ["Morning Star", "Footman's Flail", "Sling", "Dagger"],
		armor: null, shields: null,
		high: [], medium: ["[[Medium Immunities]] (icke-magisk eld och hetta)"], low: ["[[Analysis, Detection, Identification|Analysis]] (material, hantverk och konstruktioner)"] },
	"Forsetus": { title: "Rättvisa", combat: "Good", hd: "d8", spells: 83, major: ["Law", "Guardian", "Divination"], minor: ["Combat", "Protection"],
		groups: ["Roman Swords", "Medium Swords", WPG_SPJ, "Lances", "Poleaxes", "Glaives", WPG_BOWS, "Crossbows", "Hammers", "Maces"], weapons: ["Mancatcher", "Net", "Lasso", "Dagger"],
		armor: null, shields: null,
		high: ["[[High Immunities]] (+4 på save mot charm)"], medium: [], low: ["[[Analysis, Detection, Identification|Analysis]] (upptäcka brutna eder)"] },
	"Khu'thal": { title: "Rädsla & Instinkt", combat: "Medium", hd: "d8", spells: 82, major: ["Combat", "Animal"], minor: ["Thought", "Charm", "Necromantic", "Chaos"],
		groups: ["Spears", "Daggers & Knives"], weapons: ["Cestus", "Club", "Hand Axe", "Net", "Bolas", "Sling", "Caltrop"],
		armor: null, shields: null,
		high: ["[[Inspire Fear]] (2/dag)"], medium: ["[[Medium Immunities]] (immun mot rädsla)"], low: ["[[Analysis, Detection, Identification|Analysis]] (upptäcka fara och bakhåll)"] },
	"Confana": { title: "Lidande & Hopplöshet", combat: "Medium", hd: "d8", spells: 88, major: ["Thought", "Necromantic"], minor: ["Chaos", "Weather", "Protection"],
		groups: ["Daggers & Knives", "Clubs"], weapons: ["Sling", "Whip", "Scourge", "Quarterstaff", "Sickle", "Dart", "Chain"],
		armor: null, shields: null,
		high: ["_Inspire Despair_ (-2 på alla saving throws och morale checks i rundor lika med castarens level, 2/dag, save v spell)"], medium: [], low: ["[[Analysis, Detection, Identification|Analysis]] (känna lidande)", "[[Low Immunities]] +2 mot Enchantment/Charm"] },
	"Inganna": { title: "Bedrägeri & Mörker", combat: "Medium", hd: "d8", spells: 94, major: ["Wards", "Divination"], minor: ["Charm", "Travelers", "Necromantic"],
		// Endast hand & light crossbow (ej Heavy Crossbow) enligt Gods and Spheres.md
		groups: ["Daggers & Knives", "Fencing Weapons"], weapons: ["Hand Crossbow", "Light Crossbow", "Dart", "Blowgun", "Short Sword", "Sling"],
		armor: { maxWt: 40 }, shields: null,
		high: ["[[Charm, Fascination]] (när hen ljuger)"], medium: ["[[Medium Immunities]] mot ESP, detect lie och know alignment"], low: [] },
	"Sanoo": { title: "Galenskap & Spratt", combat: "Medium", hd: "d8", spells: 85, major: ["Chaos", "Thought", "Charm"], minor: ["Numbers", "Travelers", "Divination"],
		groups: ["Clubs", "Daggers & Knives"], weapons: ["Hand Axe", "Javelin", "Sling", "Dart", "Net", "Bolas", "Whip", "Quarterstaff", "Belaying Pin", "Stinkpot", "Cutlass"],
		armor: null, shields: null,
		high: ["[[Shapechanging]] (till andra personer, bara när Sanoo anser det vara ett spratt, level 6)"], medium: [], low: ["[[Low Immunities]] +2 mot confusion och fear", "Language and Communication"] },
	"Izgimmer": { title: "Magi", combat: "Poor", hd: "d6", spells: 110, major: ["Divination", "Wards", "Protection"], minor: ["Numbers", "Creation", "Astral", "Time"],
		groups: ["Daggers & Knives"], weapons: ["Quarterstaff", "Dart", "Staff Sling"],
		armor: [], shields: [],
		high: ["Vid level 5 väljer prästen en magiskola och får tillgång till att lära sig Wizard-spells ur den"], medium: [], low: ["[[Analysis, Detection, Identification|Analysis]] (detect magic, 3/dag)"] }
};
const GOD_NAMES = Object.keys(GOD_DATA);

function godData(godName) { return GOD_DATA[godName] || null; }
function currentGod() { return godData(globalThis.__NPC_GOD); }
function godAllowsWeapon(godName, w) {
	const g = godData(godName);
	if (!g) return false;
	return g.weapons.includes(w.name) || g.groups.some(grp => w.tights.includes(grp) || w.broads.includes(grp));
}
function godArmorList(g) {
	if (!g || g.armor === null) return null;
	if (Array.isArray(g.armor)) return g.armor;
	if (g.armor.maxWt !== undefined) return WP_ARMOR.filter(a => a.wt <= g.armor.maxWt).map(a => a.name);
	return WP_ARMOR.map(a => a.name).filter(n => !(g.armor.except || []).includes(n));
}
function godShieldList(g) {
	const all = ["Buckler", "Small shield", "Medium shield", "Body shield"];
	if (!g || g.shields === null) return all;
	return g.shields;
}

// MAG-4: Filtrera supplement-begränsade spells (|elf, |ranger, |wild, |bard)
function spellAllowedFor(sp, className, race) {
	if (!sp.restrict) return true;
	if (sp.restrict === "elf") return race === "Elf";
	if (sp.restrict === "ranger") return className === "Ranger";
	if (sp.restrict === "bard") return className === "Bard";
	if (sp.restrict === "wild") return false;
	return true;
}

const PRIEST_SPELL_DIRS = spellTables.PRIEST_SPELL_DIRS;
const PRIEST_SPELL_ROWS = spellTables.PRIEST_SPELL_ROWS;
const PRIEST_SPELLS = PRIEST_SPELL_ROWS.map(r => {
	const f = r.split("|");
	return { name: f[0], level: Number(f[1]), spheres: f[2].split(";"), path: PRIEST_SPELL_DIRS[Number(f[3])] + "/" + f[0] + ".md", restrict: f[4] || "" };
});

const PRIEST_SLOTS = [null,
	[1,0,0,0,0,0,0],[2,0,0,0,0,0,0],[2,1,0,0,0,0,0],[3,2,0,0,0,0,0],[3,3,1,0,0,0,0],[3,3,2,0,0,0,0],[3,3,2,1,0,0,0],
	[3,3,3,2,0,0,0],[4,4,3,2,1,0,0],[4,4,3,3,2,0,0],[5,4,4,3,2,1,0],[6,5,5,3,2,2,0],[6,6,6,4,2,2,0],[6,6,6,5,3,2,1],
	[6,6,6,6,4,2,1],[7,7,7,6,4,3,1],[7,7,7,7,5,3,2],[8,8,8,8,6,4,2],[9,9,8,8,6,4,2],[9,9,9,8,7,5,2]
];
const WIS_BONUS_SPELLS = [[13,[1]],[14,[1]],[15,[2]],[16,[2]],[17,[3]],[18,[4]],[19,[1,3]],[20,[2,4]],[21,[3,5]],[22,[4,5]],[23,[1,6]],[24,[5,6]],[25,[6,7]]];
const DRUID_SPHERES = { major: ["Animal", "Elemental", "Healing", "Plant", "Weather"], minor: ["Divination"] };

function priestSlotsFor(lvl, wis) {
	const base = PRIEST_SLOTS[Math.max(1, Math.min(20, lvl))].slice();
	if (wis < 17) base[5] = 0;
	if (wis < 18) base[6] = 0;
	const slots = base.slice();
	WIS_BONUS_SPELLS.forEach(([score, lvls]) => {
		if (wis >= score) lvls.forEach(l => { if (base[l - 1] > 0) slots[l - 1]++; });
	});
	return slots;
}

function getPriestSpellFailurePct(wis) {
	const w = Number(wis) || 10;
	if (w >= 13) return 0;
	if (w === 12) return 5;
	if (w === 11) return 10;
	if (w === 10) return 15;
	if (w === 9)  return 20;
	return 25 + Math.max(0, 8 - w) * 5;
}

function sphereAccessWeight(major, minor, sp) {
	if (sp.spheres.includes("All")) return 2;
	if (sp.spheres.some(s => major.includes(s))) return 3;
	if (sp.level <= 3 && sp.spheres.some(s => minor.includes(s))) return 1;
	return 0;
}

function pickPriestSpells(godName, lvl, wis, className = "Cleric", race = "Human") {
	const g = godData(godName);
	if (!g || lvl < 1) return null;
	const slots = priestSlotsFor(lvl, wis);
	const result = [];
	for (let L = 1; L <= 7; L++) {
		const n = slots[L - 1];
		if (!n) continue;
		const pool = PRIEST_SPELLS.filter(sp => sp.level === L && spellAllowedFor(sp, className, race) && sphereAccessWeight(g.major, g.minor, sp) > 0);
		const weights = pool.map(sp => sphereAccessWeight(g.major, g.minor, sp));
		const allAvail = pool.slice().sort((a, b) => a.name.localeCompare(b.name));
		const chosen = [];
		for (let i = 0; i < n && pool.length; i++) chosen.push(pool[weightedIndex(weights)]);
		chosen.sort((a, b) => a.name.localeCompare(b.name));
		result.push({ level: L, slots: n, spells: chosen, all: allAvail });
	}
	return result;
}

// MAG-1: Full Druid Spellcasting (PHB Table 24 + Wis bonus + Wis 17/18 gate)
function pickDruidSpells(lvl, wis, race = "Human") {
	if (lvl < 1) return null;
	const slots = priestSlotsFor(lvl, wis);
	const result = [];
	for (let L = 1; L <= 7; L++) {
		const n = slots[L - 1];
		if (!n) continue;
		const pool = PRIEST_SPELLS.filter(sp => sp.level === L && spellAllowedFor(sp, "Druid", race) && sphereAccessWeight(DRUID_SPHERES.major, DRUID_SPHERES.minor, sp) > 0);
		const weights = pool.map(sp => sphereAccessWeight(DRUID_SPHERES.major, DRUID_SPHERES.minor, sp));
		const allAvail = pool.slice().sort((a, b) => a.name.localeCompare(b.name));
		const chosen = [];
		for (let i = 0; i < n && pool.length; i++) chosen.push(pool[weightedIndex(weights)]);
		chosen.sort((a, b) => a.name.localeCompare(b.name));
		result.push({ level: L, slots: n, spells: chosen, all: allAvail });
	}
	return result;
}

const ORD = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
function spellLink(sp) { return "[[" + sp.path.replace(/\.md$/, "") + "|" + sp.name + "]]"; }
function spellLinksCounted(arr) {
	const m = new Map();
	arr.forEach(sp => m.set(sp, (m.get(sp) || 0) + 1));
	return Array.from(m.entries()).map(([sp, c]) => spellLink(sp) + (c > 1 ? " ×" + c : "")).join(", ");
}

function buildGodCallout(godName, faithLabel, wizSchool, race, godInterp) {
	const g = godData(godName);
	if (!g) return [];
	const fmt = a => a.length ? a.join(", ") : "—";
	const actualCount = PRIEST_SPELLS.filter(sp => spellAllowedFor(sp, "Cleric", race) && sphereAccessWeight(g.major, g.minor, sp) > 0).length;
	const L = [
		">",
		">> [!god]- Gud: " + godName + " (" + g.title + ")",
		"> > * **Gudom:** " + godLink(godName) + " — *" + g.title + "*",
		...(godInterp ? ["> > * **Tolkning:** **" + godInterp.name + "** — " + godInterp.short] : []),
		"> > * **Tro:** " + faithLabel,
		"> > * **Spheres:** Major: " + g.major.join(", ") + " | Minor (spell level 1–3): " + g.minor.join(", ") + " | Totalt " + actualCount + " spells",
		"> > * **Combat Rating:** " + g.combat + " | **Hit Dice:** " + g.hd,
		"> > * **High Powers:** " + fmt(g.high),
		"> > * **Medium Powers:** " + fmt(g.medium),
		"> > * **Low Powers:** " + fmt(g.low)
	];
	if (wizSchool) L.push("> > * **Vald magiskola (level 5):** " + wizSchool + " – Wizard-spells ur denna skola kan läras");
	if (FAITH_LEVELS.findIndex(f => f.label === faithLabel) < 3) L.push("> > * *Svag tro – SL avgör om gudens krafter fungerar fullt ut.*");
	return L;
}

const PALADIN_SPHERES = ["Combat", "Divination", "Healing", "Protection"];
const RANGER_SPHERES  = ["Animal", "Plant"];
const PALADIN_SPELL_TABLE = [null, null, null, null, null, null, null, null,
	[1,1,0,0,0],[2,2,0,0,0],[3,2,1,0,0],[4,2,2,0,0],[5,2,2,1,0],[6,3,2,1,0],[7,3,2,1,1],[8,3,3,2,1],
	[9,3,3,3,1],[9,3,3,3,1],[9,3,3,3,2],[9,3,3,3,3]];
const RANGER_SPELL_TABLE = [null, null, null, null, null, null, null,
	[1,1,0,0],[2,2,0,0],[3,2,1,0],[4,2,2,0],[5,2,2,1],[6,3,2,1],[7,3,2,2],[8,3,3,2],[9,3,3,3],
	[9,3,3,3],[9,3,3,3],[9,3,3,3],[9,3,3,3]];

function pickSphereSpells(className, lvl, race) {
	const table = className === "Paladin" ? PALADIN_SPELL_TABLE : className === "Ranger" ? RANGER_SPELL_TABLE : null;
	const spheres = className === "Paladin" ? PALADIN_SPHERES : RANGER_SPHERES;
	const row = table && table[Math.max(1, Math.min(20, lvl)) - 1];
	if (!row) return null;
	const result = [];
	for (let L = 1; L < row.length; L++) {
		const n = row[L];
		if (!n) continue;
		const pool = PRIEST_SPELLS.filter(sp => sp.level === L && spellAllowedFor(sp, className, race) && sp.spheres.some(s => spheres.includes(s)));
		const allAvail = pool.slice().sort((a, b) => a.name.localeCompare(b.name));
		const chosen = [];
		for (let i = 0; i < n && pool.length; i++) chosen.push(pool[Math.floor(Math.random() * pool.length)]);
		chosen.sort((a, b) => a.name.localeCompare(b.name));
		result.push({ level: L, slots: n, spells: chosen, all: allAvail });
	}
	return { casterLevel: row[0], spheres, res: result };
}

function buildSpellCallout(godName, lvl, wis, custom, race = "Human") {
	const res = custom ? custom.res : pickPriestSpells(godName, lvl, wis, "Cleric", race);
	if (!res || !res.length) return [];
	const total = res.reduce((s, r) => s + r.slots, 0);
	const title = custom ? custom.label : "Priest Spells";
	const listTitle = (custom && custom.listLabel) ? custom.listLabel : "Alla spells guden ger tillgång till (memorerade i fet stil)";
	const L = [">", ">> [!spells]- " + title + " (" + total + " memorerade)"];
	if (custom && custom.note) L.push("> > * *" + custom.note + "*");
	// MAG-2: Visa Spell Failure % för Clerics och Druids med Wisdom 9–12
	if ((!custom || custom.showFailure) && wis > 0) {
		const failPct = getPriestSpellFailurePct(wis);
		if (failPct > 0) L.push("> > * **Spell Failure:** " + failPct + "% (Wisdom " + wis + ")");
	}
	res.forEach(r => L.push("> > * **" + ORD[r.level] + " (" + r.slots + "):** " + spellLinksCounted(r.spells)));
	L.push("> >");
	L.push("> >> [!spell-list]- " + listTitle);
	res.forEach(r => {
		const mem = new Set(r.spells.map(sp => sp.name));
		L.push("> > > * **" + ORD[r.level] + " (" + r.all.length + "):** " + r.all.map(sp => mem.has(sp.name) ? "**" + spellLink(sp) + "**" : spellLink(sp)).join(", "));
	});
	return L;
}

function buildSphereSpellCallout(className, lvl, race) {
	const d = pickSphereSpells(className, lvl, race);
	if (!d || !d.res.length) return [];
	return buildSpellCallout(null, lvl, 0, {
		res: d.res,
		label: className + " Spells (casting level " + d.casterLevel + ")",
		note: "Spheres: " + d.spheres.join(", ") + " – ingen Wisdom-bonus",
		listLabel: "Alla " + className + "-spells (memorerade i **fet stil**)",
		showFailure: false
	}, race);
}

function buildDruidSpellCallout(lvl, wis, race) {
	const res = pickDruidSpells(lvl, wis, race);
	if (!res || !res.length) return [];
	return buildSpellCallout(null, lvl, wis, {
		res,
		label: "Druid Spells",
		note: "Major: All, " + DRUID_SPHERES.major.join(", ") + " | Minor (1st–3rd): " + DRUID_SPHERES.minor.join(", "),
		listLabel: "Alla Druid-spells (memorerade i **fet stil**)",
		showFailure: true
	}, race);
}

// ===================== WIZARD, BARD & IZGIMMER SPELLS (MAG-3, MAG-4, MAG-5) =====================
const WIZ_SPECIALIST_CHANCE = 0.10;
const WIZ_ENCOUNTER_PCT = [null, 12, 10, 9, 8, 7, 6, 5, 4, 3];
const WIZ_AGE_MULT = { "young adult": 0.9, "adult": 1.0, "middle age": 1.1, "old": 1.25, "venerable": 1.35, "ancient": 1.4 };
const WIZ_NOBLE_MULT = 1.2;
const WIZ_LEVEL_STEP = 0.03;
const BARD_BOOK_MULT = 0.3;
const WIZ_START_SPELLS = [3, 3]; // Koibu 2.n: Read Magic + Detect Magic + 3 startspells

const WIZ_SPECIALISTS = {
	"Abjurer":     { school: "Abjuration",            races: ["human"],                    req: { Wisdom: 15, Intelligence: 9 },       opposed: ["Alteration", "Illusion/Phantasm"] },
	"Conjurer":    { school: "Conjuration/Summoning", races: ["human", "half-elf"],        req: { Constitution: 15, Intelligence: 9 }, opposed: ["Divination", "Invocation/Evocation"] },
	"Diviner":     { school: "Divination",            races: ["human", "half-elf", "elf"], req: { Wisdom: 16, Intelligence: 9 },       opposed: ["Conjuration/Summoning"] },
	"Enchanter":   { school: "Enchantment/Charm",     races: ["human", "half-elf", "elf"], req: { Charisma: 16, Intelligence: 9 },     opposed: ["Invocation/Evocation", "Necromancy"] },
	"Illusionist": { school: "Illusion/Phantasm",     races: ["human", "gnome"],           req: { Dexterity: 16, Intelligence: 9 },    opposed: ["Necromancy", "Invocation/Evocation", "Abjuration"] },
	"Invoker":     { school: "Invocation/Evocation",  races: ["human"],                    req: { Constitution: 16, Intelligence: 9 }, opposed: ["Enchantment/Charm", "Conjuration/Summoning"] },
	"Necromancer": { school: "Necromancy",            races: ["human"],                    req: { Wisdom: 16, Intelligence: 9 },       opposed: ["Illusion/Phantasm", "Enchantment/Charm"] },
	"Transmuter":  { school: "Alteration",            races: ["human", "half-elf"],        req: { Dexterity: 15, Intelligence: 9 },    opposed: ["Abjuration", "Necromancy"] }
};
const WIZ_MAGE_RACES = ["human", "elf", "half-elf"];

const WIZ_SLOTS = [null,
	[1,0,0,0,0,0,0,0,0],[2,0,0,0,0,0,0,0,0],[2,1,0,0,0,0,0,0,0],[3,2,0,0,0,0,0,0,0],[4,2,1,0,0,0,0,0,0],
	[4,2,2,0,0,0,0,0,0],[4,3,2,1,0,0,0,0,0],[4,3,3,2,0,0,0,0,0],[4,3,3,2,1,0,0,0,0],[4,4,3,2,2,0,0,0,0],
	[4,4,4,3,3,0,0,0,0],[4,4,4,4,4,1,0,0,0],[5,5,5,4,4,2,0,0,0],[5,5,5,4,4,2,1,0,0],[5,5,5,5,5,2,1,0,0],
	[5,5,5,5,5,3,2,1,0],[5,5,5,5,5,3,3,2,0],[5,5,5,5,5,3,3,2,1],[5,5,5,5,5,3,3,3,1],[5,5,5,5,5,4,3,3,2]
];
const BARD_SLOTS = [null,
	[0,0,0,0,0,0],[1,0,0,0,0,0],[2,0,0,0,0,0],[2,1,0,0,0,0],[3,1,0,0,0,0],[3,2,0,0,0,0],[3,2,1,0,0,0],
	[3,3,1,0,0,0],[3,3,2,0,0,0],[3,3,2,1,0,0],[3,3,3,1,0,0],[3,3,3,2,0,0],[3,3,3,2,1,0],[3,3,3,3,1,0],
	[3,3,3,3,2,0],[4,3,3,3,2,1],[4,4,3,3,3,1],[4,4,4,3,3,2],[4,4,4,4,3,2],[4,4,4,4,4,3]
];

const WIZ_SCHOOL_ALIAS = {
	"Abjuration": ["Abjuration"], "Alteration": ["Alteration"],
	"Conjuration": ["Conjuration/Summoning"], "Summoning": ["Conjuration/Summoning"], "Conjuration/Summoning": ["Conjuration/Summoning"],
	"Divination": ["Divination"],
	"Enchantment": ["Enchantment/Charm"], "Enchantment/Charm": ["Enchantment/Charm"],
	"Evocation": ["Invocation/Evocation"], "Invocation": ["Invocation/Evocation"], "Invocation/Evocation": ["Invocation/Evocation"],
	"Illusion": ["Illusion/Phantasm"], "Phantasm": ["Illusion/Phantasm"], "Illusion/Phantasm": ["Illusion/Phantasm"],
	"Necromancy": ["Necromancy"], "Necromancy/Alteration": ["Necromancy", "Alteration"], "Divination/Illusion": ["Divination", "Illusion/Phantasm"]
};
function wizCoreSchools(tags) {
	if (tags.includes("All Schools")) return { universal: true, schools: [] };
	const s = new Set();
	tags.forEach(t => (WIZ_SCHOOL_ALIAS[t] || []).forEach(x => s.add(x)));
	if (!s.size) s.add("Alteration");
	return { universal: false, schools: Array.from(s) };
}

const WIZ_SPELL_DIRS = spellTables.WIZ_SPELL_DIRS;
const WIZ_SPELL_ROWS = spellTables.WIZ_SPELL_ROWS;
const WIZARD_SPELLS = WIZ_SPELL_ROWS.map(r => {
	const f = r.split("|");
	const tags = f[2].split(";");
	const core = wizCoreSchools(tags);
	return {
		name: f[0], level: Number(f[1]), tags, universal: core.universal, schools: core.schools,
		path: WIZ_SPELL_DIRS[Number(f[3])] + "/" + f[0] + ".md", restrict: f[4] || ""
	};
});

function wizOwn(spec, sp) { return !!spec && !sp.universal && sp.schools.includes(spec.school); }
// MAG-5: Conjurer motsätter sig bara Greater Divination (level 5+); ALL Lesser Divination (level 1–4) är tillåten!
function wizOpposed(spec, sp) {
	if (!spec || sp.universal) return false;
	return sp.schools.some(s => spec.opposed.includes(s) && !(s === "Divination" && sp.level <= 4));
}
function wizShuffle(a) {
	const r = a.slice();
	for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = r[i]; r[i] = r[j]; r[j] = t; }
	return r;
}
function wizAgeMult(ageLabel) {
	const s = String(ageLabel || "").toLowerCase();
	const key = Object.keys(WIZ_AGE_MULT).find(k => s.startsWith(k));
	return key ? WIZ_AGE_MULT[key] : 1;
}
function wizMeets(req, stats) { return Object.entries(req).every(([k, v]) => Number(stats[k]) >= v); }
function wizRaceOk(race, specKey) {
	const r = String(race).toLowerCase();
	return specKey ? WIZ_SPECIALISTS[specKey].races.includes(r) : WIZ_MAGE_RACES.includes(r);
}

function pickWizardSpells(lvl, intScore, ageLabel, isNoble, specKey, slotsRow, className = "Wizard", race = "Human", onlySchool = null) {
	const spec = specKey ? WIZ_SPECIALISTS[specKey] : null;
	const ent = getStatEntry("Intelligence", intScore) || {};
	const maxSpellLvl = parseInt(ent.spellLevel, 10) || 0;
	const learnPct = Number(ent.chanceToLearn) || 0;
	const cap = ent.maxSpellsPerLevel === "All" ? Infinity : (Number(ent.maxSpellsPerLevel) || 0);
	if (maxSpellLvl <= 0 || cap <= 0) return [];
	const baseRow = slotsRow || WIZ_SLOTS[Math.max(1, Math.min(20, lvl))];
	const slots = baseRow.map((n, i) => (i + 1 > maxSpellLvl || n === 0) ? 0 : (spec ? n + 1 : n));
	const mult = wizAgeMult(ageLabel) * (isNoble ? WIZ_NOBLE_MULT : 1) * (1 + WIZ_LEVEL_STEP * (Math.max(1, lvl) - 1)) * (slotsRow ? BARD_BOOK_MULT : 1);
	const result = [];

	for (let L = 1; L <= 9; L++) {
		const n = slots[L - 1];
		if (!n) continue;
		const pool = WIZARD_SPELLS.filter(sp =>
			sp.level === L
			&& spellAllowedFor(sp, className, race)
			&& !wizOpposed(spec, sp)
			&& (!onlySchool || sp.universal || sp.schools.includes(onlySchool))
		);
		if (!pool.length) continue;
		const book = [];
		const add = sp => { if (!book.includes(sp) && book.length < cap) { book.push(sp); return true; } return false; };

		if (L === 1 && !slotsRow && !onlySchool) {
			// Koibu 2.n / PHB: Read Magic + Detect Magic + 3 startspells
			const rm = pool.find(sp => sp.name === "Read Magic");
			const dm = pool.find(sp => sp.name === "Detect Magic");
			if (rm) add(rm);
			if (dm) add(dm);
			const nStart = WIZ_START_SPELLS[0] + Math.floor(Math.random() * (WIZ_START_SPELLS[1] - WIZ_START_SPELLS[0] + 1));
			wizShuffle(pool.filter(sp => !book.includes(sp))).slice(0, nStart).forEach(sp => add(sp));
		}
		if (spec) {
			const own = pool.filter(sp => wizOwn(spec, sp) && !book.includes(sp));
			if (own.length) add(own[Math.floor(Math.random() * own.length)]);
		}
		const pEnc = Math.min(95, WIZ_ENCOUNTER_PCT[L] * mult) / 100;
		wizShuffle(pool).forEach(sp => {
			if (book.includes(sp) || Math.random() >= pEnc) return;
			let chance = learnPct;
			if (spec && !sp.universal) chance += wizOwn(spec, sp) ? 15 : -15;
			chance = Math.max(1, Math.min(100, chance));
			if (Math.floor(Math.random() * 100) + 1 <= chance) add(sp);
		});
		const rest = wizShuffle(pool.filter(sp => !book.includes(sp)));
		while (book.length < Math.min(n, cap) && rest.length) add(rest.pop());

		const mem = [];
		if (spec) {
			const ownBook = book.filter(sp => wizOwn(spec, sp));
			if (ownBook.length) mem.push(ownBook[Math.floor(Math.random() * ownBook.length)]);
		}
		const w = book.map(sp => wizOwn(spec, sp) ? 2 : 1);
		while (mem.length < n && book.length) mem.push(book[weightedIndex(w)]);
		const byName = (a, b) => a.name.localeCompare(b.name);
		result.push({ level: L, slots: n, book: book.slice().sort(byName), mem: mem.sort(byName) });
	}
	return result;
}

function buildWizardSpellCallout(res, specKey, label, extraNote = null) {
	if (!res || !res.length) return [];
	const spec = specKey ? WIZ_SPECIALISTS[specKey] : null;
	const memN = res.reduce((s, r) => s + r.mem.length, 0);
	const bookN = res.reduce((s, r) => s + r.book.length, 0);
	const L = [">", ">> [!spells]- " + (label || "Wizard Spells") + " (" + memN + " memorerade, " + bookN + " i spellbook)"];
	if (spec) {
		const oppText = spec.opposed.map(o => o === "Divination" ? "Greater Divination (lvl 5+)" : o).join(", ");
		L.push("> > * **Specialisering:** " + specKey + " (" + spec.school + ") | **Opposition:** " + oppText);
		L.push("> > * *+1 spell per spell level (egen skola), +15 % / −15 % på spell learning (egen / andra skolor), +1 på saves mot egen skolas spells från andra wizards, −1 för offer av hens egna.*");
	} else if (extraNote) {
		L.push("> > * *" + extraNote + "*");
	} else if (!label) {
		L.push("> > * **Specialisering:** Mage (ingen)");
	}
	res.forEach(r => L.push("> > * **" + ORD[r.level] + " (" + r.mem.length + "):** " + spellLinksCounted(r.mem)));
	L.push("> >");
	L.push("> >> [!spell-list]- Spellbook (memorerade i fet stil)");
	res.forEach(r => {
		const m = new Set(r.mem.map(sp => sp.name));
		L.push("> > > * **" + ORD[r.level] + " (" + r.book.length + "):** " + r.book.map(sp => m.has(sp.name) ? "**" + spellLink(sp) + "**" : spellLink(sp)).join(", "));
	});
	return L;
}

// ===================== RACIAL & CLASS SPECIAL ABILITIES (CORE-6, CORE-12) & TURN UNDEAD (TURN-1) =====================
const RANGER_SPECIES_ENEMIES = [
	"Orcher", "Vättar (Goblins)", "Kobolder", "Gnoll", "Hobgoblins", "Troll", "Jättar",
	"Ogres", "Lizard Men", "Odygdiga odöda (Ghoul/Skeleton)", "Vargar & Worgs", "Jättespindlar", "Harpies", "Banditer (Människor)"
];

function buildTraitsCallout(race, className, lvl, charStats, conSaveBonus, speciesEnemy) {
	const racial = [];
	const cls = [];

	// CORE-6: Racial traits + 2.n Low-Light Vision + PHB Table 9
	if (race === "Dwarf") {
		racial.push("**Low-Light Vision (2.n Infravision):** 60' i svagt ljus");
		if (conSaveBonus > 0) racial.push("**Motståndskraft (Con " + charStats.Constitution + "):** +" + conSaveBonus + " på saves mot Rod/Staff/Wand, Spell och Poison *(inräknat i saves)*");
		racial.push("**Magiska föremål:** 20% risk för felfunktion på magiska föremål som inte är specifika för klassen (ej vapen/rustning/sköld)");
		racial.push("**Strid:** +1 på attack mot orcher, halv-orcher, goblins och hobgoblins; −4 på attackslag från ogres, troll, jättar och titaner");
		racial.push("**Underjordssinne:** Upptäcker lutning (1–5/d6), nya tunnlar (1–5/d6), skjutväggar (1–4/d6), stenfällor (1–3/d6), djup (1–3/d6)");
	} else if (race === "Elf") {
		racial.push("**Low-Light Vision (2.n Infravision):** 60' i svagt ljus");
		racial.push("**Resistens:** 90% motståndskraft mot *Sleep* och *Charm*-magi");
		racial.push("**Vapenträning:** +1 på attack med bågar (ej armborst) samt långsvärd och kortsvärd");
		racial.push("**Lönndörrar:** Upptäcker dolda dörrar vid passage (1 på d6), aktiv sökning (1–2/d6), dolda portaler (1–3/d6)");
		racial.push("**Tyst färd:** Ger motståndare −4 på surprise-slag ensam eller med andra alver/halflings i icke-metallrustning");
	} else if (race === "Gnome") {
		racial.push("**Low-Light Vision (2.n Infravision):** 60' i svagt ljus");
		if (conSaveBonus > 0) racial.push("**Motståndskraft (Con " + charStats.Constitution + "):** +" + conSaveBonus + " på saves mot Rod/Staff/Wand och Spell *(inräknat i saves)*");
		racial.push("**Magiska föremål:** 20% risk för felfunktion (ej vapen, rustning, sköld eller illusionsföremål)");
		racial.push("**Strid:** +1 på attack mot kobolder och goblins; −4 på attackslag från gnolls, bugbears, ogres, troll och jättar");
		racial.push("**Underjordssinne:** Upptäcker lutning (1–5/d6), osäkra väggar/tak (1–7/d10), djup (1–4/d6) och väderstreck under jord (1–3/d6)");
	} else if (race === "Half-elf") {
		racial.push("**Low-Light Vision (2.n Infravision):** 60' i svagt ljus");
		racial.push("**Resistens:** 30% motståndskraft mot *Sleep* och *Charm*-magi");
		racial.push("**Lönndörrar:** Upptäcker dolda dörrar vid passage (1/d6), aktiv sökning (1–2/d6), dolda portaler (1–3/d6)");
	} else if (race === "Halfling") {
		racial.push("**Low-Light Vision (2.n Infravision):** 30' i svagt ljus *(stout-linje / valfritt)*");
		if (conSaveBonus > 0) racial.push("**Motståndskraft (Con " + charStats.Constitution + "):** +" + conSaveBonus + " på saves mot Rod/Staff/Wand, Spell och Poison *(inräknat i saves)*");
		racial.push("**Skytte:** +1 på attack med slunga och kastvapen");
		racial.push("**Tyst färd:** Ger motståndare −4 på surprise-slag i icke-metallrustning (ensam eller med alver/halflings)");
	}

	// CORE-12: Class Special Abilities
	if (className === "Paladin") {
		cls.push("**Heligt skydd:** +2 på alla saving throws *(inräknat i saves)*; helt immun mot alla sjukdomar");
		cls.push("**Detect Evil:** Upp till 60' vid koncentration, fritt antal gånger/dag");
		cls.push("**Lay on Hands:** Helar **" + (lvl * 2) + " HP** (1/dag)");
		const cureWk = Math.min(4, Math.floor((lvl - 1) / 5) + 1);
		cls.push("**Cure Disease:** " + cureWk + "/vecka (beröring)");
		cls.push("**Aura of Protection:** Kontinuerlig *Protection from Evil, 10' Radius* (−1 på attack från onda/frammanade varelser)");
		if (lvl >= 3) cls.push("**Turn Undead:** Kan vända odöda som en Cleric av level **" + (lvl - 2) + "** *(se tabell nedan)*");
		if (lvl >= 4) cls.push("**War Horse:** Kan kalla sin heliga stridshäst");
	} else if (className === "Druid") {
		cls.push("**Elementskydd:** +2 på saving throws mot eld och elektricitet");
		const bonusLangs = Math.floor(lvl / 3);
		cls.push("**Druidiska:** Talar det hemliga språket *Druidic* (gratis)" + (bonusLangs > 0 ? " + **" + bonusLangs + "** extra skogsspråk (t.ex. Dryad, Treant, Centaur, Sprite)" : ""));
		if (lvl >= 3) cls.push("**Naturkännedom (lvl 3+):** Identifierar växter, djur och rent vatten; rör sig obehindrat genom snår utan att lämna spår (*Pass Without Trace*)");
		if (lvl >= 7) cls.push("**Skogsväsensskydd & Hamnskifte (lvl 7+):** Immun mot *Charm* från skogsväsen; **Shapechange** till reptil, fågel eller däggdjur **3/dag** (helar 10–60% av skada vid varje formbyte)");
	} else if (className === "Ranger") {
		cls.push("**Two-Weapon Fighting & Ambidexterity (2.n):** Automatiskt ambidextrös; strider med två vapen utan attackstraff i studded leather eller lättare");
		cls.push("**Tracking (gratis):** Automatisk *Tracking*-proficiency med +" + Math.floor(lvl / 3) + " nivåbonus");
		cls.push("**Species Enemy:** **" + speciesEnemy + "** (+4 på attackslag mot dessa; −4 på reaktionsslag med dem)");
		cls.push("**Animal Empathy:** Kan lugna och påverka tama och vilda djur (−" + Math.floor(lvl / 3) + " på djurets save vs Rod)");
	} else if (className === "Thief") {
		const bsMult = lvl >= 13 ? 5 : lvl >= 9 ? 4 : lvl >= 5 ? 3 : 2;
		cls.push("**Backstab (Table 30):** +4 på attack bakifrån för **×" + bsMult + "** skada");
		cls.push("**Thieves' Cant:** Kan tjuvarnas hemliga jargong och märken");
		if (lvl >= 10) cls.push("**Magiska skriftrullar (lvl 10+):** Kan läsa Wizard- och Priest-scrolls (25% risk för feltolkning)");
	} else if (className === "Bard") {
		cls.push("**Legend Lore:** **" + Math.min(95, lvl * 5) + "%** chans att känna till magiska föremåls historia och funktion");
		cls.push("**Influence Reactions:** Musik/tal kan skifta publikens reaktion med ett steg (save vs Paralyzation motstår)");
		cls.push("**Inspire Allies:** +1 på attackslag, +1 på saving throws eller +2 på morale efter 3 rundors sång (varar " + lvl + " rundor)");
		cls.push("**Countersong:** Kan motverka sång- och ljudbaserade effekter (save vs Spell)");
		if (lvl >= 10) cls.push("**Skriftliga magiska föremål (lvl 10+):** Kan använda magiska böcker, skriftrullar och symboler (15% misslyckanderisk)");
	} else if (className === "Fighter") {
		cls.push("**Vapenmästerskap (PO:C&T):** Kan specialisera sig i ett vapen" + (lvl >= 9 ? " (upp till Grand Mastery)" : lvl >= 6 ? " (upp till High Mastery)" : lvl >= 5 ? " (upp till Mastery)" : ""));
	}

	if (!racial.length && !cls.length) return [];
	const L = [">", ">> [!abilities]- Ras- & Klassförmågor"];
	if (racial.length) {
		L.push("> > **Rasförmågor (" + race + "):**");
		racial.forEach(x => L.push("> > * " + x));
	}
	if (cls.length) {
		if (racial.length) L.push("> >");
		L.push("> > **Klassförmågor (" + className + "):**");
		cls.forEach(x => L.push("> > * " + x));
	}
	return L;
}

// TURN-1: PHB Table 61 Turn / Command Undead
function buildTurnUndeadCallout(className, myGod, lvl) {
	let mode = null, effLvl = 0;
	if (className === "Cleric" && GOD_DATA[myGod] && GOD_DATA[myGod].turnMode) {
		mode = GOD_DATA[myGod].turnMode; // "Turn" eller "Command"
		effLvl = lvl;
	} else if (className === "Paladin" && lvl >= 3) {
		mode = "Turn";
		effLvl = lvl - 2;
	}
	if (!mode || effLvl < 1 || !Array.isArray(TURN_UNDEAD_TABLE)) return [];
	const row = TURN_UNDEAD_TABLE.find(r => effLvl >= r.minLvl && effLvl <= r.maxLvl) || TURN_UNDEAD_TABLE[TURN_UNDEAD_TABLE.length - 1];
	const t = row.targets;
	const cols = ["Skeleton", "Zombie", "Ghoul", "Shadow", "Wight", "Ghast", "Wraith", "Mummy", "Spectre", "Vampire", "Ghost", "Lich", "Special"];
	const title = (mode === "Command" ? "Command Undead" : "Turn Undead") + " (effektiv nivå " + effLvl + ")";
	return [
		">",
		">> [!abilities]- " + title,
		"> > | " + cols.join(" | ") + " |",
		"> > | " + cols.map(() => ":---:").join(" | ") + " |",
		"> > | " + cols.map(k => t[k] || "—").join(" | ") + " |",
		"> > * *d20 ≥ målvärde | **T** = automatiskt " + (mode === "Command" ? "kontrollerad" : "vänd") + " | **D** = " + (mode === "Command" ? "automatiskt kontrollerad (2d4)" : "förintad") + " | **D*** = extra mäktig effekt*"
	];
}

// ===================== USER PROMPT MODAL (SINGLE WINDOW, 3 TABS) =====================
const isOverride = v => v !== undefined && v !== null && v !== "" && v !== "RANDOM" && v !== "X";

const modalOptions = {
	races: Object.keys(ageTable),
	classes: ["Commoner", "Fighter", "Paladin", "Ranger", "Cleric", "Druid", "Wizard", "Thief", "Bard"],
	wizardSchools: ["Mage", ...Object.keys(WIZ_SPECIALISTS)],
	gods: GOD_NAMES.map(n => ({ id: n, label: n + " – " + GOD_DATA[n].title })),
	faithLevels: FAITH_LEVELS.map((f, i) => ({ id: String(i), label: f.label })),
	ageCategories: [
		{ id: "Young Adult", label: "Ung vuxen" },
		{ id: "Adult",       label: "Vuxen" },
		{ id: "Middle Age",  label: "Medelålders" },
		{ id: "Old",         label: "Gammal" },
		{ id: "Venerable",   label: "Vördnadsvärd" },
		{ id: "Ancient",     label: "Uråldrig" }
	],
	socialTiers: SOCIAL_TIERS || ["Utblottad", "Fattig", "Medelklass", "Välbärgad", "Adlig"],
	occupations: OCCUPATION_LIST || [],
	hairColors: HAIR_COLORS || [],
	hairStylesMan: HAIR_STYLES_MAN || [],
	hairStylesWoman: HAIR_STYLES_WOMAN || [],
	facialHairStyles: FACIAL_HAIR_STYLES || [],
	eyeColors: EYE_COLORS || [],
	sexualities: [
		{ id: "Heterosexuell", label: "Heterosexuell" },
		{ id: "Bisexuell",     label: "Bisexuell" },
		{ id: "Homosexuell",   label: "Homosexuell" }
	],
	alignments: ALIGNMENT_LIST || [],
	morals: MORAL_LIST || [],
	temperaments: TEMPERAMENT_LIST || [],
	socialStyles: SOCIAL_STYLE_LIST || []
};

const cfg = (tp.user && tp.user.__NPC_PRESET_CONFIG)
	? tp.user.__NPC_PRESET_CONFIG
	: (npcModalApi ? await npcModalApi.openNpcModal(tp, app, modalOptions) : null);
if (!cfg) return "";

const classVal      = isOverride(cfg.className) ? cfg.className : "X";
const classIsRandom = (classVal === "X");
const schoolVal     = isOverride(cfg.wizSchool) ? cfg.wizSchool : "X";
const levelVal      = isOverride(cfg.level) ? String(cfg.level) : "X";
const levelIsRandom = (levelVal === "X");
const raceVal       = isOverride(cfg.race) ? cfg.race : "X";
const raceIsRandom  = (raceVal === "X");
const ageVal        = isOverride(cfg.ageCategory) ? cfg.ageCategory : "X";
const genderVal     = isOverride(cfg.gender) ? cfg.gender : "X";
const godVal        = isOverride(cfg.god) ? cfg.god : "X";
const faithVal      = isOverride(cfg.faith) ? cfg.faith : "X";
const customName    = (cfg.customName && String(cfg.customName).trim()) ? String(cfg.customName).trim() : "";

statMethod = isOverride(cfg.statMethod)
	? String(cfg.statMethod).toLowerCase()
	: (Math.random() < 0.5 ? "3d6" : "4d6");

// Manuella stat-overrides (Tab 1: valfria låsta grundvärden 3–18)
const lockedStats = {};
if (cfg.statOverrides && typeof cfg.statOverrides === "object") {
	for (const k of STAT_KEYS) {
		const raw = cfg.statOverrides[k];
		if (raw !== undefined && raw !== null && raw !== "") {
			if (k === "Strength" && /^18\/\d{2}$/.test(String(raw).trim())) {
				lockedStats[k] = String(raw).trim();
			} else {
				const n = Number(raw);
				if (!Number.isNaN(n) && n >= 1 && n <= 25) lockedStats[k] = Math.round(n);
			}
		}
	}
}

// ===================== STEP 1: RESOLVE GENDER, RACE, CLASS, LEVEL & WIZARD SPEC (CORE-13) =====================
const gender = (genderVal === "X") ? aPick(["Man", "Woman"]) : (/^woman|kvinna/i.test(genderVal) ? "Woman" : "Man");
let race = raceIsRandom ? pickRace(P) : canonicalRace(raceVal);
let className = classIsRandom ? "X" : classVal;
let lvl = levelIsRandom ? null : Number(levelVal);

if (className === "Commoner") lvl = 0;
if (lvl === 0) className = "Commoner";

// Stat-pool rullas nu (innan slumpad klass väljs)
let statPool = rollStatPool();
let charStats = null;
let wizSpec = null;

// CORE-13: Respektera ras/klass-gränser och DMG Table 7 level-gränser vid SLUMP, men BEVARA manuella kombon!
if (className === "X") {
	let validClasses = Object.keys(P.classes).filter(c => {
		if (!isRaceClassCompatible(race, c)) return false;
		if (!levelIsRandom && lvl > getRacialLevelLimit(race, c)) return false;
		return poolMeetsReqs(statPool, c, race, null, true);
	});
	if (!validClasses.length && !levelIsRandom) {
		validClasses = Object.keys(P.classes).filter(c => isRaceClassCompatible(race, c) && lvl <= getRacialLevelLimit(race, c));
	}
	className = validClasses.length ? pickClass(validClasses, P) : "Commoner";
	if (className === "Commoner") lvl = 0;
} else if (raceIsRandom) {
	const fitsRaceAndLvl = r => isRaceClassCompatible(r, className) && (levelIsRandom || lvl <= getRacialLevelLimit(r, className));
	if (!fitsRaceAndLvl(race)) {
		let okRaces = Object.keys(RACE_RESTRICTIONS).filter(fitsRaceAndLvl);
		if (!okRaces.length) okRaces = Object.keys(RACE_RESTRICTIONS).filter(r => isRaceClassCompatible(r, className));
		race = okRaces.length ? aPick(okRaces) : "Human";
	}
}

if (lvl === null) {
	const rLimit = getRacialLevelLimit(race, className);
	lvl = pickLevel(className, rLimit);
}
if (className === "Commoner") lvl = 0;

// Wizard-specialisering (CORE-13: Gnome blir Illusionist vid slump; manuell Gnome+Mage tillåts om användaren valde Mage!)
const isWizard = (className === "Wizard");
const manualIllegalCombo = (!classIsRandom && !raceIsRandom && !isRaceClassCompatible(race, className))
	|| (isWizard && schoolVal !== "X" && !raceIsRandom && !wizRaceOk(race, schoolVal === "Mage" ? null : schoolVal));

if (isWizard) {
	const raceLc = race.toLowerCase();
	if (schoolVal === "Mage") {
		wizSpec = null;
	} else if (schoolVal !== "X" && WIZ_SPECIALISTS[schoolVal]) {
		wizSpec = schoolVal;
	} else if (raceLc === "gnome") {
		wizSpec = "Illusionist";
	} else if (Math.random() < WIZ_SPECIALIST_CHANCE) {
		const byRace = Object.keys(WIZ_SPECIALISTS).filter(k => wizRaceOk(race, k));
		wizSpec = byRace.length ? aPick(byRace) : null;
	}
	if (raceIsRandom && !wizRaceOk(race, wizSpec)) {
		const okRaces = (wizSpec ? WIZ_SPECIALISTS[wizSpec].races : WIZ_MAGE_RACES)
			.map(r => canonicalRace(r))
			.filter(r => levelIsRandom || lvl <= getRacialLevelLimit(r, "Wizard"));
		if (okRaces.length) {
			race = aPick(okRaces);
			if (levelIsRandom) lvl = Math.min(lvl, getRacialLevelLimit(race, "Wizard"));
		}
	}
}

// ===================== STEP 2: BIOLOGY, AGE & EXACT KOIBU 2.n STATS =====================
const height = rollHeight(race, gender);
const weight = rollWeight(race, gender);
const ageEntry = getAgeEntry(race, ageVal);
const age = ageEntry.label;
const ageSv = ageEntry.sv;
const ageYears = rollAgeInYears(age);
let ageTier = getAgeTier(null, age);
if (ageTier === "early_middle" && ageYears != null) {
	const mRange = String(age).match(/\((\d+)\s*[–-]\s*(\d+)\)/);
	if (mRange) {
		const mid = (parseInt(mRange[1], 10) + parseInt(mRange[2], 10)) / 2;
		if (ageYears > mid) ageTier = "late_middle";
	}
}
const currentYear = await readCurrentYear();
const birthYear = (currentYear != null && ageYears != null) ? (currentYear - ageYears) : null;

// 2a. Rulla/placera stats med PHB Table 7 rasgränser + klasskrav + specialistkrav + ev. manuella statOverrides
const enforceRacialLimits = !manualIllegalCombo;
const extraReq = (isWizard && wizSpec) ? WIZ_SPECIALISTS[wizSpec].req : null;
if (!classIsRandom || extraReq) {
	let attempts = 0;
	while (!poolMeetsReqs(statPool, className, race, extraReq, enforceRacialLimits) && attempts++ < 200) {
		statPool = rollStatPool();
	}
}
charStats = arrangeStats(statPool, className, lvl, extraReq, race, enforceRacialLimits);
for (const [k, v] of Object.entries(lockedStats)) charStats[k] = v;

// 2b. Applicera Koibu D&D 2.n Aging FÖRE rasmodifikationer (flexibel fördelning inom Table 7-gränserna; låsta stats orörda)
const agingResult = applyKoibuAging(charStats, race, className, extraReq, ageEntry.agingTier, enforceRacialLimits, lockedStats);

// 2c. Applicera PHB Table 8 rasmodifikationer EFTER gränser & åldrande (kan nå 19 / 2; låsta stats orörda)
applyRacialAdjustments(charStats, race, lockedStats);

// 2d. CORE-3: Exceptional Strength (18/01–18/00) för Warriors (ej Halfling) om STR === 18
applyExceptionalStrength(charStats, className, race);

// ===================== STEP 3: NOBILITY, GOD, FAITH, HANDEDNESS & BACKGROUND =====================
const isCleric = (className === "Cleric");
const isPaladin = (className === "Paladin");
const myGod = (godVal !== "X" && GOD_DATA[godVal]) ? godVal : getGod(P);
globalThis.__NPC_GOD = isCleric ? myGod : null;
globalThis.__NPC_CLASS = className;
const godInfo = isCleric ? GOD_DATA[myGod] : null;
const myFaith = getFaithLevel((isCleric || isPaladin) && faithVal === "X" ? CLERIC_MIN_FAITH : 0, faithVal, P);
const myFaithIdx = FAITH_LEVELS.findIndex(f => f.label === myFaith);

const socialTierOverride = isOverride(cfg.socialTier) ? cfg.socialTier : null;
const isNoble = socialTierOverride
	? (socialTierOverride === "Adlig")
	: (Math.random() < 0.1);

const BARD_ARMOR_CHANCE = 0.5;
globalThis.__BARD_ARMORED = (className === "Bard" && lvl >= 2 && Math.random() < BARD_ARMOR_CHANCE);

// 2N-2: Rangers är automatiskt ambidextrösa (men manuellt val i modalen respekteras!)
let handedness = isOverride(cfg.handedness)
	? cfg.handedness
	: ((className === "Ranger") ? "Ambidextrös" : pickHandedness());
let ambidextrous = (handedness === "Ambidextrös");
const hotness = isOverride(cfg.hotness) ? Number(cfg.hotness) : pickHotness();
const sexualityMap = { heterosexual: "Heterosexuell", bisexual: "Bisexuell", homosexual: "Homosexuell" };
const sexuality = isOverride(cfg.sexuality)
	? (sexualityMap[String(cfg.sexuality).toLowerCase()] || cfg.sexuality)
	: pickSexuality();

// Point 4: Generera bakgrund FÖRE NWP (hedrar socialTier, occupationId och spiceMode från modalen!)
const background = generateBackground({
	race, className, level: lvl, ageTier, gender, isNoble,
	socialTier: socialTierOverride,
	occupationId: isOverride(cfg.occupationId) ? cfg.occupationId : null,
	spiceMode: cfg.spiceMode || "auto",
	stats: charStats, myGod, myFaith, profile: P
});
const godInterpretation = (isCleric || isPaladin || myFaithIdx >= 3)
	? pickGodInterpretation(myGod, className, background.socialTier)
	: null;

// ===================== STEP 4: PROFICIENCIES & GEAR (HOISTED BEFORE THIEF SKILLS!) =====================
globalThis.__WP_SIZES = await loadWeaponSizes();
await restrictWeaponsToTable6();

const nwpResult = pickNonweaponProficiencies(className, lvl, charStats, race, background, P);
const wpResult  = pickWeaponProficiencies(className, lvl, race, charStats, background.isNoble, ambidextrous, background, P);
if (wpResult.st.ambiSlot && !ambidextrous && !isOverride(cfg.handedness)) {
	ambidextrous = true;
	handedness = "Ambidextrös (tränad)";
}

// ===================== STEP 5: HIT POINTS, SAVING THROWS & THIEF/BARD/RANGER SKILLS =====================
const classGroup = getClassGroup(className);
const saves = getSavingThrows(classGroup, lvl);
const conSaveBonus = getRacialConSaveBonus(race, charStats.Constitution);
const saveNotes = [];

// CORE-12: Paladin +2 på alla saving throws
if (className === "Paladin") {
	["paralyzation", "rod", "petrification", "breath", "spell"].forEach(k => { saves[k] = Math.max(2, saves[k] - 2); });
	saveNotes.push("Inkluderar Paladins +2 på alla saving throws.");
}
// CORE-6: Dwarf/Gnome/Halfling PHB Table 9 Con-bonus på Rod/Staff/Wand & Spell (+ Poison för Dwarf/Halfling)
if (conSaveBonus > 0) {
	saves.rod = Math.max(2, saves.rod - conSaveBonus);
	saves.spell = Math.max(2, saves.spell - conSaveBonus);
	if (race === "Gnome") {
		saveNotes.push("Inkluderar Gnomes Con-bonus (+" + conSaveBonus + ") på Rod/Staff/Wand och Spell.");
	} else {
		saveNotes.push("Inkluderar " + race + "s Con-bonus (+" + conSaveBonus + ") på Rod/Staff/Wand och Spell (gäller även +" + conSaveBonus + " mot Poison).");
	}
}
if (className === "Druid") saveNotes.push("+2 på saving throws mot eld och elektricitet.");

let progress = getProgressionData(className, lvl);
if (godInfo && progress) {
	// BUG-1 FIX: Good = Warrior, Medium = Priest, Poor = Wizard!
	const crGroup = { Good: "Warrior", Medium: "Priest", Poor: "Wizard" }[godInfo.combat] || "Priest";
	const alt = PROGRESSION_DATA[crGroup].find(p => p.level === lvl);
	progress = Object.assign({}, progress, { hitDiceType: godInfo.hd, attackBonus: alt ? alt.attackBonus : progress.attackBonus });
}

const _conEnt = getStatEntry("Constitution", charStats.Constitution) || {};
const conHpMod = (lvl === 0 || className === "Commoner") ? 0
	: (classGroup === "Warrior" && _conEnt.warriorHpBonus !== undefined) ? _conEnt.warriorHpBonus
	: (_conEnt.hitPointAdjustment || 0);
const totalHp = calculateHitPoints(progress.hitDice, progress.hitDiceType, conHpMod, className);

// THIEF-1..6: Körs EFTER wpResult så rustning (PHB Table 29) är känd!
const tSkillData = calculateThiefSkills(className, lvl, race, charStats.Dexterity, wpResult.armor);

// ===================== STEP 6: PERSONALITY & ALIGNMENT SYNC =====================
const personality = buildPersonalityProfile({
	stats: charStats, className, wizSpec, lvl, race, gender, age, ageTier,
	isNoble: background.isNoble, socialTier: background.socialTier,
	myGod, myFaith, godInterpretation, nwps: nwpResult.names,
	alignment: isOverride(cfg.alignment) ? cfg.alignment : null,
	moralId: isOverride(cfg.moralId) ? cfg.moralId : null,
	temperamentId: isOverride(cfg.temperamentId) ? cfg.temperamentId : null,
	socialStyleId: isOverride(cfg.socialStyleId) ? cfg.socialStyleId : null,
	secretMode: cfg.secretMode || "auto",
	profile: P
});
// Synka alignment till bakgrundens DMG Table 71 Morale
applyAlignmentToBackground(background, personality.alignment);

// ===================== STEP 7: APPEARANCE & NAMING =====================
const charHairColor  = isOverride(cfg.hairColor)  ? cfg.hairColor  : pickHairColor(race, ageTier, P);
const charHairstyle  = isOverride(cfg.hairStyle)  ? cfg.hairStyle  : pickHairstyle(gender, race, ageTier);
const charFacialHair = isOverride(cfg.facialHair) ? cfg.facialHair : pickFacialHair(gender, race, ageTier);
const charEyeColor   = isOverride(cfg.eyeColor)   ? cfg.eyeColor   : pickEyeColor(race, P);
const visibleFeature = pickVisibleFeature(charEyeColor, charStats, ageTier);

const appearance = generateAppearanceDescription({
	race, gender, ageCategory: age, ageYears, ageTier,
	heightCm: height, weightKg: weight, stats: charStats, hotness,
	className, wizSpec, isNoble: background.isNoble,
	socialTier: background.socialTier, occupation: background.occupation,
	clothingHint: background.clothingHint, background,
	myGod, myFaith,
	hairColor: charHairColor, hairStyle: charHairstyle,
	facialHair: charFacialHair, eyeColor: charEyeColor,
	visibleFeature, personality, microTell: personality.microTell, profile: P
});

let charFullName = customName;
if (!charFullName) {
	const pickRandom = arr => (arr && arr.length > 0) ? arr[Math.floor(Math.random() * arr.length)] : "Namnlös";
	let firstName = "Namnlös";
	if (gender === "Man") {
		if (race === "Human")         firstName = pickRandom(nameTables.nameManHuman);
		else if (race === "Dwarf")    firstName = pickRandom(nameTables.nameManDwarf);
		else if (race === "Elf")      firstName = pickRandom(nameTables.nameManElf);
		else if (race === "Halfling") firstName = pickRandom(nameTables.nameManHalfling);
		else if (race === "Gnome")    firstName = pickRandom(nameTables.nameManGnome);
		else if (race === "Half-elf") firstName = Math.random() < 0.5 ? pickRandom(nameTables.nameManElf) : pickRandom(nameTables.nameManHuman);
	} else {
		if (race === "Human")         firstName = pickRandom(nameTables.nameWomanHuman);
		else if (race === "Dwarf")    firstName = pickRandom(nameTables.nameWomanDwarf);
		else if (race === "Elf")      firstName = pickRandom(nameTables.nameWomanElf);
		else if (race === "Halfling") firstName = pickRandom(nameTables.nameWomanHalfling);
		else if (race === "Gnome")    firstName = pickRandom(nameTables.nameWomanGnome);
		else if (race === "Half-elf") firstName = Math.random() < 0.5 ? pickRandom(nameTables.nameWomanElf) : pickRandom(nameTables.nameWomanHuman);
	}
	const nickname = nameTables.pickNickname(gender, race, className, height, weight, charHairColor, charFacialHair, visibleFeature && visibleFeature.text ? [visibleFeature.text] : []);
	charFullName = nameTables.applyNickname(firstName, nickname);
	if (background.isNoble) {
		charFullName = charFullName + " " + nameTables.getSurname(race);
	}
}

// ===================== STEP 8: SPELLS & ABILITIES =====================
const wizBook  = isWizard ? pickWizardSpells(lvl, Number(charStats.Intelligence), age, background.isNoble, wizSpec, null, "Wizard", race) : null;
const bardBook = (className === "Bard" && lvl >= 2) ? pickWizardSpells(lvl, Number(charStats.Intelligence), age, background.isNoble, null, BARD_SLOTS[Math.min(20, lvl)], "Bard", race) : null;

// MAG-3: Izgimmer level 5+ Wizard-skola med riktiga Wizard-spells!
const izgimmerSchool = (isCleric && myGod === "Izgimmer" && lvl >= 5) ? aPick(Object.values(WIZ_SPECIALISTS).map(x => x.school)) : null;
const izgimmerWizLvl = izgimmerSchool ? Math.max(1, lvl - 4) : 0;
const izgimmerBook   = izgimmerSchool ? pickWizardSpells(izgimmerWizLvl, Number(charStats.Intelligence), age, background.isNoble, null, null, "Wizard", race, izgimmerSchool) : null;

const speciesEnemy = (className === "Ranger") ? aPick(RANGER_SPECIES_ENEMIES) : null;

// ===================== STEP 9: RENDER CLEAN OBSIDIAN STATBLOCK (ROLL20-SAFE) =====================
const ageDisplay = (birthYear != null)
	? "`= [[" + SOA_DATA_FILE + "]].current_year - this.birthyear` år – " + ageSv
	: (ageYears != null ? ageYears + " år – " + ageSv : ageSv);
const ageLine = ageDisplay + (agingResult.summary ? " *(Åldrande 2.n: " + agingResult.summary + ")*" : "");

const showFacialHair = (gender === "Man") || (isOverride(cfg.facialHair) && charFacialHair && charFacialHair !== "Inget");
const appearanceBits = [
	"Hår: " + charHairColor + " (" + charHairstyle + ")",
	...(showFacialHair ? ["Skägg: " + charFacialHair] : []),
	"Ögon: " + charEyeColor,
	...(visibleFeature && visibleFeature.text ? ["Kännetecken: " + visibleFeature.text] : [])
].join(", ");

const standingDisplay = background.socialTier + (background.nobleTitle ? " (" + background.nobleTitle + ")" : "");
const baseMove = ["Dwarf", "Halfling", "Gnome"].includes(race) ? 6 : 12;
const nest3 = line => "> " + String(line).replace(/^>\s*/, "> ");

return [
	"> [!statblock-2e-" + className + "]",
	"> # " + charFullName,
	"> **" + className + (isWizard ? " – " + (wizSpec || "Mage") : "") + "** (Level **" + lvl + "**), " + race + " " + gender.toLowerCase(),
	"> Hit Points: **" + totalHp + "**, Hit Dice: **" + progress.hitDice + "** (" + progress.hitDiceType + "), Attack Bonus: **" + (progress.attackBonus >= 0 ? "+" : "") + progress.attackBonus + "**" + (progress.attacksPerRound ? ", Attacks/Round: **" + progress.attacksPerRound + "**" : "") + ", Move: **" + baseMove + "**",
	">",
	"> | STR | DEX | CON | INT | WIS | CHA | PCP |",
	"> | :-: | :-: | :-: | :-: | :-: | :-: | :-: |",
	"> | " + statCell("str", charStats.Strength) + " | " + statCell("dex", charStats.Dexterity) + " | " + statCell("con", charStats.Constitution) + " | " + statCell("int", charStats.Intelligence) + " | " + statCell("wis", charStats.Wisdom) + " | " + statCell("chr", charStats.Charisma) + " | " + statCell("pcp", charStats.Pcp) + " |",
	">",
	"> *" + appearance.readAloud + "*",
	">",
	">> [!bio]- Biografi",
	">>> [!npc_info] Grunddata",
	"> > > * **Ålder:** " + ageLine,
	"> > > * **Längd & Vikt:** " + height + " cm, " + weight + " kg (" + appearance.buildLabel + ")",
	"> > > * **Ställning:** " + standingDisplay,
	"> > > * **Religion:** Dyrkar " + godLink(myGod) + (godInterpretation ? ' (<abbr title="' + godInterpretation.short.replace(/"/g, '&quot;') + '">' + godInterpretation.name + '</abbr>)' : "") + ", är " + myFaith,
	"> > > * **Dominant hand:** " + handedness,
	"> > > * **Utstrålning:** " + hotness,
	"> > > * **Sexuell läggning:** " + sexuality,
	"> > > * **Utseende:** " + appearanceBits,
	"> >",
	">>> [!personality]- Personlighet & Rollspel (" + personality.alignment + " – " + personality.socialStyle.label + " / " + personality.temperament.label + " / " + personality.moral.label + ")",
	...personality.formattedLines.map(nest3),
	"> >",
	">>> [!background]- Bakgrund",
	...background.formattedLines.map(nest3),
	">",
	">> [!saves]- Saving Throws",
	"> > | Paralyzation, Poison, Death Magic | Rod, Staff, Wand | Petrification, Polymorph | Breath Weapon | Spell |",
	"> > | :---: | :---: | :---: | :---: | :---: |",
	"> > | " + saves.paralyzation + " | " + saves.rod + " | " + saves.petrification + " | " + saves.breath + " | " + saves.spell + " |",
	...(saveNotes.length ? ["> > * *" + saveNotes.join(" ") + "*"] : []),
	...(className === "Thief" && tSkillData ? [
		">",
		">> [!thief-skills]- Thief Skills",
		"> > | Pick Pockets | Open Locks | Find/Rem. Traps | Move Silently | Hide in Shadows | Detect Noise | Climb Walls | Read Languages |",
		"> > | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |",
		"> > | " + tSkillData.skills.pp + "% | " + tSkillData.skills.ol + "% | " + tSkillData.skills.fr + "% | " + tSkillData.skills.ms + "% | " + tSkillData.skills.hs + "% | " + tSkillData.skills.dn + "% | " + tSkillData.skills.cw + "% | " + tSkillData.skills.rl + "% |",
		"> > * *" + tSkillData.armorNote + "*",
		"> > * **Improve (Roll20):** " + ["pp", "ol", "fr", "ms", "hs", "dn", "cw", "rl"].map(k => k + " " + tSkillData.spent[k]).join(" | ")
	] : []),
	...(className === "Bard" && tSkillData ? [
		">",
		">> [!thief-bard]- Bard Skills",
		"> > | Pick Pockets | Detect Noise | Climb Walls | Read Languages |",
		"> > | :---: | :---: | :---: | :---: |",
		"> > | " + tSkillData.skills.pp + "% | " + tSkillData.skills.dn + "% | " + tSkillData.skills.cw + "% | " + tSkillData.skills.rl + "% |",
		"> > * *" + tSkillData.armorNote + "*"
	] : []),
	...(className === "Ranger" && tSkillData ? [
		">",
		">> [!thief-ranger]- Ranger Stealth",
		"> > | Move Silently | Hide in Shadows |",
		"> > | :---: | :---: |",
		"> > | " + tSkillData.skills.ms + "% | " + tSkillData.skills.hs + "% |",
		"> > * *" + tSkillData.armorNote + "*"
	] : []),
	...buildTraitsCallout(race, className, lvl, charStats, conSaveBonus, speciesEnemy),
	...buildTurnUndeadCallout(className, myGod, lvl),
	...buildAbilitiesCallout(),
	...(isCleric ? buildGodCallout(myGod, myFaith, izgimmerSchool, race, godInterpretation) : []),
	...(isCleric ? buildSpellCallout(myGod, lvl, Number(charStats.Wisdom), null, race) : []),
	...(izgimmerSchool && izgimmerBook && izgimmerBook.length ? buildWizardSpellCallout(izgimmerBook, null, "Wizard Spells (Izgimmer – " + izgimmerSchool + ")", "Izgimmers nivå-5 kraft (effektiv Wizard-nivå " + izgimmerWizLvl + ", skola: " + izgimmerSchool + ")") : []),
	...(izgimmerSchool && (!izgimmerBook || !izgimmerBook.length) ? [">", ">> [!spells]- Wizard Spells (Izgimmer – " + izgimmerSchool + ")", "> > * *Intelligence " + charStats.Intelligence + " är för låg (kräver minst 9) för att lära sig Wizard-spells.*"] : []),
	...(className === "Druid" && lvl >= 1 ? buildDruidSpellCallout(lvl, Number(charStats.Wisdom), race) : []),
	...(isWizard ? buildWizardSpellCallout(wizBook, wizSpec) : []),
	...(bardBook ? buildWizardSpellCallout(bardBook, null, "Bard Spells") : []),
	...(className === "Paladin" && lvl >= 9 ? buildSphereSpellCallout("Paladin", lvl, race) : []),
	...(className === "Ranger" && lvl >= 8 ? buildSphereSpellCallout("Ranger", lvl, race) : []),
	...buildNwpCallout(nwpResult, charStats),
	...buildWeaponCallout(wpResult),
	">",
	">> [!line]- Roll20 Export",
	"> > " + "`".repeat(3) + "dataviewjs",
	"> > await dv.view(\"" + ROLL20_EXPORT_VIEW + "\");",
	"> > " + "`".repeat(3),
	...(birthYear != null ? ["> > birthyear::" + birthYear + "\n"] : [])
].join("\n");
%>
```
