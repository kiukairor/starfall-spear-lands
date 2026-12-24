// The race engine: tracks as data. Stub of the first shared commit: builder B fills it.

function startRace(id, opts, onDone) { setTimeout(() => onDone({ place: 1, won: true, time: 60, ticks: 0, skipped: true }), 1000); }
