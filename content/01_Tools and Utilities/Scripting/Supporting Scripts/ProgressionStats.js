
	const CONSTITUTION_DATA = {
	"Constitution": [
	{ score: 1, hitPointAdjustment: -3, systemShock: 25, resurrectionSurvival: 30, poisonSave: -2, regeneration: "Nil" },
	{ score: 2, hitPointAdjustment: -2, systemShock: 30, resurrectionSurvival: 35, poisonSave: -1, regeneration: "Nil" },
	{ score: 3, hitPointAdjustment: -2, systemShock: 35, resurrectionSurvival: 40, poisonSave: 0, regeneration: "Nil" },
	{ score: 4, hitPointAdjustment: -1, systemShock: 40, resurrectionSurvival: 45, poisonSave: 0, regeneration: "Nil" },
	{ score: 5, hitPointAdjustment: -1, systemShock: 45, resurrectionSurvival: 50, poisonSave: 0, regeneration: "Nil" },
	{ score: 6, hitPointAdjustment: -1, systemShock: 50, resurrectionSurvival: 55, poisonSave: 0, regeneration: "Nil" },
	{ score: 7, hitPointAdjustment: 0, systemShock: 55, resurrectionSurvival: 60, poisonSave: 0, regeneration: "Nil" },
	{ score: 8, hitPointAdjustment: 0, systemShock: 60, resurrectionSurvival: 65, poisonSave: 0, regeneration: "Nil" },
	{ score: 9, hitPointAdjustment: 0, systemShock: 65, resurrectionSurvival: 70, poisonSave: 0, regeneration: "Nil" },
	{ score: 10, hitPointAdjustment: 0, systemShock: 70, resurrectionSurvival: 75, poisonSave: 0, regeneration: "Nil" },
	{ score: 11, hitPointAdjustment: 0, systemShock: 75, resurrectionSurvival: 80, poisonSave: 0, regeneration: "Nil" },
	{ score: 12, hitPointAdjustment: 0, systemShock: 80, resurrectionSurvival: 85, poisonSave: 0, regeneration: "Nil" },
	{ score: 13, hitPointAdjustment: 0, systemShock: 85, resurrectionSurvival: 90, poisonSave: 0, regeneration: "Nil" },
	{ score: 14, hitPointAdjustment: 0, systemShock: 88, resurrectionSurvival: 92, poisonSave: 0, regeneration: "Nil" },
	{ score: 15, hitPointAdjustment: 1, systemShock: 90, resurrectionSurvival: 94, poisonSave: 0, regeneration: "Nil" },
	{ score: 16, hitPointAdjustment: 2, systemShock: 95, resurrectionSurvival: 96, poisonSave: 0, regeneration: "Nil" },
	{ score: 17, hitPointAdjustment: 2, warriorHpBonus: 3, systemShock: 97, resurrectionSurvival: 98, poisonSave: 0, regeneration: "Nil" },
	{ score: 18, hitPointAdjustment: 2, warriorHpBonus: 4, systemShock: 99, resurrectionSurvival: 100, poisonSave: 0, regeneration: "Nil" },
	{ score: 19, hitPointAdjustment: 2, warriorHpBonus: 5, systemShock: 99, resurrectionSurvival: 100, poisonSave: 1, regeneration: "Nil" },
	{ score: 20, hitPointAdjustment: 2, warriorHpBonus: 5, minHitDiceRoll: 2, systemShock: 99, resurrectionSurvival: 100, poisonSave: 1, regeneration: "1/6 turns" },
	{ score: 21, hitPointAdjustment: 2, warriorHpBonus: 6, minHitDiceRoll: 3, systemShock: 99, resurrectionSurvival: 100, poisonSave: 2, regeneration: "1/5 turns" },
	{ score: 22, hitPointAdjustment: 2, warriorHpBonus: 6, minHitDiceRoll: 3, systemShock: 99, resurrectionSurvival: 100, poisonSave: 2, regeneration: "1/4 turns" },
	{ score: 23, hitPointAdjustment: 2, warriorHpBonus: 6, minHitDiceRoll: 4, systemShock: 99, resurrectionSurvival: 100, poisonSave: 3, regeneration: "1/3 turns" },
	{ score: 24, hitPointAdjustment: 2, warriorHpBonus: 7, minHitDiceRoll: 4, systemShock: 99, resurrectionSurvival: 100, poisonSave: 3, regeneration: "1/2 turns" },
	{ score: 25, hitPointAdjustment: 2, warriorHpBonus: 7, minHitDiceRoll: 4, systemShock: 100, resurrectionSurvival: 100, poisonSave: 4, regeneration: "1/1 turn" }
	]
	};
	const STRENGTH_DATA = {
	"Strength": [
	    { score: "1", hitProb: -5, dmgAdj: -4, weightAllow: 1, maxPress: 3, openDoors: 1, bendBars: 0, notes: "" },
	    { score: "2", hitProb: -3, dmgAdj: -2, weightAllow: 1, maxPress: 5, openDoors: 1, bendBars: 0, notes: "" },
	    { score: "3", hitProb: -3, dmgAdj: -1, weightAllow: 5, maxPress: 10, openDoors: 2, bendBars: 0, notes: "" },
	    { score: "4-5", hitProb: -2, dmgAdj: -1, weightAllow: 10, maxPress: 25, openDoors: 3, bendBars: 0, notes: "" },
	    { score: "6-7", hitProb: -1, dmgAdj: "None", weightAllow: 20, maxPress: 55, openDoors: 4, bendBars: 0, notes: "" },
	    { score: "8-9", hitProb: "Normal", dmgAdj: "None", weightAllow: 35, maxPress: 90, openDoors: 5, bendBars: 1, notes: "" },
	    { score: "10-11", hitProb: "Normal", dmgAdj: "None", weightAllow: 40, maxPress: 115, openDoors: 6, bendBars: 2, notes: "" },
	    { score: "12-13", hitProb: "Normal", dmgAdj: "None", weightAllow: 45, maxPress: 140, openDoors: 7, bendBars: 4, notes: "" },
	    { score: "14-15", hitProb: "Normal", dmgAdj: "None", weightAllow: 55, maxPress: 170, openDoors: 8, bendBars: 7, notes: "" },
	    { score: "16", hitProb: "Normal", dmgAdj: 1, weightAllow: 70, maxPress: 195, openDoors: 9, bendBars: 10, notes: "" },
	    { score: "17", hitProb: 1, dmgAdj: 1, weightAllow: 85, maxPress: 220, openDoors: 10, bendBars: 13, notes: "" },
	    { score: "18", hitProb: 1, dmgAdj: 2, weightAllow: 110, maxPress: 255, openDoors: 11, bendBars: 16, notes: "" },
	    { score: "18/01-50", hitProb: 1, dmgAdj: 3, weightAllow: 135, maxPress: 280, openDoors: 12, bendBars: 20, notes: "" },
	    { score: "18/51-75", hitProb: 2, dmgAdj: 3, weightAllow: 160, maxPress: 305, openDoors: 13, bendBars: 25, notes: "" },
	    { score: "18/76-90", hitProb: 2, dmgAdj: 4, weightAllow: 185, maxPress: 330, openDoors: 14, bendBars: 30, notes: "" },
	    { score: "18/91-99", hitProb: 2, dmgAdj: 5, weightAllow: 235, maxPress: 380, openDoors: "15(3)", bendBars: 35, notes: "" },
	    { score: "18/00", hitProb: 3, dmgAdj: 6, weightAllow: 335, maxPress: 480, openDoors: "16(6)", bendBars: 40, notes: "" },
	    { score: "19", hitProb: 3, dmgAdj: 7, weightAllow: 485, maxPress: 640, openDoors: "16(8)", bendBars: 50, notes: "Hill Giant" },
	    { score: "20", hitProb: 3, dmgAdj: 8, weightAllow: 535, maxPress: 700, openDoors: "17(10)", bendBars: 60, notes: "Stone Giant" },
	    { score: "21", hitProb: 4, dmgAdj: 9, weightAllow: 635, maxPress: 810, openDoors: "17(12)", bendBars: 70, notes: "Frost Giant" },
	    { score: "22", hitProb: 4, dmgAdj: 10, weightAllow: 785, maxPress: 970, openDoors: "18(14)", bendBars: 80, notes: "Fire Giant" },
	    { score: "23", hitProb: 5, dmgAdj: 11, weightAllow: 935, maxPress: 1130, openDoors: "18(16)", bendBars: 90, notes: "Cloud Giant" },
	    { score: "24", hitProb: 6, dmgAdj: 12, weightAllow: 1235, maxPress: 1440, openDoors: "19(17)", bendBars: 95, notes: "Storm Giant" },
	    { score: "25", hitProb: 7, dmgAdj: 14, weightAllow: 1535, maxPress: 1750, openDoors: "19(18)", bendBars: 99, notes: "Titan" }
	]
	};
	const DEXTERITY_DATA = {
	"Dexterity": [
	    { score: "1", reactionAdj: -6, missileAttackAdj: -6, defensiveAdj: -5 },
	    { score: "2", reactionAdj: -4, missileAttackAdj: -4, defensiveAdj: -5 },
	    { score: "3", reactionAdj: -3, missileAttackAdj: -3, defensiveAdj: -4 },
	    { score: "4", reactionAdj: -2, missileAttackAdj: -2, defensiveAdj: -3 },
	    { score: "5", reactionAdj: -1, missileAttackAdj: -1, defensiveAdj: -2 },
	    { score: "6", reactionAdj: 0, missileAttackAdj: 0, defensiveAdj: -1 },
	    { score: "7", reactionAdj: 0, missileAttackAdj: 0, defensiveAdj: 0 },
	    { score: "8", reactionAdj: 0, missileAttackAdj: 0, defensiveAdj: 0 },
	    { score: "9", reactionAdj: 0, missileAttackAdj: 0, defensiveAdj: 0 },
	    { score: "10-14", reactionAdj: 0, missileAttackAdj: 0, defensiveAdj: 0 },
	    { score: "15", reactionAdj: 0, missileAttackAdj: 0, defensiveAdj: 1 },
	    { score: "16", reactionAdj: 1, missileAttackAdj: 1, defensiveAdj: 2 },
	    { score: "17", reactionAdj: 2, missileAttackAdj: 2, defensiveAdj: 3 },
	    { score: "18", reactionAdj: 2, missileAttackAdj: 2, defensiveAdj: 4 },
	    { score: "19", reactionAdj: 3, missileAttackAdj: 3, defensiveAdj: 4 },
	    { score: "20", reactionAdj: 3, missileAttackAdj: 3, defensiveAdj: 4 },
	    { score: "21", reactionAdj: 4, missileAttackAdj: 4, defensiveAdj: 5 },
	    { score: "22", reactionAdj: 4, missileAttackAdj: 4, defensiveAdj: 5 },
	    { score: "23", reactionAdj: 4, missileAttackAdj: 4, defensiveAdj: 5 },
	    { score: "24", reactionAdj: 5, missileAttackAdj: 5, defensiveAdj: 6 },
	    { score: "25", reactionAdj: 5, missileAttackAdj: 5, defensiveAdj: 6 }
	]
	};
	const INTELLIGENCE_DATA = {
	"Intelligence": [
	    { score: 1, languages: "0*", nonWeaponProficiencies: 0, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 2, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 3, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 4, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 5, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 6, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 7, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 8, languages: 1, nonWeaponProficiencies: 1, spellLevel: "--", chanceToLearn: "--", maxSpellsPerLevel: "--" },
	    { score: 9, languages: 2, nonWeaponProficiencies: 2, spellLevel: "4th", chanceToLearn: 35, maxSpellsPerLevel: 6 },
	    { score: 10, languages: 2, nonWeaponProficiencies: 2, spellLevel: "5th", chanceToLearn: 40, maxSpellsPerLevel: 7 },
	    { score: 11, languages: 2, nonWeaponProficiencies: 2, spellLevel: "5th", chanceToLearn: 45, maxSpellsPerLevel: 7 },
	    { score: 12, languages: 3, nonWeaponProficiencies: 3, spellLevel: "6th", chanceToLearn: 50, maxSpellsPerLevel: 7 },
	    { score: 13, languages: 3, nonWeaponProficiencies: 3, spellLevel: "6th", chanceToLearn: 55, maxSpellsPerLevel: 9 },
	    { score: 14, languages: 4, nonWeaponProficiencies: 4, spellLevel: "7th", chanceToLearn: 60, maxSpellsPerLevel: 9 },
	    { score: 15, languages: 4, nonWeaponProficiencies: 4, spellLevel: "7th", chanceToLearn: 65, maxSpellsPerLevel: 11 },
	    { score: 16, languages: 5, nonWeaponProficiencies: 5, spellLevel: "8th", chanceToLearn: 70, maxSpellsPerLevel: 11 },
	    { score: 17, languages: 6, nonWeaponProficiencies: 6, spellLevel: "8th", chanceToLearn: 75, maxSpellsPerLevel: 14 },
	    { score: 18, languages: 7, nonWeaponProficiencies: 7, spellLevel: "9th", chanceToLearn: 85, maxSpellsPerLevel: 18 },
	    { score: 19, languages: 8, nonWeaponProficiencies: 8, spellLevel: "9th", chanceToLearn: 95, maxSpellsPerLevel: "All" },
	    { score: 20, languages: 9, nonWeaponProficiencies: 9, spellLevel: "9th", chanceToLearn: 96, maxSpellsPerLevel: "All" },
	    { score: 21, languages: 10, nonWeaponProficiencies: 10, spellLevel: "9th", chanceToLearn: 97, maxSpellsPerLevel: "All" },
	    { score: 22, languages: 11, nonWeaponProficiencies: 11, spellLevel: "9th", chanceToLearn: 98, maxSpellsPerLevel: "All" },
	    { score: 23, languages: 12, nonWeaponProficiencies: 12, spellLevel: "9th", chanceToLearn: 99, maxSpellsPerLevel: "All" },
	    { score: 24, languages: 15, nonWeaponProficiencies: 15, spellLevel: "9th", chanceToLearn: 100, maxSpellsPerLevel: "All" },
	    { score: 25, languages: 20, nonWeaponProficiencies: 20, spellLevel: "9th", chanceToLearn: 100, maxSpellsPerLevel: "All" }
	]
	};
	const WISDOM_DATA = {
	"Wisdom": [
	    { score: 1, magicalDefenseAdj: -6, bonusSpells: "--", chanceOfSpellFailure: 80, spellImmunity: "--" },
	    { score: 2, magicalDefenseAdj: -4, bonusSpells: "--", chanceOfSpellFailure: 60, spellImmunity: "--" },
	    { score: 3, magicalDefenseAdj: -3, bonusSpells: "--", chanceOfSpellFailure: 50, spellImmunity: "--" },
	    { score: 4, magicalDefenseAdj: -2, bonusSpells: "--", chanceOfSpellFailure: 45, spellImmunity: "--" },
	    { score: 5, magicalDefenseAdj: -1, bonusSpells: "--", chanceOfSpellFailure: 40, spellImmunity: "--" },
	    { score: 6, magicalDefenseAdj: -1, bonusSpells: "--", chanceOfSpellFailure: 35, spellImmunity: "--" },
	    { score: 7, magicalDefenseAdj: -1, bonusSpells: "--", chanceOfSpellFailure: 30, spellImmunity: "--" },
	    { score: 8, magicalDefenseAdj: 0, bonusSpells: "--", chanceOfSpellFailure: 25, spellImmunity: "--" },
	    { score: 9, magicalDefenseAdj: 0, bonusSpells: 0, chanceOfSpellFailure: 20, spellImmunity: "--" },
	    { score: 10, magicalDefenseAdj: 0, bonusSpells: 0, chanceOfSpellFailure: 15, spellImmunity: "--" },
	    { score: 11, magicalDefenseAdj: 0, bonusSpells: 0, chanceOfSpellFailure: 10, spellImmunity: "--" },
	    { score: 12, magicalDefenseAdj: 0, bonusSpells: 0, chanceOfSpellFailure: 5, spellImmunity: "--" },
	    { score: 13, magicalDefenseAdj: 0, bonusSpells: "1st", chanceOfSpellFailure: 0, spellImmunity: "--" },
	    { score: 14, magicalDefenseAdj: 0, bonusSpells: "1st", chanceOfSpellFailure: 0, spellImmunity: "--" },
	    { score: 15, magicalDefenseAdj: 1, bonusSpells: "2nd", chanceOfSpellFailure: 0, spellImmunity: "--" },
	    { score: 16, magicalDefenseAdj: 2, bonusSpells: "2nd", chanceOfSpellFailure: 0, spellImmunity: "--" },
	    { score: 17, magicalDefenseAdj: 3, bonusSpells: "3rd", chanceOfSpellFailure: 0, spellImmunity: "--" },
	    { score: 18, magicalDefenseAdj: 4, bonusSpells: "4th", chanceOfSpellFailure: 0, spellImmunity: "--" },
	    { score: 19, magicalDefenseAdj: 4, bonusSpells: "1st, 3rd", chanceOfSpellFailure: 0, spellImmunity: "cause fear, charm person, command, friends, hypnotism" },
	    { score: 20, magicalDefenseAdj: 4, bonusSpells: "2nd, 4th", chanceOfSpellFailure: 0, spellImmunity: "forget, hold person, ray of enfeeblement, scare" },
	    { score: 21, magicalDefenseAdj: 4, bonusSpells: "3rd, 5th", chanceOfSpellFailure: 0, spellImmunity: "fear" },
	    { score: 22, magicalDefenseAdj: 4, bonusSpells: "4th, 5th", chanceOfSpellFailure: 0, spellImmunity: "charm monster, confusion, emotion, fumble, suggestion" },
	    { score: 23, magicalDefenseAdj: 4, bonusSpells: "1st, 6th", chanceOfSpellFailure: 0, spellImmunity: "chaos, feeblemind, hold, monster, magic jar, quest" },
	    { score: 24, magicalDefenseAdj: 4, bonusSpells: "5th, 6th", chanceOfSpellFailure: 0, spellImmunity: "geas, mass suggestion, rod of rulership" },
	    { score: 25, magicalDefenseAdj: 4, bonusSpells: "6th, 7th", chanceOfSpellFailure: 0, spellImmunity: "antipathy/sympathy, death spell, mass charm" }
	]
	};
	const CHARISMA_DATA = {
	"Charisma": [
	    { score: 1, maxHenchmen: 0, loyaltyBase: -8, reactionAdjustment: -7 },
	    { score: 2, maxHenchmen: 1, loyaltyBase: -7, reactionAdjustment: -6 },
	    { score: 3, maxHenchmen: 1, loyaltyBase: -6, reactionAdjustment: -5 },
	    { score: 4, maxHenchmen: 1, loyaltyBase: -5, reactionAdjustment: -4 },
	    { score: 5, maxHenchmen: 2, loyaltyBase: -4, reactionAdjustment: -3 },
	    { score: 6, maxHenchmen: 2, loyaltyBase: -3, reactionAdjustment: -2 },
	    { score: 7, maxHenchmen: 3, loyaltyBase: -2, reactionAdjustment: -1 },
	    { score: 8, maxHenchmen: 3, loyaltyBase: -1, reactionAdjustment: 0 },
	    { score: 9, maxHenchmen: 4, loyaltyBase: 0, reactionAdjustment: 0 },
	    { score: 10, maxHenchmen: 4, loyaltyBase: 0, reactionAdjustment: 0 },
	    { score: 11, maxHenchmen: 4, loyaltyBase: 0, reactionAdjustment: 0 },
	    { score: 12, maxHenchmen: 5, loyaltyBase: 0, reactionAdjustment: 0 },
	    { score: 13, maxHenchmen: 5, loyaltyBase: 0, reactionAdjustment: 1 },
	    { score: 14, maxHenchmen: 6, loyaltyBase: 1, reactionAdjustment: 2 },
	    { score: 15, maxHenchmen: 7, loyaltyBase: 3, reactionAdjustment: 3 },
	    { score: 16, maxHenchmen: 8, loyaltyBase: 4, reactionAdjustment: 5 },
	    { score: 17, maxHenchmen: 10, loyaltyBase: 6, reactionAdjustment: 6 },
	    { score: 18, maxHenchmen: 15, loyaltyBase: 8, reactionAdjustment: 7 },
	    { score: 19, maxHenchmen: 20, loyaltyBase: 10, reactionAdjustment: 8 },
	    { score: 20, maxHenchmen: 25, loyaltyBase: 12, reactionAdjustment: 9 },
	    { score: 21, maxHenchmen: 30, loyaltyBase: 14, reactionAdjustment: 10 },
	    { score: 22, maxHenchmen: 35, loyaltyBase: 16, reactionAdjustment: 11 },
	    { score: 23, maxHenchmen: 40, loyaltyBase: 18, reactionAdjustment: 12 },
	    { score: 24, maxHenchmen: 45, loyaltyBase: 20, reactionAdjustment: 13 },
	    { score: 25, maxHenchmen: 50, loyaltyBase: 20, reactionAdjustment: 14 }
	]
	};
	const PERCEPTION_DATA = {
	"Perception": [
	    { score: 1, illusionImmunity: "--", surpriseAdj: -6 },
	    { score: 2, illusionImmunity: "--", surpriseAdj: -4 },
	    { score: 3, illusionImmunity: "--", surpriseAdj: -3 },
	    { score: 4, illusionImmunity: "--", surpriseAdj: -2 },
	    { score: 5, illusionImmunity: "--", surpriseAdj: -1 },
	    { score: 6, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 7, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 8, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 9, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 10, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 11, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 12, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 13, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 14, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 15, illusionImmunity: "--", surpriseAdj: 0 },
	    { score: 16, illusionImmunity: "--", surpriseAdj: 1 },
	    { score: 17, illusionImmunity: "--", surpriseAdj: 2 },
	    { score: 18, illusionImmunity: "--", surpriseAdj: 2 },
	    { score: 19, illusionImmunity: "1st-level", surpriseAdj: 3 },
	    { score: 20, illusionImmunity: "2nd-level", surpriseAdj: 3 },
	    { score: 21, illusionImmunity: "3rd-level", surpriseAdj: 4 },
	    { score: 22, illusionImmunity: "4th-level", surpriseAdj: 4 },
	    { score: 23, illusionImmunity: "5th-level", surpriseAdj: 4 },
	    { score: 24, illusionImmunity: "6th-level", surpriseAdj: 5 },
	    { score: 25, illusionImmunity: "7th-level", surpriseAdj: 5 }
	]
	};
const SAVING_THROWS_DATA = {
    "Warrior": [
        { maxLvl: 2,  paralyzation: 14, rod: 16, petrification: 15, breath: 17, spell: 17 },
        { maxLvl: 4,  paralyzation: 13, rod: 15, petrification: 14, breath: 16, spell: 16 },
        { maxLvl: 6,  paralyzation: 11, rod: 13, petrification: 12, breath: 13, spell: 14 },
        { maxLvl: 8,  paralyzation: 10,  rod: 12, petrification: 11,  breath: 12, spell: 13 },
        { maxLvl: 10, paralyzation: 8,  rod: 10,  petrification: 9,  breath: 9, spell: 11 },
        { maxLvl: 12, paralyzation: 7,  rod: 9,  petrification: 8,  breath: 8,  spell: 10 },
        { maxLvl: 14, paralyzation: 5,  rod: 7,  petrification: 6,  breath: 5,  spell: 8 },
        { maxLvl: 16, paralyzation: 4,  rod: 6,  petrification: 5,  breath: 4,  spell: 7 },
        { maxLvl: 20, paralyzation: 3,  rod: 5,  petrification: 4,  breath: 4,  spell: 6 }
    ],
    "Priest": [
        { maxLvl: 3,  paralyzation: 10, rod: 14, petrification: 13, breath: 16, spell: 15 },
        { maxLvl: 6,  paralyzation: 9,  rod: 13, petrification: 12, breath: 15, spell: 14 },
        { maxLvl: 9,  paralyzation: 7,  rod: 11, petrification: 10, breath: 13, spell: 12 },
        { maxLvl: 12, paralyzation: 6,  rod: 10, petrification: 9,  breath: 12, spell: 11 },
        { maxLvl: 15, paralyzation: 5,  rod: 9,  petrification: 8,  breath: 11, spell: 10 },
        { maxLvl: 18, paralyzation: 4,  rod: 8,  petrification: 7,  breath: 10, spell: 9 },
        { maxLvl: 20, paralyzation: 2,  rod: 6,  petrification: 5,  breath: 8,  spell: 7 }
    ],
    "Rogue": [
        { maxLvl: 4,  paralyzation: 13, rod: 14, petrification: 12, breath: 16, spell: 15 },
        { maxLvl: 8,  paralyzation: 12, rod: 12, petrification: 11, breath: 15, spell: 13 },
        { maxLvl: 12, paralyzation: 11, rod: 10, petrification: 10,  breath: 14, spell: 11 },
        { maxLvl: 16, paralyzation: 10, rod: 8,  petrification: 9,  breath: 13, spell: 9 },
        { maxLvl: 20, paralyzation: 9,  rod: 6,  petrification: 8,  breath: 12,  spell: 7 }
    ],
    "Wizard": [
        { maxLvl: 5,  paralyzation: 14, rod: 11, petrification: 13, breath: 15, spell: 12 },
        { maxLvl: 10, paralyzation: 13, rod: 9,  petrification: 11, breath: 13, spell: 10 },
        { maxLvl: 15, paralyzation: 11, rod: 7,  petrification: 9,  breath: 11, spell: 8 },
        { maxLvl: 20, paralyzation: 10, rod: 5,  petrification: 7,  breath: 9,  spell: 6 }
    ],
    "Commoner": [
        { maxLvl: 20, paralyzation: 16, rod: 18, petrification: 17, breath: 20, spell: 19 }
    ]
};
const PROGRESSION_DATA = {
	"Priest": [
		{ level: 1, hitDice: "1", hitDiceType: "d8", attackBonus: 0 },
		{ level: 2, hitDice: "2", hitDiceType: "d8", attackBonus: 0 },
		{ level: 3, hitDice: "3", hitDiceType: "d8", attackBonus: 0 },
		{ level: 4, hitDice: "4", hitDiceType: "d8", attackBonus: 2 },
		{ level: 5, hitDice: "5", hitDiceType: "d8", attackBonus: 2 },
		{ level: 6, hitDice: "6", hitDiceType: "d8", attackBonus: 2 },
		{ level: 7, hitDice: "7", hitDiceType: "d8", attackBonus: 4 },
		{ level: 8, hitDice: "8", hitDiceType: "d8", attackBonus: 4 },
		{ level: 9, hitDice: "9", hitDiceType: "d8", attackBonus: 4 },
		{ level: 10, hitDice: "9+2", hitDiceType: "d8", attackBonus: 6 },
		{ level: 11, hitDice: "9+4", hitDiceType: "d8", attackBonus: 6 },
		{ level: 12, hitDice: "9+6", hitDiceType: "d8", attackBonus: 6 },
		{ level: 13, hitDice: "9+8", hitDiceType: "d8", attackBonus: 8 },
		{ level: 14, hitDice: "9+10", hitDiceType: "d8", attackBonus: 8 },
		{ level: 15, hitDice: "9+12", hitDiceType: "d8", attackBonus: 8 },
		{ level: 16, hitDice: "9+14", hitDiceType: "d8", attackBonus: 10 },
		{ level: 17, hitDice: "9+16", hitDiceType: "d8", attackBonus: 10 },
		{ level: 18, hitDice: "9+18", hitDiceType: "d8", attackBonus: 10 },
		{ level: 19, hitDice: "9+20", hitDiceType: "d8", attackBonus: 12 },
		{ level: 20, hitDice: "9+22", hitDiceType: "d8", attackBonus: 12 }
	],
	"Rogue": [
		{ level: 1, hitDice: "1", hitDiceType: "d8", attackBonus: 0 },
		{ level: 2, hitDice: "2", hitDiceType: "d8", attackBonus: 0 },
		{ level: 3, hitDice: "3", hitDiceType: "d8", attackBonus: 0 },
		{ level: 4, hitDice: "4", hitDiceType: "d8", attackBonus: 2 },
		{ level: 5, hitDice: "5", hitDiceType: "d8", attackBonus: 2 },
		{ level: 6, hitDice: "6", hitDiceType: "d8", attackBonus: 2 },
		{ level: 7, hitDice: "7", hitDiceType: "d8", attackBonus: 4 },
		{ level: 8, hitDice: "8", hitDiceType: "d8", attackBonus: 4 },
		{ level: 9, hitDice: "9", hitDiceType: "d8", attackBonus: 4 },
		{ level: 10, hitDice: "10", hitDiceType: "d8", attackBonus: 6 },
		{ level: 11, hitDice: "10+2", hitDiceType: "d8", attackBonus: 6 },
		{ level: 12, hitDice: "10+4", hitDiceType: "d8", attackBonus: 6 },
		{ level: 13, hitDice: "10+6", hitDiceType: "d8", attackBonus: 8 },
		{ level: 14, hitDice: "10+8", hitDiceType: "d8", attackBonus: 8 },
		{ level: 15, hitDice: "10+10", hitDiceType: "d8", attackBonus: 8 },
		{ level: 16, hitDice: "10+12", hitDiceType: "d8", attackBonus: 10 },
		{ level: 17, hitDice: "10+14", hitDiceType: "d8", attackBonus: 10 },
		{ level: 18, hitDice: "10+16", hitDiceType: "d8", attackBonus: 10 },
		{ level: 19, hitDice: "10+18", hitDiceType: "d8", attackBonus: 12 },
		{ level: 20, hitDice: "10+20", hitDiceType: "d8", attackBonus: 12 }
	],
	"Warrior": [
		{ level: 1, hitDice: "1", hitDiceType: "d10", attacksPerRound: "1", attackBonus: 0 },
		{ level: 2, hitDice: "2", hitDiceType: "d10", attacksPerRound: "1", attackBonus: 1 },
		{ level: 3, hitDice: "3", hitDiceType: "d10", attacksPerRound: "1", attackBonus: 2 },
		{ level: 4, hitDice: "4", hitDiceType: "d10", attacksPerRound: "1", attackBonus: 3 },
		{ level: 5, hitDice: "5", hitDiceType: "d10", attacksPerRound: "1", attackBonus: 4 },
		{ level: 6, hitDice: "6", hitDiceType: "d10", attacksPerRound: "1", attackBonus: 5 },
		{ level: 7, hitDice: "7", hitDiceType: "d10", attacksPerRound: "3/2", attackBonus: 6 },
		{ level: 8, hitDice: "8", hitDiceType: "d10", attacksPerRound: "3/2", attackBonus: 7 },
		{ level: 9, hitDice: "9", hitDiceType: "d10", attacksPerRound: "3/2", attackBonus: 8 },
		{ level: 10, hitDice: "9+3", hitDiceType: "d10", attacksPerRound: "3/2", attackBonus: 9 },
		{ level: 11, hitDice: "9+6", hitDiceType: "d10", attacksPerRound: "3/2", attackBonus: 10 },
		{ level: 12, hitDice: "9+9", hitDiceType: "d10", attacksPerRound: "3/2", attackBonus: 11 },
		{ level: 13, hitDice: "9+12", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 12 },
		{ level: 14, hitDice: "9+15", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 13 },
		{ level: 15, hitDice: "9+18", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 14 },
		{ level: 16, hitDice: "9+21", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 15 },
		{ level: 17, hitDice: "9+24", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 16 },
		{ level: 18, hitDice: "9+27", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 17 },
		{ level: 19, hitDice: "9+30", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 18 },
		{ level: 20, hitDice: "9+33", hitDiceType: "d10", attacksPerRound: "2", attackBonus: 19 }
	],
	"Wizard": [
		{ level: 1, hitDice: "1", hitDiceType: "d6", attackBonus: 0 },
		{ level: 2, hitDice: "2", hitDiceType: "d6", attackBonus: 0 },
		{ level: 3, hitDice: "3", hitDiceType: "d6", attackBonus: 0 },
		{ level: 4, hitDice: "4", hitDiceType: "d6", attackBonus: 1 },
		{ level: 5, hitDice: "5", hitDiceType: "d6", attackBonus: 1 },
		{ level: 6, hitDice: "6", hitDiceType: "d6", attackBonus: 1 },
		{ level: 7, hitDice: "7", hitDiceType: "d6", attackBonus: 2 },
		{ level: 8, hitDice: "8", hitDiceType: "d6", attackBonus: 2 },
		{ level: 9, hitDice: "9", hitDiceType: "d6", attackBonus: 2 },
		{ level: 10, hitDice: "10", hitDiceType: "d6", attackBonus: 3 },
		{ level: 11, hitDice: "10+1", hitDiceType: "d6", attackBonus: 3 },
		{ level: 12, hitDice: "10+2", hitDiceType: "d6", attackBonus: 3 },
		{ level: 13, hitDice: "10+3", hitDiceType: "d6", attackBonus: 4 },
		{ level: 14, hitDice: "10+4", hitDiceType: "d6", attackBonus: 4 },
		{ level: 15, hitDice: "10+5", hitDiceType: "d6", attackBonus: 4 },
		{ level: 16, hitDice: "10+6", hitDiceType: "d6", attackBonus: 5 },
		{ level: 17, hitDice: "10+7", hitDiceType: "d6", attackBonus: 5 },
		{ level: 18, hitDice: "10+8", hitDiceType: "d6", attackBonus: 5 },
		{ level: 19, hitDice: "10+9", hitDiceType: "d6", attackBonus: 6 },
		{ level: 20, hitDice: "10+10", hitDiceType: "d6", attackBonus: 6 }
	]
};
// PHB Table 7 / Koibu 2.n: Pre-adjustment racial ability min/max limits (applied BEFORE aging & racial adjustments)
const RACIAL_ABILITY_LIMITS = {
	"Human": {
		Strength: [3, 18], Dexterity: [3, 18], Constitution: [3, 18],
		Intelligence: [3, 18], Wisdom: [3, 18], Charisma: [3, 18], Pcp: [3, 18]
	},
	"Dwarf": {
		Strength: [8, 18], Dexterity: [3, 17], Constitution: [11, 18],
		Intelligence: [3, 18], Wisdom: [3, 18], Charisma: [3, 17], Pcp: [3, 18]
	},
	"Elf": {
		Strength: [3, 18], Dexterity: [6, 18], Constitution: [7, 18],
		Intelligence: [8, 18], Wisdom: [3, 18], Charisma: [8, 18], Pcp: [3, 18]
	},
	"Gnome": {
		Strength: [6, 18], Dexterity: [3, 18], Constitution: [8, 18],
		Intelligence: [6, 18], Wisdom: [3, 18], Charisma: [3, 18], Pcp: [3, 18]
	},
	"Half-elf": {
		Strength: [3, 18], Dexterity: [6, 18], Constitution: [6, 18],
		Intelligence: [4, 18], Wisdom: [3, 18], Charisma: [3, 18], Pcp: [3, 18]
	},
	"Halfling": {
		Strength: [7, 18], Dexterity: [7, 18], Constitution: [10, 18],
		Intelligence: [6, 18], Wisdom: [3, 17], Charisma: [3, 18], Pcp: [3, 18]
	}
};

// PHB Table 8: Racial ability score adjustments (applied AFTER limits & aging; may reach 19 or 2, except STR <= 18/00)
const RACIAL_ABILITY_ADJ = {
	"Human": {},
	"Dwarf": { Constitution: 1, Charisma: -1 },
	"Elf": { Dexterity: 1, Constitution: -1 },
	"Gnome": { Intelligence: 1, Wisdom: -1 },
	"Half-elf": {},
	"Halfling": { Dexterity: 1, Strength: -1 }
};

// PHB Table 9: Constitution saving throw bonus for Dwarf (rod/spell/poison), Halfling (rod/spell/poison), Gnome (rod/spell)
const RACIAL_CON_SAVE_BONUS = [
	{ min: 4,  max: 6,  bonus: 1 },
	{ min: 7,  max: 10, bonus: 2 },
	{ min: 11, max: 13, bonus: 3 },
	{ min: 14, max: 17, bonus: 4 },
	{ min: 18, max: 20, bonus: 5 }
];

// DMG Table 7 / Koibu 2.n: Racial class & level limits (Infinity = unlimited, 0 = class not allowed; Gnome Wizard = Illusionist only)
const RACIAL_LEVEL_LIMITS = {
	"Human":    { Fighter: Infinity, Paladin: Infinity, Ranger: Infinity, Cleric: Infinity, Druid: Infinity, Wizard: Infinity, Thief: Infinity, Bard: Infinity, Commoner: Infinity },
	"Dwarf":    { Fighter: 15, Paladin: 0, Ranger: 0,  Cleric: 10, Druid: 0, Wizard: 0,  Thief: 12, Bard: 0,        Commoner: Infinity },
	"Elf":      { Fighter: 12, Paladin: 0, Ranger: 15, Cleric: 12, Druid: 0, Wizard: 15, Thief: 12, Bard: 0,        Commoner: Infinity },
	"Gnome":    { Fighter: 11, Paladin: 0, Ranger: 0,  Cleric: 9,  Druid: 0, Wizard: 15, Thief: 13, Bard: 0,        Commoner: Infinity },
	"Half-elf": { Fighter: 14, Paladin: 0, Ranger: 16, Cleric: 14, Druid: 9, Wizard: 12, Thief: 12, Bard: Infinity, Commoner: Infinity },
	"Halfling": { Fighter: 9,  Paladin: 0, Ranger: 0,  Cleric: 8,  Druid: 0, Wizard: 0,  Thief: 15, Bard: 0,        Commoner: Infinity }
};

// PHB Table 61: Turning Undead (Paladins level 3+ turn as priests two levels lower; "T" = automatic turn, "D" = automatic destroy, "D*" = destroy + extra 2d4)
const TURN_UNDEAD_TABLE = [
	{ minLvl: 1,  maxLvl: 1,        label: "1",     targets: { Skeleton: "10", Zombie: "13", Ghoul: "16", Shadow: "19", Wight: "20", Ghast: "—",  Wraith: "—",  Mummy: "—",  Spectre: "—",  Vampire: "—",  Ghost: "—",  Lich: "—",  Special: "—"  } },
	{ minLvl: 2,  maxLvl: 2,        label: "2",     targets: { Skeleton: "7",  Zombie: "10", Ghoul: "13", Shadow: "16", Wight: "19", Ghast: "20", Wraith: "—",  Mummy: "—",  Spectre: "—",  Vampire: "—",  Ghost: "—",  Lich: "—",  Special: "—"  } },
	{ minLvl: 3,  maxLvl: 3,        label: "3",     targets: { Skeleton: "4",  Zombie: "7",  Ghoul: "10", Shadow: "13", Wight: "16", Ghast: "19", Wraith: "20", Mummy: "—",  Spectre: "—",  Vampire: "—",  Ghost: "—",  Lich: "—",  Special: "—"  } },
	{ minLvl: 4,  maxLvl: 4,        label: "4",     targets: { Skeleton: "T",  Zombie: "4",  Ghoul: "7",  Shadow: "10", Wight: "13", Ghast: "16", Wraith: "19", Mummy: "20", Spectre: "—",  Vampire: "—",  Ghost: "—",  Lich: "—",  Special: "—"  } },
	{ minLvl: 5,  maxLvl: 5,        label: "5",     targets: { Skeleton: "T",  Zombie: "T",  Ghoul: "4",  Shadow: "7",  Wight: "10", Ghast: "13", Wraith: "16", Mummy: "19", Spectre: "20", Vampire: "—",  Ghost: "—",  Lich: "—",  Special: "—"  } },
	{ minLvl: 6,  maxLvl: 6,        label: "6",     targets: { Skeleton: "D",  Zombie: "T",  Ghoul: "T",  Shadow: "4",  Wight: "7",  Ghast: "10", Wraith: "13", Mummy: "16", Spectre: "19", Vampire: "20", Ghost: "—",  Lich: "—",  Special: "—"  } },
	{ minLvl: 7,  maxLvl: 7,        label: "7",     targets: { Skeleton: "D",  Zombie: "D",  Ghoul: "T",  Shadow: "T",  Wight: "4",  Ghast: "7",  Wraith: "10", Mummy: "13", Spectre: "16", Vampire: "19", Ghost: "20", Lich: "—",  Special: "—"  } },
	{ minLvl: 8,  maxLvl: 8,        label: "8",     targets: { Skeleton: "D*", Zombie: "D",  Ghoul: "D",  Shadow: "T",  Wight: "T",  Ghast: "4",  Wraith: "7",  Mummy: "10", Spectre: "13", Vampire: "16", Ghost: "19", Lich: "20", Special: "—"  } },
	{ minLvl: 9,  maxLvl: 9,        label: "9",     targets: { Skeleton: "D*", Zombie: "D*", Ghoul: "D",  Shadow: "D",  Wight: "T",  Ghast: "T",  Wraith: "4",  Mummy: "7",  Spectre: "10", Vampire: "13", Ghost: "16", Lich: "19", Special: "20" } },
	{ minLvl: 10, maxLvl: 11,       label: "10-11", targets: { Skeleton: "D*", Zombie: "D*", Ghoul: "D*", Shadow: "D",  Wight: "D",  Ghast: "T",  Wraith: "T",  Mummy: "4",  Spectre: "7",  Vampire: "10", Ghost: "13", Lich: "16", Special: "19" } },
	{ minLvl: 12, maxLvl: 13,       label: "12-13", targets: { Skeleton: "D*", Zombie: "D*", Ghoul: "D*", Shadow: "D*", Wight: "D",  Ghast: "D",  Wraith: "T",  Mummy: "T",  Spectre: "4",  Vampire: "7",  Ghost: "10", Lich: "13", Special: "16" } },
	{ minLvl: 14, maxLvl: Infinity, label: "14+",   targets: { Skeleton: "D*", Zombie: "D*", Ghoul: "D*", Shadow: "D*", Wight: "D*", Ghast: "D",  Wraith: "D",  Mummy: "T",  Spectre: "T",  Vampire: "4",  Ghost: "7",  Lich: "10", Special: "13" } }
];

module.exports = () => {
    return {
        PROGRESSION_DATA,
		SAVING_THROWS_DATA,
		CONSTITUTION_DATA,
		STRENGTH_DATA,
		DEXTERITY_DATA,
		INTELLIGENCE_DATA,
		WISDOM_DATA,
		CHARISMA_DATA,
		PERCEPTION_DATA,
		RACIAL_ABILITY_LIMITS,
		RACIAL_ABILITY_ADJ,
		RACIAL_CON_SAVE_BONUS,
		RACIAL_LEVEL_LIMITS,
		TURN_UNDEAD_TABLE
    };
};