// Static game data: planets, sectors, player tuning, weapons, gadgets, enemies and themes.
// Balance tweaks should mostly happen in this file. The story lives in js/story.js.
// Distances are in world units ("px"); the 3D renderer shows 40 px as 1 metre.

// Size of the current planet; set by loadPlanet() in js/game.js.
const WORLD = { zoneSize: 2800, cols: 2, rows: 2, width: 5600, height: 5600 };

const PLAYER = {
  speed: 235,
  radius: 16,
  baseHp: 100,
  hpPerLevel: 20,
  regenInOwnedLand: 6, // hp per second
  turnSpeed: 3.2, // radians per second when turning in behind-the-shoulder view
  dashSpeed: 600,
  dashTime: 0.25,
  dashCooldown: 0.75,
  autoAimAngle: 0.9, // radians: melee auto-targets enemies inside this cone
  gunAimAngle: 0.75, // radians: guns lock on to enemies inside this cone
};

const ECONOMY = {
  potionPrice: 30,
  potionHeal: 50,
  maxPotions: 5,
  hpUpgradeBase: 70,
  hpUpgradeMax: 12,
  pursePrice: 350,
  incomeInterval: 10, // seconds
  incomePerTier: 4, // credits per sector tier per interval
  conquestBonusPerTier: 50,
  weaponDropChance: 0.035,
  nightGoldBonus: 1.5,
  killMilestones: [10, 25, 50, 100, 175, 275, 400, 550, 750, 1000, 1300, 1700],
};

// Day/night cycle, in seconds. Night creatures appear during night and burn away at dawn.
const DAY_CYCLE = { length: 240, duskStart: 140, nightStart: 155, dawnStart: 220 };

// The Void Syndicate raids sectors you own on the planet you are on (never outposts).
const RAIDS = { firstDelay: 700, minInterval: 600, maxInterval: 900, defendTime: 110, soldiers: 2 };
const WARLORD_NAMES = ['Commander Rusk', 'Vexa the Red', 'Baron Kade', 'Iron Mara', 'Sable Nyx', 'Korrak Vane', 'Duke Malric', 'Ysolde Ironhand'];

// Weapon classes:
//   spear:  thrust in a line (reach, width)
//   blade / daggers / axe: swing in an arc (reach = radius, arc = radians)
//   hammer: smash the ground in front (reach = distance to impact, aoe = radius)
//   gun:    shoot (kind: pistol | smg | rifle | shotgun | rail | launcher | bow)
// Extras: lifesteal, burn / poison (dps), slow (s), stun (s), dayBonus / nightBonus, pierce, aoe, pellets, spread.
const WEAPONS = {
  // --- spears ---
  scrap_spear: { cls: 'spear', name: 'Scrap Spear', tier: 0, price: 0, damage: 10, reach: 70, width: 14, cooldown: 0.45, knockback: 220, shaft: '#7a6a5a', tip: '#c9c9c9', desc: 'A pipe with a sharpened blade. Everyone starts somewhere.' },
  pulse_spear: { cls: 'spear', name: 'Pulse Spear', tier: 1, price: 80, damage: 16, reach: 78, width: 14, cooldown: 0.42, knockback: 240, shaft: '#3a4a5a', tip: '#8fd8ff', glow: '#4ab0ff', desc: 'A colony-made spear with a charged tip.' },
  ion_pike: { cls: 'spear', name: 'Ion Pike', tier: 2, price: 230, damage: 22, reach: 125, width: 12, cooldown: 0.55, knockback: 260, shaft: '#2a3a4a', tip: '#bff8ff', glow: '#6affff', desc: 'Very long reach. Keeps enemies at a distance.' },
  cryo_lance: { cls: 'spear', name: 'Cryo Lance', tier: 3, price: 430, damage: 30, reach: 95, width: 18, cooldown: 0.42, knockback: 240, slow: 2.0, shaft: '#5a7fa8', tip: '#bff3ff', glow: '#8fe9ff', desc: 'Freezes enemies so they move at half speed.' },
  arc_trident: { cls: 'spear', name: 'Arc Trident', tier: 3, price: 520, damage: 30, reach: 90, width: 36, cooldown: 0.5, knockback: 260, stun: 0.5, style: 'trident', shaft: '#2a3a5a', tip: '#d0f0ff', glow: '#6ac8ff', desc: 'Three electric prongs: wide hits that stun.' },
  solar_lance: { cls: 'spear', name: 'Solar Lance', tier: 4, price: 820, damage: 46, reach: 130, width: 16, cooldown: 0.52, knockback: 320, dayBonus: 0.5, shaft: '#b8862e', tip: '#fff1a0', glow: '#ffd23a', desc: 'An Ancient lance. +50% damage during the day.' },
  void_spear: { cls: 'spear', name: 'Void Spear', tier: 6, price: 1750, damage: 68, reach: 130, width: 26, cooldown: 0.42, knockback: 320, burn: 16, lifesteal: 0.1, style: 'halberd', shaft: '#1a1028', tip: '#e0b0ff', glow: '#c04aff', desc: 'Legendary. Burns with void fire and heals you.' },

  // --- blades and axes ---
  energy_blade: { cls: 'blade', name: 'Energy Blade', tier: 1, price: 120, damage: 14, reach: 88, arc: 2.0, cooldown: 0.4, knockback: 200, blade: '#9fe0ff', glow: '#4ab0ff', desc: 'A wide slashing arc: hits everyone in front of you.' },
  twin_sabers: { cls: 'daggers', name: 'Twin Sabers', tier: 2, price: 270, damage: 9, reach: 72, arc: 1.7, cooldown: 0.2, knockback: 120, blade: '#ffb0e0', glow: '#ff4aa8', desc: 'One in each hand. Extremely fast combos.' },
  plasma_katana: { cls: 'blade', name: 'Plasma Katana', tier: 3, price: 490, damage: 28, reach: 96, arc: 2.2, cooldown: 0.38, knockback: 230, burn: 8, blade: '#ffc080', glow: '#ff6a1a', desc: 'Sets enemies on fire (8 damage/s).' },
  shadow_edge: { cls: 'blade', name: 'Shadow Edge', tier: 5, price: 1150, damage: 42, reach: 102, arc: 2.4, cooldown: 0.34, knockback: 240, nightBonus: 0.6, lifesteal: 0.12, blade: '#d0b8ff', glow: '#8a4aff', desc: '+60% damage at night, and heals you as it cuts.' },
  war_axe: { cls: 'axe', name: 'Ancient War Axe', tier: 2, price: 250, damage: 26, reach: 90, arc: 2.6, cooldown: 0.62, knockback: 360, blade: '#c8a060', handle: '#5a3a22', desc: 'A heavy bronze axe from the ruins. Huge knockback.' },
  magma_cleaver: { cls: 'axe', name: 'Magma Cleaver', tier: 5, price: 1250, damage: 56, reach: 102, arc: 2.8, cooldown: 0.58, knockback: 380, burn: 14, blade: '#ffb060', handle: '#2a1a1a', glow: '#ff4a1a', desc: 'Forged in Pyra\'s lava. Burns everything it hits.' },

  // --- hammers ---
  gravity_hammer: { cls: 'hammer', name: 'Gravity Hammer', tier: 3, price: 620, damage: 34, reach: 70, aoe: 92, cooldown: 0.85, knockback: 440, stun: 0.8, head: '#5a5a7a', glow: '#8a6aff', desc: 'Smashes the ground: hits and stuns everyone nearby.' },
  titan_maul: { cls: 'hammer', name: 'Titan Maul', tier: 5, price: 1350, damage: 62, reach: 76, aoe: 115, cooldown: 0.95, knockback: 520, stun: 1.0, head: '#8a7a5a', glow: '#ffb040', desc: 'The biggest hammer in the sector.' },

  // --- guns (auto-aim on the closest enemy in front of you) ---
  pulse_blaster: { cls: 'gun', kind: 'pistol', name: 'Pulse Blaster', tier: 1, price: 150, damage: 9, cooldown: 0.32, range: 430, speed: 950, knockback: 60, color: '#4ab0ff', desc: 'A reliable sidearm. Hit enemies from a distance.' },
  ion_repeater: { cls: 'gun', kind: 'smg', name: 'Ion Repeater', tier: 2, price: 330, damage: 6, cooldown: 0.12, range: 390, speed: 1000, spread: 0.08, knockback: 30, color: '#6affff', desc: 'Sprays fast, light shots.' },
  long_rifle: { cls: 'gun', kind: 'rifle', name: 'Long Rifle', tier: 2, price: 350, damage: 34, cooldown: 1.0, range: 680, speed: 1600, pierce: 1, knockback: 160, color: '#fff6a0', desc: 'Slow but powerful. Each shot goes through one enemy.' },
  scatter_gun: { cls: 'gun', kind: 'shotgun', name: 'Scatter Gun', tier: 2, price: 310, damage: 7, pellets: 6, spread: 0.5, cooldown: 0.8, range: 270, speed: 850, knockback: 70, color: '#ffb060', desc: 'Six pellets at once. Deadly up close.' },
  frost_carbine: { cls: 'gun', kind: 'rifle', name: 'Frost Carbine', tier: 3, price: 470, damage: 20, cooldown: 0.45, range: 540, speed: 1300, slow: 1.5, knockback: 80, color: '#bff3ff', desc: 'Every shot slows the target.' },
  venom_needler: { cls: 'gun', kind: 'smg', name: 'Venom Needler', tier: 3, price: 500, damage: 8, cooldown: 0.16, range: 400, speed: 900, spread: 0.06, poison: 6, knockback: 20, color: '#7dff4a', desc: 'Fires poisoned needles (6 poison/s).' },
  sun_bow: { cls: 'gun', kind: 'bow', name: 'Ancient Sunbow', tier: 3, price: 550, damage: 30, cooldown: 0.7, range: 620, speed: 1150, pierce: 2, dayBonus: 0.4, knockback: 120, color: '#ffd23a', desc: 'Light arrows go through 2 enemies. +40% by day.' },
  shock_pistol: { cls: 'gun', kind: 'pistol', name: 'Shock Pistol', tier: 4, price: 720, damage: 18, cooldown: 0.35, range: 450, speed: 1000, stun: 0.4, knockback: 60, color: '#6ac8ff', desc: 'Stuns enemies for a moment.' },
  inferno_shotgun: { cls: 'gun', kind: 'shotgun', name: 'Inferno Shotgun', tier: 4, price: 870, damage: 10, pellets: 7, spread: 0.55, cooldown: 0.85, range: 290, speed: 850, burn: 8, knockback: 80, color: '#ff6a1a', desc: 'Burning pellets that set crowds on fire.' },
  rail_gun: { cls: 'gun', kind: 'rail', name: 'Rail Gun', tier: 4, price: 960, damage: 62, cooldown: 1.4, range: 720, knockback: 260, color: '#8aa8ff', desc: 'An instant beam that pierces every enemy in a line.' },
  plasma_launcher: { cls: 'gun', kind: 'launcher', name: 'Plasma Launcher', tier: 4, price: 920, damage: 45, aoe: 100, cooldown: 1.1, range: 520, speed: 620, knockback: 300, color: '#c04aff', desc: 'Explosive plasma balls that hit a whole area.' },
  star_cannon: { cls: 'gun', kind: 'launcher', name: 'Star Cannon', tier: 6, price: 1950, damage: 82, aoe: 135, cooldown: 1.0, range: 560, speed: 700, burn: 12, knockback: 380, color: '#ff4adf', desc: 'Legendary. Fires a small burning star.' },
};

// Gadgets: one equipped at a time. F uses it, T switches.
const GADGETS = {
  frag_grenade: { name: 'Frag Grenade', icon: '💣', price: 0, cooldown: 6, damage: 50, aoe: 120, desc: 'Throw a grenade that explodes after a second.' },
  nano_heal: { name: 'Nano Heal', icon: '💉', price: 320, cooldown: 30, heal: 60, duration: 5, desc: 'Nanites heal 60 HP over 5 seconds.' },
  gravity_pulse: { name: 'Gravity Pulse', icon: '🌀', price: 450, cooldown: 12, damage: 30, aoe: 190, stun: 0.9, desc: 'Blast every enemy around you away and stun them.' },
  combat_drone: { name: 'Combat Drone', icon: '🛸', price: 650, cooldown: 26, duration: 16, damage: 12, rate: 0.45, desc: 'A drone fights by your side for 16 seconds.' },
  energy_shield: { name: 'Energy Shield', icon: '🛡️', price: 800, cooldown: 22, duration: 5, desc: 'You take no damage for 5 seconds.' },
};

// Model descriptors are interpreted by js/models.js.
// steals: 'gold' (grab credits and run) or 'weapon' (infiltrator). fly: hover height in metres.
// ranged.kind: laser | orb | fire | arrow | ice | void. boss: special attacks (see updateBoss).
const ENEMY_TYPES = {
  // --- Haven ---
  scrap_drone: { name: 'Scrap Drone', hp: 22, speed: 120, damage: 6, radius: 14, gold: 4, mass: 0.7, aggro: 420, color: '#8a8f96', fly: 1.3, robot: true,
    ranged: { range: 330, cooldown: 1.9, speed: 380, damage: 6, color: '#ff4a3a', kind: 'laser' },
    model: { kind: 'drone', color: '#8a8f96', eye: '#ff4a3a' } },
  scrap_bot: { name: 'Scrap Bot', hp: 34, speed: 115, damage: 8, radius: 15, gold: 5, mass: 1.2, aggro: 380, color: '#9a8a6a', robot: true,
    model: { kind: 'humanoid', robot: true, scale: 0.8, skin: '#8a8070', shirt: '#a08a5a', pants: '#5a5048', eyes: '#ff4a2a', glowEyes: true, weapon: 'pipe' } },
  breaker: { name: 'Scrap Breaker', hp: 110, speed: 85, damage: 13, radius: 24, gold: 20, mass: 2.8, aggro: 700, color: '#c07040', robot: true,
    model: { kind: 'mech', color: '#9a6a44', accent: '#ff6a2a', size: 1.05 } },
  bio_slime: { name: 'Bio-Slime', hp: 24, speed: 75, damage: 6, radius: 15, gold: 3, mass: 1, aggro: 320, color: '#4affc0', model: { kind: 'slime', color: '#3ad8a0' } },
  cyber_wolf: { name: 'Cyber Wolf', hp: 48, speed: 170, damage: 11, radius: 16, gold: 8, mass: 1.2, aggro: 460, color: '#4a4f58', model: { kind: 'quadruped', color: '#4a4f58', eyes: '#3ab0ff', neon: '#3ab0ff' } },
  syndicate_thug: { name: 'Syndicate Thug', hp: 42, speed: 145, damage: 7, radius: 15, gold: 8, mass: 1, aggro: 430, color: '#2a2a34', steals: 'gold', stealAmount: 22, human: true,
    model: { kind: 'humanoid', skin: '#c79a78', shirt: '#33323a', pants: '#26262b', hat: 'bandana', hatColor: '#6e2c35', mask: true, accent: '#b8505c', weapon: 'dagger', wear: ['vest', 'belt'], over: '#46343a', trim: '#2a2825', under: '#56555a' } },
  syndicate_gunner: { name: 'Syndicate Gunner', hp: 40, speed: 95, damage: 6, radius: 15, gold: 10, mass: 1, aggro: 500, color: '#3a2a34', human: true,
    ranged: { range: 380, cooldown: 1.6, speed: 420, damage: 8, color: '#ff3a6a', kind: 'laser' },
    model: { kind: 'humanoid', skin: '#b57f5a', shirt: '#3d3339', pants: '#26262b', hat: 'visor', hatColor: '#2a2a30', accent: '#b8505c', weapon: 'gun' } },

  // --- Glacius ---
  yeti: { name: 'Yeti', hp: 140, speed: 85, damage: 20, radius: 24, gold: 22, mass: 3, aggro: 380, color: '#e8f0f8',
    model: { kind: 'humanoid', scale: 1.35, bulk: 1.5, skin: '#9ab8d0', shirt: '#cfd3d2', pants: '#cfd3d2', fur: true, weapon: 'none', eyes: '#1a3a6a' } },
  frost_wolf: { name: 'Frost Wolf', hp: 55, speed: 170, damage: 12, radius: 16, gold: 10, mass: 1.2, aggro: 460, color: '#e8f0f8', model: { kind: 'quadruped', color: '#dce8f2', eyes: '#6ad8ff' } },
  cryo_trooper: { name: 'Cryo Trooper', hp: 62, speed: 85, damage: 8, radius: 15, gold: 16, mass: 1.1, aggro: 480, color: '#6ab0e0', human: true,
    ranged: { range: 340, cooldown: 1.9, speed: 320, damage: 11, color: '#bff3ff', kind: 'ice', slow: 1.2 },
    model: { kind: 'humanoid', skin: '#e4bfa2', shirt: '#a9b2b8', pants: '#46586a', hat: 'spacehelm', hatColor: '#b8bfc4', accent: '#8fd4dc', weapon: 'gun' } },
  sentry_bot: { name: 'Cryo Sentry', hp: 75, speed: 70, damage: 12, radius: 17, gold: 16, mass: 2, aggro: 440, color: '#9ab0c8', robot: true,
    ranged: { range: 360, cooldown: 1.2, speed: 450, damage: 7, color: '#6ad8ff', kind: 'laser' },
    model: { kind: 'humanoid', robot: true, skin: '#9ab0c8', shirt: '#dce8f2', pants: '#5a6a7a', eyes: '#6ad8ff', glowEyes: true, weapon: 'gun', bulk: 1.2 } },

  // --- Verdant ---
  panther: { name: 'Panther', hp: 60, speed: 190, damage: 14, radius: 17, gold: 14, mass: 1.2, aggro: 460, color: '#2a2a32', model: { kind: 'quadruped', color: '#2a2a32', eyes: '#7dff4a', scale: 1.1 } },
  lizardman: { name: 'Lizardman', hp: 72, speed: 110, damage: 13, radius: 16, gold: 14, mass: 1.3, aggro: 400, color: '#4a8a5a',
    model: { kind: 'humanoid', skin: '#4a8a5a', shirt: '#6a5a3a', pants: '#4a8a5a', snout: true, tail: true, weapon: 'spear', eyes: '#ffdf3a' } },
  hive_drone: { name: 'Hive Drone', hp: 38, speed: 170, damage: 9, radius: 13, gold: 10, mass: 0.7, aggro: 480, color: '#d8c040', fly: 0.9,
    model: { kind: 'bug', color: '#d8a830', wing: '#f8f0c0' } },
  sporeling: { name: 'Sporeling', hp: 60, speed: 65, damage: 11, radius: 17, gold: 13, mass: 1.2, aggro: 320, color: '#d8403a',
    ranged: { range: 260, cooldown: 2.6, speed: 220, damage: 10, color: '#c8ff6a', kind: 'orb', poison: 4 },
    model: { kind: 'humanoid', scale: 0.85, skin: '#f0e0c0', shirt: '#f0e0c0', pants: '#c8b090', hat: 'mushroom', hatColor: '#8a4f6c', weapon: 'none', eyes: '#2a1a10' } },

  // --- Kesh ---
  sand_scorpion: { name: 'Sand Scorpion', hp: 70, speed: 115, damage: 14, radius: 18, gold: 15, mass: 1.6, aggro: 360, color: '#c8a060', model: { kind: 'crab', color: '#c89a58', size: 1.15 } },
  sand_raider: { name: 'Sand Raider', hp: 65, speed: 150, damage: 10, radius: 15, gold: 14, mass: 1, aggro: 450, color: '#a08060', steals: 'gold', stealAmount: 40, human: true,
    model: { kind: 'humanoid', scale: 1.12, bulk: 0.65, skin: '#8a5c40', shirt: '#7d6c54', pants: '#54432f', hat: 'hood', hatColor: '#75644c', mask: true, wear: ['coat', 'belt'], over: '#6f5f49', trim: '#5a2420', weapon: 'sword', accent: '#6b2620' } },
  ruin_guardian: { name: 'Ruin Guardian', hp: 170, speed: 70, damage: 22, radius: 22, gold: 26, mass: 4, aggro: 340, color: '#a09078',
    model: { kind: 'humanoid', golem: true, scale: 1.3, bulk: 1.6, skin: '#a09078', shirt: '#a09078', pants: '#8a7a64', core: '#ffb040', eyes: '#ffb040', glowEyes: true, weapon: 'none' } },
  sun_priest: { name: 'Sun Priest', hp: 70, speed: 80, damage: 9, radius: 15, gold: 18, mass: 1, aggro: 470, color: '#ffd23a', human: true,
    ranged: { range: 330, cooldown: 2.0, speed: 300, damage: 14, color: '#ffb040', kind: 'fire' },
    model: { kind: 'humanoid', skin: '#9b6a49', shirt: '#a5854a', pants: '#84693a', hat: 'hood', hatColor: '#a5854a', weapon: 'staff', staffGlow: '#ffd23a', wear: ['robe'], trim: '#74382b' } },
  skeleton_archer: { name: 'Skeleton Archer', hp: 58, speed: 80, damage: 8, radius: 14, gold: 15, mass: 1, aggro: 480, color: '#e9e4d4',
    ranged: { range: 360, cooldown: 1.8, speed: 360, damage: 10, color: '#d9c49a', kind: 'arrow' },
    model: { kind: 'humanoid', skeleton: true, skin: '#e9e4d4', shirt: '#e9e4d4', pants: '#e9e4d4', weapon: 'bow', eyes: '#ff4a2a', glowEyes: true } },
  syndicate_brute: { name: 'Syndicate Brute', hp: 150, speed: 95, damage: 21, radius: 21, gold: 26, mass: 2.6, aggro: 420, color: '#4a2a34', human: true,
    model: { kind: 'humanoid', scale: 1.2, bulk: 1.5, skin: '#c5936f', shirt: '#3d3339', pants: '#26262b', hat: 'visor', hatColor: '#2f3035', accent: '#b8505c', armor: '#5a5a62', weapon: 'hammer' } },

  // --- Nocturne and night creatures everywhere ---
  husk: { name: 'Husk', hp: 62, speed: 62, damage: 12, radius: 15, gold: 10, mass: 1.3, aggro: 380, color: '#6a8a5a', night: true,
    model: { kind: 'humanoid', skin: '#7a9a6a', shirt: '#5a5a7a', pants: '#3a3a4a', armsForward: true, weapon: 'none', eyes: '#d8ff4a', glowEyes: true } },
  night_bat: { name: 'Night Bat', hp: 26, speed: 200, damage: 7, radius: 12, gold: 6, mass: 0.6, aggro: 480, color: '#3a2a4a', night: true, fly: 1.1,
    model: { kind: 'bat', color: '#3a2a4a' } },
  wraith: { name: 'Wraith', hp: 52, speed: 110, damage: 12, radius: 15, gold: 14, mass: 0.8, aggro: 460, color: '#b8c8ff', night: true, fly: 0.3,
    model: { kind: 'ghost', color: '#b8c8ff' } },
  bone_sentinel: { name: 'Bone Sentinel', hp: 82, speed: 100, damage: 15, radius: 15, gold: 16, mass: 1.2, aggro: 440, color: '#e9e4d4', night: true,
    model: { kind: 'humanoid', skeleton: true, skin: '#e9e4d4', shirt: '#e9e4d4', pants: '#e9e4d4', weapon: 'sword', shield: '#5a4a3a', eyes: '#ff4a2a', glowEyes: true } },
  shadow: { name: 'Shadow Thief', hp: 72, speed: 165, damage: 10, radius: 15, gold: 20, mass: 1, aggro: 480, color: '#1a1a2a', night: true, steals: 'gold', stealAmount: 50, human: true,
    model: { kind: 'humanoid', skin: '#1a1a2a', shirt: '#1a1a2a', pants: '#111118', hat: 'hood', hatColor: '#16161e', figure: 'man', wear: ['coat'], trim: '#3a2a4a', weapon: 'dagger', eyes: '#c04aff', glowEyes: true } },
  werewolf: { name: 'Werewolf', hp: 130, speed: 175, damage: 20, radius: 19, gold: 26, mass: 2, aggro: 500, color: '#6a5a4a', night: true,
    model: { kind: 'humanoid', scale: 1.2, bulk: 1.3, skin: '#6a5a4a', shirt: '#6a5a4a', pants: '#4a3a2a', fur: true, ears: 'wolf', snout: true, tail: true, weapon: 'none', eyes: '#ffcf3a', glowEyes: true } },
  vampire: { name: 'Vampire', hp: 120, speed: 130, damage: 18, radius: 16, gold: 30, mass: 1.3, aggro: 480, color: '#6a1a2a', night: true, human: true, lifesteal: 0.5,
    model: { kind: 'humanoid', skin: '#e8e0e8', shirt: '#1a1a1a', pants: '#1a1a1a', cape: '#8a1a2a', hairColor: '#111111', hair: 'slick', figure: 'man', wear: ['tie', 'tails'], under: '#e8e4e0', vest: '#6a1424', weapon: 'none', eyes: '#ff2a2a', glowEyes: true } },
  void_cultist: { name: 'Void Cultist', hp: 80, speed: 90, damage: 10, radius: 15, gold: 22, mass: 1, aggro: 480, color: '#8a4aff', night: true, human: true,
    ranged: { range: 350, cooldown: 1.8, speed: 300, damage: 15, color: '#c04aff', kind: 'void' },
    model: { kind: 'humanoid', skin: '#c8b8d8', shirt: '#2a1a3a', pants: '#1a1028', hat: 'hood', hatColor: '#2a1a3a', wear: ['robe'], trim: '#c0903a', weapon: 'staff', staffGlow: '#c04aff', figure: 'man', eyes: '#c04aff', glowEyes: true } },

  // --- Pyra ---
  imp: { name: 'Fire Imp', hp: 58, speed: 160, damage: 12, radius: 13, gold: 16, mass: 0.8, aggro: 440, color: '#e04a2a',
    ranged: { range: 290, cooldown: 2.2, speed: 300, damage: 13, color: '#ff8a2a', kind: 'fire' },
    model: { kind: 'humanoid', scale: 0.65, skin: '#3a2f30', shirt: '#3a2f30', pants: '#221b1c', horns: true, tail: true, weapon: 'none', eyes: '#fff0cc', glowEyes: true } },
  magma_brute: { name: 'Magma Brute', hp: 160, speed: 85, damage: 23, radius: 22, gold: 28, mass: 2.6, aggro: 380, color: '#5a2a1a',
    model: { kind: 'humanoid', golem: true, scale: 1.25, bulk: 1.5, skin: '#3a2420', shirt: '#3a2420', pants: '#2a1a16', core: '#ff6a1a', eyes: '#ff8a2a', glowEyes: true, weapon: 'none' } },
  dragonling: { name: 'Dragonling', hp: 200, speed: 105, damage: 26, radius: 22, gold: 40, mass: 2, aggro: 500, color: '#c8382c', fly: 0.7,
    ranged: { range: 320, cooldown: 2.0, speed: 300, damage: 18, color: '#ff8a2a', kind: 'fire' },
    model: { kind: 'dragon', color: '#c8382c' } },
  mech_walker: { name: 'Mech Walker', hp: 190, speed: 75, damage: 20, radius: 24, gold: 36, mass: 4, aggro: 480, color: '#5a5f6a', robot: true,
    ranged: { range: 400, cooldown: 1.7, speed: 420, damage: 14, color: '#ff6a1a', kind: 'fire' },
    model: { kind: 'mech', color: '#5a5f6a', accent: '#ff6a1a' } },
  syndicate_elite: { name: 'Syndicate Elite', hp: 140, speed: 110, damage: 18, radius: 17, gold: 34, mass: 1.8, aggro: 520, color: '#5a2a3a', human: true,
    ranged: { range: 400, cooldown: 1.3, speed: 480, damage: 14, color: '#ff3a6a', kind: 'laser' },
    model: { kind: 'humanoid', skin: '#e8b48a', shirt: '#3a1a24', pants: '#1a1a22', hat: 'spacehelm', hatColor: '#2a2a30', accent: '#b8505c', armor: '#6a2a3a', weapon: 'gun', shield: '#3a1a24' } },

  // --- special people ---
  infiltrator: { name: 'Syndicate Infiltrator', hp: 95, speed: 178, damage: 6, radius: 15, gold: 30, mass: 1, aggro: 520, color: '#5a2a7a', steals: 'weapon', human: true, special: true,
    model: { kind: 'humanoid', skin: '#e8b48a', shirt: '#352c40', pants: '#1a1028', hat: 'hood', hatColor: '#2a1a3a', wear: ['coat', 'belt'], weapon: 'dagger', mask: true, accent: '#a78fd0' } },
  warlord: { name: 'Warlord', hp: 420, speed: 95, damage: 26, radius: 24, gold: 120, mass: 4, aggro: 900, color: '#8a1a1a', human: true, special: true,
    model: { kind: 'humanoid', scale: 1.4, bulk: 1.4, skin: '#d09a6a', shirt: '#4a2429', pants: '#26262b', hat: 'crownhelm', hatColor: '#9a7d3e', cape: '#6b2329', armor: '#5a5a66', accent: '#b8505c', weapon: 'axe', shield: '#8a1a2a' } },
  raider: { name: 'Syndicate Raider', hp: 100, speed: 115, damage: 16, radius: 17, gold: 15, mass: 1.6, aggro: 900, color: '#6a2a2a', human: true,
    model: { kind: 'humanoid', skin: '#d9a77a', shirt: '#4a1a24', pants: '#1a1a22', hat: 'visor', hatColor: '#3a3a40', accent: '#b8505c', weapon: 'sword', shield: '#4a1a24' } },

  // --- story bosses ---
  scrap_titan: { name: 'Scrap Titan', hp: 430, speed: 70, damage: 22, radius: 40, gold: 150, mass: 10, aggro: 900, color: '#9a8a6a', robot: true, special: true,
    boss: { every: 3.2, moves: ['volley', 'slam', 'summon'], minion: 'scrap_drone' },
    ranged: { range: 420, cooldown: 99, speed: 380, damage: 10, color: '#ff6a1a', kind: 'fire' },
    model: { kind: 'mech', color: '#8a7a5a', accent: '#ff8a2a', size: 2.05 } },
  frost_colossus: { name: 'Frost Colossus', hp: 900, speed: 65, damage: 28, radius: 44, gold: 260, mass: 12, aggro: 900, color: '#bff3ff', special: true,
    boss: { every: 3.0, moves: ['nova', 'slam', 'charge'] },
    ranged: { range: 420, cooldown: 99, speed: 300, damage: 14, color: '#bff3ff', kind: 'ice', slow: 1.5 },
    model: { kind: 'humanoid', golem: true, scale: 2.3, bulk: 1.6, skin: '#a8d0e8', shirt: '#a8d0e8', pants: '#8ab0d0', core: '#6ad8ff', eyes: '#6ad8ff', glowEyes: true, weapon: 'none' } },
  hive_queen: { name: 'Hive Queen', hp: 1250, speed: 95, damage: 30, radius: 42, gold: 360, mass: 10, aggro: 900, color: '#d8a830', fly: 1.0, special: true,
    boss: { every: 2.8, moves: ['volley', 'summon', 'charge', 'nova'], minion: 'hive_drone' },
    ranged: { range: 420, cooldown: 99, speed: 300, damage: 16, color: '#c8ff6a', kind: 'orb', poison: 5 },
    model: { kind: 'bug', color: '#b88a20', wing: '#f8f0c0', size: 2.6, crown: true } },
  sand_wyrm: { name: 'Sand Wyrm', hp: 1700, speed: 110, damage: 34, radius: 46, gold: 450, mass: 12, aggro: 900, color: '#d8b060', fly: 0.6, special: true,
    boss: { every: 2.8, moves: ['volley', 'charge', 'nova', 'slam'] },
    ranged: { range: 440, cooldown: 99, speed: 320, damage: 18, color: '#ffb040', kind: 'fire' },
    model: { kind: 'dragon', color: '#c8a050', size: 2.2 } },
  syndicate_captain: { name: 'Captain Raxa', hp: 1500, speed: 120, damage: 30, radius: 26, gold: 420, mass: 6, aggro: 900, color: '#ff3a6a', human: true, special: true,
    boss: { every: 2.6, moves: ['volley', 'summon', 'charge'], minion: 'syndicate_gunner' },
    ranged: { range: 440, cooldown: 99, speed: 460, damage: 14, color: '#ff3a6a', kind: 'laser' },
    model: { kind: 'humanoid', scale: 1.5, bulk: 1.3, skin: '#a87650', shirt: '#241c1e', pants: '#17161a', hat: 'spacehelm', hatColor: '#26242a', accent: '#c8602c', armor: '#302d32', cape: '#4e1a1c', weapon: 'gun', hair: 'mohawk', hairColor: '#7a2f34' } },
  shade: { name: 'Shade', hp: 2000, speed: 140, damage: 34, radius: 26, gold: 520, mass: 6, aggro: 900, color: '#8a4aff', human: true, special: true,
    boss: { every: 2.4, moves: ['nova', 'blink', 'volley', 'summon'], minion: 'wraith' },
    ranged: { range: 440, cooldown: 99, speed: 320, damage: 18, color: '#c04aff', kind: 'void' },
    model: { kind: 'humanoid', scale: 1.45, skin: '#1a1028', shirt: '#1a1028', pants: '#100818', hat: 'hood', hatColor: '#100818', cape: '#4a2a6a', accent: '#8f78b8', weapon: 'sword', eyes: '#c04aff', glowEyes: true } },
  admiral_voss: { name: 'Admiral Kael Voss', hp: 3200, speed: 125, damage: 40, radius: 30, gold: 1000, mass: 8, aggro: 900, color: '#ff3a3a', human: true, special: true,
    boss: { every: 2.2, moves: ['volley', 'nova', 'charge', 'slam', 'summon', 'blink'], minion: 'syndicate_elite' },
    ranged: { range: 460, cooldown: 99, speed: 420, damage: 22, color: '#ff4a4a', kind: 'void' },
    model: { kind: 'humanoid', scale: 1.7, bulk: 1.35, skin: '#cfa98f', face: 'voss', shirt: '#2c2c32', pants: '#16161a', hat: 'crownhelm', hatColor: '#3c3f45', accent: '#c8602c', armor: '#3f4248', cape: '#121015', beard: 'short', hairColor: '#8c8c92', great: true, weapon: 'sword', shield: '#4a4c52' } },
};

// Visual themes. decor weights pick scenery; weather: snow | embers | spores | leaves | sand | rain | ash | void | null.
const THEMES = {
  outpost: { ground: '#36442d', ground2: '#414c31', fog: '#56606a', decor: { neon_lamp: 3, hex_crate: 3, solar_panel: 2, antenna: 1, barrier: 2, bush: 2, grass: 3 }, weather: null },
  ruins: { ground: '#3d4a33', ground2: '#4c5236', fog: '#56606a', decor: { pillar: 4, arch: 2, rune_stone: 3, tree: 2, bush: 3, flower: 4, grass: 5, rock: 1, pond: 2 }, weather: 'leaves' },
  scrap: { ground: '#4f463a', ground2: '#5e5344', fog: '#5a5650', decor: { scrap_pile: 5, wreck: 2, antenna: 2, barrel: 3, hex_crate: 2, rock: 2 }, weather: 'sand' },
  forest: { ground: '#2f3d2b', ground2: '#3c4730', fog: '#56606a', decor: { tree: 6, pine: 3, bush: 3, fern: 4, rock: 1, mushroom_small: 3, rune_stone: 1, lake: 2 }, weather: 'leaves' },
  snow: { ground: '#8e9fb5', ground2: '#7f90a8', fog: '#3c4f72', decor: { snowpine: 7, rock: 3, ice_crystal: 1, pod: 1, pond: 2 }, weather: 'snow' },
  lab: { ground: '#6f7f96', ground2: '#64748c', fog: '#3c4f72', decor: { cryo_tank: 4, antenna: 2, barrier: 3, hex_crate: 3, neon_lamp: 2, ice_crystal: 2 }, weather: 'snow' },
  ice: { ground: '#5f7e98', ground2: '#557390', fog: '#3c4f72', decor: { ice_crystal: 6, snowpine: 2, rock: 2, lake: 4, pillar: 1 }, weather: 'snow' },
  jungle: { ground: '#48603a', ground2: '#5a6c3e', fog: '#a0d0a0', decor: { palm: 3, tree: 2, fern: 7, bush: 4, flower: 3, pillar: 1, lake: 2, pond: 1 }, weather: 'rain' },
  swamp: { ground: '#4a5a3a', ground2: '#3e4e32', fog: '#8a9a7a', decor: { deadtree: 4, reeds: 5, lake: 3, pond: 4, mushroom_small: 2, wreck: 1 }, weather: 'rain' },
  mushroom: { ground: '#3d4232', ground2: '#30382a', fog: '#a4b4a4', decor: { mushroom_giant: 5, mushroom_small: 5, crystal: 2, fern: 2, pond: 2 }, weather: 'spores' },
  desert: { ground: '#a47f55', ground2: '#b38d60', fog: '#b07a52', decor: { cactus: 4, rock: 3, skull: 2, obelisk: 1, wreck: 1 }, weather: 'sand' },
  temple: { ground: '#96785a', ground2: '#a58566', fog: '#b07a52', decor: { pillar: 5, obelisk: 2, arch: 2, rune_stone: 3, rock: 2 }, weather: 'sand' },
  den: { ground: '#5a4a3a', ground2: '#4c3e30', fog: '#8a6248', decor: { hex_crate: 4, barrel: 4, neon_lamp: 3, barrier: 3, tent: 2, antenna: 1 }, weather: null },
  graveyard: { ground: '#46502f', ground2: '#3c4429', fog: '#4a4a6a', decor: { tombstone: 7, deadtree: 4, skull: 2, fence: 2 }, weather: 'void' },
  hollow: { ground: '#3a4a2a', ground2: '#313d26', fog: '#3a3058', decor: { deadtree: 6, void_spire: 2, rock: 2, mushroom_small: 3, crystal: 2 }, weather: 'void' },
  citadel: { ground: '#56684a', ground2: '#64705a', fog: '#3a3a5a', decor: { tower: 2, banner: 3, pillar: 3, void_spire: 2, rock: 2 }, weather: 'void' },
  volcano: { ground: '#272525', ground2: '#343031', fog: '#3a2a26', decor: { lava: 4, rock: 5, deadtree: 1, wreck: 1 }, weather: 'embers' },
  dragon: { ground: '#322e2e', ground2: '#262324', fog: '#3a2a26', decor: { lava: 4, rock: 5, skull: 0.5, pillar: 1 }, weather: 'embers' },
  voidgate: { ground: '#1d1a22', ground2: '#26212c', fog: '#36204a', decor: { void_spire: 5, pillar: 3, lava: 2, rune_stone: 2 }, weather: 'ash' },
};

// Each planet is its own map: a grid of sectors. The outpost sector holds your ship, NPCs and an armory.
// sky: colours of the sky dome (top) and objects you see in the sky. alwaysNight: no day on this planet.
const PLANETS = [
  { id: 'haven', name: 'Haven', desc: 'Your home: a green colony world built on Ancient ruins.', color: '#5fbf6a', cols: 2, rows: 2, outpost: 'haven_outpost',
    sky: { top: '#4a8ad8', night: '#050a1c', bodies: [{ color: '#d8c8ff', size: 9, dir: [0.5, 0.35, -0.8], ring: '#b0a0e0' }, { color: '#ffe0b0', size: 4, dir: [-0.7, 0.5, -0.5] }] } },
  { id: 'glacius', name: 'Glacius', desc: 'Warm lights under the ice. The calendar on the wall is wrong.', color: '#a8e0ff', cols: 2, rows: 2, outpost: 'glacius_base',
    sky: { top: '#7ab0e0', night: '#060c20', bodies: [{ color: '#6a8ad8', size: 18, dir: [-0.4, 0.3, -0.85], ring: '#d0e0ff' }] } },
  { id: 'verdant', name: 'Verdant', desc: 'A jungle with no roads and no metal. Something is making it sick.', card: 'a forest that does not wake', color: '#4ac85a', cols: 2, rows: 2, outpost: 'verdant_camp',
    sky: { top: '#4a9a8a', night: '#041410', bodies: [{ color: '#f0d890', size: 6, dir: [0.6, 0.45, -0.6] }, { color: '#c0f0d0', size: 3, dir: [-0.5, 0.6, -0.6] }] } },
  { id: 'kesh', name: 'Kesh', desc: 'Five sail wagons that never stop, on a desert where the night eats whatever does.', color: '#e8c070', cols: 2, rows: 2, outpost: 'kesh_bazaar',
    sky: { top: '#d89a5a', night: '#140a10', bodies: [{ color: '#fff0b0', size: 10, dir: [0.3, 0.5, -0.8] }, { color: '#ff9a6a', size: 5, dir: [-0.6, 0.35, -0.7] }] } },
  { id: 'nocturne', name: 'Nocturne', desc: 'One evening that never ended. Everybody is still waiting for midnight.', color: '#8a6ad8', cols: 2, rows: 2, outpost: 'nocturne_refuge', get alwaysNight() { return !morningCame(); }, // until the moon is back (js/moonrise.js)
    sky: { top: '#0a0618', night: '#0a0618', bodies: [{ color: '#c0b0ff', size: 14, dir: [0.4, 0.45, -0.8], ring: '#8a6ad8' }, { color: '#ff8aa8', size: 4, dir: [-0.6, 0.5, -0.6] }] } },
  { id: 'pyra', name: 'Pyra', desc: 'The world as it was on the day it was made. Every age has sent somebody to fight here.', color: '#ff6a3a', cols: 2, rows: 2, outpost: 'pyra_base', alwaysNight: true, noDay: 'No day, no night',
    sky: { top: '#5a1a1a', night: '#100406', bodies: [{ color: '#ff4a2a', size: 22, dir: [-0.3, 0.25, -0.9] }, { color: '#2a0a3a', size: 8, dir: [0.6, 0.6, -0.5], ring: '#c04aff' }] } },
];

// How long (in seconds) a pack may circle a hero who only stands there before one of them comes in by itself, although nobody made it.
// 0: whoever has a turn comes at once. This and nothing else decides what standing still costs, world by world and level by level.
const PRESS = {
  gentle:   { haven: 30, glacius: 30, verdant: 26, kesh: 9, nocturne: 24, pyra: 20 },
  explorer: { haven: 12, glacius: 14, verdant: 11, kesh: 0, nocturne: 9, pyra: 7 },
  breaker:  { haven: 6, glacius: 7, verdant: 5, kesh: 0, nocturne: 4, pyra: 3 },
};

// Sectors. col/row are inside their planet; tier sets difficulty. Outposts are safe and owned from the start.
const ZONES = [
  // Haven
  { id: 'haven_outpost', planet: 'haven', name: 'Haven Colony', col: 0, row: 1, tier: 0, theme: 'outpost', outpost: true, enemies: [], night: [],
    shop: { name: 'Colony Armory', weapons: ['pulse_spear', 'energy_blade', 'pulse_blaster'], gadgets: ['nano_heal'], upgrades: true } },
  { id: 'overgrown_ruins', planet: 'haven', name: 'Overgrown Ruins', col: 0, row: 0, tier: 1, theme: 'ruins', enemies: ['scrap_drone', 'bio_slime'], night: ['husk', 'night_bat'],
    shop: { name: 'Relic Trader', weapons: ['war_axe'] } },
  { id: 'scrap_fields', planet: 'haven', name: 'Scrap Fields', col: 1, row: 1, tier: 1, theme: 'scrap', enemies: ['scrap_bot', 'scrap_drone', 'syndicate_thug'], night: ['husk', 'wraith'],
    shop: { name: "Scrapper's Den", weapons: ['scatter_gun'] } },
  { id: 'whisper_woods', planet: 'haven', name: 'Whisper Woods', col: 1, row: 0, tier: 2, theme: 'forest', enemies: ['cyber_wolf', 'syndicate_gunner', 'syndicate_thug'], night: ['husk', 'night_bat', 'wraith'],
    shop: { name: 'Ranger Station', weapons: ['long_rifle', 'ion_pike'] } },
  // Glacius
  { id: 'glacius_base', planet: 'glacius', name: 'The Hall of Old Things', col: 1, row: 0, tier: 0, theme: 'outpost', outpost: true, enemies: [], night: [],
    shop: { name: 'The Museum Shop', weapons: ['ion_repeater', 'twin_sabers', 'frost_carbine', 'cryo_lance', 'arc_trident'], gadgets: ['gravity_pulse'], upgrades: true } },
  { id: 'snow_peaks', planet: 'glacius', name: 'Snow Peaks', closed: true, col: 0, row: 1, tier: 2, theme: 'snow', enemies: ['yeti', 'frost_wolf'], night: ['wraith', 'werewolf'],
    shop: { name: 'Peak Hermit', weapons: [] } },
  { id: 'cryo_lab', planet: 'glacius', name: 'The Deep Snow', closed: true, col: 1, row: 1, tier: 3, theme: 'lab', enemies: ['cryo_trooper', 'sentry_bot', 'syndicate_gunner'], night: ['wraith', 'bone_sentinel'],
    shop: { name: 'Lab Vault', weapons: [] } },
  { id: 'frozen_lake', planet: 'glacius', name: 'Frozen Lake', closed: true, col: 0, row: 0, tier: 3, theme: 'ice', enemies: ['cryo_trooper', 'yeti', 'frost_wolf'], night: ['wraith', 'werewolf'],
    shop: { name: 'Ice Forge', weapons: [] } },
  // Verdant
  { id: 'verdant_camp', planet: 'verdant', name: 'Verdant Camp', col: 0, row: 0, tier: 0, theme: 'outpost', outpost: true, enemies: [], night: [],
    shop: { name: 'The Trading Mat', weapons: ['venom_needler', 'frost_carbine'], gadgets: ['combat_drone'], upgrades: true } },
  { id: 'deep_jungle', planet: 'verdant', name: 'Deep Jungle', col: 1, row: 0, tier: 3, theme: 'jungle', enemies: [], night: [],
    shop: { name: "Hunter's Hut", weapons: ['plasma_katana'] } },
  { id: 'murky_swamp', planet: 'verdant', name: 'Murky Swamp', col: 0, row: 1, tier: 3, theme: 'swamp', enemies: [], night: [],
    shop: { name: 'The Reed Trader', weapons: ['sun_bow'] } },
  { id: 'spore_grove', planet: 'verdant', name: 'Spore Grove', col: 1, row: 1, tier: 4, theme: 'mushroom', enemies: [], night: [],
    shop: { name: 'The Mushroom Stall', weapons: ['gravity_hammer'] } },
  // Kesh
  { id: 'kesh_bazaar', planet: 'kesh', name: 'The Long Sail', col: 0, row: 1, tier: 0, theme: 'outpost', outpost: true, enemies: [], night: [],
    shop: { name: 'Zara\'s Wagon', weapons: ['sun_bow', 'shock_pistol', 'solar_lance', 'inferno_shotgun', 'rail_gun'], gadgets: ['energy_shield'], upgrades: true, purse: true } },
  { id: 'dune_sea', planet: 'kesh', name: 'The Long Road', col: 1, row: 1, tier: 4, theme: 'desert', enemies: ['sand_raider'], night: ['sand_raider'],
    shop: { name: 'The Water Seller', weapons: ['shock_pistol'] } },
  { id: 'sun_temple', planet: 'kesh', name: 'The Long Road', col: 0, row: 0, tier: 4, theme: 'desert', enemies: ['sand_raider'], night: ['sand_raider'],
    shop: { name: 'The Offering Table', weapons: ['solar_lance'] } },
  { id: 'syndicate_den', planet: 'kesh', name: 'The Long Road', col: 1, row: 0, tier: 4, theme: 'desert', enemies: ['sand_raider'], night: ['sand_raider'],
    shop: { name: 'Black Market', weapons: ['inferno_shotgun', 'rail_gun'], purse: true } },
  // Nocturne: nobody lies in wait here since R11, somebody has stolen the moon (js/case.js)
  { id: 'nocturne_refuge', planet: 'nocturne', name: 'Lantern Refuge', col: 1, row: 1, tier: 0, theme: 'outpost', outpost: true, enemies: [], night: [],
    shop: { name: 'The Lamplighter\'s Cupboard', weapons: ['plasma_launcher', 'rail_gun'], upgrades: true } },
  { id: 'grave_fields', planet: 'nocturne', name: 'Grave Fields', col: 0, row: 1, tier: 5, theme: 'graveyard', enemies: [], night: [],
    shop: { name: 'Gravekeeper', weapons: ['shadow_edge'] } },
  { id: 'hollow_woods', planet: 'nocturne', name: 'Hollow Woods', col: 1, row: 0, tier: 5, theme: 'hollow', enemies: [], night: [],
    shop: { name: 'Hollow Shrine', weapons: ['titan_maul'] } },
  { id: 'black_citadel', planet: 'nocturne', name: 'Black Citadel', col: 0, row: 0, tier: 5, theme: 'citadel', enemies: [], night: [],
    shop: { name: 'Citadel Vault', weapons: ['shadow_edge', 'titan_maul'] } },
  // Pyra
  { id: 'pyra_base', planet: 'pyra', name: 'Forward Base', col: 0, row: 1, tier: 0, theme: 'outpost', outpost: true, enemies: [], night: [],
    shop: { name: 'Forward Armory', weapons: ['magma_cleaver', 'plasma_launcher'], upgrades: true } },
  { id: 'ember_wastes', planet: 'pyra', name: 'Ember Wastes', col: 1, row: 1, tier: 6, theme: 'volcano', enemies: ['imp', 'magma_brute', 'mech_walker'], night: [],
    shop: { name: 'War Forge', weapons: ['magma_cleaver'] } },
  { id: 'dragon_spire', planet: 'pyra', name: 'Dragon Spire', col: 0, row: 0, tier: 6, theme: 'dragon', enemies: ['dragonling', 'imp', 'syndicate_brute'], night: [],
    shop: { name: 'Dragon Forge', weapons: ['void_spear'] } },
  { id: 'void_gate', planet: 'pyra', name: 'The Void Gate', col: 1, row: 0, tier: 6, theme: 'voidgate', enemies: ['syndicate_elite', 'mech_walker', 'void_cultist'], night: [],
    shop: { name: 'Ancient Cache', weapons: ['star_cannon'] } },
];

const START_PLANET = 'haven';
// The title of every level: a pun. It stands large wherever one sees which level it is, with the short name of the place small below it (map, landing, arrival, Captain's list, pause page).
// All titles are here and nowhere else. The ids, the saves, the talks, the recorded lines and the steps ("Fly to Kesh") go on with the short name.
const WORLD_TITLES = {
  haven: 'Haven Can Wait',
  glacius: 'Ice to Meet You',
  verdant: 'Tree’s a Crowd',
  kesh: 'Kesh Me If You Can',
  nocturne: 'Fangs for Coming',
  pyra: 'The Floor Is Lava',
  rattle: 'The Not So Super Toy World',
  earth: 'MogeLi',
  space: 'I Need Some Space',
};
// The ground of the cover behind the title (js/ready.js; for the toy world the paper that folds, js/rattle.js): each world in its own colour, from the light in the middle to the edge. Dark enough for the light letters of the titles, with a contrast of 4.5 and more.
const WORLD_COVERS = {
  haven: ['#5a7236', '#3d5023', '#161e0d'],
  glacius: ['#38728f', '#234e69', '#0f2536'],
  verdant: ['#2c7a55', '#1b563b', '#0a261a'],
  kesh: ['#8b672e', '#6d4f24', '#30220f'],
  nocturne: ['#8a3557', '#5e2242', '#260f20'],
  pyra: ['#a83f1e', '#762612', '#2c0c08'],
  rattle: ['#2a74a2', '#1f5c86', '#123c5c'],
  earth: ['#53689c', '#364775', '#151d38'],
};
const coverGround = (el, id) => (WORLD_COVERS[id] || WORLD_COVERS.haven).forEach((c, i) => el.style.setProperty('--c' + i, c));
const worldTitle = id => WORLD_TITLES[id] || PLANET_BY_ID[id].name;
const worldCard = (cap = G.planet.desc) => ({ title: worldTitle(G.planet.id), place: G.planet.name, cap }); // for a film: the card of the world one stands on
const PLANET_BY_ID = {};
for (const p of PLANETS) PLANET_BY_ID[p.id] = p;
for (const id in WEAPONS) WEAPONS[id].id = id;
for (const id in GADGETS) GADGETS[id].id = id;
for (const id in ENEMY_TYPES) ENEMY_TYPES[id].id = id;
const isRanged = w => w.cls === 'gun';
