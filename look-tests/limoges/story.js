// Words on the screen: people who speak, and the door that asks questions. Time runs with the game, so nothing is lost in a pause.
const $ = i => document.getElementById(i);
export class Story {
  constructor(snd) { this.snd = snd; this.q = null; this.quizOn = null; $('say').onclick = () => this.next(); }
  get busy() { return !!(this.q || this.quizOn); }
  clear() { $('say').style.pointerEvents = ''; this.snd.stopVoice(); this.q = null; this.quizOn = null; $('say').className = $('quiz').className = ''; $('goal').textContent = ''; $('end').className = ''; }
  goal(s) { $('goal').textContent = s; }
  // say([[who, words, what to do when it starts], ...]) : resolves when the last line is over
  say(L) { this.q = null; return new Promise(ok => { this.q = { L, i: -1, t: 0, ok }; this.next(); }); }
  next() { const q = this.q; if (!q) return; q.i++; if (q.i >= q.L.length) { this.q = null; this.snd.stopVoice(); $('say').className = ''; q.ok(); return; } const [who, s, f] = q.L[q.i]; $('who').textContent = who; $('words').textContent = s.replace(/\*(\S[^*]*)\*/g, '$1'); $('tip').className = ''; $('say').className = 'on' + (who === 'ARIA' ? ' aria' : ''); const d = this.snd.say(who, s); q.t = d ? d + .55 : 1.5 + s.length * .058; this.speaks?.(who, d || Math.min(q.t - .9, s.length * .055), s); if (who === 'ARIA' && !d) this.snd.voice(); f?.(); }
  tick(dt) { if (this.q && (this.q.t -= dt) <= 0) this.next(); }
  // ask(question, answers, right, hint) : resolves with the number of wrong tries. You cannot lose.
  ask(n, of, text, A, right, hint) { return new Promise(ok => { let bad = 0; $('num').textContent = n + ' of ' + of; $('ask').textContent = text; $('hint').textContent = ''; const box = $('answers'); box.textContent = ''; const bs = A.map((a, i) => { const b = document.createElement('button'); b.type = 'button'; const k = document.createElement('span'); k.textContent = i + 1; b.append(k, a); box.append(b); return b; }); const pick = i => { if (!bs[i] || bs[i].disabled || this.quizOn !== pick) return; if (i === right) { this.quizOn = null; bs[i].className = 'yes'; $('quiz').className = 'on done'; this.snd.right(n); ok(bad); } else { bad++; bs[i].disabled = true; $('hint').textContent = hint; this.snd.wrong(); this.snd.say('Door', hint); } }; bs.forEach((b, i) => { b.onclick = () => pick(i); }); this.quizOn = pick; $('quiz').className = 'on'; this.snd.say('Door', text); }); }
  // choose(question, answers) : resolves with the number of the answer. Nothing is wrong here
  choose(text, A) { return new Promise(ok => { $('num').textContent = ''; $('ask').textContent = text; $('hint').textContent = ''; const box = $('answers'); box.textContent = ''; const pick = i => { if (this.quizOn !== pick || !A[i]) return; this.quizOn = null; $('quiz').className = ''; this.snd.tock(); ok(i); }; A.forEach((a, i) => { const b = document.createElement('button'), k = document.createElement('span'); b.type = 'button'; k.textContent = i + 1; b.append(k, a); b.onclick = () => pick(i); box.append(b); }); this.quizOn = pick; $('quiz').className = 'on'; }); }
  close() { $('quiz').className = ''; }
  key(code) { const d = /^(?:Digit|Numpad)([1-9])$/.exec(code); if (this.quizOn && d) { this.quizOn(+d[1] - 1); return true; } if (this.q && (code === 'KeyE' || code === 'Enter' || code === 'Space')) { this.next(); return true; } return this.busy && code === 'KeyE'; }
}
