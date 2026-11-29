# Offscreen studio — notes for Claude

This repo renders short (~15–20 s, max 55 s) vertical comedy shorts starring two 3D cartoon babies,
**Leo** (`who: boy`) and **Mia** (`who: girl`). Everything runs locally and free.
Always run `source ~/.nvm/nvm.sh && nvm use` first (Node 20).

## When the user asks for a video in plain language

e.g. "make one where the babies discover Monday mornings", "do 3 episodes about daycare drama"

1. Write `episodes/queue/<short-kebab-name>.yaml` in the exact format of
   `episodes/genz-test/other-babies.yaml` (schema: `pipeline/schema.ts`). Don't change code to make an episode.
2. Render it: `npm run render -- episodes/queue/<name>.yaml` (≈30 s on this Mac).
3. Report the output folder: `output/<name>/short.mp4`, `thumbnail.png`, `upload.txt`.
   If render fails because it's over 55 s, cut or shorten lines and re-run.

### Writing rules (what makes these work — the style the user approved)
- ONE premise, ONE punchline. 4–7 lines, 25–50 spoken words, each line under ~12 words → about 15–20 s.
- Babies are tiny Gen Z commentators exposing their parents and real baby life every parent recognises
  (parent lies, "we'll see", phone addiction, "resting my eyes", Dad's jokes, hidden snacks, bedtime, grandma).
- Gen Z slang, 1–2 per script, ideally in the punchline (bro, red flag, caught in four K, gatekeeping, cooked, the audacity…).
- No adult-jargon topics (rent, taxes, emails, meetings, bosses, budgets) — the user found those boring.
- `pause:` 0.4–0.8 before the turn; `sfx: scratch` right before the reveal; `shot: zoom` + `sfxEnd: boom` on the punchline.
- Line 1 is the hook; `hook:` is a 2–6 word on-screen caps version of it.
- Write lines in block style with `text:` in double quotes. Never use `{who: boy, text: ...}` one-liners — a comma cuts the text.
- `emotion` per line: neutral, happy, smug, shocked, sad, crying, angry, confused, laughing.
  Vary them — the faces are the comedy. Optional `reaction:` sets the listener's face.
- Optional `shot:` close | two | zoom (default auto). Optional `pause:` seconds after a line (comic timing).
- Optional `sfx:` (plays as the line starts) and `sfxEnd:` (plays right after it): boom, scratch, boing, whoosh,
  ding, crickets, trombone. `scratch` also stops the music. Put `sfxEnd: boom` on the punchline.
  All sounds and the default `bouncy` music are synthesized locally (pipeline/sfx.ts); `music: none` turns music off.
- `setting:` nursery | playroom | night. `hashtags:` 3–6 lowercase words, no `#`.
- Wholesome only: no bathing, diaper changes, danger, or anything unsafe or suggestive.
- Write numbers and abbreviations as words ("twenty bucks", not "$20") so the voice reads them right.

## Where things live
- `studio.config.yaml` — names, voices (Leo uses `style: toddler`, Mia `style: classic`), pitch, speed, colours, length limits (no code changes needed).
- `src/` — Remotion + Three.js scene (`scene/Baby.tsx` character, `scene/Set.tsx` rooms, `scene/camera.ts` shots,
  `scene/face.ts` expressions/mouth shapes, `overlay/` captions + hook card).
- `pipeline/` — Node CLI: TTS (Kokoro, local), lip sync (eSpeak phonemes → mouth shapes), render, metadata.
- Use the Remotion **Node API** (`pipeline/render.ts`) or `npx remotion` with the config as is.
