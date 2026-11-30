# Intake: turning whatever they have into real material

The film is only as good as its material. Spend the first effort here: real captures beat clever motion over
invented UI every time, and a measured reference beats a described one.

## Ask well (one message, ≤ 5 questions, a default for each)

Ask only what you can't infer. Offer your default so they can answer "yes":
1. What is the film for, and for whom? (launch, feature, brand teaser, explainer, ad)
2. Where does it run? → ratio(s) and length. Defaults: X/LinkedIn 16:9 or 4:5, 15–30 s; Reels/TikTok/Shorts 9:16.
3. What's fixed? (copy, claims, URL, end card, deadline)
4. Sound: their music library, a licensed track, generated in code, voiceover, or silent? (Default: generated
   score + silent cut.)
5. References or "make it feel like…"? (Default: you'll propose a range.)

A strong first proposal beats an interview: if they give little, propose three directions and let them pick.

## Input → material

**Product URL or web app**
- Capture with a browser tool: full-viewport screenshots at 2× device scale for the states you need; read the DOM text
  for exact copy, colours (computed styles) and font names. Click through real flows to capture real states (empty,
  filled, success).
- Use captures as image planes (≤ 1× on screen; pull back from them rather than pushing into them), or rebuild a
  component in React **only from the capture**, measuring its spacing and colours, when it must animate in parts.
- Anything behind a login: ask them to sign in in the browser, or to send screenshots / a screen recording.

**Figma**
- Use a Figma MCP if available: read structure and variables first, screenshot frames, export vectors as SVG and
  rasters at 2× (clone and rescale when the export caps at native size). Read colour/type variables for the palette.
- Stay in the pages they name. Never edit their originals: clone to a scratch area, export, delete the scratch.

**Screenshots and screen recordings**
- Use as-is at ≤ 1×, crop rather than invent. Recordings: transcode once with BT.709 tags, then cut real moments
  (`<OffthreadVideo>` with `trimBefore`). Sample colours from a rendered still, not from the source file.

**Brand files**
- The real logo (SVG), font files, colour list. Split a one-path wordmark into letters with
  `scripts/split-glyphs.mjs` when letters must move separately. Find the brand's rarest colour; it's the accent.

**References (links)**
- X, YouTube, Vimeo, Instagram, TikTok, Pinterest, Dribbble, Behance: open and read the page with a browser tool
  (post text, captions, still frames). Downloading video needs a tool like yt-dlp and their OK; respect the
  platform's terms and use downloads only for private study.
- Pinterest / Dribbble stills: there's no motion to measure. Take palette, composition, type and texture.

**References (video files)**
- `node <skill>/scripts/review.mjs ref.mp4 --ref` → cut times, average and median shot length, one frame per shot,
  the fastest moves as strips.
- `node <skill>/scripts/measure-motion.mjs ref.mp4 --row <y> --from <f0> --to <f1>` → per-frame velocity and the
  fitted cubic-bezier of a move. If it's *their own* animation, its curves and holds become the film's grammar, at
  its frame rate.
- Write what you take and what you leave in `REFERENCES.md` (`templates/references.md`). Take rhythm, curves and
  devices, never a composition: a film that copies a reference is a copy.

**Only words**
- Propose a range of three directions (close / further / risk), each in two lines with its signature device, and a
  six-frame storyboard of the one you recommend.

## Truth checklist (before the brief)

- Every UI state, number and claim in the film exists in the product today, or is labelled as a mockup.
- Copy is theirs, verbatim, or approved.
- Third-party logos, people and trademarks only with a reason and permission.
- Fonts and music are licensed for this use.
