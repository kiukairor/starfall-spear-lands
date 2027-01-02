# To do after the author's play-through (1 January 2027)

**The author gave the go on 2 January 2027: all 27 points are being built.** Each point says "Done" when it is built; everything decided by a helper is a proposal, the author has not seen it. The author played the main game and gave these points. They are sorted by place here; the meaning is the author's.

## Museum
1. When Papi loses his arm and ARIA explains what is happening, the screen is grey, as if the camera were stuck in the back of the hero. (Repair.) **Partly, 2 Jan 2027:** the grey screen did not come back in our tests (software drawing). Now the camera hides the hero whenever it would sit in the back of the hero, in every place. The author should look again.
2. The hero must not trust ARIA at once. First he tries to talk to Papi and explain what is happening. But everybody freezes, so he follows ARIA because he has no other choice. **Done, 2 Jan 2027:** the hero first says no to the voice and tries to tell Papi; everybody is frozen, so the hero follows ARIA until Papi moves.
3. The question about the river (the Vienne) is an easy one: the hero should say so. **Done, 2 Jan 2027:** after the river question the hero says it was easy.

## The samurai school
4. The hero seems to fight the master first. The master must be the last one he fights. **Done, 2 Jan 2027:** the lessons with the master stay at the start, the real fight with the master comes last, after the Iron Guest.
5. Why does he talk with ARIA at this moment about memories of his old self and of Senegal? (Move it or take it out.) **Done, 2 Jan 2027:** the two memory talks are taken out of the school (a proposal, built; the author has not seen it).

## Tokyo
6. Kaz should suspect the hero first: the hero comes out of the closet, and Kaz's grandfather is found dead. **Done, 2 Jan 2027:** one sees the hero use Mr. Arata's trick to lift the bolt, so Kaz suspects the hero first; the boot prints and the gold dust clear the hero (a proposal, built; the author has not seen it).
   - **The locked door does not make sense (the author, 1 January 2027):** how did they get into the grandfather's room if it was closed? Today the scene starts with both of them inside, and Kaz asks "It was locked. How did you open that?" "I don't know. My hands knew." But later the clue at the door says that the key *and* the bolt are on the inside, so nobody can open it from outside. (`clocks.js`)
   - *Suggestion, not decided:* one sees the hero do it: a hidden trick in the door that lifts the bolt from outside. Kaz: "Only my grandfather knew that." So the hero is the first suspect (point 6), and later one understands that the older self of the hero had learned it from Mr. Arata.
7. The race should be longer. (Asked for a second time.) **Done, 2 Jan 2027:** Race 1.5 times as long (5.2 km), time limit grows with it (150 s). A car that is hit from behind now flies to the side and stays there. A run with no keys pressed finishes in 141 s (the old race did not finish in time). Proposal, built, the author has not seen it.
8. When the hero hits cars or things, he says that Kaz won't be happy. **Done, 2 Jan 2027:** Four short Kaz lines after a hard hit, at most one in 13 s.
9. The three other cars have crashes too, and the film scene shows them: on arriving in time, one also sees all the cars crash. **Done, 2 Jan 2027:** Arrived in time: three film scenes, one black car each, through two cars; drivers climb out. Space, Enter or a tap goes to the next one. In the race an enemy crash has a longer slow moment and one line from ARIA. Proposal, built, the author has not seen it.
10. The tower, men with helmets. The hero asks if they are the drivers. "Why?" "Because of the helmet?" "No." "Then why wear a helmet?" "Why not?" Then he steals a helmet and walks past one of them, who takes him for one of their team, until a team mate recognises the shoes. Then they fight. **Done, 2 Jan 2027:** the talk is as in the list; the hero borrows a spare helmet, walks past one of them, the shoes give it away, then the fight.
11. A greenish thing like a bottle floats on the Lumen on the roof of the tower. (Repair.) **Done, 2 Jan 2027:** it was the tea flask of the red tool cart, placed at the wrong spot so that it hung at the Lumen. It stands on the cart now.

- **More on the race (the author, 1 January 2027, after playing it again):**
    - He did not see the enemy cars crash. (Today one only crashes when its attack misses, when it is pushed into a wall or into traffic, or after four hits.)
    - Point 9 in his words: if he is in time to win, the three enemies crash **one after the other**, each with a nice film scene, and they go through other cars.
    - **When he hits a car from behind, it stays stuck in front of him and turns on itself.** "It should just crash, not always block me in this very weird way." The likely cause: `bump` in `tokyo/drive.js` puts the hero right behind the car he hit, and `placeCars` turns that car back and pulls it into a lane, so it goes on in front of him. It should fly off to the side and stay a wreck. How the hero's own car drives stays as it is.

## Georgia
12. The right ear of the headset, in the corn. (Repair; look at it first, the note is short.) **Done, 2 Jan 2027:** the ear cups of the hero’s headphones were built inside out: from behind the shoulder one looked into a hollow cup with the band stuck inside. Both cups are solid now (also for the girl).
13. The uncle looks as old as the lady in the printing room. **Done, 2 Jan 2027:** the uncle has white hair, an older face and glasses now (a proposal, built; the author has not seen it).
14. The canoe is too slow, and the picture still blinks at the end. (Repair.) **Done, 2 Jan 2027:** The canoe is about 1.4 times faster (a slow robot hits no more stones than before). The white flash at the end is gone: the page turns into the newspaper softly. Not seen on a real graphics card.
15. The river ends with a big fall. When the hero stands up, he is in New York. **Done, 2 Jan 2027:** the hero paddles away, says the liberty joke, goes over a waterfall and wakes on a shore with the statue across the water, then New York as before (a proposal, built; the author has not seen it). The hero lies on a side on the sand, sits up and stands; the shore has grain, a wet edge, foam, stones and driftwood, the towers have windows and tops.
    - **The joke at the end (the author, 1 January 2027), on top of the other changes:** when the hero feels that he has escaped them, he says "Oh, my liberty is back!" Then comes the big fall, and he wakes up in front of the Statue of Liberty.
    - *To solve when it is built:* today the chapter ends quietly on the bank: the printed page fills the picture and becomes a newspaper, and behind it is New York (`rapids.js`). The fall takes the place of that, or the page comes before it. The statue stands on an island, so he can wake up on the shore of the city with the statue across the water, close and large. (Suggestions, not decided.)

## New York
16. He can buy clothes there (optional) with some gold that the lady gave him before he had to flee. **Done, 2 Jan 2027:** Sarah gives a bit of gold as the hero leaves; it is money in the purse for the shop in New York (optional).

## The ship
17. The Pocket Hoshi is hidden behind the blue cup on the desk. (Repair.) **Done, 2 Jan 2027:** the blinking Pocket Hoshi at the start of the tower lay inside the desk, behind the blue vase. It now stands on the desk top, and both film shots look at it.

## All fights, later
18. People who fall or lose always jump back and land on their back. They could fall on the side or to the front, depending on the blow and where they stand. ("To be fixed later.") **Done, 2 Jan 2027:** in the fights where somebody is knocked down, the blow decides: a thrust on the back, a sweep onto the side it goes to, a blow from above or from behind on the face; if there is no room, another way. The friendly bouts end with a bow as before.

## New ideas (stored too, not to be built before the author says so)
19. **The cellar: Papi's secret recipes from La Réunion.** Papi comes from La Réunion, and the cellar also holds his secret recipes from the island. **Done, 2 Jan 2027:** a notebook of recipes from La Reunion lies in the cellar; Papi's soup is his mother's; Elie says one line about it (a proposal, built; the author has not seen it).
    - *New for the story:* until now no page says where Papi comes from. The cellar is opened at the very end (`cellar.js`), so the recipes are found there.
    - *Suggestions, not decided:* this may be one more reason why Papi always says "Not yet"; the soup of the last scene could be made from one of the recipes; and one small sign in the La Réunion chapter could prepare it.

## More remarks (stored too)
20. **When he drops the Pocket Hoshi,** he still says "No, no, no". It should be a "Craaap!". (A new recording with the hero's own voice, number 8; the voice itself does not change.) **Done, 2 Jan 2027:** the hero says "Craaap!" (new recording, same voice).
21. **Mafate: his clothes are too warm.** He still wears the thick clothes that he bought in New York, but it is very warm there. (On the beach with the lava it is right, the author says.) He needs the light version (or a change of clothes on the way). **Done, 2 Jan 2027:** Mafate now uses the summer versions of the clothes, as La Reunion does.
    - *Where to look:* every piece in `pieces.js` already has a summer version, used in places with `warm: 1`. `reunion.js` says it, `mafate.js` does not. Check it with clothes from New York on.
22. **The shop in New York: the talk does not fit his clothes.** Manny asks who dressed him, and he answers "My grandfather", but at that moment he was dressed in the style from Japan. The talk must look at what he really wears: clothes from Tokyo get a line about Japan, the grandfather line stays for his own first clothes. (`shop.js`; new lines need a recording, the voices do not change.) **Done, 2 Jan 2027:** with a jacket from Tokyo on, Manny hears about the man in Tokyo; the grandfather line stays for other clothes.
23. **The caps from the shops fit badly on his head,** in Japan and in New York. (Repair. `pieces.js`: the flat cap in New York, the small cap in Tokyo; they share one shape, `peak`, so look at the printed cap from Dakar too.) **Done, 2 Jan 2027:** The cap under the hood has a front of a crown now (it was only a flat strip); the cap in warm places is lower and round, not a drum. Also the sweatband lies on the head, and the black shoes no longer have a wide loose rim.
24. **Mafate, the three leaves of faham.** When he picks them and says "One, two, three", Shiyo answers: "Viva l'Algérie!" (`mafate.js`; today ARIA speaks next, her line can come after it. One new recording for Shiyo.) **Done, 2 Jan 2027:** Shiyo answers "Viva l’Algérie!", then ARIA speaks.
25. **The yellow T-shirt from New York ("FIVE BOROS"): the sleeves look very weird.** Seen in the wrestling arena in Dakar: they stand off the arms like stiff, hollow bells. They should hang down softly and follow the arm. (Repair. `pieces.js`, summer version of the shirts; the other T-shirts share the same cut, `TEE`, so check them all.) The author, later, with a picture of the white summer shirt in Mafate: “Looks like Michelin bibendum not a guy with good fit wearing a t-shirt”. So this is about the fit of all summer tops. **Done, 2 Jan 2027:** All summer tops follow the body (close sleeves, no bell, narrower at the waist, soft folds); the Dakar robe falls straight. Also fixed: the girl’s hoodie came through her winter jackets. Later the same day: the hip band that stood off is gone (one piece from chest to hem), the waist is taken in, and the crown of a cap under the hood stays inside the hood. Small: the sleeve ends are a little jagged.
    - *Also visible in the same picture, noted by the helper:* the red sweatband stands off his head like a ring, the shirt is as stiff as a box, and the black shoes have a loose collar around the ankle.
26. **Dakar, the roof of the Sarr family: headphones float in the air** beside a white chair (the author asked what they are). They are Tonton's old headphones, mended with gold, and should hang on the back of his chair. (Repair. `terrace.js`, `W.ph`: they are placed about 13 cm beside the chair instead of on its back. The gold line should be easy to see too, because they are a clue.) **Done, 2 Jan 2027:** Tonton’s headphones hang over the back of his chair now (they were 13 cm beside it), and the gold lines are thicker. Later: a short close shot of the headphones was added when he sits at the table, so that the gold is seen.
27. **Kabylia, in the fog ("Shout, and find the rock"): the author felt stuck.** He shouted, but he could not move. By design the hero only turns here and walks after the right answer, but nobody understands that from the screen. **Done, 2 Jan 2027:** In the fog the screen now keeps "Left / right: turn. Space: shout." and three boxes (left, ahead, right): what was tried, near or far (word, colour, bar), and after a wrong answer "Turn, and shout again. Not tried: ...". The button says Space. Buttons elsewhere no longer name a key that only turns with Keys: two hands. Tested with keys E, Space, Enter; not on a phone.
    - *Bug found:* with "Keys: two hands" the button says "Shout · E", but E belongs to the left half of the keys and only turns him left. Space, Enter or a click shouts. (`mountain-story.js`, `main.js`; look at every other place with `W.two` and a button, too.)
    - *Should be clearer:* keep "Left / right: turn. Space: shout." on the screen the whole time, show the three directions, and say after a wrong answer where he has not tried yet.
    - *Without sound:* the author played it with the sound off, heard "That's a view" as text, and did not understand that it means "wrong way, turn first". The scene must be clear without sound: near or far must be seen, and a wrong answer must say "Turn, and shout again".

## Second list (the author, 2 January 2027, after playing the full story). Open: being built
The author gave the go for all of it, and also asked to check points 1 to 17 again in the game as it is now.

28. **Winter jackets slimmer** (Tokyo and New York, boy and girl). They still look inflated, the red college jacket most of all.
29. **The tower, the chase:** if the hero does not run fast enough, the men just overtake him and do nothing. Being caught must mean something.
30. **The ship: the Pocket Hoshi lies in a weird way on the console.** It should lie or stand there as a person would put it down.
31. **The cheese is never properly introduced.** In Georgia one suddenly learns that he has a cheese. He could simply find it in the ship, and ARIA says that this is new.
32. **ARIA no longer says "I don't like new", but "I don't know if I like new".** Because new can also mean that she will not lose him again.
33. **A style all in black,** to choose from the beginning.
34. **The end of Kabylia, repairing and checking the ship:** the lady works in the air instead of on the ship.
35. **Sonia in Lille is Kabyle. She should not teach computing.** She receives the cheese and gives a key element to go on.
36. **"Eleven times he burned his hands ... and today, a blanket":** it should be said that it is a Kabyle blanket, so it can do anything.
37. **From Beaubreuil to Beaublanc one takes the bus 10 and the trolley.**
38. **The hat often looks weird:** one sees his forehead between the hood and the hat.
39. **Shiyo, when he grows and throws fire, sounds more like an engine than a dragon.**
40. **Hands and falls are a bit broken:** taking Shiyo out of the pocket, how people fall during and after a fight, how the hero falls from Shiyo, and the like. All of it needs repair.
41. **From warm clothes to a T-shirt in La Reunion is not explained.** In New York ARIA says: fine for the new look, but please take something for hot weather, I have a feeling. If he does not, he complains in La Reunion that he is too hot in long sleeves, and ARIA says "I told you so".
42. **The end of the story is of lower quality than the rest,** in the graphics and in the way one scene goes over into the next. First a review, then the repair.
