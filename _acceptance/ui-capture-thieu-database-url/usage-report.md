### S4 round 1 — wf_8163aa4c-520 (17 agent, 22,335 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-5 | 2 | 3,663 | 4 | 42,686 | 22 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 3,396 | 6 | 84,752 | 22 |
| machine:node --test scripts/ui-capture-rao-db.te | claude-haiku-5-5 | 2 | 3,018 | 4 | 39,208 | 22 |
| machine:node --test scripts/ui-capture-login.tes | claude-haiku-5-5 | 2 | 1,280 | 4 | 39,203 | 6 |
| review:bugs | claude-opus-5-5 | 4 | 1,275 | 142 | 150,068 | 25 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,250 | 4 | 39,232 | 28 |
| review:measurement | claude-opus-5-5 | 2 | 1,237 | 48 | 38,166 | 12 |
| review:conventions | claude-opus-5-5 | 3 | 1,143 | 95 | 95,053 | 22 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,095 | 4 | 39,229 | 6 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 864 | 4 | 39,230 | 6 |
| triage | claude-sonnet-5-5 | 2 | 784 | 4 | 36,655 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 774 | 4 | 39,234 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 604 | 4 | 35,726 | 291 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 576 | 4 | 3,494 | 550 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 530 | 4 | 39,229 | 131 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 530 | 4 | 39,229 | 279 |
| capture:provenance | claude-sonnet-5-5 | 2 | 316 | 4 | 34,457 | 4 |


wall: 1329s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 3,396 | 84,752 | 22 | 03:06:22 | 03:06:44 |
| machine | 10 | 10,521 | 353,014 | 1296 | 03:06:22 | 03:27:58 |
| review | 3 | 3,655 | 283,287 | 26 | 03:06:22 | 03:06:47 |
| triage | 1 | 784 | 36,655 | 8 | 03:27:58 | 03:28:05 |
| capture | 1 | 316 | 34,457 | 4 | 03:28:05 | 03:28:09 |
| synthesize | 1 | 3,663 | 42,686 | 22 | 03:28:09 | 03:28:31 |

- **claude-sonnet-5-5**: 4 agent · 9 calls · out 8,159 · in 18 · cache_read 198,550 · cache_create 177,831
- **claude-haiku-5-5**: 10 agent · 20 calls · out 10,521 · in 40 · cache_read 353,014 · cache_create 405,582
- **claude-opus-5-5**: 3 agent · 9 calls · out 3,655 · in 285 · cache_read 283,287 · cache_create 173,235

