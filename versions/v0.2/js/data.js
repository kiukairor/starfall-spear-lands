// Static game data: world layout, player tuning, weapons, enemies, themes and zones.
// Balance tweaks should mostly happen in this file.
// Distances are in world units ("px"); the 3D renderer shows 40 px as 1 metre.

const WORLD = { zoneSize: 1000, cols: 4, rows: 4 };
WORLD.width = WORLD.zoneSize * WORLD.cols;
WORLD.height = WORLD.zoneSize * WORLD.rows;

const PLAYER = {
  speed: 230,
  radius: 16,
  baseHp: 100,
  hpPerLevel: 20,
  regenInOwnedLand: 6, // hp per second
  turnSpeed: 3.2, // radians per second when turning in behind-the-shoulder view
  dashSpeed: 720,
  dashTime: 0.16,
  dashCooldown: 0.9,
  invulnTime: 0.5,
  autoAimAngle: 0.9, // radians: enemies inside this cone are auto-targeted on attack
};

const ECONOMY = {
  potionPrice: 25,
  potionHeal: 50,
  maxPotions: 5,
  hpUpgradeBase: 60,
  hpUpgradeMax: 10,
  pursePrice: 250,
  incomeInterval: 10, // seconds
  incomePerTier: 4, // gold per land tier per interval
  conquestBonusPerTier: 50,
  deathGoldLoss: 0.25,
  weaponDropChance: 0.04,
  potionDropChance: 0.05,
  nightGoldBonus: 1.5,
  killMilestones: [10, 25, 50, 100, 175, 275, 400, 550, 750, 1000],
};

// Day/night cycle, in seconds. Night creatures appear during night and burn away at dawn.
const DAY_CYCLE = { length: 240, duskStart: 140, nightStart: 155, dawnStart: 220 };

// Rival warlords raid lands you own (never the Homestead).
const RAIDS = { firstDelay: 150, minInterval: 150, maxInterval: 240, defendTime: 60, soldiers: 3 };
const WARLORD_NAMES = ['Grimfang', 'Lady Morgra', 'Baron Vex', 'Ulfgar the Red', 'Sable Queen', 'Korrak', 'Duke Malric', 'Ysolde Ironhand'];

// Every weapon is a spear variant. tier = from which land tier it can drop.
// Extras: lifesteal, burn (dps), poison (dps), slow (s), stun (s), dayBonus / nightBonus (damage multiplier bonus).
const WEAPONS = {
  wooden_spear: { name: 'Wooden Spear', tier: 0, price: 0, damage: 10, reach: 70, width: 14, cooldown: 0.45, knockback: 220, shaft: '#9b6b3a', tip: '#c9c9c9', desc: 'A sharpened stick. Everyone starts somewhere.' },
  iron_spear: { name: 'Iron Spear', tier: 1, price: 60, damage: 16, reach: 75, width: 14, cooldown: 0.42, knockback: 240, shaft: '#6e4a2a', tip: '#e6e6e6', desc: 'A solid iron head that hits harder.' },
  swift_lance: { name: 'Swift Lance', tier: 1, price: 90, damage: 9, reach: 72, width: 12, cooldown: 0.24, knockback: 150, shaft: '#3d6b8f', tip: '#bfe3ff', desc: 'Light and fast. Strikes almost twice as often.' },
  long_pike: { name: 'Long Pike', tier: 2, price: 160, damage: 20, reach: 120, width: 12, cooldown: 0.55, knockback: 260, shaft: '#5a3d22', tip: '#d8d8d8', desc: 'Very long reach. Keeps enemies at a distance.' },
  trident: { name: 'Trident', tier: 2, price: 200, damage: 19, reach: 85, width: 34, cooldown: 0.48, knockback: 230, style: 'trident', shaft: '#2f6f6a', tip: '#7fe0d4', desc: 'Three prongs hit a wide area.' },
  venom_spear: { name: 'Venom Spear', tier: 2, price: 260, damage: 18, reach: 85, width: 14, cooldown: 0.4, knockback: 200, poison: 7, style: 'glow', glow: '#7dff4a', shaft: '#3a5a2a', tip: '#9dff6a', desc: 'Poisons enemies (7 damage/s).' },
  coral_trident: { name: 'Coral Trident', tier: 2, price: 300, damage: 24, reach: 90, width: 36, cooldown: 0.5, knockback: 320, style: 'trident', shaft: '#d8705a', tip: '#ffb0a0', desc: 'A wide, heavy trident from the sea.' },
  halberd: { name: 'Halberd', tier: 3, price: 380, damage: 34, reach: 100, width: 36, cooldown: 0.7, knockback: 380, style: 'halberd', shaft: '#4b3a2a', tip: '#cfcfcf', desc: 'A heavy axe-spear that sends foes flying.' },
  frost_spear: { name: 'Frost Spear', tier: 3, price: 450, damage: 30, reach: 95, width: 18, cooldown: 0.42, knockback: 240, slow: 2.0, style: 'glow', glow: '#8fe9ff', shaft: '#5a7fa8', tip: '#bff3ff', desc: 'Slows down every enemy it hits.' },
  bone_spear: { name: 'Bone Spear', tier: 3, price: 480, damage: 28, reach: 90, width: 16, cooldown: 0.4, knockback: 220, lifesteal: 0.15, shaft: '#e8e0c8', tip: '#fffbe8', desc: 'Heals you for 15% of the damage it deals.' },
  serpent_spear: { name: 'Serpent Spear', tier: 3, price: 520, damage: 22, reach: 85, width: 14, cooldown: 0.26, knockback: 170, poison: 8, style: 'glow', glow: '#3aff9a', shaft: '#2a6a3a', tip: '#5affb0', desc: 'Fast and venomous (8 poison/s).' },
  sun_spear: { name: 'Sun Spear', tier: 3, price: 560, damage: 36, reach: 95, width: 18, cooldown: 0.44, knockback: 250, dayBonus: 0.5, style: 'glow', glow: '#ffd23a', shaft: '#b8862e', tip: '#fff1a0', desc: '+50% damage during the day.' },
  moon_spear: { name: 'Moon Spear', tier: 4, price: 650, damage: 36, reach: 95, width: 18, cooldown: 0.44, knockback: 250, nightBonus: 0.6, style: 'glow', glow: '#b0a8ff', shaft: '#3a3a6a', tip: '#e0dcff', desc: '+60% damage at night.' },
  storm_spear: { name: 'Storm Spear', tier: 4, price: 750, damage: 40, reach: 100, width: 20, cooldown: 0.5, knockback: 300, stun: 0.7, style: 'glow', glow: '#6ac8ff', shaft: '#2a3a5a', tip: '#d0f0ff', desc: 'Stuns enemies for a moment.' },
  royal_lance: { name: 'Royal Lance', tier: 4, price: 850, damage: 48, reach: 135, width: 16, cooldown: 0.55, knockback: 340, shaft: '#2a2a5a', tip: '#ffd54a', desc: 'The knights\' finest. Huge reach.' },
  flame_spear: { name: 'Flame Spear', tier: 5, price: 1000, damage: 45, reach: 95, width: 18, cooldown: 0.4, knockback: 260, burn: 12, style: 'glow', glow: '#ff6a1a', shaft: '#5a2a1a', tip: '#ffb347', desc: 'Sets enemies on fire (12 damage/s).' },
  dragon_lance: { name: 'Dragon Lance', tier: 6, price: 1600, damage: 65, reach: 130, width: 26, cooldown: 0.42, knockback: 320, burn: 18, style: 'glow', glow: '#ff2a2a', shaft: '#3a1010', tip: '#ff4040', desc: 'Legendary. Forged in dragon fire.' },
};

// Model descriptors are interpreted by js/models.js.
// steals: 'gold' (grab gold and run) or 'weapon' (master thief). fly: hover height in metres.
const ENEMY_TYPES = {
  // --- day creatures and people ---
  slime: { name: 'Slime', hp: 22, speed: 70, damage: 6, radius: 15, gold: 3, mass: 1, aggro: 320, color: '#5fcf5a', model: { kind: 'slime', color: '#5fcf5a' } },
  goblin: { name: 'Goblin', hp: 30, speed: 125, damage: 8, radius: 14, gold: 5, mass: 1, aggro: 380, color: '#7aa53a',
    model: { kind: 'humanoid', scale: 0.7, skin: '#7aa53a', shirt: '#6b4a2a', pants: '#4a3420', ears: 'goblin', weapon: 'club', eyes: '#ffdf3a' } },
  wolf: { name: 'Wolf', hp: 45, speed: 165, damage: 11, radius: 16, gold: 8, mass: 1.2, aggro: 450, color: '#8a8f96', model: { kind: 'quadruped', color: '#8a8f96', eyes: '#ffcf3a' } },
  bandit: { name: 'Bandit', hp: 40, speed: 140, damage: 7, radius: 15, gold: 8, mass: 1, aggro: 420, color: '#5a4a3a', steals: 'gold', stealAmount: 20, human: true,
    model: { kind: 'humanoid', skin: '#d9a77a', shirt: '#5a4a3a', pants: '#3a3028', hat: 'bandana', hatColor: '#8a2a2a', weapon: 'dagger', mask: true } },
  archer: { name: 'Archer', hp: 38, speed: 90, damage: 6, radius: 15, gold: 9, mass: 1, aggro: 480, color: '#3a6a3a', human: true,
    ranged: { range: 340, cooldown: 1.8, speed: 340, damage: 8, color: '#d9c49a', kind: 'arrow' },
    model: { kind: 'humanoid', skin: '#e8b48a', shirt: '#3a6a3a', pants: '#4a3a2a', hat: 'hood', hatColor: '#2a4a2a', weapon: 'bow' } },
  crab: { name: 'Giant Crab', hp: 35, speed: 100, damage: 9, radius: 16, gold: 7, mass: 1.5, aggro: 300, color: '#e0603a', model: { kind: 'crab', color: '#e0603a' } },
  pirate: { name: 'Pirate', hp: 55, speed: 135, damage: 10, radius: 16, gold: 12, mass: 1.1, aggro: 420, color: '#2a2a2a', steals: 'gold', stealAmount: 35, human: true,
    model: { kind: 'humanoid', skin: '#c68a5c', shirt: '#f0f0f0', pants: '#2a3a6a', hat: 'pirate', hatColor: '#1a1a1a', beard: 'long', hairColor: '#2a1a10', weapon: 'sword' } },
  mushroom: { name: 'Shroomling', hp: 50, speed: 60, damage: 10, radius: 17, gold: 10, mass: 1.2, aggro: 300, color: '#d8403a',
    model: { kind: 'humanoid', scale: 0.85, skin: '#f0e0c0', shirt: '#f0e0c0', pants: '#c8b090', hat: 'mushroom', hatColor: '#d8403a', weapon: 'none', eyes: '#2a1a10' } },
  panther: { name: 'Panther', hp: 60, speed: 190, damage: 14, radius: 17, gold: 14, mass: 1.2, aggro: 460, color: '#2a2a32', model: { kind: 'quadruped', color: '#2a2a32', eyes: '#7dff4a', scale: 1.1 } },
  lizardman: { name: 'Lizardman', hp: 70, speed: 110, damage: 13, radius: 16, gold: 14, mass: 1.3, aggro: 400, color: '#4a8a5a',
    model: { kind: 'humanoid', skin: '#4a8a5a', shirt: '#6a5a3a', pants: '#4a8a5a', snout: true, tail: true, weapon: 'spear', eyes: '#ffdf3a' } },
  yeti: { name: 'Yeti', hp: 140, speed: 85, damage: 20, radius: 24, gold: 22, mass: 3, aggro: 380, color: '#e8f0f8',
    model: { kind: 'humanoid', scale: 1.35, bulk: 1.5, skin: '#9ab8d0', shirt: '#eef4fa', pants: '#eef4fa', fur: true, weapon: 'none', eyes: '#1a3a6a' } },
  ice_mage: { name: 'Ice Mage', hp: 60, speed: 80, damage: 8, radius: 15, gold: 18, mass: 1, aggro: 460, color: '#6ab0e0', human: true,
    ranged: { range: 320, cooldown: 2.0, speed: 280, damage: 12, color: '#bff3ff', kind: 'orb' },
    model: { kind: 'humanoid', skin: '#f0d8c8', shirt: '#4a7ab0', pants: '#2a4a7a', hat: 'wizard', hatColor: '#4a7ab0', beard: 'long', hairColor: '#e8e8f0', weapon: 'staff', staffGlow: '#8fe9ff' } },
  skeleton_archer: { name: 'Skeleton Archer', hp: 55, speed: 80, damage: 8, radius: 14, gold: 15, mass: 1, aggro: 480, color: '#e9e4d4',
    ranged: { range: 340, cooldown: 1.8, speed: 340, damage: 10, color: '#d9c49a', kind: 'arrow' },
    model: { kind: 'humanoid', skeleton: true, skin: '#e9e4d4', shirt: '#e9e4d4', pants: '#e9e4d4', weapon: 'bow', eyes: '#ff4a2a' } },
  knight: { name: 'Knight', hp: 130, speed: 85, damage: 18, radius: 18, gold: 22, mass: 2, aggro: 400, color: '#a0a8b0', human: true,
    model: { kind: 'humanoid', skin: '#a0a8b0', shirt: '#a0a8b0', pants: '#7a828a', hat: 'helmet', hatColor: '#b8c0c8', weapon: 'sword', shield: '#3a5ab0' } },
  barbarian: { name: 'Barbarian', hp: 110, speed: 120, damage: 20, radius: 18, gold: 22, mass: 1.8, aggro: 420, color: '#a06a3a', human: true,
    model: { kind: 'humanoid', scale: 1.1, bulk: 1.3, skin: '#d09a6a', shirt: '#d09a6a', pants: '#6a4a2a', hat: 'horned', hatColor: '#8a8a8a', beard: 'long', hairColor: '#c4502d', weapon: 'axe' } },
  imp: { name: 'Fire Imp', hp: 55, speed: 160, damage: 12, radius: 13, gold: 16, mass: 0.8, aggro: 440, color: '#e04a2a',
    ranged: { range: 280, cooldown: 2.2, speed: 300, damage: 12, color: '#ff8a2a', kind: 'fire' },
    model: { kind: 'humanoid', scale: 0.65, skin: '#e04a2a', shirt: '#e04a2a', pants: '#8a2a1a', horns: true, tail: true, weapon: 'none', eyes: '#ffe14a' } },
  orc: { name: 'Orc Brute', hp: 150, speed: 85, damage: 22, radius: 22, gold: 25, mass: 2.5, aggro: 380, color: '#4f7a3a',
    model: { kind: 'humanoid', scale: 1.25, bulk: 1.45, skin: '#4f7a3a', shirt: '#5a3a2a', pants: '#3a2a1a', tusks: true, weapon: 'club', eyes: '#ff3a2a' } },
  dragonling: { name: 'Dragonling', hp: 200, speed: 105, damage: 26, radius: 22, gold: 40, mass: 2, aggro: 500, color: '#c8382c', fly: 0.7,
    ranged: { range: 320, cooldown: 2.0, speed: 300, damage: 18, color: '#ff8a2a', kind: 'fire' },
    model: { kind: 'dragon', color: '#c8382c' } },

  // --- night creatures ---
  zombie: { name: 'Zombie', hp: 60, speed: 60, damage: 12, radius: 15, gold: 10, mass: 1.3, aggro: 380, color: '#6a8a5a', night: true,
    model: { kind: 'humanoid', skin: '#7a9a6a', shirt: '#5a5a7a', pants: '#3a3a4a', armsForward: true, weapon: 'none', eyes: '#d8ff4a', glowEyes: true } },
  bat: { name: 'Giant Bat', hp: 25, speed: 200, damage: 7, radius: 12, gold: 6, mass: 0.6, aggro: 480, color: '#3a2a4a', night: true, fly: 1.1,
    model: { kind: 'bat', color: '#3a2a4a' } },
  ghost: { name: 'Ghost', hp: 50, speed: 110, damage: 12, radius: 15, gold: 14, mass: 0.8, aggro: 460, color: '#d8e8ff', night: true, fly: 0.3,
    model: { kind: 'ghost', color: '#d8e8ff' } },
  skeleton_warrior: { name: 'Skeleton Warrior', hp: 80, speed: 100, damage: 15, radius: 15, gold: 16, mass: 1.2, aggro: 440, color: '#e9e4d4', night: true,
    model: { kind: 'humanoid', skeleton: true, skin: '#e9e4d4', shirt: '#e9e4d4', pants: '#e9e4d4', weapon: 'sword', shield: '#5a4a3a', eyes: '#ff4a2a', glowEyes: true } },
  shadow: { name: 'Shadow Thief', hp: 70, speed: 165, damage: 10, radius: 15, gold: 20, mass: 1, aggro: 480, color: '#1a1a2a', night: true, steals: 'gold', stealAmount: 50, human: true,
    model: { kind: 'humanoid', skin: '#1a1a2a', shirt: '#1a1a2a', pants: '#111118', hat: 'hood', hatColor: '#111118', cape: '#111118', weapon: 'dagger', eyes: '#c04aff', glowEyes: true } },
  werewolf: { name: 'Werewolf', hp: 130, speed: 175, damage: 20, radius: 19, gold: 26, mass: 2, aggro: 500, color: '#6a5a4a', night: true,
    model: { kind: 'humanoid', scale: 1.2, bulk: 1.3, skin: '#6a5a4a', shirt: '#6a5a4a', pants: '#4a3a2a', fur: true, ears: 'wolf', snout: true, tail: true, weapon: 'none', eyes: '#ffcf3a', glowEyes: true } },
  vampire: { name: 'Vampire', hp: 120, speed: 130, damage: 18, radius: 16, gold: 30, mass: 1.3, aggro: 480, color: '#6a1a2a', night: true, human: true, lifesteal: 0.5,
    model: { kind: 'humanoid', skin: '#e8e0e8', shirt: '#1a1a1a', pants: '#1a1a1a', cape: '#8a1a2a', hairColor: '#111', hair: 'short', weapon: 'none', eyes: '#ff2a2a', glowEyes: true } },

  // --- special people ---
  master_thief: { name: 'Master Thief', hp: 90, speed: 175, damage: 6, radius: 15, gold: 30, mass: 1, aggro: 520, color: '#5a2a7a', steals: 'weapon', human: true, special: true,
    model: { kind: 'humanoid', skin: '#e8b48a', shirt: '#5a2a7a', pants: '#2a1a3a', hat: 'hood', hatColor: '#3a1a5a', cape: '#3a1a5a', weapon: 'dagger', mask: true } },
  warlord: { name: 'Warlord', hp: 420, speed: 95, damage: 26, radius: 24, gold: 120, mass: 4, aggro: 900, color: '#8a1a1a', human: true, special: true,
    model: { kind: 'humanoid', scale: 1.4, bulk: 1.4, skin: '#d09a6a', shirt: '#6a1a1a', pants: '#2a2a2a', hat: 'crownhelm', hatColor: '#ffd54a', cape: '#8a1a1a', beard: 'short', hairColor: '#2a1a10', weapon: 'axe', shield: '#8a1a1a' } },
  raider: { name: 'Raider', hp: 100, speed: 115, damage: 16, radius: 17, gold: 15, mass: 1.6, aggro: 900, color: '#6a2a2a', human: true,
    model: { kind: 'humanoid', skin: '#d9a77a', shirt: '#6a2a2a', pants: '#3a2a2a', hat: 'helmet', hatColor: '#6a6a6a', weapon: 'sword', shield: '#6a2a2a' } },
};

// Visual themes. weights pick decor; weather: snow | embers | spores | leaves | sand | null.
const THEMES = {
  home: { ground: '#7fb35a', ground2: '#8fc066', fog: '#bfe3ff', decor: { tree: 3, bush: 3, flower: 5, grass: 6, rock: 1, fence: 2 }, weather: null },
  meadow: { ground: '#6fae4f', ground2: '#86c25a', fog: '#c8ecff', decor: { flower: 6, grass: 6, bush: 3, tree: 1, rock: 1 }, weather: 'leaves' },
  forest: { ground: '#3f6e3a', ground2: '#4e7d40', fog: '#a8c8a8', decor: { tree: 6, pine: 3, bush: 3, fern: 4, rock: 1, mushroom_small: 3 }, weather: 'leaves' },
  goblin: { ground: '#8a7a4a', ground2: '#9a8a56', fog: '#d8c8a0', decor: { tent: 3, rock: 3, palisade: 3, grass: 4, campfire: 1, barrel: 2 }, weather: null },
  mushroom: { ground: '#5a4a6a', ground2: '#6a5a7a', fog: '#c0a8d8', decor: { mushroom_giant: 5, mushroom_small: 5, crystal: 2, fern: 2 }, weather: 'spores' },
  beach: { ground: '#e8d8a0', ground2: '#f0e4b8', fog: '#d0f0ff', decor: { palm: 5, shell: 4, rock: 2, pond: 2, crate: 1 }, weather: null },
  bandit: { ground: '#7a6a4a', ground2: '#6a5a3e', fog: '#c8b898', decor: { tent: 2, crate: 4, barrel: 4, palisade: 3, deadtree: 2, campfire: 1 }, weather: null },
  snow: { ground: '#eef4fa', ground2: '#dce8f2', fog: '#e8f0ff', decor: { snowpine: 7, rock: 3, snowman: 1, ice_crystal: 1 }, weather: 'snow' },
  swamp: { ground: '#4a5a3a', ground2: '#3e4e32', fog: '#8a9a7a', decor: { deadtree: 4, reeds: 5, pond: 4, mushroom_small: 2, rock: 1 }, weather: 'spores' },
  jungle: { ground: '#2e6a2e', ground2: '#3a7a34', fog: '#a0d0a0', decor: { palm: 3, tree: 2, fern: 7, bush: 4, flower: 3 }, weather: 'leaves' },
  desert: { ground: '#d8c07a', ground2: '#e4cc88', fog: '#f0e0b0', decor: { cactus: 5, rock: 3, skull: 2, deadtree: 1 }, weather: 'sand' },
  ice: { ground: '#b9d3df', ground2: '#a8c8e0', fog: '#d8eaf8', decor: { ice_crystal: 6, snowpine: 2, rock: 2, pond: 2 }, weather: 'snow' },
  graveyard: { ground: '#4a4a40', ground2: '#3e3e36', fog: '#7a7a8a', decor: { tombstone: 7, deadtree: 4, skull: 2, fence: 2 }, weather: null },
  castle: { ground: '#7a8a6a', ground2: '#8a9070', fog: '#c8d0d8', decor: { tower: 2, banner: 3, rock: 2, crate: 2, barrel: 2, bush: 2 }, weather: null },
  volcano: { ground: '#3a2a26', ground2: '#4a3430', fog: '#6a3a2a', decor: { lava: 4, rock: 5, deadtree: 1, crystal: 1 }, weather: 'embers' },
  dragon: { ground: '#5a3a34', ground2: '#4a2e2a', fog: '#8a4a3a', decor: { lava: 3, rock: 4, skull: 3, crystal: 1 }, weather: 'embers' },
};

// 4x4 grid. Homestead at (1,1); difficulty (tier) rises with distance from home.
const ZONES = [
  { id: 'snowy_peaks', name: 'Snowy Peaks', col: 0, row: 0, tier: 3, theme: 'snow', enemies: ['yeti', 'wolf'], night: ['werewolf', 'ghost'], shop: { name: 'Mountain Hut', weapons: ['frost_spear'] } },
  { id: 'whispering_forest', name: 'Whispering Forest', col: 1, row: 0, tier: 1, theme: 'forest', enemies: ['wolf', 'archer'], night: ['zombie', 'bat'], shop: { name: "Hunter's Lodge", weapons: ['long_pike'] } },
  { id: 'mushroom_grove', name: 'Mushroom Grove', col: 2, row: 0, tier: 2, theme: 'mushroom', enemies: ['mushroom', 'goblin'], night: ['bat', 'ghost'], shop: { name: 'Spore Alchemist', weapons: ['venom_spear'] } },
  { id: 'frozen_lake', name: 'Frozen Lake', col: 3, row: 0, tier: 4, theme: 'ice', enemies: ['ice_mage', 'yeti'], night: ['ghost', 'werewolf'], shop: { name: 'Frost Hermit', weapons: ['storm_spear'] } },
  { id: 'green_meadow', name: 'Green Meadow', col: 0, row: 1, tier: 1, theme: 'meadow', enemies: ['slime', 'bandit'], night: ['zombie', 'bat'], shop: { name: 'Meadow Market', weapons: ['swift_lance'] } },
  { id: 'homestead', name: 'Homestead', col: 1, row: 1, tier: 0, theme: 'home', enemies: [], night: [], shop: { name: 'Village Smith', weapons: ['iron_spear'], upgrades: true } },
  { id: 'goblin_camp', name: 'Goblin Camp', col: 2, row: 1, tier: 1, theme: 'goblin', enemies: ['goblin', 'slime'], night: ['zombie', 'bat'], shop: { name: 'Goblin Trader', weapons: ['trident'] } },
  { id: 'jungle', name: 'Deep Jungle', col: 3, row: 1, tier: 3, theme: 'jungle', enemies: ['panther', 'lizardman'], night: ['bat', 'shadow', 'werewolf'], shop: { name: 'Tribal Camp', weapons: ['serpent_spear'] } },
  { id: 'beach_coast', name: 'Pirate Coast', col: 0, row: 2, tier: 2, theme: 'beach', enemies: ['crab', 'pirate'], night: ['zombie', 'shadow'], shop: { name: 'Coral Shop', weapons: ['coral_trident'] } },
  { id: 'bandit_hideout', name: 'Bandit Hideout', col: 1, row: 2, tier: 2, theme: 'bandit', enemies: ['bandit', 'archer'], night: ['shadow', 'zombie'], shop: { name: 'Black Market', weapons: ['halberd'], purse: true } },
  { id: 'murky_swamp', name: 'Murky Swamp', col: 2, row: 2, tier: 3, theme: 'swamp', enemies: ['lizardman', 'slime'], night: ['zombie', 'ghost', 'bat'], shop: { name: "Witch's Hut", weapons: ['bone_spear'] } },
  { id: 'volcano', name: 'Fire Mountain', col: 3, row: 2, tier: 5, theme: 'volcano', enemies: ['imp', 'orc'], night: ['werewolf', 'vampire'], shop: { name: 'War Forge', weapons: ['flame_spear'] } },
  { id: 'graveyard', name: 'Old Graveyard', col: 0, row: 3, tier: 4, theme: 'graveyard', enemies: ['skeleton_archer', 'skeleton_warrior'], night: ['zombie', 'ghost', 'vampire'], shop: { name: 'Gravekeeper', weapons: ['moon_spear'] } },
  { id: 'sandy_desert', name: 'Sandy Desert', col: 1, row: 3, tier: 3, theme: 'desert', enemies: ['skeleton_archer', 'bandit'], night: ['skeleton_warrior', 'shadow'], shop: { name: 'Desert Bazaar', weapons: ['sun_spear'] } },
  { id: 'knights_castle', name: "Knights' Castle", col: 2, row: 3, tier: 4, theme: 'castle', enemies: ['knight', 'archer', 'barbarian'], night: ['skeleton_warrior', 'vampire'], shop: { name: 'Royal Armory', weapons: ['royal_lance'] } },
  { id: 'dragon_peak', name: 'Dragon Peak', col: 3, row: 3, tier: 6, theme: 'dragon', enemies: ['dragonling', 'barbarian'], night: ['vampire', 'werewolf'], shop: { name: 'Dragon Forge', weapons: ['dragon_lance'] } },
];

const HOME_ZONE_ID = 'homestead';

for (const id in WEAPONS) WEAPONS[id].id = id;
for (const id in ENEMY_TYPES) ENEMY_TYPES[id].id = id;
