# For coding agents

This repository is a skill: a workflow plus tools for making motion graphics in code (Remotion + FFmpeg).

## If a user pasted this repository's link and asked you to install or set it up

Do these steps in order and report each result in one line:

1. **Get the files.** Clone the repository into a temporary folder:
   `git clone --depth 1 https://github.com/imdadishere/pro-motion-studio`. Without git, download
   `https://github.com/imdadishere/pro-motion-studio/archive/refs/heads/main.zip` and unzip it.
2. **Install the skill.** From the clone, run `node skills/pro-motion-studio/scripts/install.mjs`. This copies the
   skill to `~/.claude/skills/pro-motion-studio`.
   - For one project only, add `--project`.
   - For another agent's skills folder, use `--to <dir>`.
   - The installer also checks Node (22.18+) and FFmpeg.
3. **Missing tools.** If Node or FFmpeg is missing, tell the user the exact install command the installer printed
   and ask before installing system software.
4. **Test.** Optionally, with the user's OK, scaffold a test film:
   `node ~/.claude/skills/pro-motion-studio/scripts/new-film.mjs test-film`. It installs Remotion (about a minute)
   and renders a test still. Show the still.
5. **Reload.** Tell the user to start a new session (or reload skills) so the skill is picked up, and suggest a first
   prompt, e.g. "Use pro-motion-studio to make a 15 s 16:9 teaser for <their product URL>."

Claude Code users can instead run `/plugin marketplace add imdadishere/pro-motion-studio` followed by
`/plugin install pro-motion-studio@pro-motion-studio`.

## When the user asks for a video

Read `skills/pro-motion-studio/SKILL.md` (or the installed copy) and follow it. The references, templates, scripts
and starter project it mentions are in the same folder.
