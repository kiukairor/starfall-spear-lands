// Story: characters, NPCs, the main quest, side quests and the quest engine.
// The main quest is a list of steps; each step has an objective and optional dialogue
// when it starts (start) and when it is completed (done). {name} is replaced by the hero's name.

const CHARACTERS = {
  aria: { name: 'ARIA', title: 'Ancient starship AI', color: '#5ff0ff', icon: '◈' },
  mira: { name: 'Elder Mira', title: 'Leader of Haven Colony', color: '#ffd27a', icon: '👵' },
  tobi: { name: 'Tobi', title: 'Young mechanic', color: '#ffb060', icon: '🔧' },
  voss: { name: 'Admiral Kael Voss', title: 'Leader of the Void Syndicate · transmission', color: '#ff4a4a', icon: '☠' },
  brann: { name: 'Captain Brann', title: 'Keeper of the Hall', color: '#a8e0ff', icon: '🪖' },
  oren: { name: 'Dr. Oren', title: 'Cryo scientist', color: '#d8f0ff', icon: '🔬' },
  nalu: { name: 'Chief Nalu', title: 'Verdant tribe', color: '#7dff8a', icon: '🌿' },
  kiri: { name: 'Kiri', title: 'Jungle hunter', color: '#c8ff6a', icon: '🏹' },
  zara: { name: 'Zara', title: 'Smuggler of Kesh', color: '#ffc070', icon: '💰' },
  ves: { name: 'Old Ves', title: 'Lantern keeper', color: '#ffe08a', icon: '🏮' },
  dob: { name: 'Dob', title: 'Gravedigger', color: '#b8c49a', icon: '⚰' },
  ottoline: { name: 'Countess Ottoline', title: 'Hostess of the last ball', color: '#e6b8ff', icon: '🪭' },
  minna: { name: 'Minna Halfpast', title: 'Clockmaker', color: '#ffcf9a', icon: '⏰' },
  lio: { name: 'Lio', title: 'Refuge scout', color: '#c8b8ff', icon: '🌙' },
  ilse: { name: 'Commander Ilse', title: 'Free Colonies', color: '#ff9a6a', icon: '⭐' },
  dex: { name: 'Sergeant Dex', title: 'Free Colonies', color: '#ffb08a', icon: '🎖️' },
  tock: { name: 'Sir Tock', title: 'Marshal of the Shelf', color: '#ffd06a', icon: '⚙' },
  raxa: { name: 'Captain Raxa', title: 'Syndicate', color: '#ff8a5a', icon: '⚔' },
  shade: { name: 'Shade', title: 'The Long Night', color: '#b89aff', icon: '☾' },
};

// NPCs stand in outposts (dx, dy from the sector centre). flag: only there once that story flag is set.
const NPCS = [
  { id: 'mira', zone: 'haven_outpost', dx: -190, dy: 30, model: { figure: 'woman', face: 'mira', skin: '#cfa384', shirt: '#b3a78f', pants: '#4a3d30', hair: 'bun', hairColor: '#b9b3a8', wear: ['shirt', 'skirt', 'scarf'], over: '#596049', trim: '#7f4f3b', build: { belly: 0.5, hips: 0.7, chest: 0.2, limbs: 0.4 } } },
  { id: 'tobi', zone: 'haven_outpost', dx: -90, dy: 190, model: { figure: 'man', face: 'tobi', skin: '#5f3f2b', shirt: '#8c6a3f', pants: '#3b3d42', hair: 'curly', hairColor: '#17130f', hat: 'headband', hatColor: '#4a6476', scale: 0.8, wear: ['apron', 'belt'], trim: '#4e3c2b', under: '#7f8a80', build: { belly: -0.2, chest: -0.7, limbs: -0.6, jaw: -0.9, nose: -0.7, cheeks: 0.8 } } },
  { id: 'brann', zone: 'glacius_base', dx: -190, dy: 30, model: { figure: 'stout', face: 'brann', skin: '#d3a488', shirt: '#3d4c57', pants: '#30373d', hair: 'ring', hairColor: '#75634f', beard: 'short', wear: ['coat', 'scarf', 'belt'], over: '#3d4c57', trim: '#80613a', under: '#b5ab98', build: { belly: 0.95, chest: 0.6, jaw: 0.8, nose: 0.9, cheeks: 0.6, brow: 0.6 } } },
  { id: 'oren', zone: 'glacius_base', dx: -90, dy: 190, model: { figure: 'woman', face: 'oren', skin: '#e0b99f', shirt: '#6d5a48', pants: '#474d55', hair: 'bob', hairColor: '#6a4230', wear: ['coat', 'long', 'glasses'], over: '#b9b6ad', trim: '#6f7a80', build: { chest: -0.3, limbs: -0.5 } } },
  { id: 'nalu', zone: 'verdant_camp', dx: -190, dy: 30, model: { figure: 'man', face: 'nalu', skin: '#4f3424', shirt: '#5d4a34', pants: '#4a3a2a', hair: 'dreads', hairColor: '#7d766c', hat: 'headband', hatColor: '#6f7a48', wear: ['vest', 'ruff', 'belt'], over: '#5f5038', trim: '#9b8c72', under: '#43342a', vest: '#4a3a2a', build: { chest: 0.9, belly: 0.4, jaw: 0.9, brow: 0.9, nose: 0.5 } } },
  { id: 'kiri', zone: 'verdant_camp', dx: -90, dy: 190, model: { figure: 'woman', face: 'kiri', skin: '#99694a', shirt: '#4a5839', pants: '#43392c', hair: 'braids', hairColor: '#3a281c', wear: ['vest', 'belt', 'pads'], over: '#56402b', trim: '#857350', build: { limbs: 0.5, chest: 0.2 } } },
  { id: 'zara', zone: 'kesh_bazaar', dx: -190, dy: 30, model: { figure: 'woman', face: 'zara', skin: '#b3805c', shirt: '#743536', pants: '#3a2f27', hair: 'long', hairColor: '#1c1611', wear: ['skirt', 'scarf'], over: '#743536', trim: '#94733c', build: { hips: 0.7, chest: 0.4 } } },
  { id: 'ves', zone: 'nocturne_refuge', dx: -190, dy: 30, model: { figure: 'man', face: 'ves', skin: '#d2b19b', shirt: '#4a4252', pants: '#2c2833', beard: 'long', hairColor: '#bdb7ab', hat: 'hood', hatColor: '#3b3342', staff: 'lamp', wear: ['robe'], over: '#3b3342', trim: '#7d6d48', build: { chest: -0.6, limbs: -0.6, nose: 1.1, cheeks: -0.8 } } },
  { id: 'lio', zone: 'nocturne_refuge', dx: -90, dy: 190, model: { figure: 'man', face: 'lio', skin: '#e2bda2', shirt: '#33384a', pants: '#25272f', hair: 'side', hairColor: '#b3a68c', scale: 0.85, wear: ['coat', 'scarf'], trim: '#665f7c', build: { chest: -0.8, limbs: -0.8, jaw: -0.9, nose: -0.5 } } },
  { id: 'ilse', zone: 'pyra_base', dx: -190, dy: 30, model: { figure: 'woman', face: 'ilse', skin: '#5a3b28', shirt: '#544a3e', pants: '#2d2b29', hair: 'crop', hairColor: '#4a2618', wear: ['jacket', 'pads', 'belt'], over: '#5b5145', trim: '#7d6138', build: { chest: 0.6, limbs: 0.8 } } },
  { id: 'dex', zone: 'pyra_base', dx: -90, dy: 190, model: { figure: 'man', face: 'dex', skin: '#41291c', shirt: '#475139', pants: '#2c2c27', hair: 'crop', hairColor: '#15110e', wear: ['vest', 'pads', 'belt', 'pack'], over: '#4d5741', trim: '#33372d', under: '#6a6c58', build: { chest: 1.1, limbs: 1.1, jaw: 1.1, brow: 1 } } },
];

const STORY_INTRO = [
  'On Haven, the year is 3127.',
  'Long ago, a people called the Ancients lived among these stars. They locked a terrible power, the Void Heart, behind a gate on the fire world Pyra.',
  'Five Star Keys keep that gate shut. Somebody hid them on five worlds, and never said why.',
  'Now Admiral Voss and his soldiers, the Void Syndicate, want those keys.',
  'Last night, his robots attacked Haven. Haven is your home.',
];

const RATTLE = true; // the toy box (js/rattle.js) stands between Kesh and Nocturne as soon as it is there
const lateLine = (four, five) => Object.defineProperty([four[0], ''], 1, { get: () => (keysToHome() > 4 ? five : four)[1], enumerable: true }); // four keys or five (js/fifth.js): asked when it is read
// What each chapter is about, shown in the journal (J) once the chapter has started.
const CHAPTER_STORIES = [
  ['mira', 'Robots attacked Haven, your home. They are digging for something in the old ruins. Find out what it is.'],
  ['aria', 'We are looking for five Star Keys, and we must find them before Admiral Voss does. The first one is here on Glacius.'],
  ['aria', 'We have one Star Key. The second one is here on Verdant. The forest is losing its colours, and something is eating them. Five guardians can bring them back.'],
  ['aria', 'We came to Kesh for the third Star Key. Here even the market has wheels, and it never stops. Raiders want it, and something very big is following us.'],
  ...(RATTLE ? [['aria', 'Space broke for a moment, and now we are as small as toys. Win the cup of the toy box, and we can fly on.']] : []), // one line for every chapter, in the same order
  ['aria', 'We have three Star Keys. The fourth one is here on Nocturne. Somebody has stolen the moon, and it never gets morning. We are finding out who.'],
  ['aria', 'The Void Gate pulled us out of the sky. Our ship is broken, and a little dragon thinks you are its mother.'],
  ['tobi', 'The ship is broken, and ARIA is asleep. We are building her a new one, and everybody helps.'],
  ['aria', 'We have four Star Keys. Admiral Voss is waiting at the Void Gate. He says he has waited eleven times.'],
  ['aria', 'Voss is beaten, and his hand was empty. The fifth key is in a town where it is always twelve minutes past four. It is raining there.'],
  lateLine(['aria', 'Voss is beaten. His hand was empty. We have four Star Keys, and I have something to say at the pedestals.'], ['aria', 'We have all five Star Keys. Now it is time to bring them home.']),
  ['aria', 'Voss is gone, and every world is safe. Now we can fly wherever you like.'],
];
// The first chapter has a second half: from the moment ARIA wakes up.
const SHIP_STORY = ['aria', 'I am ARIA, and my starship is broken. We are looking for the parts to fix it. Then we can fly to the stars.'];
// Step types: talk (npc) · kill (count, zone?, types?) · collect (item, count, zone?, types?, chance)
// · reach (zone, dx, dy) · activate (zone, points, what) · boss (boss, zone, dx, dy) · ship · travel (planet) · done
// · own (zone, spots: places in metres that stay free of scenery): a step with its own rules, see OWN_STEPS below
// id: the name of the step. Saves and other files use it, never the number.
// say: what to do now, in one short spoken line (js/guide.js). win: the words on the "you did it" card. Written for children of
// seven to ten: short sentences, who and where by name, never two tasks at once. The jokes may stay, the task must be plain.
const MAIN_QUEST = [
  // ----- Chapter 1: Haven -----
  { id: 'h_mira', chapter: 'Chapter 1 · The Fallen Star', type: 'talk', npc: 'mira', text: 'Talk to Elder Mira',
    say: ['mira', 'Over here, by the light! Come and talk to me.'],
    done: [['mira', '{name}, you are safe! That giant walker stepped right over my house.'],
      ['mira', 'It left robots in the old ruins. They are digging for something. Please stop them, and find out what they want.']] },
  { id: 'h_ruins', type: 'kill', count: 4, zone: 'overgrown_ruins', text: 'Beat 4 of the machines in the old ruins',
    say: ['mira', 'Go to the old ruins, and beat four of the machines there. Follow the lights on the ground.'], win: 'The digging has stopped!' },
  { id: 'h_hum', type: 'reach', zone: 'overgrown_ruins', dx: -260, dy: -240, text: 'Follow the strange sound in the ruins',
    say: ['mira', 'Can you hear that humming? Follow the lights. Something is down there.'], win: 'You found something!',
    done: [['aria', '... Hello? You are standing on my roof. Nobody has, for nine thousand years. I counted.'],
      ['aria', 'I am ARIA. I am the mind of a starship, the Lumen. I was asleep, and those robots came to dig me out before anybody could wake me. You were quicker.'],
      ['aria', 'You stopped them. Thank you, {name}.'],
      ['hero', 'I never told it my name.'],
      ['aria', 'My ship stands next to your colony, but it is broken. Help me fix it, and we can fly to the stars!']],
    reward: { flag: 'aria' } },
  { id: 'h_cells', type: 'collect', item: 'Power Cell', icon: '🔋', count: 3, zone: 'scrap_fields', types: ['scrap_bot', 'scrap_drone'], chance: 1,
    text: 'Find 3 power cells in the Scrap Fields', at: { h_yard: 'A power cell in the lamp of the cabin, still warm.', h_stash: 'A power cell under the blankets. He was saving it.' },
    say: ['aria', 'Go to the Scrap Fields. Beat the old robots, and pick up three power cells.'], win: 'You have all 3 power cells!',
    start: [['aria', 'First, my ship needs three power cells. The old robots in the Scrap Fields carry them.'], ['aria', 'Beat a robot, and take its cell. Or look inside the cabin there. Somebody has hidden one.']],
    done: [['aria', 'Three power cells! Now we need the warp core. It is the heart of my ship, and something very big has swallowed it.']] },
  { id: 'h_titan', type: 'boss', boss: 'scrap_titan', zone: 'scrap_fields', dx: 260, dy: 260, text: 'Beat the Scrap Titan and take the warp core',
    say: ['aria', 'Beat the Scrap Titan! When the ground lights up, roll away.'], win: 'You beat the Scrap Titan!',
    start: [['aria', 'The giant walker is coming back. My warp core is inside it, in a robot called the Scrap Titan.'], ['aria', 'The Titan is its heart, {name}. Beat the Titan, and the walker falls too.']],
    done: [['aria', 'We have the warp core!'], ['aria', 'That walker was the Harrow. It robbed eleven worlds, and nobody could stop it. You did it with a spear!'], ['aria', 'Now bring everything to my ship, in Haven Colony. I would like to see the sky again.']] },
  { id: 'h_ship', type: 'ship', text: 'Fix the ship: walk to the Lumen and press E',
    say: ['aria', 'Go back to my ship in Haven Colony. Press E, and fix it.'], win: 'The ship can fly!',
    done: [['aria', 'Power cells, warm. Warp core, warm. The Lumen flies. I had forgotten what that sounds like.'],
      ['tobi', 'Wait. This wreck has been here forever. And it also landed last night?'],
      ['mira', 'You helped all of us today, {name}. Take these grenades. Press F to throw one.'],
      ['voss', 'So the little colonist woke up the old machine. How touching.'],
      ['voss', 'I am Admiral Voss. On the world of Pyra there is a gate, and five Star Keys keep it locked. I want them all.'],
      ['voss', 'Stay on your farm, colonist. Or don\'t. I would enjoy hunting you.'],
      ['aria', 'If he reaches that gate first, {name}, there will be nothing to come home to. We find the keys before he does.'],
      ['aria', 'The first key is on Glacius, the ice world. Let us fly there.']],
    reward: { gold: 150, gadget: 'frag_grenade', flag: 'ship', unlock: 'glacius' } },
  { id: 'to_glacius', type: 'travel', planet: 'glacius', text: 'Fly to Glacius: press E at the ship',
    say: ['aria', 'Press E at the ship, and choose Glacius on the star map.'] },

  // ----- Chapter 2: Glacius -----
  { id: 'g_brann', chapter: 'Chapter 2 · The Hall of Old Things', type: 'talk', npc: 'brann', text: 'Talk to Captain Brann at the door',
    say: ['aria', 'One building with its lamps lit, beside a lake that has stopped. The first key is in there.'],
    done: [['brann', 'A visitor, in a very old ship. Welcome to the Hall of Old Things. Weapons stay in their coats. The arch will tell you which.'],
      ['brann', 'The Star Key? Downstairs. The case marked Reserved. It has been reserved for three hundred years. Nobody knows for whom.'],
      ['brann', 'I cannot hand it over. There is a form. The form is itself an exhibit, and may not be filled in.'],
      ['brann', 'A man in a black coat asked, this week. Very civil. I refused. He left no form, this time. There are eleven of his in my drawer already. I have only met him once.'],
      ['aria', 'Eleven. ... Let us look round. As visitors.']] },
  // R12: the break-in, played by js/breakin.js. The other lines of the night stand there.
  { id: 'g_look', type: 'own', planet: 'glacius', text: 'Walk the Hall. See the spear, the vault, the wave.', win: 'A spyglass!',
    say: ['aria', 'Walk the Hall. Look at everything twice. Visitors do.'], reward: { gold: 60 } },
  { id: 'g_plan', type: 'own', planet: 'glacius', npc: 'oren', text: 'Meet Dr. Oren at the model of the Hall',
    say: ['oren', 'The key is holding the second still. I am sure of it. I have asked to test that for nineteen years. Form refused.'] },
  { id: 'g_watch', type: 'own', planet: 'glacius', count: 3, text: 'Watch the lamplighter, the fuse cupboard, and the Captain', win: 'The plan!',
    say: ['aria', 'Use the glass. Watch the lamp, watch the Captain, and wait for the lights to go.'], reward: { gold: 150 } },
  { id: 'g_thief', type: 'own', planet: 'glacius', text: 'Lay the spear down. Step back. Keep still.', win: 'A friend!',
    say: ['aria', 'It likes old iron, and it likes warmth. Your spear is an iron pipe with a blade on it. Put it down and step back.'] },
  { id: 'g_night', type: 'own', planet: 'glacius', text: 'Second bell. In by the Coal Door. Reach the vault.',
    say: ['aria', 'The Coal Door, on the north side. Walk. Running is loud.'], reward: { gold: 200 } },
  { id: 'g_vault', type: 'own', planet: 'glacius', text: 'Set the globe down. Lift the key.', win: 'The first Star Key!',
    say: ['aria', 'Your breath is staying where you leave it. Nothing in this room finishes.'], reward: { gold: 300, key: true, unlock: 'verdant' } },
  { id: 'g_out', type: 'own', planet: 'glacius', crack: ['glacius', 2], text: 'Get out by the great door. Walk.', win: 'The lake moves',
    say: ['aria', 'They cannot see now. They can hear. Walk. Do not run until I say.'], reward: { gold: 150 },
    done: [['aria', 'The first Star Key! It is warm. Can you feel it?'],
      ['aria', 'Strange. I have held this before. That cannot be right. I was asleep.'],
      ['aria', 'It is showing me where the next key is...']] },
  { id: 'to_verdant', type: 'travel', planet: 'verdant', text: 'Fly to Verdant: press E at the ship',
    say: ['aria', 'Go back to the ship and press E. We fly to Verdant!'],
    done: [['aria', 'No radio. No machines. No metal anywhere. I think we have flown back in time, {name}. A very long way!']] },

  // ----- Chapter 3: Verdant, the Green Age. Nobody is beaten here: js/verdant.js plays it, js/chapter.js keeps it in the save -----
  { id: 'v_nalu', chapter: 'Chapter 3 · Five Guardians', type: 'own', zone: 'verdant_camp', npc: 'nalu', text: 'Climb down the vine. Talk to Chief Nalu.',
    say: ['aria', 'Go and talk to Chief Nalu.'], win: 'The vine holds your weapon' },
  { id: 'v_cub', type: 'own', zone: 'deep_jungle', text: 'Crouch and keep still. Let the panther judge you.',
    say: ['aria', 'Nalu says a panther lives in the deep ferns. Crouch, and let it look at you.'], win: 'A guardian walks with you', reward: { gold: 240 } },
  { id: 'v_drum', type: 'own', zone: 'deep_jungle', crack: ['verdant', 1], text: 'Answer the drums of the elders',
    say: ['aria', 'Drums, up at the Perch. I think that is an invitation.'], win: 'A guardian walks with you', reward: { gold: 240 } },
  { id: 'v_lily', type: 'own', zone: 'deep_jungle', text: 'Dive for the blue lily. Bring it to the hive.',
    say: ['aria', 'The hive is dying. But one drone keeps flying to the lake.'], win: 'A guardian walks with you', reward: { gold: 240 } },
  { id: 'v_hide', type: 'own', zone: 'spore_grove', count: 3, text: 'Find the 3 Silent Ones that breathe',
    say: ['aria', 'They call it the Quiet Ring. Listen. Something in there still has a heart.'], win: 'A guardian walks with you', reward: { gold: 240 } },
  { id: 'v_itch', type: 'own', zone: 'spore_grove', text: 'Climb the moss-back. Pull the thorns of ink.',
    say: ['aria', 'There is a hill in our way. It was not there this morning.'], win: 'A guardian walks with you', reward: { gold: 240 } },
  { id: 'v_pot', type: 'own', zone: 'spore_grove', text: 'Go with the guardians to Nalu\'s pot',
    say: ['aria', 'Nalu waits with his pot at the gate of the grove. They will follow you.'], win: 'Five colours!' },
  { id: 'v_queen', type: 'own', zone: 'spore_grove', text: 'Follow the guardians into the Blight',
    say: ['aria', 'The guardians know the way. Go where they go.'], win: 'The second Star Key!', reward: { gold: 900, key: true, unlock: 'kesh' } },
  { id: 'to_kesh', type: 'travel', planet: 'kesh', crack: ['verdant', 2], text: 'Fly to Kesh: press E at the ship',
    say: ['aria', 'Go back to the ship and press E. We fly to Kesh!'] },

  // ----- Chapter 4: Kesh, the Sun Age. The road that never stops: js/convoy.js, js/raiders.js, js/longroad.js -----
  { id: 'k_drop', chapter: 'Chapter 4 · The Long Road', type: 'own', zone: 'dune_sea', text: 'Jump onto the last wagon: press E',
    say: ['aria', 'Wait for the green lamp, then jump. I have done the sums twice.'], win: 'You are on Kesh!' },
  { id: 'k_run', type: 'own', zone: 'dune_sea', npc: 'zara', text: 'Run to the striped wagon. Push raiders off!',
    say: ['zara', 'Come to the middle wagon, my dear! Striped roof. Mind the raiders.'], win: 'You met Zara!',
    done: [['zara', 'Zara. I sell everything, and I have never once stopped to do it.'],
      ['zara', 'We keep ahead of the night. Forty years now. There is a Wyrm in the night.'], ['zara', 'It eats anything that stands still. So nobody stands still. It is very good for business.'],
      ['aria', 'Forty years without a night. Then nobody young here has ever seen a star.'], ['zara', 'A what, my dear?']] },
  { id: 'k_buggy', type: 'own', zone: 'dune_sea', count: 4, text: 'Take a sail buggy. Chase off 4 rust carts.',
    say: ['zara', 'Take a sail buggy. Push those rust carts off my road.'], win: 'You cleared the road!', reward: { gold: 250, weapon: 'shock_pistol' } },
  { id: 'k_race', type: 'own', zone: 'dune_sea', text: 'Race Skid to the Needle',
    say: ['zara', 'Race Skid to the Needle. Please win. It is my wagon.'], win: 'You raced Skid!' },
  { id: 'k_chains', type: 'own', zone: 'dune_sea', count: 3, text: 'Break the 3 chains of Old Smoke',
    say: ['zara', 'Old Smoke has hooked us! Break the three chains!'], win: 'The chains are off!' },
  { id: 'k_boss', type: 'own', zone: 'dune_sea', crack: ['kesh', 2], text: 'Swing over. Beat Captain Raxa on her truck.',
    say: ['aria', 'Use the hook. Swing over to Old Smoke. Captain Raxa is on the deck.'], win: 'You beat Captain Raxa!', reward: { gold: 500, unlock: 'nocturne' } },
  { id: 'k_back', type: 'own', zone: 'dune_sea', text: 'Drive up the Wyrm\'s back. Pull out the key!',
    say: ['aria', 'Drive up its tail and along its back. Pull the key out.'], win: 'The third Star Key!', reward: { gold: 400, key: 'kesh' } },
  { id: 'k_still', type: 'own', zone: 'dune_sea', text: 'Go to the front wagon. Pull the big brake.',
    say: ['zara', 'The big brake is at the front. Nobody has pulled it in forty years. You do it.'], win: 'You stopped the convoy!' },
  { id: 'k_sky', type: 'own', text: 'Fly to Nocturne: press E at the ship',
    say: ['aria', 'Next is Nocturne. Take us up when you are ready.'] },

  // ----- Between the ages: the first time space breaks, and the toy box. Js/flat.js and js/rattle.js play these; they stand on no world. -----
  ...(RATTLE ? [
  { id: 'r_flat', chapter: 'Between the ages · The Toy Box', type: 'own', text: 'Run right. Jump the gaps. Find the door.',
    say: ['aria', 'Run to the right. Jump the gaps. There is a door at the end.'] },
  { id: 'r_wind', type: 'own', text: 'Wind up the tin knight: hold E',
    say: ['aria', 'The tin knight has run down. Turn the key in his back.'], win: 'You wound Sir Tock!' },
  { id: 'r_box', type: 'own', text: 'Drive into a striped tin. Then press Space.',
    say: ['tock', 'Drive into a striped tin. Something pops out. Use it wisely.'], win: 'You opened the gate!' },
  { id: 'r_cup1', type: 'own', text: 'Race 1: down the Shelf to the floor',
    say: ['tock', 'Race one! Down the Shelf to the floor. Mind the edge. It is a long way down.'], win: 'You raced the Shelf!' },
  { id: 'r_cup2', type: 'own', text: 'Race 2: across the Carpet Sea',
    say: ['tock', 'Race two! Across the Carpet Sea. Watch for the train.'], win: 'You crossed the Carpet!' },
  { id: 'r_cup3', type: 'own', text: 'Race 3: under the bed, before Lights Out',
    say: ['tock', 'Last race! Under the Bed. It is dark, and it is nearly bedtime.'], get win() { return typeof RTL === 'undefined' || RTL.won ? 'The Bedtime Cup!' : 'You finished the Cup!'; } },
  { id: 'r_star', type: 'own', text: 'Drive into the star that is not a sticker',
    say: ['aria', 'Look up. One of those stars is not a sticker. Drive into it.'] }] : []),
  { id: 'to_nocturne', type: 'travel', planet: 'nocturne', text: 'Fly to Nocturne: press E at the ship',
    say: ['aria', 'Go back to the ship and press E. We fly to Nocturne!'],
    done: [['aria', 'My clock has stopped, {name}. Five to midnight, on every clock. I know this evening. Last time I did not stay for the end.']] },

  // ----- Chapter 5: Nocturne, the Long Night. Somebody stole the moon: js/case.js and its neighbours play it, js/chapter.js keeps it in the save -----
  { id: 'n_ves', chapter: 'Chapter 5 · The Stolen Moon', type: 'own', zone: 'nocturne_refuge', npc: 'ves', text: 'Talk to Old Ves. Take his lantern.',
    say: ['aria', 'Go and talk to Old Ves, the lantern keeper.'], win: 'A lantern!' },
  { id: 'n_pond', type: 'own', zone: 'grave_fields', text: 'Find the pond where the moon was last seen',
    say: ['aria', 'The moon was last seen over the pond. Let us go and look at a pond.'] },
  { id: 'n_glove', type: 'own', zone: 'grave_fields', text: 'Dive into the moon\'s reflection',
    say: ['aria', 'Dive in. I want to know what a reflection is lying on.'], win: 'A clue!' },
  { id: 'n_three', type: 'own', zone: 'grave_fields', count: 3, text: 'Show the glove to three people',
    say: ['aria', 'Three people here could reach the sky. Let us show them a glove.'], win: 'Three spells!' },
  { id: 'n_trail', type: 'own', zone: 'hollow_woods', crack: ['nocturne', 1], text: 'Use Glow. Follow the silver footprints.',
    say: ['aria', 'Use Glow at the ladder. Whoever climbed it has silver on their shoes.'], win: 'A clue!' },
  { id: 'n_ball', type: 'own', zone: 'black_citadel', text: 'Reach the far door of the ballroom',
    say: ['aria', 'A ball, nine hundred years long. When the music stops, nobody moves. That includes you.'] },
  { id: 'n_door', type: 'own', zone: 'black_citadel', text: 'Beat the armour that guards the clock',
    say: ['aria', 'A suit of armour at the clock room door. Your hands are free. Knock first.'], win: 'A clue!' },
  { id: 'n_shade', type: 'own', boss: 'shade', zone: 'black_citadel', crack: ['nocturne', 2], text: 'Climb to the top room. Face Shade.',
    say: ['aria', 'He is at the top. One more stair. Lantern high.'] },
  { id: 'n_moon', type: 'own', zone: 'black_citadel', text: 'Take the key. Carry the moon up. Let go.',
    say: ['aria', 'That is the moon under there. I am going to be quiet now.'], reward: { gold: 700, key: true, unlock: 'pyra' } },
  { id: 'to_pyra', type: 'travel', planet: 'pyra', text: 'Fly to Pyra: press E at the ship',
    say: ['aria', 'Go back to the ship and press E. We fly to Pyra!'] },

  // ----- Chapter 6: Pyra, the First Fire. No ship, no weapons: you raise a creature, and it carries you home. -----
  // Steps of the type 'own' are played by js/kiln.js (Pyra) and js/homecoming.js (Haven): OWN_STEPS[id] says where, how and when.
  // lamps: how much of ARIA's light is left (js/kiln.js).
  { id: 'p_light', chapter: 'Chapter 6 · The Kiln', type: 'own', zone: 'dragon_spire', spots: [[19, 31]], lamps: 5, text: 'Find ARIA\'s light in the broken ship',
    say: ['aria', 'I am here, in the nose of the ship. Follow my light.'], win: 'You have ARIA!',
    done: [['aria', 'Careful. That is all of me, in one hand.'],
      ['aria', 'The ship cannot fly. The hold is bent shut, and every weapon you own is inside it.'],
      ['aria', 'And that did not count as dropping you. I held on the whole way down.'],
      ['aria', 'It thinks you are its mother. Congratulations.'],
      ['aria', 'I have five lamps of power left. Let us not waste them.']] },
  { id: 'p_feed', type: 'own', zone: 'dragon_spire', lamps: 5, count: 3, text: 'Feed the little dragon 3 glowing coals',
    say: ['aria', 'He is hungry. Find three glowing coals, and let him eat them.'], win: 'He ate them all!',
    done: [['aria', 'Three coals, and he grew a whole tail. Do not feed him the ship.']] },
  { id: 'p_point', type: 'own', zone: 'dragon_spire', lamps: 4, count: 2, text: 'Look at an imp and click. Dracofour attacks!',
    say: ['aria', 'Imps! You have no spear. Look at one and click. He knows what to do.'], win: 'Your dragon did it!',
    done: [['aria', 'Whistle, and your friends attack what you are looking at. Try it whenever you like.']] },
  { id: 'p_leap', type: 'own', zone: 'dragon_spire', spots: [[34, 13], [36, 15]], lamps: 4, count: 3, text: 'Climb the Dragon\'s Chair. Teach him to fly.',
    say: ['aria', 'He has four wings and has never used one. Take him up to the Dragon\'s Chair.'], win: 'He can fly!',
    done: [['aria', 'I will talk a little less now. Four lamps.']] },
  { id: 'p_camp', type: 'talk', npc: 'ilse', lamps: 3, text: 'Follow the smoke to the camp. Talk to Ilse.',
    say: ['aria', 'See the smoke? That is a camp. Follow it down the hill.'], win: 'You reached the camp!',
    done: [['ilse', 'You fell out of the sky, walked down the Spire with no weapon, and brought a dragon. Sit down.'],
      ['ilse', 'I am Commander Ilse. Every world you helped has sent somebody to this fire.'],
      ['ilse', 'Your ship will not fly from here. Only one thing on Pyra flies, and it is chewing my tent.'],
      ['dex', 'To ride him through space you need a helmet. Yours fell out in the crash.'],
      ['dex', 'The imps have it. They are using it as a ball. I am not joking. I never joke.'],
      ['ilse', 'Every sword I have is in a hand already. Your dragon is your weapon now. Feed him well.']] },
  { id: 'p_match', type: 'own', zone: 'ember_wastes', spots: [[88, 104]], lamps: 3, text: 'Win your helmet back from the imps',
    say: ['dex', 'Go to the Ember Wastes. Beat the imps at their own game, and take your helmet back.'], win: 'You won your helmet!', reward: { flag: 'helmet' } },
  { id: 'p_gate', type: 'own', zone: 'void_gate', spots: [[112, 62]], lamps: 3, text: 'Walk towards the Gate. Watch him grow.',
    say: ['aria', 'Time runs fast near the Gate. Walk towards the light, and watch him grow.'], win: 'He is huge!',
    done: [['voss', 'A farmer. No ship, no spear. And a lizard.'],
      ['voss', 'Eleven times you came to this gate in a ship, colonist. Never once on foot. Interesting.'],
      ['voss', 'And she is in your hand. Eleven times she carried you. Ask her where she set you down, the first time.'],
      ['voss', 'Take them.']] },
  { id: 'p_ride', type: 'own', zone: 'void_gate', lamps: 1, text: 'Climb on Dracofour: press E. Fly home!',
    say: ['aria', 'One lamp. Climb on, now. Home is that way. He knows.'] },

  // ----- Chapter 7: Haven again, and a ship built in one night -----
  { id: 'h_home', chapter: 'Chapter 7 · The New Ship', type: 'talk', npc: 'tobi', lamps: 0, text: 'Bring ARIA\'s light to Tobi',
    say: ['mira', 'Over here, both of you! Bring her light to Tobi.'],
    done: [['tobi', 'You rode it? Through SPACE? I have so many questions. Where is the ship?'],
      ['mira', 'Where is ARIA? ... Oh. She is very quiet.'],
      ['tobi', 'Her light is out. I can wake her, but only inside a ship. So we build a ship.'],
      ['tobi', 'The dragon can fetch the pieces tonight. Everybody will help. I only need one thing.'],
      ['tobi', 'My good wrench. I dropped it in the old pond when I was six. Can you dive?']] },
  { id: 'h_wrench', type: 'own', zone: 'overgrown_ruins', lamps: 0, text: 'Dive into the old pond. Find Tobi\'s wrench.',
    say: ['tobi', 'Jump into the pond in the old ruins. Dive down, and look for something shiny.'], win: 'You found the wrench!' },
  { id: 'h_lumen', type: 'own', zone: 'haven_outpost', npc: 'tobi', lamps: 0, text: 'Go back to Tobi. The new ship is ready!',
    say: ['tobi', 'You found it! Come to the colony. Everybody is building!'], win: 'The Lumen is new!',
    done: [['aria', '... Did I miss anything?'],
      ['aria', 'I dreamed I was flying without a ship. Ridiculous.'],
      ['tobi', 'The hold is open! All your weapons are here. And one sandwich. It is very old.'],
      ['aria', 'A new hull, and a pot lid in my side. I feel wonderful. Let us go and finish this.'],
      ['mira', 'Come back for supper. All of you. Yes, the dragon too.']] },
  { id: 'to_pyra2', type: 'travel', planet: 'pyra', text: 'Fly back to Pyra. Dracofour flies beside you.',
    say: ['aria', 'Back to Pyra. And this time we bring a dragon.'] },

  // ----- Chapter 8: the Void Gate -----
  { id: 'voss', chapter: 'Chapter 8 · The Void Gate', type: 'boss', boss: 'admiral_voss', zone: 'void_gate', dx: 0, dy: -300, get text() { return walkOwed() ? WALK.on ? 'Walk beside him.' : 'Walk up to him. He stands under the Gate.' : 'Beat Admiral Voss. Your friends fight with you!'; },
    get say() { return walkOwed() ? null : ['aria', 'Beat Admiral Voss! Whistle, and your friends attack him too.']; }, win: 'You beat Admiral Voss!', // she says it when the fight begins, not while he waits with empty hands
    // js/walk.js plays these beside him, by the way walked and not by the clock; the last word before the fight depends on the page (js/page.js).
    get start() { return stepPast('voss') || storyFlag('walked') ? this.walk : null; }, // the journal knows it only afterwards
    walk: [['voss', 'At last. Eleven times I have stood at this gate, colonist. You do not remember. I do.'],
      ['voss', 'Walk with me. I will not strike first. I have not, in eleven turns. She keeps records.'],
      ['aria', '... He has not.'],
      ['voss', 'You stopped a convoy. An old woman saw stars. She has seen them for the first time eleven times.'],
      ['voss', 'You gave a castle its midnight. Then your ship flew down and put the evening back. Eleven times.'],
      ['voss', 'Rain. It comes from outside. Somebody out there is paying for her days, and has never heard of us.'],
      ['voss', 'I burned a town once, and meant it. It came back. Ten times since, I have only said the words. That is what "again" makes of a man. She is next.'],
      ['voss', 'Give me the four. I ask the Heart one thing: that the first time never happened. No turns. No farm beside a wreck. No you. It is the only clean way.']],
    done: [['voss', 'A farmer, a thief and a lizard. Eleven turns, and I never once counted the animals.'],
      ['aria', 'Twelve, Admiral. You never could count.'],
      ['voss', 'Count this. Empty. I have looked eleven times. Ask her where the fifth is. She has always known.'],
      ['aria', 'Four, {name}. Bring them to the pedestals. He is telling the truth. I would rather say the rest there.']],
    reward: { gold: 1500 } }, // no key: there never was a fifth one here

  // ----- Chapter 9: Earth. What these steps do is in js/earthtale.js; the fifth key is given there, by hand, without a banner. -----
  { id: 'to_earth', chapter: 'Chapter 9 · Twelve Past Four', type: 'own', text: 'Fly through the Gate' },
  { id: 'e_ticket', type: 'own', zone: 'earth_city', text: 'Find something to drive' },
  { id: 'e_lamps', type: 'own', zone: 'earth_city', text: 'Go to the lamps' },
  { id: 'e_under', type: 'own', zone: 'earth_city', text: 'Ask the woman by the hole' },
  { id: 'e_413', type: 'own', zone: 'earth_city', text: 'Somebody is waiting on the old bridge' },
  { id: 'e_dawn', type: 'own', zone: 'earth_city', text: 'Go back to the Lumen' },

  // ----- Chapter 10: the ending. A save remembers the id of its step (js/save.js), so steps may be added anywhere. -----
  { id: 'keys', chapter: 'Chapter 10 · The First Morning', type: 'reach', zone: 'void_gate', dx: -520, dy: -120, scene: 'keys', get text() { return `Put the ${keysToHome()} Star Keys on the stone pedestals`; },
    get say() { return keysToHome() > 4 ? ['aria', 'Take the five keys to the stone pedestals, {name}.'] : ['aria', 'Take the four keys to the stone pedestals, {name}.']; },
    get done() { return trueFifth() ? FIFTH_SAYS.stones() : fiveKeys() ? this.done5 : stonesSay(); }, // js/fifth.js, js/page.js
    done5: [['aria', 'Five keys, five pedestals. And one left over. I have known what the sixth is for since Glacius. I said nothing.'],
      ['aria', 'Count your keys, {name}. One of the five never rang true. I cut it myself, so that he had something to hold.'],
      ['aria', 'A lock is no use while the keys hang beside the door, {name}. They have to leave. Somebody has to carry them where nobody can follow.'],
      ['aria', 'It is me. It was always me. I fell on your farm nine thousand years ago. And also on the morning we met. Raxa wrote it down, and I folded the page for you. Eleven times I have asked for this day back. I will show you why, on the way down.'],
      ['tobi', 'I said that! Forever AND last night. Nobody listens to the mechanic.'],
      ['aria', 'Come with me as far as the morning. I will set you down. I have never once dropped you.']] },
  { id: 'circle', type: 'travel', planet: 'haven', text: 'Board the ship and fly through the Void Gate' },
  { id: 'morning', type: 'talk', npc: 'tobi', text: 'Talk to Tobi, next to the ship',
    home: [['tobi', 'You are back! And the ship never left! But I SAW it leave! I am going to need a bigger notebook.'],
      ['mira', 'The sky is quiet. First time in my life. Sit down, {name}. There is soup.'],
      ['aria', 'The star that fell on Haven was us, {name}. We flew back to the very beginning.'],
      ['aria', 'I am a circle, {name}. A circle has no end. So I am still here.'],
      ['aria', 'Thank you for waking me. Every time.'],
      ['aria', 'There is rain coming through the Gate, {name}. A hand\'s width of it. It never used to bother me.']],
    get done() { return trueFifth() ? [...this.home.slice(0, 2), LASTWORDS.c10, LASTWORDS.c11, LASTWORDS.c12] : this.home; }, // js/fifth.js
    reward: { gold: 500, flag: 'victory' } },
  { id: 'done', chapter: 'Epilogue · Free flight', type: 'done', text: 'Fly where you like, and find every secret' },
];

// The steps other files ask about, by name instead of by number.
const STEP_AT = Object.fromEntries(MAIN_QUEST.map((s, i) => [s.id, i]));
const stepIndex = id => (id in STEP_AT ? STEP_AT[id] : -1);
const STEP = { voss: stepIndex('voss'), keys: stepIndex('keys'), circle: stepIndex('circle'), morning: stepIndex('morning'), done: stepIndex('done') };
const stepIs = id => !!G.prog && G.prog.story.step === STEP_AT[id];
const stepFrom = id => !!G.prog && G.prog.story.step >= STEP_AT[id]; // this step or a later one
const stepPast = id => !!G.prog && G.prog.story.step > STEP_AT[id];
// What a step of the type 'own' does. at(): { x, y, label } or null, where the marker points. hint(): how, in a handful of words.
// begin(): the step starts, or is taken up again on this world. step(dt): every frame, only on its own world. skip(): the captain.
const OWN_STEPS = {};
const ownStep = () => { const s = currentStep(); return s.type === 'own' ? OWN_STEPS[s.id] || {} : null; };

// The 36 steps of v0.16.1 and before, when a save knew only the number of its step. Never change this list.
const STEPS_V3 = 'h_mira h_ruins h_hum h_cells h_titan h_ship to_glacius g_brann g_lab g_free g_pylons g_colossus to_verdant v_nalu v_spores v_pumps v_queen to_kesh k_zara k_stones k_temple k_wyrm k_raxa to_nocturne n_ves n_shards n_shade to_pyra p_ilse p_beat p_seals voss keys circle morning done'.split(' ');
const STEPS_GONE = { g_lab: 'g_look', g_free: 'g_look', g_pylons: 'g_look', g_colossus: 'g_look', p_ilse: 'p_light', p_beat: 'p_light', p_seals: 'p_light', k_zara: 'k_drop', k_stones: 'k_drop', k_temple: 'k_drop', k_wyrm: 'k_drop', k_raxa: 'k_drop', v_spores: 'v_cub', v_pumps: 'v_cub', n_shards: 'n_three' }; // steps that no longer exist, and where they lead now
function stepOfSave(story) { // the place of a saved story in today's list
  const id = story.at || STEPS_V3[clamp(story.step | 0, 0, STEPS_V3.length - 1)], i = stepIndex(STEPS_GONE[id] || id);
  return i >= 0 ? i : clamp(story.step | 0, 0, MAIN_QUEST.length - 1);
}
const storyOver = () => G.prog.story.step >= STEP.done;

// Side quests: an NPC asks you to kill some enemies on their planet. Rewarded once.
const SIDE_QUESTS = [
  { id: 'tobi_scrap', npc: 'tobi', title: 'Scrap for Tobi', types: ['scrap_bot', 'scrap_drone'], count: 6, planet: 'haven', reward: { gold: 120, weapon: 'ion_repeater' },
    offer: [['tobi', 'That old ship hummed at me once. I only held a spanner near it.'], ['tobi', 'Can you get me robot parts? Six robots, anywhere on Haven. Then my blaster is yours. It is the only one. I made it.']],
    waiting: [['tobi', 'Still need more robot parts! Scrap bots and drones, anywhere on Haven.']],
    finish: [['tobi', 'Six! Here, my Ion Repeater. Careful, it gets hot. If it whistles, throw it.']] },
];

const NPC_BY_ID = {};
for (const n of NPCS) NPC_BY_ID[n.id] = n;
const SIDE_BY_NPC = {};
for (const q of SIDE_QUESTS) SIDE_BY_NPC[q.npc] = q;

// ---------- Quest engine ----------

function newStory() {
  return { step: 0, count: 0, points: [], flags: {}, side: {}, keys: 0 };
}

const storyUrgent = () => { const s = currentStep(); return ['own', 'boss', 'kill'].includes(s.type) && (stepPlanet(s) || G.planet.id) === G.planet.id; }; // something is going on: no small offers now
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

function npcPos(n) { if (n.at) { const q = n.at(); return { x: q.x * PX, y: q.z * PX }; } const m = morningPos(n) || greenPos(n) || hallPos(n) || goodbyePos(n) || pagePos(n); if (m) return m; const z = ZONE_BY_ID[n.zone]; return { x: z.cx + n.dx, y: z.cy + n.dy }; }

function stepProgressText(step) {
  const s = G.prog.story;
  if (step.type === 'kill' || step.type === 'collect') return ` (${s.count}/${step.count})`;
  if (step.type === 'activate') return ` (${s.points.length}/${step.points.length})`;
  if (step.type === 'own' && step.count) return ` (${chapterWorld(step.id) ? chapterCount(step.id) : s.count}/${step.count})`;
  return '';
}

function chapterTitle(index) {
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
    case 'boss': return walkOwed() ? 'He has no weapon in his hands.' : `Go into the sector: the marker shows the arena. Keep moving, and roll out of the warnings on the ground.`;
    case 'own': return `${trailSay()}. ${ownStep() && ownStep().hint ? ownStep().hint() : ''}`;
    case 'ship': return `Walk to the Lumen, your ship, and press ${K('e')}.`;
    case 'travel': return `Walk to your ship (it lands at every outpost) and press ${K('e')} to open the star map, then choose ${PLANET_BY_ID[step.planet].name}.`;
    case 'done': return 'The story is over. The empty pedestal at the Void Gate remembers it: stand there to fly the last flight again. Find every hidden place, finish side quests and collect every weapon (Tab).';
  }
  return '';
}

function startStep(index) {
  const s = G.prog.story;
  s.step = index; s.at = MAIN_QUEST[index].id; kilnFlags(s, index); if (G.planet) dragonCatchUp(); // js/kiln.js
  if (index >= STEP.done) storyCracks(); // the circle is closed, and so are the cracks
  s.count = 0;
  s.points = [];
  const step = currentStep();
  if (step.id === 'g_brann') CARD.until = performance.now() + 4500; // R12: no title here, the building itself says THE HALL OF OLD THINGS over its door
  else if (step.chapter && index > 0 && index !== STEP.done) banner(step.chapter.split(' · ')[1] || step.chapter, step.chapter.split(' · ')[0]);
  const announce = () => {
    if (index > STEP.keys) return; // the ending speaks for itself
    setGoal(); sfx('quest');
  };
  G.ownKey = ''; // js/kiln.js: an own step begins
  const opening = step.boss === 'admiral_voss' ? null : step.start; // he waits at the Gate, and speaks when you stand beside him (js/walk.js)
  if (opening) playDialogue(opening, announce); else announce();
  // Arriving on the right planet completes a travel step at once.
  if (step.type === 'travel' && G.planet && G.planet.id === step.planet) completeStep();
  saveGame();
}

const VOSS_BACK = ['voss', 'You came back. With a kitchen pot and a pet.'];
// What he says when you stand beside him depends on how the Black Sun ended.
function vossOpens(lines) {
  if (!spaceLog().seen.blacksun) return lines;
  return [...(seraLost()
    ? [['voss', 'You cost me my ship and my best pilot.'], ['voss', 'Eleven times I have stood here. Never before without my shield. She did that. Interesting.']]
    : [['voss', 'You brought my Magpie home.'], ['voss', 'Eleven times, colonist. Never once with her beside you. Interesting.']]), ...lines.slice(1)];
}
// The end of the war, told by whoever is still there to tell it.
function vossDone() {
  if (!spaceLog().seen.blacksun) return [];
  const extra = seraLost()
    ? [['ilse', 'We looked for her until the fuel ran out. There was only light up there.'], ['aria', 'I have planted something behind the ship, {name}. Tobi helped. It is an apple tree.'], ['aria', '... Wait. Her channel. It is very faint. Listen.'], ['magpie', '...ple trees...']]
    : [['magpie', 'So that is what winning feels like. My knees are shaking. Do yours do that?'], ['magpie', 'Calder\'s Rest is empty, but the soil is good. I bought some seeds from Zara. Apple.'], ['magpie', 'Come and visit, {name}. Bring soup.']];
  return extra;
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
  if (step.scene === 'keys') { const comes = () => { startStep(STEP.circle); lumenComes(); }; keysScene(() => playDialogue(step.done, () => (trueFifth() ? fifthStone(comes) : comes()))); /* js/fifth.js */ return; }
  cheer(step);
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
  if (step.boss === 'admiral_voss') { vossHand(vossDone(), step.done, finish); return; } // js/walk.js
  if (G.prog.story.step < STEP.circle && step.id !== 'v_queen') sfx('quest'); // no jingle over the farewell
  if (step.id === 'h_lumen' && !G.prog.story.flags.page) { wakesAndAsks(step.done, finish); return; } // js/page.js
  const said = G.prog.story.step === STEP.morning ? morningDone(step.done) : step.done;
  if (said) playDialogue(said, finish); else finish();
}

function giveReward(r) {
  if (!r) return;
  const prog = G.prog;
  if (r.gold) { prog.gold += r.gold; toast(`+${r.gold} credits`, '#ffd54a'); }
  if (r.weapon && !grantWeapon(r.weapon)) prog.gold += WEAPONS[r.weapon].tier * 60;
  if (r.gadget) grantGadget(r.gadget);
  if (r.flag) prog.story.flags[r.flag] = true;
  if (r.key === 'kesh' && prog.story.flags.keshKey) { prog.gold += 400; toast('+400 credits', '#ffd54a'); } // this save already had the key of the old Kesh
  else if (r.key) {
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
const OWN_NAMES = { p_light: 'ARIA', p_feed: 'A coal', p_point: 'An imp', p_leap: 'The Dragon\'s Chair', p_match: 'The Cinders', p_gate: 'The Void Gate', p_ride: 'Dracofour', h_wrench: 'The old pond', h_lumen: 'Tobi' };
function questTarget() {
  if (goalElsewhere()) { const g = goalStep(), o = g.at ? g : OWN_STEPS[g.id], t = o && o.at && o.at(); return t ? Object.assign({ label: OWN_NAMES[g.id] || 'Here' }, t) : null; } // js/chapter.js
  const step = currentStep(); if (walkOwed()) return WALK.on || !WALK.at ? null : { x: WALK.at.x * PX, y: WALK.at.z * PX, label: ENEMY_TYPES.admiral_voss.name };
  const s = G.prog.story;
  const planet = stepPlanet(step);
  const here = G.planet.id;
  const ship = shipPos();
  if (step.type === 'travel') return here === step.planet ? null : { x: ship.x, y: ship.y, label: G.prog.story.step === STEP.circle ? 'The Lumen' : `Fly to ${PLANET_BY_ID[step.planet].name}` };
  if (step.type === 'done') return null;
  if (planet && planet !== here) return { x: ship.x, y: ship.y, label: `Fly to ${PLANET_BY_ID[planet].name}` };
  const z = stepZone(step);
  switch (step.type) {
    case 'own': { const L = guided() && LEADS[step.id], t = L && L.at && L.at() || (ownStep().at ? ownStep().at() : null); return t && Object.assign({ label: OWN_NAMES[step.id] || 'Here' }, t); }
    case 'talk': { const p = npcPos(NPC_BY_ID[step.npc]); return { x: p.x, y: p.y, label: CHARACTERS[step.npc].name }; }
    case 'ship': return { x: ship.x, y: ship.y, label: 'The Lumen' };
    case 'reach': return { x: z.cx + step.dx, y: z.cy + step.dy, label: step.scene ? 'The pedestals' : 'Here' };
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
      { // what lies on the ground; else somebody near who has what you need; else the nearest group; else the place itself
        const p = G.player, drop = step.type === 'collect' && G.pickups.find(k => k.kind === 'quest'); if (drop) return { x: drop.x, y: drop.y, label: step.item };
        let foe = null; for (const e of G.enemies) { if (e.dead || e.spawnT > 0 || (z ? e.zone !== z.id : false) || (step.types && !step.types.includes(e.type.id)) || e.type.special) continue; const d = dist(e.x, e.y, p.x, p.y); if (d < 900 && (!foe || d < foe.d)) foe = { x: e.x, y: e.y, d, label: e.type.name }; }
        if (foe) return foe;
        let best = null;
        for (const q of G.packs) {
          if ((z && q.zone !== z.id) || (step.types && !q.types.some(t => step.types.includes(t))) || packCleared(q)) continue;
          const d = dist(q.x, q.y, G.player.x, G.player.y);
          if (!best || d < best.d) best = { x: q.x, y: q.y, d, label: guided() ? 'The machines' : 'Tracks' };
        }
        return best || (z && zoneAt(p.x, p.y) !== z ? { x: z.cx, y: z.cy, label: z.name } : null);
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
  if (step.type === 'own' && ownStep() && ownStep().kill) ownStep().kill(e);
  const s = G.prog.story;
  const inZone = step.zone ? e.zone === step.zone : (!step.planet || step.planet === G.planet.id);
  const typeOk = !step.types || step.types.includes(e.type.id);
  if (step.type === 'kill' && inZone && typeOk && !e.type.special) {
    s.count++;
    toast(`${s.count} of ${step.count} beaten`, '#5ff0ff', 2500);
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
  if (step.type === 'own' && ownStep().talk && ownStep().talk(npcId)) return true;
  if (goalElsewhere()) { const o = OWN_STEPS[goalStep().id]; if (o && o.talk && o.talk(npcId)) return true; }
  if (chapterTalk(npcId)) return true; // js/chapter.js
  if (lakeTalk(npcId) || oddTalk(npcId)) return true;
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
  if (nightMarker(npcId)) return '!'; // js/case.js
  if (npcId === 'tobi' && pageOwed()) return '!'; // the folded page, js/page.js
  const step = currentStep();
  if ((step.type === 'talk' || step.type === 'own' && !chapterHas(step.id)) && step.npc === npcId || goalElsewhere() && goalStep().npc === npcId) return '!';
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
  if (rattleHere()) return flyToRattle();
  if (skyFrom()) return true;
  if (step.type === 'ship') { completeStep(); return true; }
  if (G.prog.story.step === STEP.circle) { travelTo('haven'); return true; }
  if (stepIs('to_earth')) { travelTo('earth'); return true; } if (G.planet.id === 'earth' && earthLeaves()) return true; if (lastThing()) { playDialogue([EW.E208], openStarMap); return true; } // js/earthtale.js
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
  if (rattleHere()) { stepOwn(ownStep(), dt); return; } // the toy box lies in no zone of a world
  const z = stepZone(step);
  if (!z || z.planet !== G.planet.id) return;
  // Done already, and the story still stands on it (a friend made before its step came, a save written in a bad moment): after two seconds it goes on by itself.
  G.doneT = chapterWorld(step.id) && chapterHas(step.id) && !G.cine && !G.dialogue && !G.flight && !G.modal ? (G.doneT || 0) + dt : 0; if (G.doneT > 2) { G.doneT = 0; completeStep(); return; }
  if (step.type === 'own') { stepOwn(ownStep(), dt); return; }
  if (step.type === 'reach') {
    if (dist(p.x, p.y, z.cx + step.dx, z.cy + step.dy) < 110) completeStep();
  } else if (step.type === 'boss') {
    const alive = G.enemies.some(e => e.storyBoss && !e.dead);
    if (walkOwed()) return; // first he walks with you (js/walk.js)
    if (!alive && dist(p.x, p.y, z.cx + step.dx, z.cy + step.dy) < (step.boss === 'admiral_voss' ? 720 : 560) && !G.bossCd) {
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
      if (all) { completeStep(); }
      saveGame();
    }
  }
}

// An own step on its own world: begin() once after the step starts or the world is loaded, then step(dt).
function stepOwn(o, dt) {
  const key = G.prog.story.at + ':' + R.landN; if (G.ownKey !== key) { G.ownKey = key; if (o.begin) o.begin(); }
  if (o.step && G.ownKey === key) o.step(dt);
}

// Finishes the step of this name if the story stands on it: for steps that are played somewhere else (a race, the toy box).
function storyMark(id) { if (!stepIs(id) || G.dialogue) return false; completeStep(); return true; }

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
