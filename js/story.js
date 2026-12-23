// Story: characters, NPCs, the main quest, side quests and the quest engine.
// The main quest is a list of steps; each step has an objective and optional dialogue
// when it starts (start) and when it is completed (done). {name} is replaced by the hero's name.

const CHARACTERS = {
  aria: { name: 'ARIA', title: 'Ancient starship AI', color: '#5ff0ff', icon: '◈' },
  mira: { name: 'Elder Mira', title: 'Leader of Haven Colony', color: '#ffd27a', icon: '👵' },
  tobi: { name: 'Tobi', title: 'Young mechanic', color: '#ffb060', icon: '🔧' },
  voss: { name: 'Admiral Kael Voss', title: 'Leader of the Void Syndicate · transmission', color: '#ff4a4a', icon: '☠' },
  brann: { name: 'Captain Brann', title: 'Glacius Base security', color: '#a8e0ff', icon: '🪖' },
  oren: { name: 'Dr. Oren', title: 'Cryo scientist', color: '#d8f0ff', icon: '🔬' },
  nalu: { name: 'Chief Nalu', title: 'Verdant tribe', color: '#7dff8a', icon: '🌿' },
  kiri: { name: 'Kiri', title: 'Jungle hunter', color: '#c8ff6a', icon: '🏹' },
  zara: { name: 'Zara', title: 'Smuggler of Kesh', color: '#ffc070', icon: '💰' },
  ves: { name: 'Old Ves', title: 'Lantern keeper', color: '#ffe08a', icon: '🏮' },
  lio: { name: 'Lio', title: 'Refuge scout', color: '#c8b8ff', icon: '🌙' },
  ilse: { name: 'Commander Ilse', title: 'Free Colonies', color: '#ff9a6a', icon: '⭐' },
  dex: { name: 'Sergeant Dex', title: 'Free Colonies', color: '#ffb08a', icon: '🎖️' },
};

// NPCs stand in outposts (dx, dy from the sector centre). flag: only there once that story flag is set.
const NPCS = [
  { id: 'mira', zone: 'haven_outpost', dx: -190, dy: 30, model: { figure: 'woman', skin: '#e8c0a0', shirt: '#6a8a5a', pants: '#4a3a2a', hair: 'bun', hairColor: '#e8e4dc', wear: ['shirt', 'skirt', 'scarf'], over: '#5d7550', trim: '#a8593a', build: { belly: 0.5, hips: 0.7, chest: 0.2, limbs: 0.4 } } },
  { id: 'tobi', zone: 'haven_outpost', dx: -90, dy: 190, model: { figure: 'man', skin: '#553220', shirt: '#d68a1e', pants: '#3a3a4a', hair: 'curly', hairColor: '#1d1a17', hat: 'headband', hatColor: '#3ab0ff', scale: 0.8, wear: ['apron', 'belt'], trim: '#5a4632', under: '#8fb0a8', build: { belly: -0.2, chest: -0.7, limbs: -0.6, jaw: -0.9, nose: -0.7, cheeks: 0.8 } } },
  { id: 'brann', zone: 'glacius_base', dx: -190, dy: 30, model: { figure: 'stout', skin: '#f6d3b3', shirt: '#34566a', pants: '#2b3a46', hair: 'ring', hairColor: '#9a7a5a', beard: 'short', wear: ['coat', 'scarf', 'belt'], over: '#34566a', trim: '#c98a3c', under: '#e4e0d4', build: { belly: 0.95, chest: 0.6, jaw: 0.8, nose: 0.9, cheeks: 0.6, brow: 0.6 } } },
  { id: 'oren', zone: 'glacius_base', dx: -90, dy: 190, flag: 'oren_saved', model: { figure: 'woman', skin: '#ffe0c4', shirt: '#c4703a', pants: '#5a6a7a', hair: 'bob', hairColor: '#c4502d', wear: ['coat', 'glasses'], over: '#e9ecec', trim: '#8a9aa4', build: { chest: -0.3, limbs: -0.5 } } },
  { id: 'nalu', zone: 'verdant_camp', dx: -190, dy: 30, model: { figure: 'man', skin: '#341c10', shirt: '#6a4a2a', pants: '#5a3a22', hair: 'dreads', hairColor: '#b8b0a4', hat: 'headband', hatColor: '#c8ff6a', wear: ['robe', 'ruff', 'belt'], over: '#7a5a34', trim: '#d8c8a0', under: '#4a2a18', vest: '#5a3a22', build: { chest: 0.9, belly: 0.4, jaw: 0.9, brow: 0.9, nose: 0.5 } } },
  { id: 'kiri', zone: 'verdant_camp', dx: -90, dy: 190, model: { figure: 'woman', skin: '#a0673d', shirt: '#3a5a2a', pants: '#4a3a2a', hair: 'braids', hairColor: '#4a2f1b', wear: ['vest', 'belt', 'pads'], over: '#6a4c2c', trim: '#c8b078', build: { limbs: 0.5, chest: 0.2 } } },
  { id: 'zara', zone: 'kesh_bazaar', dx: -190, dy: 30, model: { figure: 'woman', skin: '#c68a5c', shirt: '#c02a4a', pants: '#3a2a22', hair: 'long', hairColor: '#1d1a17', accent: '#ffb040', wear: ['robe', 'scarf'], over: '#a82844', trim: '#e0a83c', build: { hips: 0.7, chest: 0.4 } } },
  { id: 'ves', zone: 'nocturne_refuge', dx: -190, dy: 30, model: { figure: 'man', skin: '#e8d0c0', shirt: '#4a3a5a', pants: '#2a2230', beard: 'long', hairColor: '#e8e4dc', hat: 'hood', hatColor: '#3a2a4a', staff: true, wear: ['robe'], trim: '#a8904a', build: { chest: -0.6, limbs: -0.6, nose: 1.1, cheeks: -0.8 } } },
  { id: 'lio', zone: 'nocturne_refuge', dx: -90, dy: 190, model: { figure: 'man', skin: '#f6d3b3', shirt: '#2a2a4a', pants: '#1a1a2a', hair: 'side', hairColor: '#d8d8e0', accent: '#c08aff', scale: 0.85, wear: ['coat', 'scarf'], trim: '#8a6ab8', build: { chest: -0.8, limbs: -0.8, jaw: -0.9, nose: -0.5 } } },
  { id: 'ilse', zone: 'pyra_base', dx: -190, dy: 30, model: { figure: 'woman', skin: '#432616', shirt: '#5a4a3a', pants: '#2a2a2a', hair: 'crop', hairColor: '#c4502d', wear: ['jacket', 'pads', 'belt'], over: '#6a5a48', trim: '#a87a3a', build: { chest: 0.6, limbs: 0.8 } } },
  { id: 'dex', zone: 'pyra_base', dx: -90, dy: 190, model: { figure: 'man', skin: '#26140b', shirt: '#4a5a3a', pants: '#2a2a22', hair: 'crop', hairColor: '#17120e', wear: ['vest', 'pads', 'belt', 'pack'], over: '#5a6a4a', trim: '#2f3428', under: '#6a7058', build: { chest: 1.1, limbs: 1.1, jaw: 1.1, brow: 1 } } },
];

const STORY_INTRO = [
  'On Haven, the year is 3127.',
  'Long ago the Ancients ruled these stars. Before they vanished, they locked away a terrible power, the Void Heart, behind a gate on the fire world Pyra.',
  'They sealed the gate with five Star Keys and hid them across the sector.',
  'Now Admiral Kael Voss and his Void Syndicate are hunting for those keys.',
  'Last night, Syndicate drones attacked Haven, a quiet colony built on Ancient ruins. Your home.',
];

// What each chapter is about, shown in the journal (J) once the chapter has started.
const CHAPTER_STORIES = [
  'Syndicate drones raided Haven, your home colony, digging for something in the Overgrown Ruins. Find out what they wanted.',
  'ARIA, the mind of the Ancient starship Lumen, chose you. The first Star Key lies on the ice world Glacius, where the Syndicate took the Cryo Lab and Dr. Oren with it.',
  'The first key pointed to Verdant. The Syndicate poisoned the jungle, and the hive in the Spore Grove grew a monstrous queen who guards the second key.',
  'On the desert world Kesh, the Ancients built a Sun Temple. Zara, a smuggler with a soft spot for heroes, knows how to open it.',
  'On Nocturne the sun never rises. The assassin Shade waits in the Black Citadel with the fourth key, behind a gate sealed by the souls of the dead.',
  'Voss holds the fifth key and waits at the Void Gate on Pyra. With the help of the Free Colonies, break through his lines and stop him before he opens the Gate.',
  'The Void Gate is sealed forever and the sector is safe. Fly free, conquer every sector and collect every weapon.',
];

// Step types: talk (npc) · kill (count, zone?, types?) · collect (item, count, zone?, types?, chance)
// · reach (zone, dx, dy) · activate (zone, points, what) · boss (boss, zone, dx, dy) · ship · travel (planet) · done
const MAIN_QUEST = [
  // ----- Chapter 1: Haven -----
  { chapter: 'Chapter 1 · The Fallen Star', type: 'talk', npc: 'mira', text: 'Talk to Elder Mira in Haven Colony',
    done: [['mira', '{name}! Thank the stars you\'re alive. Syndicate drones hit the colony last night.'],
      ['mira', 'They weren\'t after food or credits. They were digging in the Overgrown Ruins, north of here.'],
      ['mira', 'Take your spear and clear them out. And find out what they were looking for.']] },
  { type: 'kill', count: 4, zone: 'overgrown_ruins', text: 'Destroy the Syndicate machines in the Overgrown Ruins' },
  { type: 'reach', zone: 'overgrown_ruins', dx: -260, dy: -240, text: 'Investigate the strange signal in the ruins',
    done: [['aria', '...Signal acquired. Life form detected. Hello?'],
      ['aria', 'I am ARIA, the mind of the Ancient starship Lumen. I have been asleep for nine thousand years.'],
      ['aria', 'The Syndicate tried to rip my core out of these ruins. You stopped them. I choose you, {name}.'],
      ['aria', 'My ship crashed beside your colony long before it was built. Help me repair it, and I will take you to the stars.']],
    reward: { flag: 'aria' } },
  { type: 'collect', item: 'Power Cell', icon: '🔋', count: 3, zone: 'scrap_fields', types: ['scrap_bot', 'scrap_drone'], chance: 1,
    text: 'Collect power cells from robots in the Scrap Fields',
    start: [['aria', 'The Lumen needs three power cells. The Scrap Fields to the east are full of old robots. They run on exactly what we need.'], ['aria', 'It fell in two pieces, I think. I am one. The other is very warm, and far to the east.']],
    done: [['aria', 'Three cells. Now the warp core... I can sense it inside something very large.']] },
  { type: 'boss', boss: 'scrap_titan', zone: 'scrap_fields', dx: 260, dy: 260, text: 'Defeat the Scrap Titan and take the warp core',
    start: [['aria', 'The walker from this morning is turning around. It smells the warp core, and so do I: the core is in its belly, inside a war machine made of scrap.'], ['aria', 'That machine is its heart, {name}. If the Titan dies, the Harrow dies.']],
    done: [['aria', 'Warp core recovered.'], ['aria', 'I have read about the Harrow. It has emptied eleven worlds. Nobody ever stopped it. You did it with a spear.'], ['aria', 'Bring everything back to the Lumen in Haven Colony. I would like to see the sky again.']] },
  { type: 'ship', text: 'Repair the Lumen in Haven Colony (press E at the ship)',
    done: [['aria', 'Power cells: online. Warp core: online. The Lumen flies again!'],
      ['tobi', 'Wait. This wreck has been here forever. And it also landed last night?'],
      ['tobi', '... I only fix things. I do not ask them questions.'],
      ['mira', 'You did more for Haven in one day than anyone in years. Take these grenades. Press F to throw one.'],
      ['voss', 'So the little colonist woke up the old machine. How touching.'],
      ['voss', 'I am Admiral Kael Voss. Five keys open the Void Heart. With it, nobody says no to me again.'],
      ['voss', 'Stay on your farm, colonist. Or don\'t. I would enjoy hunting you.'],
      ['aria', 'The Star Keys seal the Void Gate on Pyra. If Voss opens it, every world in this sector will burn.'],
      ['aria', 'My records place the first key on Glacius. Press E at the ship to open the star map.']],
    reward: { gold: 150, gadget: 'frag_grenade', flag: 'ship', unlock: 'glacius' } },
  { type: 'travel', planet: 'glacius', text: 'Fly to Glacius (press E at the ship to open the star map)' },

  // ----- Chapter 2: Glacius -----
  { chapter: 'Chapter 2 · Frozen Signal', type: 'talk', npc: 'brann', text: 'Talk to Captain Brann at Glacius Base',
    done: [['brann', 'A visitor. Flying a museum piece. You picked a bad week, friend.'],
      ['brann', 'The Syndicate took our Cryo Lab, north of here. Dr. Oren was inside. Not a word since.'],
      ['brann', 'Go after them if you like. The armory is open. And mind the calendar over there. It upsets people.']] },
  { type: 'reach', zone: 'cryo_lab', dx: 240, dy: -230, text: 'Search the Cryo Lab for Dr. Oren',
    done: [['aria', 'Life signs behind that door. And troopers, coming this way. It is a trap, {name}.']] },
  { type: 'kill', count: 5, zone: 'cryo_lab', text: 'Fight off the ambush in the Cryo Lab',
    done: [['oren', 'You are not Syndicate. You are not even from this century. Is that a spear? A real one?'],
      ['oren', 'Sorry. The key. It is under the Frozen Lake, inside the Colossus. They wanted my notes on it.'],
      ['oren', 'The lake is not cold, you see. It is stopped. Three pylons hold the stop. Wake them, and everything in there starts again. Everything.'],
      ['oren', 'I will be at the Base. Come by. I have so many questions about soup.']],
    reward: { flag: 'oren_saved' } },
  { type: 'activate', zone: 'frozen_lake', what: 'ice pylon', points: [[-280, -250], [270, -220], [0, 300]], text: 'Wake the ice pylons on the Frozen Lake (stand next to one and press E)',
    done: [['aria', 'The lake is moving again. So is the thing under it.']] },
  { type: 'boss', boss: 'frost_colossus', zone: 'frozen_lake', dx: 0, dy: -300, text: 'Defeat the Frost Colossus',
    done: [['aria', 'The first Star Key. It is warm, is it not? It remembers its makers.'],
      ['aria', 'Strange. I have held this before. That cannot be right. I was asleep.'],
      ['aria', 'There is a signal inside it. A jungle world called Verdant. The second key is there.']],
    reward: { gold: 300, key: true, unlock: 'verdant' } },
  { type: 'travel', planet: 'verdant', text: 'Fly to Verdant' },

  // ----- Chapter 3: Verdant -----
  { chapter: 'Chapter 3 · The Hive', type: 'talk', npc: 'nalu', text: 'Talk to Chief Nalu at Verdant Camp',
    done: [['nalu', 'Cloud-walker. The forest is sick. The Syndicate poured poison into the Spore Grove.'],
      ['nalu', 'The hive there grew a queen, huge and angry. Her spores are killing my people.'],
      ['nalu', 'Bring me four spore sacs from the hive creatures. I can brew a cure from them.']] },
  { type: 'collect', item: 'Spore Sac', icon: '🟡', count: 4, planet: 'verdant', types: ['hive_drone', 'sporeling'], chance: 1, text: 'Collect spore sacs from hive drones and sporelings',
    done: [['nalu', 'Good. The cure is brewing. But the swamp still breathes poison. The Syndicate left three toxic pumps there.']] },
  { type: 'activate', zone: 'murky_swamp', what: 'toxic pump', points: [[-260, -240], [270, -180], [-30, 290]], text: 'Shut down the toxic pumps in the Murky Swamp (press E next to one)',
    done: [['nalu', 'The air is clearing. Now only the Queen remains. She guards the second key in the Spore Grove.']] },
  { type: 'boss', boss: 'hive_queen', zone: 'spore_grove', dx: 250, dy: 250, text: 'Defeat the Hive Queen in the Spore Grove',
    done: [['nalu', 'The forest breathes again. Take the shining stone she guarded. It was never ours.'],
      ['aria', 'The second Star Key. Its signal points to Kesh, a desert world. The Ancients built a temple there.']],
    reward: { gold: 450, key: true, unlock: 'kesh' } },
  { type: 'travel', planet: 'kesh', text: 'Fly to Kesh' },

  // ----- Chapter 4: Kesh -----
  { chapter: 'Chapter 4 · Temple of the Sun', type: 'talk', npc: 'zara', text: 'Find Zara in the Kesh Bazaar',
    done: [['zara', 'Nice ship. I\'d steal it, but your AI would probably electrocute me. I\'m Zara.'],
      ['zara', 'You want into the Sun Temple? The door only opens when the three sun obelisks in the Dune Sea are lit.'],
      ['zara', 'Light them, and I\'ll tell you a secret about Voss. For free. Well... almost free.']] },
  { type: 'activate', zone: 'dune_sea', what: 'sun obelisk', points: [[-270, -230], [260, -260], [240, 260]], text: 'Light the sun obelisks in the Dune Sea (press E next to one)',
    done: [['aria', 'The obelisks are shining their light on the temple. The door is open!']] },
  { type: 'reach', zone: 'sun_temple', dx: -40, dy: -300, text: 'Enter the inner sanctum of the Sun Temple',
    done: [['aria', 'The sand is moving... It\'s a wyrm! It made the key its nest!']] },
  { type: 'boss', boss: 'sand_wyrm', zone: 'sun_temple', dx: 200, dy: -260, text: 'Defeat the Sand Wyrm',
    done: [['aria', 'The third Star Key. Three of five.'],
      ['zara', 'As promised: Voss\'s captain, Raxa, runs the Syndicate Den east of here. She knows where Shade keeps the fourth key.']],
    reward: { gold: 400, key: true, flag: 'zara_bounty' } },
  { type: 'boss', boss: 'syndicate_captain', zone: 'syndicate_den', dx: 250, dy: -250, text: 'Defeat Captain Raxa in the Syndicate Den',
    start: [['zara', 'Raxa never goes anywhere without her gunners. Good luck, hero.']],
    done: [['voss', 'Raxa was useful. You are becoming... annoying.'],
      ['voss', 'Shade is waiting for you on Nocturne. Nobody comes back from Nocturne.'],
      ['aria', 'Raxa\'s data shows the way to Nocturne, a world where the sun never rises. Be careful, {name}.']],
    reward: { gold: 500, unlock: 'nocturne' } },
  { type: 'travel', planet: 'nocturne', text: 'Fly to Nocturne' },

  // ----- Chapter 5: Nocturne -----
  { chapter: 'Chapter 5 · Eternal Night', type: 'talk', npc: 'ves', text: 'Talk to Old Ves in the Lantern Refuge',
    done: [['ves', 'A living face! The lanterns are all that keep the dark away here.'],
      ['ves', 'Shade waits in the Black Citadel, but its gate is sealed by the souls of the dead.'],
      ['ves', 'Free four soul shards from the restless dead of the Grave Fields, and the gate will open.']] },
  { type: 'collect', item: 'Soul Shard', icon: '💠', count: 4, zone: 'grave_fields', chance: 1, text: 'Free soul shards from the dead in the Grave Fields',
    done: [['ves', 'The shards are singing... The Citadel gate is open. May the lanterns guide you.']] },
  { type: 'boss', boss: 'shade', zone: 'black_citadel', dx: -250, dy: -250, text: 'Defeat Shade in the Black Citadel',
    done: [['aria', 'The fourth key... and a message hidden in Shade\'s armor.'],
      ['voss', 'Four keys. How kind of you to collect them for me, colonist.'],
      ['voss', 'I already hold the fifth. Come to Pyra and bring me the keys, or I will take them from you.'],
      ['aria', 'It\'s a trap, of course. But if Voss opens the Gate the wrong way, the Void Heart will destroy everything. Set course for Pyra.']],
    reward: { gold: 700, key: true, unlock: 'pyra' } },
  { type: 'travel', planet: 'pyra', text: 'Fly to Pyra' },

  // ----- Chapter 6: Pyra -----
  { chapter: 'Chapter 6 · The Void Gate', type: 'talk', npc: 'ilse', text: 'Report to Commander Ilse at the Forward Base',
    done: [['ilse', 'Commander Ilse, Free Colonies. Brann, Nalu and Zara sent word about you. You have friends now, {name}.'],
      ['ilse', 'The Syndicate holds the Ember Wastes. Break their lines and we can push on to the Gate.']] },
  { type: 'kill', count: 6, zone: 'ember_wastes', text: 'Break the Syndicate lines in the Ember Wastes',
    done: [['ilse', 'Their lines are broken! But three seals on Dragon Spire still shield the Gate.']] },
  { type: 'activate', zone: 'dragon_spire', what: 'gate seal', points: [[-250, -260], [260, -250], [250, 250]], text: 'Break the gate seals on Dragon Spire (press E next to one)',
    done: [['aria', 'The shield is down. Voss is at the Void Gate. This is it, {name}.']] },
  { type: 'boss', boss: 'admiral_voss', zone: 'void_gate', dx: 0, dy: -300, text: 'Defeat Admiral Kael Voss at the Void Gate',
    start: [['voss', 'At last. Hand over the keys, and I will let you watch the new age begin.']],
    done: [['voss', 'A thief and a farmer. I never counted you.'],
      ['aria', 'The fifth key! All five Star Keys together. I can seal the Void Gate forever.'],
      ['aria', '...It is done. The Void Heart sleeps again. The sector is safe.'],
      ['ilse', 'Every colony from Haven to Pyra will know your name, {name}.'],
      ['aria', 'Thank you for waking me, {name}. Wherever you fly next, I will be with you.']],
    reward: { gold: 1500, key: true, flag: 'victory' } },
  { chapter: 'Epilogue · Free flight', type: 'done', text: 'Conquer every sector and collect every weapon' },
];

// Side quests: an NPC asks you to kill some enemies on their planet. Rewarded once.
const SIDE_QUESTS = [
  { id: 'tobi_scrap', npc: 'tobi', title: 'Scrap for Tobi', types: ['scrap_bot', 'scrap_drone'], count: 6, planet: 'haven', reward: { gold: 120, weapon: 'ion_repeater' },
    offer: [['tobi', 'Whoa, you\'re the one with the Ancient ship? So cool!'], ['tobi', 'Can you get me robot parts? Smash 6 robots on Haven and I\'ll give you my blaster prototype!']],
    waiting: [['tobi', 'Still need more robot parts! Scrap bots and drones, anywhere on Haven.']],
    finish: [['tobi', 'Amazing! Here, my Ion Repeater. Careful, it gets hot.']] },
  { id: 'oren_data', npc: 'oren', title: 'Cold Data', types: ['cryo_trooper', 'sentry_bot'], count: 5, planet: 'glacius', reward: { gold: 250, weapon: 'frost_carbine' },
    offer: [['oren', 'The Syndicate troopers stole my data cores. Defeat 5 cryo troopers or sentries and I can rebuild my work.']],
    waiting: [['oren', 'Cryo troopers and sentries carry my data cores. Please bring them back!']],
    finish: [['oren', 'My research is safe! Take this Frost Carbine, I built it myself.']] },
  { id: 'kiri_hunt', npc: 'kiri', title: 'The Great Hunt', types: ['panther', 'lizardman'], count: 5, planet: 'verdant', reward: { gold: 350, weapon: 'plasma_katana' },
    offer: [['kiri', 'The poison drove the panthers and lizardmen mad. Hunt 5 of them with me, cloud-walker.']],
    waiting: [['kiri', 'The hunt is not over. Panthers and lizardmen, anywhere on Verdant.']],
    finish: [['kiri', 'You hunt like one of us. This blade burns like the sun. It\'s yours.'], ['kiri', 'It fell out of the sky when I was small. Very good for cutting fruit.']] },
  { id: 'zara_bounty', npc: 'zara', title: 'Bounty: Sand Raiders', types: ['sand_raider', 'syndicate_thug'], count: 4, planet: 'kesh', flag: 'zara_bounty', reward: { gold: 500, weapon: 'shock_pistol' },
    offer: [['zara', 'Business proposal: the sand raiders keep robbing my caravans. Take down 4 raiders or thugs and I\'ll pay well.']],
    waiting: [['zara', 'My caravans are still being robbed. Sand raiders and Syndicate thugs, please.']],
    finish: [['zara', 'Pleasure doing business. Credits, plus my favourite Shock Pistol.'], ['zara', 'Do not ask when I bought it. Ask where, and I will also not tell you.']] },
  { id: 'lio_cult', npc: 'lio', title: 'Silence the Cult', types: ['void_cultist', 'vampire'], count: 5, planet: 'nocturne', reward: { gold: 650, weapon: 'shadow_edge' },
    offer: [['lio', 'The Void Cult and the vampires keep putting out our lanterns. Can you stop 5 of them?']],
    waiting: [['lio', 'The cult is still out there. Void cultists and vampires.']],
    finish: [['lio', 'The lanterns are safe tonight. Take my Shadow Edge, it suits the dark.']] },
  { id: 'dex_mechs', npc: 'dex', title: 'Scrap the Mechs', types: ['mech_walker'], count: 3, planet: 'pyra', reward: { gold: 900, weapon: 'magma_cleaver' },
    offer: [['dex', 'Those Syndicate mech walkers are tearing up my squad. Bring down 3 of them.']],
    waiting: [['dex', 'More mechs out there, soldier. Ember Wastes and the Void Gate.']],
    finish: [['dex', 'Outstanding work. Here, this Magma Cleaver goes through armor like butter.']] },
];

const NPC_BY_ID = {};
for (const n of NPCS) NPC_BY_ID[n.id] = n;
const SIDE_BY_NPC = {};
for (const q of SIDE_QUESTS) SIDE_BY_NPC[q.npc] = q;

// ---------- Quest engine ----------

function newStory() {
  return { step: 0, count: 0, points: [], flags: {}, side: {}, keys: 0 };
}

function currentStep() { return MAIN_QUEST[G.prog.story.step] || MAIN_QUEST[MAIN_QUEST.length - 1]; }

function storyFlag(f) { return !!G.prog.story.flags[f]; }

function stepZone(step) { return step.zone ? ZONE_BY_ID[step.zone] : null; }

function stepPlanet(step) {
  if (step.planet) return step.planet;
  if (step.zone) return ZONE_BY_ID[step.zone].planet;
  if (step.npc) return ZONE_BY_ID[NPC_BY_ID[step.npc].zone].planet;
  if (step.type === 'ship') return START_PLANET;
  return null;
}

function fillName(text) { return text.replace(/\{name\}/g, G.prog.avatar.name); }

function npcVisible(n) { return (!n.flag || storyFlag(n.flag)) && (!n.when || n.when()); }

function npcsHere() { return NPCS.filter(n => ZONE_BY_ID[n.zone].planet === G.planet.id && npcVisible(n)); }

function npcPos(n) { const z = ZONE_BY_ID[n.zone]; return { x: z.cx + n.dx, y: z.cy + n.dy }; }

function stepProgressText(step) {
  const s = G.prog.story;
  if (step.type === 'kill' || step.type === 'collect') return ` (${s.count}/${step.count})`;
  if (step.type === 'activate') return ` (${s.points.length}/${step.points.length})`;
  return '';
}

function chapterOf(index) {
  for (let i = index; i >= 0; i--) if (MAIN_QUEST[i].chapter) return MAIN_QUEST[i].chapter;
  return '';
}

// Chapters as ranges of steps: [{ title, first, last }].
function storyChapters() {
  const out = [];
  MAIN_QUEST.forEach((st, i) => {
    if (st.chapter) out.push({ title: st.chapter, first: i, last: i });
    else out[out.length - 1].last = i;
  });
  return out;
}

function compass(dx, dy) {
  const ns = dy < -0.3 ? 'north' : dy > 0.3 ? 'south' : '';
  const ew = dx > 0.3 ? 'east' : dx < -0.3 ? 'west' : '';
  return ns && ew ? `${ns}-${ew}` : ns || ew;
}

// Where the step takes place, in words: "Overgrown Ruins on Haven, north of Haven Colony (north-west corner)".
function stepWhere(step) {
  const planetId = stepPlanet(step);
  if (step.type === 'travel') return `Your ship, then the star map → ${PLANET_BY_ID[step.planet].name}`;
  if (step.type === 'done' || !planetId) return '';
  const planet = PLANET_BY_ID[planetId];
  const out = outpostOf(planetId);
  const z = step.zone ? ZONE_BY_ID[step.zone] : step.npc ? ZONE_BY_ID[NPC_BY_ID[step.npc].zone] : out;
  let text = `${z.name} on ${planet.name}`;
  if (z !== out) text += `, ${compass(z.col - out.col, z.row - out.row)} of ${out.name}`;
  return text;
}

// A plain explanation of how to do the step.
function stepHowTo(step) {
  const typesText = step.types ? step.types.map(t => ENEMY_TYPES[t].name + 's').join(' or ') : 'enemies';
  switch (step.type) {
    case 'talk': return `Walk up to ${CHARACTERS[step.npc].name} (the cyan beacon) and press ${K('e')}.`;
    case 'kill': return `Find and defeat ${step.count} ${typesText} there. The marker leads to their tracks. Attack from behind before they notice you for triple damage.`;
    case 'collect': return `Defeat ${typesText} there. Each one carries a ${step.icon} ${step.item}: walk over it to pick it up.`;
    case 'reach': return 'Follow the cyan arrow and beacon until you reach the spot.';
    case 'activate': return `Find each ${step.what} (cyan beacons), stand next to it and press ${K('e')}. Stay close while it charges, and fight off the enemies that come.`;
    case 'boss': return `Go into the sector: the marker shows the arena. Keep moving, and roll out of the warnings on the ground.`;
    case 'ship': return `Walk to the Lumen, your ship, and press ${K('e')}.`;
    case 'travel': return `Walk to your ship (it lands at every outpost) and press ${K('e')} to open the star map, then choose ${PLANET_BY_ID[step.planet].name}.`;
    case 'done': return 'The story is over. Find every hidden place, finish side quests and collect every weapon (Tab).';
  }
  return '';
}

function startStep(index) {
  const s = G.prog.story;
  s.step = index;
  s.count = 0;
  s.points = [];
  const step = currentStep();
  if (step.chapter && index > 0) banner(step.chapter.split(' · ')[1] || step.chapter, step.chapter.split(' · ')[0]);
  const announce = () => {
    toast(`New objective: ${step.text}`, '#5ff0ff');
    sfx('quest');
  };
  const opening = step.boss === 'admiral_voss' ? vossOpens(step.start) : step.start;
  if (opening) playDialogue(opening, announce); else announce();
  // Arriving on the right planet completes a travel step at once.
  if (step.type === 'travel' && G.planet && G.planet.id === step.planet) completeStep();
  saveGame();
}

// What he says when you stand in front of him depends on how the Black Sun ended.
function vossOpens(lines) {
  if (!spaceLog().seen.blacksun) return lines;
  return [['voss', seraLost() ? 'You cost me my ship and my best pilot. The keys. Now.' : 'You brought my Magpie home. I will take the keys first, and then her wings.']];
}
// The end of the war, told by whoever is still there to tell it.
function vossDone(lines) {
  if (!spaceLog().seen.blacksun) return lines;
  const extra = seraLost()
    ? [['ilse', 'We looked for her until the fuel ran out. There was only light up there.'], ['aria', 'I have planted something behind the ship, {name}. Tobi helped. It is an apple tree.'], ['aria', '... Wait. Her channel. It is very faint. Listen.'], ['magpie', '...ple trees...']]
    : [['magpie', 'So that is what winning feels like. My knees are shaking. Do yours do that?'], ['magpie', 'Calder\'s Rest is empty, but the soil is good. I bought some seeds from Zara. Apple.'], ['magpie', 'Come and visit, {name}. Bring soup.']];
  return [...lines.slice(0, -1), ...extra, lines[lines.length - 1]];
}
function completeStep() {
  const step = currentStep();
  if (step.type === 'done') return;
  const finish = () => {
    giveReward(step.reward);
    if (step.boss === 'frost_colossus') setTimeout(() => { if (G.running) openCrack('glacius', 2, true); }, 1500);
    if (step.reward && step.reward.flag === 'victory') {
      G.prog.victory = true;
      saveGame();
      showModal('The sector is saved!',
        `${G.prog.avatar.name}, you defeated Admiral Voss and sealed the Void Gate with all five Star Keys. Keep playing to conquer every sector and collect every weapon.`,
        'Keep exploring', () => startStep(G.prog.story.step + 1));
      return;
    }
    startStep(G.prog.story.step + 1);
  };
  sfx('quest');
  const said = step.boss === 'admiral_voss' ? vossDone(step.done) : step.done;
  if (said) playDialogue(said, finish); else finish();
}

function giveReward(r) {
  if (!r) return;
  const prog = G.prog;
  if (r.gold) { prog.gold += r.gold; toast(`+${r.gold} credits`, '#ffd54a'); }
  if (r.weapon && !grantWeapon(r.weapon)) prog.gold += WEAPONS[r.weapon].tier * 60;
  if (r.gadget) grantGadget(r.gadget);
  if (r.flag) prog.story.flags[r.flag] = true;
  if (r.key) {
    prog.story.keys++;
    prog.vigor = (prog.vigor || 0) + 10; // each key makes its bearer a little stronger
    banner(`Star Key ${prog.story.keys} of 5`, 'An Ancient Star Key is yours · +10 health, for good');
  }
  if (r.unlock && !prog.unlocked.includes(r.unlock)) {
    prog.unlocked.push(r.unlock);
    toast(`New destination on the star map: ${PLANET_BY_ID[r.unlock].name}`, '#5ff0ff');
  }
  saveGame();
}

// The place the quest arrow points to, on the current planet.
function questTarget() {
  const step = currentStep();
  const s = G.prog.story;
  const planet = stepPlanet(step);
  const here = G.planet.id;
  const ship = shipPos();
  if (step.type === 'travel') return here === step.planet ? null : { x: ship.x, y: ship.y, label: `Fly to ${PLANET_BY_ID[step.planet].name}` };
  if (step.type === 'done') return null;
  if (planet && planet !== here) return { x: ship.x, y: ship.y, label: `Fly to ${PLANET_BY_ID[planet].name}` };
  const z = stepZone(step);
  switch (step.type) {
    case 'talk': { const p = npcPos(NPC_BY_ID[step.npc]); return { x: p.x, y: p.y, label: CHARACTERS[step.npc].name }; }
    case 'ship': return { x: ship.x, y: ship.y, label: 'The Lumen' };
    case 'reach': return { x: z.cx + step.dx, y: z.cy + step.dy, label: 'Signal' };
    case 'boss': {
      const b = G.enemies.find(e => e.storyBoss && !e.dead);
      return b ? { x: b.x, y: b.y, label: b.type.name } : { x: z.cx + step.dx, y: z.cy + step.dy, label: ENEMY_TYPES[step.boss].name };
    }
    case 'activate': {
      let best = null;
      step.points.forEach((pt, i) => {
        if (s.points.includes(i)) return;
        const x = z.cx + pt[0], y = z.cy + pt[1];
        const d = dist(x, y, G.player.x, G.player.y);
        if (!best || d < best.d) best = { x, y, d, label: step.what };
      });
      return best;
    }
    case 'kill':
    case 'collect':
      if (z && zoneAt(G.player.x, G.player.y) !== z) return { x: z.cx, y: z.cy, label: z.name };
      { // the nearest group that has what you need
        let best = null;
        for (const q of G.packs) {
          if ((z && q.zone !== z.id) || (step.types && !q.types.some(t => step.types.includes(t))) || packCleared(q)) continue;
          const d = dist(q.x, q.y, G.player.x, G.player.y);
          if (!best || d < best.d) best = { x: q.x, y: q.y, d, label: 'Tracks' };
        }
        return best && best.d > 500 ? best : null;
      }
  }
  return null;
}

// Activation points of the current step on this planet, for rendering.
function activationPoints() {
  const step = currentStep();
  if (step.type !== 'activate' || ZONE_BY_ID[step.zone].planet !== G.planet.id) return [];
  const z = ZONE_BY_ID[step.zone];
  return step.points.map((pt, i) => ({ i, x: z.cx + pt[0], y: z.cy + pt[1], done: G.prog.story.points.includes(i), what: step.what }));
}

// ---------- Events from the game ----------

// Enemy types the current kill/collect step needs in sector z (null if it needs none there).
// Used so the story can't get stuck in a sector you already own, or at night.
function storyEnemyTypes(z) {
  const step = currentStep();
  if (step.type !== 'kill' && step.type !== 'collect') return null;
  if (step.zone ? step.zone !== z.id : (step.planet && step.planet !== z.planet)) return null;
  if (!step.types) return null;
  const native = z.enemies.concat(z.night);
  const fit = step.types.filter(t => native.includes(t));
  return fit.length ? fit : step.zone ? step.types : null;
}
function storyNeedsEnemies(z) {
  const step = currentStep();
  if (step.type !== 'kill' && step.type !== 'collect') return false;
  if (step.zone) return step.zone === z.id;
  if (step.types) return !!storyEnemyTypes(z);
  return !step.planet || step.planet === z.planet;
}

function storyOnKill(e) {
  const step = currentStep();
  const s = G.prog.story;
  const inZone = step.zone ? e.zone === step.zone : (!step.planet || step.planet === G.planet.id);
  const typeOk = !step.types || step.types.includes(e.type.id);
  if (step.type === 'kill' && inZone && typeOk && !e.type.special) {
    s.count++;
    if (s.count >= step.count) completeStep();
  } else if (step.type === 'collect' && inZone && typeOk && !e.type.special) {
    s.miss = (s.miss || 0) + 1;
    if (Math.random() < step.chance || s.miss >= 4) {
      s.miss = 0;
      dropPickup('quest', e.x, e.y, 0, null, true);
    }
  } else if (e.echo) {
    echoBeaten(e);
  } else if (step.type === 'boss' && e.storyBoss) {
    G.bossDoneT = 1.3;
  }
  // Side quests
  for (const q of SIDE_QUESTS) {
    const st = s.side[q.id];
    if (st && st.state === 'active' && q.types.includes(e.type.id) && G.planet.id === q.planet && st.count < q.count) {
      st.count++;
      if (st.count === q.count) toast(`${q.title}: done! Return to ${CHARACTERS[q.npc].name}.`, '#5ff0ff');
    }
  }
}

function storyOnPickupItem() {
  const step = currentStep();
  if (step.type !== 'collect') return;
  const s = G.prog.story;
  s.count++;
  toast(`${step.icon} ${step.item} ${s.count}/${step.count}`, '#5ff0ff');
  sfx('pickup');
  if (s.count >= step.count) completeStep();
}

// Returns true if the NPC had something to say.
function storyOnTalk(npcId) {
  if (G.prologue) { toast('Not now! Drive them off first.', '#ff8a7a'); return true; }
  const step = currentStep();
  if (letterTalk(npcId)) return true;
  if (step.type === 'talk' && step.npc === npcId) { completeStep(); return true; }
  if (oddTalk(npcId)) return true;
  const q = SIDE_BY_NPC[npcId];
  const s = G.prog.story;
  if (q && (!q.flag || storyFlag(q.flag))) {
    const st = s.side[q.id];
    if (!st) {
      playDialogue(q.offer, () => { s.side[q.id] = { state: 'active', count: 0 }; toast(`Side quest: ${q.title}`, '#5ff0ff'); sfx('quest'); saveGame(); });
      return true;
    }
    if (st.state === 'active' && st.count >= q.count) {
      playDialogue(q.finish, () => { st.state = 'done'; giveReward(q.reward); sfx('quest'); });
      return true;
    }
    if (st.state === 'active') { playDialogue(q.waiting); return true; }
  }
  const ch = CHARACTERS[npcId];
  playDialogue([[npcId, pick(['Good to see you, {name}.', 'Stay safe out there.', 'The Syndicate won\'t stop. Neither should you.', `ARIA says you are doing well. ${G.prog.story.keys} of 5 Star Keys!`])]]);
  return !!ch;
}

// What a marker above an NPC should show: '!' (new or ready), '…' (in progress) or ''.
function npcMarker(npcId) {
  const step = currentStep();
  if (step.type === 'talk' && step.npc === npcId) return '!';
  if (npcId === 'ilo') return storyFlag('ilo_met') ? '' : '!';
  const q = SIDE_BY_NPC[npcId];
  if (!q || (q.flag && !storyFlag(q.flag))) return '';
  const st = G.prog.story.side[q.id];
  if (!st) return '!';
  if (st.state === 'active') return st.count >= q.count ? '!' : '…';
  return '';
}

// Returns true if the ship use was a quest step (repair); otherwise the star map opens.
function storyOnShip() {
  const step = currentStep();
  if (step.type === 'ship') { completeStep(); return true; }
  if (!storyFlag('ship')) {
    playDialogue([[storyFlag('aria') ? 'aria' : 'mira', storyFlag('aria') ? 'The Lumen is too damaged to fly. We need power cells and a warp core first.' : 'That old wreck has been there since before the colony was founded. Nobody knows how to fly it.']]);
    return true;
  }
  return false;
}

function storyOnArrive(planetId) {
  const step = currentStep();
  if (step.type === 'travel' && step.planet === planetId) completeStep();
}

// Called every frame: reach targets, activation charging, boss spawns.
function storyUpdate(dt) {
  if (G.dialogue || G.cine || G.prologue || G.bossDoneT > 0) return;
  const step = currentStep();
  const p = G.player;
  const z = stepZone(step);
  if (!z || z.planet !== G.planet.id) return;
  if (step.type === 'reach') {
    if (dist(p.x, p.y, z.cx + step.dx, z.cy + step.dy) < 110) completeStep();
  } else if (step.type === 'boss') {
    const alive = G.enemies.some(e => e.storyBoss && !e.dead);
    if (!alive && dist(p.x, p.y, z.cx + step.dx, z.cy + step.dy) < 560 && !G.bossCd) {
      const e = spawnEnemy(step.boss, z, { storyBoss: true, label: ENEMY_TYPES[step.boss].name, labelColor: '#ff6a5a', spawnT: 1.2 }, { x: z.cx + step.dx, y: z.cy + step.dy });
      if (e) {
        e.maxHp = Math.round(e.maxHp * 1.4); // combos and counters hit harder than they used to
        const w = G.bossWound && G.bossWound.id === step.boss ? G.bossWound : null; // it has not had time to heal
        e.hp = w ? Math.round(e.maxHp * clamp(w.left + challenge().bossKeeps, 0.05, 1)) : e.maxHp;
        G.bossWound = null;
        sfx('boss');
        if (w) { e.spawnT = 0.9; e.bossT = 2.2; startMusic(); } else bossEntrance(e);
      }
    }
  } else if (step.type === 'activate') {
    const c = G.charge;
    if (!c) return;
    const pt = step.points[c.i];
    const px = z.cx + pt[0], py = z.cy + pt[1];
    if (dist(p.x, p.y, px, py) > 300) { // room to fight around it
      c.t = Math.max(0, c.t - dt * 0.35);
      if (c.t === 0) { G.charge = null; toast(`Stay near the ${step.what} to activate it`, '#ff8a7a'); }
      return;
    }
    c.t += dt;
    c.waveT -= dt;
    if (c.waveT <= 0) {
      c.waveT = 5;
      const typeId = pick(isNight() && z.night.length ? z.night : (z.enemies.length ? z.enemies : z.night));
      if (G.enemies.filter(e => !e.dead && dist(e.x, e.y, px, py) < 700).length < 2) spawnEnemy(typeId, z, {}, { x: px, y: py });
    }
    if (c.t >= c.need) {
      G.charge = null;
      G.prog.story.points.push(c.i);
      burst(px, py, '#5ff0ff', 30, 2);
      shakeCamera(8);
      sfx('quest');
      toast(`${step.what[0].toUpperCase() + step.what.slice(1)} activated (${G.prog.story.points.length}/${step.points.length})`, '#5ff0ff');
      if (G.prog.story.points.length >= step.points.length) { if (step.zone === 'frozen_lake') lakeWakes(completeStep); else completeStep(); }
      saveGame();
    }
  }
}

// The activation point the player can use right now (E), if any.
function nearActivation() {
  const p = G.player;
  for (const pt of activationPoints()) if (!pt.done && dist(p.x, p.y, pt.x, pt.y) < 110) return pt;
  return null;
}

function startActivation(pt) {
  if (G.charge && G.charge.i === pt.i) return;
  G.charge = { i: pt.i, t: 0, need: 6, waveT: 0.8 };
  toast(`Activating the ${pt.what}... defend it!`, '#5ff0ff');
  sfx('charge');
}
