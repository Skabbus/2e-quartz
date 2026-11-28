// ===================== AD&D 2e NPC GENERATOR — NATIVE OBSIDIAN MODAL =====================
// Enkelfönsters Templater-modal byggd helt på tp.obsidian.Modal & tp.obsidian.Setting
// (inga externa plugins krävs). Exporterar: module.exports = () => ({ openNpcModal, DEFAULT_CONFIG })

const STAT_KEYS = [
	{ key: "Strength",     abbr: "STR" },
	{ key: "Dexterity",    abbr: "DEX" },
	{ key: "Constitution", abbr: "CON" },
	{ key: "Intelligence", abbr: "INT" },
	{ key: "Wisdom",       abbr: "WIS" },
	{ key: "Charisma",     abbr: "CHA" },
	{ key: "Pcp",          abbr: "PCP" }
];

const DEFAULT_STAT_OVERRIDES = Object.freeze({
	Strength: null,
	Dexterity: null,
	Constitution: null,
	Intelligence: null,
	Wisdom: null,
	Charisma: null,
	Pcp: null
});

const DEFAULT_CONFIG = Object.freeze({
	// Tab 1 — Grund & Klass
	customName: "",
	race: "RANDOM",
	gender: "RANDOM",
	className: "RANDOM",
	wizSchool: "RANDOM",
	level: "RANDOM",
	statMethod: "RANDOM",
	statOverrides: DEFAULT_STAT_OVERRIDES,

	// Tab 2 — Bakgrund & Tro
	socialTier: "RANDOM",
	occupationId: "RANDOM",
	spiceMode: "auto",
	god: "RANDOM",
	faith: "RANDOM",
	handedness: "RANDOM",

	// Tab 3 — Utseende & Personlighet
	ageCategory: "RANDOM",
	hotness: "RANDOM",
	hairColor: "RANDOM",
	hairStyle: "RANDOM",
	facialHair: "RANDOM",
	eyeColor: "RANDOM",
	sexuality: "RANDOM",
	alignment: "RANDOM",
	moralId: "RANDOM",
	temperamentId: "RANDOM",
	socialStyleId: "RANDOM",
	secretMode: "auto"
});

const AGE_CATEGORY_LABELS_SV = {
	"Young Adult": "Ung vuxen",
	"Adult": "Vuxen",
	"Middle Age": "Medelålders",
	"Early Middle Age": "Tidig medelålder",
	"Late Middle Age": "Sen medelålder",
	"Old": "Gammal",
	"Venerable": "Vördnadsvärd",
	"Ancient": "Uråldrig"
};

const HOTNESS_HINTS = {
	3: "3 – Starkt frånstötande",
	6: "6 – Oansenlig",
	10: "10 – Medel",
	14: "14 – Attraktiv",
	17: "17 – Slående vacker",
	18: "18 – Bländande"
};

const FALLBACK_OPTIONS = {
	races: ["Human", "Dwarf", "Elf", "Half-elf", "Halfling", "Gnome"],
	classes: ["Commoner", "Fighter", "Paladin", "Ranger", "Cleric", "Druid", "Wizard", "Thief", "Bard"],
	wizardSchools: ["Mage", "Abjurer", "Conjurer", "Diviner", "Enchanter", "Illusionist", "Invoker", "Necromancer", "Transmuter"],
	gods: [
		{ id: "Altumus",   label: "Altumus (Liv)" },
		{ id: "Urila",     label: "Urila (Död)" },
		{ id: "Reluna",    label: "Reluna (Tid & Öde)" },
		{ id: "Valentyia", label: "Valentyia (Kärlek)" },
		{ id: "Absuum",    label: "Absuum (Kunskap)" },
		{ id: "Catun",     label: "Catun (Styrka)" },
		{ id: "Zhok",      label: "Zhok (Kaos)" },
		{ id: "Vilfantur", label: "Vilfantur (Natur)" },
		{ id: "Neral",     label: "Neral (Familj)" },
		{ id: "Bolestus",  label: "Bolestus (Sjukdom)" },
		{ id: "Mercario",  label: "Mercario (Handel)" },
		{ id: "Zanatus",   label: "Zanatus (Hantverk)" },
		{ id: "Forsetus",  label: "Forsetus (Rättvisa)" },
		{ id: "Khu'thal",  label: "Khu'thal (Rädsla & Instinkt)" },
		{ id: "Confana",   label: "Confana (Lidande & Hopplöshet)" },
		{ id: "Inganna",   label: "Inganna (Bedrägeri & Mörker)" },
		{ id: "Sanoo",     label: "Sanoo (Galenskap & Spratt)" },
		{ id: "Izgimmer",  label: "Izgimmer (Magi)" }
	],
	faithLevels: [
		"Ignorant – känner till guden men bryr sig inte",
		"Passiv – följer traditioner men utan engagemang",
		"Vardagstroende – ber ibland, respekterar guden",
		"Troende – vördar sin gud och följer läran",
		"Hängiven – aktiv i kulten, offrar och ber regelbundet",
		"Zelotisk – missionerande, vill sprida tron",
		"Fanatisk – lever för sin gud, extremt hängiven"
	],
	ageCategories: ["Young Adult", "Adult", "Middle Age", "Old", "Venerable", "Ancient"],
	socialTiers: ["Utblottad", "Fattig", "Medelklass", "Välbärgad", "Adlig"],
	occupations: [
		{ id: "farmer",     label: "Bonde (Farmer)" },
		{ id: "blacksmith", label: "Smed (Blacksmith)" },
		{ id: "merchant",   label: "Köpman (Merchant)" },
		{ id: "weaver",     label: "Vävare (Weaver)" },
		{ id: "innkeeper",  label: "Värdshusvärd (Innkeeper)" }
	],
	hairColors: ["Svart", "Mörkbrun", "Brun", "Ljusbrun", "Röd", "Blond", "Grå", "Silver", "Vit"],
	hairStylesMan: ["Kortklippt", "Halvlångt", "Långt utsläppt", "Hästsvans", "Snaggat", "Flintskallig"],
	hairStylesWoman: ["Långt utsläppt", "Fläta", "Hög knut", "Axellångt", "Kortklippt", "Halvuppsatt"],
	facialHairStyles: ["Inget", "Skäggstubb", "Kort helskägg", "Långt helskägg", "Mustasch", "Pipskägg", "Flätat skägg"],
	eyeColors: ["Bruna", "Hasselbruna", "Gröna", "Blå", "Grå", "Bärnstensfärgade"],
	sexualities: [
		{ id: "Heterosexuell", label: "Heterosexuell" },
		{ id: "Bisexuell",     label: "Bisexuell" },
		{ id: "Homosexuell",   label: "Homosexuell" }
	],
	alignments: [
		{ id: "LG", label: "LG – Laglydig god" },
		{ id: "NG", label: "NG – Neutral god" },
		{ id: "CG", label: "CG – Kaotisk god" },
		{ id: "LN", label: "LN – Laglydig neutral" },
		{ id: "TN", label: "TN – Sann neutral" },
		{ id: "CN", label: "CN – Kaotisk neutral" },
		{ id: "LE", label: "LE – Laglydig ond" },
		{ id: "NE", label: "NE – Neutral ond" },
		{ id: "CE", label: "CE – Kaotisk ond" }
	],
	morals: [],
	temperaments: [],
	socialStyles: []
};

function cloneConfig(initial) {
	const base = Object.assign({}, DEFAULT_CONFIG, initial || {});
	base.statOverrides = Object.assign(
		{},
		DEFAULT_STAT_OVERRIDES,
		(initial && initial.statOverrides) ? initial.statOverrides : {}
	);
	return base;
}

function normalizeOptions(list, labelMapper) {
	if (!Array.isArray(list)) return [];
	return list.map(item => {
		if (item && typeof item === "object") {
			const id = String(item.id != null ? item.id : (item.value != null ? item.value : item.label || ""));
			const label = String(item.label != null ? item.label : id);
			return { id, label };
		}
		const id = String(item);
		const label = labelMapper ? labelMapper(id) : id;
		return { id, label };
	}).filter(opt => opt.id !== "");
}

function dedupeAndSort(arrA, arrB) {
	const map = new Map();
	for (const opt of [...normalizeOptions(arrA), ...normalizeOptions(arrB)]) {
		if (!map.has(opt.id)) map.set(opt.id, opt);
	}
	return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, "sv"));
}

function clampStat(raw, statKey) {
	if (raw === null || raw === undefined) return null;
	const str = String(raw).trim();
	if (str === "") return null;
	if (!statKey || statKey === "Strength") {
		const m = str.match(/^18\/(\d{1,3})$/);
		if (m) {
			const pct = parseInt(m[1], 10);
			if (pct === 0 || pct === 100) return "18/00";
			if (pct >= 1 && pct <= 99) return "18/" + String(pct).padStart(2, "0");
		}
	}
	const n = Number(str);
	if (!Number.isFinite(n)) return null;
	return Math.max(1, Math.min(25, Math.round(n)));
}

function createEl(parent, tag, opts) {
	const doc = (parent && parent.ownerDocument) || (typeof document !== "undefined" ? document : null);
	let el;
	if (doc && typeof doc.createElement === "function") {
		el = doc.createElement(tag);
		if (parent && typeof parent.appendChild === "function") parent.appendChild(el);
	} else if (parent && typeof parent.createEl === "function") {
		el = parent.createEl(tag);
	} else {
		throw new Error("NpcPromptModal: unable to create DOM element '" + tag + "'");
	}
	if (opts) {
		if (opts.cls) {
			const classes = String(opts.cls).trim().split(/\s+/).filter(Boolean);
			if (el.classList && typeof el.classList.add === "function") {
				classes.forEach(c => el.classList.add(c));
			} else {
				el.className = classes.join(" ");
			}
		}
		if (opts.text !== undefined && opts.text !== null) {
			el.textContent = String(opts.text);
		}
		if (opts.attrs) {
			for (const [k, v] of Object.entries(opts.attrs)) {
				if (v === false || v === null || v === undefined) continue;
				if (typeof el.setAttribute === "function") el.setAttribute(k, v === true ? "" : String(v));
				else el[k] = v;
			}
		}
	}
	return el;
}

function clearEl(el) {
	if (!el) return;
	if (typeof el.empty === "function") {
		el.empty();
	} else {
		while (el.firstChild) el.removeChild(el.firstChild);
	}
}

function toggleCls(el, cls, active) {
	if (!el) return;
	if (el.classList && typeof el.classList.toggle === "function") {
		el.classList.toggle(cls, !!active);
	} else if (el.classList) {
		if (active) el.classList.add(cls);
		else el.classList.remove(cls);
	}
}

const MODAL_CSS = `
.modal.npc-gen-modal {
	width: min(840px, 94vw);
	max-width: 94vw;
	max-height: 90vh;
	padding: 0;
	display: flex;
	flex-direction: column;
	overflow: hidden;
}
.npc-gen-modal .modal-content {
	display: flex;
	flex-direction: column;
	flex: 1 1 auto;
	min-height: 0;
	padding: 0;
	margin: 0;
	overflow: hidden;
}
.npc-gen-header {
	padding: 16px 44px 10px 20px;
	border-bottom: 1px solid var(--background-modifier-border);
	background: var(--background-primary);
}
.npc-gen-title {
	margin: 0 0 2px 0;
	font-size: 1.15em;
	font-weight: 700;
	color: var(--text-normal);
}
.npc-gen-subtitle {
	margin: 0;
	font-size: 0.82em;
	color: var(--text-muted);
}
.npc-gen-tabs {
	display: flex;
	gap: 4px;
	padding: 8px 20px 0 20px;
	background: var(--background-secondary);
	border-bottom: 1px solid var(--background-modifier-border);
	flex-shrink: 0;
}
.npc-gen-tab-btn {
	appearance: none;
	border: 1px solid transparent;
	border-bottom: none;
	border-radius: 6px 6px 0 0;
	background: transparent;
	color: var(--text-muted);
	font-size: 0.88em;
	font-weight: 600;
	padding: 7px 14px;
	cursor: pointer;
	display: inline-flex;
	align-items: center;
	gap: 4px;
	box-shadow: none;
	margin-bottom: -1px;
	transition: background 120ms ease, color 120ms ease;
}
.npc-gen-tab-btn:hover {
	color: var(--text-normal);
	background: var(--background-modifier-hover);
}
.npc-gen-tab-btn.is-active {
	background: var(--background-primary);
	color: var(--text-normal);
	border-color: var(--background-modifier-border);
	border-bottom: 2px solid var(--background-primary);
}
.npc-gen-tab-badge {
	font-size: 0.82em;
	font-weight: 700;
	color: var(--interactive-accent);
}
.npc-gen-tab-badge.is-empty {
	display: none;
}
.npc-gen-body {
	flex: 1 1 auto;
	overflow-y: auto;
	padding: 14px 20px 16px 20px;
	background: var(--background-primary);
}
.npc-gen-panel {
	display: none;
}
.npc-gen-panel.is-active {
	display: block;
}
.npc-gen-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 8px 12px;
}
@media (max-width: 640px) {
	.npc-gen-grid {
		grid-template-columns: 1fr;
	}
}
.npc-gen-span-2 {
	grid-column: 1 / -1;
}
.npc-gen-section-label {
	grid-column: 1 / -1;
	font-size: 0.76em;
	font-weight: 700;
	letter-spacing: 0.06em;
	text-transform: uppercase;
	color: var(--text-muted);
	margin: 4px 0 -2px 2px;
	padding-top: 4px;
	border-top: 1px solid var(--background-modifier-border);
}
.npc-gen-section-label.is-first {
	margin-top: 0;
	padding-top: 0;
	border-top: none;
}
.npc-gen-cell {
	background: var(--background-secondary);
	border: 1px solid var(--background-modifier-border);
	border-radius: 6px;
	padding: 8px 10px;
	transition: opacity 140ms ease, border-color 140ms ease, box-shadow 140ms ease;
}
.npc-gen-cell.is-dimmed {
	opacity: 0.56;
}
.npc-gen-cell.is-highlighted {
	border-color: var(--interactive-accent);
	box-shadow: 0 0 0 1px var(--interactive-accent);
}
.npc-gen-cell .setting-item {
	border: none;
	padding: 0;
	margin: 0;
	display: flex;
	flex-direction: column;
	align-items: stretch;
	gap: 5px;
}
.npc-gen-cell .setting-item-info {
	margin: 0;
	padding: 0;
}
.npc-gen-cell .setting-item-name {
	font-size: 0.85em;
	font-weight: 600;
	color: var(--text-normal);
	line-height: 1.25;
}
.npc-gen-cell .setting-item-description {
	font-size: 0.76em;
	color: var(--text-muted);
	margin-top: 1px;
	line-height: 1.25;
}
.npc-gen-cell .setting-item-control {
	width: 100%;
	display: flex;
	flex-direction: column;
	align-items: stretch;
	gap: 6px;
}
.npc-gen-cell select.dropdown,
.npc-gen-cell input[type="text"],
.npc-gen-cell input[type="search"] {
	width: 100%;
	box-sizing: border-box;
	font-size: 0.86em;
}
.npc-gen-occ-filter-row {
	display: flex;
	align-items: center;
	gap: 8px;
	margin-bottom: 6px;
}
.npc-gen-occ-filter-input {
	flex: 1 1 auto;
	font-size: 0.84em;
	padding: 4px 8px;
	border-radius: 4px;
	border: 1px solid var(--background-modifier-border);
	background: var(--background-primary);
	color: var(--text-normal);
}
.npc-gen-occ-count {
	font-size: 0.76em;
	color: var(--text-muted);
	white-space: nowrap;
}
.npc-gen-stats-header {
	display: flex;
	justify-content: space-between;
	align-items: baseline;
	margin-bottom: 6px;
}
.npc-gen-stats-title {
	font-size: 0.85em;
	font-weight: 600;
	color: var(--text-normal);
}
.npc-gen-stats-hint {
	font-size: 0.76em;
	color: var(--text-muted);
}
.npc-gen-stats-row {
	display: grid;
	grid-template-columns: repeat(7, minmax(0, 1fr));
	gap: 6px;
}
@media (max-width: 560px) {
	.npc-gen-stats-row {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
}
.npc-gen-stat-box {
	display: flex;
	flex-direction: column;
	align-items: center;
	gap: 3px;
}
.npc-gen-stat-label {
	font-size: 0.74em;
	font-weight: 700;
	letter-spacing: 0.04em;
	color: var(--text-muted);
}
.npc-gen-stat-input {
	width: 100%;
	box-sizing: border-box;
	text-align: center;
	padding: 4px 2px;
	font-size: 0.86em;
	border-radius: 4px;
	border: 1px solid var(--background-modifier-border);
	background: var(--background-primary);
	color: var(--text-normal);
}
.npc-gen-stat-input.is-filled {
	border-color: var(--interactive-accent);
	font-weight: 600;
}
.npc-gen-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	padding: 12px 20px;
	border-top: 1px solid var(--background-modifier-border);
	background: var(--background-secondary);
	flex-shrink: 0;
}
.npc-gen-summary {
	font-size: 0.82em;
	color: var(--text-muted);
}
.npc-gen-summary.has-overrides {
	color: var(--text-normal);
	font-weight: 500;
}
.npc-gen-actions {
	display: flex;
	align-items: center;
	gap: 8px;
}
.npc-gen-actions button {
	cursor: pointer;
	font-size: 0.88em;
	padding: 6px 14px;
}
`;

/**
 * Öppnar en inbyggd Obsidian-modal med 3 flikar för NPC-generering.
 * @param {object} tp       Templater-objektet (kräver tp.obsidian.Modal & tp.obsidian.Setting)
 * @param {object} app      Obsidian App-instans (valfri — faller tillbaka på tp.app / window.app)
 * @param {object} options  Dynamiska listor för dropdowns (alla har säkra fallbacks)
 * @returns {Promise<object | null>} Returnerar konfig-objekt eller null vid Avbryt/Escape/X
 */
function openNpcModal(tp, app, options) {
	const obsidian = tp && tp.obsidian;
	if (!obsidian || !obsidian.Modal || !obsidian.Setting) {
		return Promise.reject(new Error("NpcPromptModal: tp.obsidian.Modal och tp.obsidian.Setting krävs."));
	}

	const Modal = obsidian.Modal;
	const Setting = obsidian.Setting;
	const resolvedApp = app || (tp && tp.app) || (typeof window !== "undefined" ? window.app : undefined);
	const opts = options || {};

	// Normalisera alla dropdown-listor med säkra fallbacks
	const lists = {
		races: normalizeOptions(opts.races && opts.races.length ? opts.races : FALLBACK_OPTIONS.races),
		classes: normalizeOptions(opts.classes && opts.classes.length ? opts.classes : FALLBACK_OPTIONS.classes),
		wizardSchools: normalizeOptions(opts.wizardSchools && opts.wizardSchools.length ? opts.wizardSchools : FALLBACK_OPTIONS.wizardSchools),
		gods: normalizeOptions(opts.gods && opts.gods.length ? opts.gods : FALLBACK_OPTIONS.gods),
		faithLevels: normalizeOptions(opts.faithLevels && opts.faithLevels.length ? opts.faithLevels : FALLBACK_OPTIONS.faithLevels),
		ageCategories: normalizeOptions(
			opts.ageCategories && opts.ageCategories.length ? opts.ageCategories : FALLBACK_OPTIONS.ageCategories,
			id => AGE_CATEGORY_LABELS_SV[id] || id
		),
		socialTiers: normalizeOptions(opts.socialTiers && opts.socialTiers.length ? opts.socialTiers : FALLBACK_OPTIONS.socialTiers),
		occupations: normalizeOptions(opts.occupations && opts.occupations.length ? opts.occupations : FALLBACK_OPTIONS.occupations),
		hairColors: normalizeOptions(opts.hairColors && opts.hairColors.length ? opts.hairColors : FALLBACK_OPTIONS.hairColors),
		hairStylesMan: normalizeOptions(opts.hairStylesMan && opts.hairStylesMan.length ? opts.hairStylesMan : FALLBACK_OPTIONS.hairStylesMan),
		hairStylesWoman: normalizeOptions(opts.hairStylesWoman && opts.hairStylesWoman.length ? opts.hairStylesWoman : FALLBACK_OPTIONS.hairStylesWoman),
		facialHairStyles: normalizeOptions(opts.facialHairStyles && opts.facialHairStyles.length ? opts.facialHairStyles : FALLBACK_OPTIONS.facialHairStyles),
		eyeColors: normalizeOptions(opts.eyeColors && opts.eyeColors.length ? opts.eyeColors : FALLBACK_OPTIONS.eyeColors),
		sexualities: normalizeOptions(opts.sexualities && opts.sexualities.length ? opts.sexualities : FALLBACK_OPTIONS.sexualities),
		alignments: normalizeOptions(opts.alignments && opts.alignments.length ? opts.alignments : FALLBACK_OPTIONS.alignments),
		morals: normalizeOptions(opts.morals && opts.morals.length ? opts.morals : FALLBACK_OPTIONS.morals),
		temperaments: normalizeOptions(opts.temperaments && opts.temperaments.length ? opts.temperaments : FALLBACK_OPTIONS.temperaments),
		socialStyles: normalizeOptions(opts.socialStyles && opts.socialStyles.length ? opts.socialStyles : FALLBACK_OPTIONS.socialStyles)
	};
	lists.hairStylesAll = dedupeAndSort(lists.hairStylesMan, lists.hairStylesWoman);

	return new Promise(resolve => {
		let settled = false;
		function finish(result) {
			if (settled) return;
			settled = true;
			resolve(result);
		}

		class NpcGeneratorModal extends Modal {
			constructor(appInstance) {
				super(appInstance);
				this.state = cloneConfig(opts.initialConfig);
				this.activeTab = "basic";
				this.occFilter = "";
				this.controls = {};
				this.cells = {};
				this.settings = {};
				this.tabBtns = {};
				this.tabBadges = {};
				this.panels = {};
				this.statInputs = {};
				this.occFilterInput = null;
				this.occCountEl = null;
				this.summaryEl = null;
				this.generateBtn = null;
				this._onKeyDown = this._handleKeyDown.bind(this);
			}

			onOpen() {
				const modalEl = this.modalEl;
				const contentEl = this.contentEl;
				clearEl(contentEl);

				if (modalEl) {
					toggleCls(modalEl, "npc-gen-modal", true);
					if (typeof modalEl.setAttribute === "function") modalEl.setAttribute("tabindex", "-1");
					const styleEl = createEl(contentEl, "style", { text: MODAL_CSS });
					if (styleEl) styleEl.setAttribute && styleEl.setAttribute("data-npc-gen-style", "true");
					if (typeof modalEl.addEventListener === "function") {
						modalEl.addEventListener("keydown", this._onKeyDown);
					}
				}

				// --- Header ---
				const header = createEl(contentEl, "div", { cls: "npc-gen-header" });
				createEl(header, "h2", { cls: "npc-gen-title", text: "🎲 AD&D 2e NPC Generator" });
				createEl(header, "p", {
					cls: "npc-gen-subtitle",
					text: "Alla fält slumpas som standard — justera valfria inställningar eller tryck Enter för 1-klicksgenerering."
				});

				// --- Tab Bar ---
				const tabBar = createEl(contentEl, "div", {
					cls: "npc-gen-tabs",
					attrs: { role: "tablist" }
				});
				const tabDefs = [
					{ id: "basic",      label: "Grund & Klass" },
					{ id: "background", label: "Bakgrund & Tro" },
					{ id: "appearance", label: "Utseende & Personlighet" }
				];
				for (const t of tabDefs) {
					const btn = createEl(tabBar, "button", {
						cls: "npc-gen-tab-btn",
						attrs: { type: "button", role: "tab", "data-tab": t.id, "aria-selected": "false" }
					});
					createEl(btn, "span", { cls: "npc-gen-tab-label", text: t.label });
					const badge = createEl(btn, "span", { cls: "npc-gen-tab-badge is-empty", text: "" });
					btn.addEventListener("click", () => this._switchTab(t.id));
					this.tabBtns[t.id] = btn;
					this.tabBadges[t.id] = badge;
				}

				// --- Body & Panels ---
				const body = createEl(contentEl, "div", { cls: "npc-gen-body" });
				this.panels.basic      = createEl(body, "div", { cls: "npc-gen-panel", attrs: { role: "tabpanel", "data-panel": "basic" } });
				this.panels.background = createEl(body, "div", { cls: "npc-gen-panel", attrs: { role: "tabpanel", "data-panel": "background" } });
				this.panels.appearance = createEl(body, "div", { cls: "npc-gen-panel", attrs: { role: "tabpanel", "data-panel": "appearance" } });

				this._buildBasicTab(this.panels.basic);
				this._buildBackgroundTab(this.panels.background);
				this._buildAppearanceTab(this.panels.appearance);

				// --- Sticky Footer ---
				const footer = createEl(contentEl, "div", { cls: "npc-gen-footer" });
				this.summaryEl = createEl(footer, "span", { cls: "npc-gen-summary", text: "Alla fält slumpas" });
				const actions = createEl(footer, "div", { cls: "npc-gen-actions" });

				const cancelBtn = createEl(actions, "button", {
					cls: "npc-gen-btn-cancel",
					text: "Avbryt",
					attrs: { type: "button" }
				});
				cancelBtn.addEventListener("click", () => this.cancel());

				const resetBtn = createEl(actions, "button", {
					cls: "npc-gen-btn-reset",
					text: "↺ Återställ",
					attrs: { type: "button" }
				});
				resetBtn.addEventListener("click", () => this.resetAll());

				const genBtn = createEl(actions, "button", {
					cls: "mod-cta npc-gen-btn-generate",
					text: "🎲 Generera NPC",
					attrs: { type: "button" }
				});
				genBtn.addEventListener("click", () => this.submit());
				this.generateBtn = genBtn;

				// Initial UI sync
				this._switchTab("basic");
				this._syncDynamicStates();
				this._updateBadges();

				// Fokusera Generera-knappen så omedelbar Enter genererar direkt
				if (genBtn && typeof genBtn.focus === "function") {
					genBtn.focus();
				}
			}

			// ---------- TAB 1: GRUND & KLASS ----------
			_buildBasicTab(panel) {
				const grid = createEl(panel, "div", { cls: "npc-gen-grid" });

				// Custom Name (full width)
				const nameCell = createEl(grid, "div", { cls: "npc-gen-cell npc-gen-span-2" });
				this.cells.customName = nameCell;
				this.settings.customName = new Setting(nameCell)
					.setName("Namn")
					.setDesc("Valfritt eget namn — annars slumpas namn efter ras, kön & kultur")
					.addText(txt => {
						txt.setPlaceholder("Lämna tomt för slumpat namn...");
						txt.setValue(this.state.customName);
						txt.onChange(val => {
							this.state.customName = val;
							this._updateBadges();
						});
						this.controls.customName = txt;
					});

				// Race
				this._addDropdownCell(grid, {
					key: "race",
					name: "Ras",
					desc: "Spelbar AD&D 2e-ras",
					items: lists.races
				});

				// Gender
				this._addDropdownCell(grid, {
					key: "gender",
					name: "Kön",
					desc: "Påverkar namn, frisyrer och skäggväxt",
					items: [
						{ id: "Man", label: "Man" },
						{ id: "Woman", label: "Kvinna" }
					],
					onAfterChange: () => {
						this._rebuildHairStyleOptions();
						this._syncDynamicStates();
					}
				});

				// Class
				this._addDropdownCell(grid, {
					key: "className",
					name: "Klass",
					desc: "Yrkesklass eller Commoner (nivå 0)",
					items: lists.classes,
					onAfterChange: () => {
						this._syncDynamicStates();
					}
				});

				// Wizard School
				this._addDropdownCell(grid, {
					key: "wizSchool",
					name: "Magiskola (Wizard)",
					desc: "Aktiveras när Class = Wizard",
					items: lists.wizardSchools
				});

				// Level
				const levelItems = [];
				for (let lv = 0; lv <= 20; lv++) {
					levelItems.push({
						id: String(lv),
						label: lv === 0 ? "0 (Commoner)" : "Level " + lv
					});
				}
				this._addDropdownCell(grid, {
					key: "level",
					name: "Level",
					desc: "Lämna på Random för nivåfördelning",
					items: levelItems
				});

				// Stat Method
				this._addDropdownCell(grid, {
					key: "statMethod",
					name: "Grundegenskaper (metod)",
					desc: "3d6 för vanliga NPC:er, 4d6 drop lowest för hjältar",
					items: [
						{ id: "3d6", label: "3d6 (Klassisk)" },
						{ id: "4d6", label: "4d6 drop lowest (Hjälte)" }
					]
				});

				// Stat Overrides (compact 7-input horizontal row)
				const statCell = createEl(grid, "div", { cls: "npc-gen-cell npc-gen-span-2" });
				this.cells.statOverrides = statCell;
				const statHeader = createEl(statCell, "div", { cls: "npc-gen-stats-header" });
				createEl(statHeader, "span", { cls: "npc-gen-stats-title", text: "Lås grundegenskaper (valfritt)" });
				createEl(statHeader, "span", { cls: "npc-gen-stats-hint", text: "1–25 (STR även 18/xx) • lämna tomt för Auto" });

				const statRow = createEl(statCell, "div", { cls: "npc-gen-stats-row" });
				for (const s of STAT_KEYS) {
					const box = createEl(statRow, "div", { cls: "npc-gen-stat-box" });
					createEl(box, "label", {
						cls: "npc-gen-stat-label",
						text: s.abbr,
						attrs: { for: "npc-gen-stat-" + s.key }
					});
					const isStr = s.key === "Strength";
					const inputAttrs = isStr
						? {
							id: "npc-gen-stat-" + s.key,
							type: "text",
							inputmode: "text",
							placeholder: "Auto",
							"data-stat-key": s.key
						}
						: {
							id: "npc-gen-stat-" + s.key,
							type: "number",
							min: "1",
							max: "25",
							step: "1",
							placeholder: "Auto",
							"data-stat-key": s.key
						};
					const input = createEl(box, "input", {
						cls: "npc-gen-stat-input",
						attrs: inputAttrs
					});
					if (this.state.statOverrides[s.key] !== null && this.state.statOverrides[s.key] !== undefined) {
						input.value = String(this.state.statOverrides[s.key]);
						toggleCls(input, "is-filled", true);
					}
					input.addEventListener("input", () => {
						const raw = String(input.value || "").trim();
						if (raw === "") {
							this.state.statOverrides[s.key] = null;
							toggleCls(input, "is-filled", false);
						} else {
							const parsed = clampStat(raw, s.key);
							if (parsed !== null) {
								this.state.statOverrides[s.key] = parsed;
								toggleCls(input, "is-filled", true);
							}
						}
						this._updateBadges();
					});
					input.addEventListener("blur", () => {
						const clamped = clampStat(input.value, s.key);
						this.state.statOverrides[s.key] = clamped;
						input.value = clamped === null ? "" : String(clamped);
						toggleCls(input, "is-filled", clamped !== null);
						this._updateBadges();
					});
					this.statInputs[s.key] = input;
				}
			}

			// ---------- TAB 2: BAKGRUND & TRO ----------
			_buildBackgroundTab(panel) {
				const grid = createEl(panel, "div", { cls: "npc-gen-grid" });

				// Social Tier
				this._addDropdownCell(grid, {
					key: "socialTier",
					name: "Samhällsklass",
					desc: "Påverkar kläder, ekonomi, titel och bakgrund",
					items: lists.socialTiers
				});

				// Spice Mode
				this._addDropdownCell(grid, {
					key: "spiceMode",
					name: "Bakgrundskrydda",
					desc: "Styr hur jordnära eller dramatisk livshistorien blir",
					randomValue: "auto",
					randomLabel: "🎲 Balanserad (Auto)",
					items: [
						{ id: "plain",    label: "Helt vanlig (jordnära)" },
						{ id: "everyday", label: "Vardagstvist" },
						{ id: "spicy",    label: "Dramatisk / Kryddig" }
					]
				});

				// Occupation with live search filter (full width)
				const occCell = createEl(grid, "div", { cls: "npc-gen-cell npc-gen-span-2" });
				this.cells.occupationId = occCell;
				const occSetting = new Setting(occCell)
					.setName("Yrke / Bakgrund")
					.setDesc("Filtrera och välj bland samtliga yrken — styr även relaterade NWP och klädsel");
				this.settings.occupationId = occSetting;

				const filterRow = createEl(occSetting.controlEl || occCell, "div", { cls: "npc-gen-occ-filter-row" });
				const filterInput = createEl(filterRow, "input", {
					cls: "npc-gen-occ-filter-input",
					attrs: {
						type: "search",
						placeholder: "Sök bland " + lists.occupations.length + " yrken (t.ex. Vävare, Smed, Weaver)...",
						"data-no-enter-submit": "true"
					}
				});
				const countSpan = createEl(filterRow, "span", {
					cls: "npc-gen-occ-count",
					text: lists.occupations.length + " yrken"
				});
				this.occFilterInput = filterInput;
				this.occCountEl = countSpan;

				occSetting.addDropdown(dd => {
					this.controls.occupationId = dd;
					dd.onChange(val => {
						this.state.occupationId = val;
						this._updateBadges();
					});
				});
				this._populateOccupationOptions("");

				filterInput.addEventListener("input", () => {
					this.occFilter = filterInput.value || "";
					this._populateOccupationOptions(this.occFilter);
				});

				// God
				this._addDropdownCell(grid, {
					key: "god",
					name: "Gud / Patron",
					desc: "Kampanjens 18 gudar",
					items: lists.gods
				});

				// Faith
				this._addDropdownCell(grid, {
					key: "faith",
					name: "Trosnivå",
					desc: "Hur djupt hängiven NPC:n är sin gud",
					items: lists.faithLevels
				});

				// Handedness
				this._addDropdownCell(grid, {
					key: "handedness",
					name: "Händhet",
					desc: "Ranger blir normalt Ambidextrös om Random väljs",
					items: [
						{ id: "Högerhänt",   label: "Högerhänt" },
						{ id: "Vänsterhänt", label: "Vänsterhänt" },
						{ id: "Ambidextrös", label: "Ambidextrös" }
					]
				});
			}

			// ---------- TAB 3: UTSEENDE & PERSONLIGHET ----------
			_buildAppearanceTab(panel) {
				const grid = createEl(panel, "div", { cls: "npc-gen-grid" });

				createEl(grid, "div", { cls: "npc-gen-section-label is-first", text: "Utseende" });

				// Age Category
				this._addDropdownCell(grid, {
					key: "ageCategory",
					name: "Ålderskategori",
					desc: "Påverkar fysisk/mental åldring (Koibu 2.n)",
					items: lists.ageCategories
				});

				// Hotness
				const hotnessItems = [];
				for (let h = 3; h <= 18; h++) {
					hotnessItems.push({
						id: String(h),
						label: HOTNESS_HINTS[h] || String(h)
					});
				}
				this._addDropdownCell(grid, {
					key: "hotness",
					name: "Utseende (3–18)",
					desc: "Attraktivitet (3d6 om Random)",
					items: hotnessItems
				});

				// Hair Color
				this._addDropdownCell(grid, {
					key: "hairColor",
					name: "Hårfärg",
					desc: "Åsidosätter även automatisk gråning vid hög ålder",
					items: lists.hairColors
				});

				// Hair Style (dynamic based on gender)
				this._addDropdownCell(grid, {
					key: "hairStyle",
					name: "Frisyr",
					desc: "Anpassas automatiskt efter valt kön",
					items: this._getHairStyleList()
				});

				// Facial Hair (dimmed if gender === Woman)
				this._addDropdownCell(grid, {
					key: "facialHair",
					name: "Skägg / Ansiktshår",
					desc: "Slumpas efter ras & ålder om Random",
					items: lists.facialHairStyles
				});

				// Eye Color
				this._addDropdownCell(grid, {
					key: "eyeColor",
					name: "Ögonfärg",
					desc: "Slumpas rasbaserat om Random",
					items: lists.eyeColors
				});

				createEl(grid, "div", { cls: "npc-gen-section-label", text: "Personlighet & Hemlighet" });

				// Sexuality
				this._addDropdownCell(grid, {
					key: "sexuality",
					name: "Sexualitet",
					desc: "Slumpas viktat om Random",
					items: lists.sexualities
				});

				// Alignment
				this._addDropdownCell(grid, {
					key: "alignment",
					name: "Alignment",
					desc: "Moralisk och etisk livsåskådning",
					items: lists.alignments
				});

				// Moral
				this._addDropdownCell(grid, {
					key: "moralId",
					name: "Moralkompass",
					desc: "Värdering och drivkraft",
					items: lists.morals
				});

				// Temperament
				this._addDropdownCell(grid, {
					key: "temperamentId",
					name: "Temperament",
					desc: "Känslomässig grundton",
					items: lists.temperaments
				});

				// Social Style
				this._addDropdownCell(grid, {
					key: "socialStyleId",
					name: "Social stil",
					desc: "Hur NPC:n uppträder i samtal",
					items: lists.socialStyles
				});

				// Secret Mode
				this._addDropdownCell(grid, {
					key: "secretMode",
					name: "Hemlighet",
					desc: "Styr om och vilken typ av hemlighet NPC:n bär på",
					randomValue: "auto",
					randomLabel: "🎲 Auto (nivåbalanserad)",
					items: [
						{ id: "none",     label: "Ingen hemlighet" },
						{ id: "everyday", label: "Vardaglig hemlighet" },
						{ id: "dramatic", label: "Dramatisk hemlighet" }
					]
				});
			}

			// ---------- DROPDOWN HELPER ----------
			_addDropdownCell(grid, spec) {
				const cell = createEl(grid, "div", {
					cls: "npc-gen-cell" + (spec.span2 ? " npc-gen-span-2" : "")
				});
				this.cells[spec.key] = cell;
				const randomVal = spec.randomValue !== undefined ? spec.randomValue : "RANDOM";
				const randomLbl = spec.randomLabel || "🎲 Random";

				const setting = new Setting(cell)
					.setName(spec.name);
				if (spec.desc) setting.setDesc(spec.desc);

				setting.addDropdown(dd => {
					dd.addOption(randomVal, randomLbl);
					for (const item of (spec.items || [])) {
						dd.addOption(item.id, item.label);
					}
					dd.setValue(this.state[spec.key] != null ? String(this.state[spec.key]) : randomVal);
					dd.onChange(val => {
						this.state[spec.key] = val;
						if (typeof spec.onAfterChange === "function") spec.onAfterChange(val);
						this._updateBadges();
					});
					this.controls[spec.key] = dd;
				});
				this.settings[spec.key] = setting;
				return setting;
			}

			// ---------- DYNAMIC HELPERS ----------
			_getHairStyleList() {
				if (this.state.gender === "Man") return lists.hairStylesMan;
				if (this.state.gender === "Woman") return lists.hairStylesWoman;
				return lists.hairStylesAll;
			}

			_rebuildHairStyleOptions() {
				const dd = this.controls.hairStyle;
				if (!dd || !dd.selectEl) return;
				const styleList = this._getHairStyleList();
				const prev = this.state.hairStyle;
				clearEl(dd.selectEl);
				dd.addOption("RANDOM", "🎲 Random");
				let foundPrev = (prev === "RANDOM");
				for (const item of styleList) {
					dd.addOption(item.id, item.label);
					if (item.id === prev) foundPrev = true;
				}
				if (!foundPrev) {
					this.state.hairStyle = "RANDOM";
				}
				dd.setValue(this.state.hairStyle);
			}

			_populateOccupationOptions(query) {
				const dd = this.controls.occupationId;
				if (!dd || !dd.selectEl) return;
				const q = String(query || "").trim().toLowerCase();
				const matched = q
					? lists.occupations.filter(o =>
						o.label.toLowerCase().includes(q) || o.id.toLowerCase().includes(q)
					)
					: lists.occupations;

				clearEl(dd.selectEl);
				dd.addOption("RANDOM", "🎲 Random");

				const selectedId = this.state.occupationId;
				let selectedIncluded = (selectedId === "RANDOM");
				for (const o of matched) {
					dd.addOption(o.id, o.label);
					if (o.id === selectedId) selectedIncluded = true;
				}
				if (!selectedIncluded) {
					const existing = lists.occupations.find(o => o.id === selectedId);
					if (existing) dd.addOption(existing.id, existing.label + " (valt)");
				}
				dd.setValue(selectedId);

				if (this.occCountEl) {
					this.occCountEl.textContent = q
						? ("Visar " + matched.length + " av " + lists.occupations.length + " yrken")
						: (lists.occupations.length + " yrken");
				}
			}

			_syncDynamicStates() {
				// 1. Wizard School: endast aktiv & markerad när className === "Wizard"
				const isWiz = this.state.className === "Wizard";
				const wizCell = this.cells.wizSchool;
				const wizDd = this.controls.wizSchool;
				const wizSetting = this.settings.wizSchool;
				if (wizCell) {
					toggleCls(wizCell, "is-highlighted", isWiz);
					toggleCls(wizCell, "is-dimmed", !isWiz);
				}
				if (wizDd && typeof wizDd.setDisabled === "function") {
					wizDd.setDisabled(!isWiz);
				} else if (wizDd && wizDd.selectEl) {
					wizDd.selectEl.disabled = !isWiz;
				}
				if (wizSetting && typeof wizSetting.setDesc === "function") {
					wizSetting.setDesc(isWiz
						? "Välj magiskola / specialisering för Wizard"
						: "Aktiveras när Klass = Wizard"
					);
				}

				// 2. Level hint när Commoner är vald
				const isCommoner = this.state.className === "Commoner";
				const lvlSetting = this.settings.level;
				if (lvlSetting && typeof lvlSetting.setDesc === "function") {
					lvlSetting.setDesc(isCommoner
						? "Commoner är normalt Level 0 (manuell override tillåten)"
						: "Lämna på Random för nivåfördelning"
					);
				}

				// 3. Facial Hair: nedtonad när Woman är vald (men fortsatt valbar för t.ex. dvärg)
				const isWoman = this.state.gender === "Woman";
				const fhCell = this.cells.facialHair;
				const fhSetting = this.settings.facialHair;
				if (fhCell) toggleCls(fhCell, "is-dimmed", isWoman);
				if (fhSetting && typeof fhSetting.setDesc === "function") {
					fhSetting.setDesc(isWoman
						? "Ovanligt för kvinnor (kan ändå väljas, t.ex. dvärg)"
						: "Slumpas efter ras & ålder om Random"
					);
				}

				// 4. Hair style description based on gender
				const hsSetting = this.settings.hairStyle;
				if (hsSetting && typeof hsSetting.setDesc === "function") {
					if (this.state.gender === "Man") hsSetting.setDesc("Visar manliga frisyrer (" + lists.hairStylesMan.length + " st)");
					else if (this.state.gender === "Woman") hsSetting.setDesc("Visar kvinnliga frisyrer (" + lists.hairStylesWoman.length + " st)");
					else hsSetting.setDesc("Visar alla frisyrer (" + lists.hairStylesAll.length + " st) — filtreras om kön väljs");
				}
			}

			_switchTab(tabId) {
				this.activeTab = tabId;
				for (const id of Object.keys(this.tabBtns)) {
					const active = (id === tabId);
					toggleCls(this.tabBtns[id], "is-active", active);
					if (this.tabBtns[id] && typeof this.tabBtns[id].setAttribute === "function") {
						this.tabBtns[id].setAttribute("aria-selected", active ? "true" : "false");
					}
					toggleCls(this.panels[id], "is-active", active);
				}
			}

			_countOverrides() {
				const s = this.state;
				let basic = 0;
				if (String(s.customName || "").trim() !== "") basic++;
				if (s.race !== "RANDOM") basic++;
				if (s.gender !== "RANDOM") basic++;
				if (s.className !== "RANDOM") basic++;
				if (s.className === "Wizard" && s.wizSchool !== "RANDOM") basic++;
				if (s.level !== "RANDOM") basic++;
				if (s.statMethod !== "RANDOM") basic++;
				for (const st of STAT_KEYS) {
					if (s.statOverrides[st.key] !== null && s.statOverrides[st.key] !== undefined) basic++;
				}

				let background = 0;
				if (s.socialTier !== "RANDOM") background++;
				if (s.occupationId !== "RANDOM") background++;
				if (s.spiceMode !== "auto") background++;
				if (s.god !== "RANDOM") background++;
				if (s.faith !== "RANDOM") background++;
				if (s.handedness !== "RANDOM") background++;

				let appearance = 0;
				if (s.ageCategory !== "RANDOM") appearance++;
				if (s.hotness !== "RANDOM") appearance++;
				if (s.hairColor !== "RANDOM") appearance++;
				if (s.hairStyle !== "RANDOM") appearance++;
				if (s.facialHair !== "RANDOM") appearance++;
				if (s.eyeColor !== "RANDOM") appearance++;
				if (s.sexuality !== "RANDOM") appearance++;
				if (s.alignment !== "RANDOM") appearance++;
				if (s.moralId !== "RANDOM") appearance++;
				if (s.temperamentId !== "RANDOM") appearance++;
				if (s.socialStyleId !== "RANDOM") appearance++;
				if (s.secretMode !== "auto") appearance++;

				return { basic, background, appearance, total: basic + background + appearance };
			}

			_updateBadges() {
				const counts = this._countOverrides();
				for (const tabId of ["basic", "background", "appearance"]) {
					const badge = this.tabBadges[tabId];
					const n = counts[tabId];
					if (badge) {
						badge.textContent = n > 0 ? ("(" + n + ")") : "";
						toggleCls(badge, "is-empty", n === 0);
					}
				}
				if (this.summaryEl) {
					this.summaryEl.textContent = counts.total === 0
						? "Alla fält slumpas"
						: (counts.total === 1 ? "1 manuellt val aktivt" : (counts.total + " manuella val aktiva"));
					toggleCls(this.summaryEl, "has-overrides", counts.total > 0);
				}
			}

			resetAll() {
				this.state = cloneConfig(null);
				this.occFilter = "";

				if (this.controls.customName && typeof this.controls.customName.setValue === "function") {
					this.controls.customName.setValue("");
				}
				if (this.occFilterInput) {
					this.occFilterInput.value = "";
				}

				for (const st of STAT_KEYS) {
					const inp = this.statInputs[st.key];
					if (inp) {
						inp.value = "";
						toggleCls(inp, "is-filled", false);
					}
				}

				this._rebuildHairStyleOptions();
				this._populateOccupationOptions("");

				for (const [key, ctrl] of Object.entries(this.controls)) {
					if (key === "customName") continue;
					if (ctrl && typeof ctrl.setValue === "function") {
						ctrl.setValue(String(this.state[key]));
					}
				}

				this._syncDynamicStates();
				this._updateBadges();
			}

			_buildResult() {
				const s = this.state;
				const stats = {};
				for (const st of STAT_KEYS) {
					const inp = this.statInputs[st.key];
					stats[st.key] = inp ? clampStat(inp.value, st.key) : clampStat(s.statOverrides[st.key], st.key);
				}
				return {
					customName: String(s.customName || "").trim(),
					race: s.race || "RANDOM",
					gender: s.gender || "RANDOM",
					className: s.className || "RANDOM",
					wizSchool: (s.className === "Wizard") ? (s.wizSchool || "RANDOM") : "RANDOM",
					level: s.level || "RANDOM",
					statMethod: s.statMethod || "RANDOM",
					statOverrides: stats,

					socialTier: s.socialTier || "RANDOM",
					occupationId: s.occupationId || "RANDOM",
					spiceMode: s.spiceMode || "auto",
					god: s.god || "RANDOM",
					faith: s.faith || "RANDOM",
					handedness: s.handedness || "RANDOM",

					ageCategory: s.ageCategory || "RANDOM",
					hotness: s.hotness || "RANDOM",
					hairColor: s.hairColor || "RANDOM",
					hairStyle: s.hairStyle || "RANDOM",
					facialHair: s.facialHair || "RANDOM",
					eyeColor: s.eyeColor || "RANDOM",
					sexuality: s.sexuality || "RANDOM",
					alignment: s.alignment || "RANDOM",
					moralId: s.moralId || "RANDOM",
					temperamentId: s.temperamentId || "RANDOM",
					socialStyleId: s.socialStyleId || "RANDOM",
					secretMode: s.secretMode || "auto"
				};
			}

			submit() {
				finish(this._buildResult());
				this.close();
			}

			cancel() {
				finish(null);
				this.close();
			}

			_handleKeyDown(e) {
				if (!e) return;
				if (e.key === "Escape") {
					e.preventDefault && e.preventDefault();
					this.cancel();
					return;
				}
				if (e.key !== "Enter") return;
				if (e.isComposing || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;

				const target = e.target;
				if (target) {
					const tag = String(target.tagName || "").toUpperCase();
					if (tag === "BUTTON" || tag === "TEXTAREA") return;
					if (typeof target.getAttribute === "function") {
						if (target.getAttribute("data-no-enter-submit") === "true") return;
						if (target.getAttribute("role") === "tab") return;
					}
				}
				e.preventDefault && e.preventDefault();
				this.submit();
			}

			onClose() {
				if (this.modalEl && typeof this.modalEl.removeEventListener === "function") {
					this.modalEl.removeEventListener("keydown", this._onKeyDown);
				}
				clearEl(this.contentEl);
				finish(null);
			}
		}

		const modal = new NpcGeneratorModal(resolvedApp);
		modal.open();
	});
}

module.exports = () => ({ openNpcModal, DEFAULT_CONFIG });
