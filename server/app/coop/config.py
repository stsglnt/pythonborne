"""Co-op balance. Every value here is a design decision (see docs/implementation-specs/001-coop-phantom-summoning.md section 8).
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
SPLIT_BONUS_TIME = 30        # split information: explaining takes time
MAX_CHARGES = 3              # elimination charges, kept for the whole session
REVIVE_STREAK = 3            # right answers in a row the phantom needs to bring the host back
REVIVE_HP = 0.3              # the host comes back with this share of max HP
CODE_TIME = 150              # a write-it-yourself question, same as solo
NEXT_AFTER = 20              # seconds on the result before the next question starts by itself
# small enemies: which mechanic (camps use Lock-in + code quests; bosses rotate split -> lock -> elim, phase II split)
MECHANIC_BY_TAG = {"guardian": "split", "phantom": "elim", "mimic": "elim", "warden": "lock"}
CHAT_MAX = 300               # free-text chat: characters per message
CHAT_EVERY = 1.0             # seconds between two messages from one player
