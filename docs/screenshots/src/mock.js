// Quill14 mock-up builder: the "Quill###Quill14" window (MainWindow.cs) drawn in the family look (kos.js), and the
// sample data every scene and the walkthrough share. Sample numbers come from the plugin's own logic
// (Logic/Splitter.cs, Templates.cs, SpellCheck.cs) run on this data; they are not typed by eye.
(function () {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const utf8 = (s) => new TextEncoder().encode(s).length;

  // ------------------------------------------------------------------------------------------------ sample data
  const ME = "Wol Adventurer"; // playerState.CharacterName
  const PARTNER = "Wol Companion@World";

  // Draft "Scene 1", Emote channel (prefix /em). Typed with line breaks: InputTextMultiline does not wrap, and
  // Splitter.Split folds single line breaks into spaces; the blank line starts a new chunk.
  const POST_LINES = [
    "slides a cup of tea across the counter and settles onto the stool opposite,",
    "the lantern light catching the steam as it curls up between them.",
    "\"Evening. The tea is on the house tonight, so sit wherever you like and",
    "tell me how the road treated you.\" *taps the rim of the cup twice, an old",
    "habit from the docks, before pushing a small plate of biscuits after it.*",
    "\"I heard the storm caught the caravans out past the ridge again. Three wagons",
    "turned back before the bridge, and the fourth came in with a broken wheel",
    "and a very cross chocobo.\" *laughs quietly and shakes the snow from the hem",
    "of a long coat, then leans an elbow on the counter.* \"If you were on one of",
    "those, the first pot is free and the second is half price. If you were not,",
    "you still look like you could use it.\"",
    "",
    "*glances at the door as it swings open again, letting in another gust of snow.*",
    "\"And close that behind you, friend, before the whole room freezes.\"",
  ];
  const POST = POST_LINES.join("\n");
  // The same text with two typos: SpellChecker.Check finds biscuts and caravns; Suggest gives these lists.
  const TYPO_LINES = POST_LINES.map((l) => l.replace("biscuits", "biscuts").replace("caravans", "caravns"));
  const TYPOS = ["biscuts", "caravns"];
  const SUGGEST = { biscuts: ["miscuts", "biscuits"], caravns: ["caravans"] };

  // Splitter.Split(POST, "/em", MarkerPair.Defaults(), " (c)", false): three chunks, " (c)" on all but the last.
  const CHUNKS = [
    "slides a cup of tea across the counter and settles onto the stool opposite, the lantern light catching the steam as it curls up between them. \"Evening. The tea is on the house tonight, so sit wherever you like and tell me how the road treated you.\" *taps the rim of the cup twice, an old habit from the docks, before pushing a small plate of biscuits after it.* \"I heard the storm caught the caravans out past the ridge again.\" (c)",
    "\"Three wagons turned back before the bridge, and the fourth came in with a broken wheel and a very cross chocobo.\" *laughs quietly and shakes the snow from the hem of a long coat, then leans an elbow on the counter.* \"If you were on one of those, the first pot is free and the second is half price. If you were not, you still look like you could use it.\" (c)",
    "*glances at the door as it swings open again, letting in another gust of snow.* \"And close that behind you, friend, before the whole room freezes.\"",
  ];
  // DrawPreview label: "{i+1}/{n} · {Splitter.Bytes(prefix + " " + chunk)}/470 B" (435, 362, 151 for these)
  const chunkLabel = (prefix, chunks, i) => `${i + 1}/${chunks.length} \u00b7 ${utf8(prefix + " " + chunks[i])}/470 B`;

  // Scene chat lines: "HH:mm Tag" (SceneLog.Tag) then SceneLine.Display; Say white, /em DalamudOrange, Party TankBlue.
  const SCENE = [
    ["21:58", "S", "Wol Companion: Is this seat taken?"],
    ["21:58", "Em", "Wol Companion shakes the snow off their coat."],
    ["21:59", "P", "Wol Friend: on my way, 5 min"],
    ["22:00", "S", "Wol Companion: Something warm, if you have it."],
    ["22:01", "Em", "Wol Companion sets a damp pack down by the stool and looks around the room."],
  ];

  // Config.Templates: the three Template.Defaults() plus three of the user's. Order = Templates.Rank(list, "", now):
  // pinned first, then frecency (Uses / (1 + days since last use)).
  const TEMPLATES = [
    { name: "Seat guests", tags: "venue host", body: "*{mefirst} waves {targetfirst} over to a free table.* \"Right this way.\"", pinned: true, uses: 9 },
    { name: "Greeting", tags: "hello arrive", body: "*{mefirst} {offers a small wave|nods politely|smiles warmly} at {targetfirst}.* \"Well met.\"", uses: 12 },
    { name: "Bar order", tags: "venue bar", body: "*{mefirst} sets down {a mug of ale|a glass of wine|a cup of tea} for {targetfirst}.*", uses: 4 },
    { name: "Farewell", tags: "leave goodbye", body: "*{mefirst} {gathers their things|bows their head} and takes their leave.* (Thanks for the RP!)", uses: 7 },
    { name: "BRB", tags: "ooc away", body: "(brb, {?reason})", uses: 3 },
    { name: "Last call", tags: "venue", body: "(Last call at the bar in {?minutes} minutes. Thank you all for coming!)", uses: 1 },
  ];
  const RANK_BR = ["BRB", "Bar order"]; // Templates.Rank(list, "br", now): name prefix (4), then subsequence (2)

  // Config.History, newest first (HistoryLog.Record). The top one was stopped after chunk 1 of 3.
  const HISTORY = [
    { when: "Dec 21 22:06", channel: "Emote", target: "", ooc: false, chunks: 3, sent: 1, text: POST },
    { when: "Dec 21 21:52", channel: "Reply", target: PARTNER, ooc: true, chunks: 1, sent: 1, text: "Happy to! I will be at the bar around ten, look for the blue lantern." },
    { when: "Dec 21 21:40", channel: "Say", target: "", ooc: false, chunks: 1, sent: 1, text: "\"Welcome in! Find a seat anywhere, the first round is on the house tonight.\"" },
    { when: "Dec 21 21:31", channel: "Party", target: "", ooc: false, chunks: 1, sent: 1, text: "Doors open in ten, I'll be at the bar." },
  ];

  // ------------------------------------------------------------------------------------------------ widgets
  // MaterialKos.Button(label, kind, FontAwesomeIcon) as MainWindow.cs draws each one; labels not listed are still
  // ImGui.SmallButton (the per-row buttons: Copy, Resend N, spelling words, presets, Remove).
  const KIND = (label) => {
    const fixed = { "Clear": ["text", "Eraser"], "From target": ["tonal", "Crosshairs"], "Plain quotes": ["text", "QuoteRight"],
      "Undo": ["text", "Undo"], "Send rest": ["tonal", "FastForward"], "Stop": ["tonal", "Stop"], "Save as template": ["tonal", "Save"],
      "Send OOC": ["tonal", "PaperPlane"], "Clear draft": ["text", "Eraser"], "Close draft": ["text", "Times"],
      "New template": ["tonal", "Plus"], "Insert": ["filled", "Pen"], "Duplicate": ["tonal", "Copy"], "Delete": ["text", "Trash"],
      "Cancel": ["text", null], "Clear history": ["text", "Trash"], "Add marker": ["tonal", "Plus"], "Reset markers": ["text", "Undo"] };
    if (fixed[label]) return fixed[label];
    if (/^Send next \(/.test(label)) return ["filled", "StepForward"];
    if (/^Send \d+ \u2192 /.test(label)) return ["filled", "PaperPlane"];
    if (["*Action*", "\"Dialogue\"", "(OOC)"].includes(label)) return ["tonal", null]; // DrawMarkerButtons
    return null;
  };
  const btn = (label, o = {}) => {
    const k = o.kind ? [o.kind, o.icon] : (o.small && !["Clear", "Plain quotes", "Undo", "Clear draft", "Close draft", "Clear history", "Add marker", "Reset markers"].includes(label) ? null : KIND(label));
    if (k) return window.KOS.btn(label, k[0], k[1], { id: o.id, off: o.off, state: o.hover ? "hover" : undefined });
    return `<span class="btn${o.small ? " small" : ""}${o.off ? " off" : ""}${o.hover ? " hover" : ""}"${o.id ? ` id="${o.id}"` : ""}>${esc(label)}</span>`;
  };
  // MaterialKos.Switch(label, ref on)
  const check = (on, label, o = {}) => window.KOS.sw(label, on, { id: o.id, off: o.off });
  const radio = (on, label, o = {}) => `<span class="radio${on ? " on" : ""}"${o.id ? ` id="${o.id}"` : ""}><span class="dot"></span><span>${esc(label)}</span></span>`;
  const field = (text, width, o = {}) =>
    `<span class="frame${o.hint ? " hint" : ""}${o.active ? " active" : ""}"${o.id ? ` id="${o.id}"` : ""} style="${width ? `width:${width}px` : "flex:1;min-width:0"}">${esc(text)}${o.caret ? '<span class="caret"></span>' : ""}</span>`;
  const tabbar = (names, sel, o = {}) =>
    `<div class="tabbar">${names.map((n, i) => `<span class="tab${i === sel ? " sel" : ""}" id="${o.idPrefix || "tab"}-${i}">${esc(n)}</span>`).join("")}${o.trailing ? `<span class="tab trail">${esc(o.trailing)}</span>` : ""}</div>`;
  const combo = (label, width, o = {}) => `<span class="combo"${o.id ? ` id="${o.id}"` : ""} style="width:${width}px"><span>${esc(label)}</span><span class="arr">&#x25BC;</span></span>`;

  // ------------------------------------------------------------------------------------------------ window
  // MainWindow: base("Quill###Quill14") -> title "Quill"; Size 620x640 on first use; resizable (460..1600).
  function win(o, body) {
    return `<div class="win${o.inactive ? " inactive" : ""}" id="${o.id || "quill"}" style="left:${o.left}px;top:${o.top}px;width:${o.width || 620}px;height:${o.height || 640}px">` +
      `<div class="title"><span class="tri">&#x25BC;</span><span class="name">${esc(o.title || "Quill")}</span><span class="x">&#x2715;</span></div>` +
      `<div class="wbody${o.scroll != null ? " sb" : ""}" data-scroll="${o.scroll ?? ""}">${body}</div><div class="grip"></div></div>`;
  }
  const mainTabs = (sel) => tabbar(["Write", "Templates", "History", "Settings", "Help"], sel, { idPrefix: "main" });

  // ------------------------------------------------------------------------------------------------ Write tab
  // DrawWrite > DrawSceneFeed, then the draft tab bar ("+" is a trailing tab button) and DrawDraft.
  function sceneFeed(open, lines) {
    const colour = { S: "#ffffff", Em: "#ffb500", P: "#0099ff" }; // DalamudWhite, DalamudOrange, TankBlue
    let h = `<div class="header" id="scenehead"><span class="tri">${open ? "&#x25BC;" : "&#x25B6;"}</span>Scene chat \u00b7 Say \u00b7 Emote \u00b7 Party</div>`;
    if (!open) return h;
    h += `<div class="row">${check(true, "Say")}${check(true, "Emote (/em)")}${check(true, "Party")}${check(false, "/wave etc.")}${btn("Clear", { small: true })}</div>`;
    h += `<div class="child" style="height:150px" data-scroll="bottom">${lines.map(([t, tag, text]) =>
      `<div class="wrap"><span class="dis">${esc(t + " " + tag)}</span> <span style="color:${colour[tag]}">${esc(text)}</span></div>`).join("")}</div>`;
    return h + `<div style="height:6px;margin-bottom:4px"></div>`; // ##scenesize drag bar
  }

  // q: { sceneOpen, scene, drafts, active, channel, lines (editor), editorScroll, spelling, preview (chunks|null),
  //      prefix, previewScroll, send: {busy, status, next, count, waiting}, step, timeline: {busy, label, states},
  //      ooc, caret }
  function writeTab(q) {
    const prefix = q.prefix;
    let h = sceneFeed(q.sceneOpen, q.scene || SCENE);
    h += tabbar(q.drafts, q.active, { idPrefix: "draft", trailing: "+" });
    h += `<div class="row">${field(q.drafts[q.active], 140)}${["Say", "Emote", "Party", "Tell", "Reply"].map((c) => radio(c === q.channel, c, { id: "ch-" + c })).join("")}</div>`;
    // DrawMarkerButtons: MarkerPair.Defaults() as "{Open}{Name}{Close}", the whole-post OOC tick, Plain quotes, Undo
    const smart = /[\u201c\u201d\u2018\u2019\u2014\u2026]/.test(q.lines.join("\n"));
    h += `<div class="row">${btn("*Action*")}${btn("\"Dialogue\"")}${btn("(OOC)")}${check(false, "Whole post OOC (\u2026)")}${btn("Plain quotes", { small: true, off: !smart })}${btn("Undo", { small: true, off: true })}</div>`;
    h += `<div class="multi${q.editorScroll != null ? " sb" : ""}" id="editor" data-scroll="${q.editorScroll ?? ""}">${q.lines.map(esc).join("\n")}${q.caret ? '<span class="caret" style="display:inline-block;width:1px;height:14px;background:#fff;vertical-align:-2px"></span>' : ""}</div>`;
    h += `<div style="height:4px"></div>`;
    if (q.spelling && q.spelling.length)
      h += `<div class="row"><span class="yellow">Spelling:</span>${q.spelling.map((w) => btn(w, { small: true, id: "sp-" + w })).join("")}</div>`;
    const chunks = q.preview;
    for (const w of q.warnings || []) h += `<div class="line yellow">${esc(w)}</div>`; // DrawPreview: split.Warnings
    if (chunks && chunks.length)
      h += `<div class="child" id="preview" style="height:150px" data-scroll="${q.previewScroll ?? 0}">${chunks.map((c, i) =>
        `<div class="row" style="min-height:17px"><span class="dis">${esc(chunkLabel(prefix, chunks, i))}</span>${btn("Copy", { small: true })}</div><div class="wrap">${esc(c)}</div>`).join("")}</div>`;
    // DrawSend: post controls while busy, else the Send button; then the draft extras (Step mode, Save as template)
    const s = q.send || {};
    let row = "";
    if (s.busy) {
      row += `<span>${esc(s.status)}</span>`;
      if (s.waiting) row += btn(`Send next (${s.next + 1}/${s.count})`, { id: "sendnext" }) + btn("Send rest", { id: "sendrest" });
      row += btn("Stop");
    } else {
      const n = chunks ? chunks.length : 0;
      row += btn(`Send ${n} \u2192 ${prefix}`, { id: "send", off: n === 0, hover: q.hoverSend });
    }
    row += check(!!q.step, "Step mode", { id: "step" }) + btn("Save as template");
    h += `<div class="row">${row}</div>`;
    // DrawTimeline: shown while busy, or after a post that left chunks unsent (Resend on each)
    const tl = q.timeline;
    if (tl) {
      const col = { sent: "green", failed: "red", notsent: "yellow", held: "grey", queued: "grey" };
      h += `<div class="row"><span class="dis">${esc(tl.busy ? "Chunks:" : `Last post \u2192 ${prefix}:`)}</span>${tl.states.map((st, i) =>
        `<span class="${col[st]}">${i + 1}</span>${!tl.busy && (st === "failed" || st === "notsent") ? btn(`Resend ${i + 1}`, { small: true, id: "resend-" + (i + 1) }) : ""}`).join("")}</div>`;
    }
    h += `<div class="row">${field(q.ooc || "Quick OOC line (Enter sends)", null, { hint: !q.ooc })}${btn("Send OOC")}</div>`;
    h += `<div class="row">${btn("Clear draft", { small: true })}${q.drafts.length > 1 ? btn("Close draft", { small: true }) : ""}</div>`;
    return h;
  }

  // ------------------------------------------------------------------------------------------------ Templates tab
  function templatesTab(o) {
    const list = o.list.map((n) => TEMPLATES.find((t) => t.name === n));
    let h = `<div class="row">${field(o.search || "Search name, tags or text", null, { hint: !o.search, active: o.searchActive, caret: o.searchActive, id: "search" })}${btn("New template")}</div>`;
    h += `<div class="child" style="height:170px">${list.map((t) =>
      `<div class="sel-row${t.name === o.selected ? " sel" : ""}" id="t-${t.name.replace(/\s/g, "")}"><span>${esc((t.pinned ? "\u2605 " : "") + t.name)}</span>${t.tags ? `<span class="dis">${esc(t.tags)}</span>` : ""}</div>`).join("")}</div>`;
    const t = TEMPLATES.find((x) => x.name === o.selected);
    if (!t) return h + `<div class="dis">Select a template to edit it. Double-click inserts it into the draft.</div>`;
    h += `<div class="row">${field(t.name, 200)}<span>Name</span>${field(t.tags, null)}<span>Tags</span></div>`;
    h += `<div class="multi" style="height:110px">${esc(t.body)}</div><div style="height:4px"></div>`;
    h += `<div class="line dis nowrap">{me} {mefirst} {target} {targetfirst} {tell} {tellfirst} {tellname} \u00b7 {?fill-in} asks \u00b7 {a|b|c} picks one</div>`;
    h += `<div class="row">${combo("Draft's channel", 180)}<span>Channel</span>${check(!!t.pinned, "Pinned")}${check(false, "This character only")}</div>`;
    h += `<div class="row">${btn("Insert")}${btn("Send", { kind: "tonal", icon: "PaperPlane" })}${btn("Duplicate")}${btn("Delete")}</div>`;
    h += `<div class="line dis">Used ${t.uses} time(s). Macro: /quill ${esc(t.name)}&nbsp; \u00b7 &nbsp;/quill send ${esc(t.name)}</div>`;
    return h;
  }

  // DrawFillPopup: a modal "Fill in###quillfill", AlwaysAutoResize: the template name, one InputText per {?fill-in}.
  function fillPopup(o) {
    return `<div class="dim"></div><div class="win popup modal" id="fillin" style="left:${o.left}px;top:${o.top}px;width:${o.width}px;height:auto">` +
      `<div class="title"><span class="name">Fill in</span></div><div class="wbody">` +
      `<div class="line">${esc(o.name)}</div>` +
      o.fields.map(([k, v]) => `<div class="row">${field(v, 260, { active: true, caret: true, id: "fill-" + k })}<span>${esc(k)}</span></div>`).join("") +
      `<div class="row" style="margin-bottom:0">${btn(o.send ? "Send" : "Insert", { id: "fill-ok", kind: "filled", icon: o.send ? "PaperPlane" : "Pen" })}${btn("Cancel")}</div></div></div>`;
  }

  // ------------------------------------------------------------------------------------------------ History tab
  function historyTab() {
    let h = `<div class="row">${btn("Clear history", { small: true })}</div>`;
    for (const e of HISTORY) {
      h += `<div class="sep"></div>`;
      const head = `${e.when} \u00b7 ${e.channel}${e.target ? " \u2192 " + e.target : ""}${e.ooc ? " \u00b7 OOC" : ""}`;
      h += `<div class="row" style="min-height:17px"><span class="dis">${esc(head)}</span>${e.sent < e.chunks ? `<span class="yellow">only ${e.sent}/${e.chunks} chunks sent</span>` : ""}</div>`;
      const text = e.text.length > 300 ? e.text.slice(0, 300) + "\u2026" : e.text;
      h += `<div class="wrap">${esc(text)}</div>`;
      h += `<div class="row">${btn("Open in draft", { small: true })}${btn("Resend", { small: true })}</div>`;
    }
    return h;
  }

  // ------------------------------------------------------------------------------------------------ Settings tab
  function settingsTab() {
    let h = `<div class="row"><span>Continuation marker (added to every chunk but the last)</span>${check(false, "This character only")}</div>`;
    h += `<div class="row">${field(" (c)", 160)}${["(c)", ">>>", "(1/3)", "None"].map((l) => btn(l, { small: true })).join("")}</div>`;
    h += `<div class="line dis">{n} = chunk number, {total} = chunk count.</div><div class="spacing"></div>`;
    h += `<div class="row"><span>OOC brackets</span>${btn("(text)", { small: true })}${btn("((text))", { small: true })}</div>`;
    h += `<div class="row">${check(false, "New drafts on this character start as whole post OOC")}</div><div class="spacing"></div>`;
    h += `<div class="line">Markers (buttons, Ctrl+1\u20269, and kept balanced across splits)</div>`;
    h += `<table class="tbl">${[["Action", "*", "*", false], ["Dialogue", "\"", "\"", false], ["OOC", "(", ")", true]].map(([n, o, c, ooc]) =>
      `<tr><td>${field(n, 110)}</td><td>${field(o, 50)}</td><td>${field(c, 50)}</td><td>${radio(ooc, "OOC")}</td><td>${btn("Remove", { small: true })}</td></tr>`).join("")}</table>`;
    h += `<div class="row">${btn("Add marker", { small: true })}${btn("Reset markers", { small: true })}</div><div class="spacing"></div>`;
    // SliderFloat 2.0..10.0, SpacingMs 2500 -> 2.5 s: the grab sits at (2.5 - 2) / (10 - 2) of the track
    const w = 200, grab = 10, x = Math.round(((2.5 - 2) / (10 - 2)) * (w - 4 - grab)) + 2;
    h += `<div class="row"><span class="slider" style="width:${w}px"><span class="grab" style="left:${x}px"></span><span class="v">2.5 s</span></span><span>Seconds between chunks</span></div>`;
    h += `<div class="line dis">Plus up to 1 s of random jitter. Never below 2 s.</div>`;
    h += `<div class="row">${check(false, "Echo step-mode progress")}</div><div class="spacing"></div>`;
    h += `<div class="row">${field(ME, 220, { hint: true })}<span>RP name for this character</span></div>`;
    h += `<div class="line dis">Used for {me} / {mefirst}. Empty = your character name.</div><div class="spacing"></div>`;
    h += `<div class="row">${check(true, "Spell check (English)")}</div>`;
    h += `<div class="row"><span class="dis">Your dictionary (2) \u2014 click a word to remove it:</span>${btn("stormwatch", { small: true })}${btn("wolbrook", { small: true })}</div>`;
    h += `<div class="spacing"></div><div class="row">${check(false, "Frosted window")}<span class="dis">(?)</span></div>`; // Spacing, Switch, HelpMarker
    return h;
  }

  // ------------------------------------------------------------------------------------------------ Help tab
  const HELP = [
    ["Splitting", "Long posts are cut into lines of at most 470 bytes, at a sentence end when possible, else at a space. A blank line starts a new chunk.",
      "The game refuses chat lines over 500 bytes; the margin and the prefix (/tell Name@World) are counted so every chunk fits."],
    ["Markers", "*action*, \"dialogue\", (OOC) and your own pairs. A pair cut by a split is closed at the end of the chunk and reopened on the next.",
      "Each chunk then reads correctly on its own in other players' logs."],
    ["Scene chat", "The list at the top of Write shows Say, /em and Party lines together, newest last, so you can read the scene while you write. Tick which ones to show; /wave-style emotes are off by default. Drag the bar under it to resize. Nothing in it is saved; it empties on logout.",
      "The game's chat log mixes these with everything else, and a reply needs the scene's last few lines in view."],
    ["Channels", "Say, Emote (/em), Party, Tell and Reply. An Emote post goes out as /em, so each chunk reads as your name followed by the text. Reply locks the person who last sent you a tell when you press Send and sends every chunk as /tell to them. Recent tells (next to Tell and Reply) picks one of the last 8 people who told you this session.",
      "A plain /r per chunk would send the rest of the post to whoever tells you mid-post."],
    ["Sending", "Nothing is sent until you press Send (or Ctrl+Enter). Chunks go out in order, at least 2 s apart, with Stop. Every chunk is checked first; if the game would change any character, nothing is sent.",
      "A half-sent or altered scene post is worse than none; spacing keeps you clear of chat spam."],
    ["Step mode", "One chunk per press: Send next in the window, or /quill next from a hotbar macro. If a chunk fails or you Stop, the chunk row offers Resend for each one that did not go out.",
      "Lets you pause mid-post when someone interrupts the scene."],
    ["Templates", "{me} {target} {tell} (and \u2026first); {tell} and {tellname} give the name without the world (a yellow line warns if the draft then goes to someone else), {?word} asks you, {a|b|c} picks one and avoids last time's pick. Search ranks pinned, then name matches, then recently and often used.",
      "Reused lines stop reading canned, and the ones you use most float up."],
    ["Spell check", "English word list, one-edit suggestions, your own dictionary. Capitalised words mid-sentence are taken as names and skipped; Japanese is not checked.",
      "Basic by design: it catches typos, not grammar."],
  ];
  function helpTab() {
    // MainWindow.Section: Kos.Section(title), then the two wrapped lines
    return HELP.map(([t, what, why]) => `${window.KOS.section(t)}<div class="wrap">${esc(what)}</div><div class="wrap">Why: ${esc(why)}</div>`).join("") +
      `<div class="line dis nowrap">/quill \u00b7 /quill &lt;template&gt; \u00b7 /quill send &lt;template&gt; \u00b7 /quill ooc &lt;text&gt; \u00b7 /quill next \u00b7 /quill stop \u00b7 /quill probe</div>`;
  }

  // Config.UserWords, drawn in Order(): words SpellChecker does not know, added from the Spelling popup.
  // ------------------------------------------------------------------------------------------------ scrolling
  // data-scroll on a window body, child or editor: a number (px), "bottom", "max", or "f<fraction>" of the range. The thumb is
  // client^2 / scrollHeight, placed by the scroll ratio (ImGui's own scrollbar maths).
  function applyScroll(root) {
    for (const el of root.querySelectorAll("[data-scroll]")) {
      const v = el.getAttribute("data-scroll");
      if (v === "") continue;
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 0) { el.classList.remove("sb"); continue; }
      el.classList.add("sb");
      const m2 = el.scrollHeight - el.clientHeight;
      el.scrollTop = v === "bottom" || v === "max" ? m2 : v[0] === "f" ? Math.round(Number(v.slice(1)) * m2) : Math.min(Number(v), m2);
      const sb = document.createElement("div");
      sb.className = "scrollbar";
      sb.style.top = el.scrollTop + "px";
      sb.style.height = el.clientHeight + "px";
      const h = Math.max(12, (el.clientHeight * el.clientHeight) / el.scrollHeight);
      sb.innerHTML = `<div class="thumb" style="height:${h}px;top:${(el.scrollTop / m2) * (el.clientHeight - h)}px"></div>`;
      el.appendChild(sb);
    }
  }

  const backdrop = () => `<div class="backdrop"><div class="lamp" style="left:220px;top:180px"></div><div class="lamp" style="left:990px;top:150px"></div></div>`;
  const tooltip = (text, left, top) => `<div class="tooltip" style="left:${left}px;top:${top}px">${esc(text)}</div>`;
  const chat = (lines, o) => `<div class="chatlines" style="left:${o.left}px;${o.bottom != null ? `bottom:${o.bottom}px` : `top:${o.top}px`};width:${o.width}px${o.size ? `;font-size:${o.size}px;line-height:${o.size + 4}px` : ""}">${lines.map(([cls, t]) => `<div class="${cls}">${esc(t)}</div>`).join("")}</div>`;

  window.Q = { esc, utf8, ME, PARTNER, POST, POST_LINES, TYPO_LINES, TYPOS, SUGGEST, CHUNKS, SCENE, TEMPLATES, RANK_BR, HISTORY,
    btn, check, radio, field, tabbar, combo, win, mainTabs, writeTab, templatesTab, fillPopup, historyTab, settingsTab, helpTab,
    applyScroll, backdrop, tooltip, chat, chunkLabel };
})();
