### S4 round 5 — wf_ce956412-b4d (23 agent, 151,344 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 81 | 80,277 | 162 | 7,468,064 | 7961 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 10,774 | 20 | 421,155 | 566 |
| baseline:diffBase | claude-sonnet-5-5 | 4 | 8,214 | 8 | 151,401 | 70 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,369 | 4 | 48,355 | 39 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 4,378 | 6 | 80,382 | 142 |
| review:measurement | claude-opus-5-5 | 5 | 4,344 | 189 | 309,488 | 40 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 3,502 | 6 | 80,066 | 288 |
| review:bugs | claude-opus-5-5 | 4 | 3,087 | 142 | 180,760 | 30 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 3 | 2,915 | 6 | 79,979 | 14 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,861 | 10 | 165,114 | 15 |
| review:conventions | claude-opus-5-5 | 5 | 2,773 | 189 | 257,362 | 26 |
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 3 | 2,715 | 6 | 79,885 | 21 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 3 | 2,492 | 6 | 79,918 | 12 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 3 | 2,477 | 6 | 79,993 | 30 |
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 3 | 2,155 | 6 | 81,569 | 20 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 3 | 1,898 | 6 | 80,018 | 12 |
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 3 | 1,812 | 6 | 80,001 | 23 |
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 3 | 1,796 | 6 | 80,054 | 21 |
| machine:node "${CLAUDE_PLUGIN_ROOT:-$(node $HOME | claude-haiku-5-5 | 3 | 1,700 | 6 | 80,232 | 10 |
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 3 | 1,613 | 6 | 79,935 | 20 |
| triage | claude-sonnet-5-5 | 2 | 1,432 | 4 | 37,242 | 13 |
| machine:bash _acceptance/can-cung-tieu-chi-gom-t | claude-haiku-5-5 | 3 | 1,356 | 6 | 80,049 | 11 |
| capture:provenance | claude-sonnet-5-5 | 2 | 404 | 4 | 34,502 | 7 |


wall: 9099s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 10,204 | 747,610 | 41 | 19:23:16 | 19:23:57 |
| baseline | 1 | 8,214 | 151,401 | 70 | 19:23:17 | 19:24:27 |
| machine | 16 | 124,721 | 9,096,414 | 9040 | 19:23:17 | 21:53:57 |
| triage | 1 | 1,432 | 37,242 | 13 | 21:53:57 | 21:54:09 |
| capture | 1 | 404 | 34,502 | 7 | 21:54:09 | 21:54:16 |
| synthesize | 1 | 6,369 | 48,355 | 39 | 21:54:16 | 21:54:55 |

- **claude-haiku-5-5**: 16 agent · 135 calls · out 124,721 · in 270 · cache_read 9,096,414 · cache_create 736,094
- **claude-sonnet-5-5**: 4 agent · 10 calls · out 16,419 · in 20 · cache_read 271,500 · cache_create 192,872
- **claude-opus-5-5**: 3 agent · 14 calls · out 10,204 · in 520 · cache_read 747,610 · cache_create 330,379

