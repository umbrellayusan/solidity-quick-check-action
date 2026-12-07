# Crypto Winter Solidity Quick Check

[![Crypto Winter Index](https://crypto-winter.xyz/badge/crypto-winter-index.svg)](https://crypto-winter.xyz/crypto-winter/)

Run ten lightweight Solidity checks in GitHub Actions with zero package dependencies. The job summary contains aggregate High, Medium, and Info counts. Scanning uses the checked-out workspace and makes no network requests. The scanner runs locally on Node.js 20 or newer. The action uses Node.js 24 on GitHub-hosted runners. [GitHub runner runtime update](https://github.blog/changelog/2026-09-23-node-20-is-no-longer-available-in-github-actions/)

```yaml
name: Solidity Quick Check
on: [pull_request, push]
permissions:
  contents: read
jobs:
  solidity:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: YOUR-ORG/solidity-quick-check-action@v1
        with:
          paths: |
            contracts
            src
          fail-on-high: 'false'
```

Replace `YOUR-ORG` with the published owner and list only paths present in your repository.

| Input | Default | Behavior |
| --- | --- | --- |
| `paths` | `.` | Comma- or newline-separated workspace-relative files and directories. Directories are scanned recursively. |
| `fail-on-high` | `false` | Set to `'true'` to fail the step after writing a summary if any High matches are present. |

The action skips symlinks and directories named `node_modules`, `lib`, `test`, `out`, `artifacts`, and `.git`. Source and filenames are omitted from reports. Checks are line-oriented heuristics for manual triage and can produce false positives and false negatives.

| Severity | Rules |
| --- | --- |
| High | SWC-107 low-level calls, SWC-115 tx.origin, SWC-112 delegatecall, SWC-106 selfdestruct, CW-MINT sensitive entry points |
| Medium | SWC-101 old compiler pragma, SWC-120 weak randomness, CW-ORACLE spot reserves, CW-UNCHECKED discarded return values |
| Info | CW-DIV division before multiplication |

Run `node --test test.mjs` from this directory. Publish the contents at the root of a dedicated public repository and create a tagged release. [GitHub Marketplace publishing guide](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/publish-in-github-marketplace)

[Browser-local Solidity check and 6-chain EVM triage](https://crypto-winter.xyz/en/tools/solidity-check/)

Licensed under the [MIT License](LICENSE).
