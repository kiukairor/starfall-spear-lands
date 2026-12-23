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
  raxa: { name: 'Captain Raxa', title: 'Syndicate', color: '#ff8a5a', icon: '⚔' },
  shade: { name: 'Shade', title: 'The Long Night', color: '#b89aff', icon: '☾' },
};

// NPCs stand in outposts (dx, dy from the sector centre). flag: only there once that story flag is set.
const NPCS = [
  { id: 'mira', zone: 'haven_outpost', dx: -190, dy: 30, model: { figure: 'woman', face: 'mira', skin: '#cfa384', shirt: '#b3a78f', pants: '#4a3d30', hair: 'bun', hairColor: '#b9b3a8', wear: ['shirt', 'skirt', 'scarf'], over: '#596049', trim: '#7f4f3b', build: { belly: 0.5, hips: 0.7, chest: 0.2, limbs: 0.4 } } },
  { id: 'tobi', zone: 'haven_outpost', dx: -90, dy: 190, model: { figure: 'man', face: 'tobi', skin: '#5f3f2b', shirt: '#8c6a3f', pants: '#3b3d42', hair: 'curly', hairColor: '#17130f', hat: 'headband', hatColor: '#4a6476', scale: 0.8, wear: ['apron', 'belt'], trim: '#4e3c2b', under: '#7f8a80', build: { belly: -0.2, chest: -0.7, limbs: -0.6, jaw: -0.9, nose: -0.7, cheeks: 0.8 } } },
  { id: 'brann', zone: 'glacius_base', dx: -190, dy: 30, model: { figure: 'stout', face: 'brann', skin: '#d3a488', shirt: '#3d4c57', pants: '#30373d', hair: 'ring', hairColor: '#75634f', beard: 'short', wear: ['coat', 'scarf', 'belt'], over: '#3d4c57', trim: '#80613a', under: '#b5ab98', build: { belly: 0.95, chest: 0.6, jaw: 0.8, nose: 0.9, cheeks: 0.6, brow: 0.6 } } },
  { id: 'oren', zone: 'glacius_base', dx: -90, dy: 190, flag: 'oren_saved', model: { figure: 'woman', face: 'oren', skin: '#e0b99f', shirt: '#6d5a48', pants: '#474d55', hair: 'bob', hairColor: '#6e3820', wear: ['coat', 'long', 'glasses'], over: '#b9b6ad', trim: '#6f7a80', build: { chest: -0.3, limbs: -0.5 } } },
  { id: 'nalu', zone: 'verdant_camp', dx: -190, dy: 30, model: { figure: 'man', face: 'nalu', skin: '#4f3424', shirt: '#5d4a34', pants: '#4a3a2a', hair: 'dreads', hairColor: '#7d766c', hat: 'headband', hatColor: '#6f7a48', wear: ['vest', 'ruff', 'belt'], over: '#5f5038', trim: '#9b8c72', under: '#43342a', vest: '#4a3a2a', build: { chest: 0.9, belly: 0.4, jaw: 0.9, brow: 0.9, nose: 0.5 } } },
  { id: 'kiri', zone: 'verdant_camp', dx: -90, dy: 190, model: { figure: 'woman', face: 'kiri', skin: '#99694a', shirt: '#4a5839', pants: '#43392c', hair: 'braids', hairColor: '#3a281c', wear: ['vest', 'belt', 'pads'], over: '#56402b', trim: '#857350', build: { limbs: 0.5, chest: 0.2 } } },
  { id: 'zara', zone: 'kesh_bazaar', dx: -190, dy: 30, model: { figure: 'woman', face: 'zara', skin: '#b3805c', shirt: '#743536', pants: '#3a2f27', hair: 'long', hairColor: '#1c1611', wear: ['skirt', 'scarf'], over: '#743536', trim: '#94733c', build: { hips: 0.7, chest: 0.4 } } },
  { id: 'ves', zone: 'nocturne_refuge', dx: -190, dy: 30, model: { figure: 'man', face: 'ves', skin: '#d2b19b', shirt: '#4a4252', pants: '#2c2833', beard: 'long', hairColor: '#bdb7ab', hat: 'hood', hatColor: '#3b3342', staff: true, wear: ['robe'], over: '#3b3342', trim: '#7d6d48', build: { chest: -0.6, limbs: -0.6, nose: 1.1, cheeks: -0.8 } } },
  { id: 'lio', zone: 'nocturne_refuge', dx: -90, dy: 190, model: { figure: 'man', face: 'lio', skin: '#e2bda2', shirt: '#33384a', pants: '#25272f', hair: 'side', hairColor: '#b3a68c', scale: 0.85, wear: ['coat', 'scarf'], trim: '#665f7c', build: { chest: -0.8, limbs: -0.8, jaw: -0.9, nose: -0.5 } } },
  { id: 'ilse', zone: 'pyra_base', dx: -190, dy: 30, model: { figure: 'woman', face: 'ilse', skin: '#5a3b28', shirt: '#544a3e', pants: '#2d2b29', hair: 'crop', hairColor: '#4a2618', wear: ['jacket', 'pads', 'belt'], over: '#5b5145', trim: '#7d6138', build: { chest: 0.6, limbs: 0.8 } } },
  { id: 'dex', zone: 'pyra_base', dx: -90, dy: 190, model: { figure: 'man', face: 'dex', skin: '#41291c', shirt: '#475139', pants: '#2c2c27', hair: 'crop', hairColor: '#15110e', wear: ['vest', 'pads', 'belt', 'pack'], over: '#4d5741', trim: '#33372d', under: '#6a6c58', build: { chest: 1.1, limbs: 1.1, jaw: 1.1, brow: 1 } } },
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
  'Five keys stand on five pedestals, and the sixth is empty. ARIA knows what belongs there. Fly with her, one last time, through the Gate.',
  'The Gate is sealed, the cracks are closed, and the star has come home. Fly free: every world keeps its own time, and the Lumen can still cross between them.',
];

// Step types: talk (npc) · kill (count, zone?, types?) · collect (item, count, zone?, types?, chance)
// · reach (zone, dx, dy) · activate (zone, points, what) · boss (boss, zone, dx, dy) · ship · travel (planet) · done
const MAIN_QUEST = [
  // ----- Chapter 1: Haven -----
  { chapter: 'Chapter 1 · The Fallen Star', type: 'talk', npc: 'mira', text: 'Talk to Elder Mira in Haven Colony',
    done: [['mira', '{name}. Still standing. It stepped over my roof. Over it. It never looked down.'],
      ['mira', 'It left its drones digging in the Overgrown Ruins, north of here. Take your spear. Go and see what is worth a machine that size.']] },
  { type: 'kill', count: 4, zone: 'overgrown_ruins', text: 'Destroy the Syndicate machines in the Overgrown Ruins' },
  { type: 'reach', zone: 'overgrown_ruins', dx: -260, dy: -240, text: 'Investigate the strange signal in the ruins',
    done: [['aria', '... Hello? You are standing on my roof. Nobody has, for nine thousand years. I counted.'],
      ['aria', 'I am ARIA, the mind of the starship Lumen. I was asleep. Then somebody came to dig me out, and they were not polite about it.'],
      ['aria', 'You stopped them. That will do, {name}.'],
      ['hero', 'I never told it my name.'],
      ['aria', 'My ship lies beside your colony. It was there long before the colony was. Help me repair it, and I will take you to the stars.']],
    reward: { flag: 'aria' } },
  { type: 'collect', item: 'Power Cell', icon: '🔋', count: 3, zone: 'scrap_fields', types: ['scrap_bot', 'scrap_drone'], chance: 1,
    text: 'Find power cells in the Scrap Fields', at: { h_yard: 'A power cell in the lamp of the cabin, still warm.', h_stash: 'A power cell under the blankets. He was saving it.' },
    start: [['aria', 'The Lumen needs three power cells. The Scrap Fields to the east are full of old robots. They run on exactly what we need.'], ['aria', 'So did the people who worked there. If you would rather look than fight, try the foreman\'s cabin, and whatever his scrappers hid from him.'], ['aria', 'It fell in two pieces, I think. I am one. The other is very warm, and far to the east.']],
    done: [['aria', 'Three cells. Now the warp core... I can sense it inside something very large.']] },
  { type: 'boss', boss: 'scrap_titan', zone: 'scrap_fields', dx: 260, dy: 260, text: 'Defeat the Scrap Titan and take the warp core',
    start: [['aria', 'The walker from this morning is turning around. It smells the warp core, and so do I: the core is in its belly, inside a war machine made of scrap.'], ['aria', 'That machine is its heart, {name}. If the Titan dies, the Harrow dies.']],
    done: [['aria', 'Warp core recovered.'], ['aria', 'The Harrow. I know that name, and cannot think from where. It has emptied eleven worlds. Nobody ever stopped it. You did it with a spear.'], ['aria', 'Bring everything back to the Lumen in Haven Colony. I would like to see the sky again.']] },
  { type: 'ship', text: 'Repair the Lumen in Haven Colony (press E at the ship)',
    done: [['aria', 'Power cells, warm. Warp core, warm. The Lumen flies. I had forgotten what that sounds like.'],
      ['tobi', 'Wait. This wreck has been here forever. And it also landed last night?'],
      ['tobi', '... I only fix things. I do not ask them questions.'],
      ['mira', 'You did more for Haven in one day than anyone in years. Take these grenades. Press F to throw one.'],
      ['voss', 'So the little colonist woke up the old machine. How touching.'],
      ['voss', 'I am Admiral Kael Voss. There is a gate on Pyra, and five keys hold it shut. I am going to take them off it.'],
      ['voss', 'Stay on your farm, colonist. Or don\'t. I would enjoy hunting you.'],
      ['aria', 'He means the Star Keys. If that gate opens, every world in this sector burns.'],
      ['aria', 'The first one is on Glacius, if my records are right. They are nine thousand years old. Press E at the ship to open the star map.']],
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
  { type: 'boss', boss: 'frost_colossus', zone: 'frozen_lake', dx: 0, dy: -300, crack: ['glacius', 2], text: 'Defeat the Frost Colossus',
    done: [['aria', 'The first Star Key. It is warm, is it not? It remembers its makers.'],
      ['aria', 'Strange. I have held this before. That cannot be right. I was asleep.'],
      ['aria', 'There is a signal inside it. A jungle world called Verdant. The second key is there.']],
    reward: { gold: 300, key: true, unlock: 'verdant' } },
  { type: 'travel', planet: 'verdant', text: 'Fly to Verdant',
    done: [['aria', 'No radio. No engines. No iron anywhere, {name}. How far back did we come?']] },

  // ----- Chapter 3: Verdant, the Green Age -----
  { chapter: 'Chapter 3 · The Hive', type: 'talk', npc: 'nalu', text: 'Talk to Chief Nalu at Verdant Camp',
    done: [['nalu', 'Cloud-walker. The forest is sick. Men in hard shells poured black water into the Spore Grove.'],
      ['nalu', 'The hive drank it and grew a queen, huge and angry. Her breath is killing my people.'],
      ['nalu', 'Bring me four spore sacs from her children. The cure is old. Older than me, and I am very old.']] },
  { type: 'collect', item: 'Spore Sac', icon: '🟡', count: 4, planet: 'verdant', types: ['hive_drone', 'sporeling'], chance: 1, text: 'Collect spore sacs from hive drones and sporelings',
    done: [['nalu', 'Good. The cure is cooking. But the swamp still breathes poison. The shell-men left three iron hearts there, beating.'],
      ['aria', 'Pumps, {name}. From my century, or near it. They should not exist for nine thousand years.']] },
  { type: 'activate', zone: 'murky_swamp', what: 'toxic pump', points: [[-260, -240], [270, -180], [-30, 290]], crack: ['verdant', 1], text: 'Shut down the toxic pumps in the Murky Swamp (press E next to one)',
    done: [['nalu', 'The air is clearing. Now only the Queen is left. She sits on a shining stone in the Spore Grove.']] },
  { type: 'boss', boss: 'hive_queen', zone: 'spore_grove', dx: 250, dy: 250, crack: ['verdant', 2], text: 'Defeat the Hive Queen in the Spore Grove',
    done: [['nalu', 'The forest breathes again. Take the shining stone. It fell here in my grandmother\'s grandmother\'s time. It was never ours.'],
      ['aria', 'The second key. ... Nine thousand years, {name}. This is the year I fell. I could almost wave at myself.'],
      ['aria', 'Its signal points to Kesh. A desert, and a temple.']],
    reward: { gold: 450, key: true, unlock: 'kesh' } },
  { type: 'travel', planet: 'kesh', text: 'Fly to Kesh',
    done: [['aria', 'Bronze, sails and a very large temple. About four thousand years before your grandmother, {name}.']] },

  // ----- Chapter 4: Kesh, the Sun Age -----
  { chapter: 'Chapter 4 · Temple of the Sun', type: 'talk', npc: 'zara', text: 'Find Zara in the Kesh Bazaar',
    done: [['zara', 'Nice ship. I would steal it, but it would bite. I am Zara, my dear. I sell things.'],
      ['zara', 'You want into the Sun Temple? The door opens when the three sun obelisks in the Singing Dunes are lit.'],
      ['zara', 'Light them, and I will tell you a secret about Voss. Free. Well. Nearly free.']] },
  { type: 'activate', zone: 'dune_sea', what: 'sun obelisk', points: [[-270, -230], [260, -260], [240, 260]], crack: ['kesh', 1], text: 'Light the sun obelisks in the Singing Dunes (press E next to one)',
    done: [['aria', 'The obelisks are throwing their light on the temple. The door is open.'],
      ['aria', 'They built all this for a sun that crossed the sky once. At night. Going the wrong way.']] },
  { type: 'reach', zone: 'sun_temple', dx: -40, dy: -300, text: 'Enter the inner sanctum of the Sun Temple',
    done: [['aria', 'The sand is moving. A wyrm, {name}. It has made its nest on the key. The key is warm, and it likes warm.']] },
  { type: 'boss', boss: 'sand_wyrm', zone: 'sun_temple', dx: 200, dy: -260, text: 'Defeat the Sand Wyrm',
    done: [['aria', 'The third Star Key. Three of five.'],
      ['zara', 'As promised. Voss has a captain, Raxa. Her den is east of here. She knows where Shade keeps the fourth key.'],
      ['zara', 'She rents the den from me. Try not to break the furniture.']],
    reward: { gold: 400, key: true, flag: 'zara_bounty' } },
  { type: 'boss', boss: 'syndicate_captain', zone: 'syndicate_den', dx: 250, dy: -250, crack: ['kesh', 2], text: 'Defeat Captain Raxa in the Syndicate Den',
    start: [['zara', 'Raxa never goes anywhere without her gunners. Good luck, hero.'],
      ['raxa', 'Four thousand years before my own birthday, and still somebody finds me. The rent is so cheap here, you know.']],
    done: [['voss', 'Raxa was useful. You are becoming... annoying.'],
      ['voss', 'Shade is waiting for you on Nocturne. Nobody comes back from Nocturne.'],
      ['aria', 'Her files show the way. Nocturne: one evening, nine hundred years long. Be careful, {name}.']],
    reward: { gold: 500, unlock: 'nocturne' } },
  { type: 'travel', planet: 'nocturne', text: 'Fly to Nocturne',
    done: [['aria', 'My clock has stopped, {name}. Not broken. Stopped. Every clock on this world says five to midnight.']] },

  // ----- Chapter 5: Nocturne, the Long Night -----
  { chapter: 'Chapter 5 · Eternal Night', type: 'talk', npc: 'ves', text: 'Talk to Old Ves in the Lantern Refuge',
    done: [['ves', 'A living face. Good evening. It is always good evening here.'],
      ['ves', 'Shade waits in the Black Citadel. Its gate is held shut by the souls of the dead.'],
      ['ves', 'Free four soul shards from the restless ones in the Grave Fields. Do hurry. It is getting late. It has been getting late for some time.']] },
  { type: 'collect', item: 'Soul Shard', icon: '💠', count: 4, zone: 'grave_fields', chance: 1, crack: ['nocturne', 1], text: 'Free soul shards from the dead in the Grave Fields',
    done: [['ves', 'The shards are singing. The Citadel gate is open. May the lanterns guide you.'],
      ['lio', 'I will keep count of them while you are gone. There are forty. There are always forty.']] },
  { type: 'boss', boss: 'shade', zone: 'black_citadel', dx: -250, dy: -250, crack: ['nocturne', 2], text: 'Defeat Shade in the Black Citadel',
    start: [['shade', 'Nine hundred years of the same evening. And here you are, at last.'],
      ['shade', 'They buried you once, you know. I went to the funeral. It was very well attended.']],
    done: [['aria', 'The fourth key. And a message, hidden in his armour.'],
      ['voss', 'Four keys. How kind of you to collect them for me, colonist.'],
      ['voss', 'I already hold the fifth. Come to Pyra and bring me the keys, or I will take them from you.'],
      ['aria', 'A trap, of course. But if he opens the Gate his way, every clock in the sector stops like this one. Set course for Pyra.']],
    reward: { gold: 700, key: true, unlock: 'pyra' } },
  { type: 'travel', planet: 'pyra', text: 'Fly to Pyra',
    done: [['aria', 'No date. No clock. Every calendar in the sector starts here, {name}. Or ends. I cannot tell which.']] },

  // ----- Chapter 6: Pyra, the First Fire -----
  { chapter: 'Chapter 6 · The Void Gate', type: 'talk', npc: 'ilse', text: 'Report to Commander Ilse at the Forward Base',
    done: [['ilse', 'Commander Ilse, Free Colonies. Brann, Nalu and Zara sent word about you. You have friends now, {name}.'],
      ['ilse', 'Look round the fire. Hunters, masons, lantern keepers, farmers, Brann\'s people. Every age sent somebody.'],
      ['ilse', 'The Syndicate holds the Ember Wastes. Break their lines and we can push on to the Gate.']] },
  { type: 'kill', count: 6, zone: 'ember_wastes', text: 'Break the Syndicate lines in the Ember Wastes',
    done: [['ilse', 'Their lines are broken. But three seals on Dragon Spire still shield the Gate.']] },
  { type: 'activate', zone: 'dragon_spire', what: 'gate seal', points: [[-250, -260], [260, -250], [250, 250]], text: 'Break the gate seals on Dragon Spire (press E next to one)',
    done: [['aria', 'The shield is down. Voss is at the Void Gate. This is it, {name}.']] },
  { type: 'boss', boss: 'admiral_voss', zone: 'void_gate', dx: 0, dy: -300, text: 'Defeat Admiral Kael Voss at the Void Gate',
    start: [['voss', 'At last. Eleven times I have stood at this gate, colonist. You do not remember. I do.'],
      ['voss', 'They all come back, next time around. You never understood that.'], ['voss', 'With the Heart I can ask again. And again. Until the answer is yes.'],
      ['voss', 'Hand over the keys. This time I write the ending.']],
    done: [['voss', 'A thief and a farmer. I never counted you.'],
      ['aria', 'Twelve, Admiral. You never could count.'],
      ['aria', 'The fifth key. All five, {name}. Bring them to the pedestals. There is something I have to tell you, and I would rather say it there.']],
    reward: { gold: 1500, key: true } },

  // ----- Chapter 7: the ending. Steps are only ever added after the old ones, so every save keeps its place. -----
  { chapter: 'Chapter 7 · The First Morning', type: 'reach', zone: 'void_gate', dx: -520, dy: -120, scene: 'keys', text: 'Set the Star Keys on the pedestals of the Void Gate',
    done: [['aria', 'Five keys, five pedestals. And one left over. I have known what the sixth is for since Glacius. I said nothing.'],
      ['aria', 'A lock is no use while the keys hang beside the door, {name}. They have to leave. Somebody has to carry them where nobody can follow.'],
      ['aria', 'It is me. It was always me. I fell on your farm nine thousand years ago. And also on the morning we met. I am about to find out how.'],
      ['tobi', 'I said that! Forever AND last night. Nobody listens to the mechanic.'],
      ['aria', 'Come with me as far as the morning. I will set you down. I have never once dropped you.']] },
  { type: 'travel', planet: 'haven', text: 'Fly the Lumen through the Void Gate' },
  { type: 'talk', npc: 'tobi', text: 'Find Tobi beside the Lumen',
    done: [['tobi', 'You are back! And the ship never left! But I SAW it leave! I am going to need a bigger notebook.'],
      ['mira', 'The sky is quiet. First time in my life. Sit down, {name}. There is soup.'],
      ['aria', 'I am a circle, {name}. A circle has no end. So I am still here.'],
      ['aria', 'Thank you for waking me. Every time.']],
    reward: { gold: 500, flag: 'victory' } },
  { chapter: 'Epilogue · Free flight', type: 'done', text: 'Conquer every sector and collect every weapon' },
];

// The steps other files ask about, by name instead of by number.
const STEP = { voss: MAIN_QUEST.findIndex(s => s.boss === 'admiral_voss'), done: MAIN_QUEST.length - 1 };
STEP.keys = STEP.voss + 1; STEP.circle = STEP.voss + 2; STEP.morning = STEP.voss + 3;
const storyOver = () => G.prog.story.step >= STEP.done;

// Side quests: an NPC asks you to kill some enemies on their planet. Rewarded once.
const SIDE_QUESTS = [
  { id: 'tobi_scrap', npc: 'tobi', title: 'Scrap for Tobi', types: ['scrap_bot', 'scrap_drone'], count: 6, planet: 'haven', reward: { gold: 120, weapon: 'ion_repeater' },
    offer: [['tobi', 'That old ship hummed at me once. I only held a spanner near it.'], ['tobi', 'Can you get me robot parts? Six robots, anywhere on Haven. Then my blaster is yours. It is the only one. I made it.']],
    waiting: [['tobi', 'Still need more robot parts! Scrap bots and drones, anywhere on Haven.']],
    finish: [['tobi', 'Six! Here, my Ion Repeater. Careful, it gets hot. If it whistles, throw it.']] },
  { id: 'oren_data', npc: 'oren', title: 'Cold Data', types: ['cryo_trooper', 'sentry_bot'], count: 5, planet: 'glacius', reward: { gold: 250, weapon: 'frost_carbine' },
    offer: [['oren', 'The Syndicate troopers stole my data cores. Defeat 5 cryo troopers or sentries and I can rebuild my work.']],
    waiting: [['oren', 'Cryo troopers and sentries carry my data cores. Please bring them back!']],
    finish: [['oren', 'My research is safe! Take this Frost Carbine, I built it myself.']] },
  { id: 'kiri_hunt', npc: 'kiri', title: 'The Great Hunt', types: ['panther', 'lizardman'], count: 5, planet: 'verdant', reward: { gold: 350, weapon: 'plasma_katana' },
    offer: [['kiri', 'The black water drove the panthers and lizard people mad. Hunt 5 with me, cloud-walker.']],
    waiting: [['kiri', 'The hunt is not over. Panthers and lizardmen, anywhere on Verdant.']],
    finish: [['kiri', 'You hunt like one of us. Take this.'], ['kiri', 'It fell out of the sky when I was small. Good for cutting fruit.']] },
  { id: 'zara_bounty', npc: 'zara', title: 'Bounty: Sand Raiders', types: ['sand_raider', 'syndicate_thug'], count: 4, planet: 'kesh', flag: 'zara_bounty', reward: { gold: 500, weapon: 'shock_pistol' },
    offer: [['zara', 'Business proposal: the sand raiders keep robbing my caravans. Take down 4 raiders or thugs and I\'ll pay well.']],
    waiting: [['zara', 'My caravans are still being robbed. Sand raiders and Syndicate thugs, please.']],
    finish: [['zara', 'Pleasure doing business. Credits, and my favourite Shock Pistol.'], ['zara', 'Do not show it to the priests. They will start a religion.']] },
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

function npcPos(n) { const m = morningPos(n); if (m) return m; const z = ZONE_BY_ID[n.zone]; return { x: z.cx + n.dx, y: z.cy + n.dy }; }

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
  if (step.type === 'travel' && G.prog.story.step === STEP.circle) return 'She is waiting beside the pedestals';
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
    case 'collect': return `Defeat ${typesText} there. Each one carries a ${step.icon} ${step.item}: walk over it to pick it up.${step.at ? ' Some lie hidden: look into the places on your map.' : ''}`;
    case 'reach': return 'Follow the cyan arrow and beacon until you reach the spot.';
    case 'activate': return `Find each ${step.what} (cyan beacons), stand next to it and press ${K('e')}. Stay close while it charges, and fight off the enemies that come.`;
    case 'boss': return `Go into the sector: the marker shows the arena. Keep moving, and roll out of the warnings on the ground.`;
    case 'ship': return `Walk to the Lumen, your ship, and press ${K('e')}.`;
    case 'travel': return `Walk to your ship (it lands at every outpost) and press ${K('e')} to open the star map, then choose ${PLANET_BY_ID[step.planet].name}.`;
    case 'done': return 'The story is over. The empty pedestal at the Void Gate remembers it: stand there to fly the last flight again. Find every hidden place, finish side quests and collect every weapon (Tab).';
  }
  return '';
}

function startStep(index) {
  const s = G.prog.story;
  s.step = index;
  if (index >= STEP.done) storyCracks(); // the circle is closed, and so are the cracks
  s.count = 0;
  s.points = [];
  const step = currentStep();
  if (step.chapter && index > 0 && index !== STEP.done) banner(step.chapter.split(' · ')[1] || step.chapter, step.chapter.split(' · ')[0]);
  const announce = () => {
    if (index > STEP.keys) return; // the ending speaks for itself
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
const VOSS_WHY = [['voss', 'They all come back, next time around. You never understood that.'], ['voss', 'With the Heart I can ask again. And again. Until the answer is yes.']];
function vossOpens(lines) {
  if (!spaceLog().seen.blacksun) return lines;
  return seraLost()
    ? [['voss', 'You cost me my ship and my best pilot. The keys. Now.'], ['voss', 'Eleven times I have stood here. Never before without my shield. She did that. Interesting.'], ...VOSS_WHY]
    : [['voss', 'You brought my Magpie home. I will take the keys first, and then her wings.'], ['voss', 'Eleven times, colonist. Never once with her beside you. Interesting.'], ...VOSS_WHY];
}
// The end of the war, told by whoever is still there to tell it.
function vossDone(lines) {
  if (!spaceLog().seen.blacksun) return lines;
  const extra = seraLost()
    ? [['ilse', 'We looked for her until the fuel ran out. There was only light up there.'], ['aria', 'I have planted something behind the ship, {name}. Tobi helped. It is an apple tree.'], ['aria', '... Wait. Her channel. It is very faint. Listen.'], ['magpie', '...ple trees...']]
    : [['magpie', 'So that is what winning feels like. My knees are shaking. Do yours do that?'], ['magpie', 'Calder\'s Rest is empty, but the soil is good. I bought some seeds from Zara. Apple.'], ['magpie', 'Come and visit, {name}. Bring soup.']];
  return [...lines.slice(0, -1), ...extra, lines[lines.length - 1]];
}
// The morning after: one more voice, whichever one is left.
function morningDone(lines) {
  const seen = spaceLog().seen.blacksun, who = !seen ? ['aria', 'Ilse is on the radio. Every colony wants to thank you. I said you were eating.'] : seraLost() ? ['aria', 'There is a new leaf on the tree behind the ship. I have counted it twice.'] : ['magpie', 'You took your time. The apples are nearly ready. Nearly.'];
  return [...lines.slice(0, 2), who, ...lines.slice(2)];
}
// Cracks the story itself opens. A save from before they existed gets them when it is loaded.
function storyCracks() {
  const a = anomState(G.prog);
  if (storyOver()) { a.cracks = {}; a.mute = 1; return; }
  MAIN_QUEST.forEach((s, i) => { if (s.crack && i < G.prog.story.step && (s.crack[0] !== 'glacius' || a.date)) a.cracks[s.crack[0]] = Math.max(a.cracks[s.crack[0]] || 0, s.crack[1]); });
}
function completeStep() {
  const step = currentStep();
  if (step.type === 'done') return;
  if (step.scene === 'keys') { keysScene(() => playDialogue(step.done, () => { startStep(STEP.circle); lumenComes(); })); return; }
  const finish = () => {
    if (G.prog.story.step === STEP.morning) { if (!G.prog.thanked) G.prog.gold += step.reward.gold; G.prog.thanked = 1; G.prog.story.flags.victory = true; } // once, and without a jingle: the last film begins
    else giveReward(step.reward);
    if (step.crack) setTimeout(() => { if (G.running) openCrack(step.crack[0], step.crack[1], step.type === 'boss'); }, 1500);
    if (step.reward && step.reward.flag === 'victory') {
      G.prog.victory = true;
      saveGame();
      circleCloses(() => startStep(STEP.done));
      return;
    }
    startStep(G.prog.story.step + 1);
  };
  if (G.prog.story.step < STEP.circle) sfx('quest');
  const said = step.boss === 'admiral_voss' ? vossDone(step.done) : G.prog.story.step === STEP.morning ? morningDone(step.done) : step.done;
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
  if (step.type === 'travel') return here === step.planet ? null : { x: ship.x, y: ship.y, label: G.prog.story.step === STEP.circle ? 'The Lumen' : `Fly to ${PLANET_BY_ID[step.planet].name}` };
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

// A step may also hide what it wants in places: finding the place is worth as much as a fight.
function storyOnPlace(q) {
  const step = currentStep(), s = G.prog.story; if (step.type !== 'collect' || !step.at || !step.at[q.id] || s.count >= step.count || (s.got || (s.got = {}))[q.id]) return;
  s.got[q.id] = 1; toast(step.at[q.id], '#ffe0a0'); storyOnPickupItem();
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
  playDialogue([[npcId, pick(['Good to see you, {name}.', 'Stay safe out there.', 'Still in one piece. Good.'])]]);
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
  if (G.prog.story.step === STEP.circle) { travelTo('haven'); return true; }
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
      const all = G.prog.story.points.length >= step.points.length;
      if (step.zone === 'dragon_spire') dragonSeal(G.prog.story.points.length, () => { if (all) completeStep(); });
      else if (all) { if (step.zone === 'frozen_lake') lakeWakes(completeStep); else completeStep(); }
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
