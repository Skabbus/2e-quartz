/**
 * AppearanceEngine.js
 * Stat- & Personality-Driven Swedish Read-Aloud Appearance Engine for AD&D 2e NPC Generator.
 *
 * Exports (Obsidian Templater compatible: `module.exports = () => ({ ... })`):
 *   - pickHairColor(race, ageTier, profile)
 *   - pickHairstyle(gender, race, ageTier)
 *   - pickFacialHair(gender, race, ageTier)
 *   - pickEyeColor(race, profile)
 *   - pickVisibleFeature(eyeColor, stats, ageTier)
 *   - generateAppearanceDescription(ctx)
 *   - getAgeTier(ageTier, ageCategory)
 *   - parseEffectiveStrength(val)
 *   - getNormalizedBodyMetrics(race, gender, heightCm, weightKg)
 *   - GOD_MOTIFS
 *   - PHB_BODY_BASELINES
 *   - HAIR_COLORS, EYE_COLORS, HAIR_STYLES_MAN, HAIR_STYLES_WOMAN, FACIAL_HAIR_STYLES
 *
 * STRICT RULE: Never include combat armor, shields, or battlefield weapons in read-aloud prose.
 */

// ============================================================================
// 1. CONSTANTS, PHB TABLE 10 BASELINES & HELPERS
// ============================================================================

const AGE_TIERS = [
	"young",        // 0: Young Adult
	"adult",        // 1: Adult
	"early_middle", // 2: Early Middle Age
	"late_middle",  // 3: Late Middle Age
	"old",          // 4: Old
	"venerable",    // 5: Venerable
	"ancient"       // 6: Ancient
];

/**
 * Exact AD&D 2e PHB Table 10 baselines (matching rollHeight/rollWeight in 2e_NPC_Generator_v6.md).
 * Used to normalize BMI and stature strictly relative to the NPC's own (race, gender).
 */
const PHB_BODY_BASELINES = {
	"Human": {
		Man:   { minCm: 157, maxCm: 203, meanCm: 180.34, meanKg: 78.47, baseBmi: 24.13 },
		Woman: { minCm: 155, maxCm: 201, meanCm: 177.80, meanKg: 60.33, baseBmi: 19.08 }
	},
	"Dwarf": {
		Man:   { minCm: 112, maxCm: 135, meanCm: 123.19, meanKg: 68.95, baseBmi: 45.43 },
		Woman: { minCm: 107, maxCm: 130, meanCm: 118.11, meanKg: 57.61, baseBmi: 41.30 }
	},
	"Elf": {
		Man:   { minCm: 142, maxCm: 165, meanCm: 153.67, meanKg: 48.31, baseBmi: 20.46 },
		Woman: { minCm: 130, maxCm: 152, meanCm: 140.97, meanKg: 39.24, baseBmi: 19.74 }
	},
	"Half-elf": {
		Man:   { minCm: 157, maxCm: 183, meanCm: 170.18, meanKg: 58.74, baseBmi: 20.28 },
		Woman: { minCm: 152, maxCm: 178, meanCm: 165.10, meanKg: 47.40, baseBmi: 17.39 }
	},
	"Halfling": {
		Man:   { minCm: 86,  maxCm: 122, meanCm: 104.14, meanKg: 29.26, baseBmi: 26.98 },
		Woman: { minCm: 81,  maxCm: 117, meanCm: 99.06,  meanKg: 27.44, baseBmi: 27.97 }
	},
	"Gnome": {
		Man:   { minCm: 99,  maxCm: 112, meanCm: 105.41, meanKg: 38.33, baseBmi: 34.50 },
		Woman: { minCm: 94,  maxCm: 107, meanCm: 100.33, meanKg: 36.51, baseBmi: 36.28 }
	}
};

function pick(arr) {
	if (!arr || arr.length === 0) return "";
	return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Picks from an array of `{ value, weight }` objects, optionally applying a
 * `weightMap` multiplier keyed by `entry.value`. Guarantees no index mismatch.
 */
function weightedPick(entries, weightMap) {
	if (!entries || entries.length === 0) return null;
	let total = 0;
	const adjusted = entries.map(e => {
		let w = Number(e.weight) || 0;
		if (weightMap && typeof weightMap[e.value] === "number") {
			w *= Math.max(0, weightMap[e.value]);
		}
		w = Math.max(0, w);
		total += w;
		return { value: e.value, weight: w };
	});
	if (total <= 0) return entries[0].value;
	let r = Math.random() * total;
	for (const e of adjusted) {
		r -= e.weight;
		if (r <= 0) return e.value;
	}
	return adjusted[adjusted.length - 1].value;
}

function normalizeRace(race) {
	if (!race) return "Human";
	const r = String(race).trim().toLowerCase();
	if (r === "human" || r === "människa") return "Human";
	if (r.includes("half-elf") || r.includes("halfelf") || r.includes("halvalv")) return "Half-elf";
	if (r.includes("dwarf") || r.includes("dvärg")) return "Dwarf";
	if (r.includes("elf") || r.includes("alv")) return "Elf";
	if (r.includes("halfling") || r.includes("halvlängds")) return "Halfling";
	if (r.includes("gnome") || r.includes("gnom")) return "Gnome";
	return "Human";
}

function normalizeGender(gender) {
	if (!gender) return "Man";
	const g = String(gender).trim().toLowerCase();
	if (g === "woman" || g === "kvinna" || g === "female" || g === "f") return "Woman";
	if (g === "man" || g === "male" || g === "m") return "Man";
	return "Man";
}

function getPronouns(gender) {
	const g = normalizeGender(gender);
	if (g === "Woman") {
		return { subj: "hon", Subj: "Hon", obj: "henne", poss: "hennes" };
	}
	return { subj: "han", Subj: "Han", obj: "honom", poss: "hans" };
}

function getAgeTier(ageTier, ageCategory) {
	if (typeof ageTier === "number" && ageTier >= 0 && ageTier < AGE_TIERS.length) {
		return AGE_TIERS[Math.floor(ageTier)];
	}
	const raw = String(ageTier || ageCategory || "").trim().toLowerCase();
	if (AGE_TIERS.includes(raw)) return raw;
	if (raw.includes("young") || raw.includes("ung")) return "young";
	if (raw.includes("early middle") || raw.includes("tidig medel")) return "early_middle";
	if (raw.includes("late middle") || raw.includes("sen medel")) return "late_middle";
	if (raw.includes("middle") || raw.includes("medel")) return "early_middle";
	if (raw.includes("venerable") || raw.includes("vördnad")) return "venerable";
	if (raw.includes("ancient") || raw.includes("uråld") || raw.includes("urgam")) return "ancient";
	if (raw.includes("old") || raw.includes("gammal") || raw.includes("äldre")) return "old";
	return "adult";
}

function getAgeTierIndex(tier) {
	const idx = AGE_TIERS.indexOf(getAgeTier(tier));
	return idx >= 0 ? idx : 1;
}

function parseEffectiveStrength(val) {
	if (typeof val === "number" && !Number.isNaN(val)) return val;
	if (val == null) return 10;
	const s = String(val).trim();
	if (/^18\/\d+$/.test(s)) return 19;
	const n = parseInt(s, 10);
	return Number.isNaN(n) ? 10 : n;
}

function isExceptionalStrength(val) {
	return typeof val === "string" && /^18\/\d+$/.test(val.trim());
}

function normalizeStats(stats) {
	const s = stats || {};
	const pickVal = (...keys) => {
		for (const k of keys) {
			if (s[k] !== undefined && s[k] !== null) return s[k];
		}
		return 10;
	};
	const strRaw = pickVal("Strength", "STR", "str");
	const effStr = parseEffectiveStrength(strRaw);
	const toNum = v => {
		const n = Number(v);
		return Number.isNaN(n) ? 10 : n;
	};
	return {
		strRaw,
		effStr,
		exceptionalStr: isExceptionalStrength(strRaw),
		dex: toNum(pickVal("Dexterity", "DEX", "dex")),
		con: toNum(pickVal("Constitution", "CON", "con")),
		int: toNum(pickVal("Intelligence", "INT", "int")),
		wis: toNum(pickVal("Wisdom", "WIS", "wis")),
		cha: toNum(pickVal("Charisma", "CHA", "CHR", "cha", "chr")),
		pcp: toNum(pickVal("Pcp", "PCP", "pcp", "Perception", "PER"))
	};
}

function getNormalizedBodyMetrics(race, gender, heightCm, weightKg) {
	const r = normalizeRace(race);
	const g = normalizeGender(gender);
	const base = (PHB_BODY_BASELINES[r] && PHB_BODY_BASELINES[r][g]) || PHB_BODY_BASELINES.Human.Man;

	const h = Number(heightCm) > 0 ? Number(heightCm) : base.meanCm;
	const w = Number(weightKg) > 0 ? Number(weightKg) : base.meanKg;
	const actualBmi = w / Math.pow(h / 100, 2);
	const bmiRatio = actualBmi / base.baseBmi;

	const span = Math.max(1, base.maxCm - base.minCm);
	const heightPct = (h - base.minCm) / span;

	let stature = "average";
	if (heightPct <= 0.28) stature = "short";
	else if (heightPct >= 0.72) stature = "tall";

	let bmiTier = "medium";
	if (bmiRatio <= 0.91) bmiTier = "light";
	else if (bmiRatio >= 1.09) bmiTier = "heavy";

	return {
		race: r,
		gender: g,
		heightCm: h,
		weightKg: w,
		actualBmi: Number(actualBmi.toFixed(2)),
		baselineBmi: base.baseBmi,
		bmiRatio: Number(bmiRatio.toFixed(3)),
		bmiTier,
		heightPct: Number(heightPct.toFixed(3)),
		stature
	};
}

// ============================================================================
// 2. PHYSICAL DETAIL HELPERS (AGE-, RACE-, GENDER- & STAT-AWARE)
// ============================================================================

const HAIR_COLOR_BY_RACE = {
	"Human": [
		{ value: "Mörkbrun", weight: 28 },
		{ value: "Ljusbrun", weight: 20 },
		{ value: "Svart",    weight: 18 },
		{ value: "Blond",    weight: 12 },
		{ value: "Kastanj",  weight: 9 },
		{ value: "Askblond", weight: 7 },
		{ value: "Röd",      weight: 4 },
		{ value: "Koppar",   weight: 2 }
	],
	"Dwarf": [
		{ value: "Mörkbrun", weight: 26 },
		{ value: "Svart",    weight: 22 },
		{ value: "Röd",      weight: 18 },
		{ value: "Koppar",   weight: 14 },
		{ value: "Kastanj",  weight: 12 },
		{ value: "Ljusbrun", weight: 5 },
		{ value: "Blond",    weight: 3 }
	],
	"Elf": [
		{ value: "Blond",    weight: 24 },
		{ value: "Silver",   weight: 16 },
		{ value: "Svart",    weight: 16 },
		{ value: "Ljusbrun", weight: 14 },
		{ value: "Koppar",   weight: 12 },
		{ value: "Askblond", weight: 10 },
		{ value: "Kastanj",  weight: 5 },
		{ value: "Mörkbrun", weight: 3 }
	],
	"Half-elf": [
		{ value: "Mörkbrun", weight: 22 },
		{ value: "Ljusbrun", weight: 20 },
		{ value: "Blond",    weight: 16 },
		{ value: "Svart",    weight: 14 },
		{ value: "Kastanj",  weight: 11 },
		{ value: "Askblond", weight: 8 },
		{ value: "Koppar",   weight: 6 },
		{ value: "Silver",   weight: 3 }
	],
	"Halfling": [
		{ value: "Mörkbrun", weight: 28 },
		{ value: "Kastanj",  weight: 22 },
		{ value: "Ljusbrun", weight: 20 },
		{ value: "Svart",    weight: 12 },
		{ value: "Röd",      weight: 8 },
		{ value: "Blond",    weight: 6 },
		{ value: "Koppar",   weight: 4 }
	],
	"Gnome": [
		{ value: "Ljusbrun", weight: 20 },
		{ value: "Mörkbrun", weight: 18 },
		{ value: "Blond",    weight: 16 },
		{ value: "Röd",      weight: 14 },
		{ value: "Koppar",   weight: 12 },
		{ value: "Kastanj",  weight: 10 },
		{ value: "Askblond", weight: 6 },
		{ value: "Svart",    weight: 4 }
	]
};

/**
 * Picks a realistic, race- and age-aware Swedish hair color.
 * Elves keep their natural color until Venerable/Ancient; young adults rarely grey.
 */
function pickHairColor(race, ageTier, profile) {
	const r = normalizeRace(race);
	const tier = getAgeTier(ageTier);
	const phenoMap = profile && profile.phenotypeWeights && profile.phenotypeWeights.hairColor;
	const baseColor = weightedPick(HAIR_COLOR_BY_RACE[r] || HAIR_COLOR_BY_RACE.Human, phenoMap);

	// Elves retain natural color until Venerable/Ancient
	if (r === "Elf") {
		if (tier === "venerable" && Math.random() < 0.35) {
			return pick(["Silver", "Silvergrå", "Vit"]);
		}
		if (tier === "ancient" && Math.random() < 0.75) {
			return pick(["Silver", "Vit", "Snövit"]);
		}
		return baseColor;
	}

	// Half-elves grey noticeably slower than humans
	if (r === "Half-elf") {
		if (tier === "early_middle" && Math.random() < 0.12) {
			return "Gråsprängd " + baseColor.toLowerCase();
		}
		if (tier === "late_middle" && Math.random() < 0.38) {
			return Math.random() < 0.65 ? "Gråsprängd " + baseColor.toLowerCase() : "Silvergrå";
		}
		if (tier === "old" && Math.random() < 0.72) {
			return pick(["Silvergrå", "Grå", "Gråsprängd " + baseColor.toLowerCase()]);
		}
		if ((tier === "venerable" || tier === "ancient") && Math.random() < 0.94) {
			return pick(["Vit", "Silver", "Silvervit"]);
		}
		return baseColor;
	}

	// Human, Dwarf, Halfling, Gnome natural greying curve
	if (tier === "young") {
		if (Math.random() < 0.005) return "Silver"; // very rare premature silver
		return baseColor;
	}
	if (tier === "adult") {
		if (Math.random() < 0.04) return "Gråsprängd " + baseColor.toLowerCase();
		return baseColor;
	}
	if (tier === "early_middle") {
		const roll = Math.random();
		if (roll < 0.24) return "Gråsprängd " + baseColor.toLowerCase();
		if (roll < 0.34) return pick(["Grå", "Stålgrå"]);
		return baseColor;
	}
	if (tier === "late_middle") {
		const roll = Math.random();
		if (roll < 0.35) return "Gråsprängd " + baseColor.toLowerCase();
		if (roll < 0.68) return pick(["Grå", "Stålgrå", "Silvergrå"]);
		if (roll < 0.78) return "Vit";
		return baseColor;
	}
	if (tier === "old") {
		const roll = Math.random();
		if (roll < 0.48) return pick(["Grå", "Silvergrå", "Gråvit"]);
		if (roll < 0.88) return pick(["Vit", "Silvervit"]);
		if (roll < 0.95) return "Gråsprängd " + baseColor.toLowerCase();
		return baseColor;
	}
	// Venerable / Ancient
	if (Math.random() < 0.98) {
		return pick(["Vit", "Snövit", "Silvervit", "Gråvit"]);
	}
	return "Grå";
}

/**
 * Picks a medieval/fantasy-authentic Swedish hairstyle.
 * No modern salon terms, exact weighted arrays, race & age aware.
 */
function pickHairstyle(gender, race, ageTier) {
	const g = normalizeGender(gender);
	const r = normalizeRace(race);
	const ageIdx = getAgeTierIndex(ageTier);

	if (g === "Man") {
		const entries = [
			{ value: "Kortklippt",             weight: r === "Elf" ? 2 : 14 },
			{ value: "Axellångt",              weight: r === "Elf" ? 10 : r === "Dwarf" ? 12 : 9 },
			{ value: "Halvlångt",              weight: r === "Elf" ? 6 : 10 },
			{ value: "Rufsigt",                weight: (r === "Halfling" || r === "Gnome") ? 14 : 9 },
			{ value: "Tillbakakammat",         weight: r === "Elf" ? 12 : 8 },
			{ value: "Sidbena",                weight: r === "Elf" ? 4 : 7 },
			{ value: "Mittbena",               weight: r === "Elf" ? 10 : 5 },
			{ value: "Vågigt",                 weight: (r === "Elf" || r === "Half-elf") ? 12 : 7 },
			{ value: "Lockigt",                weight: (r === "Halfling" || r === "Gnome") ? 16 : 6 },
			{ value: "Långt och utsläppt",     weight: r === "Elf" ? 22 : r === "Dwarf" ? 14 : 5 },
			{ value: "Hästsvans",              weight: (r === "Elf" || r === "Half-elf") ? 10 : 6 },
			{ value: "Knut i nacken",          weight: r === "Dwarf" ? 10 : 5 },
			{ value: "Tjockt och yvigt",       weight: (r === "Dwarf" || r === "Halfling" || r === "Gnome") ? 14 : 5 },
			{ value: "Oklippt och vildvuxet",  weight: r === "Elf" ? 2 : 4 },
			{ value: "Flätat",                 weight: r === "Dwarf" ? 16 : r === "Elf" ? 8 : 2 },
			{ value: "Halvuppsatt",            weight: r === "Elf" ? 14 : r === "Half-elf" ? 7 : 1 },
			{ value: "Rakt och stripigt",      weight: r === "Elf" ? 0 : 4 }
		];

		// Baldness / thinning / close-cropped only for non-Elves
		if (r !== "Elf") {
			const baldScale = [0.2, 0.7, 1.8, 3.0, 4.5, 5.5, 6.0][ageIdx] || 1;
			entries.push(
				{ value: "Snaggat",        weight: ageIdx <= 2 ? 5 : 3 },
				{ value: "Högt hårfäste",  weight: Math.round(2 * baldScale) },
				{ value: "Tunn hårkrans",  weight: ageIdx >= 2 ? Math.round(2 * baldScale) : 0 },
				{ value: "Halvt skalligt", weight: ageIdx >= 2 ? Math.round(2 * baldScale) : 0 },
				{ value: "Skalligt",       weight: ageIdx >= 1 ? Math.round(1.8 * baldScale) : 0 }
			);
		}
		return weightedPick(entries);
	}

	// Woman
	const olderBoost = ageIdx >= 3 ? 1.8 : 1;
	const youngBoost = ageIdx <= 1 ? 1.4 : 0.7;
	const entries = [
		{ value: "Långt och utsläppt",         weight: Math.round((r === "Elf" ? 22 : 12) * youngBoost) },
		{ value: "Halvlångt",                  weight: (r === "Halfling" || r === "Gnome") ? 12 : 9 },
		{ value: "Tjock fläta över axeln",     weight: r === "Dwarf" ? 18 : 11 },
		{ value: "Flätor",                     weight: r === "Dwarf" ? 18 : 9 },
		{ value: "Inbakad fläta",              weight: Math.round((r === "Dwarf" ? 14 : 8) * olderBoost) },
		{ value: "Hårknut i nacken",           weight: Math.round(8 * olderBoost) },
		{ value: "Uppsatt med hårnålar",       weight: Math.round(7 * olderBoost) },
		{ value: "Halvuppsatt",                weight: (r === "Elf" || r === "Half-elf") ? 16 : 8 },
		{ value: "Vågigt",                     weight: (r === "Elf" || r === "Half-elf") ? 14 : 9 },
		{ value: "Lockigt",                    weight: (r === "Halfling" || r === "Gnome") ? 18 : 8 },
		{ value: "Rakt med mittbena",          weight: r === "Elf" ? 12 : 6 },
		{ value: "Rakt med sidbena",           weight: 6 },
		{ value: "Hästsvans",                  weight: 7 },
		{ value: "Flätkrona",                  weight: Math.round((r === "Dwarf" || r === "Elf" ? 12 : 6) * olderBoost) },
		{ value: "Kortklippt",                 weight: r === "Elf" ? 2 : 5 },
		{ value: "Rufsigt",                    weight: (r === "Halfling" || r === "Gnome") ? 10 : 4 },
		{ value: "Tjockt och yvigt",           weight: (r === "Dwarf" || r === "Halfling" || r === "Gnome") ? 11 : 4 },
		{ value: "Oklippt och vildvuxet",      weight: Math.round((r === "Elf" ? 1 : 3) * youngBoost) }
	];
	return weightedPick(entries);
}

/**
 * Picks realistic facial hair:
 * - "Inget" for Women (always!)
 * - "Inget" for Elves (always!)
 * - ~95% bearded for Dwarf men
 * - Light/rare for Halfling & Half-elf men
 * - Age-appropriate for Human & Gnome men
 */
function pickFacialHair(gender, race, ageTier) {
	const g = normalizeGender(gender);
	const r = normalizeRace(race);
	const ageIdx = getAgeTierIndex(ageTier);

	if (g === "Woman") return "Inget";
	if (r === "Elf") return "Inget";

	if (r === "Dwarf") {
		if (ageIdx === 0) {
			return weightedPick([
				{ value: "Kort, tätt skägg",  weight: 30 },
				{ value: "Fylligt skägg",     weight: 28 },
				{ value: "Trimmat helskägg",  weight: 22 },
				{ value: "Tvådelat skägg",    weight: 10 },
				{ value: "Stubb",             weight: 6 },
				{ value: "Renrakad",          weight: 4 }
			]);
		}
		return weightedPick([
			{ value: "Långt, fylligt skägg",         weight: 26 },
			{ value: "Flätat skägg",                 weight: 22 },
			{ value: "Välansat helskägg",            weight: 18 },
			{ value: "Tvådelat skägg",               weight: 12 },
			{ value: "Tjockt, vildvuxet skägg",      weight: 10 },
			{ value: "Skägg med metallringar",       weight: 8 },
			{ value: "Kort, tätt skägg",             weight: 3 },
			{ value: "Renrakad",                     weight: 1 }
		]);
	}

	if (r === "Halfling") {
		return weightedPick([
			{ value: "Renrakad",           weight: 72 },
			{ value: "Kraftiga polisonger", weight: 15 },
			{ value: "Lätt stubb",         weight: 8 },
			{ value: "Tunn mustasch",      weight: 4 },
			{ value: "Kort hakskägg",      weight: 1 }
		]);
	}

	if (r === "Half-elf") {
		if (ageIdx === 0) {
			return weightedPick([
				{ value: "Renrakad",      weight: 76 },
				{ value: "Lätt stubb",    weight: 16 },
				{ value: "Tunt hakskägg", weight: 8 }
			]);
		}
		return weightedPick([
			{ value: "Renrakad",          weight: 52 },
			{ value: "Lätt stubb",        weight: 20 },
			{ value: "Trimmat kortskägg", weight: 12 },
			{ value: "Tunt hakskägg",     weight: 9 },
			{ value: "Välansad mustasch", weight: 7 }
		]);
	}

	if (r === "Gnome") {
		const shaveWeight = ageIdx === 0 ? 28 : 14;
		return weightedPick([
			{ value: "Välansat spetsigt skägg", weight: 22 },
			{ value: "Yvig mustasch och skägg", weight: 18 },
			{ value: "Trimmat helskägg",        weight: 16 },
			{ value: "Fylligt skägg",           weight: 12 },
			{ value: "Bockskägg",               weight: 10 },
			{ value: "Kraftiga polisonger",     weight: 8 },
			{ value: "Renrakad",                weight: shaveWeight }
		]);
	}

	// Human (Man)
	if (ageIdx === 0) {
		return weightedPick([
			{ value: "Renrakad",      weight: 44 },
			{ value: "Lätt stubb",    weight: 26 },
			{ value: "Kort skägg",    weight: 12 },
			{ value: "Tunt skägg",    weight: 8 },
			{ value: "Mustasch",      weight: 5 },
			{ value: "Bockskägg",     weight: 3 },
			{ value: "Polisonger",    weight: 2 }
		]);
	}
	if (ageIdx === 1) {
		return weightedPick([
			{ value: "Renrakad",         weight: 26 },
			{ value: "Stubb",            weight: 20 },
			{ value: "Kort skägg",       weight: 16 },
			{ value: "Trimmat helskägg", weight: 12 },
			{ value: "Mustasch",         weight: 8 },
			{ value: "Fylligt skägg",    weight: 7 },
			{ value: "Bockskägg",        weight: 5 },
			{ value: "Polisonger",       weight: 3 },
			{ value: "Vildvuxet skägg",  weight: 3 }
		]);
	}
	// Early Middle Age .. Ancient
	return weightedPick([
		{ value: "Trimmat helskägg", weight: 20 },
		{ value: "Fylligt skägg",    weight: 18 },
		{ value: "Renrakad",         weight: 16 },
		{ value: "Kort skägg",       weight: 14 },
		{ value: "Långt skägg",      weight: 10 },
		{ value: "Mustasch",         weight: 9 },
		{ value: "Stubb",            weight: 6 },
		{ value: "Vildvuxet skägg",  weight: 4 },
		{ value: "Bockskägg",        weight: 3 }
	]);
}

const EYE_COLOR_BY_RACE = {
	"Human": [
		{ value: "Brun",      weight: 38 },
		{ value: "Blå",       weight: 24 },
		{ value: "Grå",       weight: 14 },
		{ value: "Grön",      weight: 12 },
		{ value: "Hassel",    weight: 8 },
		{ value: "Bärnsten",  weight: 3 },
		{ value: "Isblå",     weight: 1 }
	],
	"Dwarf": [
		{ value: "Mörkbrun",  weight: 32 },
		{ value: "Brun",      weight: 24 },
		{ value: "Stålgrå",   weight: 18 },
		{ value: "Hassel",    weight: 12 },
		{ value: "Bärnsten",  weight: 8 },
		{ value: "Svart",     weight: 6 }
	],
	"Elf": [
		{ value: "Grön",      weight: 26 },
		{ value: "Blå",       weight: 22 },
		{ value: "Bärnsten",  weight: 16 },
		{ value: "Silvergrå", weight: 14 },
		{ value: "Isblå",     weight: 10 },
		{ value: "Hassel",    weight: 7 },
		{ value: "Violett",   weight: 5 }
	],
	"Half-elf": [
		{ value: "Grön",      weight: 24 },
		{ value: "Blå",       weight: 22 },
		{ value: "Brun",      weight: 22 },
		{ value: "Hassel",    weight: 14 },
		{ value: "Grå",       weight: 10 },
		{ value: "Bärnsten",  weight: 8 }
	],
	"Halfling": [
		{ value: "Brun",      weight: 36 },
		{ value: "Hassel",    weight: 24 },
		{ value: "Grön",      weight: 16 },
		{ value: "Blå",       weight: 14 },
		{ value: "Bärnsten",  weight: 6 },
		{ value: "Grå",       weight: 4 }
	],
	"Gnome": [
		{ value: "Blå",       weight: 30 },
		{ value: "Grön",      weight: 22 },
		{ value: "Hassel",    weight: 18 },
		{ value: "Brun",      weight: 14 },
		{ value: "Grå",       weight: 10 },
		{ value: "Bärnsten",  weight: 6 }
	]
};

function pickEyeColor(race, profile) {
	const r = normalizeRace(race);
	const phenoMap = profile && profile.phenotypeWeights && profile.phenotypeWeights.eyeColor;
	return weightedPick(EYE_COLOR_BY_RACE[r] || EYE_COLOR_BY_RACE.Human, phenoMap);
}

// ============================================================================
// 2B. SORTED OPTION ARRAYS FOR UI / MODAL DROPDOWNS
// ============================================================================

const svSort = (arr) => Array.from(new Set(arr)).sort((a, b) => a.localeCompare(b, "sv"));

const HAIR_COLORS = svSort([
	...Object.values(HAIR_COLOR_BY_RACE).flat().map(e => e.value),
	"Grå", "Stålgrå", "Silvergrå", "Silvervit", "Gråvit", "Vit", "Snövit",
	"Gråsprängd svart", "Gråsprängd mörkbrun", "Gråsprängd ljusbrun", "Gråsprängd blond", "Gråsprängd röd"
]);

const EYE_COLORS = svSort(
	Object.values(EYE_COLOR_BY_RACE).flat().map(e => e.value)
);

const HAIR_STYLES_MAN = svSort([
	"Kortklippt", "Axellångt", "Halvlångt", "Rufsigt", "Tillbakakammat",
	"Sidbena", "Mittbena", "Vågigt", "Lockigt", "Långt och utsläppt",
	"Hästsvans", "Knut i nacken", "Tjockt och yvigt", "Oklippt och vildvuxet",
	"Flätat", "Halvuppsatt", "Rakt och stripigt",
	"Snaggat", "Högt hårfäste", "Tunn hårkrans", "Halvt skalligt", "Skalligt"
]);

const HAIR_STYLES_WOMAN = svSort([
	"Långt och utsläppt", "Halvlångt", "Tjock fläta över axeln", "Flätor",
	"Inbakad fläta", "Hårknut i nacken", "Uppsatt med hårnålar", "Halvuppsatt",
	"Vågigt", "Lockigt", "Rakt med mittbena", "Rakt med sidbena",
	"Hästsvans", "Flätkrona", "Kortklippt", "Rufsigt",
	"Tjockt och yvigt", "Oklippt och vildvuxet"
]);

const FACIAL_HAIR_STYLES = svSort([
	"Inget", "Renrakad", "Lätt stubb", "Stubb",
	"Mustasch", "Tunn mustasch", "Välansad mustasch", "Polisonger", "Kraftiga polisonger",
	"Bockskägg", "Kort hakskägg", "Tunt hakskägg", "Tunt skägg", "Kort skägg",
	"Kort, tätt skägg", "Trimmat kortskägg", "Trimmat helskägg", "Välansat helskägg",
	"Välansat spetsigt skägg", "Fylligt skägg", "Långt skägg", "Långt, fylligt skägg",
	"Tvådelat skägg", "Flätat skägg", "Skägg med metallringar",
	"Vildvuxet skägg", "Tjockt, vildvuxet skägg", "Yvig mustasch och skägg"
]);

/**
 * Picks a single visible, non-contradictory distinguishing feature.
 * Never contradicts eyeColor, STR, DEX, CON, or ageTier.
 * Returns `{ text, visible: true }`.
 */
function pickVisibleFeature(eyeColor, stats, ageTier) {
	const st = normalizeStats(stats);
	const ageIdx = getAgeTierIndex(ageTier);

	// Each entry has a `text` (Swedish noun phrase usable in bio & prose) and an optional `ok` guard.
	const pool = [
		// Ärr & småskador (påverkar inte STR/DEX/gång)
		{ text: "ett blekt ärr över ögonbrynet",             weight: 6 },
		{ text: "ett tunt ärr längs kinden",                 weight: 5 },
		{ text: "en tidigare bruten, lätt sned näsa",        weight: 5 },
		{ text: "ett gammalt brännmärke på handryggen",      weight: 4 },
		{ text: "ett krokigt lillfinger",                    weight: 4 },
		{ text: "saknar en framtand",                        weight: 3 },
		{ text: "en hackig öronkant",                        weight: 4 },
		{ text: "ett svagt ärr vid hakan",                   weight: 5 },

		// Hud, pigment & ansiktsdrag (ålders- och CON-säkra)
		{ text: "fräknar över näsryggen",                    weight: 7 },
		{ text: "ett tydligt födelsemärke på kinden",        weight: 6 },
		{ text: "markerade kindben",                         weight: 6 },
		{ text: "en kraftig, tydlig näsrygg",                weight: 5 },
		{ text: "en smilgrop i ena kinden",                  weight: 5 },
		{ text: "tätväxta, buskiga ögonbryn",                weight: 6 },
		{ text: "en liten glugg mellan framtänderna",        weight: 4 },
		{ text: "lätt utstående öron",                       weight: 4 },
		{ text: "en skarp, framträdande käklinje",           weight: 5 },
		{ text: "hög, klar panna",                           weight: 5 },
		{ text: "tydliga skrattlinjer vid ögonvrårna",       weight: ageIdx >= 1 ? 7 : 2 },
		{ text: "väderbitna, fårade kinder",                 weight: ageIdx >= 2 ? 7 : 0 },
		{ text: "djupa bekymmersrynkor i pannan",            weight: ageIdx >= 2 ? 6 : 2 },
		{ text: "en gyllene fläck i ena irisen",             weight: 3 },
		{ text: "ovanligt täta ögonfransar",                 weight: 4 },
		{ text: "mörka ringar under ögonen",                 weight: st.con <= 12 ? 5 : 0 },
		{ text: "solbränd, fräknig nacke",                   weight: st.con >= 9 ? 5 : 0 },

		// Diskreta utsmyckningar & synliga märken (medeltida/fantasy, inga moderna piercingar)
		{ text: "en enkel silverring i örat",                weight: 5 },
		{ text: "flera små mässingsringar i ena örsnibben",  weight: 3 },
		{ text: "en bleknad tatuering som skymtar på handleden", weight: 4 },
		{ text: "ett enkelt inristat märke på underarmen",   weight: 3 },
		{ text: "en sliten kopparring på tummen",            weight: 4 },
		{ text: "små kalkvita fläckar på knogarna",          weight: 3 },
		{ text: "långa, smala fingrar",                      weight: st.effStr <= 14 ? 4 : 0 },
		{ text: "valkiga, arbetsmärkta händer",              weight: st.effStr >= 10 ? 6 : 0 }
	];

	const valid = pool.filter(p => p.weight > 0);
	const chosen = weightedPick(valid.map(p => ({ value: p.text, weight: p.weight })));
	return { text: chosen, visible: true };
}

// ============================================================================
// 3. CAMPAIGN DEITIES (ALL 18 GODS IN GOD_DATA)
// ============================================================================

const GOD_MOTIFS = {
	"Altumus": {
		clericPalette: "ljusa, solvarma och rena tyger",
		worn: "en liten försluten behållare med frön vid bältet",
		bold: "en välfylld liten fröbehållare synligt vid bältet och ett ljust, öppet uttryck",
		cleric: "en smyckad fröbehållare och ljusa, prästliga band"
	},
	"Urila": {
		clericPalette: "askgrå och svarta plagg",
		worn: "en liten snidad benbit i ett svart snöre som skymtar vid kragen",
		bold: "små snidade benbitar och tänder insydda längs manschetter och fåll",
		cleric: "askgrå dräktdetaljer och en snidad benrelik som vittnar om prästämbetet",
		subtle: true
	},
	"Reluna": {
		clericPalette: "midnattsblå och silverkantade plagg",
		worn: "ett litet timglas i ett snöre och flätade band av olikfärgade trådar runt handleden",
		bold: "ett synligt litet timglas i brösthöjd och flera flätade trådband runt båda handlederna",
		cleric: "ett silverinfattat timglas och flätade trådband runt handlederna"
	},
	"Valentyia": {
		clericPalette: "mjuka, vinröda och krämfärgade plagg",
		worn: "en liten amulett av två sammansmälta ringar om halsen",
		bold: "två sammansmälta ringar i blänkande metall synligt utanpå bröstet",
		cleric: "en polerad amulett av två sammansmälta ringar som vittnar om prästämbetet"
	},
	"Absuum": {
		clericPalette: "prydliga, bläckblå och dammgrå plagg",
		worn: "en liten nyckel utan lås i en tunn kedja — eller en ring med tom inskription",
		bold: "en tydlig nyckel utan lås hängande över bröstet och en slät, oinskriberad ring på fingret",
		cleric: "en silvernyckel utan lås och prydliga bläckfläckade manschetter"
	},
	"Catun": {
		clericPalette: "tunga, mörkröda och järngrå plagg",
		worn: "ovanligt tunga, skarpt markerade järnspännen som signalerar rang och strävan",
		bold: "påtagligt tunga och utsmyckade spännen och järnmärken som stolt visar ställning",
		cleric: "tunga järnbeslag och skarpt markerade rangtecken som vittnar om prästämbetet"
	},
	"Zhok": {
		clericPalette: "asymmetriska, udda sammanfogade plagg i skärande färger",
		worn: "omaka små detaljer i klädseln och en sliten tärning i handen eller fickan",
		bold: "omaka skodon, asymmetriskt lappade tyger i fel färger och en tärning som ständigt rullas mellan fingrarna",
		cleric: "medvetet asymmetriska plagg och en tärning i ett lädersnöre"
	},
	"Vilfantur": {
		clericPalette: "obearbetat läder, ofärgat ylle och trä utan en gnutta metall",
		worn: "utrustning av obearbetat trä, läder och ben, helt fri från parfym och tvål",
		bold: "klädsel helt utan bearbetad metall — bara rått läder, ben och trä med naturlig skogsdoft",
		cleric: "en snidad ben- och träsymbol helt utan bearbetad metall"
	},
	"Neral": {
		clericPalette: "varma, hemtrevliga plagg i ockra och linne",
		worn: "en sliten ring eller medaljong med familjens sigill",
		bold: "en välvårdad familjemedaljong med en inkapslad hårlock buren väl synligt",
		cleric: "en varm, polerad härd- och släktmedaljong som vittnar om prästämbetet"
	},
	"Bolestus": {
		clericPalette: "sotsvarta, kliniska och bleknade plagg",
		worn: "en enkel tyg- eller lädermask instucken i bältet och små glasampuller i fickan",
		bold: "en mörk forskarmask redo runt halsen och ett bälte med små förseglade provflaskor",
		cleric: "en mörk lädermask vid bältet och kliniska provflaskor som vittnar om prästämbetet",
		subtle: true
	},
	"Mercario": {
		clericPalette: "välskurna plagg i djupgrönt och guldockra",
		worn: "en liten precisionsslipad våg och en förseglad myntväska vid bältet",
		bold: "en blänkande precisionsvåg i mässingskedja och noggrant vaxförseglade myntpåsar",
		cleric: "en precisionsslipad mässingsvåg och välputsade räkenskapsdetaljer"
	},
	"Zanatus": {
		clericPalette: "slitstarka, sotfärgade och läderförstärkta arbetsplagg",
		worn: "en liten kaliber eller vinkelhake i kedja runt halsen och kläder med förstärkta sömmar",
		bold: "en polerad stålvinkelhake eller stämgaffel buren fullt synligt och oklanderligt sydda arbetsplagg",
		cleric: "en smidd vinkelhake i stål och läderförstärkta arbetsplagg"
	},
	"Forsetus": {
		clericPalette: "prydliga, skarpt hållna plagg i vitt och skiffergrått",
		worn: "en liten vinkelhake eller oslipad sten buren som amulett",
		bold: "en tydlig vinkelhake och oslipad sten synligt om halsen med rak, orubblig hållning",
		cleric: "en vinkelhake och oslipad sten i silvertråd som vittnar om prästämbetet"
	},
	"Khu'thal": {
		clericPalette: "karga, väderbitna plagg i skinn och grovt ylle helt utan lyx",
		worn: "synliga gamla ärr utan att dölja dem, med spänd hållning och en vaksam blick som sällan vilar",
		bold: "markerade ärr och mörka krigsmärken utan minsta spår av bekvämlighet eller lyx",
		cleric: "karga, odekorerade skinnplagg och ärr burna som heliga tecken"
	},
	"Confana": {
		clericPalette: "slitna, skavande plagg i askgrått och urblekt tyg",
		worn: "enkla, skavande plagg som medvetet lämnar gamla ärr oskyddade",
		bold: "grova, skavande tygband och blottade ärr utan minsta tecken på bekvämlighet",
		cleric: "askgrå, grova plagg och ärr burna öppet som vittnesbörd"
	},
	"Inganna": {
		clericPalette: "skuggiga, intetsägande plagg i mörkgrått och svart",
		worn: "inga synliga heliga tecken, men håller gärna ena handen dold i fickan och undviker direkt ögonkontakt",
		bold: "inga utåtriktade symboler, men har en påtagligt undvikande blick och ena handen ständigt gömd under manteln",
		cleric: "intetsägande, mörka plagg utan öppna symboler och en skarp, svårfångad blick",
		subtle: true
	},
	"Sanoo": {
		clericPalette: "oväntat färggranna, lekfulla plagg med skruvade detaljer",
		worn: "en udda detalj — som olikfärgade strumpor eller en liten bjällra dold i ärmen",
		bold: "kläder med en söm vänd utochin, olikfärgade strumpor och en liten bjällra som klirrar svagt vid varje gest",
		cleric: "udda, lekfullt vridna plagg och en liten bjällra som vittnar om prästämbetet"
	},
	"Izgimmer": {
		clericPalette: "djupblå och skymningsgrå plagg med diskreta geometriska sömmar",
		worn: "en smal silverhalvmåne runt en öppen skrift och en liten anteckningsbok med överskrivna marginaler",
		bold: "en blänkande halvmåne kring en öppen bok buren tydligt, jämte bläckfläckade fingrar och intensiv blick",
		cleric: "en silverhalvmåne runt en öppen skrift och diskreta geometriska sömmar på dräkten",
		subtle: true
	}
};

// ============================================================================
// 4. SWEDISH MORPHOLOGY & PHRASE FORMATTERS
// ============================================================================

function hairColorToNeutrum(color) {
	if (!color) return "brunt";
	const raw = String(color).trim();
	const lower = raw.toLowerCase();
	if (lower.startsWith("gråsprängd ")) {
		const rest = raw.slice("gråsprängd ".length);
		return "gråsprängt " + hairColorToNeutrum(rest);
	}
	if (lower.startsWith("gråsprängt ")) {
		const rest = raw.slice("gråsprängt ".length);
		return "gråsprängt " + hairColorToNeutrum(rest);
	}
	const map = {
		"svart": "svart",
		"mörkbrun": "mörkbrunt",
		"ljusbrun": "ljusbrunt",
		"brun": "brunt",
		"blond": "blont",
		"askblond": "askblont",
		"röd": "rött",
		"kastanj": "kastanjebrunt",
		"koppar": "kopparrött",
		"grå": "grått",
		"stålgrå": "stålgrått",
		"silvergrå": "silvergrått",
		"silver": "silverfärgat",
		"silvervit": "silvervitt",
		"vit": "vitt",
		"snövit": "snövitt",
		"gråvit": "gråvitt"
	};
	return map[lower] || lower;
}

function eyeColorToPlural(color) {
	if (!color) return "bruna";
	const lower = String(color).trim().toLowerCase();
	const map = {
		"brun": "bruna",
		"mörkbrun": "mörkbruna",
		"blå": "blå",
		"isblå": "isblå",
		"grön": "gröna",
		"grå": "grå",
		"stålgrå": "stålgrå",
		"silvergrå": "silvergrå",
		"hassel": "hasselnötsbruna",
		"bärnsten": "bärnstensfärgade",
		"svart": "svarta",
		"violett": "violetta"
	};
	return map[lower] || lower;
}

function formatHairPhrase(hairColor, hairStyle) {
	const c = hairColorToNeutrum(hairColor);
	const st = String(hairStyle || "").trim();
	const low = st.toLowerCase();

	if (!st) return c + " hår";
	if (low === "skalligt") return "skallig hjässa";
	if (low === "halvt skalligt") return "tunt, " + c + " hår kring en skallig hjässa";
	if (low === "tunn hårkrans") return "en tunn hårkrans av " + c + " hår";
	if (low === "högt hårfäste") return c + " hår och högt hårfäste";
	if (low === "snaggat") return "snaggat, " + c + " hår";
	if (low === "kortklippt") return "kortklippt, " + c + " hår";
	if (low === "axellångt") return "axellångt, " + c + " hår";
	if (low === "halvlångt") return "halvlångt, " + c + " hår";
	if (low === "rufsigt") return "rufsigt, " + c + " hår";
	if (low === "tillbakakammat") return "tillbakakammat, " + c + " hår";
	if (low === "vågigt") return "vågigt, " + c + " hår";
	if (low === "lockigt") return "lockigt, " + c + " hår";
	if (low === "tjockt och yvigt") return "tjockt, yvigt " + c + " hår";
	if (low === "oklippt och vildvuxet") return "vildvuxet, " + c + " hår";
	if (low === "långt och utsläppt") return "långt, utsläppt " + c + " hår";
	if (low === "rakt och stripigt") return "rakt, stripigt " + c + " hår";
	if (low === "flätat") return "flätat, " + c + " hår";
	if (low === "flätor") return c + " hår i flätor";
	if (low === "tjock fläta över axeln") return c + " hår i en tjock fläta över axeln";
	if (low === "inbakad fläta") return c + " hår i en inbakad fläta";
	if (low === "flätkrona") return c + " hår lagt i en flätkrona";
	if (low === "hästsvans") return c + " hår samlat i hästsvans";
	if (low === "knut i nacken" || low === "hårknut i nacken") return c + " hår uppsatt i en knut i nacken";
	if (low === "uppsatt med hårnålar") return c + " hår uppsatt med hårnålar";
	if (low === "halvuppsatt") return "halvuppsatt, " + c + " hår";
	if (low === "sidbena") return c + " hår i sidbena";
	if (low === "mittbena") return c + " hår i mittbena";
	if (low === "rakt med mittbena") return "rakt, " + c + " hår med mittbena";
	if (low === "rakt med sidbena") return "rakt, " + c + " hår med sidbena";
	return low + ", " + c + " hår";
}

function formatFacialHairPhrase(facialHair, hairColor) {
	if (!facialHair) return "";
	const low = String(facialHair).trim().toLowerCase();
	if (!low || low === "inget" || low === "renrakad") return "";
	// If hair is bald, attach color to beard naturally if provided
	return low;
}

function getRaceGenderNoun(race, gender) {
	const r = normalizeRace(race);
	const g = normalizeGender(gender);
	const isW = g === "Woman";
	switch (r) {
		case "Dwarf":    return isW ? { indef: "dvärgkvinna",     def: "dvärgkvinnan" }     : { indef: "dvärgman",       def: "dvärgen" };
		case "Elf":      return isW ? { indef: "alvkvinna",       def: "alvkvinnan" }       : { indef: "alvman",         def: "alven" };
		case "Half-elf": return isW ? { indef: "halvalvkvinna",   def: "halvalvkvinnan" }   : { indef: "halvalv",        def: "halvalven" };
		case "Halfling": return isW ? { indef: "halvlängdskvinna", def: "halvlängdskvinnan" } : { indef: "halvlängdsman", def: "halvlängdsmannen" };
		case "Gnome":    return isW ? { indef: "gnomkvinna",      def: "gnomkvinnan" }      : { indef: "gnomman",        def: "gnomen" };
		default:         return isW ? { indef: "kvinna",          def: "kvinnan" }          : { indef: "man",            def: "mannen" };
	}
}

function getAgeAdjective(tier, race) {
	const r = normalizeRace(race);
	const isElf = r === "Elf";
	switch (tier) {
		case "young":        return "ung";
		case "adult":        return "";
		case "early_middle": return isElf ? "mogen" : "medelålders";
		case "late_middle":  return isElf ? "tidlös" : "äldre medelålders";
		case "old":          return isElf ? "tidlöst åldrad" : "äldre";
		case "venerable":    return isElf ? "uråldrig" : "ålderstigen";
		case "ancient":      return isElf ? "urgammal" : "urgammal";
		default:             return "";
	}
}

function getStatureAdjective(stature, race) {
	const r = normalizeRace(race);
	if (stature === "short") {
		if (r === "Halfling" || r === "Gnome") return pick(["ovanligt småväxt", "nätt"]);
		if (r === "Dwarf") return pick(["lågvuxen", "kompakt"]);
		return pick(["kortvuxen", "lågvuxen"]);
	}
	if (stature === "tall") {
		if (r === "Dwarf" || r === "Halfling" || r === "Gnome") return "ovanligt högrest";
		return pick(["högrest", "reslig"]);
	}
	return "";
}

// ============================================================================
// 5. STEP 1 — RACE/GENDER NORMALIZED BUILD (bmiTier × effStr × CON)
// ============================================================================

function resolveBuild(metrics, st) {
	const { bmiTier, stature, race } = metrics;
	const { effStr, con } = st;

	// All buildPhrases are strictly pure pre-nominal Swedish adjectives (never trailing prepositions!)
	let buildPhrase;
	let buildLabel;

	if (bmiTier === "heavy") {
		if (effStr >= 15) {
			buildPhrase = pick([
				"bredaxlad och massivt muskulös",
				"grovlemmad och kraftigt byggd",
				"kompakt och massivt muskulös"
			]);
			buildLabel = "Massivt muskulös";
		} else if (effStr <= 9) {
			buildPhrase = pick([
				"korpulent och rundlagd",
				"mjukt och tungt byggd",
				"rundlagd och fyllig"
			]);
			buildLabel = "Korpulent / Rundlagd";
		} else {
			buildPhrase = pick([
				"stadigt och kraftigt byggd",
				"satt och bastant",
				"tungt och rejält byggd"
			]);
			buildLabel = "Kraftigt byggd";
		}
	} else if (bmiTier === "light") {
		if (effStr >= 15) {
			buildPhrase = pick([
				"mager och senig",
				"smal men senigt muskulös",
				"slank, skarpt skuren och senig"
			]);
			buildLabel = "Mager och senig";
		} else if (con <= 8) {
			buildPhrase = pick([
				"tärd och utmärglad",
				"bräcklig och påfallande späd",
				"magerlagd och skör"
			]);
			buildLabel = "Tärd / Bräcklig";
		} else if (effStr <= 8) {
			buildPhrase = pick([
				"spenslig och gänglig",
				"smalaxlad och späd",
				"finlemmad och spenslig"
			]);
			buildLabel = "Spenslig";
		} else {
			buildPhrase = pick([
				"slank och smärt",
				"smal och lättbyggd",
				"smärt och spänstig"
			]);
			buildLabel = "Slank";
		}
	} else {
		// medium BMI
		if (effStr >= 15) {
			buildPhrase = pick([
				"atletisk och vältränad",
				"spänstig och muskulöst byggd",
				"fast och kraftfullt byggd"
			]);
			buildLabel = "Atletisk / Muskulös";
		} else if (con <= 8 && effStr <= 10) {
			buildPhrase = pick([
				"klen och bräcklig",
				"tunn och svagbyggd"
			]);
			buildLabel = "Klen / Bräcklig";
		} else if (effStr <= 8) {
			buildPhrase = pick([
				"smalaxlad och spenslig",
				"finlemmad och klen"
			]);
			buildLabel = "Spenslig";
		} else {
			if (race === "Dwarf") {
				buildPhrase = pick(["kompakt och stadigt byggd", "satt och rejält byggd"]);
				buildLabel = "Kompakt / Stadig";
			} else if (race === "Elf") {
				buildPhrase = pick(["smärt och gracil", "lätt och smidigt byggd"]);
				buildLabel = "Smärt / Gracil";
			} else if (race === "Halfling") {
				buildPhrase = pick(["nätt och smidigt byggd", "lätt och proportionerligt byggd"]);
				buildLabel = "Nätt / Proportionerlig";
			} else {
				buildPhrase = pick(["jämnt och stadigt byggd", "proportionerligt byggd"]);
				buildLabel = "Normalbyggd";
			}
		}
	}

	const statureAdj = getStatureAdjective(stature, race);
	return { buildPhrase, buildLabel, statureAdj };
}

// ============================================================================
// 6. STEP 2 — STANDOUT STAT TELLS (SALIENCE BUDGET: 2–3 MOST EXTREME)
// ============================================================================

function salienceScore(val, bonus = 0) {
	const dist = Math.abs(val - 10.5);
	if (val >= 17 || val <= 5)  return 120 + dist * 6 + bonus;
	if (val >= 15 || val <= 7)  return 80 + dist * 6 + bonus;
	if (val === 14 || val === 8) return 40 + dist * 4 + bonus;
	return 0;
}

function buildSalientCandidates(st, hotness, ctx, pronouns) {
	const p = pronouns;
	const candidates = [];
	const hot = Number(hotness) > 0 ? Number(hotness) : 10;
	const isScholarly = ctx.className === "Wizard" || ctx.className === "Bard" || ctx.className === "Cleric" || ctx.isNoble;

	// --- CON ---
	const conScore = salienceScore(st.con, 4); // body/health is immediately visible
	if (conScore > 0) {
		if (st.con <= 6) {
			candidates.push({
				stat: "CON", polarity: "low", value: st.con, score: conScore, usesGaze: false,
				summary: "CON " + st.con + " (kroniskt sjuklig/andfådd)",
				clause: pick([
					"hyn är kroniskt sjuklig och glåmig med insjunkna kinder, och en torr, rosslande hosta får " + p.obj + " att verka ständigt andfådd",
					"ansiktet bär en sjuklig, gråblek ton med djupt insjunkna kinder och en klen, rosslande andhämtning"
				])
			});
		} else if (st.con <= 8) {
			candidates.push({
				stat: "CON", polarity: "low", value: st.con, score: conScore, usesGaze: false,
				summary: "CON " + st.con + " (glåmig/klen)",
				clause: pick([
					"hyn är påfallande glåmig och blek, och " + p.subj + " ger ett lätt andfått, klenare intryck",
					"en blek, lätt sjuklig hy och tunna skuggor under ögonen skvallrar om svag hälsa"
				])
			});
		} else if (st.con >= 17) {
			candidates.push({
				stat: "CON", polarity: "high", value: st.con, score: conScore, usesGaze: false,
				summary: "CON " + st.con + " (rå uthållighet)",
				clause: pick([
					"den väderbitna, friska rodnaden och kraftiga bröstkorgen utstrålar en närmast oförstörbar uthållighet",
					"väderbiten hy med frisk rodnad och tung, stadig andning vittnar om rå fysisk livskraft"
				])
			});
		} else {
			candidates.push({
				stat: "CON", polarity: "high", value: st.con, score: conScore, usesGaze: false,
				summary: "CON " + st.con + " (frisk/uthållig)",
				clause: pick([
					"en frisk rodnad i den väderbitna hyn och en stadig hållning utstrålar robust uthållighet",
					"den väderbitna, kärnfriska uppsynen antyder en kropp som tål både hårt väder och långa marscher"
				])
			});
		}
	}

	// --- DEX ---
	const dexScore = salienceScore(st.dex, 4);
	if (dexScore > 0) {
		if (st.dex <= 6) {
			candidates.push({
				stat: "DEX", polarity: "low", value: st.dex, score: dexScore, usesGaze: false,
				summary: "DEX " + st.dex + " (stel/puckelryggig/fumlig)",
				clause: pick([
					"hållningen är lätt puckelryggig och kantigt stel, med tungfotade steg och märkbart fumliga handrörelser",
					p.subj + " rör sig stelt och tungfotat med lätt kutig rygg och klumpiga, osäkra fingrar"
				])
			});
		} else if (st.dex <= 8) {
			candidates.push({
				stat: "DEX", polarity: "low", value: st.dex, score: dexScore, usesGaze: false,
				summary: "DEX " + st.dex + " (stel/tungfotad)",
				clause: pick([
					"rörelserna är en aning stela och kantiga, med tunga steg och något klumpiga händer",
					"hållningen är lätt stel och tungfotad, utan någon större smidighet i greppet"
				])
			});
		} else if (st.dex >= 17) {
			candidates.push({
				stat: "DEX", polarity: "high", value: st.dex, score: dexScore, usesGaze: false,
				summary: "DEX " + st.dex + " (flytande/kattlik smidighet)",
				clause: pick([
					"varje rörelse är ovanligt smidig och nästan flytande, med fjäderlätta steg och kvicka, knivskarpa fingrar",
					p.subj + " för sig med kattlik balans, ljudlösa steg och blixtsnabba, säkra handrörelser"
				])
			});
		} else {
			candidates.push({
				stat: "DEX", polarity: "high", value: st.dex, score: dexScore, usesGaze: false,
				summary: "DEX " + st.dex + " (smidig/lättfotad)",
				clause: pick([
					"stegen är fjäderlätta och rörelserna bär en spänstig, välavvägd smidighet",
					"kroppen rör sig med skarp balans, mjuka vändningar och kvicka fingrar"
				])
			});
		}
	}

	// --- PCP ---
	const pcpScore = salienceScore(st.pcp, 3);
	if (pcpScore > 0) {
		if (st.pcp <= 7) {
			candidates.push({
				stat: "PCP", polarity: "low", value: st.pcp, score: pcpScore, usesGaze: true,
				summary: "PCP " + st.pcp + " (drömmande/ouppmärksam)",
				clause: "blicken är drömmande och ouppmärksam, som om " + p.subj + " knappt registrerar vad som sker runt omkring",
				altClause: p.subj + " har en förströdd, ouppmärksam närvaro och tycks knappt lägga märke till rörelser i sin närhet"
			});
		} else if (st.pcp === 8) {
			candidates.push({
				stat: "PCP", polarity: "low", value: st.pcp, score: pcpScore, usesGaze: true,
				summary: "PCP " + st.pcp + " (lätt förströdd)",
				clause: "blicken dröjer ofta kvar i tomma intet, lätt ouppmärksam på omgivningen",
				altClause: p.subj + " verkar ofta lite förströdd och sen att märka detaljer runt omkring"
			});
		} else if (st.pcp >= 15) {
			candidates.push({
				stat: "PCP", polarity: "high", value: st.pcp, score: pcpScore, usesGaze: true,
				summary: "PCP " + st.pcp + " (vaksam/skannande)",
				clause: pick([
					"skarpa, vaksamma ögon söker ständigt och metodiskt av rummet, händer och utgångar",
					"uppspärrade, ytterst vaksamma ögon tycks registrera varje skugga, handrörelse och utgång i närheten"
				]),
				altClause: "en spänd vaksamhet gör att huvudet ständigt vrids mot minsta ljud eller rörelse i ögonvrån"
			});
		} else {
			candidates.push({
				stat: "PCP", polarity: "high", value: st.pcp, score: pcpScore, usesGaze: true,
				summary: "PCP " + st.pcp + " (uppmärksam)",
				clause: "vaksamma ögon följer tyst och uppmärksamt det mesta som händer i omgivningen",
				altClause: p.subj + " reagerar kvickt på små ljud och skiftningar i rummet"
			});
		}
	}

	// --- INT ---
	const intScore = salienceScore(st.int, 2);
	if (intScore > 0) {
		if (st.int <= 7) {
			candidates.push({
				stat: "INT", polarity: "low", value: st.int, score: intScore, usesGaze: true,
				summary: "INT " + st.int + " (tom/trög blick)",
				clause: pick([
					"blicken är tom och något dimmig, med ett trögt, lätt frånvarande uttryck inför vad som sker i rummet",
					"ett trögt, aningen tomt uttryck vilar i ansiktet och skvallrar om att " + p.subj + " är långsam att uppfatta skiftningar"
				]),
				altClause: "reaktionerna kommer märkbart långsamt, med en trög och lätt frånvarande uppsyn"
			});
		} else if (st.int === 8) {
			candidates.push({
				stat: "INT", polarity: "low", value: st.int, score: intScore, usesGaze: true,
				summary: "INT " + st.int + " (enkel/långsam uppsyn)",
				clause: "blicken är enkel och en smula trög, långsam att snappa upp subtila vändningar",
				altClause: "ett enkelt, lätt frånvarande uttryck antyder att abstrakta resonemang inte är " + p.poss + " styrka"
			});
		} else if (st.int >= 15) {
			candidates.push({
				stat: "INT", polarity: "high", value: st.int, score: intScore, usesGaze: true,
				summary: "INT " + st.int + " (skarp/analyserande)",
				clause: pick([
					"blicken är knivskarp och analyserande, som om " + p.subj + " ständigt väger detaljer och drar tysta slutsatser",
					"en skarpt granskande blick och koncentrerad panna vittnar om ett snabbt, beräknande sinne"
				]),
				altClause: isScholarly
					? "en koncentrerad panna och studievana, metodiska gester skvallrar om ett knivskarpt intellekt"
					: "en koncentrerad, skarpt eftertänksam panna skvallrar om ett ovanligt snabbt och analyserande sinne"
			});
		} else {
			candidates.push({
				stat: "INT", polarity: "high", value: st.int, score: intScore, usesGaze: true,
				summary: "INT " + st.int + " (klok/skarpsynt)",
				clause: "blicken är vaken och eftertänksamt prövande, med ett koncentrerat drag över pannan",
				altClause: "en klar, eftertänksam uppsyn antyder ett kvickt och metodiskt huvud"
			});
		}
	}

	// --- WIS ---
	const wisScore = salienceScore(st.wis, 2);
	if (wisScore > 0) {
		if (st.wis <= 7) {
			candidates.push({
				stat: "WIS", polarity: "low", value: st.wis, score: wisScore, usesGaze: true,
				summary: "WIS " + st.wis + " (rastlös/obetänksam)",
				clause: "blicken är rastlös, naiv och okoncentrerad, och kroppsspråket känns obetänksamt och lättdistraherat",
				altClause: "kroppsspråket är rastlöst, impulsivt och lättdistraherat, utan mycket eftertanke"
			});
		} else if (st.wis === 8) {
			candidates.push({
				stat: "WIS", polarity: "low", value: st.wis, score: wisScore, usesGaze: true,
				summary: "WIS " + st.wis + " (lättdistraherad)",
				clause: "blicken flackar en smula rastlöst och avslöjar ett impulsivt, obetänksamt sinnelag",
				altClause: "det vilar en lätt rastlös och obetänksam oro i " + p.poss + " kroppsspråk"
			});
		} else if (st.wis >= 15) {
			candidates.push({
				stat: "WIS", polarity: "high", value: st.wis, score: wisScore, usesGaze: true,
				summary: "WIS " + st.wis + " (djup/genomträngande)",
				clause: pick([
					"en lugn, djup och genomträngande blick vilar med en stillsam tyngd som tycks se rakt igenom fasader",
					"blicken är anmärkningsvärt samlad och djup, med ett lugn som verkar genomskåda lögner utan ansträngning"
				]),
				altClause: "en stillsam, samlad tyngd i hela uppträdandet ger intryck av djup livsvisdom och orubbligt omdöme"
			});
		} else {
			candidates.push({
				stat: "WIS", polarity: "high", value: st.wis, score: wisScore, usesGaze: true,
				summary: "WIS " + st.wis + " (samlad/klarsynt)",
				clause: "blicken är lugn och stadigt prövande, med en eftertänksam tyngd",
				altClause: "ett stillsamt, stadigt lugn vilar över " + p.poss + " hållning"
			});
		}
	}

	// --- CHA × HOTNESS SYNERGY ---
	const chaScore = salienceScore(st.cha, 3);
	const hotScore = salienceScore(hot, 0);
	const presenceScore = Math.max(chaScore, hotScore);
	if (presenceScore > 0) {
		const chaHigh = st.cha >= 14;
		const chaVeryHigh = st.cha >= 15;
		const chaLow = st.cha <= 8;
		const chaVeryLow = st.cha <= 7;
		const hotHigh = hot >= 15;
		const hotLow = hot <= 8;

		if (chaHigh && hotLow) {
			candidates.push({
				stat: "CHA", polarity: "high", value: st.cha, score: presenceScore + 5, usesGaze: false,
				summary: "CHA " + st.cha + " + Hotness " + hot + " (grovhuggen men magnetisk)",
				clause: "trots grovhuggna, föga fagra drag utstrålar " + p.subj + " en självklar, magnetisk pondus som genast drar blickarna till sig"
			});
		} else if (chaLow && hotHigh) {
			candidates.push({
				stat: "CHA", polarity: "low", value: st.cha, score: presenceScore + 5, usesGaze: false,
				summary: "CHA " + st.cha + " + Hotness " + hot + " (vacker men kylig)",
				clause: "trots slående vackra drag vilar något kyligt, stelt och otillgängligt över " + p.obj + " som håller folk på avstånd"
			});
		} else if (chaHigh && hotHigh) {
			candidates.push({
				stat: "CHA", polarity: "high", value: st.cha, score: presenceScore + 4, usesGaze: false,
				summary: "CHA " + st.cha + " + Hotness " + hot + " (strålande/magnetisk)",
				clause: "sällsynt vackra drag och en självklar, magnetisk värme får omgivningen att instinktivt vända blicken mot " + p.obj
			});
		} else if (chaVeryLow && hotLow) {
			candidates.push({
				stat: "CHA", polarity: "low", value: st.cha, score: presenceScore + 3, usesGaze: false,
				summary: "CHA " + st.cha + " + Hotness " + hot + " (sträv/frånstötande)",
				clause: "grova, kantiga drag och en avmätt, sträv närvaro gör det lätt obekvämt att dröja kvar i " + p.poss + " sällskap"
			});
		} else if (chaVeryHigh) {
			candidates.push({
				stat: "CHA", polarity: "high", value: st.cha, score: chaScore, usesGaze: false,
				summary: "CHA " + st.cha + " (magnetisk pondus)",
				clause: pick([
					p.subj + " utstrålar en självklar, magnetisk pondus och naturlig värme som genast tar plats i rummet",
					"en sällsynt auktoritet och smittande utstrålning gör att folk omkring " + p.obj + " instinktivt lyssnar"
				])
			});
		} else if (chaHigh) {
			candidates.push({
				stat: "CHA", polarity: "high", value: st.cha, score: chaScore, usesGaze: false,
				summary: "CHA " + st.cha + " (naturlig pondus)",
				clause: "det vilar en behaglig pondus och naturlig värme i " + p.poss + " uppträdande"
			});
		} else if (chaVeryLow) {
			candidates.push({
				stat: "CHA", polarity: "low", value: st.cha, score: chaScore, usesGaze: false,
				summary: "CHA " + st.cha + " (avmätt/sträv)",
				clause: pick([
					p.subj + " har en avmätt, sträv och lätt frånstötande utstrålning som skapar en obekväm distans",
					"en undvikande, obekväm och kantig närvaro gör att få söker sig nära " + p.obj + " i onödan"
				])
			});
		} else if (chaLow) {
			candidates.push({
				stat: "CHA", polarity: "low", value: st.cha, score: chaScore, usesGaze: false,
				summary: "CHA " + st.cha + " (obekväm/tillbakadragen)",
				clause: "det ligger något stelt och lätt avmätt över " + p.poss + " sätt att möta andra"
			});
		} else if (hotHigh) {
			candidates.push({
				stat: "HOT", polarity: "high", value: hot, score: hotScore, usesGaze: false,
				summary: "Hotness " + hot + " (påfallande vacker)",
				clause: "anletsdragen är ovanligt vackra och harmoniska och fångar lätt ögat"
			});
		} else if (hotLow) {
			candidates.push({
				stat: "HOT", polarity: "low", value: hot, score: hotScore, usesGaze: false,
				summary: "Hotness " + hot + " (grovhuggen)",
				clause: "ansiktet har grova, osymmetriska och hårt skurna drag"
			});
		}
	}

	// --- STR EXTREME ONLY (Build already covers normal high/low STR) ---
	if (st.effStr >= 17 || st.exceptionalStr) {
		candidates.push({
			stat: "STR", polarity: "high", value: st.strRaw, score: salienceScore(st.effStr, -6), usesGaze: false,
			summary: "STR " + st.strRaw + " (grova/ärrade nävar)",
			clause: pick([
				"grova, ärrade nävar och tjocka underarmar skvallrar om fruktansvärd muskelkraft",
				"stora, kraftfulla händer och seniga underarmar visar att " + p.subj + " kan böja järn om det kniper"
			])
		});
	} else if (st.effStr <= 6) {
		candidates.push({
			stat: "STR", polarity: "low", value: st.strRaw, score: salienceScore(st.effStr, -6), usesGaze: false,
			summary: "STR " + st.strRaw + " (veka armar)",
			clause: "de veka, spensliga armarna och smala handlederna ser helt ovana ut vid tyngre lyft"
		});
	}

	// Sort by salience descending
	candidates.sort((a, b) => b.score - a.score);

	// Select top 2–3 tells (3rd only if truly strong >= 75, i.e., >=15 or <=7)
	const selected = [];
	let gazeUsed = false;
	for (const c of candidates) {
		if (selected.length >= 3) break;
		if (selected.length === 2 && c.score < 75) break;

		const text = (c.usesGaze && gazeUsed && c.altClause) ? c.altClause : c.clause;
		if (c.usesGaze && text === c.clause) gazeUsed = true;

		selected.push({
			stat: c.stat,
			polarity: c.polarity,
			value: c.value,
			summary: c.summary,
			clause: text
		});
	}

	return selected;
}

// ============================================================================
// 7. STEP 3 — FAITH/ZEALOTRY, CIVILIAN ATTIRE VIBE & MICRO-TELL (NO ARMOR!)
// ============================================================================

function getFaithLevelKey(myFaith) {
	if (!myFaith) return "none";
	const f = String(myFaith).trim().toLowerCase();
	if (f.startsWith("fanatisk")) return "fanatisk";
	if (f.startsWith("zelotisk")) return "zelotisk";
	if (f.startsWith("hängiven")) return "hängiven";
	if (f.startsWith("troende")) return "troende";
	if (f.startsWith("vardagstroende")) return "vardagstroende";
	if (f.startsWith("passiv")) return "passiv";
	if (f.startsWith("ignorant")) return "ignorant";
	return "none";
}

function buildFaithPhrase(myGod, myFaith, className, pronouns) {
	if (!myGod || !GOD_MOTIFS[myGod]) return "";
	const faithKey = getFaithLevelKey(myFaith);
	const isCleric = className === "Cleric";
	const motif = GOD_MOTIFS[myGod];

	if (faithKey === "fanatisk") {
		if (motif.subtle && !isCleric) {
			return pronouns.subj + " bär " + motif.worn + ", och hela " + pronouns.poss + " hållning brinner av fanatisk övertygelse";
		}
		return pronouns.subj + " bär " + motif.bold + ", och hela uppträdandet vibrerar av fanatisk hängivenhet";
	}
	if (faithKey === "zelotisk") {
		if (motif.subtle && !isCleric) {
			return pronouns.subj + " bär " + motif.worn + " och utstrålar en ivrig, missionerande glöd";
		}
		return pronouns.subj + " bär " + motif.bold + ", åtföljt av en glödande, missionerande iver";
	}
	if (faithKey === "hängiven") {
		return pronouns.subj + " bär " + motif.worn;
	}
	if (isCleric) {
		return pronouns.subj + " bär " + motif.cleric;
	}
	return "";
}

function inferOccupationDetail(occupation) {
	if (!occupation) return "";
	const o = String(occupation).toLowerCase();
	if (o.includes("smed") || o.includes("blacksmith") || o.includes("armorer") || o.includes("weaponsmith")) {
		return "sotfläckade händer och ett grovt läderförkläde";
	}
	if (o.includes("mjölnare") || o.includes("bagare") || o.includes("miller") || o.includes("baker")) {
		return "mjöliga ärmar och ett vitt arbetsförkläde";
	}
	if (o.includes("vävare") || o.includes("skräddare") || o.includes("weaver") || o.includes("tailor")) {
		return "lösa garntrådar på ärmarna och en måttsnodd vid bältet";
	}
	if (o.includes("snickare") || o.includes("timmerman") || o.includes("carpenter") || o.includes("woodworker")) {
		return "sågspån i klädvecken och kådfläckade fingrar";
	}
	if (o.includes("bonde") || o.includes("jordbruk") || o.includes("farmer") || o.includes("herdsman")) {
		return "jordfläckade stövlar och solbrända underarmar";
	}
	if (o.includes("fiskare") || o.includes("sjöman") || o.includes("fisher") || o.includes("sailor")) {
		return "saltstänkta ärmslut och svag doft av tjära och hav";
	}
	if (o.includes("jägare") || o.includes("pälsjägare") || o.includes("hunter") || o.includes("trapper")) {
		return "torkade barr i klädvecken och väderbitna läderremmar";
	}
	if (o.includes("skrivare") || o.includes("lärd") || o.includes("scribe") || o.includes("sage")) {
		return "bläckfläckade manschetter och en liten skrivväska vid bältet";
	}
	if (o.includes("läkare") || o.includes("örtkunnig") || o.includes("apotek") || o.includes("herbalist") || o.includes("healer")) {
		return "en svag doft av torkade örter och små tygpåsar i bältet";
	}
	if (o.includes("bryggare") || o.includes("värdshus") || o.includes("krögare") || o.includes("brewer") || o.includes("innkeeper")) {
		return "ett fläckigt förkläde med svag doft av malt och vedrök";
	}
	if (o.includes("köpman") || o.includes("handels") || o.includes("merchant") || o.includes("trader")) {
		return "en tung läderpung vid bältet och välputsade spännen";
	}
	if (o.includes("målare") || o.includes("konstnär") || o.includes("painter") || o.includes("limner")) {
		return "färgfläckade manschetter och torkat pigment under naglarna";
	}
	if (o.includes("garvare") || o.includes("läder") || o.includes("tanner") || o.includes("leather")) {
		return "ett styvt arbetsförkläde och en skarp doft av garvat läder";
	}
	if (o.includes("gruv") || o.includes("stenhugg") || o.includes("miner") || o.includes("mason")) {
		return "stendamm i klädvecken och grova arbetsstövlar";
	}
	return "";
}

function buildCivilianAttirePhrase(ctx) {
	const social = String(ctx.socialTier || "").trim().toLowerCase();
	const isNoble = Boolean(ctx.isNoble) || social.includes("adlig") || social.includes("noble");
	const className = ctx.className || "Commoner";
	const climate = ctx.profile && ctx.profile.climate ? String(ctx.profile.climate).toLowerCase() : "";

	// Base garment quality driven by social tier
	let baseGarb;
	if (isNoble) {
		baseGarb = pick([
			"välskurna vardagsplagg i fint ylle med en diskret signetring",
			"dyrbara, smakfullt skurna kläder med broderade manschetter"
		]);
	} else if (social.includes("välbärg") || social.includes("wealthy")) {
		baseGarb = pick([
			"prydliga, välsydda vardagskläder i gott tyg",
			"välvårdade kläder i färgat ylle och putsade läderstövlar"
		]);
	} else if (social.includes("utblott") || social.includes("squalid")) {
		baseGarb = pick([
			"trasiga, fläckiga vardagspaltor och nötta skodon",
			"slitna, smutsiga kläder som sett långt bättre dagar"
		]);
	} else if (social.includes("fattig") || social.includes("poor")) {
		baseGarb = pick([
			"enkla, lappade vardagskläder i grovt vadmal",
			"slitna arbetskläder i ofärgat linne och vadmal"
		]);
	} else {
		baseGarb = pick([
			"rejäla, enkla vardagskläder i dämpat ylle",
			"rena, praktiska vardagskläder i ylle och linne"
		]);
	}

	// Class civilian palette override / flavor (ZERO armor or weapons!)
	let classGarb = "";
	if (className === "Wizard") {
		const spec = String(ctx.wizSpec || "").toLowerCase();
		if (spec.includes("necromancer")) {
			classGarb = "en vid, askgrå mantel och mörk tunika med djupa fickor";
		} else if (spec.includes("illusionist")) {
			classGarb = "en välskuren mantel med en oväntat skarp färgaccent i fodret";
		} else if (spec.includes("evoker") || spec.includes("invoker")) {
			classGarb = "en mörk, fotsid tunika med lätt svedda manschetter och komponentpåsar vid bältet";
		} else {
			classGarb = pick([
				"en vid, mörk mantel och fotsid tunika med bläckspår och små komponentpåsar i bältet",
				"en " + pick(["djupblå", "mörkgrå", "skiffergrå"]) + " tunika med rymliga fickor och svag doft av pergament och örter"
			]);
		}
	} else if (className === "Ranger" || className === "Druid") {
		classGarb = pick([
			"väderbitna vardagsplagg i mossa, bark och jordfärger som doftar svagt av barr och regn",
			"slitstarka kläder i skogens gröna och bruna toner, med torkad lera längs fållen"
		]);
	} else if (className === "Bard") {
		classGarb = pick([
			"välhållna vardagskläder med en iögonfallande broderad sjal och färgstark detalj",
			"smidiga, prydliga plagg med en tydlig färgaccent som lätt drar blickarna till sig"
		]);
	} else if (className === "Thief") {
		classGarb = pick([
			"diskreta, mörka vardagskläder utan skrymmande detaljer som lätt smälter in i en folkmassa",
			"enkla, mörktonade och smidiga kläder som inte drar onödig uppmärksamhet till sig"
		]);
	} else if (className === "Paladin") {
		classGarb = isNoble
			? "oklanderligt hållna, värdiga vardagsplagg med rak, disciplinerad hållning"
			: "rena, prydliga vardagskläder i dämpade, värdiga färger";
	} else if (className === "Cleric" && ctx.myGod && GOD_MOTIFS[ctx.myGod]) {
		classGarb = GOD_MOTIFS[ctx.myGod].clericPalette;
	}

	let garb = classGarb || baseGarb;

	// If noble + caster/bard/etc., blend noble touch seamlessly
	if (isNoble && classGarb && !classGarb.includes("signetring")) {
		garb += " av påfallande fint snitt";
	}

	// Climate nuance (Point 5 hook)
	if (climate.includes("cold") || climate.includes("arctic") || climate.includes("winter")) {
		garb += " under en tjock, pälskantad yllekappa";
	} else if (climate.includes("hot") || climate.includes("desert") || climate.includes("arid")) {
		garb += " i lätta, dammiga linnetyger gjorda för hettan";
	} else if (climate.includes("wet") || climate.includes("coast") || climate.includes("rain")) {
		garb += " och en vädertålig, saltblekt kappa";
	}

	// Occupation / Backgrounds.js clothingHint
	const occHintRaw = ctx.clothingHint || (ctx.background && ctx.background.clothingHint) || inferOccupationDetail(ctx.occupation);
	const occHint = occHintRaw ? String(occHintRaw).trim().replace(/\.+$/, "") : "";
	if (occHint) {
		const lowerHint = occHint.charAt(0).toLowerCase() + occHint.slice(1);
		// Avoid duplicating if the class garb already mentions the same keyword
		const alreadyHas = (lowerHint.includes("bläck") && garb.includes("bläck"))
			|| (lowerHint.includes("barr") && garb.includes("barr"));
		if (!alreadyHas) {
			garb += ", kompletterat med " + lowerHint;
		}
	}

	return garb;
}

function normalizeMicroTell(ctx) {
	const raw = (ctx.personality && ctx.personality.microTell) || ctx.microTell || "";
	if (!raw) return "";
	let s = String(raw).trim().replace(/\.+$/, "");
	if (!s) return "";
	return s.charAt(0).toLowerCase() + s.slice(1);
}

function normalizeVisibleFeature(vf) {
	if (!vf) return "";
	if (typeof vf === "string") return vf.trim();
	if (Array.isArray(vf)) {
		const first = vf.find(x => x && String(x).trim() && !String(x).toLowerCase().includes("inget"));
		return first ? String(first).trim() : "";
	}
	if (typeof vf === "object" && vf.visible !== false && vf.text) {
		return String(vf.text).trim();
	}
	return "";
}

function capitalize(str) {
	if (!str) return "";
	return str.charAt(0).toUpperCase() + str.slice(1);
}

function cleanSentence(str) {
	if (!str) return "";
	let s = str.replace(/\s+/g, " ").replace(/\s+,/g, ",").replace(/\s+\./g, ".").replace(/\.+/g, ".").trim();
	if (!s) return "";
	s = capitalize(s);
	if (!/[.!?]$/.test(s)) s += ".";
	return s;
}

function formatVisibleFeatureClause(vfText, pronouns) {
	if (!vfText) return "";
	const low = vfText.charAt(0).toLowerCase() + vfText.slice(1).replace(/\.+$/, "");
	if (low.startsWith("saknar ")) {
		return pronouns.subj + " " + low;
	}
	if (low.startsWith("ett ") || low.startsWith("en ")) {
		return low + " syns tydligt";
	}
	return pronouns.subj + " har " + low;
}

function formatMicroTellClause(microTell, pronouns) {
	if (!microTell) return "";
	if (/^(drar|biter|trummar|kliar|kniper|leker|fipplar|håller|tuggar|rätar|ler|nickar|kisar|rynkar)/.test(microTell)) {
		return pronouns.subj + " " + microTell;
	}
	if (microTell.startsWith("med ")) {
		return pronouns.subj + " möter omgivningen " + microTell;
	}
	return pronouns.subj + " möter omgivningen med " + microTell;
}

// ============================================================================
// 8. STEP 4 — VARIED, NATURAL SWEDISH READ-ALOUD COMPOSITION (2–4 SENTENCES)
// ============================================================================

/**
 * Generates an atmospheric, stat- and personality-driven Swedish read-aloud description
 * (2–4 sentences, ZERO combat armor/shields/weapons).
 *
 * @param {Object} ctx
 * @returns {{ readAloud: string, buildLabel: string, salientTells: Array }}
 */
function isOverrideVal(v) {
	if (v === undefined || v === null) return false;
	const s = String(v).trim();
	return s.length > 0 && s.toUpperCase() !== "RANDOM";
}

function generateAppearanceDescription(ctx) {
	const input = ctx || {};
	const race = normalizeRace(input.race);
	const gender = normalizeGender(input.gender);
	const pronouns = getPronouns(gender);
	const ageTier = getAgeTier(input.ageTier, input.ageCategory);
	const st = normalizeStats(input.stats);
	const metrics = getNormalizedBodyMetrics(race, gender, input.heightCm, input.weightKg);

	const hotnessVal = isOverrideVal(input.hotness) && !Number.isNaN(Number(input.hotness))
		? Number(input.hotness)
		: 10;

	const { buildPhrase, buildLabel, statureAdj } = resolveBuild(metrics, st);
	const salientTells = buildSalientCandidates(st, hotnessVal, input, pronouns);

	const noun = getRaceGenderNoun(race, gender);
	const ageAdj = getAgeAdjective(ageTier, race);

	// Hair, facial hair & eyes — honor explicit non-"RANDOM" overrides seamlessly (even e.g. beard on a Woman or colored hair on an Old NPC)
	const hairColor = isOverrideVal(input.hairColor) ? String(input.hairColor).trim() : pickHairColor(race, ageTier, input.profile);
	const hairStyle = isOverrideVal(input.hairStyle) ? String(input.hairStyle).trim() : pickHairstyle(gender, race, ageTier);
	const facialHair = isOverrideVal(input.facialHair) ? String(input.facialHair).trim() : pickFacialHair(gender, race, ageTier);
	const eyeColor = isOverrideVal(input.eyeColor) ? String(input.eyeColor).trim() : pickEyeColor(race, input.profile);
	const vfText = normalizeVisibleFeature(input.visibleFeature);

	const hairPhrase = formatHairPhrase(hairColor, hairStyle);
	const beardPhrase = formatFacialHairPhrase(facialHair, hairColor);
	const eyeAdj = eyeColorToPlural(eyeColor);

	// Keep pre-nominal descriptors crisp (avoid clunky 3-adjective stacks)
	const leadParts = [];
	if (ageAdj) leadParts.push(ageAdj);
	if (statureAdj && (!ageAdj || !ageAdj.includes(" "))) leadParts.push(statureAdj);
	leadParts.push(buildPhrase);
	const subjectDesc = "en " + leadParts.join(", ") + " " + noun.indef;

	// Hair + beard + eyes phrase
	const headDetails = [hairPhrase];
	if (beardPhrase) headDetails.push(beardPhrase);
	headDetails.push(eyeAdj + " ögon");
	const headSummary = headDetails.length === 3
		? headDetails[0] + ", " + headDetails[1] + " och " + headDetails[2]
		: headDetails[0] + " och " + headDetails[1];

	// Civilian attire, faith & micro-tell
	const attire = buildCivilianAttirePhrase(input);
	const faithPhrase = buildFaithPhrase(input.myGod, input.myFaith, input.className, pronouns);
	const microTell = normalizeMicroTell(input);

	// Compose Stat Tell sentence(s)
	const tellSentence = (() => {
		if (salientTells.length === 0) {
			const fallback = vfText
				? formatVisibleFeatureClause(vfText, pronouns) + ", men i övrigt ger " + pronouns.subj + " ett alldagligt och stillsamt intryck"
				: pronouns.subj + " ger ett alldagligt, sansat intryck utan några direkt extrema drag i hållning eller uppsyn";
			return cleanSentence(fallback);
		}
		if (salientTells.length === 1) {
			return cleanSentence(salientTells[0].clause);
		}
		if (salientTells.length === 2) {
			return cleanSentence(salientTells[0].clause + ", samtidigt som " + salientTells[1].clause);
		}
		return cleanSentence(salientTells[0].clause + ", medan " + salientTells[1].clause)
			+ " " + cleanSentence("Dessutom märks det tydligt: " + salientTells[2].clause);
	})();

	// Compose Attire + Faith + Feature/Micro-Tell sentence
	const buildClosingSentence = (includeFeature) => {
		const mainClause = pronouns.Subj + " bär " + attire;
		const extras = [];
		if (faithPhrase) extras.push(faithPhrase);
		if (microTell) extras.push(formatMicroTellClause(microTell, pronouns));
		if (includeFeature && vfText && salientTells.length > 0) {
			extras.push(formatVisibleFeatureClause(vfText, pronouns));
		}

		if (extras.length === 0) return cleanSentence(mainClause);
		if (extras.length === 1) return cleanSentence(mainClause + ", och " + extras[0]);
		if (extras.length === 2) {
			return cleanSentence(mainClause + "; " + extras[0]) + " " + cleanSentence(extras[1]);
		}
		return cleanSentence(mainClause + "; " + extras[0]) + " " + cleanSentence(extras[1] + ", och " + extras[2]);
	};

	// Rotate across 4 varied, natural Swedish prose templates
	const templateIdx = Math.floor(Math.random() * 4);
	let sentences = [];

	if (templateIdx === 0) {
		// Template A: Classic silhouette -> Stat tells -> Attire, faith & micro-tell
		const s1 = cleanSentence("Framför er står " + subjectDesc + " med " + headSummary);
		sentences = [s1, tellSentence, buildClosingSentence(true)];
	} else if (templateIdx === 1 && salientTells.length > 0) {
		// Template B: Lead with the #1 most standout stat tell -> Head/Eyes/Feature -> Attire & faith
		const s1 = cleanSentence("Redan vid första anblicken av " + subjectDesc + " märks det tydligt: " + salientTells[0].clause);
		const restTells = salientTells.slice(1);
		let s2Core = pronouns.Subj + " har " + headSummary;
		if (vfText) s2Core += ", och " + formatVisibleFeatureClause(vfText, pronouns);
		if (restTells.length === 1) {
			s2Core += " — " + restTells[0].clause;
		} else if (restTells.length >= 2) {
			s2Core += "; " + restTells[0].clause + ", medan " + restTells[1].clause;
		}
		sentences = [s1, cleanSentence(s2Core), buildClosingSentence(false)];
	} else if (templateIdx === 2) {
		// Template C: Civilian attire & silhouette first -> Tells -> Faith / Micro-tell / Feature
		const s1 = "Klädd i " + attire + " möter ni " + subjectDesc + " med " + headSummary;
		sentences = [cleanSentence(s1), tellSentence];
		const tailParts = [];
		if (faithPhrase) tailParts.push(faithPhrase);
		if (microTell) tailParts.push(formatMicroTellClause(microTell, pronouns));
		if (vfText && salientTells.length > 0) tailParts.push(formatVisibleFeatureClause(vfText, pronouns));
		if (tailParts.length === 1) {
			sentences.push(cleanSentence(tailParts[0]));
		} else if (tailParts.length >= 2) {
			if (tailParts[0].includes(" och ")) {
				sentences.push(cleanSentence(tailParts[0]) + " " + cleanSentence(tailParts[1]));
			} else {
				sentences.push(cleanSentence(tailParts[0] + ", och " + tailParts[1]));
			}
		}
	} else {
		// Template D: Crisp direct portrait -> Tells -> Everyday clothes & faith
		let s1;
		if (vfText && salientTells.length > 0) {
			const lowVf = vfText.replace(/\.+$/, "");
			if (lowVf.toLowerCase().startsWith("saknar ")) {
				s1 = capitalize(subjectDesc) + " med " + headSummary + ", som " + lowVf.toLowerCase();
			} else {
				s1 = capitalize(subjectDesc) + " med " + headSummary + ", samt " + lowVf.charAt(0).toLowerCase() + lowVf.slice(1);
			}
		} else {
			s1 = capitalize(subjectDesc) + " med " + headSummary;
		}
		sentences = [cleanSentence(s1), tellSentence, buildClosingSentence(false)];
	}

	const readAloud = sentences.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();

	return {
		readAloud,
		buildLabel,
		salientTells: salientTells.map(t => ({
			stat: t.stat,
			polarity: t.polarity,
			value: t.value,
			summary: t.summary
		}))
	};
}

module.exports = () => ({
	pickHairColor,
	pickHairstyle,
	pickFacialHair,
	pickEyeColor,
	pickVisibleFeature,
	generateAppearanceDescription,
	getAgeTier,
	parseEffectiveStrength,
	getNormalizedBodyMetrics,
	GOD_MOTIFS,
	PHB_BODY_BASELINES,
	HAIR_COLORS,
	EYE_COLORS,
	HAIR_STYLES_MAN,
	HAIR_STYLES_WOMAN,
	FACIAL_HAIR_STYLES
});
