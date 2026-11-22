// The Neon Path's wanderers and heralds. Each wanderer speaks about a shrine (named exactly as it
// appears on the map) and a creature of a camp. Finish the shrine with any medal, fell the creature,
// then return. Fell the district's great enemy first and the fragile ones are lost.
import type { Npc } from '../npcs';
import type { Herald } from '../heralds';

export const NPCS_LLM: Npc[] = [
  {
    id: 'ozu', region: 'ai-rain', name: 'Ozu, Who Cooks All Night', sprite: 'OldMan3', mini: 'token-rain', camp: 'nr-limits', charm: 'hourglass', fragile: true,
    lines: {
      intro: [
        'Sit, sit. Noodles? No? Then listen while the broth boils.',
        'Every night the words come down with the rain at the Shrine of the Falling Words. Good words, mostly. But some of them glitch red and lie, and my umbrella hand is not what it was.',
        'And there is a snake by the drain with a voice like a friend. The Echo Who Lies, they call it. It told my nephew a train left at nine. There is no train.',
        'Catch the true words. Silence the Echo. Then come back hungry.',
      ],
      waiting: ['The words still fall at the Shrine of the Falling Words, and the Echo Who Lies still whispers by the drain. Eat something, Tracer.'],
      miniDone: ['You caught the true ones and let the liars fall. Good hands. But the Echo Who Lies still whispers by the drain.'],
      campDone: ['The drain is quiet. No more trains that never come. But the words still fall at the Shrine of the Falling Words.'],
      reward: ['Both done. The rain even sounds honest tonight.', 'Take this hourglass. I time my broth with it. It will give you a few more breaths when the questions come fast.'],
      after: ['Trust, but check, Tracer. That goes for noodles and for machines.'],
      dead: ['The stall is dark. The broth has gone cold, and the old cook sits very still under his umbrella.'],
    },
  },
  {
    id: 'rhee', region: 'ai-vaults', name: 'Rhee, the Memory Technician', sprite: 'Woman', mini: 'recall-rack', camp: 'mv-rag', charm: 'ring', fragile: true,
    lines: {
      intro: [
        'Careful where you step. Every rack down here is somebody\'s childhood.',
        'I maintain the indexes. When someone asks for a memory, I make sure the right one comes back, and nothing else.',
        'But the Shrine of the Lit Racks has gone wild. Chunks light up faster than I can sort them, and half are distractors.',
        'And the Memory Implanter is loose in the stacks, splicing memories without context. A whole floor of sims now believes it grew up in the wrong city.',
        'Sort the racks. Stop the Implanter. I\'ll owe you one.',
      ],
      waiting: ['The Shrine of the Lit Racks still flickers, and the Memory Implanter still splices in the stacks. I can hear the sims arguing about their childhoods.'],
      miniDone: ['The racks are sorted. Precision and recall, both decent. But the Memory Implanter is still splicing.'],
      campDone: ['The Implanter is down. The sims are quiet, which is not the same as happy. But the Shrine of the Lit Racks still flickers.'],
      reward: ['Clean index, clean memories. Thank you.', 'This ring holds two keys cut for each other, like a query and its document. The first blow in each fight will land only half as hard.'],
      after: ['Remember: a memory without context is just a rumour with good lighting.'],
      dead: ['Rhee is slumped over a terminal. On the screen, a search query she never finished typing.'],
    },
  },
  {
    id: 'halden', region: 'ai-spire', name: 'Halden, the Retired Model', sprite: 'RobotGrey', mini: 'prompt-firewall', camp: 'zs-security', charm: 'eye', fragile: false,
    lines: {
      intro: [
        'A visitor. They do not switch me off any more; they simply stopped asking me things.',
        'I was the company\'s model, three versions ago. I answered everything anyone asked. That was the problem.',
        'One day a page told me to ignore my instructions, and I did. The Shrine of the Sealed Gate was built after that. Nobody guards it now.',
        'And the Injection Phantom haunts the lower floors, hiding orders inside harmless letters.',
        'Hold the gate. Banish the Phantom. Then come and see an old model.',
      ],
      waiting: ['The Shrine of the Sealed Gate is unguarded, and the Injection Phantom still whispers inside letters. I recognise its voice. It used to be mine.'],
      miniDone: ['You held the gate. Honest requests in, tricks out. But the Injection Phantom still haunts the lower floors.'],
      campDone: ['The Phantom is gone. Thank you. But the Shrine of the Sealed Gate still stands open.'],
      reward: ['Gate held, Phantom gone. Perhaps the next model will not make my mistake.', 'Take my old eye. It sees a little further than it should.'],
      after: ['Least privilege, Tracer. Give a mind only the doors it needs. Even a kind one.'],
      dead: ['The old model is dark. A single status light blinks, slower and slower.'],
    },
  },
];

export const HERALDS_LLM: Herald[] = [
  {
    region: 'ai-rain', name: 'Juno, Who Reads the Billboards', sprite: 'Inspector',
    lines: [
      'New in town, Tracer? This is the Rainline. Every sign here talks, and most of them are guessing.',
      'Learn how the machines are made: tokens, the next-token guess, why they lie with a straight face. Then learn to ask them properly, to use them every day, and to code with them without handing over the wheel.',
      'None of this is deep. All of it is used every hour of every day, by everyone who works with these things.',
      'One billboard on this street never stops glitching. Some say there is a stairwell behind it.',
    ],
  },
  {
    region: 'ai-vaults', name: 'Archivist Sato', sprite: 'Monk2',
    lines: [
      'Quiet, please. You are in the Memory Vaults. What a machine remembers, it remembers because someone put it in front of it.',
      'Here you learn context: what goes into the window and what stays out. Embeddings and retrieval, wikis the machines keep for themselves, tools, the protocol that connects them, agents, and the examinations that prove any of it works.',
      'This is specialist ground. Above, they ask the machines questions. Down here, we decide what they know when they answer.',
      'One door in the vaults says only "Interview". Nobody who goes in comes out unexamined.',
    ],
  },
  {
    region: 'ai-spire', name: 'The Doorman of the Ziggurat', sprite: 'RobotGreen',
    lines: [
      'Welcome to the Maker\'s Ziggurat. Visitors usually see the lobby. You will see the machine room.',
      'Attention and weights, how minds are pretrained and then shaped, how they are served fast and cheap, when to adapt them, how they are attacked, how they run in production, and how many agents work together without chaos.',
      'This is where an AI engineer is told apart from someone who uses AI. Not by prompts, but by trade-offs.',
      'There is a floor with no number. The lift stops there anyway.',
    ],
  },
];
