<img src="images/icon.png" width="96">

# Quill14

Roleplay posts for FFXIV: write a long post once, and Quill14 cuts it into chat-sized chunks at sentence and markup
boundaries and sends them, paced, to Say, Emote, Party, Tell or Reply — only when you press Send.

`/quill` · Dalamud API 15 · .NET 10

> **No support will be provided. This software is to be used as is, without warranty of any kind.**

## Screenshots

These are mock-ups built from the window code, not in-game captures.

| | |
| --- | --- |
| ![Write tab with Scene chat and spelling](docs/screenshots/01-write-scene-chat.png)<br>**Write** — Scene chat above the draft, channel, marker buttons, and Spelling suggestions. | ![Split preview, Send and Resend](docs/screenshots/02-preview-send-resend.png)<br>**Preview and send** — each chunk with its byte count; after Stop, Resend for the chunks that did not go out. |
| ![Templates tab and Fill in popup](docs/screenshots/03-templates-fill-in.png)<br>**Templates** — search, pinned first, and the Fill in popup for a `{?reason}`. | ![History tab](docs/screenshots/04-history.png)<br>**History** — recent posts with channel and target, partial posts marked, Open in draft and Resend. |
| ![Settings tab](docs/screenshots/05-settings.png)<br>**Settings** — continuation marker, OOC brackets, markers, pacing, RP name and spell check. | ![Help tab](docs/screenshots/06-help.png)<br>**Help** — what each feature does and why, and the commands. |

### Mock-up video

![Mock-up walkthrough](docs/videos/mockup-walkthrough.gif)

[MP4 version](docs/videos/mockup-walkthrough.mp4) (~15 s, H.264 1280x720): write a post, preview how it splits, send it in
step mode, insert a template. The gold Mock-up label stays on for the whole video; it is not a real in-game capture.

## What it does

- **Smart splitting** — a post is cut into lines of at most 470 bytes, at a sentence end when possible, else at a
  space; a blank line starts a new chunk. The channel prefix (`/tell Name@World`) is counted, so every chunk fits the
  game's 500-byte limit.
- **Markers** — `*action*`, `"dialogue"`, `(OOC)` and your own pairs, as buttons that wrap the selection. A pair cut by
  a split is closed at the end of the chunk and reopened on the next, so each line reads correctly on its own.
- **Channels** — Say, Emote (`/em`), Party, Tell and Reply. Reply locks the person who last sent you a tell when you
  press Send and sends every chunk as `/tell` to them, so a tell arriving mid-post cannot redirect the rest. *Recent
  tells* picks one of the last 8 people who told you this session.
- **Paced sending** — chunks go out in order, at least 2 s apart (plus up to 1 s of jitter), with Stop. Every chunk is
  checked against the game's chat sanitiser first: if it would change any character, nothing is sent.
- **Step mode** — one chunk per press (*Send next*, or `/quill next` from a hotbar macro). A chunk that failed or was
  stopped gets *Resend* on its row in the post's timeline.
- **Scene chat** — a list at the top of Write shows Say, `/em` and Party lines together, newest last, so you can read
  the scene while you write. Tick which ones to show; `/wave`-style emotes are off by default. Nothing in it is saved
  and it empties on logout.
- **Templates** — `{me}`, `{target}`, `{tell}` (and the first-name forms), `{?word}` asks you, `{a|b|c}` picks one and
  avoids last time's pick. Search ranks pinned, then name matches, then recently and often used. A yellow line above
  Send warns when a template put your last tell partner's name into a draft that will now go to someone else; it only
  warns.
- **Drafts and history** — one draft tab per scene or partner, undo for the window's own edits, plain quotes, and the
  last 20 posts under History.
- **Spell check** — English word list, one-edit suggestions and your own dictionary. Capitalised words mid-sentence are
  taken as names and skipped; Japanese is not checked.

### What it is not meant to do

- **It does not send anything you did not press Send for.** No auto-replies, no timed posts, no posting on a trigger.
- **It does not send to more channels.** Free Company, linkshells and cross-world linkshells are left out on purpose;
  each would be one more place a mis-sent post lands.
- **It does not alter a chunk to make it pass.** A chunk the sanitiser would change stops the whole post instead.
- **It does not keep the scene log.** Scene chat is a read-only, session-only view of lines the game already showed.

## How it works

The window builds the chunks with a pure splitter (`Logic/Splitter.cs`) and queues them in an outbox that the
framework tick releases one at a time: between areas the post waits and carries on after the load, and on logout a
post still waiting is dropped, so nothing posts on the next login. A chunk is sent with the game's
own chat entry (`UIModule.ProcessChatBoxEntry`), after `Utf8String.SanitizeString` has been run on a copy and returned
the same text. Incoming tells are read from `IChatGui.ChatMessage` for Reply and Recent tells; Say, `/em` and Party
lines go to the Scene chat list.

### Moving from KosHome

Quill14 lived inside KosHome as an app until 2026-12. Settings carry over on first start: until Quill14 has saved its
own `pluginConfigs/Quill14/Quill14.json`, it reads KosHome's `pluginConfigs/KosHome/Quill14.json`, or else the first
standalone Quill14's `pluginConfigs/Quill14.json`, without changing either. Only Quill14's own types and simple .NET
types and collections are accepted from a settings file; an unreadable own file is kept as `Quill14.json.bad-<time>`.

An older KosHome stops its Quill14 app when it sees this plugin load. Until it has, `/quill` still belongs to the app:
this plugin tries to register the command again every second for up to 30 s, and logs when it has it.

## Commands

| Command | Effect |
| --- | --- |
| `/quill` | open or close the window |
| `/quill <template>` | insert that template into the active draft |
| `/quill send <template>` | insert it and send it |
| `/quill ooc <text>` | send one OOC line to the active draft's channel |
| `/quill next` | in step mode, send the next chunk |
| `/quill stop` | stop the post; what was sent goes to History |
| `/quill probe` | echo the Reply target, the active draft's chunks with their sizes, and sanitiser and spell-check status |

## Settings

- **Continuation marker** — added to every chunk but the last (`{n}` = chunk number, `{total}` = chunk count), for
  all characters or *This character only*.
- **OOC brackets** — the pair used for OOC lines, and *New drafts on this character start as whole post OOC*.
- **Markers** — name, open and close for each pair (buttons and Ctrl+1…9), *OOC*, *Add marker*; Remove and *Reset
  markers* need Ctrl held.
- **Pacing** — *Seconds between chunks* (2–10 s) and *Echo step-mode progress*.
- **RP name for this character** — used for `{me}` instead of the character name.
- **Spell check (English)** — on or off, and the words you added to your own dictionary.
- **Frosted window** — the game shows through the window, blurred (off by default).

## Build

Requires the .NET 10 SDK and the Dalamud dev distribution
(`%APPDATA%\XIVLauncher\addon\Hooks\dev`, or `DALAMUD_HOME`).

```
dotnet build -c Debug      # load bin/Debug/Quill14.dll as a dev plugin
dotnet build -c Release    # zip in bin/Release/Quill14/latest.zip
```

## Install (dev plugin)

1. `/xlsettings` → Experimental → Dev Plugin Locations → add `bin\Debug\Quill14.dll`.
2. `/xlplugins` → Dev Tools → enable **Quill14**.
3. `/quill` opens the window; its Settings tab holds the settings.

## Tests

An xUnit suite compiles `Logic/*.cs`, `Configuration.cs` and `SettingsJson.cs` with no Dalamud and no game: splitting
and marker carry-over, the byte budget with each prefix, the outbox and step mode, Reply lock, templates and their
ranking, the scene list, spell check, the review fixes (including a source check that turning Quill14 off mid-post sends
nothing more), and the settings import from KosHome's and the first standalone's files with the type allowlist, older
files without per-character settings, and this machine's own files read in place when they exist.

```
dotnet test Quill14.Tests/Quill14.Tests.csproj -c Release    # 203 tests
```

## Limits

- Not verified in game as a standalone plugin; the code is unchanged from the KosHome app apart from its window
  wiring, settings file and command registration.
- Whether the chat sanitiser keeps typographic quotes, dashes and ellipses is not verified: `/quill probe` reports it.
- The spell check is basic by design: it catches typos, not grammar.

## Credits

The spell-check word list is [dwyl/english-words](https://github.com/dwyl/english-words) (public domain).

## Layout

```
Plugin.cs            entry: /quill, chat reading, the send tick
MainWindow.cs        Write, Templates, History, Settings and Help tabs
Configuration.cs     saved settings
SettingsStore.cs     the settings file and the import from KosHome / the first standalone
SettingsJson.cs      settings JSON and the type allowlist (compiled by the tests)
Logic/               splitter, outbox and send flow, channels, templates, scene list, spell check
Data/words.txt.gz    the English word list
Quill14.Tests/       xUnit suite
KosLib/              family look (submodule)
```
