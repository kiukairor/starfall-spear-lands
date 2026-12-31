// The Bedtime Cup 2: the same rooms, the same drivers, and somebody has played with the road. Everything is in bedtime.js; here only the door for the menu
import Bed from './bedtime.js';
export default Object.create(Bed, { name: { value: 'The Bedtime Cup 2' }, line: { value: 'The same rooms at night. But now the road has loops in it.' }, make: { value(...a) { globalThis.__cup.want = 1; return Bed.make(...a); } } });
