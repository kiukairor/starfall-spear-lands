// THE FIFTH KEY (R13). Three heroes can stand at the stones, and the ending tells them apart by nothing but these:
//   fifthKey()    'true' the child's key · 'false' the one an old save took from Voss, it never rang true · '' four keys (R12's ending)
//   trueFifth()   0 nobody gave it · 1 the child on Earth gave it to somebody who had seen the end before · 2 it was given inside the story: ARIA has never gone round again with this hero
//                 (prog.earth.trueFifth, set in the room of the child, js/earthtale.js)
//   fiveKeys()    js/page.js: fifthKey() === 'false'. The fifth stays dark, and R12's ending for it stands as it was, until its owner has been on Earth
//   keysToHome()  how many keys fly to the stones · keysLit() how many of them ring
// FIFTH_SAYS: the words of the ending with the true key (STORY-BIBLE.md, 5(c); c1 to c5). The scenes that go with them are Page's.
const trueFifth = () => (G.prog && G.prog.earth && G.prog.earth.trueFifth) | 0;
const fifthKey = () => (trueFifth() ? 'true' : G.prog && G.prog.story.keys >= 5 ? 'false' : '');
const keysToHome = () => (fifthKey() ? 5 : 4), keysLit = () => (trueFifth() ? 5 : 4);
const FIFTH_SAYS = {
  stones: () => [['aria', 'Five. I have never seen five. I made sure of that.'],
    ['aria', 'Put the fifth in, and the first clock is whole for one stroke. Then this door lets us out, and never in.'],
    ['aria', 'It is me. It was always me. I fell on your farm nine thousand years ago. And also on the morning we met.'], pageSays('stones'),
    ['tobi', 'I said that! Forever AND last night. Nobody listens to the mechanic.'],
    ['aria', 'No first morning after this one. Nobody on my roof. I cannot do it, {name}. You will have to.'],
    ['aria', 'Thank you. Come with me as far as the morning. There is a hill on the way that I have never shown you.']],
  pyra: ['aria', 'The fifth. Furthest of all, out of the circle. A child will catch it. We have already said thank you.'],
};
