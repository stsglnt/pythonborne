// The Angular path's wanderers: one in every land of the lamplit city. Each speaks in riddles about a
// shrine (named exactly as it appears on the map) and a creature of a camp. Finish the shrine with any
// medal, fell the creature, then return. Fell the land's great enemy first and the fragile ones are lost.
import type { Npc } from '../npcs';

export const NPCS_NG: Npc[] = [
  {
    id: 'wendel', region: 'js-core', name: 'Wendel, Behind the Shutters', sprite: 'OldMan2', mini: 'queue-keeper', camp: 'js-async', charm: 'bell', fragile: true,
    lines: {
      intro: [
        'Who\'s there? Don\'t open the shutters. Just listen.',
        'I used to ring the bells of this Ward. Two ropes: one for the little tasks that must run at once, one for the big ones that can wait their turn.',
        'Now the ropes are tangled. At the Shrine of Two Queues the callbacks come and I can\'t tell which rope they belong to. My hands shake.',
        'And the one who rings the great bell, the Bell-Ringer of the Loop, rings it out of order. Promises answered after timeouts... it\'s madness.',
        'Sort the queues. Silence the ringer. Then knock, softly. If I still answer, I have something for you.',
      ],
      waiting: ['The Shrine of Two Queues is still tangled... and the Bell-Ringer of the Loop still rings out of turn. I hear it through the shutters.'],
      miniDone: ['The queues are sorted. I can hear the difference. But the Bell-Ringer of the Loop still rings out of turn.'],
      campDone: ['The great bell is quiet. Thank you. But the queues at the Shrine of Two Queues are still in a knot.'],
      reward: ['Ah... the bells ring true again. Microtasks first, then the rest.', 'Take this bell. When something strikes at you, sometimes it will not block you at all.'],
      after: ['I\'ll keep the shutters closed, if you don\'t mind. The night here is long. But at least it is in order.'],
      dead: ['The shutters hang open. Inside, an old man sits very still, a tangle of bell ropes in his lap.'],
    },
  },
  {
    id: 'agathe', region: 'ts-cathedral', name: 'Sister Agathe of the Margins', sprite: 'Villager2', mini: 'compiles-or-not', camp: 'ts-narrow', charm: 'ring', fragile: true,
    lines: {
      intro: [
        'Hush, hunter. In this cathedral every word must say what it is.',
        'I copied the confessions into the margins of the great books. Those that compile in black ink, those the compiler refuses in red.',
        'At the Shrine of the Strict Confession the lines come too fast now, and I\'ve begun to write red where it should be black.',
        'Worse: the Narrowing Choir has stopped singing in tune. They used to narrow every union to its truth; now they shout "any" and nobody can hear the difference.',
        'Hear the confessions. Bring the choir back to pitch. Then return, and I will give you what I wear.',
      ],
      waiting: ['The confessions wait at the Shrine of the Strict Confession, and the Narrowing Choir still shouts "any". I can barely write.'],
      miniDone: ['Black ink and red, each in its place. But the Narrowing Choir still sings off key.'],
      campDone: ['The choir narrows again: string here, number there. Lovely. But the Shrine of the Strict Confession still waits for you.'],
      reward: ['The margins are clean again.', 'This ring holds two keys that only fit each other, like a type and its guard. The first blow in each fight will land only half as hard.'],
      after: ['Unknown is honest. Any is a lie that compiles. Remember that, and the cathedral will be kind to you.'],
      dead: ['Sister Agathe slumps over her book. The last line in the margin is written in red: "any".'],
    },
  },
  {
    id: 'pip', region: 'hc-quarter', name: 'Pip, the Painter\'s Boy', sprite: 'Boy', mini: 'flex-fling', camp: 'hc-layout', charm: 'petal', fragile: true,
    lines: {
      intro: [
        'You\'re not one of the painters, are you? Good. They frighten me.',
        'I hang the frames for them. Left, right, centre, spaced out just so. But at the Shrine of the Hanging Frames they keep moving when I look away.',
        'And the one who guards the grid, the Gridwarden, has locked every frame into tracks I can\'t understand. Columns and rows, rows and columns...',
        'If you could hang the frames properly, and teach the Gridwarden a lesson...',
        'I found something pretty in the gutter. You can have it. Please come back.',
      ],
      waiting: ['The frames still drift at the Shrine of the Hanging Frames, and the Gridwarden still won\'t let anything out of its tracks.'],
      miniDone: ['The frames hang straight! But the Gridwarden still holds the quarter in its tracks.'],
      campDone: ['The Gridwarden\'s gone quiet! But the frames at the Shrine of the Hanging Frames still drift.'],
      reward: ['Everything hangs where it should. Even me.', 'Here, a petal from the painted flowers. It drifts ahead of you and you follow it without thinking. You\'ll walk faster.'],
      after: ['Space-between, space-evenly... I know them all now. The painters say I might be one of them some day. I hope not.'],
      dead: ['A little boy lies under a fallen frame. It has landed perfectly centred.'],
    },
  },
  {
    id: 'ansel', region: 'ng-cathedral', name: 'Ansel, Lapsed Chorister', sprite: 'Knight', mini: 'lifecycle-litany', camp: 'ng-life', charm: 'hourglass', fragile: true,
    lines: {
      intro: [
        'Don\'t look at me like that. I sang in the choir once. I knew every verse of the litany.',
        'Constructor, changes, init... then the hooks of content and view, in their proper order, and at the end the quiet one, destroy.',
        'I forgot the order. One night I sang init before changes and the whole cathedral went silent. They cast me out.',
        'The Shrine of the Ordered Hymn still sings it. And the Hook-Bearer, who carries every hook on a chain, walks the nave as if he owned it.',
        'Sing the litany. Take the hooks from him. Then I\'ll give you the hourglass I kept from my choir days.',
      ],
      waiting: ['The Shrine of the Ordered Hymn is still singing without me, and the Hook-Bearer still rattles his chain in the nave.'],
      miniDone: ['You sang it in order. I heard it from out here. Now the Hook-Bearer and his chain.'],
      campDone: ['The Hook-Bearer is down and his hooks are scattered. But the litany at the Shrine of the Ordered Hymn still needs a voice.'],
      reward: ['The litany is sung and the chain is broken. Maybe I can go back in.', 'Take the hourglass. Its sand falls more slowly when you are afraid: a few more seconds on every question.'],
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
    id: 'quill', region: 'wp-wharf', name: 'Quill, the Smuggler\'s Clerk', sprite: 'NinjaDark', mini: 'preflight-customs', camp: 'wp-cors', charm: 'seal', fragile: true,
    lines: {
      intro: [
        'Keep your voice down. The customs men have ears in every crate.',
        'I forge papers. Well. Forged. Now I just read them, and tell honest captains which cargo gets waved through and which gets a full inspection first.',
        'At the Shrine of the Harbour Papers the ships come too fast for me now. Simple or preflight, simple or preflight...',
        'And the Customs Officer of Origins has started turning away ships from every harbour but his own. Trade is dying.',
        'Read the papers for me. Teach that officer what an allowed origin is. Then come find me, quietly.',
      ],
      waiting: ['The ships still queue at the Shrine of the Harbour Papers, and the Customs Officer of Origins still turns everyone away.'],
      miniDone: ['You read them like a clerk born to it. Now the Customs Officer of Origins.'],
      campDone: ['The officer has learned some manners. But the Shrine of the Harbour Papers is still backed up.'],
      reward: ['Trade flows again. Nobody will ever know it was us.', 'Here: the customs seal itself. Stamped on every reply that ever said "OK". You\'ll earn more embers from every fight.'],
      after: ['Remember: if you send an Authorization header, the browser asks first. Always.'],
      dead: ['Quill\'s ledger floats in the harbour, its pages full of stamps that no longer mean anything.'],
    },
  },
  {
    id: 'varnell', region: 'qa-clinic', name: 'Doctor Varnell, Who Stayed Behind', sprite: 'Vampire', mini: 'matcher-match', camp: 'qa-jest', charm: 'coal', fragile: true,
    lines: {
      intro: [
        'A visitor? Then you\'re either a patient or a hunter. Either way, sit.',
        'The others fled when the Flaky One woke. I stayed. Someone has to run the examinations.',
        'My hands aren\'t steady any more. At the Shrine of the Steady Hand I choose the wrong instrument: identity where I needed structure, exact where I needed close enough.',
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
    id: 'hobb', region: 'ar-clocktower', name: 'Hobb, the Masked Clockwright', sprite: 'MaskFrog', mini: 'bundle-budget', camp: 'ar-build', charm: 'eye', fragile: false,
    lines: {
      intro: [
        'Tick. Tock. Don\'t mind the mask; the gears spit oil.',
        'I keep the great clock light. Every gear that isn\'t needed at the first stroke is hung further up, to be fetched only when it\'s needed.',
        'At the Shrine of the Weighed Gears they ask me which gears go in first and which can wait, and I keep loading them all at once. The clock grows heavy.',
        'And the Bundler in the Gears stuffs everything into one great lump. Four megabytes of gear, all at the first stroke!',
        'Weigh the gears. Break the Bundler\'s lump. Then I\'ll lend you an eye that sees through what hides.',
      ],
      waiting: ['The Shrine of the Weighed Gears still waits, and the Bundler in the Gears still stuffs the clock to bursting.'],
      miniDone: ['Light as a feather at the first stroke. Now the Bundler.'],
      campDone: ['The lump is split into tidy chunks. Lovely. The Shrine of the Weighed Gears still waits for you, though.'],
      reward: ['The clock strikes on time, and lightly.', 'My eye. Every grove hidden behind the trees will be marked on your map.'],
      after: ['If it\'s not on the first screen, it can wait. That\'s all architecture is, really. Tick.'],
      dead: [],
    },
  },
];
