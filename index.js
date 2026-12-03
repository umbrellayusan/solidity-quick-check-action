'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { scanSource } = require('./rules.js');

const ignored = new Set(['node_modules', 'lib', 'test', 'out', 'artifacts', '.git']);
const link = 'Run browser-local zero-upload check or 6-chain EVM triage at https://crypto-winter.xyz/en/tools/solidity-check/';

function scanWorkspace(workspace, input) {
  const root = fs.realpathSync(workspace);
  const counts = { high: 0, med: 0, info: 0 };
  const scanned = new Set();

  function walk(filename) {
    const relative = path.relative(root, filename);
    if (relative.split(path.sep).some((part) => ignored.has(part))) return;
    const info = fs.lstatSync(filename);
    if (info.isSymbolicLink()) return;
    if (info.isDirectory()) {
      for (const name of fs.readdirSync(filename)) walk(path.join(filename, name));
    } else if (info.isFile() && filename.endsWith('.sol') && !scanned.has(filename)) {
      scanned.add(filename);
      for (const finding of scanSource(fs.readFileSync(filename, 'utf8'))) counts[finding.sev]++;
    }
  }

  const entries = input.split(/[,\r\n]+/).map((part) => part.trim()).filter(Boolean);
  for (const entry of entries.length ? entries : ['.']) {
    const candidate = path.resolve(root, entry);
    const relative = path.relative(root, candidate);
    const parts = relative ? relative.split(path.sep) : [];
    if (path.isAbsolute(entry) || path.isAbsolute(relative) || parts[0] === '..') {
      throw new Error('All input paths must be relative to the workspace.');
    }
    if (parts.some((part) => ignored.has(part))) continue;
    // Check intermediate components before touching a path below a symlink.
    let current = root;
    let symlink = false;
    for (const part of parts) {
      current = path.join(current, part);
      if (fs.lstatSync(current).isSymbolicLink()) {
        symlink = true;
        break;
      }
    }
    if (!symlink) walk(candidate);
  }
  return { files: scanned.size, counts };
}

function main(env = process.env) {
  const failOnHigh = (env['INPUT_FAIL-ON-HIGH'] || 'false').trim().toLowerCase();
  if (!['true', 'false'].includes(failOnHigh)) throw new Error('fail-on-high must be true or false.');
  const { files, counts } = scanWorkspace(env.GITHUB_WORKSPACE || process.cwd(), env.INPUT_PATHS || '.');
  const summary = [
    '## Solidity Quick Check',
    '',
    'Solidity files scanned: ' + files,
    '',
    '| Severity | Findings |',
    '| --- | ---: |',
    '| High | ' + counts.high + ' |',
    '| Medium | ' + counts.med + ' |',
    '| Info | ' + counts.info + ' |',
    '',
    link,
    '',
  ].join('\n');
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, summary);
  else process.stdout.write(summary);
  return Number(failOnHigh === 'true' && counts.high > 0);
}

if (require.main === module) {
  try {
    process.exitCode = main();
  } catch (error) {
    console.error(error.code ? 'Unable to read the workspace or write the job summary.' : error.message);
    process.exitCode = 1;
  }
}

module.exports = { main, scanWorkspace };
