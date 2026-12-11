// DOM overlay on top of the Phaser canvas. Text-heavy screens (quizzes, menus, code editor) live here.

const css = `
:root {
  --gold:#e8c170; --gold-d:#a8883a; --red:#c0392b; --panel:rgba(12,10,16,.92); --line:#3a3346; --text:#e8e2d4; --muted:#9a93a8; --ok:#6cbf55; --bad:#e05040;
  --font-title:'Cinzel', 'EB Garamond', Georgia, serif;
  --font-lore:'EB Garamond', Georgia, serif;
  --font-ui:'Inter', system-ui, -apple-system, sans-serif;
  --font-mono:'JetBrains Mono', ui-monospace, monospace;
}
#ui { position:fixed; inset:0; pointer-events:none; font-family: var(--font-ui); color:var(--text); z-index:10; }
#ui .layer { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; pointer-events:auto; background:rgba(0,0,0,.55); animation: fadein .25s; }
@keyframes fadein { from { opacity:0 } to { opacity:1 } }
.panel { background:var(--panel); border:1px solid var(--line); outline:1px solid #000; box-shadow:0 0 0 3px rgba(232,193,112,.08), 0 20px 60px rgba(0,0,0,.6); padding:22px 26px; max-width:min(860px, 94vw); max-height:92vh; overflow:auto; border-radius:3px; }
.title { font-family:var(--font-title); color:var(--gold); letter-spacing:.06em; font-size:24px; margin:0 0 4px; }
.subtitle { color:var(--muted); font-size:13px; margin-bottom:14px; letter-spacing:.04em; }
.btn { font: inherit; background:#1d1924; color:var(--text); border:1px solid var(--line); padding:9px 14px; cursor:pointer; border-radius:2px; transition: border-color .1s, background .1s; text-align:left; }
.btn:hover:not(:disabled), .btn:focus-visible { border-color:var(--gold-d); background:#262030; outline:none; }
.btn:disabled { opacity:.4; cursor:default; }
.btn.primary { border-color:var(--gold-d); color:var(--gold); font-family:var(--font-title); letter-spacing:.05em; }
.row { display:flex; gap:10px; flex-wrap:wrap; align-items:center; }
.kbd { display:inline-block; min-width:18px; padding:0 5px; border:1px solid var(--line); border-radius:3px; color:var(--muted); font-size:11px; text-align:center; margin-right:8px; font-family:'JetBrains Mono', monospace; }
pre.code { background:#0a0910; border:1px solid var(--line); padding:12px 14px; font-family:'JetBrains Mono', ui-monospace, monospace; font-size:14px; line-height:1.5; overflow:auto; margin:10px 0; white-space:pre; color:#d8d4e8; }
code { font-family:'JetBrains Mono', ui-monospace, monospace; font-size:.92em; color:#f0d9a0; }
.kw { color:#c792ea } .str { color:#c3e88d } .num { color:#f78c6c } .com { color:#6a6480; font-style:italic } .bi { color:#82aaff }
.opts { display:grid; gap:8px; margin-top:12px; }
.opt { display:flex; align-items:flex-start; width:100%; }
.opt.correct { border-color:var(--ok); background:rgba(108,191,85,.12); }
.opt.wrong { border-color:var(--bad); background:rgba(224,80,64,.12); }
.opt.removed { opacity:.15; pointer-events:none; }
.opt:disabled { opacity:.5; } .opt.correct:disabled, .opt.wrong:disabled { opacity:1; }
.explain { margin-top:14px; padding:12px 14px; border-left:3px solid var(--gold-d); background:rgba(232,193,112,.06); line-height:1.5; }
.verdict-ok { color:var(--ok); font-weight:600 } .verdict-bad { color:var(--bad); font-weight:600 }

.battle { width:min(900px, 96vw); }
.arena { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; margin-bottom:10px; }
.combatant { flex:1; }
.combatant .name { font-family:var(--font-title); color:var(--gold); font-size:15px; letter-spacing:.05em; }
.portrait { image-rendering:pixelated; display:block; margin:6px 0; }
.bar { height:8px; background:#2a1416; border:1px solid #000; position:relative; overflow:hidden; }
.bar > i { position:absolute; inset:0; width:100%; background:linear-gradient(#d04a3a, #8a2418); transition:width .35s; }
.bar.boss > i { background:linear-gradient(#c0392b, #6e1810); }
.bar.hp > i { background:linear-gradient(#c0504a, #7a2420); }
.bar .lag { background:#e8c170 !important; transition: width .9s .3s; }
.hearts { letter-spacing:2px; color:var(--bad); font-size:15px; }
.meta { color:var(--muted); font-size:12px; margin-top:4px; }
.shake { animation: shake .3s; } @keyframes shake { 25%{transform:translateX(-6px)} 50%{transform:translateX(6px)} 75%{transform:translateX(-3px)} }
.flash { animation: flash .3s; } @keyframes flash { 50% { filter: brightness(3) } }
.items { display:flex; gap:6px; flex-wrap:wrap; }
.items .btn { padding:5px 9px; font-size:12px; }
.order-pool, .order-picked { display:grid; gap:6px; min-height:30px; }
.order-picked { border:1px dashed var(--line); padding:8px; margin:10px 0; }
.order-line { font-family:'JetBrains Mono', monospace; font-size:13px; white-space:pre; }

.banner { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; pointer-events:auto; background:linear-gradient(transparent 35%, rgba(0,0,0,.85) 45%, rgba(0,0,0,.85) 55%, transparent 65%); animation: fadein 1s; }
.banner h1 { font-family:var(--font-title); font-weight:400; font-size:clamp(36px, 7vw, 76px); letter-spacing:.14em; margin:0; text-align:center; }
.banner.died h1 { color:#a01818; text-shadow:0 0 30px rgba(160,24,24,.5); }
.banner.felled h1 { color:var(--gold); text-shadow:0 0 30px rgba(232,193,112,.4); }
.banner .sub { text-align:center; color:var(--muted); margin-top:8px; font-size:14px; }

#hud { position:fixed; left:14px; top:12px; pointer-events:none; z-index:5; font-family:'Inter', system-ui, sans-serif; color:var(--text); text-shadow:0 1px 2px #000; width:280px; }
#hud .bar { height:10px; margin:4px 0; }
#hud .line { font-size:12px; color:var(--text); display:flex; gap:12px; flex-wrap:wrap; }
#hud .embers { color:var(--gold); }
#prompt { position:fixed; left:50%; bottom:26px; transform:translateX(-50%); background:rgba(10,8,14,.85); border:1px solid var(--line); padding:8px 16px; font-size:14px; z-index:5; pointer-events:none; color:var(--text); display:none; }
#toast { position:fixed; left:50%; top:70px; transform:translateX(-50%); z-index:20; pointer-events:none; text-align:center; }
#toast div { background:rgba(10,8,14,.9); border:1px solid var(--gold-d); color:var(--gold); padding:8px 16px; margin-bottom:6px; animation: fadein .3s; font-size:14px; }
#help { position:fixed; right:14px; top:12px; z-index:5; font-size:12px; color:var(--muted); text-align:right; pointer-events:auto; text-shadow:0 1px 2px #000; }
#help button { pointer-events:auto; }
/* the page turns text selection off (index.html); Safari then won't let you type in fields that inherit it */
input, textarea { -webkit-user-select:text; user-select:text; }
textarea.editor { width:100%; min-height:240px; background:#0a0910; color:#e0dcef; border:1px solid var(--line); font-family:'JetBrains Mono', ui-monospace, monospace; font-size:14px; line-height:1.5; padding:10px; resize:vertical; tab-size:4; box-sizing:border-box; }
.out { background:#07060a; border:1px solid var(--line); padding:10px; font-family:'JetBrains Mono', monospace; font-size:13px; white-space:pre-wrap; max-height:180px; overflow:auto; margin-top:8px; }
.grid2 { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
.list { display:grid; gap:6px; }
.list .item { display:flex; justify-content:space-between; gap:12px; padding:8px 10px; border:1px solid var(--line); background:#15121b; font-size:13px; }
.ok { color:var(--ok) } .bad { color:var(--bad) } .muted { color:var(--muted) } .gold { color:var(--gold) }
small { color:var(--muted) }
#ui .battle-root { position:absolute; inset:0; pointer-events:auto; background:#000; animation: arenaIn .45s ease-out; overflow:hidden; }
@keyframes arenaIn { from { opacity:0; transform:scale(1.08); } to { opacity:1; transform:scale(1); } }
.battle-root canvas.arena { position:absolute; inset:0; width:100%; height:100%; image-rendering:pixelated; }
.battle-root .qpanel { position:absolute; right:16px; top:16px; width:min(46vw, 620px); max-width:none; max-height:calc(100vh - 32px); overflow:auto; background:rgba(10,8,14,.88); backdrop-filter: blur(2px); animation: panelIn .45s ease-out; transition: opacity .3s; box-sizing:border-box; }
@keyframes panelIn { from { transform:translateX(40px); opacity:0 } to { transform:none; opacity:1 } }
.battle-root .stage-hud { position:absolute; pointer-events:none; }
.battle-root .hero-hud { position:absolute; left:16px; top:14px; width:min(240px, 40%); text-shadow:0 1px 2px #000; }
.battle-root .foe-hud { position:absolute; left:50%; transform:translateX(-50%); text-align:center; text-shadow:0 1px 3px #000; }
.battle-root .foe-hud.boss { bottom:18px; width:76%; }
.battle-root .foe-hud.small { top:14px; left:auto; right:16px; transform:none; width:min(320px, 48%); text-align:right; }
.battle-root .name { font-family:var(--font-title); color:var(--gold); font-size:16px; letter-spacing:.06em; }
.battle-root .foe-hud.boss .name { font-size:20px; color:#f0e6d0; text-align:left; }
.battle-root .foe-hud.boss .bar { height:9px; }
.battle-root .hearts { font-size:18px; }
@media (max-width: 999px) {
  .battle-root .qpanel { left:8px; right:8px; top:auto; bottom:8px; width:auto; max-height:58vh; }
}
.panel.char { width:min(1060px, 96vw); }
.char-grid { display:grid; grid-template-columns: 210px 1fr 270px; gap:20px; }
.char-stage { background: radial-gradient(ellipse at 50% 85%, rgba(232,193,112,.14), transparent 60%), linear-gradient(#0a0910, #15121b); border:1px solid var(--line); display:flex; justify-content:center; padding:8px 0; }
.char-preview { image-rendering:pixelated; width:192px; height:192px; }
.sect { margin-top:14px; }
.sect h4 { font-family:var(--font-title); font-weight:400; color:var(--gold); letter-spacing:.08em; margin:0 0 8px; padding-bottom:5px; border-bottom:1px solid var(--gold-d); font-size:14px; }
.char-col > .sect:first-child { margin-top:0; }
.slots { display:grid; gap:6px; }
.slot { display:flex; gap:10px; align-items:center; width:100%; padding:6px 8px; }
.slot img, .tile img { image-rendering:pixelated; }
.slot.active { border-color:var(--gold-d); background:#262030; }
.tiles { display:grid; grid-template-columns:repeat(auto-fill, minmax(92px, 1fr)); gap:8px; max-height:52vh; overflow:auto; padding-right:4px; }
.tile { display:flex; flex-direction:column; align-items:center; gap:4px; padding:8px 4px; font-size:12px; text-align:center; }
.tile.on { border-color:var(--gold); box-shadow: inset 0 0 0 1px var(--gold-d); }
.tile.locked { cursor:not-allowed; color:var(--muted); }
.desc { margin-top:14px; padding:12px 14px; border:1px solid var(--line); background:#0f0d14; min-height:84px; }
.desc .name { font-family:var(--font-title); letter-spacing:.05em; }
.srow { display:flex; justify-content:space-between; gap:10px; padding:4px 0; border-bottom:1px dotted #2a2434; font-size:13px; }
.srow b { font-weight:600; }
@media (max-width: 900px) { .char-grid { grid-template-columns: 1fr; } }
#zoomctl { position:fixed; right:14px; bottom:14px; z-index:5; display:flex; flex-wrap:wrap; justify-content:flex-end; gap:6px; max-width:calc(100vw - 28px); }
#zoomctl .btn { padding:6px 12px; min-width:38px; text-align:center; background:rgba(20,16,26,.85); }
#zoomctl .btn.off { opacity:.5; text-decoration:line-through; }
ul.study { margin:0; padding-left:20px; line-height:1.55; font-size:14px; }
details.prompt-box { margin-top:12px; border:1px solid var(--line); background:#0f0d14; padding:8px 12px; }
details.prompt-box summary { cursor:pointer; color:var(--gold); font-size:14px; }
details.prompt-box textarea { margin-top:8px; min-height:220px; font-size:12px; }
#biomeTint { position:fixed; inset:0; pointer-events:none; z-index:4; transition: opacity 1.5s, background 1.5s; opacity:0; }
#biomeTint.b1 { opacity:1; background: radial-gradient(ellipse at center, transparent 55%, rgba(120,60,10,.22)); }
#biomeTint.b2 { opacity:1; background: radial-gradient(ellipse at center, rgba(160,30,20,.08) 30%, rgba(120,10,10,.42)); }
#biomeTint.b3 { opacity:1; background: radial-gradient(ellipse at center, rgba(60,60,70,.06) 30%, rgba(20,20,26,.45)); }
#biomeTint.b4 { opacity:1; background: radial-gradient(ellipse at center, transparent 45%, rgba(30,40,120,.38)); }
#biomeTint.b5 { opacity:1; background: radial-gradient(ellipse at center, rgba(255,220,120,.06) 30%, rgba(160,110,20,.30)); }
#biomeTint.b6 { opacity:1; background: radial-gradient(ellipse at center, rgba(40,50,70,.12) 30%, rgba(10,16,30,.50)); }
#biomeTint.b7 { opacity:1; background: radial-gradient(ellipse at center, rgba(0,0,0,.10) 25%, rgba(0,10,8,.60)); }
#biomeTint.b8 { opacity:1; background: radial-gradient(ellipse at center, rgba(220,240,255,.06) 30%, rgba(120,160,200,.32)); }
#biomeTint.b9 { opacity:1; background: radial-gradient(ellipse at center, rgba(255,120,40,.06) 30%, rgba(120,30,0,.45)); }
#biomeTint.b10 { opacity:1; background: radial-gradient(ellipse at center, transparent 50%, rgba(200,120,150,.22)); }
#biomeTint.b11 { opacity:1; background: radial-gradient(ellipse at center, rgba(255,240,200,.05) 30%, rgba(60,50,80,.40)); }
textarea.write { display:block; width:100%; box-sizing:border-box; margin-top:8px; font:13px/1.55 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace; background:#0d0b12; color:#e8e0f0; border:1px solid var(--line); padding:10px 12px; resize:vertical; tab-size:4; -webkit-user-select:text; user-select:text; }
textarea.write:focus { outline:1px solid var(--gold); }
/* the code editor (CodeMirror, ui/editor.ts) that replaces code textareas */
.code-editor { --cm-bg:#0a0910; margin-top:8px; border:1px solid var(--line); background:var(--cm-bg); color:#e0dcef; -webkit-user-select:text; user-select:text; text-align:left; }
.code-editor .cm-editor { max-height:60vh; font:13.5px/1.55 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace; }
.code-editor .cm-content, .code-editor .cm-gutter { min-height:var(--cm-min, 160px); }
.code-editor .cm-editor.cm-focused { outline:1px solid var(--gold); }
.code-editor .cm-scroller { font-family:inherit; overflow:auto; }
.code-editor .cm-content { caret-color:var(--gold); padding:8px 0; }
.code-editor .cm-cursor { border-left:2px solid var(--gold); }
.code-editor .cm-gutters { background:var(--cm-bg); border-right:1px solid var(--line); color:#4e4862; }
.code-editor .cm-activeLine { background:rgba(255,255,255,.035); }
.code-editor .cm-activeLineGutter { background:transparent; color:#9a90b8; }
.code-editor .cm-selectionBackground, .code-editor .cm-focused .cm-selectionBackground { background:rgba(232,193,112,.22) !important; }
.code-editor .cm-matchingBracket { background:rgba(232,193,112,.18); outline:1px solid rgba(232,193,112,.4); }
.code-editor .cm-editor[contenteditable=false], .code-editor .cm-content[contenteditable=false] { opacity:.85; }
.code-editor, body { --cm-tip-bg:#15121c; --cm-tip-fg:#e0dcef; --cm-tip-sel:rgba(232,193,112,.25); }
body.path-forest .code-editor { --cm-bg:#2e2a26; background:#2e2a26; border-color:#cdbb94; border-radius:8px; color:#f2e8d4; }
body.path-forest { --cm-tip-bg:#3a342e; --cm-tip-fg:#f2e8d4; --cm-tip-sel:rgba(205,187,148,.35); }

/* ── the Angular path: a gothic, blood-and-brass skin (body.path-angular) ── */
body.path-angular { --gold:#d8b878; --gold-d:#8a2a2a; --red:#a01e22; --panel:rgba(14,8,10,.94); --line:#4a2a2c; --text:#ece4d6; --muted:#a0948e; }
body.path-angular .panel { border-color:#5a2a2a; outline:1px solid #000; box-shadow:0 0 0 1px #2a1416, 0 0 0 4px rgba(138,30,34,.18), inset 0 0 40px rgba(90,10,14,.25), 0 24px 70px rgba(0,0,0,.75);
  background-image:linear-gradient(180deg, rgba(60,14,18,.35), rgba(10,6,8,0) 120px); }
body.path-angular .title { font-family:'Cinzel', Georgia, serif; letter-spacing:.12em; text-transform:uppercase; font-size:21px; text-shadow:0 0 18px rgba(160,30,34,.35); }
body.path-angular .title::after { content:''; display:block; height:1px; margin-top:6px; background:linear-gradient(90deg, #8a2a2a, rgba(138,42,42,0)); }
body.path-angular .btn { background:#1a1012; border-color:#3e2224; }
body.path-angular .btn:hover:not(:disabled), body.path-angular .btn:focus-visible { background:#2a1416; border-color:#a03a32; }
body.path-angular .btn.primary { border-color:#a03a32; color:#e8cc90; background:linear-gradient(180deg, #2a1214, #1a0c0e); }
body.path-angular .kbd { border-color:#5a2a2a; color:#d8b878; }
body.path-angular .explain { border-left-color:#8a2a2a; background:rgba(138,30,34,.08); }
body.path-angular .banner.felled h1 { color:#e8cc90; text-shadow:0 0 30px rgba(160,30,34,.6); letter-spacing:.2em; }
body.path-angular #toast div { border-color:#8a2a2a; color:#e8cc90; background:rgba(16,8,10,.92); }
body.path-angular .sect h4 { border-bottom-color:#8a2a2a; }
body.path-angular .tile.on { border-color:#d8b878; box-shadow: inset 0 0 0 1px #8a2a2a; }
body.path-angular .city-hud { color:#f0c8a8; }
body.path-angular .city-prompt { border-color:#8a2a2a; background:rgba(20,8,10,.88); color:#ecd8c0; }
body.path-forest .city-prompt { border:2px solid #cdbb94; border-radius:10px; background:rgba(252,248,238,.96); color:#3a2e24; box-shadow:0 4px 14px rgba(40,30,20,.35); }
body.path-forest .city-title { color:#c8e89a; }
.city-go { animation: city-go 1.2s ease-in-out infinite; }
@keyframes city-go { 50% { opacity:.45; } }
body.path-angular .mini-stage canvas { box-shadow:0 0 0 1px #5a2a2a, 0 0 24px rgba(138,30,34,.25); }
/* ── the Neon Path: a rain-soaked neon skin (body.path-llm) ── */
body.path-llm { --gold:#4af0ff; --gold-d:#ff4ad0; --red:#ff3a6a; --panel:rgba(6,6,16,.94); --line:#2a2a4a; --text:#e4ecf6; --muted:#8a94b0; }
body.path-llm .panel { border-color:#2a3a5a; outline:1px solid #000; box-shadow:0 0 0 1px #10142a, 0 0 0 4px rgba(74,240,255,.10), 0 0 30px rgba(255,74,208,.12), inset 0 0 40px rgba(20,30,70,.35), 0 24px 70px rgba(0,0,0,.75);
  background-image:linear-gradient(180deg, rgba(40,20,70,.35), rgba(6,6,16,0) 120px); }
body.path-llm .title { font-family:ui-monospace, "JetBrains Mono", Menlo, Consolas, monospace; letter-spacing:.14em; text-transform:uppercase; font-size:19px; color:#e8f8ff; text-shadow:0 0 6px rgba(74,240,255,.8), 0 0 18px rgba(255,74,208,.45); }
body.path-llm .title::after { content:''; display:block; height:1px; margin-top:6px; background:linear-gradient(90deg, #ff4ad0, #4af0ff 40%, rgba(74,240,255,0)); }
body.path-llm .btn { background:#0c0c1c; border-color:#24284a; }
body.path-llm .btn:hover:not(:disabled), body.path-llm .btn:focus-visible { background:#14163a; border-color:#4af0ff; box-shadow:0 0 10px rgba(74,240,255,.25); }
body.path-llm .btn.primary { border-color:#ff4ad0; color:#ffd0f4; background:linear-gradient(180deg, #1e0c2a, #0e0818); }
body.path-llm .kbd { border-color:#2a3a5a; color:#4af0ff; }
body.path-llm .explain { border-left-color:#4af0ff; background:rgba(74,240,255,.06); }
body.path-llm .banner.felled h1 { color:#e8f8ff; text-shadow:0 0 12px rgba(74,240,255,.9), 0 0 34px rgba(255,74,208,.6); letter-spacing:.2em; }
body.path-llm #toast div { border-color:#ff4ad0; color:#e8f8ff; background:rgba(8,6,18,.92); }
body.path-llm .sect h4 { border-bottom-color:#ff4ad0; }
body.path-llm .tile.on { border-color:#4af0ff; box-shadow: inset 0 0 0 1px #ff4ad0; }
body.path-llm .mini-stage canvas { box-shadow:0 0 0 1px #2a3a5a, 0 0 24px rgba(74,240,255,.2); }
/* ── the Blueprint Path: brass on blueprint blue (body.path-sd) ── */
body.path-sd { --gold:#e0b45a; --gold-d:#9a7430; --red:#d0503a; --panel:rgba(10,24,44,.95); --line:#2a4a70; --text:#e4ecf4; --muted:#8aa0bc; }
body.path-sd .panel { border-color:#b08a40; outline:1px solid #05101e; box-shadow:0 0 0 1px #0a1a30, 0 0 0 4px rgba(224,180,90,.12), inset 0 0 40px rgba(20,50,90,.35), 0 24px 70px rgba(0,0,0,.7);
  background-image:linear-gradient(rgba(120,170,230,.06) 1px, transparent 1px), linear-gradient(90deg, rgba(120,170,230,.06) 1px, transparent 1px); background-size:16px 16px; }
body.path-sd .title { letter-spacing:.08em; color:#f0d48a; text-shadow:0 1px 0 #5a3a10; }
body.path-sd .title::after { content:''; display:block; height:2px; margin-top:6px; background:linear-gradient(90deg, #e0b45a, #7aa8e0 50%, rgba(122,168,224,0)); }
body.path-sd .btn { background:#0e2440; border-color:#2a4a70; }
body.path-sd .btn:hover:not(:disabled), body.path-sd .btn:focus-visible { background:#163258; border-color:#e0b45a; }
body.path-sd .btn.primary { border-color:#e0b45a; color:#fff0c8; background:linear-gradient(180deg, #3a2a10, #1e1608); }
body.path-sd .kbd { border-color:#2a4a70; color:#e0b45a; }
body.path-sd .explain { border-left-color:#e0b45a; background:rgba(224,180,90,.07); }
body.path-sd #toast div { border-color:#e0b45a; background:rgba(8,20,38,.94); }
body.path-sd .sect h4 { border-bottom-color:#e0b45a; }
/* the Blueprint Path's question formats, duels and the design board (ui/battle.ts, ui/designfight.ts) */
.flow { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:12px; }
.flow .flow-box { width:auto; min-width:96px; justify-content:center; text-align:center; }
.flow-arrow { color:var(--muted); font-size:18px; }
.opt.tick .box { margin-right:8px; color:var(--gold); }
.opt.tick.on { border-color:var(--gold); background:rgba(224,180,90,.10); }
.multi-notes { margin-top:8px; display:grid; gap:4px; font-size:13px; line-height:1.45; }
.df { width:min(900px,96vw); max-height:94vh; overflow:auto; }
.df .bars { display:grid; grid-template-columns:1fr 1fr; gap:14px; margin:8px 0 12px; }
.df .bars .lbl { font-size:12px; color:var(--muted); margin-bottom:3px; display:flex; justify-content:space-between; }
.df .scenario { padding:10px 12px; border:1px dashed var(--line); line-height:1.55; margin:8px 0; }
.df .cards { display:grid; grid-template-columns:repeat(auto-fit,minmax(190px,1fr)); gap:8px; margin-top:10px; }
.df .card { display:block; text-align:left; white-space:normal; line-height:1.45; padding:10px 12px; min-height:64px; }
.df .card .fit { display:block; font-size:11px; letter-spacing:.08em; text-transform:uppercase; margin-top:6px; }
.df .fit-best { color:var(--ok); } .df .fit-fine { color:var(--gold); } .df .fit-poor { color:var(--bad); }
.df .strike { margin-top:12px; padding:10px 12px; border-left:3px solid var(--bad); background:rgba(224,80,64,.07); line-height:1.5; }
.df .pets { display:flex; gap:10px; flex-wrap:wrap; margin:4px 0 8px; font-size:12px; color:var(--muted); }
.df .pet { display:flex; align-items:center; gap:6px; padding:2px 8px 2px 2px; border:1px solid var(--line); border-radius:12px; }
.df .pet canvas { width:24px; height:24px; image-rendering:pixelated; }
.df .pet.used { opacity:.45; }
.df .log { margin-top:10px; font-size:13px; line-height:1.5; }
.df .palette { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:6px; margin-top:8px; }
.df .comp { display:block; text-align:left; white-space:normal; padding:8px 10px; line-height:1.35; }
.df .comp.on { border-color:var(--gold); background:rgba(224,180,90,.12); }
.df .comp .cost { float:right; color:var(--gold); }
.df .comp small { display:block; color:var(--muted); margin-top:2px; }
.df .board { display:grid; grid-template-columns:repeat(4,1fr); gap:8px; margin-top:10px; padding:10px; border:1px solid var(--line);
  background-image:linear-gradient(rgba(120,170,230,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(120,170,230,.08) 1px, transparent 1px); background-size:12px 12px; }
.df .board .col { display:flex; flex-direction:column; gap:6px; align-items:stretch; min-height:70px; position:relative; }
.df .board .col h5 { margin:0 0 2px; font-size:11px; letter-spacing:.1em; text-transform:uppercase; color:var(--muted); }
.df .board .col:not(:last-child)::after { content:'→'; position:absolute; right:-9px; top:40%; color:var(--muted); }
.df .node { padding:6px 8px; border:1px solid #7aa8e0; background:rgba(20,50,90,.6); font-size:12px; line-height:1.3; }
.df .node.patched { border-style:dashed; border-color:var(--gold); }
.df .node.saved { box-shadow:0 0 0 2px var(--ok); }
.df .slider { width:100%; margin:10px 0 4px; }
.df .sval { font-size:20px; color:var(--gold); text-align:center; }
.df .meter { display:flex; gap:3px; } .df .meter i { width:14px; height:10px; border:1px solid var(--line); } .df .meter i.on { background:var(--gold); }
/* ── Hearthwood: a cosy storybook skin (body.path-forest): cream paper, ink-brown text, leaf green ── */
body.path-forest { --gold:#5e7a2e; --gold-d:#8aa858; --red:#c0504a; --panel:rgba(252,248,238,.97); --line:#dccfb2; --text:#3a2e24; --muted:#806e5a; --ok:#4a8a3a; --bad:#c0584a;
  --font-title:'Patrick Hand', 'Nunito', Georgia, serif; --font-lore:'Nunito', Georgia, serif; --font-ui:'Nunito', system-ui, sans-serif; }
body.path-forest #ui .layer { background:rgba(70,50,30,.32); }
body.path-forest .panel { border:2px solid #cdbb94; outline:none; border-radius:14px; box-shadow:0 0 0 6px rgba(255,255,255,.55), 0 18px 50px rgba(60,40,20,.35);
  /* always a solid cream sheet: panels that set their own dark background must never end up see-through */
  background-color:#fcf8ee;
  background-image:radial-gradient(ellipse at top left, rgba(160,200,120,.14), transparent 60%), radial-gradient(ellipse at bottom right, rgba(240,200,140,.16), transparent 60%); }
body.path-forest .title { font-family:var(--font-title); color:#4e6a26; font-size:30px; letter-spacing:.02em; }
body.path-forest .subtitle { letter-spacing:0; font-size:14px; }
body.path-forest .btn { background:#fffaf0; color:var(--text); border:1.5px solid #dccfb2; border-radius:10px; }
body.path-forest .btn:hover:not(:disabled), body.path-forest .btn:focus-visible { background:#f2f6e4; border-color:#8aa858; }
body.path-forest .btn.primary { font-family:var(--font-title); font-size:1.12em; color:#3e5a1e; border-color:#8aa858; background:linear-gradient(180deg, #f4f9e6, #e6f0cc); }
body.path-forest .kbd { border-color:#cdbb94; color:#806e5a; background:#fff; }
body.path-forest code { color:#8a4a1e; }
body.path-forest .explain { border-left-color:#8aa858; background:rgba(138,168,88,.10); border-radius:0 8px 8px 0; }
body.path-forest .opt.correct { background:rgba(74,138,58,.14); } body.path-forest .opt.wrong { background:rgba(192,88,74,.12); }
body.path-forest .combatant .name { font-family:var(--font-title); color:#4e6a26; font-size:19px; }
body.path-forest .bar { background:#eadfca; border-color:#b8a580; border-radius:6px; }
body.path-forest .bar.hp > i { background:linear-gradient(#e88a7a, #c0584a); }
body.path-forest .bar.boss > i, body.path-forest .bar > i { background:linear-gradient(#a8c870, #6a9a3a); }
body.path-forest .banner { background:linear-gradient(transparent 33%, rgba(252,248,238,.92) 43%, rgba(252,248,238,.92) 57%, transparent 67%); }
body.path-forest .banner h1 { font-family:var(--font-title); letter-spacing:.06em; }
body.path-forest .banner.felled h1 { color:#4e6a26; text-shadow:0 2px 0 rgba(255,255,255,.8); }
body.path-forest .banner.died h1 { color:#8a6a9a; text-shadow:0 2px 0 rgba(255,255,255,.8); }
body.path-forest .banner .sub { color:#6a5a48; }
body.path-forest #toast div { border-color:#8aa858; color:#3a2e24; background:rgba(252,248,238,.96); border-radius:10px; }
body.path-forest .sect h4 { border-bottom-color:#8aa858; color:#4e6a26; font-family:var(--font-title); font-size:18px; }
body.path-forest .tile.on { border-color:#8aa858; box-shadow: inset 0 0 0 1px #e8c860; }
body.path-forest .mini-stage canvas { border-radius:10px; box-shadow:0 0 0 2px #cdbb94, 0 10px 30px rgba(60,40,20,.25); }
body.path-forest #hud .line { color:#3a2e24; text-shadow:0 1px 0 rgba(255,255,255,.7); }
body.path-forest #hud .embers { color:#9a5a1e; }
body.path-forest #prompt { background:rgba(252,248,238,.95); color:#3a2e24; border:1.5px solid #cdbb94; border-radius:10px; }
body.path-forest #help { color:#6a5a48; text-shadow:0 1px 0 rgba(255,255,255,.8); }
body.path-forest .battle-root .qpanel { background:rgba(252,248,238,.95); }
body.path-forest .battle-root .hero-hud, body.path-forest .battle-root .foe-hud { text-shadow:0 1px 0 rgba(255,255,255,.85); color:#3a2e24; }
body.path-forest .battle-root .name { color:#4e6a26; font-size:19px; letter-spacing:.02em; }
body.path-forest .battle-root .foe-hud.boss .name { color:#3a2e24; }
body.path-forest pre.code { background:#2e2a26; border-color:#cdbb94; border-radius:8px; }
body.path-forest #zoomctl .btn { background:rgba(252,248,238,.92); color:#3a2e24; }
body.path-forest .list .item { background:#fffaf0; border-radius:8px; color:var(--text); }
/* Hearthwood readability: Pythonborne's pale text was made for dark panels; on cream paper it needs ink */
body.path-forest .npc-line { color:#3a2e24; }
body.path-forest .explain.why .why-q, body.path-forest .dodge .btn .arrow { color:#8a5a1e; }
body.path-forest .readwarn { color:#b0561e; }
body.path-forest .veil { color:#2a4a6a; border-color:#6a9ac0; } body.path-forest .veil .veil-n { color:#2a6aa0; }
body.path-forest .stars { color:#c08a10; }
body.path-forest .col-banner span { color:#4e6a26; text-shadow:0 2px 0 rgba(255,255,255,.9); } body.path-forest .col-banner small { color:#806e5a; }
body.path-forest .btn.col-tile b { color:#4e6a26; }
body.path-forest .btn.col-quick { color:#5e4a1e; border-color:#cdbb94; }
body.path-forest .lb-rank { color:#9a6a1e; } body.path-forest .lb-title { color:#806e5a; }
body.path-forest .lb-me { border-color:#8aa858 !important; background:rgba(138,168,88,.12) !important; }
body.path-forest .duel-areas .duel-area.on { color:#4e6a26; border-color:#8aa858; box-shadow:0 0 0 1px #8aa858 inset; }
body.path-forest .mini-stats .ms-time { color:#b04a40; }
body.path-forest .qtimer span { color:#3a2e24; text-shadow:0 1px 0 rgba(255,255,255,.85); }
body.path-forest #areaTitle { text-shadow:0 1px 0 #fff, 0 0 16px rgba(255,250,235,.95); }
body.path-forest #areaTitle .at-name { color:#4e6a26; } body.path-forest #areaTitle .at-sub { color:#5a4a38; }
body.path-forest .coop-blue, body.path-forest .coop-tags i { color:#2a6aa0; } body.path-forest .coop-tags i { border-color:#2a6aa055; }
body.path-forest .opt.picked { border-color:#2a6aa0; box-shadow:inset 0 0 0 1px #2a6aa0; }
body.path-forest #help [style*="color:#e8c170"], body.path-forest #hud [style*="color:#e8c170"] { color:#9a5a1e !important; }
body.path-forest #hud [style*="color:#b8b0f0"] { color:#6a5a9a !important; }
body.path-forest #hud [style*="color:#f09a30"] { color:#a85a10 !important; }
body.path-forest .panel [style*="color:#8fe0a0"] { color:#3a8a4a !important; }
/* the Village Fair: a cream stall instead of the dark coliseum stone */
body.path-forest .panel.coliseum { background:linear-gradient(180deg, #fbf3df, #f3e6c8) !important; }
/* boxes inside panels: Pythonborne's near-black boxes would hold Hearthwood's dark ink */
body.path-forest .desc, body.path-forest details.prompt-box { background:#fffaf0; border-color:#dccfb2; border-radius:8px; color:var(--text); }
body.path-forest .out { color:#e8e2d4; border-radius:8px; }
body.path-forest .mini-cover { background:rgba(252,248,238,.93); color:var(--text); }
body.path-forest .npc-face { background:#f2ead6; border-color:#cdbb94; border-radius:6px; }
body.path-forest .col-arches i { background:linear-gradient(180deg, #f8d8a0, #e8b870); border-color:#c09a5a; box-shadow:none; }
body.path-forest .col-arches i:nth-child(even) { background:linear-gradient(180deg, #d8ecc0, #a8cc80); border-color:#7aa858; }
body.path-forest input:not([type=checkbox]):not([type=radio]):not([type=range]) { background:#fffaf0 !important; color:var(--text) !important; border:1.5px solid #cdbb94 !important; border-radius:8px; }
body.path-forest input::placeholder { color:#a8977e; }
body.path-forest .panel.coliseum .lb-row { background:#fffaf0; border-color:#dccfb2; color:var(--text); }


/* Hearthwood help sessions: energy leaves, a task meter that fills */
.leaves { display:flex; gap:3px; margin:4px 0 2px; }
.leaves .leaf { width:13px; height:13px; border-radius:0 100% 0 100%; background:#d8ccb4; border:1px solid #b8a580; transform:rotate(-8deg); }
.leaves .leaf.on { background:linear-gradient(135deg, #a8d070, #5a9a3a); border-color:#4e7a2e; }
.meter-steps { display:flex; gap:4px; margin:4px 0 2px; }
.meter-steps .step { width:14px; height:14px; border-radius:50%; background:#eadfca; border:1.5px solid #b8a580; }
.meter-steps .step.on { background:radial-gradient(circle at 35% 35%, #fff6c0, #e8c860 60%, #c89a30); border-color:#a07a28; box-shadow:0 0 6px rgba(232,200,96,.7); }
.bar.meter > i { background:linear-gradient(#f8e090, #e0b040) !important; }
.stars { color:#d8a830; letter-spacing:2px; }
.burrow { max-width:min(720px, 96vw); }
.burrow .room { position:relative; width:100%; margin-top:8px; }
.burrow .room canvas { width:100%; display:block; image-rendering:pixelated; border-radius:10px; box-shadow:0 0 0 2px #cdbb94; }
.burrow .spots { position:absolute; inset:0; }
.burrow .spot { position:absolute; background:transparent; border:1.5px dashed transparent; border-radius:6px; color:rgba(90,70,40,.45); font-size:18px; cursor:pointer; padding:0; }
.burrow .spot.empty { border-color:rgba(138,100,64,.35); }
.burrow .spot:hover, .burrow .spot.on { border-color:#8aa858; background:rgba(138,168,88,.15); }
.burrow .decor-list { display:flex; flex-wrap:wrap; gap:6px; }
.burrow .decor img { width:24px; height:24px; image-rendering:pixelated; vertical-align:middle; }
.burrow .visits { margin-top:8px; }

/* the Eternal City */
#ui .city-layer { position:absolute; inset:0; background:#000; pointer-events:auto; }
.city-root { position:absolute; inset:0; background:#000; }
.city-canvas { position:absolute; inset:0; width:100%; height:100%; image-rendering:pixelated; touch-action:none; }
.city-hud { position:absolute; left:14px; top:10px; right:120px; display:flex; gap:14px; align-items:baseline; color:#cfe0ff; text-shadow:0 1px 2px #000; pointer-events:none; flex-wrap:wrap; }
.city-title { font-family:var(--font-title); color:var(--gold); font-size:16px; }
.city-info { font-size:13px; }
.city-prompt { position:absolute; left:50%; top:16%; transform:translateX(-50%); background:rgba(10,8,14,.85); border:1px solid var(--line); padding:8px 16px; display:none; pointer-events:none; }
.city-leave { position:absolute; right:12px; top:8px; }
.city-pad { position:absolute; left:0; right:0; bottom:max(14px, env(safe-area-inset-bottom)); display:flex; justify-content:space-between; padding:0 14px; pointer-events:none; }
.city-pad .btn { pointer-events:auto; touch-action:none; width:72px; height:64px; font-size:22px; justify-content:center; background:rgba(20,16,26,.7); }
.city-dpad, .city-act { display:flex; gap:10px; }
/* wanderers */
.npc-talk { display:flex; gap:16px; align-items:flex-start; max-width:620px; }
.npc-face { width:80px; height:80px; image-rendering:pixelated; border:1px solid var(--line); background:#0d0b12; flex:none; }
.npc-face.dead { filter:grayscale(1) brightness(.6); transform:rotate(90deg); }
.npc-line { font-family:var(--font-lore); font-size:16px; line-height:1.65; font-style:italic; margin:8px 0; color:#f0e6d0; }
@media (max-width: 560px) { .npc-talk { flex-direction:column; align-items:center; } }
/* mini-games */
.panel.mini { width:min(420px, 96vw); padding:14px 16px; max-height:98vh; display:flex; flex-direction:column; gap:8px; }
.mini-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
.mini-head .title { font-size:20px; }
.mini-stats { text-align:right; font:600 14px Inter, system-ui, sans-serif; color:var(--gold); display:flex; flex-direction:column; gap:2px; white-space:nowrap; }
.mini-stats .ms-time { color:#f0a0a0; }
.mini-stage { position:relative; width:100%; aspect-ratio: 3 / 4; max-height:min(62vh, 560px); margin:0 auto; }
.mini-stage canvas { width:100%; height:100%; display:block; border:1px solid var(--line); background:#15121b; touch-action:none; border-radius:3px; }
.mini-stage canvas.shake { animation: mshake .3s; }
@keyframes mshake { 25% { transform:translateX(-4px) } 50% { transform:translateX(4px) } 75% { transform:translateX(-2px) } }
.mini-cover { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(10,8,14,.88); border-radius:3px; }
.mini-card { text-align:center; padding:16px; max-width:90%; }
.mini-card p { line-height:1.5; }
.mini-host { width:72px; height:72px; image-rendering:pixelated; }
.mini-hostname { font-family:'Cinzel', Georgia, serif; color:var(--gold); margin:4px 0 6px; }
.mini-medals { display:flex; gap:12px; justify-content:center; margin:8px 0; font-size:13px; flex-wrap:wrap; }
.mini-big { font-family:'Cinzel', Georgia, serif; font-size:30px; letter-spacing:.12em; }
.mini-score { font-size:16px; margin:6px 0; }
.mini-go { margin-top:12px; }
.mini-btns { display:flex; gap:6px; flex-wrap:wrap; justify-content:center; }
.mini-btns .btn { flex:1 1 0; min-width:60px; padding:12px 8px; font-size:15px; touch-action:none; text-align:center; justify-content:center; }
.mini-dom:empty { display:none; }
.mini-foot { justify-content:flex-end; }
@media (max-height: 700px) { .mini-stage { max-height:52vh; } }
/* question clock */
.stance { display:inline-flex; gap:0; }
.stance .btn { border-radius:0; }
.veil { margin-top:14px; padding:18px; border:1px dashed #6fa8d8; background:rgba(60,110,170,.12); text-align:center; color:#cfe4ff; line-height:1.5; }
.veil .veil-n { font:700 34px/1.2 Cinzel, serif; color:#9ad8ff; margin:6px 0 8px; }
.explain.why .why-q { margin:10px 0 2px; color:#e8c170; }
.explain .alt { margin-top:10px; border-left:2px solid #6fa8d8; padding-left:8px; }
.readwarn { margin-top:10px; font:700 18px/1.3 Cinzel, serif; color:#ffb45a; letter-spacing:.04em; animation: readpulse .6s ease-in-out infinite alternate; }
@keyframes readpulse { from { opacity:.75 } to { opacity:1 } }
.dodge { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; }
.dodge .btn { justify-content:flex-start; gap:10px; text-align:left; }
.dodge .btn .arrow { font-size:20px; width:22px; color:#e8c170; flex:none; }
.dodge .btn.correct { border-color:var(--ok); background:rgba(120,200,120,.15); }
.dodge .btn.wrong { border-color:var(--bad); background:rgba(220,90,80,.15); }
.dodge .btn:disabled { opacity:.5; } .dodge .btn.correct:disabled, .dodge .btn.wrong:disabled { opacity:1; }
.readclock { position:relative; height:6px; margin-top:10px; background:rgba(255,255,255,.06); }
.readclock i { position:absolute; left:0; top:0; bottom:0; width:100%; background:#ff8a50; }
.embers-row { display:flex; gap:8px; margin:10px 0; }
.edot { width:18px; height:18px; border-radius:50%; background:#2a2018; border:1px solid #5a4430; }
.edot.on { background:radial-gradient(circle at 40% 35%, #ffe2a0, #ff8a30 55%, #8a3a10); box-shadow:0 0 10px #ff8a3088; border-color:#ffb060; }
.poisoned { color:#9ae070; }
.duel-layer { position:absolute; inset:0; pointer-events:auto; }
#ui .duel-layer { position:absolute; inset:0; pointer-events:auto; }
.duel-root { position:absolute; inset:0; background:#0a0608; }
.duel-canvas { position:absolute; left:0; top:0; width:100%; height:58%; image-rendering:pixelated; }
.duel-top { position:absolute; top:10px; left:12px; right:12px; display:flex; justify-content:space-between; align-items:flex-start; gap:10px; pointer-events:none; color:#f0e6d0; text-shadow:0 1px 2px #000; }
.duel-side { min-width:160px; } .duel-side.right { text-align:right; }
.duel-pips { display:flex; gap:4px; margin:4px 0; } .duel-side.right .duel-pips { justify-content:flex-end; }
.duel-pips i { width:16px; height:16px; border:1px solid #6a5040; background:rgba(0,0,0,.4); transform:rotate(45deg); }
.duel-pips.you i.on { background:#9ad8ff; border-color:#dff4ff; box-shadow:0 0 8px #9ad8ff; }
.duel-pips.them i.on { background:#ff9a50; border-color:#ffd0a0; box-shadow:0 0 8px #ff9a50; }
.duel-time { font:600 12px Inter, sans-serif; opacity:.85; }
.duel-mid { text-align:center; } .duel-title { font:700 20px Cinzel, Georgia, serif; color:#e8c170; letter-spacing:.06em; }
.duel-q { position:absolute; left:50%; bottom:10px; transform:translateX(-50%); width:min(720px,94vw); max-height:41%; overflow:auto; }
.duel-blocked { opacity:.55; }
.cine-layer, #ui .cine-layer { position:absolute; inset:0; pointer-events:auto; }
.cine-root { position:absolute; inset:0; background:#000; transition:opacity .6s; }
.cine-layer.cine-out { opacity:0; transition:opacity .6s; }
.cine-canvas { position:absolute; inset:0; width:100%; height:100%; image-rendering:pixelated; }
.cine-text { position:absolute; left:50%; bottom:max(28px, 3%); transform:translateX(-50%); width:min(760px,90vw); text-align:center; pointer-events:none; }
.cine-line { font:500 clamp(15px,2.2vw,22px)/1.55 Cinzel, Georgia, serif; color:#f0e6d0; text-shadow:0 2px 8px #000, 0 0 2px #000; opacity:0; transform:translateY(6px); transition:opacity 1.1s, transform 1.1s; letter-spacing:.02em; }
.cine-line.on { opacity:1; transform:none; }
.cine-hint { position:absolute; bottom:6px; width:100%; text-align:center; opacity:.45; pointer-events:none; }
.panel.coliseum { background:
    linear-gradient(180deg, rgba(20,10,8,.92), rgba(32,18,10,.96)),
    repeating-linear-gradient(90deg, #3a2a20 0 46px, #2e2018 46px 48px);
  border:2px solid #8a6a3a; box-shadow:0 0 0 4px #1a100a, 0 0 40px rgba(232,150,60,.25), inset 0 0 60px rgba(0,0,0,.6); }
.col-banner { text-align:center; margin:-6px 0 10px; padding:8px 0 10px; border-bottom:2px solid #6a4a24;
  background:linear-gradient(90deg, transparent, rgba(160,40,30,.35), transparent); }
.col-banner span { display:block; font:700 26px Cinzel, Georgia, serif; letter-spacing:.3em; color:#e8c170; text-shadow:0 2px 0 #3a1a08, 0 0 18px rgba(255,170,60,.4); }
.col-banner small { color:#c8a878; font-style:italic; }
.col-arches { display:flex; gap:6px; height:46px; margin:0 0 12px; }
.col-arches i { flex:1; border-radius:40px 40px 0 0; background:linear-gradient(180deg, #120806, #2a160c); border:2px solid #5a3e22; border-bottom:none; box-shadow:inset 0 6px 12px rgba(255,140,50,.18); }
.duel-areas { display:flex; flex-wrap:wrap; gap:8px; }
.duel-areas .btn.duel-area { display:flex; flex-direction:column; align-items:flex-start; gap:2px; padding:8px 12px; }
.duel-areas .btn.duel-area small { display:block; margin-top:2px; opacity:.7; font-size:11px; }
.duel-areas .duel-area.on { border-color:#e8c170; color:#e8c170; box-shadow:0 0 0 1px #e8c170 inset; }
.col-tiles { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
@media (max-width:860px) { .col-tiles { grid-template-columns:1fr 1fr; } }
@media (max-width:640px) { .col-tiles { grid-template-columns:1fr; } }
.btn.col-tile { display:flex !important; flex-direction:column; align-items:flex-start; gap:6px; padding:16px; text-align:left; min-height:150px;
  background:linear-gradient(180deg, rgba(90,50,24,.5), rgba(40,22,12,.7)); border:1px solid #8a6a3a; }
.btn.col-tile:hover { box-shadow:0 0 18px rgba(232,170,80,.35); }
.col-ico { font-size:28px; } .btn.col-tile b { display:block; font:700 18px Cinzel, Georgia, serif; color:#f0d090; } .btn.col-tile small { display:block; }
.lb-title { color:#c8a060; font-style:italic; }
.panel.coliseum .lb-row { background:rgba(40,22,12,.6); border-color:#6a4a24; }
.btn.col-quick { border-color:#8a6a3a; color:#f0d090; }
.lb-row { display:flex !important; align-items:center; gap:10px; }
.lb-rank { font:700 18px/1 Cinzel, serif; color:#e8c170; width:28px; text-align:center; }
.lb-me { border-color:#e8c170 !important; background:rgba(232,193,112,.08) !important; }
.acc-row { display:flex !important; align-items:center; gap:10px; text-align:left; }
.btn.charm.acc-row { width:100%; margin-bottom:4px; justify-content:flex-start; }
.hero-hud.poison-tick .bar.hp i.fill { background:#7ac050 !important; }
.qtimer { position:relative; height:16px; margin:10px 0 0; background:rgba(255,255,255,.06); border:1px solid var(--line); }
.qtimer i { position:absolute; left:0; top:0; bottom:0; background:linear-gradient(90deg, #c08a2a, #e8c170); transition: width .1s linear; }
.qtimer span { position:absolute; right:6px; top:0; font:600 11px/14px Inter, system-ui, sans-serif; color:#f0e6d0; text-shadow:0 1px 2px #000; }
.qtimer.low i { background:linear-gradient(90deg, #a02020, #e04a3a); animation: tpulse .5s infinite alternate; }
.qtimer.idle i { opacity:.35; }
@keyframes tpulse { from { opacity:1 } to { opacity:.55 } }
/* the proving tower between waves */
.battle-root .tower { position:absolute; inset:0; z-index:12; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px; background:radial-gradient(ellipse at 50% 60%, rgba(60,30,10,.75), rgba(0,0,0,.94)); animation: fadein .25s; cursor:pointer; }
.battle-root .tower.out { opacity:0; transition:opacity .25s; }
.tower .ttitle { font-family:'Cinzel', Georgia, serif; color:var(--gold); letter-spacing:.3em; font-size:24px; text-shadow:0 2px 8px #000; }
.tower .twin { position:relative; width:min(400px, 88vw); height:204px; overflow:hidden; border-left:4px solid #3a2a1a; border-right:4px solid #3a2a1a; background:repeating-linear-gradient(0deg, #1a1410 0 2px, #241c16 2px 31px); box-shadow: inset 0 18px 18px -10px #000, inset 0 -18px 18px -10px #000; }
.tower .tcol { position:absolute; left:0; right:0; top:0; }
.tower .tfloor { display:flex; align-items:center; gap:10px; padding:0 12px 0 56px; border-bottom:2px solid #3a2a1a; box-sizing:border-box; color:#9a93a8; font-size:14px; position:relative; }
.tower .tfloor img { width:48px; height:48px; image-rendering:pixelated; filter:grayscale(.6) brightness(.7); }
.tower .tfloor.now { background:rgba(232,193,112,.14); color:#f0e6d0; }
.tower .tfloor.now img { filter:none; }
.tower .tfloor.done { opacity:.55; }
.tower .tfloor.champ .tname { color:#e8a060; }
.tower .tnum { position:absolute; left:14px; font-family:'Cinzel', Georgia, serif; color:var(--gold); font-size:16px; width:30px; text-align:center; }
.tower .tmark { margin-left:auto; color:#7ac070; }
.tower .trec { margin-left:auto; color:#f8e070; font-size:11px; }
.tower .thero { position:absolute; right:12px; width:44px; height:44px; image-rendering:pixelated; filter: drop-shadow(0 0 6px rgba(248,224,112,.6)); }
.tower .tsub { font-family:'Cinzel', Georgia, serif; color:#f0e6d0; font-size:18px; }
.tower .tskip { opacity:.6; }
#touch { position:fixed; inset:0; z-index:4; pointer-events:none; }
#touch.hidden { display:none; }
#touch .tzone { position:absolute; left:0; bottom:0; width:50vw; height:62vh; pointer-events:auto; touch-action:none; }
#touch .tstick { position:absolute; width:104px; height:104px; margin:-52px 0 0 -52px; border-radius:50%; border:2px solid rgba(232,193,112,.35); background:rgba(10,8,14,.35); display:none; pointer-events:none; }
#touch .tstick.on { display:block; }
#touch .tknob { position:absolute; left:50%; top:50%; width:46px; height:46px; border-radius:50%; background:rgba(232,193,112,.55); border:2px solid rgba(0,0,0,.4); transform:translate(-50%,-50%); }
#touch .tbtns { position:absolute; right:max(12px, env(safe-area-inset-right)); bottom:max(14px, env(safe-area-inset-bottom)); width:170px; height:170px; pointer-events:none; }
#touch .tb { position:absolute; pointer-events:auto; touch-action:none; border-radius:50%; border:2px solid rgba(232,193,112,.5); background:rgba(20,16,26,.72); color:#f0e6d0; font:600 18px Georgia, serif; display:flex; align-items:center; justify-content:center; padding:0; -webkit-user-select:none; user-select:none; -webkit-tap-highlight-color:transparent; }
#touch .tb.on { background:rgba(232,193,112,.45); }
#touch .tb.big { width:78px; height:78px; right:0; bottom:0; font-size:30px; }
#touch .tb.act { width:58px; height:58px; right:88px; bottom:6px; font-size:22px; color:#e8c170; }
#touch .tb.sm { width:42px; height:42px; font-size:18px; }
#touch .tb.sm[data-k="h"] { right:6px; bottom:90px; }
#touch .tb.sm[data-k="f"] { right:56px; bottom:84px; }
#touch .tb.sm[data-k="c"] { right:104px; bottom:72px; }
#touch .tb.sm[data-k="Escape"] { right:142px; bottom:30px; }
body.touch #zoomctl { bottom:auto; top:max(54px, env(safe-area-inset-top)); right:10px; }
body.touch #zoomctl .btn { padding:8px 12px; }
@media (max-width: 560px) { body.touch #zoomctl { flex-direction:column; align-items:flex-end; } } /* one column at the right edge, clear of the HUD */
body.touch #prompt { bottom:auto; top:58%; pointer-events:auto; max-width:min(76vw, 420px); text-align:center; font-size:15px; padding:10px 16px; }
body.touch #help .keys { display:none; }
body.touch #hud { width:min(240px, 60vw); }
body.touch #obsctl { top:max(96px, env(safe-area-inset-top)); left:10px; transform:none; flex-wrap:wrap; max-width:60vw; }
body.touch .kbd { display:none; }
.touch-only { display:none; }
body.touch .touch-only { display:block; }
#game canvas { touch-action:none; }
#obsctl { position:fixed; top:10px; left:50%; transform:translateX(-50%); z-index:6; display:flex; gap:6px; }
#obsctl select { font: inherit; background:#1a1622; color:#f0e6d0; }
#areaTitle { position:fixed; left:0; right:0; top:30%; z-index:6; pointer-events:none; text-align:center; animation: areaIn 3.6s ease forwards; text-shadow:0 2px 12px #000; }
#areaTitle .at-name { font-family:'Cinzel', Georgia, serif; font-size:clamp(26px, 4vw, 44px); letter-spacing:.14em; color:#f0e6d0; }
#areaTitle .at-name::after { content:''; display:block; height:1px; width:min(420px, 60vw); margin:10px auto 8px; background:linear-gradient(90deg, transparent, var(--gold), transparent); }
#areaTitle .at-sub { color:#c8bca8; font-style:italic; font-size:15px; }
@keyframes areaIn { 0% { opacity:0; transform:translateY(6px) } 18% { opacity:1; transform:none } 75% { opacity:1 } 100% { opacity:0 } }
@media (max-width: 640px) { .panel { padding:14px; } .grid2 { grid-template-columns:1fr; } .title { font-size:20px; } pre.code { font-size:12px; } }

/* co-op */
.coop-blue { color:#8fc8ff; }
.coop-q .opt.removed { text-decoration: line-through; opacity:.25 !important; }
.opt.picked { border-color:#8fc8ff; box-shadow: inset 0 0 0 1px #8fc8ff; }
.opt.picked:disabled { opacity:1; }
.coop-tags { margin-left:auto; display:flex; gap:4px; } .coop-tags i { font-style:normal; font-size:11px; padding:1px 6px; border:1px solid #8fc8ff55; color:#8fc8ff; border-radius:8px; }
.coop-chat { margin-top:12px; border-top:1px solid var(--line); padding-top:8px; }
.coop-chat .chatlog { min-height:18px; }
.coop-chat .presets { display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; }
.btn.tiny { padding:3px 8px; font-size:12px; min-height:0; }
.coop-card { position:fixed; right:16px; top:16px; z-index:60; width:min(340px,90vw); background:#15131c; border:1px solid #8fc8ff88; box-shadow:0 0 24px #4aa0ff33; padding:12px 14px; color:#f0e6d0; font:14px/1.5 Inter, system-ui, sans-serif; }
.coop-card .title { font-size:16px; }
.battle-open .coop-hud { display:none; }
.coop-fog { position:fixed; inset:0; pointer-events:none; z-index:20; box-shadow: inset 0 0 160px 60px rgba(140,190,255,.55); opacity:0; transition: opacity .4s; }
.coop-fog.on { opacity:1; }
.coop-fog .warn { position:absolute; top:18%; left:50%; transform:translateX(-50%); color:#cfe6ff; font:600 15px Inter, system-ui, sans-serif; text-shadow:0 1px 3px #000; }
.coop-bubble { position:fixed; z-index:30; pointer-events:none; background:#15131ccc; border:1px solid #8fc8ff88; color:#e6f2ff; font:12px Inter, system-ui, sans-serif; padding:2px 8px; transform:translate(-50%,-100%); white-space:nowrap; }
.coop-hud { position:fixed; left:50%; top:56px; transform:translateX(-50%); z-index:25; background:#15131cd0; border:1px solid #8fc8ff66; color:#cfe6ff; font:13px Inter, system-ui, sans-serif; padding:4px 10px; display:flex; gap:10px; align-items:center; }
`;

let root: HTMLDivElement;

export function initOverlay() {
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  const fonts = document.createElement('link');
  fonts.rel = 'stylesheet';
  fonts.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=EB+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap';
  document.head.appendChild(fonts);
  root = document.createElement('div');
  root.id = 'ui';
  document.body.appendChild(root);
}

let openCount = 0;
export const isOpen = () => openCount > 0;

export function layer(html: string, cls = 'layer'): HTMLDivElement {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  root.appendChild(el);
  openCount++;
  return el;
}

export function closeLayer(el: HTMLElement) {
  if (!el.isConnected) return;
  el.remove();
  openCount = Math.max(0, openCount - 1);
}

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Inline `code` in question text */
export function richText(s: string): string {
  return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>');
}

const KW = new Set(['def', 'class', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not', 'and', 'or', 'is', 'import', 'from', 'as', 'try', 'except', 'finally', 'raise', 'with', 'lambda', 'yield', 'pass', 'break', 'continue', 'None', 'True', 'False', 'global', 'nonlocal', 'match', 'case', 'del', 'assert', 'async', 'await']);
const BI = new Set(['print', 'len', 'range', 'list', 'dict', 'set', 'tuple', 'str', 'int', 'float', 'sum', 'sorted', 'open', 'type', 'isinstance', 'super', 'zip', 'map', 'filter', 'any', 'all', 'abs', 'input', 'bool', 'self']);

/** Minimal Python syntax highlighter */
export function highlight(code: string): string {
  const out: string[] = [];
  const re = /(#.*$)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)|([\s\S])/gm;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[1]) out.push(`<span class="com">${esc(m[1])}</span>`);
    else if (m[2]) out.push(`<span class="str">${esc(m[2])}</span>`);
    else if (m[3]) out.push(`<span class="num">${m[3]}</span>`);
    else if (m[4]) out.push(KW.has(m[4]) ? `<span class="kw">${m[4]}</span>` : BI.has(m[4]) ? `<span class="bi">${m[4]}</span>` : m[4]);
    else out.push(esc(m[5]));
  }
  return out.join('');
}

export function toast(msg: string, ms = 2600) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  const d = document.createElement('div');
  d.textContent = msg;
  t.appendChild(d);
  setTimeout(() => d.remove(), ms);
}

const COSY_BANNERS: Record<string, string> = {
  'GREAT ENEMY FELLED': 'A NEW FRIEND', 'ENEMY FELLED': 'BEFRIENDED', 'HIDDEN SPIRIT FELLED': 'THE SPIRIT SMILES',
  'GUARDIAN FELLED': 'GUARDIAN BEFRIENDED', 'WARDEN FELLED': 'WARDEN BEFRIENDED', 'GREAT SPIRIT FELLED': 'THE GREAT SPIRIT SMILES',
  'FLAME EXTINGUISHED': 'A LITTLE NAP', 'EMBER TENDED': 'THE HEARTH GLOWS', 'LEFT ON THE FLOOR': 'FOUND IN THE GRASS',
};
export function banner(text: string, kind: 'died' | 'felled', sub = '', ms = 2600): Promise<void> {
  // Hearthwood (body.path-forest) says it more gently
  if (typeof document !== 'undefined' && document.body.classList.contains('path-forest')) {
    if (text === 'FLAME EXTINGUISHED') sub = 'You wake up by the hearth, rested. Your embers are safe in your pocket.';
    text = COSY_BANNERS[text] ?? text.replace('FELLED', 'BEFRIENDED');
  }
  return new Promise(res => {
    const el = layer(`<div><h1>${esc(text)}</h1>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div>`, `banner ${kind}`);
    const done = () => { closeLayer(el); res(); };
    setTimeout(done, ms);
    el.addEventListener('click', done);
  });
}

/** Simple dialog with buttons; resolves with the chosen value (or null on Esc). */
export function dialog<T extends string>(html: string, buttons: { label: string; value: T; primary?: boolean; key?: string }[]): Promise<T | null> {
  return new Promise(res => {
    const el = layer(`<div class="panel">${html}<div class="row" style="margin-top:18px">${buttons.map((b, i) =>
      `<button class="btn ${b.primary ? 'primary' : ''}" data-i="${i}">${b.key ? `<span class="kbd">${b.key}</span>` : ''}${b.label}</button>`).join('')}</div></div>`);
    const finish = (v: T | null) => { window.removeEventListener('keydown', onKey, true); closeLayer(el); res(v); };
    el.querySelectorAll<HTMLButtonElement>('button[data-i]').forEach(btn => btn.addEventListener('click', () => finish(buttons[+btn.dataset.i!].value)));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); finish(null); return; }
      const b = buttons.find(b => b.key && b.key.toLowerCase() === e.key.toLowerCase());
      if (b) { e.preventDefault(); finish(b.value); }
    };
    window.addEventListener('keydown', onKey, true);
    (el.querySelector('.btn.primary') as HTMLElement | null)?.focus();
  });
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
