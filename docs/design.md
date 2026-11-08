# ADHD Study App — Design

> Status: **approved** by owner · 2026-11-07 · Plan: [[plans/2026-11-07-adhd-study-app-v1]]
> Marked *(builder's call)* = decided by Claude during design, not by the owner. Everything else was decided by the owner.

---

## 1. Intent — the why

The owner has ADHD and studies university notes (PDF / TXT / MD, mostly Spanish). Today:

- After **a few paragraphs** their mind wanders.
- They struggle to make forward progress through a text.
- When focus does come, it lasts **15–20 minutes**.

They tried several study/habit apps and **dropped them because they got bored fast**. The one app that stuck is **Voice** (iOS text reader): load a text, listen, customize voice and speed. Its appeal is **simplicity**.

The app's job: train reading speed and retention on the owner's *own* study material, with progress they can **see growing** (streak, speed, memory), so it keeps getting opened.

## 2. Goals, non-goals, anti-goals

**Goals**
- Load your own text and start reading in seconds (Voice-level simplicity).
- Two practice tools: **Speed reader** and **Guided reading**.
- Visible progress: **streak**, **reading speed (wpm)**, **memory score** — tracked over time, with personal records.
- Pomodoro sessions with a rewarding **combo** mechanic.
- Works on **phone and computer**.
- **Free to run**: no paid AI or paid APIs.

**Non-goals (v1)**
- Photos / OCR / other file formats (later).
- AI-generated questions or AI keyword extraction.
- User accounts, database, online, multi-user (that's v2 — but don't paint the architecture into a corner).
- In-app written articles (link out instead).

**Anti-goals — failure even if it technically works**
- **Boring / repetitive** → this is what killed every other app.
- **Setup friction** before you can read.
- Progress that doesn't feel real.

## 3. Constraints

- Runs on phone and desktop → **responsive web app, installable as PWA** *(builder's call)*.
- **v1 is local-only**: all progress stored **in the browser** (owner decided). No backend.
- **Export / import progress** button (owner decided): a single file with all stats, sessions, records and settings, so progress can move between phone and computer by hand.
- **v2 plan** (owner decided): a **database** with **multiple users**, then the app goes **online**. The v1 data model must map cleanly onto that (user id on every record from day one; the export file format doubles as the migration path).
- Text-to-speech: **built-in device voices (Web Speech API)** *(builder's call)* — free, voice and rate selectable.
- Content is mostly **Spanish**; keyword logic, TTS voice default and UI must work for Spanish. UI language: *(builder's call — Spanish default)*.

## 4. What it does

### 4.1 Home screen — layout "B: tools first" (owner chose)
- Compact stats bar on top: 🔥 streak (with level icon) · ⚡ current wpm · 🧠 memory score.
- Tool cards below: **⚡ Speed reader**, **🎧 Guided reading**, **📚 About ADHD**.
- Access to the streak calendar (from the 🔥 in the stats bar *(builder's call)*).

### 4.2 Loading text
- Open a **PDF, TXT or MD** file, or paste text. Then start — nothing else to configure.
- PDFs: assume **text-based** PDFs *(builder's call)*. Strip repeated headers/footers and page numbers so the voice doesn't read them. Scanned PDFs (images only) show a clear "this PDF has no text — photo support comes later" message.
- **MD files must be cleaned before display/speech**: strip markdown symbols (`#`, `*`, `|`, `>`, backticks, link syntax…) so the voice never reads "almohadilla / asterisco". Headings and bold in the MD are kept as *structure* (they feed the keyword highlighter), not spoken as symbols. Code blocks: skip or announce "code block" *(builder's call)*. (The owner already hit this problem — see `to-speach/00-convenciones.md`.)
- Remember recent files and the position reached in each *(builder's call)*.

### 4.3 Tool 1 — Speed reader
- Shows **one word at a time** in the center.
- **Live wpm counter** always visible.
- **"+ Speed"** button (and "− Speed" *(builder's call)*). Speed changes are **manual** — no automatic ramp.
- **"Repeat phrase"** button: pauses and jumps back to the **start of the current sentence**. After using it, speed drops slightly *(builder's call — suggested ~10%)*.
- Pause / resume.
- **Next session starts at the speed you ended the previous one** (saved per user, not per file *(builder's call)*).

### 4.4 Tool 2 — Guided reading
- Full text shown; the voice reads it; **the current word is highlighted (yellow)** and the eye follows it.
- **Bold mode toggle, switchable while reading** (owner chose "C"):
  - **Key words** — bold only important terms. Free/local heuristic *(builder's call)*: words already marked as headings/bold in the source, repeated non-stopword terms, longer/technical words; Spanish stopword list.
  - **Bionic** — bold the first part of every word.
  - **Off**.
- Voice and voice speed adjustable (like Voice).
- Pause / resume; tap a word to jump there *(builder's call)*.
- **Highlight sync** *(builder's call)*: use the browser's per-word speech events where they work; where they don't (common on iPhone / Spanish voices), fall back to estimated timing, re-synced at every sentence. Tapping a word re-syncs immediately. Small drift is accepted for v1.

### 4.5 Pomodoro (both tools)
- Every session runs inside a pomodoro timer.
- Study block / break lengths adjustable. Default **20 min study / 5 min break** *(builder's call — fits the 15–20 min focus window; owner's example used 25/5)*.
- When a study block ends: **"Take break"** or **"Skip → combo"**.
- Each consecutive block without a break increases the **combo** (×2, ×3…). **Unlimited.** Taking a break ends the combo.
- **Max combo** is saved as a personal record.

### 4.6 End of session
- **What a session is** *(builder's call)*: one sitting with one tool, from "Start" until the user taps **Finish** or the text ends. It may contain several pomodoro blocks (and a combo). The memory question appears **once per session**, not per block. Quitting early still counts toward the streak if at least one study block was completed.
- **wpm stats come only from the Speed reader** *(builder's call)*. Guided reading's pace is set by the voice, so it doesn't feed ⚡ wpm or best wpm, but its sessions still count for streak, combo and memory.
- Save the **speed (wpm)** the user ended at.
- Ask **"How much do you remember?" → Good / Regular / Bad**, and save it.
- Memory score = derived from these answers over time *(builder's call — e.g. Good=100, Regular=50, Bad=0, rolling average of the last N sessions)*.
- The session counts toward today's streak.

### 4.7 Streak, levels, calendar
- A day counts when **at least one session is finished** *(builder's call)*.
- **Missing a day resets the streak to 0**; **max streak** is kept as a record.
- Streak icon changes with level, **a new level every 5 days**:
  - 0 days → **Off** (grey/disabled icon)
  - 1–4 → **Simple**
  - 5–9 → **Copper**
  - 10–14 → **Silver**
  - 15–19 → **Gold**
  - 20+, every 5 days → **secret levels**: shown as **🔒 ???** in the helper until reached. Names/looks *(builder's call — keep them a surprise)*.
- **Calendar** showing every day the app was used.
- **Level helper** (a "?" next to the streak): lists levels (secret ones hidden) and "N days to next level".

### 4.8 About ADHD
- A list of **links to articles on trusted sites** (curated, opens externally). Curation *(builder's call)*: reputable sources (e.g. health institutions, university/clinical sources), Spanish where possible.

### 4.9 Personal records shown somewhere visible
- Max streak, max combo, best wpm *(builder's call to include best wpm)*.

## 5. Data (v1, local)

*(builder's call — shape only)*
- `sessions`: date, tool, file ref, start/end wpm, duration, pomodoro blocks, combo reached, memory answer.
- `documents`: name, type, extracted text, last position.
- `stats`: current streak, max streak, max combo, current speed, memory score.
- `settings`: voice, voice rate, bold mode, pomodoro lengths.

Keep an id per user/profile from day one so accounts can be added later.

## 6. Left to the builder

Stack and libraries, PDF text extraction, exact keyword heuristic, visual style, secret level designs, article curation, defaults marked *(builder's call)* above.

## 7. Later (not v1)

- **v2:** database, multiple users, then online.
- Photos / OCR, more tools.
