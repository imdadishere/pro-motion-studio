#!/usr/bin/env node
// Install the skill where Claude Code finds it, and check the tools. Safe to run again (it updates in place).
//   node skills/pro-motion-studio/scripts/install.mjs              → ~/.claude/skills/pro-motion-studio (all projects)
//   node skills/pro-motion-studio/scripts/install.mjs --project    → ./.claude/skills/pro-motion-studio (this project only)
//   node skills/pro-motion-studio/scripts/install.mjs --to <dir>   → <dir>/pro-motion-studio (other agents' skill folders)
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const skill = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const base = args.includes('--to') ? path.resolve(args[args.indexOf('--to') + 1]) : args.includes('--project') ? path.resolve('.claude/skills') : path.join(os.homedir(), '.claude', 'skills');
const dest = path.join(base, 'pro-motion-studio');

fs.mkdirSync(base, {recursive: true});
if (path.resolve(dest) !== skill) {
  fs.rmSync(dest, {recursive: true, force: true});
  fs.cpSync(skill, dest, {recursive: true, filter: (p) => !/node_modules|[\\/]out([\\/]|$)/.test(path.relative(skill, p))});
}
console.log(`✓ skill installed → ${dest}`);

const has = (cmd, a) => spawnSync(cmd, a, {encoding: 'utf8', shell: process.platform === 'win32'}).status === 0;
const [maj, min] = process.versions.node.split('.').map(Number);
const nodeOk = maj > 22 || (maj === 22 && min >= 18);
console.log(`${nodeOk ? '✓' : '✗'} Node ${process.versions.node}${nodeOk ? '' : ' (needs 22.18+; 24 LTS recommended)'}`);
const ff = has('ffmpeg', ['-version']);
console.log(`${ff ? '✓' : '✗'} FFmpeg${ff ? '' : ' not found on PATH'}`);
if (!nodeOk || !ff) {
  const pm = process.platform === 'win32' ? 'winget install OpenJS.NodeJS.LTS  /  winget install Gyan.FFmpeg' : process.platform === 'darwin' ? 'brew install node ffmpeg' : 'sudo apt install nodejs ffmpeg  (or nvm for Node)';
  console.log(`\nInstall the missing tools, then open a new terminal:\n  ${pm}`);
}
console.log(`
Done. Restart your agent session so it loads the skill, then try:
  "Use pro-motion-studio and set up a new film called test-film."
It scaffolds a project from the starter, installs Remotion and renders a test still.`);
