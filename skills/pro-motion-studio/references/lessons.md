# Lessons from real productions

These notes come from about a dozen launch teasers, product films, campaign loops and brand case-study films. They
were made with a designer who has a strong eye and says so. Each note records what failed, why, and the fix. Treat
them as examples of reasoning, not as templates.

## Direction

- **"Clean but nothing impressive going on."** The first version of a brand teaser cut between exported slides with
  a scan-line wipe. That's an edit, not motion design. The approved version came from the brand's strategy sentence
  ("ten tools → one system"): real icon tiles snapping into a wired system, then a push-through into the logo.
- **Literal copies of the statics get rejected.** The designer posts the stills anyway. The film should use the same
  visual system to say something new, the way a slider that counted thirteen months was new.
- **A fifth film has to beat the first four on story, not just look different.** A new visual idea with a weaker
  narrative read as a downgrade.
- **The opening got rejected twice** before it shipped. A tilted hero with floating cards "felt weird", and a literal
  copy of the poster "didn't need literal composition". What shipped was a second of empty light, a centred title,
  and the product sliding in.
- **Too many rules kill a skill.** A version of this workflow that listed concrete style rules from past films was
  rejected as limiting. Methods travel between brands; styles don't.

- **Every scene change should keep the motion going.** Slicing wipes and slicing logo reveals got rejected. What the
  designer's references did instead: nothing is ever fully still, and a colour or a small element introduces the next
  scene. Match movement and speed across the change so the eye can follow, and build a little anticipation.
- **Dense product stories need room.** A 25 s film covering three tools was called rushed; 30–35 s let each tool be
  understood.

## Real UI

- **The designer spotted every square placeholder icon.** When a real product is on screen, it must read as the
  actual product: its own tool panels in the right places, real icons, real labels. Trace it from screenshots and
  walkthrough videos before drawing anything.
- **Captions sit in their own clear band.** Text showing through a UI window looked broken.

## Motion

- **"Calm" means smoothed, not slow.** A camera that moves along keyed points shows its corners. Gaussian-smoothing
  the path, moving straight only and using springs fixed it.
- **Measure their motion.** When the designer had their own clip, its measured curves (a fast punch, a slow truck
  with a late brake, dead-still holds) became the whole film's grammar. The generic "the camera never parks" drift
  fought it.
- **Text shimmer** was Chrome snapping glyphs to pixels. A tiny `rotateX` plus perspective on the moving element fixed
  it. Text that grows must scale by transform, never by font-size.
- **Sub-pixel tails step.** A title settling on a long spring re-rasterised every few frames. The review script
  flagged it as a run of blips. Snapping the last 0.5 % of the spring fixed it.
- **Motion blur switched on and off in a single frame** caused one-frame jumps at the edges of each range. The review
  script found exactly three. Ramping the shutter fixed them.
- **UI states swapped in one frame flash.** Crossfade them in a fixed height. Exits must ease to zero.
- **Decorative lines that connect nothing look random.** Lines must lead somewhere real.
- **Hand-offs that should be seamless need matching:** same position, same decoded colour, same opacity. Check with a
  difference blend.

## Sound

- **A music track reused across films disappointed.** Keep a used list.
- **Whooshes shorter than their moves** sounded cheap. Measure each sound's body and stretch it to fit the move.
- **Stray cues get noticed.** Every sound needs a visible cause.
- **The no-voice mix had voice in it,** leaking through the shared reverb. Keep stems clean and transcribe the
  music + SFX stem to check.
- **Picking blind works with numbers.** The tracks the designer liked measured −11 to −15 dB RMS with steady dynamics;
  the rejected one was loud and pumping.
- **Some films are better silent.** One mix was called "distracting". Always deliver the silent cut.

## Process

- **Send a half-res preview of only the changed section** for big changes, and get a yes before the full render.
- **Big renders were slow** because of CSS blur on two dozen large tiles. Pre-blur, or preview in the Studio.
- **Banding in dark gradients** came from JPEG frames and a soft encode. PNG frames, a crf 8 master and x264 with
  aq-mode=3 fixed it.
- **The perceived flicker was the preview encoder,** not the picture. Confirm on a lossless render before changing
  anything.
- **Previews pile up.** ProRes masters per version filled 12 GB. Iterate in small H.264 and keep only the final.
