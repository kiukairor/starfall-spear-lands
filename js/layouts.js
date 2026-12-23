// The six worlds as places to explore. Coordinates are metres on a 140 x 140 m map, x to the east, y to the south.
//   rooms: [x, y, radius, height]           open ground; the height lifts the land around it
//   paths: [width, x, y, x, y, ...]         winding trails between them
//   rocks: [x, y, radius]                   outcrops inside open ground, to break up the view
//   caves: [half width, x, y, x, y, ...]    a stretch of path with a roof over it
//   home:  the settlement, in metres from its terminal; houses: [x, y, scale, turn]
//   t: terminal of each sector · q: where its story steps happen, in story order
//   places: [id, sector, kind, x, y, name, words, extra]   things worth finding
//   packs:  [sector, kind, x, y, types or null, to x, to y]   who is out there, and what they are doing
const LAYOUTS = {
  haven: {
    style: { haven_outpost: ['bank', 3.2], overgrown_ruins: ['cliff', 5.5], scrap_fields: ['cliff', 6], whisper_woods: ['bank', 2.2] },
    rooms: [[30, 108, 15.5, 0], [47, 114, 7.5, 0], [30, 60, 7.5, 1.6], [22, 42, 11, 0], [44, 38, 8, 2.4], [15, 15, 9, 0], [40, 14, 5.5, 3.2], [56, 88, 5, 2.6],
      [88, 104, 11, 0], [110, 94, 7.5, 1.4], [116, 121, 15.5, 0], [84, 129, 5.5, 0], [90, 28, 9.5, 0], [114, 20, 10, 1.8], [121, 47, 9, 0], [94, 57, 6, 2.2], [66, 12, 5, 2.8]],
    paths: [[5.5, 30, 96, 23, 88, 33, 78, 27, 69, 30, 60], [5, 30, 60, 21, 53, 22, 42], [5, 30, 60, 40, 52, 44, 38], [5, 22, 42, 9, 34, 12, 24, 15, 15], [4.6, 44, 38, 48, 26, 40, 14], [4.4, 40, 14, 28, 9, 15, 15],
      [5.5, 40, 110, 47, 114, 58, 107, 66, 114, 76, 103, 88, 104], [4.4, 47, 107, 49, 97, 56, 88, 44, 80, 33, 78], [5.5, 88, 104, 99, 104, 110, 94], [5.5, 110, 94, 122, 102, 116, 112], [4, 88, 113, 80, 121, 84, 129],
      [5.2, 44, 38, 56, 33, 64, 40, 75, 31, 90, 28], [5, 90, 28, 101, 17, 114, 20], [5, 114, 20, 126, 32, 121, 47], [5.2, 121, 47, 113, 61, 119, 74, 109, 84, 110, 94], [4, 90, 36, 86, 48, 94, 57], [4, 94, 57, 107, 58, 113, 61], [3.8, 82, 25, 74, 15, 66, 12]],
    rocks: [[21, 46, 1.7], [27, 39, 1.3], [91, 99, 2.1], [84, 107, 1.6], [111, 91.5, 1.5], [116, 24, 1.7], [93, 24, 1.4], [119, 50, 1.5]],
    caves: [[2.6, 9.5, 35, 9.3, 32, 10.5, 28, 11.5, 25.5]],
    lakes: { overgrown_ruins: [[30, 45, 0.8]], whisper_woods: [[111, 16, 1.0], [96, 32, 0.7]] },
    home: { t: [30, 106], ship: [17, 8.4], hub: [-7.5, -8, 0.5], kart: [-9.5, 6.2, 1.2], npc: [[-4.6, -3.4], [8.2, 6.4]], houses: [[6.5, -9.6, 0.72, -0.5], [-13, -1.2, 0.62, 1.4]] },
    t: { overgrown_ruins: [44, 40], scrap_fields: [88, 106], whisper_woods: [121, 48] },
    q: { overgrown_ruins: [[14, 14]], scrap_fields: [[117, 123]] },
    places: [
      ['h_gate', 'overgrown_ruins', 'shrine', 33, 57, 'The Listening Stone', 'A humming stone, older than the colony. Someone still leaves flowers here.'],
      ['h_nest', 'overgrown_ruins', 'cache', 40, 12, 'The Watcher\'s Shelf', 'From here you can see every path into Haven. So could whoever hid this.', { gold: 90, potion: 1 }],
      ['h_hall', 'overgrown_ruins', 'log', 17, 48, 'A Digger\'s Recorder', '"Day nine. The core sang again last night. The others say they heard nothing. I have packed my things."'],
      ['h_view', 'scrap_fields', 'vista', 56, 87, 'Halfway Rock', 'The valley opens below you: colony, ruins, and the smoke of the Scrap Fields.'],
      ['h_yard', 'scrap_fields', 'log', 112, 90, 'Foreman\'s Cabin', '"If the big one starts moving on its own again, do not run. It tracks running."'],
      ['h_stash', 'scrap_fields', 'cache', 84, 131, 'The Scrapper\'s Stash', 'Behind the last heap, exactly where a scrapper would think nobody looks.', { gold: 70, weapon: 'energy_blade' }],
      ['h_camp', 'whisper_woods', 'rest', 94, 57, 'The Ranger\'s Fire', 'Still warm. The ranger left you dry wood and good advice: walk, and the wolves will not hear you.'],
      ['h_pool', 'whisper_woods', 'shrine', 119, 14, 'The Pool of Voices', 'The wood goes quiet around the water. For a moment you are not alone.'],
      ['h_hide', 'whisper_woods', 'cache', 65, 11, 'The Poacher\'s Hide', 'A good hiding place. The poacher will not be coming back for it.', { gold: 110, potion: 2 }],
    ],
    packs: [
      ['overgrown_ruins', 'sentry', 31, 62, ['scrap_drone']], ['overgrown_ruins', 'patrol', 18, 40, ['scrap_bot', 'scrap_bot'], 27, 45], ['overgrown_ruins', 'ambush', 44, 33, ['scrap_drone', 'bio_slime']], ['overgrown_ruins', 'elite', 16, 20, ['scrap_bot']], ['overgrown_ruins', 'sleep', 47, 27, ['bio_slime', 'bio_slime']],
      ['scrap_fields', 'patrol', 76, 104, ['scrap_bot', 'scrap_drone'], 86, 100], ['scrap_fields', 'sleep', 93, 108, ['scrap_bot', 'scrap_bot']], ['scrap_fields', 'elite', 110, 97, ['syndicate_thug']], ['scrap_fields', 'sentry', 84, 126, ['scrap_drone', 'scrap_drone']],
      ['whisper_woods', 'patrol', 88, 32, ['cyber_wolf', 'cyber_wolf'], 74, 32], ['whisper_woods', 'sentry', 110, 23, ['syndicate_gunner']], ['whisper_woods', 'ambush', 124, 34, ['syndicate_thug', 'syndicate_gunner']], ['whisper_woods', 'elite', 118, 60, ['cyber_wolf']], ['whisper_woods', 'sleep', 71, 14, ['syndicate_thug']],
    ],
  },
  glacius: {
    style: { glacius_base: ['cliff', 6.5], snow_peaks: ['cliff', 8], cryo_lab: ['cliff', 7], frozen_lake: ['bank', 3] },
    rooms: [[106, 108, 14, 0], [120, 119, 7.5, 0], [106, 44, 11, 0], [122, 18, 9, 0], [84, 22, 7.5, 1.8], [126, 70, 5, 2.4], [50, 112, 8.5, 2.4], [22, 122, 8.5, 5.2], [22, 92, 8, 2.8], [52, 88, 5.5, 3.4],
      [34, 32, 21, 0], [60, 58, 5, 1.6], [8, 62, 5, 1.2]],
    paths: [[5.2, 104, 96, 110, 87, 102, 78, 110, 68, 104, 56, 106, 44], [4.4, 110, 68, 119, 74, 126, 70], [5, 112, 38, 124, 32, 122, 18], [5, 100, 38, 90, 34, 84, 22], [4.4, 84, 22, 98, 14, 110, 20, 122, 18],
      [5.2, 94, 110, 83, 116, 74, 107, 63, 115, 50, 112], [5, 50, 112, 40, 121, 32, 114, 22, 122], [4.6, 50, 112, 44, 100, 52, 88], [4.8, 22, 122, 12, 110, 24, 102, 22, 92], [4.6, 52, 88, 38, 92, 22, 92], [4.8, 22, 92, 14, 80, 24, 70, 20, 60, 28, 50],
      [5, 54, 28, 64, 32, 73, 24, 84, 22], [4.4, 48, 46, 60, 58], [4, 20, 60, 8, 62]],
    rocks: [[108, 49, 1.8], [102, 41, 1.4], [120, 22, 1.4], [24, 95, 1.5], [49, 109, 1.5], [40, 45, 2.4], [21, 23, 2.2], [47, 20, 1.8]],
    caves: [[2.5, 14, 81, 15, 78, 20, 74, 24, 70, 22, 65], [2.4, 97, 14.5, 101, 15.2, 106, 18]],
    ice: [34, 32, 17],
    home: { t: [106, 106], ship: [14.2, 13], hub: [-6.5, -8.5, 0.4], kart: [9.5, -5.6, -1.2], npc: [[-5.4, 1.6], [-1.6, 8]], houses: [[-11, 1.8, 0.6, 1.5], [4.6, -10.5, 0.62, -0.5], [2, 13.2, 0.55, 3.1]],
      solid: [[97.2, 102.6, 1], [109.4, 104.2, 1], [101.6, 117.4, 1], [106.6, 97.4, 1], [112.2, 118.6, 1], [104.4, 114.7, 0.5], [96.7, 116.6, 0.7], [95.2, 114.9, 0.7], [94.3, 112.8, 0.7], [99.6, 114.6, 0.5], [98, 116.4, 0.5], [115.6, 122.6, 1.5]] },
    t: { snow_peaks: [22, 90], cryo_lab: [106, 46], frozen_lake: [51, 44] },
    q: { cryo_lab: [[122, 17]], frozen_lake: [[[17, 38], [50, 30], [31, 14]], [34, 31]] },
    places: [
      ['g_top', 'snow_peaks', 'vista', 20, 125, 'The Roof of Glacius', 'Above the clouds. The lake looks like an eye from here, and it is looking back.'],
      ['g_hut', 'snow_peaks', 'rest', 53, 87, 'The Climber\'s Shelter', 'Four names are scratched on the wall. Three are crossed out.'],
      ['g_den', 'snow_peaks', 'cache', 17, 95, 'The Yeti\'s Larder', 'Boots, a sled, a whole crate of supplies. It keeps what it cannot eat.', { gold: 160, potion: 1 }],
      ['g_core', 'cryo_lab', 'log', 101, 48, 'Lab Terminal Seven', '"The thing under the lake is not frozen. It is waiting. I asked for a transfer."'],
      ['g_serv', 'cryo_lab', 'cache', 83, 19, 'Cold Storage', 'Row after row of empty pods, and one that is not.', { gold: 140, weapon: 'frost_carbine' }],
      ['g_ledge', 'cryo_lab', 'shrine', 127, 69, 'The Frozen Hymn', 'Wind plays the ice like pipes. Stand still and it becomes a tune.'],
      ['g_isle', 'frozen_lake', 'shrine', 61, 59, 'The Keeper\'s Lamp', 'A lamp that has burned for nine thousand years. Your hands stop shaking. The glass is the same as in the lights of the Lumen.'],
      ['g_boat', 'frozen_lake', 'log', 38, 47, 'The Ice Boat', '"We saw a light under us, moving. Then we saw that it was following the boat."'],
      ['g_cave', 'frozen_lake', 'cache', 7, 62, 'Smuggler\'s Grotto', 'Syndicate seals, all broken. Somebody was robbing the robbers.', { gold: 200, potion: 2 }],
    ],
    packs: [
      ['snow_peaks', 'patrol', 62, 113, ['frost_wolf', 'frost_wolf'], 75, 108], ['snow_peaks', 'sleep', 20, 95, ['yeti']], ['snow_peaks', 'ambush', 36, 117, ['frost_wolf', 'frost_wolf']], ['snow_peaks', 'elite', 44, 101, ['yeti']],
      ['cryo_lab', 'sentry', 108, 70, ['cryo_trooper']], ['cryo_lab', 'patrol', 102, 46, ['cryo_trooper', 'sentry_bot'], 110, 40], ['cryo_lab', 'ambush', 88, 31, ['syndicate_gunner', 'cryo_trooper']], ['cryo_lab', 'elite', 85, 25, ['sentry_bot']],
      ['frozen_lake', 'patrol', 22, 44, ['frost_wolf', 'frost_wolf'], 40, 50], ['frozen_lake', 'sentry', 64, 31, ['cryo_trooper']], ['frozen_lake', 'elite', 30, 18, ['yeti']],
    ],
  },
  verdant: {
    style: { verdant_camp: ['bank', 2.4], deep_jungle: ['bank', 3], murky_swamp: ['bank', 1.6], spore_grove: ['cliff', 5] },
    rooms: [[28, 30, 14.5, 0], [44, 16, 7.5, 1.4], [88, 24, 8, 0], [112, 16, 7.5, 2.2], [120, 44, 9, 0], [96, 52, 7, 1.4], [26, 92, 10, 0], [52, 104, 9, 0], [20, 124, 8, 0], [48, 84, 6.5, 0.8], [47, 129, 5.5, 1.6], [92, 104, 8.5, 0], [116, 117, 15.5, 0], [124, 86, 5.5, 2.4]],
    paths: [[4.6, 42, 30, 54, 22, 66, 31, 78, 22, 88, 24], [4.6, 88, 24, 100, 25, 112, 16], [4.6, 112, 16, 125, 26, 120, 44], [4.4, 120, 44, 108, 45, 96, 52], [4.4, 96, 52, 84, 42, 88, 24], [4.8, 24, 44, 35, 56, 22, 67, 28, 80, 26, 92],
      [4.8, 26, 92, 38, 101, 52, 104], [4.6, 26, 92, 12, 106, 20, 124], [4.4, 26, 92, 37, 82, 48, 84], [4.2, 52, 104, 57, 118, 47, 129], [4.2, 20, 124, 34, 131, 47, 129], [4.8, 52, 104, 65, 111, 75, 99, 84, 106, 92, 104], [5, 92, 104, 101, 111, 108, 114], [4.4, 120, 44, 127, 58, 113, 68, 119, 78, 124, 86, 117, 96, 116, 106], [4.2, 48, 84, 62, 74, 58, 60, 70, 50, 84, 42]],
    rocks: [[90, 28, 1.4], [121, 40, 1.6], [28, 96, 1.4], [94, 100, 1.5]],
    lakes: { murky_swamp: [[54, 107, 1.1], [22, 88, 0.8], [18, 127, 0.8]], deep_jungle: [[123, 47, 0.9]] },
    home: { t: [28, 30], ship: [16, -14], hub: [-6, -9, 0.4], kart: [9.6, 5, -1.1], npc: [[-5, 3], [4.5, 7.4]], houses: [[-11.5, 0.5, 0.62, 1.5], [-6, 10.4, 0.58, 2.6], [7, -9.8, 0.55, -0.5]] },
    t: { deep_jungle: [96, 53], murky_swamp: [30, 90], spore_grove: [92, 106] },
    q: { murky_swamp: [[[20, 122], [50, 101], [49, 83]]], spore_grove: [[117, 119]] },
    places: [
      ['v_spear', 'deep_jungle', 'shrine', 66, 29.4, 'The Spear in the Stump', 'Grown into the wood for longer than the tribe has had a name. No hunter can pull it. It is a pipe with a sharpened blade. It fits your hand.'],
      ['v_tree', 'deep_jungle', 'vista', 113, 14, 'The Hunter\'s Perch', 'The canopy moves like a sea. Something large swims under it.'],
      ['v_idol', 'deep_jungle', 'shrine', 122, 40, 'The Sleeping Idol', 'It has your face, or it did, before the moss.'],
      ['v_drop', 'deep_jungle', 'cache', 85, 41, 'The Lost Supply Drop', 'The parachute is still in the tree. So is the pilot\'s hat.', { gold: 220, potion: 1 }],
      ['v_hut', 'murky_swamp', 'rest', 47, 130, 'The Stilt House', 'Dry boards at last. The owner has gone to look for the owner before.'],
      ['v_pump', 'murky_swamp', 'log', 45, 81, 'A Syndicate Ledger', '"Water: poisoned. Village: quiet. Bonus: approved."'],
      ['v_ring', 'spore_grove', 'shrine', 125, 85, 'The Quiet Ring', 'Nothing grows inside the ring, and nothing hurts there either.'],
      ['v_sac', 'spore_grove', 'cache', 95, 99, 'The Collector\'s Case', 'Pressed flowers, a lens, and a purse. The last label reads: "breathing".', { gold: 260, potion: 1 }],
      ['v_wing', 'deep_jungle', 'log', 126, 60, 'The Pilot\'s Last Page', '"Hung in the tree two days. The cat waited under me the whole time. On the third day it slept, and so I am writing this from the ground."'],
      ['v_raft', 'murky_swamp', 'cache', 34, 130, 'The Sunken Raft', 'Tied to nothing, going nowhere, and still locked.', { gold: 240, potion: 1 }],
      ['v_moth', 'spore_grove', 'log', 76, 100, 'A Child\'s Drawing', 'Six people under a big yellow flower. Somebody has carefully crossed out the flower.'],
    ],
    packs: [
      // The hunters' trail: something stalks it, something else has made a nest across it.
      ['deep_jungle', 'patrol', 78, 24, ['panther'], 88, 27], ['deep_jungle', 'sleep', 91, 21, ['hive_drone', 'hive_drone']], ['deep_jungle', 'sentry', 107, 19, ['lizardman']], ['deep_jungle', 'ambush', 124, 28, ['panther', 'panther']], ['deep_jungle', 'elite', 118, 47, ['lizardman']], ['deep_jungle', 'patrol', 98, 50, ['hive_drone', 'hive_drone'], 108, 45],
      // The swamp road: watchers at each pump, slimes asleep in the reeds.
      ['murky_swamp', 'sentry', 25, 80, ['lizardman']], ['murky_swamp', 'sleep', 31, 96, ['bio_slime', 'bio_slime']], ['murky_swamp', 'patrol', 42, 102, ['lizardman', 'hive_drone'], 54, 105], ['murky_swamp', 'ambush', 14, 108, ['bio_slime', 'lizardman']], ['murky_swamp', 'elite', 21, 126, ['lizardman']], ['murky_swamp', 'sentry', 50, 86, ['hive_drone', 'hive_drone']],
      // The grove: sporelings pretend to be mushrooms until you are among them.
      ['spore_grove', 'ambush', 76, 104, ['sporeling', 'sporeling']], ['spore_grove', 'patrol', 90, 108, ['hive_drone', 'hive_drone'], 97, 101], ['spore_grove', 'elite', 123, 88, ['sporeling']], ['spore_grove', 'sleep', 118, 76, ['panther', 'panther']],
    ],
  },
  kesh: {
    style: { kesh_bazaar: ['cliff', 5], dune_sea: ['dune', 5], sun_temple: ['cliff', 10], syndicate_den: ['cliff', 7] },
    rooms: [[28, 106, 15, 0], [46, 120, 7.5, 0], [106, 106, 25, 0], [24, 46, 10, 0], [31, 18, 16, 0], [96, 28, 9, 0], [120, 23, 14.5, 0], [84, 51, 7, 1.8], [113, 53, 6.5, 2.4], [60, 128, 5, 1.8], [8, 66, 4.6, 0]],
    paths: [[5, 42, 104, 56, 111, 70, 103, 84, 106], [4.2, 40, 116, 46, 120, 60, 128, 72, 120, 84, 115], [4, 28, 92, 20, 81, 31, 71, 21, 60, 24, 46], [5.4, 24, 38, 28, 28], [4.6, 34, 46, 46, 41, 58, 50, 71, 44, 84, 51], [4.8, 84, 51, 82, 38, 96, 28], [5, 104, 27, 112, 25], [4.8, 96, 28, 104, 42, 113, 53], [4.8, 113, 53, 121, 65, 108, 74, 106, 84], [3.8, 21, 60, 8, 66]],
    rocks: [[96, 96, 3.2], [116, 102, 3.6], [104, 118, 3], [22, 50, 1.4], [98, 31, 1.5]],
    home: { t: [28, 106], ship: [18.6, 14], hub: [-7.5, -8, 0.5], kart: [9.5, -4.5, -1], npc: [[-4.6, 3.4], [4, 7]], houses: [[6, -11, 0.62, -0.3], [-12, 2.6, 0.62, 1.5], [-5, 11.4, 0.6, 2.8], [10, 9.4, 0.5, 4]] },
    t: { dune_sea: [98, 108], sun_temple: [24, 48], syndicate_den: [95, 27] },
    q: { dune_sea: [[[90, 92], [124, 96], [110, 125]]], sun_temple: [[27, 31], [32, 17]], syndicate_den: [[121, 23]] },
    places: [
      ['k_bones', 'dune_sea', 'log', 122, 116, 'The Long Skeleton', '"Forty paces from skull to tail. We camped inside it. The sand moved all night."'],
      ['k_oasis', 'dune_sea', 'rest', 61, 128, 'The Last Well', 'Sweet water in the shade. Caravans have carved thanks into every stone.'],
      ['k_dune', 'dune_sea', 'cache', 106, 86, 'The Buried Caravan', 'One wheel above the sand. Below it, everything Zara said was stolen.', { gold: 340, potion: 1 }],
      ['k_side', 'sun_temple', 'cache', 7, 66, 'The Priest\'s Way Out', 'A crack in the canyon wall, worn smooth by generations of quiet exits.', { gold: 300, potion: 2 }],
      ['k_dial', 'sun_temple', 'shrine', 18, 42, 'The Broken Sundial', 'It still tells the time, for a different sun.'],
      ['k_roof', 'syndicate_den', 'vista', 114, 52, 'Smuggler\'s Lookout', 'Den to the north, dunes to the south, and no cover in between.'],
      ['k_note', 'syndicate_den', 'log', 82, 54, 'An Unsent Letter', '"Raxa says one more job. She said that about the last nine."'],
      ['k_glass', 'dune_sea', 'shrine', 128, 104, 'The Glass Hand', 'Lightning struck the sand here and made a hand. It is holding yours before you decide to reach.'],
      ['k_step', 'sun_temple', 'log', 47, 43, 'A Mason\'s Mark', '"I carved nine hundred steps for the Sun. On the last one I carved my daughter. The priests never looked down." Under the daughter, smaller: a boat with wings, and two faces at its window.'],
      ['k_tent', 'syndicate_den', 'rest', 120, 64, 'The Deserter\'s Tent', 'A Syndicate uniform, neatly folded, under a stone. Tea for two.'],
    ],
    packs: [
      // Open sand: you see them from far away, and they see you. Two of them are under it.
      ['dune_sea', 'patrol', 74, 104, ['sand_raider', 'sand_raider'], 86, 108], ['dune_sea', 'ambush', 104, 91, ['sand_scorpion', 'sand_scorpion']], ['dune_sea', 'sleep', 120, 112, ['sand_scorpion']], ['dune_sea', 'sentry', 124, 98, ['sand_raider']], ['dune_sea', 'elite', 108, 121, ['sand_scorpion']], ['dune_sea', 'sleep', 75, 118, ['sand_raider', 'sand_raider']],
      // The canyon to the temple: archers above, guardians that have not moved for an age.
      ['sun_temple', 'sentry', 28, 69, ['skeleton_archer']], ['sun_temple', 'ambush', 22, 58, ['skeleton_archer', 'skeleton_archer']], ['sun_temple', 'sleep', 19, 47, ['ruin_guardian']], ['sun_temple', 'patrol', 29, 45, ['sun_priest', 'sun_priest'], 40, 42], ['sun_temple', 'elite', 56, 48, ['ruin_guardian']],
      // The den's back door and its front door.
      ['syndicate_den', 'patrol', 80, 48, ['syndicate_thug', 'syndicate_gunner'], 85, 44], ['syndicate_den', 'sentry', 83, 38, ['syndicate_gunner']], ['syndicate_den', 'sleep', 98, 24, ['syndicate_brute']], ['syndicate_den', 'ambush', 103, 40, ['syndicate_thug', 'syndicate_thug']], ['syndicate_den', 'elite', 112, 57, ['syndicate_brute']],
    ],
  },
  nocturne: {
    style: { nocturne_refuge: ['bank', 3], grave_fields: ['bank', 2], hollow_woods: ['bank', 3.4], black_citadel: ['cliff', 10] },
    rooms: [[106, 106, 14.5, 0], [121, 119, 7.5, 0], [50, 106, 12, 0], [22, 118, 9, 1.6], [20, 90, 8, 0], [100, 52, 8, 0], [122, 40, 8, 1.8], [96, 22, 9, 0], [26, 26, 17, 0], [57, 24, 7, 1.4], [30, 58, 7, 2], [126, 76, 5, 1.6], [52, 128, 5, 0]],
    paths: [[5, 93, 107, 80, 99, 68, 111, 60, 107], [4.8, 50, 106, 36, 114, 22, 118], [4.8, 22, 118, 11, 104, 20, 90], [4.6, 40, 100, 30, 96, 20, 90], [4.8, 20, 90, 12, 78, 27, 69, 30, 58, 22, 48, 26, 40], [4.8, 107, 93, 118, 81, 104, 68, 100, 52], [4.2, 118, 81, 126, 76], [4.8, 100, 52, 112, 49, 122, 40], [4.8, 122, 40, 118, 25, 106, 28, 96, 22], [4.6, 100, 52, 88, 44, 90, 32, 96, 22], [4.8, 96, 22, 80, 16, 70, 29, 57, 24, 42, 26], [4, 50, 116, 52, 128]],
    rocks: [[53, 102, 1.8], [44, 109, 1.5], [98, 25, 1.6], [101, 49, 1.3]],
    home: { t: [106, 106], ship: [15, 13], hub: [-6.5, -8.5, 0.4], kart: [-10, 5, 1.2], npc: [[-5, 2], [4.6, 6.6]], houses: [[5.5, -10.5, 0.6, -0.4], [-1, 11, 0.55, 3], [11, -3, 0.5, -1.4]] },
    t: { grave_fields: [50, 107], hollow_woods: [100, 53], black_citadel: [57, 25] },
    q: { black_citadel: [[25, 25]] },
    places: [
      ['n_crypt', 'grave_fields', 'cache', 52, 129, 'The Unlocked Crypt', 'Opened from the inside. Nobody took the silver.', { gold: 420, potion: 1 }],
      ['n_name', 'grave_fields', 'log', 23, 121, 'A Fresh Headstone', 'It carries your name. The date is smudged. You feel strangely better for having seen it.'],
      ['n_lamp', 'grave_fields', 'shrine', 18, 87, 'The First Lantern', 'Lit on the night the sun went out, and never since put down. They say it was lit from a light that went over, once, very fast.'],
      ['n_fire', 'hollow_woods', 'rest', 126, 76, 'The Ring of Lanterns', 'The dark stops at the edge of the light, as if at a door.'],
      ['n_tree', 'hollow_woods', 'shrine', 124, 37, 'The Hanging Tree', 'Bells instead of leaves. They ring when nothing passes.'],
      ['n_gate', 'black_citadel', 'log', 60, 21, 'The Doorkeeper\'s Book', '"Visitors tonight: none. Visitors who left: none. Visitors still inside: do not ask me."'],
      ['n_view', 'black_citadel', 'vista', 31, 60, 'The Kneeling Place', 'The Citadel fills the sky. Somebody wore two hollows in this stone.'],
      ['n_coin', 'grave_fields', 'log', 36, 113, 'The Ferryman\'s Tin', 'Two coins for each eye, as is proper. The tin holds eleven hundred.'],
      ['n_sled', 'hollow_woods', 'cache', 89, 42, 'The Runaway Hearse', 'The horses are gone. The box in the back is full of something other than its owner.', { gold: 460, potion: 2 }],
      ['n_ink', 'black_citadel', 'cache', 21, 50, 'The Assassin\'s First Knife', 'A child\'s knife, a purse, a list of one name. The name is Shade.', { gold: 480, potion: 1 }],
    ],
    packs: [
      // The dead lie still until someone runs past them.
      ['grave_fields', 'sentry', 66, 110, ['skeleton_archer']], ['grave_fields', 'sleep', 47, 101, ['husk', 'husk']], ['grave_fields', 'patrol', 55, 110, ['bone_sentinel'], 45, 112], ['grave_fields', 'ambush', 30, 116, ['husk', 'wraith']], ['grave_fields', 'elite', 20, 113, ['bone_sentinel']], ['grave_fields', 'sleep', 13, 101, ['husk', 'husk']], ['grave_fields', 'sentry', 51, 122, ['wraith']],
      // The woods: things that hunt by ear.
      ['hollow_woods', 'patrol', 114, 78, ['werewolf'], 106, 68], ['hollow_woods', 'sleep', 98, 55, ['night_bat', 'night_bat']], ['hollow_woods', 'sentry', 113, 48, ['void_cultist']], ['hollow_woods', 'ambush', 119, 30, ['shadow', 'shadow']], ['hollow_woods', 'elite', 97, 24, ['werewolf']], ['hollow_woods', 'sleep', 90, 36, ['werewolf']],
      // The road of the Citadel is watched from both ends.
      ['black_citadel', 'patrol', 76, 20, ['void_cultist', 'bone_sentinel'], 69, 28], ['black_citadel', 'sentry', 54, 27, ['bone_sentinel']], ['black_citadel', 'elite', 26, 67, ['vampire']], ['black_citadel', 'ambush', 24, 54, ['void_cultist', 'bone_sentinel']],
    ],
  },
  pyra: {
    style: { pyra_base: ['cliff', 5], ember_wastes: ['drop', 7], dragon_spire: ['cliff', 9], void_gate: ['drop', 9] },
    rooms: [[28, 110, 14.5, 0], [46, 122, 7.5, 0], [88, 104, 11, 0], [116, 118, 9.5, 1.4], [119, 90, 8.5, 0], [96, 80, 5.5, 1.6], [28, 52, 10, 0], [14, 30, 8, 1.6], [36, 15, 8, 2.8], [52, 37, 7.5, 0], [108, 27, 17.5, 0], [79, 41, 7, 0], [112, 62, 7, 0]],
    paths: [[5.4, 41, 110, 54, 104, 66, 111, 77, 104], [5, 88, 104, 102, 112, 116, 118], [5, 116, 118, 126, 104, 119, 90], [4.8, 119, 90, 107, 87, 96, 80], [4.6, 96, 80, 86, 90, 88, 104], [5, 28, 96, 37, 84, 25, 73, 28, 60], [4.8, 28, 52, 14, 42, 14, 30], [4.6, 14, 30, 22, 17, 36, 15], [4.6, 36, 15, 48, 22, 52, 37], [4.8, 28, 52, 42, 48, 52, 37], [5, 52, 37, 66, 45, 79, 41, 92, 33], [5, 119, 90, 112, 76, 112, 62, 109, 44]],
    rocks: [[90, 100, 1.7], [30, 56, 1.5], [118, 121, 1.4]],
    home: { t: [28, 110], ship: [18.4, 12], hub: [-7, -8.5, 0.5], kart: [9.6, -5, -1], npc: [[-5, 2.4], [3.6, 7]], houses: [[-12, 1.4, 0.6, 1.5], [4.4, -11, 0.55, -0.3]] },
    t: { ember_wastes: [88, 106], dragon_spire: [29, 50], void_gate: [79, 42] },
    q: { dragon_spire: [[[13, 28], [37, 13], [54, 36]]], void_gate: [[108, 24], [92, 32]] },
    places: [
      ['p_line', 'ember_wastes', 'log', 118, 116, 'The Forgotten Trench', '"Tell Ilse we held. Tell her it was hot. Tell her the coffee was terrible to the end."'],
      ['p_fall', 'ember_wastes', 'cache', 96, 79, 'The Burning Shuttle', 'It has been on fire for a week. The strongbox does not seem to mind.', { gold: 560, potion: 2 }],
      ['p_fire', 'ember_wastes', 'rest', 122, 88, 'The Cold Hearth', 'The one cool place on Pyra. Nobody knows why, and nobody complains.'],
      ['p_egg', 'dragon_spire', 'shrine', 12, 33, 'The Stone Egg', 'Warm to the touch. It turns over in its sleep.'],
      ['p_peak', 'dragon_spire', 'vista', 34, 13, 'The Dragon\'s Chair', 'From here you see the Gate, and the Gate sees you.'],
      ['p_oath', 'void_gate', 'log', 112, 64, 'The Last Admiral Before Voss', '"I came to close it. I listened for one night too many. Do not listen."'],
      ['p_box', 'void_gate', 'cache', 82, 38, 'Syndicate Payroll', 'Nobody lined up to collect it.', { gold: 640, potion: 2 }],
      ['p_mask', 'ember_wastes', 'cache', 106, 88, 'The Diver\'s Locker', 'Heat suits for a crew of six. Five are missing, and nobody has used the ladder up.', { gold: 580, potion: 1 }],
      ['p_song', 'dragon_spire', 'rest', 42, 47, 'The Smith\'s Shade', 'An anvil, a bench, a bucket of cold water. The smith left the bucket for whoever comes next.'],
      ['p_star', 'void_gate', 'shrine', 92, 32, 'The Sixth Pedestal', 'There were five Star Keys. There are six pedestals. ARIA says nothing at all.'],
    ],
    packs: [
      // The front line: machines on the causeways, imps in the cracks.
      ['ember_wastes', 'patrol', 74, 105, ['imp', 'imp'], 66, 109], ['ember_wastes', 'sentry', 91, 107, ['mech_walker']], ['ember_wastes', 'ambush', 103, 111, ['imp', 'imp']], ['ember_wastes', 'elite', 117, 120, ['magma_brute']], ['ember_wastes', 'sleep', 119, 92, ['magma_brute']], ['ember_wastes', 'patrol', 87, 92, ['imp', 'imp'], 92, 84],
      // The spire: dragonlings asleep on warm stone. Let them sleep.
      ['dragon_spire', 'sentry', 32, 79, ['syndicate_brute']], ['dragon_spire', 'sleep', 26, 56, ['dragonling']], ['dragon_spire', 'patrol', 24, 49, ['imp', 'imp'], 34, 51], ['dragon_spire', 'ambush', 17, 24, ['imp', 'imp']], ['dragon_spire', 'elite', 39, 18, ['dragonling']], ['dragon_spire', 'sleep', 50, 33, ['dragonling']],
      // The last road to the Gate.
      ['void_gate', 'patrol', 76, 43, ['syndicate_elite', 'void_cultist'], 84, 38], ['void_gate', 'sentry', 113, 76, ['mech_walker']], ['void_gate', 'elite', 110, 58, ['syndicate_elite']], ['void_gate', 'ambush', 66, 44, ['void_cultist', 'void_cultist']],
    ],
  },
};
