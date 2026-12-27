// EARTH, the lines of the people of today, and what the others say about them. They stand in the one table of Earth's words (EW, js/earthwords.js) like all the rest: EW.R001 = [who, text].
// Same law: nobody is ever cheerful, the best word is "not bad". Nobody says which year it is. Where people come from is never in how they talk.
Object.assign(CHARACTERS, {
  awa: { name: 'Awa', title: 'Night nurse', color: '#a8c8b0', icon: '' },
  yanis: { name: 'Yanis', title: 'Baker\'s apprentice', color: '#d8c0a0', icon: '' },
  bakary: { name: 'Bakary', title: 'The four-twenty relief', color: '#a8b8c8', icon: '' },
  ines: { name: 'Inès', title: 'Ceramics engineer', color: '#d0c8d8', icon: '' },
  deniz: { name: 'Deniz', title: 'Overhead lines', color: '#d8b878', icon: '' },
  lurdes: { name: 'Lurdes', title: 'Gilder', color: '#d8c490', icon: '' },
  kim: { name: 'Kim', title: 'Student', color: '#b8c4d8', icon: '' },
  bus: { name: 'The bus', title: '', color: '#c0c4c8', icon: '' },
});

Object.assign(EW, {
  // The forecourt, before the first street comes home
  R001: ['awa', 'She is writing it by hand. Nobody writes them by hand.'], // as Colette writes the ticket
  R002: ['awa', 'No network. Since twelve past four. I have held it up. I have stood on the bench.'], // spoken to
  R003: ['awa', 'I came off nights at four. I walked out of the hospital and round one corner. My street has cobbles. It never had cobbles.'],
  R004: ['awa', 'Not one car in this street is younger than my mother.'],
  R005: ['aria', 'She is right. I had the hour to the minute. I did not think to ask the year.'], // after her
  R006: ['awa', 'White light, over the roofs. The football court. That is where they end up, the ones who are tired of walking in circles.'], // she points
  // The first lamp (Awa)
  R074: ['awa', 'That lamp has been dying since twelve past four. It cannot manage it.'], // the lamp over her
  R075: ['awa', 'There is a light under that door. Somebody in there is still trying. Start with him.'], // after the corner is home; she points at the station's side door
  // The first edge
  R076: ['street', 'Mind your step. The street has worn through, like a sock. That is the old one, underneath. Nobody mends anything any more.'],
  // The court, and those who wait at their work
  R007: ['yanis', 'Two minutes late. First time in my life. I start at four. I have been two minutes late for nine hours.'],
  R008: ['yanis', 'My boss is in there, baking. I can smell it. I cannot find the door. The door was on a street.'],
  R009: ['kim', 'I have an examination at eight. It has been twelve past four for my whole revision. I have never been so ready.'],
  R010: ['kim', 'Three per cent. If it dies I shall have to remember things.'], // her tablet
  R011: ['lurdes', 'The dog wanted to go out. At four. Then he went home without me. I blame the dog.'],
  R012: ['street', 'She has been asleep for six minutes. Six. Touch that horn and I will find you.'], // the father; a horn nearby
  R013: ['street', 'One pizza. Fourth floor, rue des Deux Villes. There is no fourth floor. There is hardly a rue.'], // the rider
  R014: ['bakary', 'I am the four-twenty relief. I take over here. She has never been late. Not once in thirty-one years. So I wait.'], // market stop
  R015: ['bakary', 'A bus went by an hour ago with nobody driving. I did not get on. I have rules.'],
  R016: ['deniz', 'A pole jumped the wire, right here. I saw the driver get out. I saw the bus leave. I had a spanner in my teeth. I could not shout.'], // on her platform
  R017: ['ines', 'Mine is electric: nine hours to cool. His burns wood: three days. We are both still waiting. It is the first thing we have agreed on.'], // by the kiln
  R018: ['ines', 'I came out for a coffee. The machine is a horse trough. I would like that noted.'],
  // A street comes home
  R019: ['awa', 'Network. Thirty messages. All sent at twelve past four.'], // the first time; her telephone
  R020: ['aria', 'That street has come home. Do not ask me from where.'], // the first time
  R021: ['aria', 'She has a thermometer. I like her.'], // seeing Inès measure
  R022: ['ines', 'Sixty degrees an hour ago. Forty now. It is cooling. Nothing has cooled all night.'], // at a gold seam
  R023: ['ines', 'So something has finished. Things cool when they are finished.'],
  // The eleven, one line each, when their street is home
  R024: ['odile', 'It is longer than it was. Eighteen metres. I shall still be on time.'],
  R025: ['marius', 'The board is a screen now. It says the same thing. In orange.'],
  R026: ['colette', 'A machine. It prints. Good. I was running out of pencil.'],
  R027: ['basile', 'They have put a glass door on my kiln and a notice beside it. I have not read the notice.'],
  R028: ['emile', 'There is a sign on the bridge now. No cattle. I have not shown it to them.'],
  R029: ['leonie', 'It looks the way it did when I was fourteen. I did not like it then either.'], // any time before job 9
  R030: ['leonie', 'They have paved it. Under my chair. While I sat.'], // after job 9
  // Neighbours, at the hole
  R031: ['awa', 'Second floor. That is my kitchen. I left the window open.'], // looking up
  R032: ['leonie', 'You are never at home, you.'], // to her
  R033: ['awa', 'You went down three floors for jam. In the dark.'],
  R034: ['awa', 'The top floor never turns the lamp off. On nights I can see it from the ward. I look for it.'], // to you
  // The radio
  R035: ['radio', 'Listeners on the boulevard report colour. We repeat: colour. Please do not stare. It has had a long night.'], // first street home
  R036: ['radio', 'Network has returned to parts of the town. Your messages are arriving. They are all from twelve past four. Yes. We know what they say.'],
  R037: ['radio', 'The screens at the stops now read "next bus", and then nothing. We find that honest.'],
  // Anybody in the street: the pools below
  R038: ['street', 'My telephone says twelve past four. The church says twelve past four. For once they agree, and I hate it.'], // stranded
  R039: ['street', 'I parked here. There was a here.'], // stranded
  R040: ['street', 'The cash machine is a wall. I put my card into a wall.'], // stranded
  R041: ['street', 'A man in a hat asked me what my shoes were for.'], // stranded
  R042: ['street', 'Lights on. Fridge on. It is still twelve past four. One thing at a time.'], // at home
  R043: ['street', 'My street is back. It was only gone nine hours. I have complained about less.'], // at home
  R044: ['street', 'They have painted a bicycle on the road. Flat. Somebody should tell it.'], // in a hat, in a home street
  R045: ['street', 'It says "next bus". It has said "next bus" for some time.'], // in a hat, at a screen
  R046: ['kim', 'It does telephones? Leave it with me. I shall feed it.'], // Zapachou charges her tablet
  R047: ['street', 'Seven per cent. From a small animal. I have paid more for less.'], // Zapachou charges a telephone
  // On the road
  R048: ['yanis', 'Left at the bakery! The lit one!'], // at the bakery
  R049: ['bakary', 'Round her! She will not move for anybody!'], // beside Odile's bus
  // Later
  R050: ['awa', 'You look as if you had been up all night.'], // in the street, passing you
  R051: ['street', 'Is that a spear? On a Wednesday.'], // in the street
  R052: ['bakary', 'No ticket? Sit down. I did not see you.'], // you board
  R053: ['bakary', 'Not the first seat. She is asleep. Thirty-one years. Let her.'],
  R054: ['kim', 'Eight o\'clock. Room two hundred and four. I knew all of it at twelve past four.'], // beside her
  R055: ['lurdes', 'Who gilded that road? No brush. No patience. It will last, mind.'], // the gold, through the glass
  R056: ['yanis', 'Still warm. The first since yesterday. Do not tell him I gave them away.'], // the market stop, through the door
  R057: ['street', 'On time. They will be wanting a medal.'], // a stop's screen
  R058: ['street', 'Bonjour. No. I take it back. Too early.'], // on the bus
  R059: ['bus', 'Next stop: the station. Change here for everywhere else.'], // the recorded voice
  R060: ['aria', 'A bus. Bread. People who are late for small things. So this is an ordinary morning. I have read about them.'], // on the bus, once
  R061: ['street', 'They put anything in front of the station now.'], // at the rank
  R062: ['street', 'Do not move it. I am filming. Nobody move it.'], // filming
  R063: ['aria', 'They are all filming. Nobody will believe them. Good.'],
  R064: ['lurdes', 'He never likes anybody. He likes that. I do not know what that is.'], // her dog and Zapachou
  R065: ['street', 'She slept. Four hours. I am a new man. I shall be an old one by noon.'], // the father; later
  R066: ['deniz', 'Wire is up over the gold. Do not thank me. Thank the gold. It holds a bolt.'], // any time after job 2
  // The hull, and a door
  R067: ['ines', 'Not him. He has never fired anything that thin. Nobody has.'],
  R068: ['ines', 'A piece has come off. There, by the wheel. May I? I should know every white there is. I do not know this one.'],
  R069: ['aria', 'Keep it. It is yours anyway.'],
  R070: ['awa', 'Do not ring. The top floor is asleep. At last.'], // at the door of number eleven
  // Added with Street
  R071: ['street', 'I plead in Paris at nine. The train is at five. I have never been so well prepared, or so far from Paris.'], // Olivier; at the court
  R072: ['street', 'Night duty. Nobody has rung since twelve past four. I have put the cough syrups in order. Twice.'], // Samia; at her hatch, the lower street home
  R073: ['street', 'You are the first face at this hatch tonight. You need nothing. Nobody does. They only want it lit.'], // Samia; to you
});
// Said by whoever stands there, a man (street1) or a woman (street2), like EARTH_POOLS in js/earthmood.js. The father, the rider, Olivier and Samia are one figure each: 'street', with a voice of their own.
const YEAR_POOLS = {
  night: ['R038'], stranded: ['R038', 'R039', 'R040', 'R041'], home: ['R042', 'R043'], hat: ['R044'], hatscreen: ['R045'], charged: ['R047'],
  wednesday: ['R051', 'R061'], ontime: ['R057'], onbus: ['R058'], filming: ['R062'],
};
