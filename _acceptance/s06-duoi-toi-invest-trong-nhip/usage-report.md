### S4 round 1 (M5) — wf_07db2ee0-304 (30 agent, 91,087 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 26 | 26,152 | 52 | 1,352,574 | 2368 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,659 | 4 | 50,819 | 45 |
| review:measurement | claude-opus-5-5 | 3 | 6,208 | 95 | 109,555 | 55 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,097 | 6 | 91,435 | 49 |
| review:bugs | claude-opus-5-5 | 5 | 5,853 | 189 | 246,154 | 57 |
| machine:bash pipeline/scripts/pl38-that.sh | claude-haiku-5-5 | 6 | 5,739 | 12 | 211,244 | 384 |
| review:conventions | claude-opus-5-5 | 4 | 5,171 | 142 | 196,236 | 47 |
| triage | claude-sonnet-5-5 | 2 | 3,696 | 4 | 40,274 | 24 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,497 | 4 | 3,381 | 532 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38d | claude-haiku-5-5 | 2 | 2,312 | 4 | 38,738 | 27 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 1,351 | 6 | 77,023 | 17 |
| refute:transform-chotot-khoa.itest.mjs | claude-sonnet-5-5 | 3 | 1,314 | 6 | 92,967 | 15 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38 - | claude-haiku-5-5 | 2 | 1,314 | 4 | 38,716 | 42 |
| refute:do-s06-cho-thanh-tin.mjs | claude-sonnet-5-5 | 2 | 1,257 | 4 | 37,379 | 15 |
| refute:transform-chotot-khoa.itest.mjs | claude-sonnet-5-5 | 4 | 1,204 | 8 | 115,005 | 17 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,131 | 4 | 38,687 | 25 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38k | claude-haiku-5-5 | 2 | 1,104 | 4 | 38,714 | 35 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 1,051 | 6 | 74,885 | 13 |
| refute:config.yaml | claude-sonnet-5-5 | 3 | 953 | 6 | 74,862 | 11 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 4 | 945 | 8 | 113,436 | 12 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38o | claude-haiku-5-5 | 2 | 915 | 4 | 38,718 | 49 |
| refute:config.yaml | claude-sonnet-5-5 | 4 | 911 | 8 | 116,075 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 817 | 4 | 38,689 | 5 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 790 | 6 | 75,830 | 11 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 758 | 4 | 38,685 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 697 | 4 | 38,675 | 286 |
| refute:do-s06-cho-thanh-tin.itest.mjs | claude-sonnet-5-5 | 3 | 672 | 6 | 75,117 | 9 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 558 | 4 | 38,684 | 131 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 558 | 4 | 38,684 | 278 |
| capture:provenance | claude-sonnet-5-5 | 2 | 403 | 4 | 34,027 | 5 |


wall: 3723s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,097 | 91,435 | 49 | 11:49:45 | 11:50:34 |
| machine | 13 | 44,552 | 1,954,189 | 3631 | 11:49:45 | 12:50:16 |
| review | 3 | 17,232 | 551,945 | 58 | 11:49:45 | 11:50:43 |
| triage | 1 | 3,696 | 40,274 | 24 | 12:50:16 | 12:50:39 |
| refute | 10 | 10,448 | 852,579 | 19 | 12:50:39 | 12:50:58 |
| capture | 1 | 403 | 34,027 | 5 | 12:50:58 | 12:51:03 |
| synthesize | 1 | 8,659 | 50,819 | 45 | 12:51:03 | 12:51:48 |

- **claude-haiku-5-5**: 13 agent · 54 calls · out 44,552 · in 108 · cache_read 1,954,189 · cache_create 549,173
- **claude-sonnet-5-5**: 14 agent · 41 calls · out 29,303 · in 82 · cache_read 1,069,134 · cache_create 586,016
- **claude-opus-5-5**: 3 agent · 12 calls · out 17,232 · in 426 · cache_read 551,945 · cache_create 285,181

### S4 vòng 2 — wf_3cc4604b-677 (26 agent, 91,075 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 25 | 27,515 | 50 | 1,325,318 | 2383 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,097 | 4 | 50,142 | 49 |
| review:measurement | claude-opus-5-5 | 4 | 7,535 | 142 | 181,392 | 68 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,079 | 6 | 92,396 | 54 |
| machine:bash pipeline/scripts/pl38-that.sh | claude-haiku-5-5 | 6 | 5,598 | 12 | 213,569 | 384 |
| review:conventions | claude-opus-5-5 | 5 | 5,566 | 189 | 276,375 | 52 |
| review:bugs | claude-opus-5-5 | 5 | 4,746 | 190 | 316,891 | 49 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,739 | 4 | 39,141 | 292 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,456 | 4 | 39,150 | 285 |
| triage | claude-sonnet-5-5 | 2 | 2,432 | 4 | 39,221 | 20 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,213 | 4 | 3,381 | 535 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 1,720 | 6 | 82,079 | 18 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38 - | claude-haiku-5-5 | 2 | 1,674 | 4 | 39,182 | 34 |
| refute:so-luot-nho-s06.mjs | claude-sonnet-5-5 | 4 | 1,506 | 8 | 120,630 | 18 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38o | claude-haiku-5-5 | 2 | 1,499 | 4 | 39,184 | 23 |
| refute:transform-chotot-khoa.itest.mjs | claude-sonnet-5-5 | 3 | 1,191 | 6 | 93,461 | 17 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,085 | 4 | 39,153 | 25 |
| refute:do-s06-cho-thanh-tin.mjs | claude-sonnet-5-5 | 2 | 1,018 | 4 | 34,834 | 12 |
| refute:do-s06-cho-thanh-tin.itest.mjs | claude-sonnet-5-5 | 3 | 857 | 6 | 78,532 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 782 | 4 | 39,155 | 5 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38d | claude-haiku-5-5 | 2 | 748 | 4 | 39,204 | 42 |
| refute:do-s06-cho-thanh-tin.itest.mjs | claude-sonnet-5-5 | 2 | 746 | 4 | 37,771 | 9 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 720 | 4 | 39,151 | 5 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38k | claude-haiku-5-5 | 2 | 653 | 4 | 39,180 | 102 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 577 | 4 | 39,150 | 131 |
| capture:provenance | claude-sonnet-5-5 | 2 | 323 | 4 | 34,493 | 6 |


wall: 3756s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,079 | 92,396 | 54 | 14:16:30 | 14:17:25 |
| machine | 13 | 48,259 | 1,933,918 | 3662 | 14:16:30 | 15:17:32 |
| review | 3 | 17,847 | 774,658 | 69 | 14:16:30 | 14:17:40 |
| triage | 1 | 2,432 | 39,221 | 20 | 15:17:32 | 15:17:52 |
| refute | 6 | 7,038 | 447,307 | 20 | 15:17:52 | 15:18:12 |
| capture | 1 | 323 | 34,493 | 6 | 15:18:12 | 15:18:18 |
| synthesize | 1 | 9,097 | 50,142 | 49 | 15:18:18 | 15:19:07 |

- **claude-haiku-5-5**: 13 agent · 53 calls · out 48,259 · in 106 · cache_read 1,933,918 · cache_create 558,015
- **claude-sonnet-5-5**: 10 agent · 26 calls · out 24,969 · in 52 · cache_read 663,559 · cache_create 465,036
- **claude-opus-5-5**: 3 agent · 14 calls · out 17,847 · in 521 · cache_read 774,658 · cache_create 337,718

### S4 vòng 4 (M5) — wf_32efac62-f0f (19 agent, 71,020 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 27 | 27,498 | 54 | 1,437,462 | 2614 |
| machine:bash pipeline/scripts/pl38-that.sh | claude-haiku-5-5 | 8 | 8,065 | 16 | 305,505 | 544 |
| review:bugs | claude-opus-5-5 | 10 | 7,007 | 424 | 558,976 | 73 |
| review:measurement | claude-opus-5-5 | 11 | 6,014 | 471 | 718,842 | 64 |
| synthesize:report | claude-sonnet-5-5 | 2 | 5,158 | 4 | 46,161 | 28 |
| review:conventions | claude-opus-5-5 | 9 | 3,325 | 377 | 447,834 | 36 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38o | claude-haiku-5-5 | 2 | 2,280 | 4 | 39,008 | 37 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38 - | claude-haiku-5-5 | 2 | 1,658 | 4 | 39,006 | 69 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38k | claude-haiku-5-5 | 2 | 1,578 | 4 | 39,004 | 79 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,311 | 4 | 39,246 | 19 |
| triage | claude-sonnet-5-5 | 2 | 1,237 | 4 | 37,435 | 16 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,014 | 4 | 39,244 | 6 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 989 | 4 | 39,248 | 6 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 839 | 4 | 6,988 | 582 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 804 | 4 | 6,988 | 382 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 709 | 4 | 39,243 | 131 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38d | claude-haiku-5-5 | 2 | 628 | 4 | 39,028 | 90 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 571 | 4 | 39,234 | 280 |
| capture:provenance | claude-sonnet-5-5 | 2 | 335 | 4 | 34,473 | 4 |


wall: 4070s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 13 | 47,944 | 2,109,204 | 4022 | 04:57:50 | 06:04:52 |
| review | 3 | 16,346 | 1,725,652 | 74 | 04:57:50 | 04:59:04 |
| triage | 1 | 1,237 | 37,435 | 16 | 06:04:52 | 06:05:08 |
| capture | 1 | 335 | 34,473 | 4 | 06:05:08 | 06:05:12 |
| synthesize | 1 | 5,158 | 46,161 | 28 | 06:05:12 | 06:05:40 |

- **claude-haiku-5-5**: 13 agent · 57 calls · out 47,944 · in 114 · cache_read 2,109,204 · cache_create 585,402
- **claude-opus-5-5**: 3 agent · 30 calls · out 16,346 · in 1,272 · cache_read 1,725,652 · cache_create 237,103
- **claude-sonnet-5-5**: 3 agent · 6 calls · out 6,730 · in 12 · cache_read 118,069 · cache_create 138,372

