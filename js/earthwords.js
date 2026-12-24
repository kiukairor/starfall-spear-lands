// EARTH, every line that is spoken there: EW.E001 = [who, text]. Nobody on Earth is ever cheerful; the highest praise is "not bad".
// 'street' is anybody (street1 to street4 are four voices for them); 'radio' is the one presenter who is still awake. The child has no line.
// The lines are pairs like everywhere in the game, so each can be recorded and moved about freely (js/voice.js).
// A third thing behind the text marks what is always said: what tells you what to do, and what a later line or the ending builds on. It answers: still to be done, still true, still about this place? (remark, js/kiln.js)

Object.assign(CHARACTERS, {
  colette: { name: 'Colette', title: 'Parking warden', color: '#d9c07a', icon: '' },
  basile: { name: 'Basile', title: 'Kiln master', color: '#e0a868', icon: '' },
  odile: { name: 'Odile', title: 'Bus driver, line one', color: '#b8c8d8', icon: '' },
  marius: { name: 'Marius', title: 'Head porter', color: '#c8a88a', icon: '' },
  sana: { name: 'Sana', title: 'Captain of the roof', color: '#d8b8a0', icon: '' },
  pym: { name: 'Mr Pym', title: 'Bridge keeper', color: '#a8b4c4', icon: '' },
  tosca: { name: 'Tosca', title: 'Boatwoman', color: '#a4bcb4', icon: '' },
  aldo: { name: 'Signor Aldo', title: 'Clerk of Found Things', color: '#c4bca4', icon: '' },
  emile: { name: 'Émile', title: 'Herdsman', color: '#c89878', icon: '' },
  haru: { name: 'Haru', title: 'Keeper of the bell', color: '#c0b0c8', icon: '' },
  leonie: { name: 'Léonie', title: 'Number nine, rue des Deux Villes', color: '#d0c4b4', icon: '' },
  radio: { name: 'Radio Night', title: 'Twelve minutes past four', color: '#d8b070', icon: '' },
  sleeper: { name: 'Somebody asleep', title: '', color: '#a0a4ac', icon: '' },
  street: { name: 'Somebody', title: '', color: '#c4c8cc', icon: '' },
});
for (let i = 1; i < 5; i++) CHARACTERS['street' + i] = CHARACTERS.street;

const EW = {
  // Voss's hand (in `voss`, after ARIA's "Twelve, Admiral. You never could count.")
  E001: ['aria', 'The fifth key, Admiral. Open your hand.'], // he is beaten
  E002: ['voss', 'I have looked. Eleven times. In every age, under every stone. It was never there.'],
  E003: ['aria', 'No. That one I threw furthest of all. Out of the circle. To somebody who looks after things.'],
  E004: ['aria', 'Four keys will open it this far. It is enough. Do you hear that? That is rain.'], // the Gate opens a hand's width
  // Arrival
  E005: ['aria', 'It is twelve minutes past four, on a Tuesday. I have never been anywhere so exact.'], // touching down
  E006: ['aria', 'Limoges. France. Earth. Forty-five degrees fifty north. And raining, which nobody warned me about.'],
  E007: ['colette', 'You cannot leave that here.'], // she is already there
  E008: ['colette', 'Taxi rank. Taxis only. That is not a taxi. I do not know what that is, and I have a box for it anyway.'],
  E009: ['aria', 'She has given us a ticket. Date: Tuesday. Time: twelve past four. Offence: "other".'], // the ticket
  E010: ['colette', 'My shift ends at five. It has been twelve past four for... bof. A long while. Do not be here at five.'],
  E011: ['aria', 'Take a car. Nobody here has locked one in a long time. We will bring it back. More or less.'], // goal of `e_ticket`
  E012: ['aria', 'Stop. Look down. Those are stars. Under the street.', () => earthStep() === 'e_ticket' && earthEdgeNear(CROWD.hx, CROWD.hz, 30)], // the first seam
  E013: ['aria', 'This town has been dropped, like a plate. And somebody has mended it with the wrong pieces.', () => dawnK() < 0.5],
  E014: ['aria', 'That part of the town should be on the ground. ... One window is lit. Somebody is awake up there.', () => !earthProg().fin && dawnK() < 0.5], // looking up
  E015: ['aria', 'I have drawn you a map. The dots are lamps. Where a lamp still burns, somebody is still trying. You are the smudge.', () => !!MAPV.big], // the first time M is pressed
  // ARIA in the town (once each, in passing, with `remark`)
  E016: ['aria', 'Begun in twelve seventy-three. Finished in eighteen eighty-eight. Six hundred and fifteen years. I like these people already.'], // the cathedral
  E017: ['aria', 'Seven arches, no two the same. One half of this town built it so as not to need the other half\'s bridge. It was two towns once. It has practice at this.'], // the old bridge
  E018: ['aria', 'Three hundred and twenty-eight small pictures of things to eat. A fish. A hare. A cabbage. It is the most honest sign I have ever read.'], // the market's band of pictures
  E019: ['aria', 'Four clocks. Four metres across. All four wrong, and all four agree. That is worse than one.'], // under the tower
  E020: ['aria', 'Slowly. They are grumpy, not skittles.'], // the first time the car slows by itself for somebody
  E021: ['aria', 'The road stops here. So does everything else. Do not lean.'], // the rim
  E022: ['aria', 'It went up. A hand\'s width. Eleven floors, so far. One for each time I began again.', () => dawnK() < 0.5], // the first tremor
  E023: ['aria', 'I did this. Once without knowing. Eleven times knowing.', () => dawnK() < 0.5], // a long breath later
  // The radio (speaker `radio`: one presenter, awake too long, never raising the voice)
  E024: ['radio', 'Radio Night. It is twelve minutes past four. It is still twelve minutes past four.'], // any time
  E025: ['radio', 'The weather: rain. The outlook: rain. Further outlook: I have stopped looking.'], // any time
  E026: ['radio', 'Traffic. The lights are blinking amber, as they have since Tuesday began. Priority to the right. It is the last thing we all agree on.'], // any time
  E027: ['radio', 'The mood in the streets: heavy grumbling over the old town, with outbreaks of sighing near the river.'], // mood sour
  E028: ['radio', 'The mood: grumbling, easing later. A person on the avenue was heard to say "not bad". We are checking.'], // mood thawing
  E029: ['radio', 'The mood: almost civil. By the market a man held a door for somebody. Witnesses are being comforted.'], // mood almost civil
  E030: ['radio', 'A small car has been seen on a pavement. Colette has been told. Colette is on her way. Colette is always on her way.'], // tut 1
  E031: ['radio', 'To the driver with the horn by the cathedral: it took six hundred years to build. It can hear you.'], // the horn near the cathedral
  E032: ['radio', 'Listeners report a line of gold in the road where a hole used to be. Do not lick it. We asked. It is not honey.'], // a seam is mended
  E033: ['radio', 'Unconfirmed: something was finished tonight. We will not get excited. We have been hurt before.'], // a job is done
  E034: ['radio', 'And now, music. The same record. It was the one on the turntable at twelve past four. You know the tune.'], // between items
  E035: ['radio', 'That was the old quarter going up another hand. If you have washing on a line between here and there, it is longer now.'], // a tremor
  E036: ['radio', 'It is... one moment. It is thirteen minutes past four. I will say that again. Thirteen. Good morning. Good morning, everybody.'], // the hand moves
  // The street (speakers `street1` to `street4`, any of them for any line; pools as in 5.3)
  E037: ['street', 'Pff. Rain. Again. Still.'], // sour
  E038: ['street', 'Mind your feet. I have been keeping that puddle.'], // sour
  E039: ['street', 'Do not ask me the time. Everybody knows the time.'], // sour
  E040: ['street', 'Is it still Tuesday? Do not tell me. I can see it in your face.'], // sour
  E041: ['street', 'I was going to bed. I have been going to bed since twelve past four.'], // sour
  E042: ['street', 'You are standing in my rain.'], // sour
  E043: ['street', 'Bof. It could be worse. It could be raining harder. Ah. There it goes.'], // thawing
  E044: ['street', 'Somebody has lit the street. Now I can see how wet I am. Thank you, I suppose.'], // thawing
  E045: ['street', 'You are the one whose car is never the same car. I have been watching.'], // thawing
  E046: ['street', 'I heard a bell. I did not complain. Write that down.'], // thawing
  E047: ['street', 'Not bad, what you did. I said not bad. Do not make a face.'], // thawing
  E048: ['street', 'Good evening. Or whatever it is. Good something.'], // almost civil
  E049: ['street', 'My neighbour spoke to me. Eleven words. I counted. Quite nice ones.'], // almost civil
  E050: ['street', 'If this goes on I shall need something new to be cross about. I have a list.'], // almost civil
  E051: ['street', 'You look tired. Sit down somewhere. Not here.'], // almost civil
  E052: ['street', 'Dis donc! I was nearly dry on that side!'], // splashed
  E053: ['street', 'Bravo. Really. Bravo.'], // splashed
  E054: ['street', 'We heard you. The whole street heard you. My grandmother heard you, and she is in a photograph.'], // the horn
  E055: ['street', 'Lean on it harder. Perhaps the rain will stop.'], // the horn
  E056: ['street', 'Priority to the right! I am the right! I am always the right!'], // a driver, blocked
  E057: ['street', 'Take your time. Truly. We have nothing else.'], // a driver, blocked
  E058: ['street', 'Down. Towards the river. Follow the smoke. Everybody follows the smoke.'], // asked the way: the kiln
  E059: ['street', 'Look up. The big clock. It is wrong, but it is big.'], // asked the way: the station
  E060: ['street', 'That way, until the road stops. If you fall, you went too far.'], // asked the way: a seam
  E061: ['street', 'Follow the wires. They go home. It is more than I can say for the bus.'], // asked the way: the heart
  E062: ['street', 'And now a dragon. Naturally. Why not.'], // seeing Dracofour
  E063: ['street', 'Your little animal is steaming. Is it meant to do that?'], // seeing Zapachou
  E064: ['street', 'Hm. Thank you. That was nearly kind.'], // small thanks
  E065: ['street', 'You did not have to. I notice that you did.'], // small thanks
  E066: ['street', 'Voilà. One thing mended. Only the rest to go.'], // small thanks
  E067: ['street', 'Twelve past three, by any decent clock. Yours is an hour fast. I say so politely.'], // the Fog
  E068: ['street', 'Twelve past ten. Monday. You people are living in tomorrow, and it looks terrible.'], // the Avenue
  E069: ['street', 'Twelve past seven, Monday evening. The fog should be in by now. I ordered fog. You sent rain.'], // the Hill
  E070: ['street', 'Twelve past four, like you. We agree on the hour. On nothing else.'], // the Lagoon
  E071: ['street', 'It is twelve past noon. Look at this noon. I should like to speak to somebody about this noon.'], // the Lantern Lanes
  E072: ['street', 'Eight forty-two. Morning. You call this rain? Come back in July. I will show you rain.'], // the Necklace
  // Fares (street voices)
  E073: ['street', 'The market. And mind the cobbles. No. Too late.'], // getting in
  E074: ['street', 'Do you always take corners as a surprise?'], // on the way
  E075: ['street', 'My husband is across the crack. Thirty years I asked him for a little space. Bof. Not this much.'], // on the way
  E076: ['street', 'My shop is on this side. My key is on that side. I have looked at my own door all night.'], // on the way
  E077: ['street', 'I bake. Every hour I take out the bread for breakfast. There has been no breakfast. I have four hundred loaves.'], // on the way
  E078: ['street', 'I teach the piano. My pupil is in the next town now. We play with the windows open. He is not improving.'], // on the way
  E079: ['street', 'I have had smoother rides in a wheelbarrow. Good night. If it is night.'], // a rough ride
  E080: ['street', 'Here. Stop here. Not bad. I shall deny I said so.'], // a smooth ride
  // Wardens and sleepers
  E081: ['colette', 'Do not move. I am writing. I write slowly when people move.'], // writing a ticket
  E082: ['colette', 'Pavement. A horn. A chair. And the manner. There is no box for the manner. I shall use "other".'], // what for
  E083: ['street', 'Not my district! But I have seen your face! I have a very good memory for faces!'], // a warden, at a seam
  E084: ['colette', 'Eleven. That is a clamp. It is yellow. It is the only cheerful thing I own.'], // the eleventh ticket
  E085: ['colette', 'Animal. Large. Unattended. On a monument. Four boxes. I have waited years to use four boxes.'], // Dracofour on the cathedral
  E086: ['sleeper', 'Mmf. Are we moving? I did not ask to be moving.'], // somebody on the back seat
  E087: ['sleeper', 'Left here. No. The other left. Never mind. Wake me at five.'],
  E088: ['sleeper', 'You brake like my brother-in-law. Good night.'], // you brake hard
  // Job 1, the plates
  E089: ['basile', 'Do not touch the door. Do not look at the door. It is shut. It stays shut.'], // you come near the kiln
  E090: ['basile', 'Eight mouths, and I have fed them all night. A firing must cool before you open it. And nothing cools. The hour will not move.'],
  E091: ['basile', 'Fifteen thousand pieces in there. Finished. Perfect. Perhaps. I cannot know.'],
  E092: ['basile', 'These forty-one are from the small kiln. A wedding. For Wednesday. They have been ready for Wednesday for a very long time.'],
  E093: ['basile', 'You drive. I listen. Porcelain tells you everything. Gently on the cobbles.', () => earthJob === 'e_plates'], // in the van
  E094: ['basile', 'Ah. No. Go on. Do not turn round. I heard which one it was.'], // a plate breaks
  E095: ['basile', 'You do not fire a plate twice to make it new. You mend it, and you let the seam show.', () => dawnK() < 0.5], // the second plate that breaks
  E096: ['aria', 'The road is at its worst. In lighter rain it holds better. We can wait. Everybody else is.', () => G.rain.k > 0.6 && (earthJob === 'e_plates' || earthJob === 'e_jump')], // a downpour, at the start of job 1 or 5
  E097: ['street', 'Twenty-nine. Enough. The two cousins who are not speaking can share one.'], // the aunt, at twenty-nine or more
  E098: ['basile', 'Forty-one. On those roads. In that. Not bad. No: I will say it. Good. Tell nobody.'], // all forty-one
  E099: ['basile', 'Listen. A band. They have begun. When morning comes, come and watch me open the door.'], // done
  // Job 2, the bus
  E100: ['odile', 'You. Have you seen a bus? Long, two poles, nobody driving. Do not laugh.'], // at the stop
  E101: ['odile', 'Thirty-one years. Never late. Not for snow, not for strikes, not for my own wedding.'],
  E102: ['odile', 'A pole came off the wire. I got out with the hook. Twelve past four. And it left. Without me. My own bus.'],
  E103: ['odile', 'It keeps the timetable. That is the worst of it. It is on time, and I am not on it.'],
  E104: ['odile', 'Get beside the front door and jump. There is a red handle. Pull it as if you meant it.'], // goal
  E105: ['aria', 'Level with the door. Hold it there. Now.', () => !!JW.bus && JW.bus.phase === 'hunt'], // alongside
  E106: ['aria', 'Forty umbrellas. One glove. A cake. And the seat is warm. I do not like it that the seat is warm.'], // inside
  E107: ['aria', 'The poles are off. Take the hook. This is how the whole night began, so do it nicely.', () => !!roadRide() && roadRide().off > 0], // the poles drop
  E108: ['odile', 'She is cold. You let her get cold. Thank you. Sit anywhere. We leave in one minute. We leave on time.'], // done
  // Job 3, the station
  E109: ['marius', 'Closed. The station is closed. No trains. Read the board. It has said the same thing all night.'], // at the door
  E110: ['marius', 'Four thirteen. Platform three. On time. On time! I have a hall full of luggage that believes it.'],
  E111: ['marius', 'We race the tugs. It keeps us awake. You look like somebody who thinks he is quick.'],
  E112: ['marius', 'Three times round. The hall, the ramp, the platform, over the lines, back. Keep up and I open a door for you.'], // goal
  E113: ['marius', 'Mind the suitcases. They are not ours. Nothing in here is ours.'], // the start
  E114: ['marius', 'Again? Good. We have all night. That is the trouble with it.'], // not kept up
  E115: ['marius', 'Bon. You kept up. On my worst tug, I should say. I gave you my worst tug.'], // kept up
  E116: ['marius', 'Every case in this hall is for the four thirteen. I should like to see it leave. Once. I would complain about the noise.'], // done
  // Job 4, the match
  E117: ['sana', 'Don\'t touch the ball. Nobody touches the ball. It\'s two all.'], // on the roof
  E118: ['sana', 'Two all since the hour stopped. The whistle went down the crack. The referee went home to think.'],
  E119: ['sana', 'One minute left, and nobody will play it. Lose that minute and you have lost it for good. There is no tomorrow to win it back in.'],
  E120: ['sana', 'We are one short. Our fifth lives over the river. You have legs. You will do.'], // goal
  E121: ['aria', 'I have read the rules of this game. There are seventeen. People only ever shout about one.'], // kick-off
  E122: ['sana', 'Three two. It\'s over. It is actually over. I don\'t know what to do with my hands.'], // you win
  E123: ['sana', 'Lost. At last. Now we can be angry about something new.'], // you lose
  E124: ['sana', 'Same time tomorrow. Listen to me. "Tomorrow." Get off my roof before I say something nice.'], // done
  // Job 5, the jump
  E125: ['pym', 'Good evening. It is twelve minutes past three. I am aware that you disagree.'], // at his cabin
  E126: ['pym', 'The bridge is raised. The book says: lower when the vessel has passed. No vessel has passed. I have looked very carefully.'],
  E127: ['pym', 'The other half is elsewhere. With the other tower. With my colleague, in fact. Thirty years. We say good night with the lamps.'],
  E128: ['pym', 'I have been saying good night since twelve past three. He has not answered. It is not like him.'],
  E129: ['pym', 'If something were to pass. Over. At some speed. I could not approve. I could write it down as a vessel.'], // goal
  E130: ['pym', 'Ah. No. Not the bus. One sighs.'], // you try it in the bus
  E131: ['aria', 'We are a vessel. We are a vessel. We are a vessel.'], // in the air
  E132: ['pym', 'A vessel has passed. Lowering. There. A light, over there. That is "good night". That is him.', () => dawnK() < 0.5 && earthHere('cabin', 160)], // done
  // Job 6, the forms
  E133: ['tosca', 'The far side? There is no far side. There is the Lagoon. Everything ends up in the Lagoon.'], // at the steps
  E134: ['tosca', 'What the town loses, the river brings down. Aldo fishes it out, dries it, writes a label, and gives nothing back.'],
  E135: ['tosca', 'He wants a form. Four-twelve. Stamped. The stamp says Tuesday. He will not stamp a wrong date. So: nothing. All night.'],
  E136: ['tosca', 'Engine off past the lamps. Let the water carry us. I have done this once before. I was seven, and it was plums.'], // in the boat
  E137: ['aria', 'I can fill in forms. I am extremely good at forms. Every box. We are not stealing. We are completing.'], // the plan
  E138: ['tosca', 'Buona notte, buona notte. Yes. We are lost. Very lost. We are going.'], // seen by a watch boat
  E139: ['aria', 'One minute of dark. Go.'], // the lamp goes out
  E140: ['aria', '"One whistle, referee\'s, slightly bitten." That is ours. Leave the form where it lay.'], // at a shelf
  E141: ['aria', 'Reason for release. I have written: it is theirs.'], // the last box of the form
  E142: ['aldo', 'Signore. The door is that way. I will walk you. I am not angry. I am never angry. I am disappointed, in ink.'], // he finds you
  E143: ['aldo', 'Filled in. Every box. In capitals. Who taught you this? Nobody does this. I have waited all night for somebody to do this.'], // he finds the forms
  E144: ['aldo', 'Take it. Take it all. Sign here. And here. Tuesday will do. I will initial Tuesday.'], // done, at his door
  E145: ['sana', 'The whistle. Bitten. That is his, all right. Do not blow it. Not ever.'], // her thing comes home
  E146: ['odile', 'My watch. Stopped at twelve past four. I shall keep it so. To remember what late feels like.'], // her thing
  E147: ['haru', 'A hundred gloves. All right hands. Somewhere tonight a hundred people have one warm hand.'], // her thing
  E148: ['pym', 'His lamp. My colleague\'s. Then I shall signal for both of us, until he comes for it.'], // his thing
  // Job 7, the cattle
  E149: ['emile', 'Slowly. Slowly. They are thinking. You do not hurry a cow that is thinking.', () => earthJob === 'e_cattle' || jobOpen('e_cattle') && earthHere('cattle', 40)], // at the bridge
  E150: ['emile', 'Half a meadow, I have. The grass stayed over there. The gate came here. A good gate. No use at all.'],
  E151: ['emile', 'There is grass in the old garden over the river. Twelve of them, one bridge, five metres wide. Take the lantern. They follow a light.'], // goal
  E152: ['emile', 'Do not run. If you run they think you know something.', () => earthJob === 'e_cattle'], // you run
  E153: ['aria', 'They have stopped to look at the river. I think we are expected to look as well.'], // at a refuge
  E154: ['emile', 'Who sounded that? Now the old one is eating a window box. She will finish it. She finishes things.'], // a horn
  E155: ['street', 'Cows. On the boulevard. At this hour. No, go on, go on. It is the most that has happened all night.'], // a driver on the boulevard
  E156: ['emile', 'There. Grass. They will not thank you. Nor will I. But you may come and lean on the gate, when I have somewhere to put it.'], // done
  // Job 8, the bell
  E157: ['haru', 'Do not touch it yet. Listen first. A bell goes on ringing long after you stop hearing it.'], // by the bell
  E158: ['haru', 'One hundred and eight, when the year turns. I had struck one hundred and seven. Then noon stopped. Look at it. This is noon.'],
  E159: ['haru', 'My arms are finished, and the year has not turned. One stroke short, for longer than I can say.'],
  E160: ['haru', 'Draw the beam back. Let the bell come to you. Do not chase it.', () => earthJob === 'e_bell'], // goal
  E161: ['haru', 'We will both pretend that was a cart going by.'], // a poor stroke
  E162: ['aria', 'That was the cathedral. And that is the clock in the fog. They are answering. Nobody has rung anything at them all night.', () => earthHere('bell', 90)], // the first answers
  E163: ['aria', 'That one came from above. From the houses in the sky. Somebody up there has a rope in their hand.', () => earthHere('bell', 90)], // the chapel answers
  E164: ['haru', 'The last one I keep. When the hour turns. You will hear it. Everybody will.'], // done
  // Job 9, the search
  E165: ['leonie', 'You are looking at my house. Number nine. Up there. Green shutters, if it has not turned round again.'], // on her chair
  E166: ['leonie', 'I went down for a jar. One jar. Plums. I came up, and there was sky where the kitchen was.'],
  E167: ['leonie', 'There is a little one at number eleven who does not sleep. That is the light. All night, that light. I used to complain about it.'],
  E168: ['leonie', 'Three floors of cellars under here, and nobody has the whole map. Take candles. Light one wherever you have been. Then you are never lost. Only late.'], // goal
  E169: ['aria', 'The flames lean. All the same way. Something is breathing in, over there.'], // the flames
  E170: ['aria', 'A knife, cut above the door. Hooks in the vault. Salt on the floor. We are under the butchers.'], // the marks
  E171: ['aria', 'That water is running up the wall. I have checked it twice. I should like it noted that I checked.'], // the water
  E172: ['aria', 'There. A stair, inside a root of rock. It is all that still holds that street to the ground.'], // the root
  E173: ['aria', 'Boots. Large ones. Three steps up, and back. Somebody tried, and thought better of it.'], // the boot prints
  E174: ['aria', 'A box, on a string, from up there. A drawing. It is a ship. It is us.'], // the box on the string
  E175: ['aria', 'Somebody up there knows we are coming.'],
  E176: ['leonie', 'Nine steps short? Then wait until it moves. It always moves. Here: my key. Number nine. If you pass, turn off the soup.', () => dawnK() < 0.5], // done
  // Voss
  E177: ['voss', 'Colonist. Sit, or do not. The bench is wet either way.'], // before job 9
  E178: ['voss', 'I have nothing to say to you yet. Come back when you have been under the ground.'], // before job 9, again
  E179: ['voss', 'You found the stair. I found it eleven times.'], // after job 9
  E180: ['voss', 'I went up, each time. There is a door at the top, and a child behind it, with the key in its fist.'],
  E181: ['voss', 'I asked. I ordered. I offered it a fleet. I have burned worlds, colonist. And a child told me no.'],
  E182: ['voss', '"It is not for you." Eleven times. The same words. It did not even turn round. I asked nicely, the last four.'],
  E183: ['aria', 'Then who is it for, Admiral?'],
  E184: ['voss', 'Do not make me say it.'],
  E185: ['voss', 'I would tear the pages out. All twelve. You would close the book and keep it. Sentimental.'],
  E186: ['voss', 'An apple. From that farm. You carried an apple across nine thousand years, and you give it to me.'], // you hold out the apple
  E187: ['voss', 'It is raining. I had forgotten rain.'],
  E188: ['voss', 'Go. It leaves tonight, that street. The twelfth time, it leaves. Go, before I think of something clever.'],
  // The 4:13
  E189: ['aria', 'It is not stopping. This one is not stopping. The street is leaving.', () => earthStep() === 'e_413'], // the tremor does not stop
  E190: ['colette', 'Go! Go! I will ticket you afterwards!'], // in the boulevard
  E191: ['marius', 'Through the hall! Mind the compass, it is original!'], // the hall
  E192: ['odile', 'Nobody passes! This bus is on time, and it is in the way!'], // the junction
  E193: ['basile', 'All eight! Let them see what a fire is!'], // the river road
  E194: ['aria', 'It is breaking behind us. Only behind us. Somebody is being careful.'], // on the stair
  E195: ['aria', 'He has it. He has both ends. Go over him. He will not thank you for waiting.'], // the nine steps
  E196: ['aria', 'The rain is falling upwards.'], // the street in the sky
  E197: ['aria', 'The soup. She did ask.'], // number nine
  E198: ['aria', 'That is us. On the screen. That is this room.'], // at the door of the room, very quietly
  E199: ['aria', 'So that is who has been looking after us.'], // the child has turned
  E200: ['aria', 'Five. Hold them together. Listen.', () => true], // the key is in your hand
  E201: ['haru', 'One hundred and eight.'], // the beam
  E202: ['street', 'Bon. That is that. I am going to bed.'], // a man in the street, at first light
  // The Lumen, and afterwards
  E203: ['colette', 'Thirteen past. The date on these is wrong. They are all wrong. I cannot give a ticket with a wrong date.'], // at the Lumen
  E204: ['colette', 'One. Two. Three. Do not look pleased. I am counting, not forgiving.'], // tearing
  E205: ['colette', 'My shift ends at five. I am going to see what five looks like. Not bad, by the way. The driving. Some of it.'],
  E206: ['aria', 'I always knew where the fifth one was. I never came for it. Five keys end it, and I did not want it to end.'], // take-off
  E207: ['aria', 'Somebody stayed awake twelve nights so that it could end well. I can manage one morning.'],
  E208: ['aria', 'There is one thing we never finished. It is raining there. And count your keys when we are home: one of the five never rang true. I cut it myself.'], // a finished save, at the empty pedestal
  E209: ['street', 'Bonjour. I said bonjour. Do not make me regret it.'], // morning
  E210: ['street', 'Sun. Now it is in my eyes. There is always something.'], // morning
  E211: ['street', 'The bus was on time. I had nothing to say. It has quite spoiled my morning.'], // morning
  E212: ['street', 'You again. The one from the night. Not bad, that night. In the end.'], // morning
  E213: ['street', 'Have you seen the gold in the road? They will want to charge us for that.'], // morning
  E214: ['basile', 'That is our white. Who fired you?'], // at the Lumen, first light
  E215: ['aria', 'You did. Not yet.'], // same
  // The morning, once from each of them (added while building: what they said at the end of their jobs is only true at night)
  E216: ['basile', 'The door is open. Nine are cracked. With the rest I can find nothing wrong. I have looked.'],
  E217: ['odile', 'Every stop, on time, and people standing at them. One of them said good morning. I let it pass.'],
  E218: ['marius', 'The four thirteen has left. Loud, dirty, eleven seconds late. I have written to complain.'],
  E219: ['sana', 'It is Wednesday. We play tonight. We shall lose. New game, new people to blame.'],
  E220: ['pym', 'We agree about the hour now. He walked over the bridge to tell me so. We had nothing else to say. It was very pleasant.'],
  E221: ['tosca', 'The river has brought nothing down this morning. What am I to do with a clean river?'],
  E222: ['emile', 'The grass is back where the gate is. They have not thanked you. But the old one has looked at you. That is a great deal.'],
  E223: ['haru', 'It is struck. My arms have gone to bed. The rest of me will follow.'],
  E224: ['leonie', 'My kitchen is where I left it. I took a bowl of the soup to number eleven. The lamp was on. I left it on the step.'],
  E225: ['aldo', 'The shelves are empty. All those labels, and nothing to tie them to. It is very light in here.'],
  E226: ['tosca', 'He gave it back. All of it. I have told nobody. Nobody would believe me.'], // the same night, after the forms
  // Not in the design: where to turn, for everybody who drives without a mark on the road (asked for by Wheels, used in every driving job)
  LEFT: ['aria', 'Left here.'], RIGHT: ['aria', 'Right here.'], BACK: ['aria', 'That was our street. We turn round when we can.'], NEAR: ['aria', 'There. Slowly now.'],
};
const earthHere = (place, d) => { const q = earthPlaces()[place]; return !!q && Math.hypot(q.x - CROWD.hx, q.z - CROWD.hz) < d; };
