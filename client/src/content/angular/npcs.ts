// The Angular path's wanderers: one in every land of the lamplit city. Each speaks in riddles about a
// shrine (named exactly as it appears on the map) and a creature of a camp. Finish the shrine with any
// medal, fell the creature, then return. Fell the land's great enemy first and the fragile ones are lost.
import type { Npc } from '../npcs';

export const NPCS_NG: Npc[] = [
  {
    id: 'wendel', region: 'js-core', name: 'Wendel, Behind the Shutters', sprite: 'OldMan2', mini: 'beast-windows', camp: 'js-async', charm: 'bell', fragile: true,
    lines: {
      intro: [
        'Who\'s there? Don\'t open the shutters. Just listen.',
        'I used to ring the bells of this Ward. Two ropes: one for the little tasks that must run at once, one for the big ones that can wait their turn.',
        'Then the beasts came. At the Shrine of Shuttered Windows they glare out of every window, and I\'m too old to drive them back. Mind the townsfolk peeking out between them.',
        'And the one who rings the great bell, the Bell-Ringer of the Loop, rings it out of order. Promises answered after timeouts... it\'s madness.',
        'Drive back the beasts. Silence the ringer. Then knock, softly. If I still answer, I have something for you.',
      ],
      waiting: ['Beasts still glare from the Shrine of Shuttered Windows... and the Bell-Ringer of the Loop still rings out of turn. I hear it through the shutters.'],
      miniDone: ['The windows are dark again, the good kind of dark. But the Bell-Ringer of the Loop still rings out of turn.'],
      campDone: ['The great bell is quiet. Thank you. But the beasts still glare from the Shrine of Shuttered Windows.'],
      reward: ['Ah... the bells ring true again. Microtasks first, then the rest.', 'Take this bell. When something strikes at you, sometimes it will not block you at all.'],
      after: ['I\'ll keep the shutters closed, if you don\'t mind. The night here is long. But at least it is in order.'],
      dead: ['The shutters hang open. Inside, an old man sits very still, a tangle of bell ropes in his lap.'],
    },
  },
  {
    id: 'agathe', region: 'ts-cathedral', name: 'Sister Agathe of the Margins', sprite: 'Villager2', mini: 'choir-rhythm', camp: 'ts-narrow', charm: 'ring', fragile: true,
    lines: {
      intro: [
        'Hush, hunter. In this cathedral every word must say what it is.',
        'I kept the beat for the choir. Every note exactly on time, as strict as the compiler.',
        'At the Shrine of the Strict Confession the hymn has grown too fast for my old hands. The notes fall and I miss them, one after another.',
        'Worse: the Narrowing Choir has stopped singing in tune. They used to narrow every union to its truth; now they shout "any" and nobody can hear the difference.',
        'Keep the hymn\'s beat. Bring the choir back to pitch. Then return, and I will give you what I wear.',
      ],
      waiting: ['The hymn waits at the Shrine of the Strict Confession, and the Narrowing Choir still shouts "any". I can barely think.'],
      miniDone: ['Every note on time. Lovely. But the Narrowing Choir still sings off key.'],
      campDone: ['The choir narrows again: string here, number there. Lovely. But the Shrine of the Strict Confession still waits for you.'],
      reward: ['The hymn is whole again.', 'This ring holds two keys that only fit each other, like a type and its guard. The first blow in each fight will land only half as hard.'],
      after: ['Unknown is honest. Any is a lie that compiles. Remember that, and the cathedral will be kind to you.'],
      dead: ['Sister Agathe slumps over her book. The last line in the margin is written in red: "any".'],
    },
  },
  {
    id: 'pip', region: 'hc-quarter', name: 'Pip, the Painter\'s Boy', sprite: 'Boy', mini: 'paint-splat', camp: 'hc-layout', charm: 'petal', fragile: true,
    lines: {
      intro: [
        'You\'re not one of the painters, are you? Good. They frighten me.',
        'They make me hang empty frames, and at the Shrine of the Hanging Frames the frames won\'t stay still. Somebody has to paint them before they glide away. But never the painter\'s own portrait!',
        'And the one who guards the grid, the Gridwarden, has locked every frame into tracks I can\'t understand. Columns and rows, rows and columns...',
        'If you could splash those frames with colour, and teach the Gridwarden a lesson...',
        'I found something pretty in the gutter. You can have it. Please come back.',
      ],
      waiting: ['The frames still glide around empty at the Shrine of the Hanging Frames, and the Gridwarden still won\'t let anything out of its tracks.'],
      miniDone: ['The frames are full of colour! But the Gridwarden still holds the quarter in its tracks.'],
      campDone: ['The Gridwarden\'s gone quiet! But the frames at the Shrine of the Hanging Frames are still empty.'],
      reward: ['Colour everywhere, and the grid set free.', 'Here, a petal from the painted flowers. It drifts ahead of you and you follow it without thinking. You\'ll walk faster.'],
      after: ['The painters say I might be one of them some day. I hope not. Their portraits stare.'],
      dead: ['A little boy lies under a fallen frame. It has landed perfectly centred.'],
    },
  },
  {
    id: 'ansel', region: 'ng-cathedral', name: 'Ansel, Lapsed Chorister', sprite: 'Knight', mini: 'candle-snake', camp: 'ng-life', charm: 'hourglass', fragile: true,
    lines: {
      intro: [
        'Don\'t look at me like that. I sang in the choir once. I knew every verse of the litany.',
        'Constructor, changes, init... then the hooks of content and view, in their proper order, and at the end the quiet one, destroy.',
        'I forgot the order. One night I sang init before changes and the whole cathedral went silent. They cast me out.',
        'At the Shrine of the Ordered Hymn the candle procession still walks, each chorister after the one before. I used to lead it. Lead it for me: gather the candles, never break the line.',
        'And the Hook-Bearer, who carries every hook on a chain, walks the nave as if he owned it. Lead the procession. Take the hooks from him. Then I\'ll give you the hourglass I kept from my choir days.',
      ],
      waiting: ['The procession at the Shrine of the Ordered Hymn still walks without a leader, and the Hook-Bearer still rattles his chain in the nave.'],
      miniDone: ['You led the procession in order. I saw the candles from out here. Now the Hook-Bearer and his chain.'],
      campDone: ['The Hook-Bearer is down and his hooks are scattered. But the procession at the Shrine of the Ordered Hymn still needs a leader.'],
      reward: ['The procession walks and the chain is broken. Maybe I can go back in.', 'Take the hourglass. Its sand falls more slowly when you are afraid: a few more seconds on every question.'],
      after: ['ngOnChanges before ngOnInit, whenever there are inputs. I won\'t forget again.'],
      dead: ['Ansel kneels at the cathedral doors, his helmet off, his mouth still shaped around a hymn.'],
    },
  },
  {
    id: 'tull', region: 'rx-hamlet', name: 'Old Gaffer Tull', sprite: 'OldMan3', mini: 'leak-hunt', camp: 'rx-errors', charm: 'frost', fragile: false,
    lines: {
      intro: [
        'Heh. Another one come down to the water. Mind the tide; it never finishes coming in.',
        'I mended nets all my life. Every net you cast, you haul back in. Leave one out and the sea keeps pulling on it forever.',
        'At the Shrine of the Rising Water the bubbles come up, and half of them are nets somebody never hauled in. Pick those out. Leave the honest ones be.',
        'And the drowned thing that reports every error and stops dead, the Drowned Reporter, has ended more streams than any storm.',
        'Do both and I\'ll give you something cold from the bottom of the sea.',
      ],
      waiting: ['The water\'s still rising at the Shrine of the Rising Water, and the Drowned Reporter still ends every stream it touches.'],
      miniDone: ['You hauled the nets in. Good hands. Now the Drowned Reporter.'],
      campDone: ['The Reporter\'s gone back under. But the bubbles still rise at the Shrine of the Rising Water.'],
      reward: ['That\'s the way: catch the error, keep the stream alive, haul your nets in.', 'This charm\'s been on the sea floor a long time. Cold enough that old mistakes lose their bite: phantoms hit you half as hard.'],
      after: ['takeUntilDestroyed. The async pipe. Whatever you call it, haul it in.'],
      dead: [],
    },
  },
  {
    id: 'quill', region: 'wp-wharf', name: 'Quill, the Smuggler\'s Clerk', sprite: 'NinjaDark', mini: 'cannon-watch', camp: 'wp-cors', charm: 'seal', fragile: true,
    lines: {
      intro: [
        'Keep your voice down. The customs men have ears in every crate.',
        'I forge papers. Well. Forged. Now I man the harbour guns, because the fishmen row in every night.',
        'At the Shrine of the Harbour Guns the boats come too fast for me now. And I keep nearly hitting the honest fishing boats with the white sails...',
        'And the Customs Officer of Origins has started turning away ships from every harbour but his own. Trade is dying.',
        'Man the guns for me. Teach that officer what an allowed origin is. Then come find me, quietly.',
      ],
      waiting: ['The fishmen still row in at the Shrine of the Harbour Guns, and the Customs Officer of Origins still turns everyone away.'],
      miniDone: ['You held the harbour like a gunner born to it. Now the Customs Officer of Origins.'],
      campDone: ['The officer has learned some manners. But the guns at the Shrine of the Harbour Guns still need a hand.'],
      reward: ['Trade flows again. Nobody will ever know it was us.', 'Here: the customs seal itself. Stamped on every reply that ever said "OK". You\'ll earn more embers from every fight.'],
      after: ['Remember: if you send an Authorization header, the browser asks first. Always.'],
      dead: ['Quill\'s ledger floats in the harbour, its pages full of stamps that no longer mean anything.'],
    },
  },
  {
    id: 'varnell', region: 'qa-clinic', name: 'Doctor Varnell, Who Stayed Behind', sprite: 'Vampire', mini: 'steady-hand', camp: 'qa-jest', charm: 'coal', fragile: true,
    lines: {
      intro: [
        'A visitor? Then you\'re either a patient or a hunter. Either way, sit.',
        'The others fled when the Flaky One woke. I stayed. Someone has to run the examinations.',
        'My hands aren\'t steady any more. At the Shrine of the Steady Hand the needle must pass down a narrow, winding way without touching the walls, and mine trembles.',
        'And in the ward, the Mock-Stitcher sews fake organs into the patients until nobody can tell what is real.',
        'Steady my hand. Unpick the Stitcher\'s work. Then you\'ll have my coal; it never goes cold.',
      ],
      waiting: ['The Shrine of the Steady Hand is waiting, and the Mock-Stitcher is still sewing in the ward. I hear the needle.'],
      miniDone: ['A steady hand. Good. Now the Mock-Stitcher.'],
      campDone: ['No more false organs. Thank you. But my hand... the Shrine of the Steady Hand still needs yours.'],
      reward: ['The examinations pass, and for the right reasons this time.', 'This coal is still warm from a pipeline where every test passed. Every right answer will mend you a little.'],
      after: ['A test that cannot fail is not a test. It is a prayer.'],
      dead: ['Doctor Varnell lies across an operating table, a scalpel in one hand and a spy in the other.'],
    },
  },
  {
    id: 'hobb', region: 'ar-clocktower', name: 'Hobb, the Masked Clockwright', sprite: 'MaskFrog', mini: 'astral-pong', camp: 'ar-build', charm: 'eye', fragile: false,
    lines: {
      intro: [
        'Tick. Tock. Don\'t mind the mask; the gears spit oil.',
        'I keep the great clock light. Every gear that isn\'t needed at the first stroke is hung further up, to be fetched only when it\'s needed.',
        'At the Shrine of the Swinging Stars the Architect bats a star back and forth all night, and nobody can return it any more. My arms are oil and rust.',
        'And the Bundler in the Gears stuffs everything into one great lump. Four megabytes of gear, all at the first stroke!',
        'Beat the Architect at its game. Break the Bundler\'s lump. Then I\'ll lend you an eye that sees through what hides.',
      ],
      waiting: ['The stars still swing at the Shrine of the Swinging Stars, and the Bundler in the Gears still stuffs the clock to bursting.'],
      miniDone: ['You returned the stars! The Architect sulks. Now the Bundler.'],
      campDone: ['The lump is split into tidy chunks. Lovely. The Shrine of the Swinging Stars still waits for you, though.'],
      reward: ['The clock strikes on time, and lightly.', 'My eye. Every grove hidden behind the trees will be marked on your map.'],
      after: ['If it\'s not on the first screen, it can wait. That\'s all architecture is, really. Tick.'],
      dead: [],
    },
  },
];
