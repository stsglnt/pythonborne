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

- The runner, flyer and climber give you 3 lives; the platformer gives 5, plus lantern checkpoints.
- Losing all your lives throws you back out, with no death. Pickups are worth 3 embers each.
- Crossing a trial for the first time gives +150 embers. After that you can go straight to the spirit.

## The spirits

- Each spirit has 12 questions and a phase II of 6 harder ones.
- There is no clock, unless an amulet adds one.
- Losing counts as a death.
- The first win gives +600 embers, a Skip Flask II and the cosmetic in the table.

## The Rootway (hidden roads between lands)
The gates between lands still open only when a land's great enemy falls. The Rootway is the hidden way around them.
- **Finding it:** in the Cradle, climb past the Warden of Floored Division (the high ledge in the Eternal City) and jump the gap to the right: a dark arch with glowing roots, "Step into the roots". In every other land, crossing that land's hidden trial finds it.
- **Using it:** once found, every hidden way you have opened (the cut tree, the lift) offers "Follow the Rootway" to any land. You climb out of that land's own hidden way, which stays open behind you, and the land counts as visited (fast travel works from then on).
- **Hints:** each land's herald by the campfire mentions roots or "a way down" in their last line.
- **Decoys:** every land also has 5–9 forest-edge trees that shimmer exactly like the hidden way. Cutting one gets a joke (every third one, a sort-of hint); cutting the last decoy while the real one still stands says so. The real one says nothing.

## The Angular path's hidden places
Same rules as above, but every one of the eight lands has one, the Lamplit Ward included (there is no Eternal City on this path). The heralds' last lines point at each door.

| Land | Door | Trial | Kind | Spirit | Asks about | Reward |
|---|---|---|---|---|---|---|
| The Lamplit Ward | a warm drain grate | The Gas Mains | platformer | The Main-Thread Leech | browser runtime performance | Valve-Stompers |
| The Cathedral of Strict Types | a confessional with no priest | The Candle Procession | lane runner | The Inquisitor of Contracts | designing types and public APIs | Robe of the Covenant |
| The Painted Quarter | a painted-over door | The Scaffolding | climber | The Gallery Ghost | UX, design systems, accessibility | Sphinx Crown |
| The Choir Cathedral | a door behind the organ | The Organ Pipes | climber | The Old Choirmaster | Angular architecture and migrations | Inkseer Cowl |
| The Tidewatch Hamlet | a rotten trapdoor on the pier | The Undertow | flyer | The Drowned Cantor | state sync, races, optimistic UI | Circlet of Quorum |
| The Fogbound Wharf | an unlocked customs shed | The Smugglers' Run | lane runner | The Wrecker | frontend incidents and security | On-Call Hoodie |
| The Clinic of the Last Vigil | a ward door left ajar | The Specimen Line | platformer | The Head Physician | testing strategy and releases | Schema Plate |
| The Astral Clocktower | the clock face | Through the Gearstorm | flyer | The Moon Presence of Systems | frontend system design | Synthweave Mantle |

The rewards reuse the Python path's cosmetics, so a look won on one path is already owned on the other.
