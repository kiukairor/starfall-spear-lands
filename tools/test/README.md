# Tests for the voices

They need Node, `npm install playwright-core` and a Chromium that Playwright has installed. The sentences they quote are the ones the game says now:
when a text in `js/` changes, change it here too.

    node tools/test/drv.js tools/test/speak.js                              every way a voice can start and stop (20 checks)
    SOUND=1 NODRAW=1 STEPS=1,14,33 PL=haven node tools/test/drv-voice.js tools/test/listen.js    every line heard to its end, by the clock of the sound itself
