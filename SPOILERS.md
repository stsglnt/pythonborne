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
