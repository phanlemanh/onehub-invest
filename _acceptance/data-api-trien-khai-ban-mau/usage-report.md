### S4 round 1 (M5) — wf_a4edc48a-3df (24 agent, 83,904 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 24 | 17,765 | 50 | 2,553,449 | 209 |
| review:measurement | claude-opus-5-5 | 9 | 12,852 | 20 | 731,443 | 138 |
| review:conventions | claude-opus-5-5 | 19 | 10,860 | 40 | 1,664,933 | 143 |
| synthesize:report | claude-sonnet-5-5 | 3 | 8,544 | 6 | 128,996 | 48 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,790 | 6 | 94,703 | 211 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 3,275 | 8 | 93,585 | 652 |
| triage | claude-sonnet-5-5 | 2 | 3,084 | 4 | 45,937 | 25 |
| judge:E8:domain-correctness | claude-sonnet-5-5 | 3 | 2,950 | 6 | 91,968 | 25 |
| judge:E8:spec-alignment | claude-sonnet-5-5 | 2 | 2,415 | 4 | 41,627 | 20 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 2,377 | 8 | 93,129 | 734 |
| judge:E8:operational-feasibility | claude-sonnet-5-5 | 2 | 1,966 | 4 | 41,629 | 17 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,851 | 4 | 41,804 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,696 | 4 | 41,808 | 9 |
| machine:bash db/db-thu.sh oneinvest_suite_pb38al | claude-haiku-5-5 | 3 | 1,564 | 6 | 49,899 | 641 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,253 | 4 | 41,806 | 34 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 997 | 4 | 41,803 | 7 |
| machine:bash db/db-thu.sh oneinvest_suite_pb38 - | claude-haiku-5-5 | 2 | 899 | 4 | 41,847 | 31 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 835 | 4 | 7,054 | 367 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 822 | 4 | 41,846 | 41 |
| machine:node _acceptance/data-api-trien-khai-ban | claude-haiku-5-5 | 2 | 774 | 4 | 41,794 | 6 |
| machine:node _acceptance/data-api-trien-khai-ban | claude-haiku-5-5 | 2 | 735 | 4 | 41,794 | 6 |
| refute:ban-mau-data-api.md | claude-sonnet-5-5 | 2 | 673 | 4 | 40,394 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 517 | 4 | 41,803 | 277 |
| capture:provenance | claude-sonnet-5-5 | 2 | 410 | 4 | 40,363 | 5 |


wall: 2219s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,790 | 94,703 | 211 | 09:43:27 | 09:46:58 |
| machine | 13 | 17,595 | 619,972 | 2132 | 09:43:27 | 10:18:59 |
| judge | 3 | 7,331 | 175,224 | 25 | 09:43:27 | 09:43:52 |
| review | 3 | 41,477 | 4,949,825 | 212 | 09:43:27 | 09:46:59 |
| triage | 1 | 3,084 | 45,937 | 25 | 10:18:59 | 10:19:24 |
| refute | 1 | 673 | 40,394 | 8 | 10:19:24 | 10:19:32 |
| capture | 1 | 410 | 40,363 | 5 | 10:19:32 | 10:19:38 |
| synthesize | 1 | 8,544 | 128,996 | 48 | 10:19:38 | 10:20:26 |

- **claude-opus-5-5**: 3 agent · 52 calls · out 41,477 · in 110 · cache_read 4,949,825 · cache_create 420,444
- **claude-sonnet-5-5**: 8 agent · 19 calls · out 24,832 · in 38 · cache_read 525,617 · cache_create 397,682
- **claude-haiku-5-5**: 13 agent · 31 calls · out 17,595 · in 62 · cache_read 619,972 · cache_create 661,965

