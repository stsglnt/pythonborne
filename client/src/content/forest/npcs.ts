// Hearthwood's neighbours. Each wanderer asks for help with a shrine (named exactly as it appears on
// the map) and a camp. Nobody in Hearthwood comes to harm: none of them are fragile, and they wait
// for you as long as it takes.
import type { Npc } from '../npcs';
import type { Herald } from '../heralds';

export const NPCS_FOREST: Npc[] = [
  {
    id: 'bristle', region: 'hw-hollow', name: 'Mrs. Bristle, the Baker', sprite: 'Pig', mini: 'acorn-catch', camp: 'hh-funcs', charm: 'coal', fragile: false,
    lines: {
      intro: [
        'Oh! A new face. Come in, come in, mind the flour.',
        'I bake acorn bread for the whole Hollow, but this autumn the acorns fall faster than my old paws can catch them at the Shrine of the Falling Acorns.',
        'And the squirrel by the brook, the one who hoards keys, has filed my recipes under the wrong names. I asked for "bread" and got "breakfast".',
        'Catch me some acorns and help that squirrel sort its keys, and I will bake you something warm.',
      ],
      waiting: ['The acorns still tumble at the Shrine of the Falling Acorns, and the squirrel by the brook still has my recipes in a muddle. No rush, dear. Have a biscuit.'],
      miniDone: ['A whole basket of acorns! Lovely. Now, that squirrel and its keys…'],
      campDone: ['The squirrel found my bread recipe under "bread". Imagine. Now, if you could catch a few acorns at the shrine…'],
      reward: ['Acorns and recipes, both! The oven is already warm.', 'Take this little coal from my oven. It stays warm, and so will you: every right answer will mend you a little.'],
      after: ['Eat something proper before a long fight, dear. Brains run on breakfast.'],
      dead: ['The bakery is closed for the afternoon. A note on the door says "Gone for a nap. Back soon."'],
    },
  },
  {
    id: 'fennick', region: 'hw-meadow', name: 'Fennick, the Fiddling Frog', sprite: 'MaskFrog', mini: 'firefly-jars', camp: 'lm-tests', charm: 'petal', fragile: false,
    lines: {
      intro: [
        'Evening! Do you dance? No? Then you can help.',
        'I play the fiddle at the Lantern Fair every night, but the fireflies at the Shrine of the Firefly Jars have got loose, and you cannot dance in the dark.',
        'And Doctor Clover, my cousin by the pond, keeps testing the bridge so carefully that nobody can cross it. Somebody needs to show him which tests matter.',
        'Fill the jars, help the doctor, and I will play you a song so fast your feet will remember it.',
      ],
      waiting: ['The fireflies are still loose at the Shrine of the Firefly Jars, and my cousin is still testing that bridge. I will keep tuning.'],
      miniDone: ['Light! Glorious light. Now my cousin and his bridge…'],
      campDone: ['Clover let everyone cross! Only the tests that matter, he says. Now, those fireflies…'],
      reward: ['Light and a bridge. A fair worth playing for!', 'Here, a petal from the dance floor. It drifts ahead of you, and your feet follow faster.'],
      after: ['Take a dance break now and then. Stiff legs make stiff thinking.'],
      dead: ['The fiddle lies in its case. Fennick has gone to listen to the crickets for a while.'],
    },
  },
  {
    id: 'tumble', region: 'hw-roots', name: 'Tumble, the Librarian Mouse', sprite: 'mon:Mouse', mini: 'pantry-sort', camp: 'rc-pg', charm: 'ring', fragile: false,
    lines: {
      intro: [
        'Shh. Oh, it\'s fine, nobody is reading. Nobody can find anything to read.',
        'Everything the Deeps knows ends up somewhere: the ledgers, the pantry, the ferry. But the jars at the Shrine of the Pantry Shelves have been put back on all the wrong shelves.',
        'And Echo, the bat who counts in the dark, reads every page of every ledger to find a single name. It takes him all night. He has never heard of an index.',
        'Sort the jars and teach Echo to use an index, and I will find you something from the special shelf.',
      ],
      waiting: ['The jars are still muddled at the Shrine of the Pantry Shelves, and Echo is still reading every page. I made tea.'],
      miniDone: ['Every jar on the right shelf. You would make a fine librarian. Now, poor Echo…'],
      campDone: ['Echo found the name in a blink and went to bed early! Now the pantry jars…'],
      reward: ['Order, at last. Thank you.', 'From the special shelf: a ring with two keys made for each other. The first wrong answer in any fight will only sting half as much.'],
      after: ['Write things down, friend. A good note saves a long search.'],
      dead: ['A sign on the desk: "Back in five minutes." It has said that for a while.'],
    },
  },
  {
    id: 'bao', region: 'hw-heights', name: 'Bao, the Kite-Maker', sprite: 'mon:Panda', mini: 'kite-day', camp: 'wh-ops', charm: 'hourglass', fragile: false,
    lines: {
      intro: [
        'Ah, a visitor with good timing. The wind is perfect today.',
        'I make kites for every child on the Heights, but my test kite keeps tangling at the Shrine of the High Kites, and I am too round to chase it.',
        'And Kestrel the weather-watcher has stopped telling anyone when storms come. Too many warnings, she says, and nobody listened. Now there are no warnings at all.',
        'Fly my kite and help Kestrel find the warnings that matter, and I will give you something that makes time feel slower.',
      ],
      waiting: ['The kite still tangles at the Shrine of the High Kites, and Kestrel still says nothing about the weather. Sit, the wind will wait.'],
      miniDone: ['It flew! Look at it go. Now, about Kestrel…'],
      campDone: ['Kestrel warned us about the hail this morning, only the hail, and everyone listened. Now my kite…'],
      reward: ['A flying kite and an honest forecast. A good day on the Heights.', 'Take my old hourglass. It counts the seconds a little slower when you need them.'],
      after: ['Look at something far away now and then. Your eyes were made for hills, not only for screens.'],
      dead: ['The kite workshop is quiet. Bao is lying in the grass, watching clouds.'],
    },
  },
];

export const HERALDS_FOREST: Herald[] = [
  {
    region: 'hw-hollow', name: 'Old Tom, Who Keeps the Kettle', sprite: 'mon:Bear',
    lines: [
      'Hello, little one. Welcome to Thimblewick Hollow. Sit by the hearth a moment; nobody here is in a hurry.',
      'The creatures around the Hollow are muddled about Python: lists and dicts, functions, a few tidy habits. Some have travelled and talk about Go and the ideas every language shares. The hedgehog is tangled in git.',
      'None of it is hard. All of it is used every day. Help them one by one and Bramwell, under the great oak, might even stop grumbling.',
      'When you are tired, come back to the hearth. Resting is part of the journey, not a break from it.',
      'They say a little round door opens in the oak roots for those who look closely.',
    ],
  },
  {
    region: 'hw-meadow', name: 'Marigold, the Market Raccoon', sprite: 'mon:GoldRacoon',
    lines: [
      'Welcome to Lanternmeadow! Everything here is built to be seen: every stall, every lantern, every button.',
      'The creatures of the meadow build with React and with Angular, and argue about which is nicer. The answer is: the one your team knows. Learn both and you can help anyone.',
      'And Doctor Clover tests everything twice. Learn from him: a good test is a gift to whoever comes after you.',
      'Behind the tallest sunflower there is a gap in the hedge. I have never been brave enough to look.',
    ],
  },
  {
    region: 'hw-roots', name: 'Juniper, the Archivist', sprite: 'LionYellow',
    lines: [
      'You found the Deeps. Mind your head on the roots, and your feet on the mushrooms.',
      'Down here we keep things: ledgers in tables, notes in jars, messages on the newt ferry. Learn how to ask for them (SQL), how to keep them fast (indexes, caches) and how to pass them along (queues).',
      'And learn how the pieces fit together. A tidy system, like a tidy burrow, is easier to live in.',
      'One root down here has a doorknob. Nobody remembers who put it there.',
    ],
  },
  {
    region: 'hw-heights', name: 'Sunny, Who Reads the Wind', sprite: 'Monkey',
    lines: [
      'Up you come! Hold on to your scarf. This is Windwhistle Heights.',
      'Here everything gets packed, shipped and kept running: crates (containers), windmills that turn by themselves (Kubernetes), and weather-watchers who notice trouble early.',
      'And in the old windmill lives an owl who predicts words, and a robin with a robot friend. Learn how they think, and how to work with them without letting them steer.',
      'Above the last windmill a cloud never moves. Some say there is a path up into it.',
    ],
  },
];
