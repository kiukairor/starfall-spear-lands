// The two looks of R11, painted in the last pass of the picture (js/gfx.js), where every pixel's colour and depth are at hand:
// Verdant is a watercolour on wet paper, and where the forest is sick only the pencil drawing is left; Nocturne is an engraving in
// black ink, with colour only where a light falls. Nothing is added to the scene, no draw call is spent.
//   lookFx                 set at any time, read when the picture is painted
//   lookLight(x, z, r)     call it every frame for every light there is (metres; r = radius of its circle); the nearest six count

const lookFx = {
  paper: 0,                                  // 0..1: a grain of rough paper, edges of colour that bleed
  pool: 0,                                   // 0..1: colour gathers in the shade
  bare: { x: 0, z: 0, r: 0, k: 0 },          // a place in the world without paint: middle and radius in metres, strength 0..1
  ink: 0,                                    // 0..1: the picture is an engraving
  inkTop: 1e4,                               // a height in metres: above it the ink is gone
  lights: [],                                // [x, z, r] in metres, filled by lookLight, emptied after every picture
};
function lookLight(x, z, r) { }
