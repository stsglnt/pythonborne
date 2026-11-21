"""Co-op balance. Every value here is a design decision (see docs/coop-spec.md section 8).
Rule: co-op never shortens a question timer."""

ENEMY_HP_MULT = 1.6          # camps (quests) in co-op
BOSS_HP_MULT = 1.8           # bosses in co-op
PHANTOM_HP_MULT = 0.7        # the phantom is frailer
RESONANCE_MULT = 1.5         # both right and agreed
DEBATE_TIME = 30             # seconds; never below 30
QUESTION_TIME = 30           # plain question; never below the solo timer
QUESTION_TIME_CODE = 45      # question with code
RESULT_PAUSE = 2.5           # seconds to read the result before the next question
QUEST_ENEMY_HITS = 6         # same as solo (client/src/game/state.ts)
QUEST_HIT = 30               # HP lost per wrong answer at a camp
EMBERS_QUEST = 10            # per own correct answer, for the phantom (and per correct phase for the host)
EMBERS_BOSS = 20
SUMMON_TIMEOUT = 30          # seconds for the flame owner to accept
RECONNECT_GRACE = 30         # seconds before a dropped player ends the session
QUICK_CHAT = ["I think A", "I think B", "I think C", "I think D", "Not sure", "Trust me", "It's a trap",
              "Explain?", "Ready", "Wait", "Thanks!", "Well played"]
