### S4 vòng 1 — 81d129c6 (M5 chấm-1) — wf_db7e883c-96f (19 agent, 37,001 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-5 | 2 | 4,623 | 4 | 48,808 | 28 |
| review:bugs | claude-opus-5-5 | 8 | 4,465 | 16 | 407,862 | 42 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,236 | 6 | 92,481 | 35 |
| review:measurement | claude-opus-5-5 | 3 | 3,571 | 6 | 87,807 | 34 |
| review:conventions | claude-opus-5-5 | 5 | 3,113 | 10 | 191,335 | 29 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,061 | 4 | 41,472 | 143 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,474 | 4 | 3,494 | 545 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,357 | 4 | 3,494 | 497 |
| triage | claude-sonnet-5-5 | 2 | 2,044 | 4 | 40,998 | 16 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,106 | 4 | 41,475 | 25 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,009 | 4 | 41,472 | 7 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 795 | 4 | 41,477 | 6 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 779 | 4 | 41,473 | 6 |
| machine:node _acceptance/sua-loc-ca-cg16-chua-ap | claude-haiku-5-5 | 2 | 754 | 4 | 41,471 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 646 | 4 | 3,494 | 317 |
| machine:bash db/db-thu.sh oneinvest_suite_cg16lo | claude-haiku-5-5 | 2 | 609 | 4 | 41,529 | 30 |
| machine:bash _acceptance/sua-loc-ca-cg16-chua-ap | claude-haiku-5-5 | 2 | 521 | 4 | 41,475 | 17 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 514 | 4 | 41,515 | 37 |
| capture:provenance | claude-sonnet-5-5 | 2 | 324 | 4 | 36,702 | 5 |


wall: 1630s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,236 | 92,481 | 35 | 07:58:30 | 07:59:05 |
| machine | 12 | 14,625 | 383,841 | 1582 | 07:58:30 | 08:24:52 |
| review | 3 | 11,149 | 687,004 | 43 | 07:58:30 | 07:59:13 |
| triage | 1 | 2,044 | 40,998 | 16 | 08:24:52 | 08:25:08 |
| capture | 1 | 324 | 36,702 | 5 | 08:25:08 | 08:25:12 |
| synthesize | 1 | 4,623 | 48,808 | 28 | 08:25:12 | 08:25:40 |

- **claude-sonnet-5-5**: 4 agent · 9 calls · out 11,227 · in 18 · cache_read 218,989 · cache_create 198,094
- **claude-opus-5-5**: 3 agent · 16 calls · out 11,149 · in 32 · cache_read 687,004 · cache_create 171,493
- **claude-haiku-5-5**: 12 agent · 24 calls · out 14,625 · in 48 · cache_read 383,841 · cache_create 587,412

