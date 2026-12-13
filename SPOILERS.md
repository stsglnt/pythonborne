# Spoilers: the hidden places

**Stop here if you want to find them yourself.**

In every land after the Cradle, one ordinary-looking tree (or, in rocky lands, a rock) at the edge of a forest hides a way down. It is reachable from exactly one side and sheds sparks in the land's colour. Strike it with the sword, then step on the well. Positions are seeded per land (`placeLift()` in `src/world/map.ts`). They don't appear on the map.

| Land | Trial | Kind | Spirit | Asks about | Reward |
|---|---|---|---|---|---|
| Starlit Athenaeum | The Endless Stacks | climber | Oraculum, the Prompt-Woven | prompting LLMs | Inkseer Cowl |
| Gilded Citadel | The Courier's Highway | lane runner | Covenant, Keeper of Contracts | API design | Robe of the Covenant |
| Thunderspire of Routes | The Pipeworks Beneath | platformer | Throttlemaw, the Backpressure Beast | running backends in production | Valve-Stompers |
| Relational Depths | The Index Mines | lane runner (mine cart) | Normalis, the Schema Golem | data modelling | Schema Plate |
| Frostpeaks of the Shards | The Shard Caverns | flyer | Quorra the Eventual | distributed systems and caching | Circlet of Quorum |
| The Emberworks | The Assembly Line | platformer with conveyors | The Pager, Who Never Sleeps | engineering practice, incidents | On-Call Hoodie |
| Architect's Bloomwood | The Blueprint Spire | climber | The Whiteboard Sphinx | system design | Sphinx Crown |
| Cloudreach Ruins | Above the Storm | flyer | Synthex, the Agent Swarm | LLM systems, RAG, agents | Synthweave Mantle |

## Trial rules

- The runner, flyer and climber give you 3 lives; the platformer gives 5. No saving: lanterns are only lights, a hit puts you back on the last safe ground, and every run starts from the beginning.
- Losing all your lives throws you back out, with no death. Pickups are worth 3 embers each.
- A little chest pulses at the end of the progress bar until you have reached it once ("Something glints at the far end").
- Reaching the far end the first time: +750 embers, a Skip Flask II and the cosmetic in the table (in Hearthwood also the Burrow keepsake; the Open Door's glade also brings Goosey). These are what the spirits used to guard.
- Behind it a door leads to the **next land only** (not in the last land). Running the trial again leads there again.

## The spirits (retired)

The spirits no longer fight: the trial's far end gives their reward instead. Their names, looks and feats stay (the leaderboard still counts the Open Door and the Long View, Elegy and the others as before), and their questions stay in the content (question ids are never deleted).

## The Rootway (hidden roads between lands)
The gates between lands still open only when a land's great enemy falls. The hidden ways are the way around them, one land at a time.
- **Finding it:** in the Cradle, run the Eternal City to its far end: a dark arch with glowing roots, "Step through the root door". It leads to the next land only. In every other land, the door at the far end of the hidden trial leads to the next land only.
- **Using it:** you climb out of the next land's own hidden way, which stays open behind you, and the land counts as visited. After that, every hidden way you have opened offers "Follow the Rootway", but only to lands you have already walked (the campfire's fast travel does the same).
- **Hints:** each land's herald by the campfire mentions roots or "a way down" in their last line.
- **Decoys:** every land with a hidden way also has 5–9 forest-edge trees that shimmer exactly like the hidden way. Cutting one gets a joke (every third one, a sort-of hint); cutting the last decoy while the real one still stands says so. The real one says nothing.

## The Angular path's hidden places
Same rules as above. The Lamplit Ward has no spirit of its own: its hidden way is a rusted grate down to the Old Ward (below). The heralds' last lines point at each door.

| Land | Door | Trial | Kind | Spirit | Asks about | Reward |
|---|---|---|---|---|---|---|
| The Cathedral of Strict Types | a confessional with no priest | The Candle Procession | lane runner | The Inquisitor of Contracts | designing types and public APIs | Inquisitor's Surplice |
| The Painted Quarter | a painted-over door | The Scaffolding | climber | The Gallery Ghost | UX, design systems, accessibility | Gallery Doublet |
| The Choir Cathedral | a door behind the organ | The Organ Pipes | climber | The Old Choirmaster | Angular architecture and migrations | Choir Blindfold |
| The Tidewatch Hamlet | a rotten trapdoor on the pier | The Undertow | flyer | The Drowned Cantor | state sync, races, optimistic UI | Cantor's Veil |
| The Fogbound Wharf | an unlocked customs shed | The Smugglers' Run | lane runner | The Wrecker | frontend incidents and security | Wrecker's Oilskin |
| The Clinic of the Last Vigil | a ward door left ajar | The Specimen Line | platformer | The Head Physician | testing strategy and releases | Physician's Beak |
| The Celestial Clocktower | the clock face | Through the Gearstorm | flyer | The Pale Moon of Systems | frontend system design | Thinker's Cage |

## The Old Ward (hidden, below the Lamplit Ward)
The Angular path's Eternal City: the same platforming on its own burned rooftops (an AngularJS quarter under a blood moon). Warden one waits up two ledges early on; warden two sits on the high ledges after the scorched chest; the root door is at the far end.
- **Finding it:** one shimmering forest-edge tree in the Lamplit Ward hides a rusted grate. Cut it and climb down.
- **Inside:** the same rules as the Eternal City: one life, no save points, any hit or fall starts the run over from the very beginning. Street lamps are only lights. Two optional wardens (the Endless Digest, the Two-Way Bind) ask about AngularJS and migrating it. The scorched chest drops a bell when opened: step back at once.
- **The far end:** no beast any more. The root door at the far end is the Rootway to the next land. First time there: +800 embers, Skip Flask III, +1 flask and the Halo of the Waning Moon.

## The Main-Thread Leech (hidden grove, Lamplit Ward)
A ring of ordinary trees with one breakable trunk hides a grove. The Leech inside asks about browser runtime performance; beating it frees **Lampwing**, the Angular path's flying mount (F), and unlocks Leechbane Greaves.

The Angular path's rewards are its own looks; looks you have earned on either path can be worn on both.

## The Neon Path's hidden places
Same rules as above. Every district has a spirit, the first one included: the Neon Path has no hidden city (so no Rootway either). The heralds' last lines point at each door.

| District | Door | Trial | Kind | Spirit | Asks about | Reward |
|---|---|---|---|---|---|---|
| The Rainline | a flickering billboard | The Neon Overpass | lane runner | The Ad That Answers | when (not) to use AI, product judgment | Neon Tracer's Jacket |
| The Memory Vaults | a door marked Interview | The Cooling Ducts | flyer | The Lantern Examiner | evals and how to test LLM features | Examiner's Longcoat |
| The Maker's Ziggurat | a floor with no number | The Pyramid Face | climber | Elegy, the Synth Who Dreamed | alignment, interpretability, responsible use | Dreamer's Veil |

## The Jagged One (hidden courtyard, the Rainline)
A ring of ordinary trees with one breakable trunk hides a flooded courtyard. The Jagged One inside asks about jagged intelligence and the limits of LLMs; beating it wins the **Glidecar**, the Neon Path's flying mount (F). On the leaderboard it counts as the "dragon" feat; Elegy counts as the "hidden city" feat.

## Hearthwood's hidden glades
Same trial rules, one glade per realm (the first included: Hearthwood has no hidden city). Spirits ask 8 questions and 4 harder ones about the craft around the code. The heralds' last lines point at each door.

| Realm | Door | Trial | Kind | Spirit | Asks about | Reward |
|---|---|---|---|---|---|---|
| Thimblewick Hollow | a tiny round door in the oak roots | The Dandelion Run | lane runner | The Spirit of the Kettle | rest, breaks, a sustainable pace | Kettle-Warm Cardigan |
| Lanternmeadow | a gap behind the tallest sunflower | The Seed Drift | flyer | The Spirit of the Open Door | kindness, postmortems, accessibility | Sunflower Scarf (and Goosey, the flying mount) |
| Rootcellar Deeps | a root with a doorknob | The Shelf Climb | climber | The Spirit of the Ledger | learning well, careers, interviews | Moss-Lined Coat |
| Windwhistle Heights | a path into a cloud that never moves | The Cloud Steps | platformer | The Spirit of the Long View | security habits, privacy, backups | Cloud-Grey Cloak |

On the leaderboard the Open Door counts as the "dragon" feat and the Long View as the "hidden city" feat.
