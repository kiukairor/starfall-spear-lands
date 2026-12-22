// Static game data: world layout, player tuning, weapons, enemies and zones.
// Balance tweaks should mostly happen in this file.

const WORLD = { zoneSize: 1100, cols: 3, rows: 3 };
WORLD.width = WORLD.zoneSize * WORLD.cols;
WORLD.height = WORLD.zoneSize * WORLD.rows;

const PLAYER = {
  speed: 230,
  radius: 16,
  baseHp: 100,
  hpPerLevel: 20,
  regenInOwnedLand: 6, // hp per second
  dashSpeed: 720,
  dashTime: 0.16,
  dashCooldown: 0.9,
  invulnTime: 0.5,
};

const ECONOMY = {
  potionPrice: 25,
  potionHeal: 50,
  maxPotions: 5,
  hpUpgradeBase: 60,
  hpUpgradeMax: 10,
  incomeInterval: 10, // seconds
  incomePerTier: 4, // gold per land tier per interval
  conquestBonusPerTier: 50,
  deathGoldLoss: 0.25,
  weaponDropChance: 0.04,
  potionDropChance: 0.05,
  killMilestones: [10, 25, 50, 100, 175, 275, 400, 550, 750],
};

// Every weapon is a spear variant. tier = when it can start dropping from enemies.
const WEAPONS = {
  wooden_spear: { name: 'Wooden Spear', tier: 0, price: 0, damage: 10, reach: 70, width: 14, cooldown: 0.45, knockback: 220, shaft: '#9b6b3a', tip: '#c9c9c9', desc: 'A sharpened stick. Everyone starts somewhere.' },
  iron_spear: { name: 'Iron Spear', tier: 1, price: 60, damage: 16, reach: 75, width: 14, cooldown: 0.42, knockback: 240, shaft: '#6e4a2a', tip: '#e6e6e6', desc: 'A solid iron head that hits harder.' },
  swift_lance: { name: 'Swift Lance', tier: 1, price: 90, damage: 9, reach: 72, width: 12, cooldown: 0.24, knockback: 150, shaft: '#3d6b8f', tip: '#bfe3ff', desc: 'Light and fast. Strikes almost twice as often.' },
  long_pike: { name: 'Long Pike', tier: 2, price: 160, damage: 20, reach: 120, width: 12, cooldown: 0.55, knockback: 260, shaft: '#5a3d22', tip: '#d8d8d8', desc: 'Very long reach. Keeps enemies at a distance.' },
  trident: { name: 'Trident', tier: 2, price: 220, damage: 19, reach: 85, width: 34, cooldown: 0.48, knockback: 230, style: 'trident', shaft: '#2f6f6a', tip: '#7fe0d4', desc: 'Three prongs hit a wide area.' },
  halberd: { name: 'Halberd', tier: 3, price: 380, damage: 34, reach: 100, width: 36, cooldown: 0.7, knockback: 380, style: 'halberd', shaft: '#4b3a2a', tip: '#cfcfcf', desc: 'A heavy axe-spear that sends foes flying.' },
  bone_spear: { name: 'Bone Spear', tier: 3, price: 420, damage: 26, reach: 90, width: 16, cooldown: 0.4, knockback: 220, lifesteal: 0.15, shaft: '#e8e0c8', tip: '#fffbe8', desc: 'Heals you for 15% of the damage it deals.' },
  frost_spear: { name: 'Frost Spear', tier: 4, price: 650, damage: 32, reach: 95, width: 18, cooldown: 0.42, knockback: 240, slow: 2.0, style: 'glow', glow: '#8fe9ff', shaft: '#5a7fa8', tip: '#bff3ff', desc: 'Slows down every enemy it hits.' },
  flame_spear: { name: 'Flame Spear', tier: 4, price: 700, damage: 30, reach: 95, width: 18, cooldown: 0.4, knockback: 240, burn: 10, style: 'glow', glow: '#ff6a1a', shaft: '#5a2a1a', tip: '#ffb347', desc: 'Sets enemies on fire (10 damage/s).' },
  dragon_lance: { name: 'Dragon Lance', tier: 5, price: 1400, damage: 55, reach: 130, width: 26, cooldown: 0.42, knockback: 320, burn: 15, style: 'glow', glow: '#ff2a2a', shaft: '#3a1010', tip: '#ff4040', desc: 'Legendary. Forged in dragon fire.' },
};

const ENEMY_TYPES = {
  slime: { name: 'Slime', hp: 22, speed: 70, damage: 6, radius: 15, gold: 3, mass: 1, aggro: 320, color: '#5fcf5a' },
  goblin: { name: 'Goblin', hp: 30, speed: 125, damage: 8, radius: 14, gold: 5, mass: 1, aggro: 380, color: '#7aa53a' },
  wolf: { name: 'Wolf', hp: 45, speed: 165, damage: 11, radius: 16, gold: 8, mass: 1.2, aggro: 450, color: '#8a8f96' },
  skeleton: { name: 'Skeleton Archer', hp: 40, speed: 80, damage: 8, radius: 14, gold: 10, mass: 1, aggro: 480, color: '#e9e4d4',
    ranged: { range: 340, cooldown: 1.8, speed: 340, damage: 9, color: '#d9c49a', kind: 'arrow' } },
  orc: { name: 'Orc Brute', hp: 120, speed: 80, damage: 20, radius: 22, gold: 18, mass: 2.5, aggro: 380, color: '#4f7a3a' },
  wraith: { name: 'Ice Wraith', hp: 85, speed: 120, damage: 16, radius: 16, gold: 22, mass: 1, aggro: 450, color: '#a8e6ff',
    ranged: { range: 300, cooldown: 2.2, speed: 260, damage: 12, color: '#bff3ff', kind: 'orb' } },
  dragonling: { name: 'Dragonling', hp: 170, speed: 105, damage: 24, radius: 20, gold: 35, mass: 2, aggro: 500, color: '#c8382c',
    ranged: { range: 320, cooldown: 2.0, speed: 300, damage: 18, color: '#ff8a2a', kind: 'fire' } },
};

// 3x3 grid. Homestead in the middle; difficulty (tier) rises toward the corners.
const ZONES = [
  { id: 'bone_hills', name: 'Bone Hills', col: 0, row: 0, tier: 3, ground: '#8f8a6e', decor: ['rock', 'bone', 'grass'], enemies: ['skeleton', 'wolf'], shop: { name: 'Bone Carver', weapons: ['bone_spear'] } },
  { id: 'whispering_woods', name: 'Whispering Woods', col: 1, row: 0, tier: 2, ground: '#3f6e3a', decor: ['tree', 'tree', 'bush'], enemies: ['wolf', 'goblin'], shop: { name: "Hunter's Lodge", weapons: ['long_pike'] } },
  { id: 'dragon_peak', name: 'Dragon Peak', col: 2, row: 0, tier: 5, ground: '#5a3a34', decor: ['rock', 'lava', 'rock'], enemies: ['dragonling', 'orc'], shop: { name: 'Dragon Forge', weapons: ['dragon_lance'] } },
  { id: 'green_meadow', name: 'Green Meadow', col: 0, row: 1, tier: 1, ground: '#6fae4f', decor: ['grass', 'flower', 'bush'], enemies: ['slime'], shop: { name: 'Meadow Market', weapons: ['swift_lance'] } },
  { id: 'homestead', name: 'Homestead', col: 1, row: 1, tier: 0, ground: '#7fb35a', decor: ['grass', 'flower', 'tree'], enemies: [], shop: { name: 'Village Smith', weapons: ['iron_spear'], upgrades: true } },
  { id: 'goblin_camp', name: 'Goblin Camp', col: 2, row: 1, tier: 1, ground: '#8a7a4a', decor: ['tent', 'rock', 'grass'], enemies: ['goblin', 'slime'], shop: { name: 'Goblin Trader', weapons: ['trident'] } },
  { id: 'frozen_marsh', name: 'Frozen Marsh', col: 0, row: 2, tier: 4, ground: '#b9d3df', decor: ['ice', 'rock', 'ice'], enemies: ['wraith', 'wolf'], shop: { name: 'Frost Hermit', weapons: ['frost_spear'] } },
  { id: 'sandy_dunes', name: 'Sandy Dunes', col: 1, row: 2, tier: 2, ground: '#d8c07a', decor: ['cactus', 'rock', 'bone'], enemies: ['skeleton', 'goblin'], shop: { name: 'Desert Bazaar', weapons: ['halberd'] } },
  { id: 'orc_fortress', name: 'Orc Fortress', col: 2, row: 2, tier: 3, ground: '#6b5a48', decor: ['rock', 'spikes', 'rock'], enemies: ['orc', 'goblin'], shop: { name: 'War Forge', weapons: ['flame_spear'] } },
];

const HOME_ZONE_ID = 'homestead';

for (const id in WEAPONS) WEAPONS[id].id = id;
for (const id in ENEMY_TYPES) ENEMY_TYPES[id].id = id;
