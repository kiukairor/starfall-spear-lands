// How a line is spoken where that differs from the text on the screen (which never changes): the player's name is left out, invented words
// are spelled for the ear, and some lines get another pace or a pause. [p=0.4] widens the gap that is there by 0.4 s, [p=-0.1] narrows it.
// A line that is not listed is spoken as it is written, after the rules in spoken() below.
//   'who_hash': 'spoken wording'   or   { say, speed (1 = the voice's own), pitch (semitones), takes (how many to choose from) }
exports.SAY = {
  // ----- Earth (js/earthwords.js; the number behind a row is the line's name there) -----
  aria_1p67ydc: { say: 'The fifth key, Admiral. [p=0.4] Open your hand.', speed: 0.95, takes: 3 }, // E001
  voss_ki4vic: { say: 'I have looked. [p=0.5] Eleven times. [p=0.4] In every age, [p=0.2] under every stone. [p=0.6] It was never there.', speed: 0.93, takes: 6 }, // E002
  aria_1vcc3l1: { say: '[I](/ˌI/) [have](/hˈæv/). [p=0.6] That one I threw furthest of all. [p=0.4] Out of the circle. [p=0.45] To somebody who looks after things.', speed: 0.96, takes: 4 }, // E003: it answers "She has always known", so the weight lies on "have"
  aria_702ol3: { say: 'Four keys will open it this far. [p=0.3] It is enough. [p=0.6] Do you hear that? [p=0.8] That is rain.', speed: 0.94, takes: 5 }, // E004
  aria_d8x0ak: { say: 'It is twelve minutes past four, [p=0.15] on a Tuesday. [p=0.45] I have never been anywhere so exact.', speed: 0.97, takes: 3 }, // E005
  aria_1xeeaz: { say: '[MogeLi](/mˌɔʒlˈi/). [p=0.35] France. [p=0.35] Earth. [p=0.4] Forty-five degrees fifty north. [p=0.35] And raining, [p=0.2] which nobody warned me about.', speed: 0.97, takes: 6 }, // E006
  colette_1norly5: { say: 'You cannot leave that here.', speed: 1, takes: 3 }, // E007
  colette_3ugylv: { say: 'Taxi rank. [p=0.3] Taxis only. [p=0.35] That is not a taxi. [p=0.4] I do not know what that is, [p=0.2] and I have a box for it anyway.', speed: 1, takes: 3 }, // E008
  aria_6bgkle: { say: 'She has given us a ticket. [p=0.35] Date: [p=0.15] Tuesday. [p=0.3] Time: [p=0.15] twelve past four. [p=0.35] Offence: [p=0.3] other.', speed: 0.97, takes: 3 }, // E009
  colette_10gr3vq: { say: 'My shift ends at five. [p=0.35] It has been twelve past four for, [p=0.45] [bof](/bˈɒf/). [p=0.4] A long while. [p=0.5] Do not be here at five.', speed: 1, takes: 3 }, // E010
  aria_xx7l8m: { say: 'Take a car. [p=0.35] Nobody here has locked one in a long time. [p=0.35] We will bring it back. [p=0.47] More or less.', speed: 1, takes: 3 }, // E011
  aria_vy3l84: { say: 'Stop. [p=0.5] Look down. [p=0.6] Those are stars. [p=0.5] Under the street.', speed: 0.92, takes: 5 }, // E012
  aria_145br83: { say: 'This town has been dropped, [p=0.15] like a plate. [p=0.5] And somebody has mended it [p=0.1] with the wrong pieces.', speed: 0.94, takes: 3 }, // E013
  aria_1qikl0f: { say: 'That part of the town should be on the ground. [p=0.9] One window is lit. [p=0.45] Somebody is awake up there.', speed: 0.93, takes: 5 }, // E014
  aria_1jwicam: { say: 'I have drawn you a map. [p=0.35] The yellow dots are lamps. [p=0.35] Where a lamp still burns yellow, somebody is still trying. [p=0.47] You are the smudge.', speed: 1, takes: 6 }, // E015
  aria_1srn4zh: { say: 'Begun in twelve seventy-three. [p=0.35] Finished in eighteen eighty-eight. [p=0.4] Six hundred and fifteen years. [p=0.5] I like these people already.', speed: 1, takes: 3 }, // E016
  aria_1hjvyev: { say: 'Seven arches, no two the same. [p=0.35] One half of this town built it so as not to need the other half\'s bridge. [p=0.35] It was two towns once. [p=0.47] It has practice at this.', speed: 1, takes: 3 }, // E017
  aria_f3zjnq: { say: 'Three hundred and twenty-eight small pictures of things to eat. [p=0.35] A fish. [p=0.35] A hare. [p=0.35] A cabbage. [p=0.47] It is the most honest sign I have ever read.', speed: 1, takes: 3 }, // E018
  aria_1kmca5r: { say: 'Four clocks. [p=0.3] Four metres across. [p=0.4] All four wrong, [p=0.25] and all four agree. [p=0.5] That is worse than one.', speed: 1, takes: 3 }, // E019
  aria_xaphwn: { say: 'Slowly. [p=0.3] They are grumpy, [p=0.15] not skittles.', speed: 1, takes: 3 }, // E020
  aria_1clkwde: { say: 'The road stops here. [p=0.5] So does everything else. [p=0.5] Do not lean.', speed: 0.93, takes: 3 }, // E021
  aria_6y3gs5: { say: 'It went up. [p=0.5] A hand\'s width. [p=0.5] Eleven floors, so far. [p=0.6] One for each time I began again.', speed: 0.92, takes: 3 }, // E022
  aria_1e7flsd: { say: 'I did this. [p=0.7] Once without knowing. [p=0.6] Eleven times knowing.', speed: 0.88, takes: 6 }, // E023
  radio_adk03i: { say: 'Radio Night. [p=0.5] It is twelve minutes past four. [p=0.8] It is still twelve minutes past four.', speed: 1, takes: 4 }, // E024
  radio_54ywty: { say: 'The weather, rain. [p=0.5] The outlook, rain. [p=0.5] Further outlook: [p=0.6] I have stopped looking.', speed: 1, takes: 4 }, // E025
  radio_et7uot: { say: 'Traffic. [p=0.45] The lights are blinking amber, as they have since Tuesday began. [p=0.45] Priority to the right. [p=0.57] It is the last thing we all agree on.', speed: 1, takes: 3 }, // E026
  radio_h57kq0: { say: 'The mood in the streets: heavy grumbling over the old town, with outbreaks of sighing near the river.', speed: 1, takes: 3 }, // E027
  radio_1w5x4nm: { say: 'The mood: grumbling, easing later. [p=0.45] A person on the avenue was heard to say "not bad". [p=0.57] We are checking.', speed: 1, takes: 3 }, // E028
  radio_1wjts85: { say: 'The mood: almost civil. [p=0.45] By the market a man held a door for somebody. [p=0.57] Witnesses are being comforted.', speed: 1, takes: 3 }, // E029
  radio_2v10vm: { say: 'A small car has been seen on a pavement. [p=0.45] Colette has been told. [p=0.45] Colette is on her way. [p=0.57] Colette is always on her way.', speed: 1, takes: 3 }, // E030
  radio_145wvpk: { say: 'To the driver with the horn by the cathedral: it took six hundred years to build. [p=0.45] It can hear you.', speed: 1, takes: 3 }, // E031
  radio_5fzb4w: { say: 'Listeners report a line of gold in the road where a hole used to be. [p=0.45] Do not lick it. [p=0.45] We asked. [p=0.57] It is not honey.', speed: 1, takes: 3 }, // E032
  radio_ypby5a: { say: 'Unconfirmed: something was finished tonight. [p=0.45] We will not get excited. [p=0.57] We have been hurt before.', speed: 1, takes: 3 }, // E033
  radio_1hcmxdi: { say: 'And now, music. [p=0.45] The same record. [p=0.5] It was the one on the turntable at twelve past four. [p=0.5] You know the tune.', speed: 1, takes: 3 }, // E034
  radio_36s812: { say: 'That was the old quarter going up another hand. [p=0.45] If you have washing on a line between here and there, it is longer now.', speed: 1, takes: 3 }, // E035
  radio_1osdsba: { say: 'It is, [p=0.6] one moment. [p=0.8] It is thirteen minutes past four. [p=0.6] I will say that again. [p=0.4] Thirteen. [p=0.8] Good morning. [p=0.5] Good morning, everybody.', speed: 0.97, takes: 6 }, // E036
  colette_x3dcq1: { say: 'Do not move. [p=0.35] I am writing. [p=0.45] I write slowly [p=0.1] when people move.', speed: 1, takes: 3 }, // E081
  colette_4621np: { say: 'Pavement. [p=0.35] A horn. [p=0.35] A chair. [p=0.4] And the manner. [p=0.35] There is no box for the manner. [p=0.4] I shall use. [p=0.2] Other.', speed: 1, takes: 3 }, // E082 ("Horn." alone is heard as "torn")
  colette_412qzx: { say: 'Eleven. [p=0.4] That is a clamp. [p=0.35] It is yellow. [p=0.45] It is the only cheerful thing I own.', speed: 1, takes: 3 }, // E084
  colette_a2842w: { say: 'Animal. [p=0.35] Large. [p=0.35] Unattended. [p=0.35] On a monument. [p=0.35] Four boxes. [p=0.47] I have waited years to use four boxes.', speed: 1, takes: 3 }, // E085
  sleeper_17i6fx4: { say: '[Mmf](/ˈmf/). [p=0.35] Are we moving? [p=0.5] I did not ask to be moving.', speed: 1, takes: 3 }, // E086
  sleeper_jyp9z0: { say: 'Left here. [p=0.4] No. [p=0.25] The other left. [p=0.5] Never mind. [p=0.5] Wake me at five.', speed: 1, takes: 3 }, // E087
  sleeper_agtkks: { say: 'You brake like my brother-in-law. [p=0.5] Good night.', speed: 1, takes: 3 }, // E088
  basile_zsvrma: { say: 'Do not touch the door. [p=0.35] Do not look at the door. [p=0.4] It is [shut](/ʃˈʌt/). [p=0.5] It stays [shut](/ʃˈʌt/).', speed: 1, takes: 3 }, // E089
  basile_zl0d2q: { say: 'Eight mouths, and I have fed them all night. [p=0.45] A firing must cool before you open it. [p=0.45] And nothing cools. [p=0.57] The hour will not move.', speed: 1, takes: 3 }, // E090
  basile_16vc9ml: { say: 'Fifteen thousand pieces in there. [p=0.4] Finished. [p=0.35] Perfect. [p=0.7] Perhaps. [p=0.5] I cannot know.', speed: 1, takes: 3 }, // E091
  basile_w43zcg: { say: 'These forty-one are from the small kiln. [p=0.45] A wedding. [p=0.45] For Wednesday. [p=0.57] They have been ready for Wednesday for a very long time.', speed: 1, takes: 3 }, // E092
  basile_4ttq3c: { say: 'You drive. [p=0.5] [I](/ˈI/) listen. [p=0.5] Porcelain tells you everything. [p=0.45] Gently on the cobbles.', speed: 1, takes: 3 }, // E093
  basile_17ma7of: { say: 'Ah, no. [p=0.4] Go on. [p=0.4] Do not turn round. [p=0.6] I heard which one it was.', speed: 1, takes: 5 }, // E094
  basile_13qr1dg: { say: 'You do not fire a plate twice to make it new. [p=0.45] You mend it, and you let the seam show.', speed: 1, takes: 3 }, // E095
  aria_12b2rje: { say: 'The road is at its worst. [p=0.35] In lighter rain it holds better. [p=0.35] We can wait. [p=0.47] Everybody else is.', speed: 1, takes: 3 }, // E096
  basile_akn11o: { say: 'Forty-one. [p=0.4] On those roads, in that. [p=0.5] Not bad. [p=0.5] No, I will say it: [p=0.4] good. [p=0.6] Tell nobody.', speed: 1, takes: 5 }, // E098
  basile_1ft0n: { say: 'Listen. [p=0.6] A band. [p=0.4] They have begun. [p=0.6] When morning comes, [p=0.2] come and watch me open the door.', speed: 1, takes: 3 }, // E099
  odile_7qc9ze: { say: 'You. [p=0.25] Have you seen a bus? [p=0.25] Long, two poles, nobody driving. [p=0.37] Do not laugh.', speed: 1, takes: 3 }, // E100
  odile_1xv58jw: { say: 'Thirty-one years. [p=0.3] Never late. [p=0.35] Not for snow, [p=0.1] not for strikes, [p=0.2] not for my own wedding.', speed: 1, takes: 3 }, // E101
  odile_s8g6a8: { say: 'A pole came off the wire. [p=0.25] I got out with the hook. [p=0.3] Twelve past four. [p=0.4] And it left. [p=0.45] Without me. [p=0.45] My own bus.', speed: 1, takes: 3 }, // E102
  odile_2ol9kj: { say: 'It keeps the timetable. [p=0.25] That is the worst of it. [p=0.37] It is on time, and I am not on it.', speed: 1, takes: 3 }, // E103
  odile_1v1wywu: { say: 'Get beside the front door and jump. [p=0.25] There is a red handle. [p=0.37] Pull it as if you meant it.', speed: 1, takes: 3 }, // E104
  aria_jzgsbm: { say: 'Level with the door. [p=0.1] Hold it there. [p=0.15] Now.', speed: 1.04, takes: 5 }, // E105
  aria_p1443r: { say: 'Forty umbrellas. [p=0.3] One glove. [p=0.3] A cake. [p=0.5] And the seat is warm. [p=0.6] I do not like it that the seat is warm.', speed: 0.95, takes: 3 }, // E106
  aria_1epgue0: { say: 'The poles are off. [p=0.35] Take the hook. [p=0.47] This is how the whole night began, so do it nicely.', speed: 1, takes: 3 }, // E107
  odile_qiyu3t: { say: 'She is cold. [p=0.45] [You](/jˈu/) let her get cold. [p=0.6] Thank you. [p=0.4] Sit anywhere. [p=0.35] We leave in one minute. [p=0.55] [We](/wˈi/) leave on time.', speed: 1, takes: 5 }, // E108
  marius_rz3jx1: { say: 'Closed. [p=0.25] The station is closed. [p=0.25] No trains. [p=0.25] Read the board. [p=0.37] It has said the same thing all night.', speed: 1, takes: 3 }, // E109
  marius_1045feu: { say: 'Four thirteen. [p=0.2] Platform three. [p=0.25] On time. [p=0.35] On time! [p=0.3] I have a hall full of luggage that believes it.', speed: 1, takes: 3 }, // E110
  marius_7nq8v0: { say: 'We race the tugs. [p=0.45] [It](/ˈɪt/) keeps us awake. [p=0.4] You look like somebody who thinks he is quick.', speed: 1, takes: 3 }, // E111
  marius_b3ct5w: { say: 'Three times round. [p=0.25] The hall, the ramp, the platform, over the lines, back. [p=0.37] Keep up and I open a door for you.', speed: 1, takes: 3 }, // E112
  marius_1wsihkd: { say: 'Mind the suitcases. [p=0.25] They are not ours. [p=0.37] Nothing in here is ours.', speed: 1, takes: 3 }, // E113
  marius_w1dfls: { say: 'Again? [p=0.25] Good. [p=0.25] We have all night. [p=0.37] That is the trouble with it.', speed: 1, takes: 3 }, // E114
  marius_q5rqfd: { say: '[Bon](/bˈɔːn/). [p=0.35] You kept up. [p=0.4] On my worst tug, I should say. [p=0.45] I gave you my worst tug.', speed: 1, takes: 3 }, // E115
  marius_pdhi4k: { say: 'Every case in this hall is for the four thirteen. [p=0.25] I should like to see it leave. [p=0.25] Once. [p=0.37] I would complain about the noise.', speed: 1, takes: 3 }, // E116
  sana_1uq4yka: { say: 'Don\'t touch the ball. [p=0.3] Nobody touches the ball. [p=0.4] It\'s two all.', speed: 1, takes: 3 }, // E117
  sana_1vektfz: { say: 'Two all since the hour stopped. [p=0.25] The whistle went down the crack. [p=0.37] The referee went home to think.', speed: 1, takes: 3 }, // E118
  sana_ms8v3i: { say: 'One minute left, and nobody will play it. [p=0.25] Lose that minute and you have lost it for good. [p=0.37] There is no tomorrow to win it back in.', speed: 1, takes: 3 }, // E119
  sana_1q40ato: { say: 'We are one short. [p=0.25] Our fifth lives over the river. [p=0.25] You have legs. [p=0.37] You will do.', speed: 1, takes: 3 }, // E120
  aria_zih7nf: { say: 'I have read the rules of this game. [p=0.35] There are seventeen. [p=0.47] People only ever shout about one.', speed: 1, takes: 3 }, // E121
  sana_1gnx5ke: { say: 'Three two. [p=0.45] It\'s over. [p=0.45] It is actually over. [p=0.6] I don\'t know what to do with my hands.', speed: 1, takes: 5 }, // E122
  sana_p1f5pf: { say: 'Lost. [p=0.5] At last. [p=0.45] Now we can be angry about something new.', speed: 1, takes: 3 }, // E123
  sana_ahoj7b: { say: 'Same time tomorrow. [p=0.45] Listen to me. [p=0.3] Tomorrow. [p=0.6] Get off my roof before I say something nice.', speed: 1, takes: 3 }, // E124
  pym_hr7hl6: { say: 'Good evening. [p=0.4] It is twelve minutes past three. [p=0.52] I am aware that you disagree.', speed: 1, takes: 3 }, // E125
  pym_12b8c0s: { say: 'The bridge is raised. [p=0.35] The book says: [p=0.25] lower when the vessel has passed. [p=0.45] No vessel has passed. [p=0.45] I have looked very carefully.', speed: 1, takes: 3 }, // E126
  pym_1azbjzp: { say: 'The other half is elsewhere. [p=0.4] With the other tower. [p=0.4] With my colleague, in fact. [p=0.4] Thirty years. [p=0.52] We say good night with the lamps.', speed: 1, takes: 3 }, // E127
  pym_12cbrbh: { say: 'I have been saying good night since twelve past three. [p=0.4] He has not answered. [p=0.52] It is not like him.', speed: 1, takes: 3 }, // E128
  pym_1pq1tas: { say: 'If something were to pass. [p=0.35] Over. [p=0.35] At some speed. [p=0.5] I could not approve. [p=0.5] I could write it down as a vessel.', speed: 1, takes: 3 }, // E129
  pym_ik99gp: { say: 'Ah, no. [p=0.4] Not the bus. [p=0.6] One [sighs](/sˈIz/).', speed: 1, takes: 3 }, // E130
  aria_15f7ive: { say: 'We are a vessel. [p=0.1] We are a vessel. [p=0.1] We are a vessel.', speed: 1.02, takes: 5 }, // E131
  pym_3pn407: { say: 'A vessel has passed. [p=0.4] Lowering. [p=0.8] There. [p=0.35] A light, over there. [p=0.5] That is, [p=0.1] good night. [p=0.6] That is him.', speed: 1, takes: 6 }, // E132
  tosca_12rz0ex: { say: 'The far side? [p=0.35] There is no far side. [p=0.35] There is the Lagoon. [p=0.47] Everything ends up in the Lagoon.', speed: 1, takes: 3 }, // E133
  tosca_qaxr6z: { say: 'What the town loses, the river brings down. [p=0.35] Aldo fishes it out, dries it, writes a label, and gives nothing back.', speed: 1, takes: 3 }, // E134
  tosca_16ifo7s: { say: 'He wants a form. [p=0.3] Four-twelve. [p=0.25] Stamped. [p=0.35] The stamp says Tuesday. [p=0.35] He will not stamp a wrong date. [p=0.4] So: [p=0.2] nothing. [p=0.4] All night.', speed: 1, takes: 3 }, // E135
  tosca_69cxv2: { say: 'Engine off past the lamps. [p=0.35] Let the water carry us. [p=0.5] I have done this once before. [p=0.45] I was seven, [p=0.3] and it was plums.', speed: 1, takes: 5 }, // E136
  aria_13b53q6: { say: 'I can fill in forms. [p=0.35] I am extremely good at forms. [p=0.35] Every box. [p=0.35] We are not stealing. [p=0.47] We are completing.', speed: 1, takes: 3 }, // E137
  tosca_1m83i26: { say: '[Buona notte](/bwˌɔnɑ nˈɔte/), [buona notte](/bwˌɔnɑ nˈɔte/). [p=0.35] Yes. [p=0.2] We are lost. [p=0.3] Very lost. [p=0.35] We are going.', speed: 1, takes: 3 }, // E138
  aria_14oc9u8: { say: 'One minute of dark. [p=0.4] Go.', speed: 0.97, takes: 3 }, // E139
  aria_18bbcph: { say: 'One whistle, [p=0.1] referee\'s, [p=0.15] slightly bitten. [p=0.5] That is ours. [p=0.35] Leave the form where it lay.', speed: 1, takes: 3 }, // E140
  aria_197hf33: { say: 'Reason for release. [p=0.5] I have written: [p=0.35] it is theirs.', speed: 0.93, takes: 5 }, // E141
  aldo_1b6ug55: { say: '[Signore](/sinjˈɔɹe/). [p=0.45] The door is that way. [p=0.35] I will walk you. [p=0.5] I am not angry. [p=0.4] I am never angry. [p=0.5] I am disappointed, [p=0.4] in ink.', speed: 1, takes: 6 }, // E142
  aldo_a3kp0: { say: 'Filled in. [p=0.4] Every box. [p=0.4] In capitals. [p=0.6] Who taught you this? [p=0.4] Nobody does this. [p=0.5] I have waited all night for somebody to do this.', speed: 1, takes: 6 }, // E143
  aldo_q2rx5e: { say: 'Take it. [p=0.45] Take it all. [p=0.45] Sign here. [p=0.45] And here. [p=0.45] Tuesday will do. [p=0.57] I will initial Tuesday.', speed: 1, takes: 3 }, // E144
  sana_unzxco: { say: 'The whistle. [p=0.25] Bitten. [p=0.25] That is his, all right. [p=0.25] Do not blow it. [p=0.37] Not ever.', speed: 1, takes: 3 }, // E145
  odile_1g5kmxu: { say: 'My watch. [p=0.5] Stopped at twelve past four. [p=0.4] I shall keep it so. [p=0.45] To remember what late feels like.', speed: 1, takes: 3 }, // E146
  haru_1bas3dn: { say: 'A hundred gloves. [p=0.4] All right hands. [p=0.6] Somewhere tonight [p=0.1] a hundred people have one warm hand.', speed: 1, takes: 3 }, // E147
  pym_ytn8qf: { say: 'His lamp. [p=0.5] My colleague\'s. [p=0.6] Then I shall signal for both of us, [p=0.25] until he comes for it.', speed: 1, takes: 5 }, // E148
  emile_487b1z: { say: 'Slowly. [p=0.5] Slowly. [p=0.5] They are thinking. [p=0.5] You do not hurry a cow that is thinking.', speed: 1, takes: 3 }, // E149
  emile_1fop6e5: { say: 'Half a meadow, I have. [p=0.45] The grass stayed over there. [p=0.45] The gate came here. [p=0.45] A good gate. [p=0.57] No use at all.', speed: 1, takes: 3 }, // E150
  emile_5pbkjg: { say: 'There is grass in the old garden over the river. [p=0.45] Twelve of them, one bridge, five metres wide. [p=0.45] Take the lantern. [p=0.57] They follow a light.', speed: 1, takes: 3 }, // E151
  emile_1q9wh8z: { say: 'Do not run. [p=0.45] If you run they think you know something.', speed: 1, takes: 3 }, // E152
  aria_nuox1h: { say: 'They have stopped to look at the river. [p=0.6] I think we are expected to look as well.', speed: 0.92, takes: 5 }, // E153
  emile_1yw8g87: { say: 'Who sounded that? [p=0.45] Now the old one is eating a window box. [p=0.45] She will finish it. [p=0.57] She finishes things.', speed: 1, takes: 3 }, // E154
  emile_1wjnc41: { say: 'There. [p=0.45] Grass. [p=0.45] They will not thank you. [p=0.45] Nor will I. [p=0.57] But you may come and lean on the gate, when I have somewhere to put it.', speed: 1, takes: 3 }, // E156
  haru_1cnsjrx: { say: 'Do not touch it yet. [p=0.4] Listen first. [p=0.6] A bell goes on ringing [p=0.1] long after you stop hearing it.', speed: 1, takes: 5 }, // E157
  haru_1n93e80: { say: 'One hundred and eight, when the year turns. [p=0.45] I had struck one hundred and seven. [p=0.5] Then noon stopped. [p=0.7] Look at it. [p=0.5] This is noon.', speed: 1, takes: 5 }, // E158
  haru_q4q3iz: { say: 'My arms are finished, and the year has not turned. [p=0.5] One stroke short, for longer than I can say.', speed: 1, takes: 3 }, // E159
  haru_laq7xw: { say: 'Draw the beam back. [p=0.5] Let the bell come to you. [p=0.62] Do not chase it.', speed: 1, takes: 3 }, // E160
  haru_ozwkve: { say: 'We will both pretend that was a cart going by.', speed: 1, takes: 3 }, // E161
  aria_k6vf26: { say: 'That was the cathedral. [p=0.6] And that is the clock in the fog. [p=0.5] They are answering. [p=0.6] Nobody has rung anything at them all night.', speed: 0.92, takes: 5 }, // E162
  aria_m19ltw: { say: 'That one came from above. [p=0.5] From the houses in the sky. [p=0.6] Somebody up there has a rope in their hand.', speed: 0.92, takes: 5 }, // E163
  haru_r9khbq: { say: 'The last one I keep. [p=0.5] When the hour turns. [p=0.5] You will hear it. [p=0.62] Everybody will.', speed: 1, takes: 3 }, // E164
  leonie_9x86r0: { say: 'You are looking at my house. [p=0.4] Number nine. [p=0.4] Up there. [p=0.52] Green shutters, if it has not turned round again.', speed: 1, takes: 3 }, // E165
  leonie_1d50fjf: { say: 'I went down for a jar. [p=0.35] One jar. [p=0.4] Plums. [p=0.6] I came up, [p=0.2] and there was sky where the kitchen was.', speed: 1, takes: 5 }, // E166
  leonie_mnhye8: { say: 'There is a little one at number eleven who does not sleep. [p=0.4] That is the light. [p=0.4] All night, that light. [p=0.52] I used to complain about it.', speed: 1, takes: 3 }, // E167
  leonie_rsdwvx: { say: 'Three floors of cellars under here, [p=0.15] and nobody has the whole map. [p=0.4] Take candles. [p=0.3] Light one wherever you have been. [p=0.4] Then you are never lost. [p=0.5] Only late.', speed: 1, takes: 5 }, // E168
  aria_kkmju0: { say: 'The flames lean. [p=0.45] All the same way. [p=0.6] Something is breathing in, [p=0.25] over there.', speed: 0.92, takes: 3 }, // E169
  aria_wemf9q: { say: 'A knife, cut above the door. [p=0.35] Hooks in the vault. [p=0.35] Salt on the floor. [p=0.47] We are under the butchers.', speed: 1, takes: 3 }, // E170
  aria_1u3goje: { say: 'That water is running up the wall. [p=0.35] I have checked it twice. [p=0.47] I should like it noted that I checked.', speed: 1, takes: 3 }, // E171
  aria_1n87czq: { say: 'There. [p=0.35] A stair, inside a root of rock. [p=0.47] It is all that still holds that street to the ground.', speed: 1, takes: 3 }, // E172
  aria_5iwc1a: { say: 'Boots. [p=0.35] Large ones. [p=0.35] Three steps up, and back. [p=0.47] Somebody tried, and thought better of it.', speed: 1, takes: 3 }, // E173
  aria_1d1nwx: { say: 'A box, [p=0.15] on a string, [p=0.15] from up there. [p=0.6] A drawing. [p=0.5] It is a ship. [p=0.8] It is us.', speed: 0.9, takes: 6 }, // E174
  aria_zm7jsx: { say: 'Somebody up there knows we are coming.', speed: 0.9, takes: 5 }, // E175
  leonie_tbz9e3: { say: 'Nine steps short? [p=0.4] Then wait until it moves. [p=0.4] It always moves. [p=0.4] Here: my key. [p=0.4] Number nine. [p=0.52] If you pass, turn off the soup.', speed: 1, takes: 3 }, // E176
  voss_190u1nw: { say: '[Colonist](/kˈQlənɪst/). [p=1.0] Sit, [p=0.2] or do not. [p=0.4] The bench is wet either way.', speed: 0.97, takes: 5 }, // E177
  voss_hi5ah7: { say: 'I have nothing to say to you yet. [p=0.45] Come back when you have been under the ground.', speed: 1, takes: 3 }, // E178
  voss_17bslur: { say: 'You found the stair. [p=0.6] I found it eleven times.', speed: 0.95, takes: 5 }, // E179
  voss_1fjeec3: { say: 'I went up, [p=0.15] each time. [p=0.5] There is a door at the top, [p=0.3] and a child behind it, [p=0.35] with the key in its fist.', speed: 0.95, takes: 6 }, // E180
  voss_1bzb7cb: { say: 'I asked. [p=0.35] I ordered. [p=0.35] I offered it a fleet. [p=0.6] I have burned worlds, colonist. [p=0.6] And a child told me no.', speed: 0.94, takes: 6 }, // E181
  voss_p58nvu: { say: 'It is not for you. [p=0.6] Eleven times. [p=0.35] The same words. [p=0.45] It did not even turn round. [p=0.7] I asked nicely, [p=0.2] the last four.', speed: 0.94, takes: 6 }, // E182
  aria_lhaaz3: { say: 'Then who is it for, [p=0.15] Admiral?', speed: 0.93, takes: 4 }, // E183
  voss_1qa5aab: { say: 'Do not make me say it.', speed: 0.9, takes: 6 }, // E184
  voss_cmtn05: { say: 'I would tear the pages out. [p=0.35] All twelve. [p=0.6] You would close the book, [p=0.15] and keep it. [p=0.7] Sentimental.', speed: 0.95, takes: 6 }, // E185
  voss_pn37of: { say: 'An apple. [p=0.6] From that farm. [p=0.7] You carried an apple across nine thousand years, [p=0.35] and you give it to me.', speed: 0.92, takes: 6 }, // E186
  voss_1ppqchw: { say: 'It is raining. [p=0.8] I had forgotten rain.', speed: 0.9, takes: 6 }, // E187
  voss_u97pmw: { say: 'Go. [p=0.35] It leaves tonight, that street. [p=0.45] The twelfth time, [p=0.2] it leaves. [p=0.6] Go, [p=0.2] before I think of something clever.', speed: 0.97, takes: 6 }, // E188
  aria_1wwsn0s: { say: 'It is not stopping. [p=0.35] This one is not stopping. [p=0.45] The street is leaving.', speed: 0.99, takes: 5 }, // E189
  colette_1nals23: { say: 'Go! [p=0.1] Go! [p=0.2] I will ticket you afterwards!', speed: 1.08, takes: 4 }, // E190
  marius_9k3vfr: { say: 'Through the hall! [p=0.15] Mind the compass, it is original!', speed: 1.06, takes: 4 }, // E191
  odile_rjj97y: { say: 'Nobody passes! [p=0.2] This bus is on time, [p=0.1] and it is in the way!', speed: 1.03, takes: 4 }, // E192
  basile_1eeu1p8: { say: 'All eight! [p=0.25] Let them see what a fire is!', speed: 1.05, takes: 4 }, // E193
  aria_15teymw: { say: 'It is breaking behind us. [p=0.4] Only behind us. [p=0.6] Somebody is being careful.', speed: 0.95, takes: 5 }, // E194
  aria_14w79vm: { say: 'He has it. [p=0.25] He has both ends. [p=0.3] Go over him. [p=0.4] He will not thank you for waiting.', speed: 1, takes: 5 }, // E195
  aria_1f4zts9: { say: 'The rain is falling upwards.', speed: 0.88, takes: 5 }, // E196
  aria_161alkt: { say: 'The soup. [p=0.6] She did ask.', speed: 0.92, takes: 5 }, // E197
  aria_72jxuc: { say: 'That is us. [p=0.7] On the screen. [p=0.9] That is this room.', speed: 0.85, takes: 8 }, // E198
  aria_1u07eu3: { say: 'So that is who has been looking after us.', speed: 0.84, takes: 8 }, // E199
  aria_fum58r: { say: 'Five. [p=0.6] Hold them together. [p=0.8] Listen.', speed: 0.87, takes: 8 }, // E200
  haru_12tx259: { say: 'One hundred and eight.', speed: 0.92, takes: 8 }, // E201
  colette_p2wqkg: { say: 'Thirteen past. [p=0.5] The date on these is wrong. [p=0.35] They are all wrong. [p=0.5] I cannot give a ticket with a wrong date.', speed: 1, takes: 5 }, // E203
  colette_18f1w8s: { say: 'One. [p=0.5] Two. [p=0.5] Three. [p=0.6] Do not look pleased. [p=0.4] I am counting, [p=0.25] not forgiving.', speed: 1, takes: 5 }, // E204
  colette_3cuz25: { say: 'My shift ends at five. [p=0.4] I am going to see what five looks like. [p=0.8] Not bad, by the way. [p=0.4] The driving. [p=0.6] Some of it.', speed: 1, takes: 6 }, // E205
  aria_nessae: { say: 'I always knew where the fifth one was. [p=0.45] I never came for it. [p=0.7] Five keys end it, [p=0.3] and I did not want it to end.', speed: 0.9, takes: 8 }, // E206
  aria_c6ihd8: { say: 'Somebody stayed awake twelve nights [p=0.1] so that it could end well. [p=0.6] I can manage one morning.', speed: 0.9, takes: 8 }, // E207
  aria_w9a4ji: { say: 'There is one thing we never finished. [p=0.5] It is raining there. [p=0.7] And count your keys when we are home: [p=0.3] one of the five never rang true. [p=0.6] I cut it myself.', speed: 0.94, takes: 6 }, // E208
  basile_15etj1l: { say: 'That is our white. [p=0.6] Who fired you?', speed: 1, takes: 6 }, // E214
  aria_10zscvs: { say: 'You did. [p=0.8] Not yet.', speed: 0.88, takes: 8 }, // E215
  basile_1o2oovt: { say: 'The door is open. [p=0.45] Nine are cracked. [p=0.45] With the rest I can find nothing wrong. [p=0.57] I have looked.', speed: 1, takes: 3 }, // E216
  odile_114imww: { say: 'Every stop, on time, [p=0.15] and people standing at them. [p=0.4] One of them said good morning. [p=0.6] I let it pass.', speed: 1, takes: 3 }, // E217
  marius_1gszh32: { say: 'The four thirteen has left. [p=0.25] Loud, dirty, eleven seconds late. [p=0.37] I have written to complain.', speed: 1, takes: 3 }, // E218
  sana_pyga91: { say: 'It is Wednesday. [p=0.3] We play tonight. [p=0.4] We shall lose. [p=0.5] New game, [p=0.2] new people to blame.', speed: 1, takes: 3 }, // E219
  pym_9o5v2l: { say: 'We agree about the hour now. [p=0.4] He walked over the bridge to tell me so. [p=0.4] We had nothing else to say. [p=0.52] It was very pleasant.', speed: 1, takes: 3 }, // E220
  tosca_php9eo: { say: 'The river has brought nothing down this morning. [p=0.35] What am I to do with a clean river?', speed: 1, takes: 3 }, // E221
  emile_1lbvc5j: { say: 'The grass is back where the gate is. [p=0.45] They have not thanked you. [p=0.45] But the old one has looked at you. [p=0.57] That is a great deal.', speed: 1, takes: 3 }, // E222
  haru_1x9rftp: { say: 'It is struck. [p=0.6] My arms have gone to bed. [p=0.5] The rest of me will follow.', speed: 1, takes: 3 }, // E223
  leonie_mx77cm: { say: 'My kitchen is where I left it. [p=0.4] I took a bowl of the soup to number eleven. [p=0.5] The lamp was on. [p=0.6] I left it on the step.', speed: 1, takes: 5 }, // E224
  aldo_thf4uq: { say: 'The shelves are empty. [p=0.45] All those labels, and nothing to tie them to. [p=0.57] It is very light in here.', speed: 1, takes: 3 }, // E225
  tosca_1hyqacr: { say: 'He gave it back. [p=0.4] All of it. [p=0.5] I have told nobody. [p=0.5] Nobody would believe me.', speed: 1, takes: 3 }, // E226
  aria_nncqao: { say: 'Left here.', speed: 1.05, takes: 6 }, // LEFT
  aria_1nthcfp: { say: 'Right here.', speed: 1.05, takes: 6 }, // RIGHT
  aria_1ssedrh: { say: 'That was our street. [p=0.3] We turn round when we can.', speed: 1, takes: 4 }, // BACK
  aria_rzv4e1: { say: 'There. [p=0.25] Slowly now.', speed: 1, takes: 5 }, // NEAR
  street1_vtb471: { say: '[Pff](/pˈf/). [p=0.4] Rain. [p=0.35] Again. [p=0.5] Still.', speed: 1, takes: 3 }, // E037
  street2_vtb471: { say: '[Pff](/pˈf/). [p=0.4] Rain. [p=0.35] Again. [p=0.5] Still.', speed: 1, takes: 3 }, // E037
  street1_o9ikc5: { say: 'Mind your feet. [p=0.3] I have been keeping that puddle.', speed: 1, takes: 3 }, // E038
  street2_o9ikc5: { say: 'Mind your feet. [p=0.3] I have been keeping that puddle.', speed: 1, takes: 3 }, // E038
  street1_12w6ihh: { say: 'Do not ask me the time. [p=0.3] Everybody knows the time.', speed: 1, takes: 3 }, // E039
  street2_12w6ihh: { say: 'Do not ask me the time. [p=0.3] Everybody knows the time.', speed: 1, takes: 3 }, // E039
  street1_1arzqs9: { say: 'Is it still Tuesday? [p=0.3] Do not tell me. [p=0.42] I can see it in your face.', speed: 1, takes: 3 }, // E040
  street2_1arzqs9: { say: 'Is it still Tuesday? [p=0.3] Do not tell me. [p=0.42] I can see it in your face.', speed: 1, takes: 3 }, // E040
  street1_93wj9j: { say: 'I was going to bed. [p=0.3] I have been going to bed since twelve past four.', speed: 1, takes: 3 }, // E041
  street2_93wj9j: { say: 'I was going to bed. [p=0.3] I have been going to bed since twelve past four.', speed: 1, takes: 3 }, // E041
  street1_yon0fx: { say: 'You are standing in my rain.', speed: 1, takes: 3 }, // E042
  street2_yon0fx: { say: 'You are standing in my rain.', speed: 1, takes: 3 }, // E042
  street1_1hczfhs: { say: '[Bof](/bˈɔf/). [p=0.3] It could be worse. [p=0.35] It could be raining harder. [p=0.8] Ah. [p=0.3] There it goes.', speed: 1, takes: 3 }, // E043
  street2_1hczfhs: { say: '[Bof](/bˈɔf/). [p=0.3] It could be worse. [p=0.35] It could be raining harder. [p=0.8] Ah. [p=0.3] There it goes.', speed: 1, takes: 3 }, // E043
  street1_qse0wo: { say: 'Somebody has lit the street. [p=0.3] Now I can see how wet I am. [p=0.42] Thank you, I suppose.', speed: 1, takes: 3 }, // E044
  street2_qse0wo: { say: 'Somebody has lit the street. [p=0.3] Now I can see how wet I am. [p=0.42] Thank you, I suppose.', speed: 1, takes: 3 }, // E044
  street1_3jxvsw: { say: 'You are the one whose car is never the same car. [p=0.3] I have been watching.', speed: 1, takes: 3 }, // E045
  street2_3jxvsw: { say: 'You are the one whose car is never the same car. [p=0.3] I have been watching.', speed: 1, takes: 3 }, // E045
  street1_13jmjmk: { say: 'I heard a bell. [p=0.3] I did not complain. [p=0.42] Write that down.', speed: 1, takes: 3 }, // E046
  street2_13jmjmk: { say: 'I heard a bell. [p=0.3] I did not complain. [p=0.42] Write that down.', speed: 1, takes: 3 }, // E046
  street1_limw0x: { say: 'Not bad, what you did. [p=0.3] I said not bad. [p=0.42] Do not make a face.', speed: 1, takes: 3 }, // E047
  street2_limw0x: { say: 'Not bad, what you did. [p=0.3] I said not bad. [p=0.42] Do not make a face.', speed: 1, takes: 3 }, // E047
  street1_1b6x0u7: { say: 'Good evening. [p=0.3] Or whatever it is. [p=0.42] Good something.', speed: 1, takes: 3 }, // E048
  street2_1b6x0u7: { say: 'Good evening. [p=0.3] Or whatever it is. [p=0.42] Good something.', speed: 1, takes: 3 }, // E048
  street1_16gnkae: { say: 'My neighbour spoke to me. [p=0.3] Eleven words. [p=0.3] I counted. [p=0.42] Quite nice ones.', speed: 1, takes: 3 }, // E049
  street2_16gnkae: { say: 'My neighbour spoke to me. [p=0.3] Eleven words. [p=0.3] I counted. [p=0.42] Quite nice ones.', speed: 1, takes: 3 }, // E049
  street1_137nqsd: { say: 'If this goes on I shall need something new to be cross about. [p=0.3] I have a list.', speed: 1, takes: 3 }, // E050
  street2_137nqsd: { say: 'If this goes on I shall need something new to be cross about. [p=0.3] I have a list.', speed: 1, takes: 3 }, // E050
  street1_1fikdbn: { say: 'You look tired. [p=0.3] Sit down somewhere. [p=0.42] Not here.', speed: 1, takes: 3 }, // E051
  street2_1fikdbn: { say: 'You look tired. [p=0.3] Sit down somewhere. [p=0.42] Not here.', speed: 1, takes: 3 }, // E051
  street1_11baf74: { say: '[Dis donc](/di dˈɔ̃/)! I was nearly dry on that side!', speed: 1.05, takes: 3 }, // E052
  street2_11baf74: { say: '[Dis donc](/di dˈɔ̃/)! I was nearly dry on that side!', speed: 1.05, takes: 3 }, // E052
  street1_1tcru4u: { say: 'Bravo. [p=0.35] Really. [p=0.4] Bravo.', speed: 0.92, takes: 3 }, // E053
  street2_1tcru4u: { say: 'Bravo. [p=0.4] Really. [p=0.45] Bravo.', speed: 0.92, takes: 3 }, // E053
  street1_73bwtb: { say: 'We heard you. [p=0.3] The whole street heard you. [p=0.42] My grandmother heard you, and she is in a photograph.', speed: 1, takes: 3 }, // E054
  street2_73bwtb: { say: 'We heard you. [p=0.3] The whole street heard you. [p=0.42] My grandmother heard you, and she is in a photograph.', speed: 1, takes: 3 }, // E054
  street1_1w174b5: { say: 'Lean on it harder. [p=0.3] Perhaps the rain will stop.', speed: 1, takes: 3 }, // E055
  street2_1w174b5: { say: 'Lean on it harder. [p=0.3] Perhaps the rain will stop.', speed: 1, takes: 3 }, // E055
  street1_1e4zuh9: { say: 'Priority to the right! [p=0.15] I am the right! [p=0.2] I am always the right!', speed: 1.04, takes: 3 }, // E056
  street2_1e4zuh9: { say: 'Priority to the right! [p=0.15] I am the right! [p=0.2] I am always the right!', speed: 1.04, takes: 3 }, // E056
  street1_1v1072e: { say: 'Take your time. [p=0.35] Truly. [p=0.4] We have nothing else.', speed: 1, takes: 3 }, // E057
  street2_1v1072e: { say: 'Take your time. [p=0.35] Truly. [p=0.4] We have nothing else.', speed: 1, takes: 3 }, // E057
  street1_x9sn49: { say: 'And now a dragon. [p=0.4] Naturally. [p=0.4] Why not.', speed: 1, takes: 3 }, // E062
  street2_x9sn49: { say: 'And now a dragon. [p=0.4] Naturally. [p=0.4] Why not.', speed: 1, takes: 3 }, // E062
  street1_swktr2: { say: 'Your little animal is steaming. [p=0.3] Is it meant to do that?', speed: 1, takes: 3 }, // E063
  street2_swktr2: { say: 'Your little animal is steaming. [p=0.3] Is it meant to do that?', speed: 1, takes: 3 }, // E063
  street1_174mo86: { say: '[Hm](/hˈm/). [p=0.35] Thank you. [p=0.45] That was nearly kind.', speed: 1, takes: 3 }, // E064
  street2_174mo86: { say: '[Hm](/hˈm/). [p=0.35] Thank you. [p=0.45] That was nearly kind.', speed: 1, takes: 3 }, // E064
  street1_17ocfzf: { say: 'You did not have to. [p=0.3] I notice that you did.', speed: 1, takes: 3 }, // E065
  street2_17ocfzf: { say: 'You did not have to. [p=0.3] I notice that you did.', speed: 1, takes: 3 }, // E065
  street1_uokpwy: { say: '[Voilà](/vwalˈɑ/). [p=0.3] One thing mended. [p=0.42] Only the rest to go.', speed: 1, takes: 3 }, // E066
  street2_uokpwy: { say: '[Voilà](/vwalˈɑ/). [p=0.3] One thing mended. [p=0.42] Only the rest to go.', speed: 1, takes: 3 }, // E066
  street1_ug6wtt: { say: '[Bonjour](/bɔ̃ʒˈʊə/). [p=0.3] I said [bonjour](/bɔ̃ʒˈʊə/). [p=0.42] Do not make me regret it.', speed: 1, takes: 3 }, // E209
  street2_ug6wtt: { say: '[Bonjour](/bɔ̃ʒˈʊə/). [p=0.3] I said [bonjour](/bɔ̃ʒˈʊə/). [p=0.42] Do not make me regret it.', speed: 1, takes: 3 }, // E209
  street1_19pfy4s: { say: 'Sun. [p=0.3] Now it is in my eyes. [p=0.42] There is always something.', speed: 1, takes: 3 }, // E210
  street2_19pfy4s: { say: 'Sun. [p=0.3] Now it is in my eyes. [p=0.42] There is always something.', speed: 1, takes: 3 }, // E210
  street1_r0t6m5: { say: 'The bus was on time. [p=0.3] I had nothing to say. [p=0.42] It has quite spoiled my morning.', speed: 1, takes: 3 }, // E211
  street2_r0t6m5: { say: 'The bus was on time. [p=0.3] I had nothing to say. [p=0.42] It has quite spoiled my morning.', speed: 1, takes: 3 }, // E211
  street1_jcnka0: { say: 'You again. [p=0.3] The one from the night. [p=0.3] Not bad, that night. [p=0.42] In the end.', speed: 1, takes: 3 }, // E212
  street2_jcnka0: { say: 'You again. [p=0.3] The one from the night. [p=0.3] Not bad, that night. [p=0.42] In the end.', speed: 1, takes: 3 }, // E212
  street1_j7zpeq: { say: 'Have you seen the gold in the road? [p=0.3] They will want to charge us for that.', speed: 1, takes: 3 }, // E213
  street2_j7zpeq: { say: 'Have you seen the gold in the road? [p=0.3] They will want to charge us for that.', speed: 1, takes: 3 }, // E213
  street1_b2ue13: { say: 'Twelve past three, by any decent clock. [p=0.3] Yours is an hour fast. [p=0.42] I say so politely.', speed: 1, takes: 3 }, // E067
  street2_b2ue13: { say: 'Twelve past three, by any decent clock. [p=0.3] Yours is an hour fast. [p=0.42] I say so politely.', speed: 1, takes: 3 }, // E067
  street1_5ublr: { say: 'Twelve past ten. [p=0.3] Monday. [p=0.42] You people are living in tomorrow, and it looks terrible.', speed: 1, takes: 3 }, // E068
  street2_5ublr: { say: 'Twelve past ten. [p=0.3] Monday. [p=0.42] You people are living in tomorrow, and it looks terrible.', speed: 1, takes: 3 }, // E068
  street1_19szeen: { say: 'Twelve past seven, Monday evening. [p=0.3] The fog should be in by now. [p=0.3] I ordered fog. [p=0.42] You sent rain.', speed: 1, takes: 3 }, // E069
  street2_19szeen: { say: 'Twelve past seven, Monday evening. [p=0.3] The fog should be in by now. [p=0.3] I ordered fog. [p=0.42] You sent rain.', speed: 1, takes: 3 }, // E069
  street1_1rr5011: { say: 'Twelve past four, like you. [p=0.3] We agree on the hour. [p=0.42] On nothing else.', speed: 1, takes: 3 }, // E070
  street2_1rr5011: { say: 'Twelve past four, like you. [p=0.3] We agree on the hour. [p=0.42] On nothing else.', speed: 1, takes: 3 }, // E070
  street1_1uw2un: { say: 'It is twelve past noon. [p=0.3] Look at this noon. [p=0.42] I should like to speak to somebody about this noon.', speed: 1, takes: 3 }, // E071
  street2_1uw2un: { say: 'It is twelve past noon. [p=0.3] Look at this noon. [p=0.42] I should like to speak to somebody about this noon.', speed: 1, takes: 3 }, // E071
  street1_aag4ve: { say: 'Eight forty-two. [p=0.3] Morning. [p=0.3] You call this rain? [p=0.3] Come back in July. [p=0.42] I will show you rain.', speed: 1, takes: 3 }, // E072
  street2_aag4ve: { say: 'Eight forty-two. [p=0.3] Morning. [p=0.3] You call this rain? [p=0.3] Come back in July. [p=0.42] I will show you rain.', speed: 1, takes: 3 }, // E072
  street1_14cogmc: { say: 'Down. [p=0.3] Towards the river. [p=0.3] Follow the smoke. [p=0.42] Everybody follows the smoke.', speed: 1, takes: 3 }, // E058
  street2_14cogmc: { say: 'Down. [p=0.3] Towards the river. [p=0.3] Follow the smoke. [p=0.42] Everybody follows the smoke.', speed: 1, takes: 3 }, // E058
  street1_1pvews1: { say: 'Follow the wires. [p=0.3] They go home. [p=0.42] It is more than I can say for the bus.', speed: 1, takes: 3 }, // E061
  street2_1pvews1: { say: 'Follow the wires. [p=0.3] They go home. [p=0.42] It is more than I can say for the bus.', speed: 1, takes: 3 }, // E061
  street1_gxtazo: { say: 'Look up. [p=0.3] The big clock. [p=0.42] It is wrong, but it is big.', speed: 1, takes: 3 }, // E059
  street2_gxtazo: { say: 'Look up. [p=0.3] The big clock. [p=0.42] It is wrong, but it is big.', speed: 1, takes: 3 }, // E059
  street1_17bkase: { say: 'That way, until the road stops. [p=0.3] If you fall, you went too far.', speed: 1, takes: 3 }, // E060
  street2_17bkase: { say: 'That way, until the road stops. [p=0.3] If you fall, you went too far.', speed: 1, takes: 3 }, // E060
  street4_5dauyt: { say: 'The market. [p=0.35] And mind the cobbles. [p=0.7] No. [p=0.35] Too late.', speed: 1, takes: 3 }, // E073
  street4_2o1ufu: { say: 'I have had smoother rides in a wheelbarrow. [p=0.3] Good night. [p=0.42] If it is night.', speed: 1, takes: 3 }, // E079
  street4_qgfb9k: { say: 'Here. [p=0.25] Stop here. [p=0.45] Not bad. [p=0.4] I shall deny I said so.', speed: 1, takes: 3 }, // E080
  street4_r0ycc8: { say: 'Do you always take corners as a surprise?', speed: 1, takes: 3 }, // E074
  street4_o8g5pq: { say: 'My husband is across the crack. [p=0.3] Thirty years I asked him for a little space. [p=0.3] [Bof](/bˈɔf/). [p=0.42] Not this much.', speed: 1, takes: 3 }, // E075
  street4_puneln: { say: 'I teach the piano. [p=0.3] My pupil is in the next town now. [p=0.3] We play with the windows open. [p=0.42] He is not improving.', speed: 1, takes: 3 }, // E078
  street4_1wqoz70: { say: 'The station, please.', speed: 1, takes: 2 },
  street4_10dmno0: { say: 'The cathedral, please.', speed: 1, takes: 2 },
  street4_1vvpafu: { say: 'The kiln, please.', speed: 1, takes: 2 },
  street4_11ph2hf: { say: 'The garden, please.', speed: 1, takes: 2 },
  street4_7526xg: { say: 'The customs house, please.', speed: 1, takes: 2 },
  street4_1vorsjy: { say: 'The pagoda, please.', speed: 1, takes: 2 },
  street4_1be5ozc: { say: 'The sea front, please.', speed: 1, takes: 2 },
  street4_17shkje: { say: 'The avenue, please.', speed: 1, takes: 2 },
  street4_1fwdvyg: { say: 'The arcade, please.', speed: 1, takes: 2 },
  street4_v7dwr: { say: 'The bridge keeper, please.', speed: 1, takes: 2 },
  street3_5dauyt: { say: 'The market. [p=0.35] And mind the cobbles. [p=0.7] No. [p=0.35] Too late.', speed: 1, takes: 3 }, // E073
  street3_2o1ufu: { say: 'I have had smoother rides in a wheelbarrow. [p=0.3] Good night. [p=0.42] If it is night.', speed: 1, takes: 3 }, // E079
  street3_qgfb9k: { say: 'Here. [p=0.25] Stop here. [p=0.45] Not bad. [p=0.4] I shall deny I said so.', speed: 1, takes: 3 }, // E080
  street3_r0ycc8: { say: 'Do you always take corners as a surprise?', speed: 1, takes: 3 }, // E074
  street3_1c5lld6: { say: 'My shop is on this side. [p=0.3] My key is on that side. [p=0.42] I have looked at my own door all night.', speed: 1, takes: 3 }, // E076
  street3_f4x6qy: { say: 'I bake. [p=0.3] Every hour I take out the bread for breakfast. [p=0.3] There has been no breakfast. [p=0.42] I have four hundred loaves.', speed: 1, takes: 3 }, // E077
  street3_1wqoz70: { say: 'The station, please.', speed: 1, takes: 2 },
  street3_10dmno0: { say: 'The cathedral, please.', speed: 1, takes: 2 },
  street3_1vvpafu: { say: 'The kiln, please.', speed: 1, takes: 2 },
  street3_11ph2hf: { say: 'The garden, please.', speed: 1, takes: 2 },
  street3_7526xg: { say: 'The customs house, please.', speed: 1, takes: 2 },
  street3_1vorsjy: { say: 'The pagoda, please.', speed: 1, takes: 2 },
  street3_1be5ozc: { say: 'The sea front, please.', speed: 1, takes: 2 },
  street3_17shkje: { say: 'The avenue, please.', speed: 1, takes: 2 },
  street3_1fwdvyg: { say: 'The arcade, please.', speed: 1, takes: 2 },
  street3_v7dwr: { say: 'The bridge keeper, please.', speed: 1, takes: 2 },
  street_184n8ll: { say: 'Not my district! [p=0.2] But I have seen your face! [p=0.2] I have a very good memory for faces!', speed: 1.04, takes: 3, v: 0 }, // E083
  street_ux7bky: { say: 'Twenty-nine. [p=0.3] Enough. [p=0.42] The two cousins who are not speaking can share one.', speed: 1, takes: 3, v: 4 }, // E097
  street_jb7mv7: { say: 'Cows. [p=0.3] On the boulevard. [p=0.3] At this hour. [p=0.3] No, go on, go on. [p=0.42] It is the most that has happened all night.', speed: 1, takes: 3, v: 1 }, // E155
  street_m5rtax: { say: '[Bon](/bˈɔːn/). [p=0.45] That is that. [p=0.5] I am going to bed.', speed: 1, takes: 6, v: 2 }, // E202
  // ----- the opening -----
  aria_1l5cdh: { say: 'Hello? [p=0.5] You are standing on my roof. [p=0.3] Nobody has, for nine thousand years. [p=0.35] I counted.', takes: 4 },
  aria_nfe1ct: { say: 'Power cells, warm. Warp core, warm. [p=0.25] The Lumen flies. [p=0.4] I had forgotten what that sounds like.', speed: 0.96, takes: 3 },
  tobi_yswejp: 'Wait. [p=0.25] This wreck has been here forever. And it also landed last night?',
  voss_1j3ku9a: { say: 'So. The little colonist woke up the old machine. [p=0.4] How touching.', takes: 3 },
  voss_44wgaz: { say: 'Stay on your farm, colonist. [p=0.45] Or don\'t. [p=0.3] I would enjoy hunting you.', takes: 3 },
  // ----- short and plain, for young ears (v0.16) -----
  mira_d4pqck: { say: 'You are safe! [p=0.35] That giant walker stepped right over my house.', takes: 3 },
  aria_1jo4hg: { say: 'I am ARIA. [p=0.25] I am the mind of a starship, the Lumen. [p=0.2] I was asleep, and those robots came to take me away.', takes: 3 },
  aria_8shp6z: { say: 'You stopped them. [p=0.4] Thank you.', takes: 3 },
  aria_1sty9qm: { say: 'That walker was the Harrow. [p=0.25] It robbed eleven worlds, and nobody could stop it. [p=0.35] You did it, with a spear!', takes: 3 },
  aria_9ld6gt: { say: 'Now bring everything to my ship, in Haven Colony. [p=0.3] I would like to see the sky again.', takes: 2 },
  oren_1j5bp4a: { say: 'You want the Star Key? It is in the Frozen Lake. [p=0.35] A giant made of ice is holding it.', takes: 2 },
  aria_z4n4wr: { say: 'The first Star Key! [p=0.35] It is warm. [p=0.2] Can you feel it?', takes: 3 },
  aria_1ne5ihl: { say: 'The star that fell on Haven, was us. [p=0.45] We flew back to the very beginning.', takes: 4 },
  mira_zj77lf: { say: 'Robots! [p=0.15] Look around with the mouse, and click to hit them. [p=0.2] You can do it!', takes: 3 },
  mira_ulnbes: { say: 'Can you hear that humming? Follow the lights. [p=0.3] Something is down there.', takes: 2 },
  // ----- Glacius -----
  aria_1pe0jdn: { say: 'The lake is moving again. [p=0.45] So is the thing under it.', speed: 0.96 },
  aria_1cwwtel: { say: 'Strange. [p=0.3] I have held this before. [p=0.35] That cannot be right. I was asleep.', speed: 0.96, takes: 3 },
  aria_1l2dxau: { say: 'Read the year again. [p=0.25] Slowly.', speed: 0.96 },
  brann_1nfcsbd: 'Thirty-three ninety-one. Why, what year did you think it was?',
  aria_1suf2um: 'That is a chicken.',
  aria_ewab4q: { say: 'She does not belong here. Neither does your spear. [p=0.2] Neither, I am told, do I. [p=0.45] It seems the air minds.', speed: 0.93, takes: 3 },
  brann_xbwxkp: 'Then you are very late for something, friend. Or very early. [p=0.35] Does it bite?',
  // ----- Glacius by night (v0.20): the Hall of Old Things, a quiet theft. Nobody raises a voice -----
  brann_runw8m: { say: 'You found the fuse thief. [p=0.4] And it likes you. [p=0.4] Fine. [p=0.4] It is your fuse thief now. [p=0.2] Keep it off my lamps.', speed: 0.97, takes: 4 },
  brann_sbs85s: { say: 'The chicken has been walking round my hall since noon. [p=0.4] Always the same way round. [p=0.4] It gets nowhere.', speed: 0.97, takes: 4 },
  aria_4xz8ob: { say: 'That is one of Mira\'s hens. [p=0.4] She was in your yard this morning. [p=0.6] Two hundred and sixty-four years ago.', speed: 0.95, takes: 4 },
  brann_v7tzbj: { say: 'That hen was here before I was. [p=0.4] Nobody argues with her. [p=0.4] The lamplighters cannot take their eyes off her.', speed: 0.96, takes: 4 },
  aria_17u5ea6: { say: 'Bread. [p=0.4] Three hundred years old [p=0.2] and still warm. [p=0.6] Things near that vault do not get older.', speed: 0.94, takes: 4 },
  aria_18bkuro: { say: 'Spear, [p=0.2] Homestead Age, [p=0.2] maker unknown. [p=0.6] It has your notch below the blade. [p=0.4] Exactly your notch.', speed: 0.93, takes: 4 },
  aria_43r58z: { say: 'Look down through the glass. [p=0.4] One case. [p=0.4] One card. [p=0.4] One small light.', speed: 0.93, takes: 4 },
  oren_ww1y2c: { say: 'You are not from this century. [p=0.2] Is that a spear? [p=0.2] A real one? [p=0.4] Do not answer. [p=0.2] Look at my lake first.', speed: 0.99, takes: 4 },
  oren_127yu8e: { say: 'It is not cold. [p=0.6] It is three hundred years of the same second.', speed: 0.94, takes: 4 },
  oren_nb7f8u: { say: 'Take my glass. [p=0.4] Hold it still on a thing, [p=0.2] and you see what the thing does. [p=0.4] Most people only look.', speed: 0.96, takes: 4 },
  aria_1pwvjyz: { say: 'There is something under the ice. [p=0.4] Large. [p=0.4] Its eye is shut. [p=0.6] It is in the middle of a breath.', speed: 0.92, takes: 4 },
  aria_1tx85b: { say: 'Forty metres of water, [p=0.2] standing up. [p=0.6] I am not going to raise my voice.', speed: 0.92, takes: 4 },
  oren_twhdvy: { say: 'So we borrow it. [p=0.4] Quietly. [p=0.4] Nobody is touched, [p=0.2] nothing is broken, [p=0.2] and I have something that weighs the same.', speed: 0.95, takes: 4 },
  oren_1aymn3r: { say: 'Three things I do not know. [p=0.4] How long that lamplighter stands with its back turned. [p=0.4] Which door the Captain forgets. [p=0.4] And what is eating my fuses.', speed: 0.97, takes: 4 },
  aria_1rbzwvk: { say: 'She wants us to rob her own museum. [p=0.6] I like her.', speed: 0.95, takes: 4 },
  aria_1lnxk37: { say: 'Six ticks with its back turned, [p=0.2] at each end. [p=0.4] Look at the floor. [p=0.4] It has done that for three hundred years.', speed: 0.95, takes: 4 },
  aria_yw6ylw: { say: 'He locked two. [p=0.4] He looked at the third for a long time, [p=0.2] and put the keys away.', speed: 0.94, takes: 4 },
  brann_h7li2e: { say: 'I am a careful man. [p=0.6] I lock every door I remember.', speed: 0.95, takes: 4 },
  aria_1mqyao5: { say: 'Two eyes in the fuse cupboard. [p=0.4] Small. [p=0.4] Green. [p=0.4] Chewing.', speed: 0.92, takes: 4 },
  aria_1vcf7l6: { say: 'The lamp followed the hen the whole way across. [p=0.4] It cannot help it.', speed: 0.95, takes: 4 },
  oren_izy2g: { say: 'Six ticks. [p=0.4] The [Coal](/kˈQəl/) [Door](/dˌɔː/). [p=0.4] And a fuse thief. [p=0.6] Then we need the thief on our side.', speed: 0.97, takes: 4 },
  aria_17bxnx: { say: 'Keep still. [p=0.4] It is licking your spear. [p=0.6] That was a spark. [p=0.4] I think that was a yes.', speed: 0.9, takes: 4 },
  aria_1tz8hq1: { say: 'It is on your shoulder. [p=0.4] It weighs nothing.', speed: 0.92, takes: 4 },
  brann_k65rco: { say: 'You have found my fuse thief, [p=0.2] and it likes you. [p=0.6] Then I have not seen it. [p=0.4] I see very little, [p=0.2] some evenings.', speed: 0.95, takes: 4 },
  oren_hrb0b9: { say: 'Second bell. [p=0.4] In by the [Coal](/kˈQəl/) [Door](/dˌɔː/). [p=0.4] Behind the lamplighter, [p=0.2] never in front. [p=0.4] The thief on the fuses, [p=0.2] the spear in the lock. [p=0.4] Out the way you came.', speed: 0.97, takes: 4 },
  brann_1r3x7c6: { say: 'I shall be looking at the wave. [p=0.4] I look at it every evening. [p=0.6] It takes me as long as it takes.', speed: 0.94, takes: 4 },
  aria_11sev50: { say: 'Out of the light. [p=0.4] It has not seen you. [p=0.6] It is thinking about it.', speed: 0.92, takes: 4 },
  docent_1323uaq: { say: 'The Hall is closed. [p=0.6] This way, [please](/plˈiːs/).', speed: 0.94, takes: 5 }, // with a z this voice says "plays"; in the game: a quarter of bm_lewis
  brann_qzyxft: { say: 'I heard nothing.', speed: 0.92, takes: 5 },
  brann_runqfx: { say: 'I heard nothing [p=0.2] twice.', speed: 0.92, takes: 5 },
  brann_1q4act: { say: 'I have run out of ways to look away. [p=0.6] Go to your ship. [p=0.4] Try again at the next bell.', speed: 0.93, takes: 4 },
  aria_3x1vbu: { say: 'Behind it all the way, [p=0.2] and it never looked round. [p=0.6] Three hundred years of not looking round.', speed: 0.94, takes: 4 },
  aria_18x1m4t: { say: 'Wait for the hen. [p=0.9] Now.', speed: 0.9, takes: 6 },
  aria_1xp6pd1: { say: 'He is in. [p=0.4] Whistle when you want the dark. [p=0.4] It will not last.', speed: 0.92, takes: 4 },
  aria_ygafru: { say: 'An old lock. [p=0.4] Older than the Hall. [p=0.4] Try the spear. [p=0.9] It fits. [p=0.4] Of course it fits.', speed: 0.92, takes: 4 },
  aria_gdkc38: { say: 'Reserved. [p=0.4] In my handwriting. [p=0.6] I do not have hands.', speed: 0.9, takes: 5 },
  oren_e4ha8g: { say: 'The globe down first. Then lift. [p=0.4] Gently.', speed: 0.9, takes: 5 }, // no pause before "Then": it brought a stray "to"
  aria_1sdcoq5: { say: 'That drop has been falling for three hundred years. [p=0.9] That was not in the plan.', speed: 0.9, takes: 5 },
  oren_nfwulv: { say: 'The lamps. [p=0.4] Every lamp in the Hall. [p=0.4] It was holding those too. [p=0.4] Leave by the great door. [p=0.2] Somebody has left it open.', speed: 1, takes: 4 },
  aria_18cq40p: { say: 'They cannot see now. [p=0.4] They can hear. [p=0.6] Walk. [p=0.4] Do not run until I say.', speed: 0.92, takes: 4 },
  aria_msmub3: { say: 'He is glowing. [p=0.4] Three hundred years of current in one small animal. [p=0.4] Keep him behind you.', speed: 0.96, takes: 4 },
  docent_1m6x9to: { say: 'Exhibits remain in the Hall.', speed: 0.92, takes: 5 },
  aria_r9eq3k: { say: 'Now. [p=0.4] Run.', speed: 1.05, takes: 5 },
  // Help for whoever is shown out often (Night, G68 to G71)
  aria_16y2iet: { say: 'It walks slower, now. [p=0.4] I have drawn its way on the plan.', speed: 0.98, takes: 4 },
  aria_16h7tk3: { say: 'I can count their steps by now. [p=0.45] Wait. [p=0.2] And I will say [when](/wˈɛn/).', speed: 0.97, takes: 4 },
  aria_1t9s18b: { say: 'Now.', speed: 0.9, takes: 6 }, // close to the ear, no exclamation: af_heart*0.8+af_nicole*0.2, speed 0.9, 1.5 semitones lower; her usual voice starts high and rises on a single word
  brann_1mitowz: { say: 'There is a [draught](/dɹˈɑːft/). [p=0.5] Somebody left the Ice Door open. [p=0.6] I shall look into it. [p=0.15] In the morning.', speed: 0.94, takes: 4 },
  aria_1czdnxk: { say: 'Turn round.', speed: 0.95, takes: 4 },
  brann_mldrt1: { say: 'I was looking at the wave. [p=0.4] It appears to have gone. [p=0.6] I shall have to file that.', speed: 0.93, takes: 4 },
  oren_ym9vue: { say: 'It moved. [p=0.4] All of it. [p=0.6] Nineteen years. [p=0.9] What have we done to my museum?', speed: 0.94, takes: 5 },
  aria_1v5wzgp: { say: 'Look up, [p=0.2] through the roof. [p=0.6] The sky was waiting too.', speed: 0.9, takes: 4 },
  docent_128heyg: { say: 'The Hall is open. [p=0.6] There is less to keep.', speed: 0.92, takes: 5 },
  oren_ksmxy1: { say: 'Your spear has its first rust this morning. [p=0.4] I wrote the date beside it. [p=0.6] A date. [p=0.4] In this building.', speed: 0.93, takes: 4 },
  aria_chkrk4: { say: 'Ice that grew round a stopped moment, [p=0.2] and learned to guard it alone. [p=0.6] There is nothing left to guard. [p=0.4] Be gentle, [p=0.2] or stay away.', speed: 0.92, takes: 4 },
  aria_1sg6k79: { say: 'It is going round the lake. [p=0.4] Slowly. [p=0.6] It has three hundred years of swimming to catch up on.', speed: 0.92, takes: 4 },
  aria_jszcav: { say: 'We took this key by force, [p=0.2] last time. [p=0.6] This time I would like nobody to be touched.', speed: 0.91, takes: 4 },
  aria_11mb3uj: { say: 'A snow globe, [p=0.2] in a case marked Reserved. [p=0.4] It is still snowing in there. [p=0.6] Leave it.', speed: 0.93, takes: 4 },
  docent_1xf0i1b: { say: 'Please do not breathe on the exhibits. [p=0.6] They have managed without.', speed: 0.94, takes: 4 },
  brann_vvrq8s: { say: 'The loaf in Case 3 went stale this morning. [p=0.4] Three hundred years it was fresh. [p=0.4] The Hall is filing a complaint. [p=0.6] I am the one who files it.', speed: 0.97, takes: 4 },
  brann_1p45p5b: { say: 'Captain Brann here. [p=0.4] Somebody handed in something of yours at Lost Property. [p=0.4] Your name was on the label. [p=0.2] I have sent it over.', speed: 0.97, takes: 4 },
  oren_1dssnl7: { say: 'Doctor Oren. [p=0.4] You can stop looking for my data cores. [p=0.4] All five were in Lost Property.', speed: 0.98, takes: 4 },
  oren_tzro19: { say: 'Since Tuesday. [p=0.2] I never asked. [p=0.4] A deal is a deal: [p=0.2] the Frost Carbine is yours. [p=0.4] Careful, [p=0.2] it is cold.', speed: 0.97, takes: 4 },
  aria_14zvmbf: { say: 'Three hundred years in the middle of one breath. [p=0.6] There. [p=0.6] Out.', speed: 0.9, takes: 5 },
  aria_1u8i4ce: { say: 'One building with its lamps lit, [p=0.2] beside a lake that has stopped. [p=0.6] The first key is in there.', speed: 0.93, takes: 4 },
  brann_2el686: { say: 'A visitor, [p=0.2] in a very old ship. [p=0.4] Welcome to the Hall of Old Things. [p=0.4] Weapons stay in their coats. [p=0.2] The arch will tell you which.', speed: 0.97, takes: 4 },
  brann_11vzkh4: { say: 'The Star Key? [p=0.4] Downstairs. [p=0.4] The case marked Reserved. [p=0.4] It has been reserved for three hundred years. [p=0.6] Nobody knows for whom.', speed: 0.96, takes: 4 },
  brann_d4fdgx: { say: 'I cannot hand it over. [p=0.4] There is a form. [p=0.4] The form is itself an exhibit, [p=0.2] and may not be filled in.', speed: 0.97, takes: 4 },
  brann_189mam6: { say: 'A man in a black coat asked, this week. [p=0.2] Very civil. [p=0.4] I refused. [p=0.4] He left no form, this time. [p=0.6] There are eleven of his in my drawer already. [p=0.4] I have only met him once.', speed: 0.97, takes: 4 },
  aria_pjdmcn: { say: 'Eleven. [p=0.9] Let us look round. [p=0.4] As visitors.', speed: 0.9, takes: 5 },
  aria_1shkryh: { say: 'Walk the Hall. [p=0.4] Look at everything twice. [p=0.4] Visitors do.', speed: 0.95, takes: 4 },
  oren_1j6jj1l: { say: 'The key is holding the second still. [p=0.2] I am sure of it. [p=0.4] I have asked to test that for nineteen years. [p=0.4] Form refused.', speed: 0.97, takes: 4 },
  aria_6hxxkl: { say: 'Use the glass. [p=0.4] Watch the lamp, [p=0.2] watch the Captain, [p=0.2] and wait for the lights to go.', speed: 0.94, takes: 4 },
  aria_1csws46: { say: 'It likes old iron, [p=0.2] and it likes warmth. [p=0.4] Your spear is an iron pipe with a blade on it. [p=0.4] Put it down [p=0.2] and step back.', speed: 0.94, takes: 4 },
  aria_5jzfw9: { say: 'He is lying on the roof, [p=0.25] and the snow is melting round him. [p=0.6] Nobody tell the Captain.', speed: 0.93, takes: 8 },
  aria_16p5061: { say: 'The [Coal](/kˈOᵊl/) [Door](/dˈɔɹ/), [p=0.2] on the north side. [p=0.4] Walk. [p=0.6] Running is loud.', speed: 0.92, takes: 6 },
  aria_1m7got3: { say: 'Your breath is staying where you leave it. [p=0.6] Nothing in this room finishes.', speed: 0.9, takes: 4 },
  aria_1ea62jh: { say: 'It is showing me where the next key is.', speed: 0.92, takes: 4 },
  brann_17os5bh: { say: 'The lamplighter of the Long Gallery [p=0.2] has called in sick. [p=0.4] The first in three hundred years. [p=0.6] I have filed it.', speed: 0.95, takes: 6 },
  // ----- Verdant, Kesh, Nocturne, Pyra -----
  mira_11zm55i: 'Frost in the bean rows. In summer. [p=0.35] A word, please.',
  aria_aeta3q: 'A rail gun, among people who have not met the wheel. [p=0.35] How subtle.',
  zara_1bsewdv: 'Raxa never goes anywhere without her gunners. [p=0.2] Good luck, hero.',
  shade_ui6amy: { say: 'Nine hundred years of the same evening. [p=0.5] And here you are, at last.', takes: 3 },
  shade_14otdyf: { say: 'They buried you once, you know. [p=0.3] I went to the funeral. [p=0.45] It was very well attended.', takes: 3 },
  // ----- Voss at the Gate: his reasons -----
  voss_1mkjixs: { say: 'At last. [p=0.5] Eleven times I have stood at this gate, colonist. [p=0.3] You do not remember. [p=0.45] I do.', speed: 0.98, takes: 5 },
  voss_10ecr1x: { say: 'They all come back, next time around. [p=0.45] You never understood that.', speed: 0.95, takes: 5 },
  voss_rxcwo3: { say: 'With the Heart, I can ask again. [p=0.45] And again. [p=0.6] Until the answer is yes.', speed: 0.93, takes: 6 },
  voss_1pv2iqa: { say: 'Hand over the keys. [p=0.45] This time, I write the ending.', speed: 0.96, takes: 4 },
  voss_1oz97y1: { say: 'You cost me my ship, and my best pilot. [p=0.35] The keys. [p=0.25] Now.', takes: 4 },
  voss_c4tm6c: { say: 'Eleven times I have stood here. Never before without my shield. [p=0.45] She did that. [p=0.4] Interesting.', takes: 4 },
  voss_1eheo5: { say: 'You brought my Magpie home. [p=0.35] I will take the keys first. [p=0.25] And then her wings.', takes: 4 },
  voss_1rhcqyo: { say: 'Eleven times, colonist. [p=0.3] Never once with her beside you. [p=0.4] Interesting.', takes: 4 },
  voss_1djgwd9: { say: 'A thief, and a farmer. [p=0.5] I never counted you.', speed: 0.88, takes: 5 },
  aria_bnvkpr: { say: 'Twelve, Admiral. [p=0.35] You never could count.', takes: 4 },
  aria_1vv7uh8: { say: 'The fifth key. [p=0.25] All five. [p=0.3] Bring them to the pedestals. There is something I have to tell you, and I would rather say it there.', speed: 0.96, takes: 3 },
  // ----- in flight -----
  voss_omvbdx: { say: 'Calder\'s Rest will not pay. [p=0.3] Burn it. [p=0.35] Leave Free Colony wrecks behind. Let them take the blame.', takes: 4 },
  voss_tchu8z: { say: 'Calder\'s Rest will not pay. [p=0.35] Burn it.', takes: 4 },
  magpie_7mfd3i: { say: 'Turn it off.', speed: 0.85, takes: 5 },
  magpie_bmo4ju: { say: 'My brother was on Calder\'s Rest.', speed: 0.85, takes: 5 },
  magpie_13o5yy9: { say: 'That was his voice.', speed: 0.85, takes: 5 },
  magpie_1db9gw2: { say: 'You fly like someone who has a home to go back to. [p=0.35] I had one. [p=0.3] Calder\'s Rest.', takes: 3 },
  magpie_e7evj3: { say: 'I could have had you there. [p=0.7] Why did I not?', takes: 3 },
  magpie_g2833f: 'All raiders, break off! [p=0.6] I said, break off!',
  voss_is79sq: { say: 'Magpie! You will burn for this, you ungrateful,', takes: 3 },
  magpie_1hcg1e: { say: 'My name is Sera. [p=0.4] And that was for Calder\'s Rest.', takes: 4 },
  magpie_1eap7ap: { say: 'I know. [p=0.5] Your call. [p=0.35] I never had a wingmate to ask before.', speed: 0.93, takes: 5 },
  aria_pvvj9x: { say: 'Sera. [p=0.3] There will be no time to fly out again.', speed: 0.93, takes: 4 },
  magpie_1rlbj2y: { say: 'Good. [p=0.45] I hoped you would say that. [p=0.5] And I hoped you would not.', speed: 0.9, takes: 6 },
  magpie_14u9a41: { say: 'There were apple trees. [p=0.4] Did I tell you? [p=0.5] Whole hills of them.', speed: 0.88, takes: 6 },
  magpie_1g74s49: { say: 'Thank you. [p=0.5] I am coming down with you. Keep your head low when I say so.', speed: 0.95, takes: 4 },
  aria_1ij0kx8: { say: 'The heart is out. [p=0.5] Voss has no shield any more.', speed: 0.9, takes: 4 },
  aria_18v8qzn: { say: 'I am keeping her channel open. [p=0.5] Just in case.', speed: 0.9, takes: 5 },
  aria_ptf2q6: { say: 'Her channel is still open. [p=0.3] Only noise. [p=0.4] I listen anyway.', speed: 0.92, takes: 4 },
  magpie_1jovnez: { say: 'Anyone there? [p=0.5] Apple trees! [p=0.5] I can see,', speed: 0.92, takes: 3 },
  magpie_4mrhut: { say: 'Apple trees.', speed: 0.85, takes: 5 },
  aria_1dfg7eq: { say: 'Wait. [p=0.5] Her channel. [p=0.35] It is very faint. [p=0.35] Listen.', speed: 0.9, takes: 4 },
  ilse_3vmxn5: { say: 'We looked for her until the fuel ran out. [p=0.45] There was only light up there.', speed: 0.93, takes: 4 },
  aria_1dzzuqq: { say: 'I have planted something behind the ship. [p=0.25] Tobi helped. [p=0.4] It is an apple tree.', speed: 0.93, takes: 4 },
  aria_14q6qf5: { say: 'Brann asked what year it is on Haven. [p=0.35] Then there was nothing on the line for a long time.', speed: 0.96 },
  // ----- the pages on the trees -----
  aria_qxgeb5: 'Six trees, and six pages. [p=0.35] You know whose brother he is.',
  magpie_1ljf6s5: 'ARIA sent me a picture of that page. [p=0.25] That is his handwriting. His apples were always bigger than his letters.',
  magpie_1ey2gy9: { say: 'He walked. [p=0.4] Behind me, all this way. [p=0.35] And I never once looked down.', speed: 0.9, takes: 5 },
  magpie_1loggqx: { say: 'Race you.', takes: 5 },
  ilo_yvzaib: 'It is you. You are the one who picked up my letters.',
  ilo_11zk0s5: { say: 'It is you. [p=0.35] You flew with her.', speed: 0.92, takes: 4 },
  ilo_7bikmg: { say: 'Did she know? [p=0.45] That I was not angry?', speed: 0.9, takes: 5 },
  aria_1xlnox3: { say: 'I read her your pages, Ilo. All six. [p=0.2] Twice. [p=0.35] The channel was open the whole time.', speed: 0.92, takes: 4 },
  ilo_17j9j9p: { say: 'Good. [p=0.9] Good.', speed: 0.85, takes: 5 },
  // ----- the ending -----
  aria_9cgg7x: { say: 'There is one thing at the Gate we never finished. [p=0.4] I have been putting it off.', speed: 0.95, takes: 4 },
  aria_ndn8tr: { say: 'Five keys, five pedestals. [p=0.3] And one left over. [p=0.45] I have known what the sixth is for since Glacius. [p=0.35] I said nothing.', speed: 0.93, takes: 5 },
  aria_27xsam: { say: 'A lock is no use while the keys hang beside the door. [p=0.3] They have to leave. Somebody has to carry them where nobody can follow.', speed: 0.94, takes: 5 },
  aria_1vvh144: { say: 'Come with me as far as the morning. [p=0.3] I will set you down. [p=0.4] I have never once dropped you.', speed: 0.92, takes: 6 },
  aria_17x4j73: { say: 'There is the farm. [p=0.3] There is the path. [p=0.35] And there, with the spear. [p=0.4] Do you see?', speed: 0.93, takes: 6 },
  aria_1frj5m2: { say: 'You looked up. [p=0.5] I always wondered if you looked up.', speed: 0.9, takes: 8 },
  aria_1mcsmfl: { say: 'This is your stop. [p=0.4] Yours is the morning after. [p=0.4] Mine is this one.', speed: 0.9, takes: 8 },
  magpie_htzomr: { say: 'Hello? [p=0.25] Is that you up there? [p=0.3] Look how many there are now.', speed: 0.95, takes: 5 },
  aria_1yjknvr: { say: 'Whole hills of them.', speed: 0.88, takes: 6 },
  mira_59rytt: { say: 'The sky is quiet. [p=0.35] First time in my life. [p=0.45] Sit down. There is soup.', speed: 0.96, takes: 5 },
  aria_181ym8m: { say: 'I am a circle. [p=0.3] A circle has no end. [p=0.45] So I am still here.', speed: 0.92, takes: 6 },
  aria_e2355s: { say: 'Thank you for waking me. [p=0.6] Every time.', speed: 0.88, takes: 8 },
  aria_1gsoie1: { say: 'Again? [p=0.4] Yes. [p=0.25] I was hoping you would ask.', takes: 4 },
  aria_1sp4s9p: { say: 'There is a new leaf on the tree behind the ship. [p=0.4] I have counted it twice.', speed: 0.94, takes: 4 },
  magpie_aelxx6: 'You took your time. The apples are nearly ready. [p=0.4] Nearly.',
  // ----- Pyra on foot (v0.17). ARIA has five lamps of power; with every lamp that goes out she speaks a little slower -----
  aria_1cmoucl: { say: 'Something has changed on Pyra while we were away. [p=0.3] Hold on tight when we land.', takes: 3 },
  aria_10dgerp: { say: 'That light is the Void Gate. [p=0.45] It is looking at us.', takes: 4 },
  aria_wd4u0z: { say: 'It is pulling. [p=0.15] It wants my heart. [p=0.2] Hold on to something!', speed: 1.05, takes: 4 },
  aria_17zzzbo: { say: 'Not that! [p=0.15] That is the steering!', speed: 1.08, takes: 5 },
  aria_14mdkys: { say: 'I am here, in the nose of the ship. [p=0.3] Follow my light.', speed: 0.94, takes: 3 },
  aria_1r0wx78: { say: 'Careful. [p=0.4] That is all of me, in one hand.', speed: 0.92, takes: 5 },
  aria_1wwbfa9: { say: 'The ship cannot fly. [p=0.3] The hold is bent shut, and every weapon you own is inside it.', speed: 0.95, takes: 3 },
  aria_19cvhrq: { say: 'And that did not count as dropping you. [p=0.35] I held on the whole way down.', speed: 0.94, takes: 5 },
  aria_un4wcs: { say: 'It thinks you are its mother. [p=0.55] Congratulations.', speed: 0.95, takes: 5 },
  aria_1cf881n: { say: 'Small, [p=0.12] hungry, [p=0.12] on fire, [p=0.3] and on our side.', takes: 5 },
  aria_n8qncm: { say: 'Oh. [p=0.35] The small one was asleep in the hold. [p=0.4] It is not white any more.', takes: 4 },
  aria_1gszkqw: { say: 'He will not jump. [p=0.3] Throw the coal. [p=0.3] He cannot help himself.', takes: 3 },
  aria_mg3wfi: { say: 'I have five lamps of power left. [p=0.3] Let us not waste them.', speed: 0.94, takes: 3 },
  aria_127115x: { say: 'Three coals, and he grew a whole tail. [p=0.45] Do not feed him the ship.', speed: 0.95, takes: 5 },
  aria_9qes7m: { say: 'Imps! [p=0.2] You have no spear. [p=0.2] Look at one and click. [p=0.3] He knows what to do.', takes: 3 },
  aria_qxz2sp: { say: 'I will talk a little less now. [p=0.5] Four lamps.', speed: 0.92, takes: 5 },
  aria_ep0wts: { say: 'He was the size of a cat this morning. [p=0.35] Do not buy him shoes. [p=0.5] Two lamps.', speed: 0.9, takes: 5 },
  aria_1utfc7x: { say: 'They are bowing. [p=0.45] Not to you. [p=0.4] To him.', speed: 0.92, takes: 5 },
  aria_1u1y7x3: { say: 'Time runs fast near the Gate. [p=0.3] Walk towards the light, and watch him grow.', speed: 0.9, takes: 3 },
  aria_1nkivxn: { say: 'One lamp. [p=0.5] Climb on, now. [p=0.45] Home is that way. [p=0.4] He knows.', speed: 0.86, takes: 6 },
  aria_19gohcb: { say: 'Goal! [p=0.35] I have waited nine thousand years to say that.', takes: 5 },
  aria_1mt1pdl: { say: 'You won! They are giving it back. [p=0.45] It smells of imp.', takes: 5 },
  aria_148czl0: { say: 'They won, [p=0.1] and they are being very loud about it. [p=0.5] Again?', takes: 4 },
  aria_1anopnd: { say: 'The small one is stronger. [p=0.4] It knows it, too.', takes: 3 },
  aria_76eqlw: { say: 'He is growing again. [p=0.35] On the inside, this time.', takes: 3 },
  aria_1pxyev0: { say: 'They do not like each other. [p=0.3] One is all static, the other is all fire. [p=0.35] Give them a day.', takes: 3 },
  ilse_10ibhb5: { say: 'You fell out of the sky, walked down the Spire with no weapon, and brought a dragon. [p=0.6] Sit down.', takes: 5 },
  ilse_1akk1xk: { say: 'Your ship will not fly from here. Only one thing on Pyra flies, [p=0.35] and it is chewing my tent.', takes: 5 },
  ilse_uaywky: { say: 'Every sword I have is in a hand already. Your dragon is your weapon now. [p=0.3] Feed him well.', takes: 3 },
  ilse_d701u7: { say: 'He ate a helmet, two spoons, and a flag. [p=0.4] The flag was the enemy\'s. [p=0.35] Good dragon.', takes: 4 },
  ilse_m7wq5l: { say: 'They are all at the Gate. [p=0.2] Go. [p=0.3] We are right behind your dragon. [p=0.55] A long way behind.', takes: 5 },
  dex_2z7qkf: { say: 'The imps have it. [p=0.3] They are using it as a ball. [p=0.45] I am not joking. [p=0.35] I never joke.', takes: 5 },
  dex_102cll0: { say: 'You beat the Cinders? Nobody beats the Cinders. [p=0.4] They are painting your face on a rock.', takes: 4 },
  dex_shocgt: { say: 'The imps want a rematch. They have started training. [p=0.45] It is terrible to watch.', takes: 4 },
  voss_309kl8: { say: 'A farmer. [p=0.45] No ship, [p=0.1] no spear. [p=0.55] And a lizard.', takes: 6 },
  voss_1aqpyrq: { say: 'Eleven times you came to this gate in a ship, colonist. [p=0.4] Never once on foot. [p=0.5] Interesting.', takes: 5 },
  voss_1pxeala: { say: 'Take them.', speed: 0.92, takes: 5 },
  voss_19zmpc1: { say: 'That hurt. [p=0.55] Nothing has hurt me in eleven turns.', takes: 5 },
  voss_iclvb2: { say: 'You came back. [p=0.45] With a kitchen pot, [p=0.2] and a pet.', takes: 6 },
  // ----- the ride home, on the radio -----
  ilse_17s49sz: { say: 'All colonies: [p=0.15] a dragon is leaving Pyra with a farmer on it. [p=0.45] Do not shoot at it.', takes: 5 },
  brann_ccsdws: { say: 'Glacius wing. [p=0.25] Is that a dragon? [p=0.55] I am not writing a ticket for a dragon.', takes: 4 },
  magpie_nbxx6q: { say: 'You have a dragon? [p=0.15] I leave you alone for five minutes!', speed: 1.04, takes: 5 },
  tobi_akorhg: { say: 'I can see you from the roof! That is not a ship! [p=0.1] That is not a ship!', speed: 1.1, takes: 5 },
  // ----- the wrench, the lake, the new ship -----
  mira_wbonx5: { say: 'Where is ARIA? [p=0.9] Oh. [p=0.45] She is very quiet.', speed: 0.94, takes: 5 },
  mira_1djaajb: { say: 'It is not sleeping in the barn. [p=0.3] Tobi, tell it. [p=0.45] It is not sleeping in the barn.', takes: 4 },
  mira_r3o393: { say: 'My ladle! Thirty years in a lake, and still better than the new one. [p=0.35] Sit. [p=0.35] Soup.', takes: 5 },
  mira_byzu9m: { say: 'Come back for supper. [p=0.25] All of you. [p=0.45] Yes, the dragon too.', takes: 5 },
  tobi_1t1o6y2: { say: 'You rode it? [p=0.1] Through space? [p=0.2] I have so many questions. [p=0.45] Where is the ship?', speed: 1.05, takes: 4 },
  tobi_1epvorh: { say: 'Her light is out. [p=0.35] I can wake her, but only inside a ship. [p=0.45] So, we build a ship.', takes: 4 },
  tobi_14pwrnn: { say: 'My good wrench. [p=0.35] I dropped it in the old pond when I was six. [p=0.45] Can you dive?', takes: 4 },
  tobi_1nabz2u: { say: 'You found Gerald the First! [p=0.25] I drove him into the lake when I was six. [p=0.4] On purpose. [p=0.6] Nearly.', takes: 5 },
  tobi_1i5vl96: { say: 'Five glow pearls! Give me an hour. [p=0.9] A diving lamp. [p=0.35] It also makes toast.', takes: 5 },
  tobi_eb0wrz: { say: 'The hold is open! All your weapons are here. [p=0.35] And one sandwich. [p=0.45] It is very old.', takes: 4 },
  tobi_9wb0ex: { say: 'There was a pot lid in her hull when we first found her. Who mends a starship with a pot lid? [p=0.9] I just did.', takes: 5 },
  tobi_n5zmwv: { say: 'Parked where you left it. I checked. [p=0.25] Karts do not move by themselves. [p=0.5] Mostly.', takes: 4 },
  tobi_ix2g29: { say: 'I heard that from here. [p=0.3] Leave it. There is another one further on.', takes: 3 },
  tobi_9n5osv: { say: 'Five karts. [p=0.4] Five! [p=0.35] I have built you one made of bumper.', takes: 5 },
  aria_n3udrb: { say: 'You have ten bubbles of air. When they are gone, you float up. [p=0.35] I will not let you sink.', takes: 4 },
  aria_wpxzxq: { say: 'Eleven spears in the mud, [p=0.25] all with your notch. [p=0.5] I would rather not count them again.', speed: 0.92, takes: 5 },
  aria_1dw3pli: { say: 'Did I miss anything?', speed: 0.9, takes: 7 },
  aria_1tfjd7r: { say: 'I dreamed I was flying without a ship. [p=0.45] Ridiculous.', speed: 0.94, takes: 5 },
  aria_1avjejf: { say: 'A new hull, and a pot lid in my side. [p=0.35] I feel wonderful. [p=0.35] Let us go and finish this.', takes: 4 },
  aria_15ijvbd: { say: 'Back to Pyra. [p=0.4] And this time, we bring a dragon.', takes: 5 },
  aria_19k7h7a: { say: 'Look. [p=0.35] The small one has found the warmest bed on Haven.', takes: 3 },
  aria_1u35l1w: { say: 'He is flying beside my window. He keeps looking in. [p=0.4] I think he is checking on you.', takes: 3 },
  // ----- the paper world and the toy box (v0.18) -----
  aria_t76pxp: { say: 'That is odd. [p=0.3] The stars ahead are flat. [p=0.35] I do not mean dull. I mean, flat.', takes: 3 },
  aria_1dadjhf: { say: 'Space has torn. Hold on! [p=0.3] I have never been a drawing before.', takes: 3 },
  aria_1tt0wdm: { say: 'I appear to have only one side. [p=0.35] Please do not look behind me.', takes: 3 },
  aria_1hjgk31: { say: 'A door, in the middle of nothing. [p=0.4] Well. [p=0.25] It is the only one.', takes: 3 },
  aria_1cg119c: { say: 'We are getting thicker again. [p=0.2] And smaller. [p=0.25] Much smaller. [p=0.35] Oh dear.', takes: 4 },
  aria_1mdoc9y: { say: 'We are on a shelf. [p=0.35] The ship is the size of a shoe. [p=0.25] I am the size of a button.', takes: 3 },
  aria_lm4trr: { say: 'This place is not on my map. It is not in any age. [p=0.4] It smells of crayons.', takes: 3 },
  aria_1w46j5c: { say: 'Gerald is waving. [p=0.3] He has made friends with a bear.', takes: 2 },
  aria_1nc5hez: { say: 'Everybody is wet except Gerald. [p=0.35] Gerald brought an umbrella. [p=0.4] Of course he did.', takes: 4 },
  aria_1r3ja04: { say: 'A wooden train. It does not stop for anybody. [p=0.35] I respect that.', takes: 3 },
  aria_w2iphv: { say: 'Stars, stuck under the bed. [p=0.35] Somebody put them there to be less afraid.', speed: 0.94, takes: 4 },
  tobi_7874qt: { say: 'Hello? [p=0.35] Hello! Is that Bolt? And Nut? [p=0.2] So that is where my karts went!', takes: 4 },
  tock_uqe47u: { say: 'Halt! [p=0.3] Who drives upon the Shelf? State your name and your wheels!', cut: ['wheels', 0.13], wind: 1, takes: 5 },
  tock_aslt3g: { say: 'Wheels! [p=0.35] Thank you. Sir Tock, Marshal of the Shelf. [p=0.25] I run down. [p=0.2] It is not a weakness.', takes: 4 },
  tock_12ctvhy: { say: 'The Hand. [p=0.3] It winds us in the morning. [p=0.2] Do keep up.', takes: 3 },
  tock_1cssk1s: { say: 'Lights Out! [p=0.2] Good night, everybody. [p=0.3] Come back when it is light again.', cut: ['light', 0.14], wind: 1.1, takes: 5 }, // wind: he runs down, pitch and pace sink in the last seconds
  tock_trx76h: { say: 'The cup goes to another tonight. You get the tin medal. [p=0.35] It is real tin.', takes: 3 },
  aria_bqjl0: { say: 'Back to the staple. [p=0.4] Paper is very forgiving.', takes: 3 },
  aria_yc99m1: { say: 'They have all stopped. [p=0.5] Even the knight.', speed: 0.9, takes: 5 },
  aria_goyk5y: { say: 'The tin knight has run down. [p=0.3] Turn the key in his back.', takes: 3 },
  aria_q1bttd: { say: 'Whose hand?', takes: 5 },
  aria_1yyrp: { say: 'The duck is far ahead. [p=0.2] Look at the key in its back. [p=0.35] It is slowing down.', takes: 3 },
  aria_1w4qxas: { say: 'A storm in a teacup. [p=0.3] I have heard of those. [p=0.1] Tip it over them.', takes: 3 },
  aria_baecv4: { say: 'Look up. [p=0.35] One of those stars is not a sticker. [p=0.3] Drive into it.', speed: 0.95, takes: 4 },
  aria_1wzgb5c: { say: 'There is a new dot on the map. [p=0.2] It is not a star. [p=0.45] It rattles.', takes: 5 },
  tobi_1p0igsd: { say: 'Is Gerald there? Is he happy? [p=0.35] Tell him I kept his charger.', takes: 4 },
  tock_1rc51r1: { say: 'Tonight is the Bedtime Cup. [p=0.2] Three races. Shelf, carpet, bed. [p=0.35] Then Lights Out.', takes: 4 },
  tock_d4nbcb: { say: 'At Lights Out, everything stops. Those are the rules. [p=0.35] The Hand made them.', takes: 4 },
  tock_1afeexr: { say: 'Drive into a striped tin. [p=0.15] Something pops out. [p=0.35] Use it wisely.', takes: 3 },
  tock_259gwi: { say: 'Or use it like that. [p=0.5] That also works.', takes: 5 },
  tock_yww6zl: { say: 'Race one! Down the Shelf to the floor. Mind the edge. [p=0.4] It is a long way down.', takes: 4 },
  tock_jg3pfo: { say: 'Race two! Across the Carpet Sea. [p=0.2] Watch for the train.', takes: 4 },
  tock_14du549: { say: 'Last race! Under the Bed. [p=0.3] It is dark, and it is nearly bedtime.', takes: 4 },
  tock_1jx0skx: { say: 'On the third tick, go! [p=0.2] Go on the tick, and you fly. Go early, and you spin.', takes: 4 },
  tock_rgz16: { say: 'First! A fine drive. [p=0.25] I would clap, [p=0.1] but my arms only go up.', takes: 5 },
  tock_1wd88tr: { say: 'Not first. [p=0.35] But you finished, and finishing is in the rules.', takes: 4 },
  tock_1q1gdoo: { say: 'The Bedtime Cup is yours! Here is the golden key. [p=0.35] Do not wind yourself with it.', takes: 4 },
  tock_h9lf43: { say: 'You are back! Wind me, would you? [p=0.35] Everybody else is too short.', takes: 5 },
  tock_1e5j9k7: { say: 'A duel! [p=0.15] One toy, one kart, one track. [p=0.35] I do love a duel.', takes: 4 },
  // ----- Kesh, the road that never stops (v0.18). Zara is dry and quick; short calls are shouted over an engine and start at once -----
  aria_frtzim: { say: 'Nothing down there stands still. [p=0.3] So I cannot land. [p=0.4] You will have to jump.', takes: 4 },
  aria_17hpvf6: { say: 'Wait for the green lamp, then jump. [p=0.35] I have done the sums twice.', takes: 3 },
  aria_1uku27r: { say: 'It is green. [p=0.6] It has been green for some time.', takes: 5 },
  zara_tmfm6z: { say: 'Something fell on my roof! [p=0.2] If it is a customer, be gentle with it!', speed: 1.04, takes: 4 },
  zara_1mzljnv: { say: 'Come to the middle wagon, my dear! Striped roof. [p=0.2] Mind the raiders.', speed: 1.03, takes: 3 },
  aria_ytkygm: { say: 'Those carts have engines. [p=0.35] This is the Sun Age. [p=0.2] Nobody builds an engine for four thousand years.', takes: 3 },
  aria_qjg99: { say: 'Do not fight them all. Push them over the side. [p=0.4] The sand is soft.', takes: 3 },
  zara_1p4c1bu: { say: 'They want my jars! A raider with a jar cannot fight. [p=0.1] Bump him!', speed: 1.06, takes: 4 },
  zara_uouhz8: { say: 'Zara. [p=0.35] I sell everything, [p=0.12] and I have never once stopped to do it.', takes: 4 },
  zara_u9cov5: { say: 'We keep ahead of the night. [p=0.2] Forty years now. [p=0.4] There is a Wyrm in the night.', takes: 4 },
  zara_1ui4ui0: { say: 'It eats anything that stands still. So nobody stands still. [p=0.4] It is very good for business.', takes: 4 },
  aria_1ks3kic: { say: 'Forty years without a night. [p=0.4] Then nobody young here has ever seen a star.', speed: 0.95, takes: 4 },
  zara_dwaevh: { say: 'A what, my dear?', takes: 5 },
  zara_1cgt5zt: { say: 'Take a sail buggy. [p=0.2] Push those rust carts off my road.', takes: 3 },
  zara_23ijyj: { say: 'No engine. [p=0.2] Engines are loud, and loud things get eaten. [p=0.3] The wind is free. [p=0.35] I checked.', takes: 4 },
  zara_ddfzw3: { say: 'Three pots. [p=0.3] My very worst. [p=0.3] Throw them at somebody.', takes: 4 },
  aria_1yzarqf: { say: 'Lean forward to pull ahead. Ease back to fall behind. [p=0.3] The wind does the rest.', takes: 3 },
  aria_qvhhn6: { say: 'Slide into them sideways. [p=0.35] It is rude, [p=0.1] and it works.', takes: 4 },
  aria_12pgwga: { say: 'The rock was not moving. [p=0.5] We were.', takes: 5 },
  zara_bz0quy: { say: 'That was my nephew\'s buggy. [p=0.45] He has another.', takes: 4 },
  zara_1i5cf3l: { say: 'That is three buggies. [p=0.25] I am counting. [p=0.3] I always count.', takes: 4 },
  zara_3c7j3e: { say: 'This one has a mattress on the front. [p=0.45] Do not thank me.', takes: 4 },
  zara_ljfed3: { say: 'Fished you out! [p=0.2] That is what the net is for. [p=0.35] You are the first to use it.', takes: 4 },
  aria_mdckfd: { say: 'A temple, far out on the right. Nine hundred steps. [p=0.35] Built for a light that fell from the sky.', speed: 0.95, takes: 3 },
  zara_aht8v: { say: 'Something shiny out on the sand! Quick, before it is behind us!', speed: 1.07, takes: 4 },
  zara_1h27sss: { say: 'Four carts gone, and my road is quiet. [p=0.45] I do not trust it.', takes: 4 },
  zara_1mzt4aj: { say: 'They have sent their cook! [p=0.2] Mind the pan. [p=0.35] And never try his soup.', speed: 1.04, takes: 4 },
  raxa_osa50j: { say: 'Convoy! [p=0.3] This is Captain Raxa. [p=0.25] I want your water wagon!', speed: 1.04, takes: 5 },
  raxa_1n1vh73: { say: 'My best rider against yours! [p=0.2] To the Needle! [p=0.25] The loser gives up a wagon.', speed: 1.04, takes: 4 },
  zara_kdv3la: { say: 'I do not have a best rider. [p=0.9] I have you. [p=0.4] Go on, my dear.', takes: 5 },
  zara_1qpdzwx: { say: 'Race Skid to the Needle. [p=0.25] Please win. [p=0.35] It is my wagon.', takes: 4 },
  raxa_n0te9z: { say: 'Skid! Take the short way! [p=0.25] Rules are for people who stand in queues!', speed: 1.05, takes: 4 },
  aria_1w00ozd: { say: 'He left the road. [p=0.25] That is cheating. [p=0.4] I have written it down.', takes: 4 },
  zara_6qx9ef: { say: 'You won! [p=0.2] He is giving you his hook. [p=0.3] A good loser. [p=0.3] I did not know they made those.', takes: 4 },
  zara_1cg88kt: { say: 'You lost my wagon. [p=0.35] I bought it back. The hook as well. [p=0.4] Do not ask what with.', takes: 4 },
  raxa_ybfwi0: { say: 'Fine! [p=0.45] Then I will come and take it myself!', speed: 1.02, takes: 5 },
  zara_178ax39: { say: 'Old Smoke has hooked us! Break the three chains!', speed: 1.08, takes: 4 },
  aria_xnofyc: { say: 'We are slowing down. Look behind us. The night is catching up.', speed: 1.08, takes: 5 },
  zara_18w5217: { say: 'One! Hit the next hook!', speed: 1.1, takes: 5 },
  zara_1pvpshg: { say: 'Two! We are picking up speed!', speed: 1.1, takes: 5 },
  aria_1oh4o1w: { say: 'The sand behind us is moving. [p=0.1] Something very large is under it.', speed: 1.05, takes: 5 },
  zara_13m0oeh: { say: 'All three! Now she is angry. [p=0.4] Good.', speed: 1.05, takes: 5 },
  aria_i99kk6: { say: 'Use the hook. Swing over to Old Smoke. Captain Raxa is on the deck.', speed: 1.04, takes: 3 },
  raxa_12p17eb: { say: 'Up here, hero! [p=0.2] Let us see how well you dance!', speed: 1.04, takes: 4 },
  aria_rkqox6: { say: 'The red wheel on the boiler. Hit it!', speed: 1.08, takes: 4 },
  zara_1f5hnoa: { say: 'Hold on, my dear. [p=0.3] I am going to drive into her.', takes: 4 },
  raxa_145twur: { say: 'My railing! [p=0.3] Do you know what a railing costs?', speed: 1.04, takes: 5 },
  raxa_7s4iup: { say: 'Hold on to something! [p=0.35] Not that! [p=0.2] That is mine!', speed: 1.04, takes: 5 },
  aria_vzohqq: { say: 'When her horn sounds, the deck tips. [p=0.35] Her crew forgets to hold on.', takes: 3 },
  raxa_1xy3wrk: { say: 'Skid! The buggy! [p=0.3] I am not losing. [p=0.35] I am leaving!', speed: 1.04, takes: 5 },
  raxa_1rjqeh0: { say: 'I will be back, [p=0.2] four thousand years ago!', speed: 1.04, takes: 5 },
  aria_1y4nutc: { say: 'She left her logbook. I will read it tonight. [p=0.3] All of it. [p=0.4] Twice.', takes: 4 },
  aria_nl3x3a: { say: 'It is coming up, right beside us. [p=0.3] That is the biggest thing I have ever counted.', speed: 1.03, takes: 4 },
  aria_1a7ig65: { say: 'There, between the plates on its back. [p=0.35] That is our Star Key.', takes: 3 },
  zara_qiesjk: { say: 'The Wyrm broke into the temple for that light. [p=0.35] It has been angry ever since.', takes: 3 },
  aria_47lfcy: { say: 'Drive up its tail and along its back. [p=0.15] Pull the key out.', speed: 1.04, takes: 3 },
  zara_1qz21ak: { say: 'Drive on it? [p=0.2] Nobody has ever sold me an idea that bad. [p=0.35] Go!', speed: 1.03, takes: 5 },
  aria_58k2em: { say: 'It dived. [p=0.3] It will come up again. [p=0.35] It always comes up again.', takes: 4 },
  aria_idz28u: { say: 'You have it! [p=0.35] Stuck in there like a splinter, all these years.', takes: 4 },
  zara_80r0ua: { say: 'It is looking at us. [p=0.4] It is not angry. [p=0.5] I have never seen it not angry.', speed: 0.94, takes: 5 },
  zara_jddwwc: { say: 'The big brake is at the front. Nobody has pulled it in forty years. [p=0.45] You do it.', speed: 0.96, takes: 4 },
  zara_cx6dx6: { say: 'So that is what standing still is like. [p=0.55] I do not think I can sell it.', speed: 0.94, takes: 5 },
  zara_zu5c1f: { say: 'The sun is going down. [p=0.35] It has never done that. [p=0.45] Should somebody stop it?', speed: 0.95, takes: 5 },
  aria_1hd6ca7: { say: 'Let it go. [p=0.35] It comes back. [p=0.45] I have counted.', speed: 0.92, takes: 5 },
  zara_tkq44: { say: 'Those little lights. [p=0.4] All of them. [p=0.45] Were they always there?', speed: 0.88, takes: 6 },
  aria_105hx5t: { say: 'Always. [p=0.5] They were only waiting for you to stop.', speed: 0.9, takes: 6 },
  aria_1e9g94o: { say: 'I have landed. [p=0.35] On ground that does not move. [p=0.45] I like Kesh very much now.', takes: 4 },
  zara_15i8vx9: { say: 'We drive again tomorrow, my dear. [p=0.3] But slowly. [p=0.4] And we stop for lunch.', takes: 5 },
  zara_3h80xp: { say: 'Smoke behind us! Rust carts!', speed: 1.12, takes: 5 },
  zara_e4690z: { say: 'Raiders on the left!', speed: 1.12, takes: 5 },
  zara_1vkljuk: { say: 'Raiders on the right!', speed: 1.12, takes: 5 },
  zara_9cdm3m: { say: 'They are on the roof! Push them off!', speed: 1.12, takes: 5 },
  zara_zu9f74: { say: 'My mother\'s bell. [p=0.5] She threw it in, so that we would have a reason to come back.', speed: 0.9, takes: 5 },
  zara_1b6in83: { say: 'The one with the orange flag wants a race. They do that now. [p=0.4] You started it.', takes: 4 },
  aria_1padl9p: { say: 'Kesh has changed while we were away. [p=0.35] The bazaar has grown wheels.', takes: 3 },
  aria_url717: { say: 'Dracofour has you. [p=0.25] He thinks this is a game. [p=0.4] Do not tell him otherwise.', takes: 4 },
  // ----- small ones that need an ear -----
  docent_1lb8yu0: 'A loan fee, then. A hundred and fifty. Do sign for it. [p=0.7] You sign exactly like them.',
  aria_1p549xx: { say: 'She is fine, Elder Mira. She is. [p=0.3] Abroad.', takes: 4 },
  magpie_1nszo11: { say: 'It was hot soup.', speed: 0.88, takes: 4 },
  magpie_sc0csb: { say: 'Wingmate, on your left. [p=0.1] Try to keep up.', speed: 0.94, takes: 3 },
  magpie_me0ghx: { say: 'This is as far as wings go, wingmate. [p=0.2] Bring soup.', speed: 0.95, takes: 3 },
  docent_19x9q6m: { say: 'Please return the exhibit to its case.', speed: 0.92, takes: 3 },
  mira_q17mpl: { say: 'The soup moved. [p=0.15] All of it. [p=0.2] To the left.', speed: 0.96, takes: 3 },
  mira_1qvac59: { say: 'That is not from here. Keep it out of the soup pot, and we will say no more.', speed: 0.96, takes: 3 },
  tobi_39og70: 'My wrench! Where? In the pond? Under it? How did you, [p=0.3] never mind!',
  brann_1h0cbpr: { say: 'Unidentified light, this is Glacius Sec, no. Never mind. [p=0.12] Hello, friend.', takes: 4 },
  aria_1ln0230: 'That gold ship is carrying the Dawnbreaker. Finders, keepers.',
  magpie_192iful: 'Oh! It bites!',
  kiri_1avnpva: 'It shouts, and things fall down. I do not like it. [p=0.5] Do it again.',
  nalu_1wr02pt: 'You healed with no leaves. Teach me. [p=0.4] No. Do not teach me.',
  nalu_1olzrec: 'The forest asks where you go when you become a star. [p=0.3] I said, shopping.',
  // ----- the arc (v0.19) -----
  aria_1jwg4xj: { say: 'If he reaches that gate first, [p=0.4] there will be nothing to come home to. [p=0.4] We find the keys before he does.', speed: 0.95, takes: 4 },
  aria_1m73hwn: { say: 'Five Star Keys keep that gate shut. [p=0.25] Somebody hid them on five worlds, [p=0.4] and never said why.', speed: 0.94, takes: 4 },
  aria_sbotql: { say: 'It is not from this century. [p=0.25] I am not sure it is from any. [p=0.6] Eleven freckles. [p=0.4] I counted. [p=0.4] I would have liked another number.', speed: 0.94, takes: 4 },
  aria_1imi3j9: { say: 'Nobody is kind with a splinter in their back. [p=0.4] Forty years. [p=0.4] I am sorry, large one.', speed: 0.93, takes: 5 },
  aria_1lan21x: { say: 'I read her logbook. [p=0.4] It is mostly about me. [p=0.6] Let us talk about something else.', speed: 0.94, takes: 4 },
  aria_54l107: { say: 'Something is shining at the very back. [p=0.25] It is not on my list. [p=0.9] It is on my list. [p=0.25] Eyes on the road.', speed: 0.95, takes: 4 },
  aria_1q1i1n8: { say: 'Good night, Sir Tock. [p=0.4] Somebody will wind you in the morning. [p=0.4] You have no idea how lucky that is.', speed: 0.92, takes: 4 },
  aria_18ptj0u: { say: 'My clock has stopped. [p=0.4] Five to midnight, on every clock. [p=0.25] I know this evening. [p=0.6] Last time I did not stay for the end.', speed: 0.93, takes: 4 },
  shade_1fzyihe: { say: 'And you, lamp. [p=0.6] You know why somebody stops an evening. [p=0.4] Tell them. [p=0.6] I never could.', speed: 0.92, takes: 5 },
  aria_ej06u: { say: 'It is a common name. [p=0.9] It is not a common name. [p=0.25] Come away.', speed: 0.93, takes: 5 },
  aria_1c2zjs5: { say: 'Tomorrow. [p=0.6] Yes. [p=0.4] I have never been to one of those.', speed: 0.92, takes: 5 },
  voss_h56jw5: { say: 'And she is in your hand. [p=0.4] Eleven times she carried you. [p=0.6] Ask her where she set you down, [p=0.25] the first time.', speed: 0.95, takes: 6 },
  aria_gj9lzv: { say: 'If my light goes out, [p=0.25] do not go back for it. [p=0.6] I know what going back costs.', speed: 0.92, takes: 5 },
  tobi_2je5jr: { say: 'Before I put her light in. [p=0.4] This was in the old hold. [p=0.4] Captain Raxa\'s logbook. [p=0.4] One page is folded down.', speed: 0.95, takes: 4 },
  tobi_1ku0h0y: { say: 'Turn eleven. [p=0.4] Same farm, [p=0.25] same farmer, [p=0.25] same old ship. [p=0.6] The Admiral says, do not hate the farmer. [p=0.4] The farmer never knows.', speed: 0.9, takes: 5 },
  tobi_1omnlrh: { say: 'It is the ship that asks for the day back. [p=0.6] Each time she gets it, the worlds are thinner. [p=0.9] What farmer?', speed: 0.9, takes: 5 },
  mira_v29w08: { say: 'Close it, Tobi. [p=0.6] Put her light in. [p=0.4] She folded that page herself. [p=0.4] She will get to it.', speed: 0.92, takes: 5 },
  aria_9ph8le: { say: 'It is me. [p=0.4] It was always me. [p=0.4] I fell on your farm nine thousand years ago. [p=0.25] And also on the morning we met. [p=0.6] Raxa wrote it down, and I folded the page for you. [p=0.4] Eleven times I have asked for this day back. [p=0.4] I will show you why, [p=0.25] on the way down.', speed: 0.92, takes: 5 },
  aria_10ul30e: { say: 'The fourth. [p=0.25] Look down. [p=0.25] A lantern, a small hill, a stone with your name. [p=0.4] The first time, I dropped you. [p=0.4] I have not dropped you since.', speed: 0.94, takes: 5 },
  mira_1p36j94: { say: 'She wanted one more day with you. [p=0.8] She has had twelve. [p=0.8] That is all it is.', speed: 0.9, takes: 4 }, // recorded in three calms; this is the middle one
  // ----- film lines that nobody had recorded before (v0.19) -----
  aria_1qm9jxk: { say: 'We were here, Captain, and never looked at the wall. [p=0.25] We come from thirty-one twenty-seven.', speed: 1, takes: 3 },
  aria_c9hekz: { say: 'We left home this morning, Captain. [p=0.4] In thirty-one twenty-seven.', speed: 1, takes: 3 },
  aria_12sq235: { say: 'Nose up! Keep her level!', speed: 1.1, takes: 4 },
  mira_168jkat: { say: 'This was my best soup pot. [p=0.25] Now it is a piece of a starship. [p=0.4] Mind you bring it back.', speed: 0.97, takes: 3 },
  tobi_1h6n9y6: { say: 'Dragon! [p=0.25] Weld here. [p=0.25] Small flame. [p=0.4] Small flame!', speed: 1.02, takes: 5 },
  tobi_1fpczu9: { say: 'Funny. [p=0.25] I am putting back parts I have never seen. [p=0.4] And I know where they all go.', speed: 0.97, takes: 4 },
  tobi_fivss: { say: 'Here goes. [p=0.4] Wake up, old ship. [p=0.6] Please wake up.', speed: 0.92, takes: 5 },
  aria_1f7gxn8: { say: 'He is flying! Look at him! [p=0.25] He has dropped it. [p=0.25] He has it again. [p=0.25] He is flying!', speed: 1.04, takes: 5 },
  ilse_15034mm: { say: 'Go! We will keep them busy. [p=0.25] And bring my tent back!', speed: 1.04, takes: 4 },
  // ----- Verdant (v0.19) -----
  aria_1dfxrq: { say: 'Something has caught us. [p=0.4] It is a flower. [p=0.4] It has teeth. [p=0.4] It is being gentle.', speed: 0.95, takes: 3 },
  aria_u8o3q7: { say: 'It will not let go. [p=0.25] Climb down. [p=0.4] I will keep a light on.', speed: 0.95, takes: 3 },
  nalu_5qj7l3: { say: 'Her breath takes the colour out of things. [p=0.4] Look at my hands.', speed: 0.96, takes: 3 },
  nalu_1jcrr57: { say: 'No blade is drawn under these trees. [p=0.25] The vine will hold yours. [p=0.4] It lets go when the forest says so.', speed: 0.96, takes: 3 },
  aria_42eb4x: { say: 'The vine is holding your weapon shut. [p=0.4] It has a pulse.', speed: 0.95, takes: 3 },
  nalu_1sngzj0: { say: 'The Blight is ink. [p=0.4] Only colour drives it out. [p=0.25] Five guardians carry five colours, [p=0.4] and none of them owes us anything.', speed: 0.97, takes: 3 },
  nalu_1qv00o8: { say: 'A colour cannot be taken. [p=0.25] It is given. [p=0.4] Go, and be judged.', speed: 0.95, takes: 3 },
  aria_1fnfyge: { say: 'Five guardians, no weapon, [p=0.25] and a storm. [p=0.4] I have had better briefings.', speed: 0.96, takes: 3 },
  nalu_1g5dh8a: { say: 'The vine has gone back into the ground. [p=0.4] It thinks well of you.', speed: 0.96, takes: 3 },
  aria_1skt6i3: { say: 'The flower is letting go. [p=0.4] I was beginning to think it would keep me.', speed: 0.95, takes: 3 },
  aria_4fdr3f: { say: 'We were not kind here, last time. [p=0.6] I would like to do it again, [p=0.25] properly.', speed: 0.93, takes: 4 },
  aria_9ednu5: { say: 'Eyes, in the ferns. [p=0.4] Get down and keep still. [p=0.4] It is deciding.', speed: 0.94, takes: 3 },
  aria_thfgqk: { say: 'Too fast. [p=0.4] It was closer than you think. [p=0.4] Wait.', speed: 0.95, takes: 3 },
  aria_cl1w47: { say: 'Do not move. [p=0.4] I am not even breathing, [p=0.25] and I do not breathe.', speed: 0.92, takes: 3 },
  aria_1u48voh: { say: 'It walked past you and did not strike. [p=0.4] That is a yes.', speed: 0.94, takes: 3 },
  aria_1xgy5md: { say: 'Drums, up at the Perch. [p=0.25] I think that is an invitation.', speed: 0.96, takes: 3 },
  kiri_90zw9g: { say: 'They do not talk to people who cannot keep time. [p=0.25] Listen first. [p=0.4] Then answer.', speed: 0.97, takes: 3 },
  kiri_1nq0oqq: { say: 'Slower. [p=0.25] Watch their heads. [p=0.25] The head goes down on the low drum.', speed: 0.97, takes: 3 },
  kiri_o7iu0s: { say: 'Huh. [p=0.4] They never let me have a drum.', speed: 0.97, takes: 3 },
  aria_2v2k8w: { say: 'The hive is dying. [p=0.4] But one drone keeps flying to the lake.', speed: 0.95, takes: 3 },
  aria_1yjt2h4: { say: 'It is showing you where the food is. [p=0.4] It has been showing somebody for days.', speed: 0.95, takes: 3 },
  aria_8sym8i: { say: 'There. The blue one. [p=0.4] Flowers that grow at the bottom of lakes. [p=0.4] This world.', speed: 0.95, takes: 3 },
  aria_1qawwwg: { say: 'Gold, all of them. [p=0.4] That hum is the nicest thing I have heard in any age.', speed: 0.94, takes: 3 },
  aria_dnp28k: { say: 'They call it the Quiet Ring. [p=0.4] Listen. [p=0.6] Something in there still has a heart.', speed: 0.93, takes: 3 },
  aria_q4tj8l: { say: 'The Quiet Ring. [p=0.4] Three of the Silent Ones still live. [p=0.25] Find the ones that breathe.', speed: 0.94, takes: 3 },
  aria_2xrz8t: { say: 'Zapachou has stopped. [p=0.4] He will not go nearer. [p=0.6] That one.', speed: 0.94, takes: 3 },
  aria_56ls9o: { say: 'It has lifted its hood. [p=0.4] Red. [p=0.6] I would kneel.', speed: 0.92, takes: 4 },
  aria_fmj8fx: { say: 'All three. [p=0.4] Nobody has been shown that light in my lifetime.', speed: 0.94, takes: 3 },
  aria_1epws: { say: 'That is not a hill. [p=0.6] And something is in its back that should not be.', speed: 0.94, takes: 3 },
  aria_11cd076: { say: 'Its ear is turning. [p=0.4] There. [p=0.25] A thorn of ink, as long as you are.', speed: 0.95, takes: 3 },
  aria_1wlkbmg: { say: 'It is kneeling. [p=0.4] Hold on to something.', speed: 0.95, takes: 3 },
  nalu_dsgero: { say: 'You went out alone. [p=0.6] You have come back with the forest behind you.', speed: 0.95, takes: 3 },
  aria_fnl894: { say: 'They have lowered their heads. [p=0.6] Not to me.', speed: 0.93, takes: 3 },
  aria_1jt5kir: { say: 'They are waiting on the bank. [p=0.4] None of them will drink that water.', speed: 0.95, takes: 3 },
  aria_1bdnnyr: { say: 'They have left its place free. [p=0.6] I am not going to say anything about that.', speed: 0.92, takes: 4 },
  aria_4qh75d: { say: 'Pumps. [p=0.25] In an age without machines. [p=0.4] Voss was here before us. [p=0.6] He was trying to get under her.', speed: 0.94, takes: 4 },
  aria_1s33wdz: { say: 'Half a stone face, [p=0.25] and what a nose. [p=0.4] Whoever that is, I am sorry.', speed: 0.95, takes: 4 },
  aria_95hse: { say: 'Nalu waits with his pot, at the gate of the grove. [p=0.4] They will follow you.', speed: 0.96, takes: 3 },
  nalu_1nsu0za: { say: 'Five colours. [p=0.4] Nobody has carried all five since my grandmother, [p=0.25] and she had help.', speed: 0.96, takes: 3 },
  aria_15nmo96: { say: 'They are going in ahead of you. [p=0.25] Stay inside their light.', speed: 0.95, takes: 3 },
  aria_y2ry4m: { say: 'The colour stops here. [p=0.4] This is what is left when it has eaten. [p=0.6] Scratches.', speed: 0.93, takes: 3 },
  nalu_nqemu3: { say: 'Whistle! The panther is fastest. [p=0.25] Keep the dark looking at him.', speed: 1.04, takes: 4 },
  nalu_gtf6q7: { say: 'Now the drums. [p=0.4] The slow one. [p=0.4] Slow her heart.', speed: 0.97, takes: 4 },
  nalu_qxk7pb: { say: 'The rope, Cloud-walker! [p=0.25] Pull!', speed: 1.06, takes: 5 },
  aria_2t6nba: { say: 'It is coming out of her. [p=0.25] Stand up. [p=0.25] The vine has let go.', speed: 0.97, takes: 4 },
  aria_1o3ompc: { say: 'Whistle. [p=0.25] Each of them has one blow of colour in it.', speed: 0.98, takes: 4 },
  aria_2igb7w: { say: 'They have done what they can. [p=0.6] The rest is yours.', speed: 0.93, takes: 4 },
  aria_yyq5pp: { say: 'Turn round. [p=0.4] Look at it go.', speed: 0.92, takes: 4 },
  nalu_ivv2lo: { say: 'She is standing. [p=0.6] I have never seen her stand.', speed: 0.92, takes: 5 },
  aria_1rfyvgt: { say: 'She was lying on it. [p=0.4] All this time she kept it from the ink.', speed: 0.92, takes: 4 },
  nalu_l5kghc: { say: 'Take the stone, Cloud-walker. [p=0.4] It fell from the sky. [p=0.25] Nothing near it could finish. [p=0.6] Not a storm. [p=0.6] Not a dying.', speed: 0.92, takes: 5 },
  aria_1tofznb: { say: 'The second key. [p=0.4] This is the year I fell from the sky. [p=0.4] She has lain on it since that night. [p=0.6] I never looked down.', speed: 0.92, takes: 5 },
  nalu_m3p550: { say: 'It is not leaving you. [p=0.4] It is staying with her. [p=0.6] That is a different thing.', speed: 0.92, takes: 4 },
  kiri_o75m0m: { say: 'I used to hunt. [p=0.4] Now I only [read](/ɹˈid/). [p=0.4] Three went through here this morning. [p=0.25] Find where they sleep.', speed: 0.97, takes: 3 },
  kiri_42lpwf: { say: 'All three. [p=0.4] You [read](/ɹˈid/) better than you fight. [p=0.4] Do not pull that face, it is praise.', speed: 0.97, takes: 3 },
  nalu_yptoui: { say: 'For me? [p=0.4] Chiefs do not wear flowers. [p=0.6] This chief does.', speed: 0.96, takes: 3 },
  nalu_8dfzcy: { say: 'Rain. [p=0.4] It has not stopped since the pumps came.', speed: 0.95, takes: 3 },
  aria_o3fg9n: { say: 'We have one Star Key. The second one is here on Verdant. [p=0.25] The forest is losing its colours, and something is eating them. [p=0.25] Five guardians can bring them back.', speed: 0.97, takes: 2 },
  aria_vmud5s: { say: 'We have three Star Keys. The fourth one is here on Nocturne. [p=0.25] Somebody has stolen the moon, and it never gets morning. [p=0.25] We are finding out who.', speed: 0.97, takes: 2 },
  // ----- Nocturne (v0.19) -----
  aria_ab93qq: { say: 'The road has gone dark. [p=0.4] And there is a window ahead. [p=0.4] A window. [p=0.25] In space.', speed: 0.95, takes: 3 },
  aria_1r6vj7o: { say: 'We are indoors. [p=0.4] Nobody has lit these candles for a long time. [p=0.4] They go out as we pass.', speed: 0.94, takes: 3 },
  aria_17q9kyo: { say: 'Look at that sky. [p=0.4] That is not a moon. [p=0.4] That is where a moon was.', speed: 0.93, takes: 4 },
  ves_ox6hcz: { say: 'Visitors, usually, knock.', speed: 0.97, takes: 3 },
  ves_158u4ui: { say: 'That was the Countess\'s window. [p=0.25] Nine hundred years old. [p=0.4] She will mention it.', speed: 0.98, takes: 3 },
  aria_13xeuga: { say: 'I used the door. [p=0.4] It was open.', speed: 0.95, takes: 3 },
  ves_wb6vj9: { say: 'Look up. [p=0.4] Somebody has taken the moon. [p=0.25] Without it, midnight cannot find us.', speed: 0.97, takes: 3 },
  ves_1e3hke1: { say: 'Nine hundred years at five to twelve. [p=0.6] We have stopped laying places for the missing.', speed: 0.96, takes: 3 },
  ves_1kpz6od: { say: 'Take my lantern. [p=0.25] Things remember their colours near it. [p=0.4] I have stopped looking, myself.', speed: 0.96, takes: 3 },
  aria_1jhm65y: { say: 'Oh. [p=0.4] The grass is green. [p=0.4] It was green all the time, [p=0.25] and nobody told it.', speed: 0.93, takes: 4 },
  lio_7pdr9d: { say: 'I am Lio. [p=0.25] I count the lanterns. [p=0.25] There are forty. [p=0.4] There are always forty.', speed: 0.97, takes: 3 },
  lio_1ahmneg: { say: 'I am not allowed out after dark. [p=0.4] It has always been dark. [p=0.4] I have never been out.', speed: 0.96, takes: 3 },
  ves_1teupc9: { say: 'Go with them, Lio. [p=0.25] Count something new. [p=0.4] It will do you good, or harm. [p=0.4] Go.', speed: 0.97, takes: 3 },
  aria_13gt1kp: { say: 'The moon was last seen over the pond. [p=0.4] Let us go and look at a pond.', speed: 0.96, takes: 3 },
  lio_1dmhd4w: { say: 'Forty-one. [p=0.4] That is not a number.', speed: 0.97, takes: 3 },
  lio_3uv94m: { say: 'Forty-two. [p=0.4] I am going to need a bigger slate.', speed: 0.97, takes: 3 },
  aria_7i0c2s: { say: 'The moon is in the water, and not in the sky. [p=0.4] That is not how reflections work.', speed: 0.95, takes: 3 },
  aria_1agb5wr: { say: 'And a ladder, [p=0.25] leaning on nothing. [p=0.4] Who needs a ladder that long?', speed: 0.95, takes: 3 },
  lio_uendxw: { say: 'It has forty rungs, [p=0.25] then forty more, [p=0.25] then ten. [p=0.4] I only have forty.', speed: 0.97, takes: 3 },
  aria_levsov: { say: 'Dive in. [p=0.4] I want to know what a reflection is lying on.', speed: 0.95, takes: 3 },
  aria_1ja44jt: { say: 'Colour. [p=0.4] All of it. [p=0.4] It was hiding down here with the moonlight.', speed: 0.93, takes: 3 },
  aria_16jrevc: { say: 'A glove. [p=0.25] Long, white, covered in silver dust. [p=0.4] Somebody held the moon in this.', speed: 0.94, takes: 3 },
  aria_1rv3x6g: { say: 'Three people here could reach the sky. [p=0.4] Let us show them a glove.', speed: 0.96, takes: 3 },
  dob_1n918u3: { say: 'That is my ladder, yes. [p=0.25] Somebody borrowed it. [p=0.4] People borrow a gravedigger\'s things, [p=0.25] and never say.', speed: 1, takes: 3 },
  dob_oppy56: { say: 'Me? [p=0.4] Up there? [p=0.4] I dig down. [p=0.4] I have never once dug up.', speed: 1, takes: 3 },
  dob_185j14o: { say: 'They are the drowned court. [p=0.4] They do not rest. [p=0.4] Watch. [p=0.25] Finger up. [p=0.6] [Shhh](/ʃːː/).', speed: 0.97, takes: 4 }, // the hiss is lengthened by hand, the voice says "shuh"
  dob_13ecxub: { say: 'There. [p=0.4] Asleep, standing. [p=0.4] It is the only peace they get.', speed: 0.96, takes: 3 },
  dob_1t8y52r: { say: 'Evening.', speed: 0.97, takes: 3 },
  aria_1pryjkh: { say: 'He looked up that ladder, and could not. [p=0.4] It was not Dob.', speed: 0.95, takes: 3 },
  ottoline_bl6wd0: { say: 'My glove! [p=0.25] I lost it nine hundred years ago, at five to midnight, [p=0.4] in the middle of a dance.', speed: 0.97, takes: 3 },
  ottoline_whumu4: { say: 'He danced beautifully, all in black. [p=0.4] And he left before the end. [p=0.4] Nobody leaves before the end.', speed: 0.96, takes: 3 },
  ottoline_w74572: { say: 'My ball ends at midnight. [p=0.25] So it has not ended. [p=0.4] Nine hundred years, [p=0.25] and the guests will not go home.', speed: 0.96, takes: 3 },
  ottoline_1gdbniz: { say: 'Hold your lantern as a lady holds a fan. [p=0.25] Now remind it of something. [p=0.4] Light likes to be reminded.', speed: 0.97, takes: 3 },
  ottoline_1uoc5s7: { say: 'Those are my steps. [p=0.25] Round and round this coach for nine centuries. [p=0.4] My poor feet.', speed: 0.96, takes: 3 },
  ottoline_1ibipm2: { say: 'And somebody has driven through my window. [p=0.4] It had only just become an antique.', speed: 0.97, takes: 3 },
  minna_1gwkyi1: { say: 'Do not lift that cloth. [p=0.25] It is not what you think. [p=0.6] Oh, [p=0.25] you have lifted it.', speed: 0.96, takes: 3 },
  minna_pg1dt6: { say: 'A spare moon. [p=0.4] Ninety years of work. [p=0.25] It goes up a hand\'s width, [p=0.4] and then it remembers it is brass.', speed: 0.97, takes: 3 },
  minna_1yqcq0e: { say: 'Lifting is easy. [p=0.25] Look at a thing and think: [p=0.25] up. [p=0.4] Staying up is the hard part.', speed: 0.97, takes: 3 },
  minna_1u9b5q9: { say: 'Every clock I have says five to twelve. [p=0.25] I wind them every morning. [p=0.4] There are no mornings. [p=0.4] I wind them anyway.', speed: 0.96, takes: 3 },
  aria_1kxopgr: { say: 'A dancer in black who left early, with one glove. [p=0.4] Lio, do we know a dancer in black?', speed: 0.95, takes: 3 },
  lio_1riaeek: { say: 'We know a castle nobody comes out of.', speed: 0.95, takes: 3 },
  aria_1yzw86c: { say: '[Use](/jˈuz/) Glow at the ladder. [p=0.25] Whoever climbed it has silver on their shoes.', speed: 0.95, takes: 4 },
  aria_voctpl: { say: 'There. [p=0.25] On tiptoe. [p=0.4] Somebody was trying to be quiet about stealing the moon.', speed: 0.94, takes: 3 },
  lio_1uta5pp: { say: 'It put you out. [p=0.4] They are cold, [p=0.25] and you are the only warm thing they have seen.', speed: 0.96, takes: 3 },
  aria_tpb91h: { say: 'Asleep on its feet, [p=0.25] head bowed. [p=0.4] Walk softly.', speed: 0.92, takes: 3 },
  aria_zln7yn: { say: 'They go straight up the wall. [p=0.4] Our thief does not use doors.', speed: 0.95, takes: 3 },
  lio_tcgk1c: { say: 'I am not allowed in castles. [p=0.25] I was not allowed out, either. [p=0.6] I am coming in.', speed: 0.97, takes: 3 },
  aria_ez8syx: { say: 'Look at the gate, [p=0.25] and think: [p=0.25] up.', speed: 0.95, takes: 3 },
  aria_sytbwa: { say: 'A ball, nine hundred years long. [p=0.4] When the music stops, nobody moves. [p=0.4] That includes you.', speed: 0.95, takes: 3 },
  aria_njuuu9: { say: 'They saw you. [p=0.4] We are at the door again. [p=0.4] I did not see how.', speed: 0.94, takes: 3 },
  aria_d6hssz: { say: 'Do not look away from them. [p=0.4] They only turn their heads when you are not looking.', speed: 0.93, takes: 3 },
  lio_19djmsy: { say: 'Their dresses are red! [p=0.25] And green! [p=0.4] I do not have numbers for colours.', speed: 0.97, takes: 3 },
  aria_1ouxum9: { say: 'Across. [p=0.4] Fourteen heads are turned towards us. [p=0.4] I did not see one of them move.', speed: 0.94, takes: 3 },
  aria_1w1uupa: { say: 'A suit of armour at the clock room door. [p=0.25] Your hands are free. [p=0.4] Knock first.', speed: 0.95, takes: 3 },
  aria_1sr79h: { say: 'It is not asleep. [p=0.4] There is nobody in there to sleep.', speed: 0.93, takes: 3 },
  aria_g3t9ng: { say: 'The helmet is off. [p=0.4] There is nothing under it. [p=0.6] It is still looking at you.', speed: 0.93, takes: 3 },
  aria_xa65nc: { say: 'Empty. [p=0.4] It stood guard so long that the armour learned to do it alone.', speed: 0.94, takes: 3 },
  aria_1augmff: { say: 'The other glove. [p=0.4] Jammed in the clock at five to twelve. [p=0.4] A pair, Lio.', speed: 0.94, takes: 3 },
  lio_1z0gxkv: { say: '[Two](/tˈuː/). [p=0.3] I know [two](/tˈuː/).', speed: 1.18, takes: 3 },
  aria_scgh1j: { say: 'He is at the top. [p=0.4] One more stair. [p=0.4] Lantern high.', speed: 0.94, takes: 3 },
  shade_1gnf7xe: { say: 'You brought a child and a lamp to the last evening there is. [p=0.4] Good. [p=0.6] Stay for it.', speed: 0.94, takes: 4 },
  shade_nwa16: { say: 'At midnight things end. [p=0.4] Dances. [p=0.25] Days. [p=0.25] People. [p=0.6] I have been to enough funerals.', speed: 0.93, takes: 4 },
  aria_1lc4tys: { say: 'More of him. [p=0.25] Light them up. [p=0.25] Only one of them has a colour.', speed: 1, takes: 3 },
  shade_1sr8i3e: { say: 'Then let it be late. [p=0.6] Take the key off the cloth. [p=0.4] Mind your fingers. [p=0.25] It pulls.', speed: 0.9, takes: 5 },
  shade_1vziarb: { say: 'Say goodnight to them for me. [p=0.6] I never learned how.', speed: 0.88, takes: 5 },
  aria_1dtzail: { say: 'That is the moon under there. [p=0.6] I am going to be quiet now.', speed: 0.92, takes: 4 },
  ves_kounit: { say: 'Twelve. [p=0.25] I counted. [p=0.4] It is tomorrow. [p=0.4] I had forgotten what it looked like.', speed: 0.97, takes: 4 },
  ottoline_z30wml: { say: 'Midnight. [p=0.4] Thank you all for coming. [p=0.4] Goodnight. [p=0.25] Goodnight. [p=0.25] You may go home now. [p=0.25] All of you.', speed: 0.95, takes: 4 },
  dob_118zq2y: { say: 'They are going to bed. [p=0.25] All of them. [p=0.25] I shall have nobody to hush. [p=0.25] I shall miss it.', speed: 1, takes: 4 },
  minna_pkd98n: { say: 'They are ticking. [p=0.25] Every one of them. [p=0.4] I am going to be late for everything.', speed: 0.98, takes: 4 },
  lio_1kszbeb: { say: 'One.', speed: 0.88, takes: 6 },
  aria_136l10f: { say: 'A new day. [p=0.4] Nobody here has had one for nine hundred years. [p=0.4] Give them a minute.', speed: 0.93, takes: 4 },
  lio_1trvnkj: { say: 'Will you come back tomorrow? [p=0.4] There is a tomorrow now. [p=0.4] I checked.', speed: 0.97, takes: 4 },
  ves_pi1ayh: { say: 'Keep the lantern. [p=0.4] We have a large one now.', speed: 0.96, takes: 3 },
  aria_12hewnq: { say: 'We left here in a hurry last time. [p=0.25] We left a thing or two undone. [p=0.4] The moon, for one.', speed: 0.95, takes: 3 },
  aria_l0tsy6: { say: 'Thank you, Zapachou. [p=0.4] One spark, and we are in colour again.', speed: 0.97, takes: 3 },
  aria_16sh57r: { say: 'He will not go past them. [p=0.4] He is as big as a house, [p=0.25] and he is right to wait.', speed: 0.95, takes: 3 },
  lio_1h4xaac: { say: 'Nine more! [p=0.25] I have never counted past forty. [p=0.4] I will have to learn new numbers.', speed: 0.97, takes: 3 },
  lio_on8vy7: { say: 'Sixty-four. [p=0.25] I have run out of slate. [p=0.4] I am writing on my sleeve.', speed: 0.97, takes: 3 },
  aria_39qs6t: { say: 'Somebody visits this stone. [p=0.4] Every evening. [p=0.4] On tiptoe.', speed: 0.93, takes: 4 },
  lio_1ldlwzo: { say: 'That one has your name on it. [p=0.6] I did not like to say.', speed: 0.95, takes: 4 },
  aria_lmcyq: { say: 'The ferryman\'s coin. [p=0.25] He has been one short for nine hundred years. [p=0.4] Shall we?', speed: 0.95, takes: 3 },
  ves_1qwr5kd: { say: 'Good morning. [p=0.4] I have been practising. [p=0.4] Good morning. [p=0.25] Good morning.', speed: 0.96, takes: 3 },
  lio_p5tl0l: { say: 'Two,', speed: 1.24, takes: 3 }, // slowly it sounds like "a do"
  lio_9d50eg: { say: 'Three. [p=0.4] It keeps happening.', speed: 0.95, takes: 4 },
  minna_1ahju68: { say: 'I shall keep the spare. [p=0.4] In case.', speed: 0.97, takes: 3 },
  ottoline_rwo0qi: { say: 'I could go home now. [p=0.4] I find I do not want to. [p=0.4] Is that not funny.', speed: 0.95, takes: 3 },
  aria_zsj0b: { say: 'Statues. [p=0.4] A whole court on the bottom, [p=0.25] looking up at the moon.', speed: 0.92, takes: 4 },
  lio_5wd1tb: { say: 'That one is not a lantern. [p=0.6] I do not count that one.', speed: 0.95, takes: 4 },
  voss_fvn8aq: { say: 'Four keys. [p=0.4] How kind of you to collect them for me, colonist.', speed: 0.97, takes: 4 },
  aria_1kzcxol: { say: 'It is a trap. [p=0.25] But we have to stop him. [p=0.25] If he opens the gate, time stops everywhere. [p=0.4] Off to Pyra.', speed: 0.97, takes: 3 },
  // ----- the last hour (v0.20): the page, the Walk, four keys, the Hill -----
  aria_c3wv1a: { say: 'Nothing to put down here. [p=0.3] The fifth I threw furthest of all, the first time. [p=0.25] Out of the circle. [p=0.35] To somebody who looks after things.', speed: 1, takes: 6 },
  aria_8l1j4x: { say: 'The second. [p=0.4] I am looking down, [p=0.2] this time. [p=0.4] And there: [p=0.2] that is your face they are carving.', speed: 0.95, takes: 5 },
  aria_f7d87e: { say: 'The second. [p=0.25] I am looking down, [p=0.1] this time. [p=0.25] And there: [p=0.15] that is your face they are carving. [p=0.3] They have made your nose too big.', speed: 1, takes: 6 },
  aria_ckmy9c: { say: 'You looked up. [p=0.4] You look up every time. [p=0.6] I never get used to it.', speed: 0.92, takes: 6 },
  aria_1pup22q: { say: 'A lantern, [p=0.2] a small hill, [p=0.2] a stone with your name. [p=0.6] The first time, [p=0.2] I dropped you. [p=0.6] I have not dropped you since.', speed: 0.87, takes: 8 },
  aria_1ys9iw5: { say: 'Then I stopped their evening, [p=0.2] so that it would not be over. [p=0.6] Nine hundred years.', speed: 0.774, takes: 8 }, // in the game: a third of af_bella, pace 0.72; only so does her voice fall at the end
  aria_yku13p: { say: 'They left the lanterns burning. [p=0.4] Forty. [p=0.4] A boy counts them. [p=0.6] Nobody has told him what they are for.', speed: 0.87, takes: 8 }, // it falls at the end: no stress on "for"
  aria_zkx0ln: { say: 'The fourth. [p=0.6] Look down.', speed: 0.87, takes: 5 },
  aria_jjardp: { say: 'Yes. [p=0.6] That is my fold. [p=0.6] Ask me at the Gate. [p=0.4] I will not joke there.', speed: 0.88, takes: 6 },
  tobi_14alhq5: { say: 'That was evidence!', speed: 1.08, takes: 6 },
  mira_1eu2j7p: { say: 'That was kindness. [p=0.6] It is not the same thing as the truth.', speed: 0.92, takes: 6 },
  aria_1mn294p: { say: 'You have not asked again. [p=0.4] Thank you. [p=0.6] I have had eleven turns to find the words. [p=0.6] I am still looking.', speed: 0.92, takes: 5 },
  aria_p7z6hp: { say: 'The logbook is back in my hold, [p=0.2] open at the fold. [p=0.6] Somebody is being patient with me.', speed: 0.93, takes: 5 },
  aria_9h1psh: { say: 'There is a page missing from that logbook. [p=0.4] I know which. [p=0.6] You should not have had to.', speed: 0.92, takes: 5 },
  voss_1vvnx32: { say: 'She knows that you know. [p=0.4] Good. [p=0.6] Then for once she fights me with her eyes open.', speed: 0.94, takes: 6 },
  voss_r0jgig: { say: 'You read it [p=0.2] and said nothing. [p=0.6] That is how she began, too.', speed: 0.94, takes: 6 },
  voss_1b1snib: { say: 'You tore a page out, [p=0.2] to spare her. [p=0.6] Now you know how it starts.', speed: 0.94, takes: 6 },
  aria_6dzu6e: { say: 'You showed me my own fold. [p=0.4] Nobody ever has. [p=0.6] Eleven times I have asked for this day back. [p=0.4] I will show you why, [p=0.2] on the way down.', speed: 0.92, takes: 5 },
  aria_ktor95: { say: 'Raxa wrote it down, [p=0.2] and I folded the page for you. [p=0.6] Eleven times I have asked for this day back. [p=0.4] I will show you why, [p=0.2] on the way down.', speed: 0.92, takes: 5 },
  aria_163ovwu: { say: 'You tore the page out. [p=0.4] I had folded it so that somebody would not. [p=0.6] Eleven times I have asked for this day back. [p=0.4] I will show you why, [p=0.2] on the way down.', speed: 0.92, takes: 5 },
  aria_n3upjh: { say: 'You asked. [p=0.6] This is the answer.', speed: 0.87, takes: 6 },
  aria_x2mf0w: { say: 'You waited. [p=0.6] This is what you waited for.', speed: 0.87, takes: 6 },
  aria_f06rir: { say: 'You tried to spare me this. [p=0.6] Nobody can.', speed: 0.87, takes: 6 },
  tobi_fy3f49: { say: 'I found a logbook in the old hold. [p=0.4] One page folded down. [p=0.6] Come away from the ship. [p=0.6] You should hear it.', speed: 0.9, takes: 6 },
  mira_tfa7mp: { say: 'Close it, Tobi. [p=0.6] She folded that page herself. [p=0.6] She will get to it.', speed: 0.9, takes: 6 },
  aria_9v1q64: { say: 'Four keys. [p=0.4] Five stones. [p=0.6] One more stone, for me. [p=0.6] It has been four every time. [p=0.6] I made sure.', speed: 0.91, takes: 6 },
  aria_13lr255: { say: 'The fifth I threw out of the circle, [p=0.2] where I would never have to fetch it. [p=0.6] With five, [p=0.2] this door shuts for good. [p=0.4] With four [p=0.2] it stays open a hand\'s width.', speed: 0.92, takes: 5 },
  aria_tq2ic8: { say: 'It is [me](/mˈi/). [p=0.6] It was always [me](/mˈi/). [p=0.9] I fell on your farm nine thousand years ago. [p=0.6] And also on the morning we met.', speed: 0.88, takes: 8 },
  aria_i89o0p: { say: 'A hand\'s width is enough for me to fall through and land on your farm. [p=0.6] On the morning you do not know me yet.', speed: 0.9, takes: 5 },
  aria_1kg4lcx: { say: 'We have four Star Keys. [p=0.4] Admiral Voss is waiting at the Void Gate. [p=0.4] He says he has waited eleven times.', speed: 0.95, takes: 4 },
  aria_tf0aqf: { say: 'Voss is beaten. [p=0.4] His hand was empty. [p=0.6] We have four Star Keys, [p=0.2] and I have something to say at the pedestals.', speed: 0.95, takes: 4 },
  aria_hq3cqh: { say: 'I am ARIA. [p=0.2] I am the mind of a starship, the Lumen. [p=0.4] I was asleep, [p=0.2] and those robots came to dig me out before anybody could wake me. [p=0.4] You were quicker.', speed: 0.96, takes: 5 },
  voss_eejvhm: { say: 'Walk with me. [p=0.4] I will not strike first. [p=0.6] I have not, [p=0.2] in eleven turns. [p=0.4] She keeps records.', speed: 0.95, takes: 6 },
  aria_1n1nopt: { say: 'He has not.', speed: 0.86, takes: 6 },
  voss_12nm9y3: { say: 'You stopped a convoy. [p=0.4] An old woman saw stars. [p=0.6] She has seen them for the first time [p=0.2] eleven times.', speed: 0.94, takes: 6 },
  voss_1knohzj: { say: 'You gave a castle its midnight. [p=0.6] Then your ship flew down [p=0.2] and put the evening back. [p=0.6] Eleven times.', speed: 0.94, takes: 6 },
  voss_oh4hw7: { say: 'Rain. [p=0.6] It comes from outside. [p=0.4] Somebody out there is paying for her days, [p=0.2] and has never heard of us.', speed: 0.93, takes: 6 },
  voss_7g1ibn: { say: 'I burned a town once, [p=0.2] and meant it. [p=0.4] It came back. [p=0.6] Ten times since, [p=0.2] I have only said the words. [p=0.6] That is what "again" makes of a man. [p=0.6] She is next.', speed: 0.94, takes: 8 },
  voss_1wu6q03: { say: 'Give me the four. [p=0.4] I ask the Heart one thing: [p=0.2] that the first time never happened. [p=0.6] No turns. [p=0.4] No farm beside a wreck. [p=0.4] No you. [p=0.6] It is the only clean way.', speed: 0.94, takes: 8 },
  voss_13g6gkw: { say: 'A farmer, [p=0.2] a thief [p=0.2] and a lizard. [p=0.6] Eleven turns, [p=0.2] and I never once counted the animals.', speed: 0.92, takes: 6 },
  voss_5l3n8o: { say: 'Count this. [p=2.1] Empty. [p=1.0] I have looked eleven times. [p=0.7] Ask her where the fifth is. [p=0.4] She has always known.', speed: 0.94, takes: 8 }, // the fist opens while he waits (js/walk.js): the word comes when there is something to see
  aria_1qdpxxr: { say: 'Four. [p=0.4] Bring them to the pedestals. [p=0.4] He is telling the truth. [p=0.6] I would rather say the rest there.', speed: 0.93, takes: 5 },
  aria_1nyytzs: { say: 'Take the four keys to the stone pedestals.', speed: 0.97, takes: 3 },
  aria_1vk5s1b: { say: 'Count your keys. [p=0.4] One of the five never rang true. [p=0.6] I cut it myself, [p=0.2] so that he had something to hold.', speed: 0.92, takes: 5 },
  aria_153b4a1: { say: 'There is rain coming through the Gate. [p=0.4] A hand\'s width of it. [p=0.6] It never used to bother me.', speed: 0.91, takes: 5 },
  voss_17v94ms: { say: 'You cost me my ship [p=0.2] and my best pilot.', speed: 0.94, takes: 5 },
  voss_foy73f: { say: 'You brought my Magpie home.', speed: 0.94, takes: 5 },
  voss_u9f8r4: { say: 'No. [p=0.6] It is always no. [p=0.4] Good. [p=0.4] I would have thought less of you.', speed: 0.93, takes: 8 },
  // ----- the ending with the true fifth key (v0.20): c1 to c15 of the story bible -----
  aria_1p3ywlu: { say: 'Five. [p=0.6] I have never seen [five](/fˈIv/). [p=0.6] I made [sure](/ʃˈʊɹ/) of that.', speed: 0.88, takes: 4 },
  aria_1c5luq4: { say: 'Put the fifth in, [p=0.2] and the first clock is whole for one stroke. [p=0.55] Then this door lets us out, [p=0.25] and never in.', speed: 0.92, takes: 4 },
  aria_1hwiip3: { say: 'No first morning, after this one. [p=0.45] Nobody on my roof. [p=0.7] I cannot do it. [p=0.5] [You](/jˈu/) will have to.', speed: 0.85, takes: 4 },
  aria_1b1sg9z: { say: 'Thank you. [p=0.8] Come with me as far as the morning. [p=0.5] There is a hill on the way that I have never shown you.', speed: 0.85, takes: 4 },
  aria_8wrsed: { say: 'The fifth. [p=0.4] Furthest of all, [p=0.15] out of the circle. [p=0.4] A child will catch it. [p=0.5] We have already said thank you.', speed: 0.89, takes: 4 },
  aria_112zzaj: { say: 'Twelve times I have gone down to that one. [p=0.5] That one does not know me yet. [p=0.6] I liked that part [too](/tˈu/) [much](/mˌʌʧ/).', speed: 0.92, takes: 4 },
  aria_qaf3v7: { say: '[Not](/nˈɑt/) [p=0.12] today.', speed: 0.92, takes: 4 }, // c7, quiet and dry, not sad: af_heart*0.8+af_nicole*0.2; it falls evenly, without a peak on "today"
  aria_zzvs10: { say: 'That one gets an ordinary morning. [p=0.55] I always wanted to give you one.', speed: 0.92, takes: 4 },
  aria_1270r5m: { say: 'This is your stop. [p=0.4] Yours is the morning after. [p=0.9] [Mine](/mˈIn/) too. [p=0.6] Move over.', speed: 0.94, takes: 4 },
  aria_57jra4: { say: 'The star that fell on Haven was us. [p=0.5] Twelve times. [p=0.45] It will not fall again. [p=0.55] I checked. [p=0.6] Once.', speed: 0.93, takes: 4 },
  aria_1e3da6a: { say: 'I was a circle. [p=0.35] Now I am a line. [p=0.4] A line has an end. [p=0.6] I find, [p=0.05] I do not mind.', speed: 0.87, takes: 4 },
  aria_18obkmp: { say: 'Thank you for waking me. [p=0.6] Every time. [p=0.8] Tomorrow I shall have to do it myself.', speed: 0.89, takes: 4 },
  lio_kftccz: { say: 'Lumen? [p=0.4] It is Lio. [p=0.4] I am at nine. [p=0.45] Is it meant to keep going?', speed: 1.0, takes: 4 }, // c13: a real question. The voice always sinks here, so the melody of "going" is redrawn before it speaks: 6 semitones up (work folder, voices/gen/melody.py)
  aria_1lp5uw9: { say: 'Yes, Lio. [p=0.45] That is the idea.', speed: 0.96, takes: 4 },
  aria_1c6hxnv: { say: 'Again? [p=0.55] No. [p=0.6] But sit down. [p=0.45] [I](/ˈI/) will tell it.', speed: 0.88, takes: 4 },
  aria_zrk1yr: { say: 'I did not go round last night. [p=0.4] I looked at the ceiling instead. [p=0.6] I do not have a ceiling.', speed: 0.95, takes: 4 },
  // ----- Earth, the people of today (js/earthyear.js) -----
  awa_13p8c7: { say: 'She is writing it by hand. [p=0.4] Nobody writes them by hand.', speed: 1, takes: 6 }, // R001
  awa_m4lu05: { say: 'No network. [p=0.4] Since twelve past four. [p=0.45] I have held it up. [p=0.4] I have stood on the bench.', speed: 1, takes: 5 }, // R002
  awa_11wn7oj: { say: 'I came off nights at four. [p=0.35] I walked out of the hospital and round one corner. [p=0.5] My street has cobbles. [p=0.5] It never had cobbles.', speed: 1, takes: 5 }, // R003
  awa_1tlguvr: { say: 'Not one car in this street is younger than my mother.', speed: 0.97, takes: 6 }, // R004
  aria_43zjb1: { say: 'She is right. [p=0.45] I had the hour to the minute. [p=0.5] I did not think to ask the year.', speed: 0.95, takes: 6 }, // R005
  awa_7iz74l: { say: 'White light, [p=0.1] over the roofs. [p=0.4] The football court. [p=0.45] That is where they end up, [p=0.2] the ones who are tired of walking in circles.', speed: 1, takes: 5 }, // R006
  awa_1xfy4ys: { say: 'That lamp has been dying since twelve past four. [p=0.55] It cannot manage it.', speed: 0.97, takes: 6 }, // R074
  awa_1ka6aqh: { say: 'There is a light under that door. [p=0.45] Somebody in there is still trying. [p=0.5] Start with him.', speed: 0.97, takes: 6 }, // R075
  yanis_n964m4: { say: 'Two minutes late. [p=0.25] First time in my life. [p=0.3] I start at four. [p=0.35] I have been two minutes late [p=0.1] for nine hours.', speed: 1, takes: 6 }, // R007
  yanis_i10vs1: { say: 'My boss is in there, baking. [p=0.25] I can smell it. [p=0.25] I cannot find the door. [p=0.45] The door was on a street.', speed: 1, takes: 6 }, // R008
  kim_9xv3db: { say: 'I have an examination at eight. [p=0.35] It has been twelve past four for my whole revision. [p=0.5] I have never been so ready.', speed: 1, takes: 6 }, // R009
  kim_s556u5: { say: 'Three per cent. [p=0.45] If it dies I shall have to remember things.', speed: 1, takes: 6 }, // R010
  lurdes_19s5xyf: { say: 'The dog wanted to go out. [p=0.35] At four. [p=0.45] Then he went home without me. [p=0.55] I blame the dog.', speed: 1, takes: 6 }, // R011
  street_mxlud6: { say: 'She has been asleep for six minutes. [p=0.45] Six. [p=0.55] Touch that horn and I will find you.', speed: 0.97, takes: 6, v: 6 }, // R012
  street_12otpna: { say: 'One pizza. [p=0.3] Fourth floor, [rue](/ɹˈu/) [des](/dA/) [Deux](/dˈə/) [Villes](/vˈiəl/). [p=0.4] There is no fourth floor. [p=0.4] There is hardly a [rue](/ɹˈu/).', speed: 1, takes: 6, v: 7 }, // R013
  bakary_1of05uk: { say: 'I am the four twenty relief. [p=0.4] I take over here. [p=0.45] She has never been late. [p=0.4] Not once in thirty-one years. [p=0.55] So I wait.', speed: 1, takes: 6 }, // R014
  bakary_56svxb: { say: 'A bus went by an hour ago with nobody driving. [p=0.5] I did not get on. [p=0.5] I have rules.', speed: 1, takes: 6 }, // R015
  deniz_1tuxot5: { say: 'A pole jumped the wire, right here. [p=0.35] I saw the driver get out. [p=0.35] I saw the bus leave. [p=0.4] I had a spanner in my teeth. [p=0.45] I could not shout.', speed: 1, takes: 6 }, // R016
  ines_18kl8rv: { say: 'Mine is electric: [p=0.1] nine hours to cool. [p=0.3] His burns wood: [p=0.1] three days. [p=0.4] We are both still waiting. [p=0.45] It is the first thing we have agreed on.', speed: 1, takes: 6 }, // R017
  ines_mtavwr: { say: 'I came out for a coffee. [p=0.4] The machine is a horse trough. [p=0.45] I would like that noted.', speed: 1, takes: 6 }, // R018
  awa_1ak3tk0: { say: 'Network. [p=0.5] Thirty messages. [p=0.6] All sent at twelve past four.', speed: 0.96, takes: 6 }, // R019
  aria_y0lbgw: { say: 'That street has come home. [p=0.55] Do not ask me from where.', speed: 0.95, takes: 6 }, // R020
  aria_85liup: { say: 'She has a thermometer. [p=0.5] I [like](/lˈIk/) [her](/hɜɹ/).', speed: 0.97, takes: 6 }, // R021
  ines_kl8dzr: { say: 'Sixty degrees an hour ago. [p=0.35] Forty now. [p=0.5] It is cooling. [p=0.5] Nothing has cooled all night.', speed: 0.97, takes: 6 }, // R022
  ines_1ph0wx5: { say: 'So something has finished. [p=0.5] Things cool when they are finished.', speed: 0.95, takes: 6 }, // R023
  odile_13exnlh: { say: 'It is longer than it was. [p=0.3] Eighteen metres. [p=0.45] I shall still be on time.', speed: 1, takes: 6 }, // R024
  marius_meo2uo: { say: 'The board is a screen now. [p=0.35] It says the same thing. [p=0.5] In orange.', speed: 1, takes: 6 }, // R025
  colette_1046hx4: { say: 'A machine. [p=0.4] It prints. [p=0.45] Good. [p=0.5] I was running out of pencil.', speed: 1, takes: 6 }, // R026
  basile_1d31pq2: { say: 'They have put a glass door on my kiln [p=0.1] and a notice beside it. [p=0.6] I have not [read](/ɹˈɛd/) the notice.', speed: 1, takes: 6 }, // R027
  emile_1sm0vhh: { say: 'There is a sign on the bridge now. [p=0.45] No cattle. [p=0.6] I have not shown it to them.', speed: 1, takes: 6 }, // R028
  leonie_6eqmxb: { say: 'It looks the way it did when I was fourteen. [p=0.6] I did not like it then either.', speed: 1, takes: 6 }, // R029
  leonie_1fza7nz: { say: 'They have paved it. [p=0.45] Under my chair. [p=0.55] While I sat.', speed: 1, takes: 6 }, // R030
  awa_1wpylqj: { say: 'Second floor. [p=0.4] That is my kitchen. [p=0.5] I left the window open.', speed: 0.97, takes: 6 }, // R031
  leonie_w4kvbf: { say: 'You are never at home. [p=0.1] You.', speed: 0.92, takes: 6 }, // R032
  awa_18q29ia: { say: 'You went down three floors for jam. [p=0.5] In the dark.', speed: 0.97, takes: 6 }, // R033
  awa_9wtvyf: { say: 'The top floor never turns the lamp off. [p=0.5] On nights I can see it from the ward. [p=0.55] I [look](/lˈʊk/) [for](/fˌɔɹ/) it.', speed: 0.9, takes: 6 }, // R034
  radio_1fgacmp: { say: 'Listeners on the boulevard report colour. [p=0.5] We repeat: [p=0.3] colour. [p=0.5] Please do not stare. [p=0.55] It has had a long night.', speed: 1, takes: 6 }, // R035
  radio_yyakkj: { say: 'Network has returned to parts of the town. [p=0.45] Your messages are arriving. [p=0.5] They are all from twelve past four. [p=0.7] Yes. [p=0.4] We know what they say.', speed: 1, takes: 6 }, // R036
  radio_19qvvk9: { say: 'The screens at the stops now [read](/ɹˈid/) "next bus", [p=0.3] and then nothing. [p=0.6] We find that honest.', speed: 1, takes: 6 }, // R037
  street1_8vxnci: { say: 'My telephone says twelve past four. [p=0.35] The church says twelve past four. [p=0.45] For once they agree, [p=0.15] and I hate it.', speed: 1, takes: 4 }, // R038
  street2_8vxnci: { say: 'My telephone says twelve past four. [p=0.35] The church says twelve past four. [p=0.45] For once they agree, [p=0.15] and I hate it.', speed: 1, takes: 4 }, // R038
  street1_fjz6t: { say: 'I parked here. [p=0.5] There [was](/wˈʌz/) a here.', speed: 0.98, takes: 6 }, // R039
  street2_fjz6t: { say: 'I parked here. [p=0.5] There [was](/wˈʌz/) a here.', speed: 0.98, takes: 6 }, // R039
  street1_1nyenk: { say: 'The cash machine is a wall. [p=0.45] I put my card into a wall.', speed: 1, takes: 4 }, // R040
  street2_1nyenk: { say: 'The cash machine is a wall. [p=0.45] I put my card into a wall.', speed: 1, takes: 4 }, // R040
  street1_1snejtt: { say: 'A man in a hat asked me what my shoes were for.', speed: 1, takes: 4 }, // R041
  street2_1snejtt: { say: 'A man in a hat asked me what my shoes were for.', speed: 1, takes: 4 }, // R041
  street1_mddrye: { say: 'Lights on. [p=0.3] Fridge on. [p=0.45] It is still twelve past four. [p=0.5] One thing at a time.', speed: 1, takes: 4 }, // R042
  street2_mddrye: { say: 'Lights on. [p=0.3] Fridge on. [p=0.45] It is still twelve past four. [p=0.5] One thing at a time.', speed: 1, takes: 4 }, // R042
  street1_1uf3kri: { say: 'My street is back. [p=0.4] It was only gone nine hours. [p=0.5] I have complained about less.', speed: 1, takes: 4 }, // R043
  street2_1uf3kri: { say: 'My street is back. [p=0.4] It was only gone nine hours. [p=0.5] I have complained about less.', speed: 1, takes: 4 }, // R043
  street1_5ie3vg: { say: 'They have painted a bicycle on the road. [p=0.4] Flat. [p=0.55] Somebody should tell it.', speed: 1, takes: 4 }, // R044
  street2_5ie3vg: { say: 'They have painted a bicycle on the road. [p=0.4] Flat. [p=0.55] Somebody should tell it.', speed: 1, takes: 4 }, // R044
  street1_1ceqlkw: { say: 'It says "next bus". [p=0.5] It has said "next bus" for some time.', speed: 1, takes: 4 }, // R045
  street2_1ceqlkw: { say: 'It says "next bus". [p=0.5] It has said "next bus" for some time.', speed: 1, takes: 4 }, // R045
  kim_1blyj4v: { say: 'It does telephones? [p=0.4] Leave it with me. [p=0.4] I shall feed it.', speed: 1, takes: 6 }, // R046, a real question: the melody of "telephones" is redrawn so that it rises (work folder, voices/gen/melody.py)
  street1_ljzjep: { say: 'Seven per cent. [p=0.4] From a small animal. [p=0.5] I have paid more for less.', speed: 1, takes: 4 }, // R047
  street2_ljzjep: { say: 'Seven per cent. [p=0.4] From a small animal. [p=0.5] I have paid more for less.', speed: 1, takes: 4 }, // R047
  yanis_a88rv2: { say: 'Left at the bakery! [p=0.05] The lit one!', speed: 1.03, takes: 6 }, // R048
  bakary_140sm1x: { say: 'Round her! [p=0.1] She will not move for anybody!', speed: 1.1, takes: 6 }, // R049
  awa_1wappjq: { say: 'You look as if you had been up all night.', speed: 0.96, takes: 6 }, // R050
  street1_luesnp: { say: 'Is that a spear? [p=0.5] On a Wednesday.', speed: 1, takes: 4 }, // R051, a real question: the melody of "spear" is redrawn so that it rises (work folder, voices/gen/melody.py)
  street2_luesnp: { say: 'Is that a spear? [p=0.5] On a Wednesday.', speed: 1, takes: 4 }, // R051, a real question: the melody of "spear" is redrawn so that it rises (work folder, voices/gen/melody.py)
  bakary_2uv4ak: { say: 'No ticket? [p=0.45] Sit down. [p=0.5] I did not see you.', speed: 1, takes: 6 }, // R052, a real question: the melody of "ticket" is redrawn so that it rises (work folder, voices/gen/melody.py)
  bakary_16bzab9: { say: 'Not the first seat. [p=0.35] She is asleep. [p=0.5] Thirty-one years. [p=0.5] Let her.', speed: 0.97, takes: 6 }, // R053
  kim_1aelwun: { say: 'Eight o\'clock. [p=0.3] Room two hundred and four. [p=0.45] I knew all of it at twelve past four.', speed: 0.97, takes: 6 }, // R054
  lurdes_zms0n2: { say: 'Who gilded that road? [p=0.45] No brush. [p=0.35] No patience. [p=0.55] It will last, [p=0.1] mind.', speed: 1, takes: 6 }, // R055
  yanis_1egh61s: { say: 'Still warm. [p=0.3] The first since yesterday. [p=0.45] Do not tell him I gave them away.', speed: 0.97, takes: 6 }, // R056
  street1_14m4ef8: { say: 'On time. [p=0.5] They will be wanting a medal.', speed: 1, takes: 4 }, // R057
  street2_14m4ef8: { say: 'On time. [p=0.5] They will be wanting a medal.', speed: 1, takes: 4 }, // R057
  street1_x958mu: { say: '[Bonjour](/bɑnʒˈʊɹ/). [p=0.5] No. [p=0.3] I take it back. [p=0.45] Too early.', speed: 1, takes: 6 }, // R058
  street2_x958mu: { say: 'Bonjour. [p=0.5] No. [p=0.3] I take it back. [p=0.45] Too early.', speed: 1, takes: 6, v: 1 }, // R058
  bus_1w5f6iv: { say: 'Next stop: [p=0.3] the station. [p=0.6] Change here for everywhere else.', speed: 1, takes: 6 }, // R059
  aria_rk3qlr: { say: 'A bus. [p=0.4] Bread. [p=0.45] People who are late for small things. [p=0.6] So this is an ordinary morning. [p=0.6] I have [read](/ɹˈɛd/) about them.', speed: 0.95, takes: 6 }, // R060
  street1_1gp382k: { say: 'They put anything in front of the station now.', speed: 1, takes: 4 }, // R061
  street2_1gp382k: { say: 'They put anything in front of the station now.', speed: 1, takes: 4 }, // R061
  street1_13cacb: { say: 'Do not move it. [p=0.25] I am filming. [p=0.35] Nobody move it.', speed: 1.03, takes: 4 }, // R062
  street2_13cacb: { say: 'Do not move it. [p=0.25] I am filming. [p=0.35] Nobody move it.', speed: 1.03, takes: 4 }, // R062
  aria_1mnjcyu: { say: 'They are all filming. [p=0.4] Nobody will believe them. [p=0.55] Good.', speed: 0.96, takes: 6 }, // R063
  lurdes_1mld8jf: { say: 'He never likes anybody. [p=0.45] He likes [that](/ðˈæt/). [p=0.5] I do not know what that is.', speed: 1, takes: 6 }, // R064
  street_w9asih: { say: 'She slept. [p=0.4] Four hours. [p=0.4] I am a new man. [p=0.5] I shall be an old one by noon.', speed: 1, takes: 6, v: 6 }, // R065
  deniz_tkt5qw: { say: 'Wire is up over the gold. [p=0.3] Do not thank me. [p=0.35] Thank the gold. [p=0.4] It holds a bolt.', speed: 1, takes: 6 }, // R066
  ines_16ocjts: { say: 'Not him. [p=0.35] He has never fired anything [that](/ðˈæt/) thin. [p=0.5] Nobody has.', speed: 1, takes: 6 }, // R067
  ines_lkaqtg: { say: 'A piece has come off. [p=0.3] There, by the wheel. [p=0.4] May I? [p=0.55] I should know every white there is. [p=0.45] I do not know this one.', speed: 0.95, takes: 6 }, // R068, a real question: the melody of "May I" is redrawn so that it rises (work folder, voices/gen/melody.py)
  aria_1agsq3f: { say: 'Keep it. [p=0.5] It is yours anyway.', speed: 0.95, takes: 6 }, // R069
  awa_grnp5s: { say: 'Do not ring. [p=0.4] The top floor is asleep. [p=0.55] At last.', speed: 0.95, takes: 6 }, // R070
  street_13gxr9c: { say: 'I plead in Paris at nine. [p=0.35] The train is at five. [p=0.5] I have never been so well prepared, [p=0.2] or so far from Paris.', speed: 1, takes: 6, v: 8 }, // R071
  street_1dsq4vl: { say: 'Night duty. [p=0.4] Nobody has rung since twelve past four. [p=0.45] I have put the cough syrups in order. [p=0.55] Twice.', speed: 1, takes: 6, v: 9 }, // R072
  street_1tmxg6p: { say: 'Mind your step. [p=0.4] The street has worn through, [p=0.2] like a sock. [p=0.5] That is the old one, [p=0.15] underneath. [p=0.55] Nobody mends anything any more.', speed: 0.98, takes: 8, v: 4 }, // R076
  street_c3kgvq: { say: 'You are the first face at this hatch tonight. [p=0.4] You need nothing. [p=0.35] Nobody does. [p=0.5] They only want it lit.', speed: 0.97, takes: 6, v: 9 }, // R073
  // ----- Verdant, goal lines proposed to Forest (v0.19) -----
  aria_1ol27k7: { say: 'Nalu says a panther lives in the deep ferns. [p=0.4] Crouch, [p=0.25] and let it look at you.', speed: 0.96, takes: 3 },
  aria_13s9els: { say: 'There is a hill in our way. [p=0.4] It was not there this morning.', speed: 0.95, takes: 3 },
  aria_1iznwom: { say: 'The guardians know the way. [p=0.4] Go where they go.', speed: 0.95, takes: 3 },
  aria_gl0815: { say: 'It rings. [p=0.4] They all ring. [p=0.6] It is a tune, [p=0.25] and the ghosts know the words.', speed: 0.94, takes: 4 },
  aria_lrnrya: { say: 'Paw prints, [p=0.25] coming out. [p=0.4] The crypt was opened from the inside, [p=0.25] by a cat. [p=0.6] Of course it was.', speed: 0.95, takes: 4 },
  dob_1fpc3rk: { say: 'Biscuit! [p=0.6] Three hundred years [p=0.25] I have been putting milk out.', speed: 0.96, takes: 5 },
  aria_1tdlb5e: { say: 'Space broke for a moment, [p=0.2] and now we are as small as toys. [p=0.45] Win the cup of the toy box, [p=0.2] and we can fly on.', speed: 0.95, takes: 8 },
  mira_ckm3a0: { say: 'Over here.', speed: 0.98, takes: 6 },
  tobi_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
  brann_ckm3a0: { say: 'Over here.', speed: 0.98, takes: 6 },
  oren_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
  nalu_ckm3a0: { say: 'Over here.', speed: 0.95, takes: 6 },
  kiri_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
  zara_ckm3a0: { say: 'Over here.', speed: 0.98, takes: 6 },
  ves_ckm3a0: { say: 'Over here.', speed: 0.95, takes: 6 },
  lio_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
  ilse_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
  dex_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
  ilo_ckm3a0: { say: 'Over here.', speed: 1, takes: 6 },
};
// The rules for everything that is not listed.
exports.spoken = text => {
  if (/^It likes your .*Real iron/.test(text)) return 'It likes that. Real iron. Nobody here has made real iron in two hundred years.';
  return text.replace(/^["“]|["”]$/g, '').replace(/^\{name\}[.?!]\s*/, '').replace(/,? \{name\}(?=[.,?!:])/g, '').replace(/^\.\.\.\s*/, '').replace(/\s*\.\.\.\s+(?=[A-Z])/g, ' [p=0.5] ').replace(/\s*\.\.\.\s*/g, ', [p=0.35] ').replace(/,\s*(\[p=[\d.]+\])?\s*$/, '.').trim(); // a word in capitals stays: the model stresses it
};
exports.wording = l => { const s = exports.SAY[l.id], d = typeof s === 'string' ? { say: s } : s || {}; return { say: d.say || exports.spoken(l.text), speed: d.speed || 1, pitch: d.pitch || 0, takes: d.takes || 1, ...(d.cut ? { cut: d.cut } : {}), ...(d.wind ? { wind: d.wind } : {}) }; }; // cut: [word, seconds]: the sound breaks off so long after that word begins; wind: clockwork runs down, pitch and pace sink over so many last seconds
