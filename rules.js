'use strict';

// Ported from site/chain-assets/crypto-winter/solidity-quick-check.js.
const RULES = [   {
    id: 'SWC-107', sev: 'high', re: /\.call\s*(\{[^}]*\})?\s*\(/,
    title: 'Potential Reentrancy / Low-Level External Call (.call)',
    fix: 'Enforce Checks-Effects-Interactions (update state before external calls), apply ReentrancyGuard, and explicitly require(ok).',
  },
  {
    id: 'SWC-115', sev: 'high', re: /\btx\.origin\b/,
    title: 'Authorization via tx.origin (Phishing Exploit Vector)',
    fix: 'Replace tx.origin with msg.sender immediately to prevent phishing relay takeovers.',
  },
  {
    id: 'SWC-112', sev: 'high', re: /\.delegatecall\s*\(/,
    title: 'Dangerous delegatecall to Target Address',
    fix: 'Restrict delegatecall strictly to audited immutable implementations behind multisig + Timelock and verify storage slot alignment.',
  },
  {
    id: 'SWC-106', sev: 'high', re: /\bselfdestruct\s*\(/,
    title: 'Unprotected or Deprecated selfdestruct Detected',
    fix: 'Remove selfdestruct; post-EIP-6780 semantics changed and privileged destruction creates severe rug/DoS risk.',
  },
  {
    id: 'CW-MINT', sev: 'high', re: /function\s+(?:mint|setOwner|upgradeTo|initialize)\s*\([^)]*\)\s*(?:public|external)(?![^{]*\b(?:onlyOwner|onlyRole|initializer|onlyAdmin|require\s*\())/,
    title: 'Privileged Function Appears to Lack Access Control (mint / initialize / upgradeTo)',
    fix: 'Guard mint, upgrade, and initializer entry points with onlyOwner / onlyRole / initializer and lock implementation constructors.',
  },
  {
    id: 'SWC-101', sev: 'med', re: /pragma\s+solidity\s+[\^~>=<]*\s*0\.[4-7]\./,
    title: 'Solidity < 0.8.0 Lacks Built-in Overflow Protection',
    fix: 'Upgrade compiler pragma to Solidity >= 0.8.20 or enforce SafeMath on every arithmetic operation.',
  },
  {
    id: 'SWC-120', sev: 'med', re: /\bblock\.(?:timestamp|prevrandao|difficulty|number)\b.*(?:%|keccak256)|(?:keccak256|abi\.encodePacked)\([^)]*block\.(?:timestamp|prevrandao|number)/,
    title: 'Weak On-Chain Randomness via Block Attributes',
    fix: 'Do not derive lottery or mint outcomes from block properties; integrate Chainlink VRF or commit-reveal.',
  },
  {
    id: 'CW-ORACLE', sev: 'med', re: /\b(?:getReserves|slot0)\s*\(\s*\)/,
    title: 'Spot AMM Reserve Price Dependency (Flash-Loan Manipulation Risk)',
    fix: 'Avoid spot AMM reserves as collateral prices; use Chainlink feeds with staleness checks or robust TWAP.',
  },
  {
    id: 'CW-UNCHECKED', sev: 'med', re: /(?:^|[{};])\s*(?:[\w$.\[\]]+)\.(?:call|send)\s*(?:\{[^}]*\})?\s*\([^;]*\)\s*;/,
    title: 'Potentially Unchecked Return Value on .call / .send',
    fix: 'Capture (bool ok, ) and enforce require(ok); wrap ERC-20 transfers with SafeERC20.',
  },
  {
    id: 'CW-DIV', sev: 'info', re: /\/[^/\n*]+\*/,
    title: 'Division Before Multiplication (Precision Truncation)',
    fix: 'Perform multiplication before division in integer math to avoid truncation losses in fee/share calculations.',
  },
];

// Keep line breaks and blank out comments and string literals.
function scanSource(source) {
  const cleaned = source.replace(/\/\/[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'/g,
    (match) => match.replace(/[^\r\n]/g, ' '));
  const findings = [];
  cleaned.split(/\r?\n/).forEach((line, index) => {
    for (const rule of RULES) {
      if (rule.re.test(line)) findings.push({ id: rule.id, sev: rule.sev, line: index + 1 });
    }
  });
  return findings;
}

module.exports = { RULES, scanSource };
