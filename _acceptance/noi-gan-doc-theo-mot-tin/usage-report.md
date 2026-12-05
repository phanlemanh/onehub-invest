### Vòng 1 — S4 trên M5 (wf_fa5c6637-580) — wf_fa5c6637-580 (26 agent, 114,481 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash _acceptance/noi-gan-doc-theo-mot-ti | claude-haiku-5-5 | 32 | 32,154 | 64 | 1,803,341 | 3014 |
| review:bugs | claude-opus-5-5 | 30 | 15,888 | 60 | 2,897,118 | 170 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 9,255 | 6 | 101,727 | 263 |
| machine:bash _acceptance/noi-gan-doc-theo-mot-ti | claude-haiku-5-5 | 10 | 9,065 | 20 | 406,322 | 711 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,908 | 4 | 53,200 | 49 |
| review:conventions | claude-opus-5-5 | 16 | 6,968 | 34 | 965,387 | 74 |
| review:measurement | claude-opus-5-5 | 8 | 6,660 | 18 | 466,656 | 68 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 5 | 3,559 | 10 | 127,264 | 718 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 3,349 | 12 | 170,142 | 834 |
| machine:bash db/db-thu.sh oneinvest_suite_ng1 -- | claude-haiku-5-5 | 5 | 2,604 | 10 | 127,707 | 776 |
| triage | claude-sonnet-5-5 | 2 | 2,433 | 4 | 38,688 | 19 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,034 | 4 | 39,470 | 9 |
| machine:bash db/db-thu.sh oneinvest_suite_pl37 - | claude-haiku-5-5 | 2 | 1,369 | 4 | 6,988 | 462 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,231 | 4 | 39,472 | 37 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1 -- | claude-haiku-5-5 | 2 | 1,176 | 4 | 6,988 | 436 |
| machine:bash _acceptance/noi-gan-doc-theo-mot-ti | claude-haiku-5-5 | 2 | 958 | 4 | 6,988 | 472 |
| refute:test-cay-gan.mjs | claude-sonnet-5-5 | 3 | 943 | 6 | 76,256 | 8 |
| machine:bash db/db-thu.sh oneinvest_suite_ng1g - | claude-haiku-5-5 | 2 | 874 | 4 | 39,497 | 119 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 854 | 4 | 3,494 | 562 |
| machine:bash db/db-thu.sh oneinvest_suite_ng1l - | claude-haiku-5-5 | 2 | 818 | 4 | 39,495 | 296 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 687 | 4 | 39,469 | 182 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 616 | 4 | 39,474 | 5 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1s - | claude-haiku-5-5 | 2 | 593 | 4 | 39,494 | 159 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1d - | claude-haiku-5-5 | 2 | 559 | 4 | 39,495 | 159 |
| machine:node _acceptance/noi-gan-doc-theo-mot-ti | claude-haiku-5-5 | 2 | 518 | 4 | 39,467 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 408 | 4 | 34,699 | 5 |


wall: 3097s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 9,255 | 101,727 | 263 | 06:50:22 | 06:54:45 |
| machine | 18 | 63,018 | 3,014,567 | 3016 | 06:50:22 | 07:40:38 |
| review | 3 | 29,516 | 4,329,161 | 171 | 06:50:22 | 06:53:13 |
| triage | 1 | 2,433 | 38,688 | 19 | 07:40:38 | 07:40:57 |
| refute | 1 | 943 | 76,256 | 8 | 07:40:57 | 07:41:05 |
| capture | 1 | 408 | 34,699 | 5 | 07:41:05 | 07:41:10 |
| synthesize | 1 | 8,908 | 53,200 | 49 | 07:41:10 | 07:41:59 |

- **claude-haiku-5-5**: 18 agent · 84 calls · out 63,018 · in 168 · cache_read 3,014,567 · cache_create 948,409
- **claude-opus-5-5**: 3 agent · 54 calls · out 29,516 · in 112 · cache_read 4,329,161 · cache_create 321,466
- **claude-sonnet-5-5**: 5 agent · 12 calls · out 21,947 · in 24 · cache_read 304,570 · cache_create 247,930

