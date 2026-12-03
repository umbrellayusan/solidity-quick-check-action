import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import rules from './rules.js';
import action from './index.js';

const cases = [
  ['SWC-107', 'target.call{value: 1}("");', 'target.transfer(1);'],
  ['SWC-115', 'require(tx.origin == owner);', 'require(msg.sender == owner);'],
  ['SWC-112', 'target.delegatecall(data);', 'target.staticcall(data);'],
  ['SWC-106', 'selfdestruct(payable(owner));', 'paused = true;'],
  ['CW-MINT', 'function mint(address to) external { }', 'function mint(address to) external onlyOwner { }'],
  ['SWC-101', 'pragma solidity ^0.7.6;', 'pragma solidity ^0.8.20;'],
  ['SWC-120', 'uint n = block.timestamp % 2;', 'uint n = vrfResult % 2;'],
  ['CW-ORACLE', 'pair.getReserves();', 'feed.latestRoundData();'],
  ['CW-UNCHECKED', 'recipient.send(1);', 'require(recipient.send(1));'],
  ['CW-DIV', 'amount / shares * rate;', 'amount * rate / shares;'],
];

for (const [id, positive, negative] of cases) {
  test(id, () => {
    assert.ok(rules.scanSource(positive).some((result) => result.id === id));
    assert.ok(!rules.scanSource(negative).some((result) => result.id === id));
    assert.deepEqual(rules.scanSource('// ' + positive), []);
  });
}

test('comments and literals are ignored and line numbers are preserved', () => {
  assert.deepEqual(rules.scanSource('/* tx.origin\nselfdestruct(a); */\nstring s = "target.call()";\nrequire(tx.origin == owner);'), [
    { id: 'SWC-115', sev: 'high', line: 4 },
  ]);
});

test('workspace recursion, exclusions, duplicate roots, summary and fail gate', (t) => {
  const workspace = mkdtempSync(join(tmpdir(), 'solidity-check-'));
  t.after(() => rmSync(workspace, { recursive: true, force: true }));
  for (const name of ['contracts', 'node_modules', 'lib', 'test', 'out', 'artifacts']) {
    mkdirSync(join(workspace, name));
    writeFileSync(join(workspace, name, 'PrivateName.sol'), 'require(tx.origin == owner);');
  }
  writeFileSync(join(workspace, 'contracts', 'ignore.txt'), 'selfdestruct(a);');
  const summary = join(workspace, 'summary.md');
  const env = { GITHUB_WORKSPACE: workspace, GITHUB_STEP_SUMMARY: summary, INPUT_PATHS: '.,contracts\nout' };
  assert.equal(action.main(env), 0);
  assert.equal(action.main({ ...env, 'INPUT_FAIL-ON-HIGH': 'true' }), 1);
  assert.throws(() => action.scanWorkspace(workspace, '../outside'), /workspace/);
  assert.match(readFileSync(summary, 'utf8'), /files scanned: 1[\s\S]*\| High \| 1 \|/);
  assert.doesNotMatch(readFileSync(summary, 'utf8'), /PrivateName|tx\.origin/);
});
