### S4 vòng 1 — c8a0db8a (M5 chấm-1) — wf_43a6fbe4-984 (18 agent, 49,045 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 5 | 8,908 | 10 | 227,263 | 84 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28al | claude-haiku-5-5 | 7 | 5,945 | 14 | 280,001 | 512 |
| synthesize:report | claude-sonnet-5-5 | 2 | 5,843 | 4 | 51,910 | 32 |
| review:bugs | claude-opus-5-5 | 16 | 5,799 | 32 | 995,299 | 61 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 3,483 | 6 | 90,805 | 33 |
| review:conventions | claude-opus-5-5 | 8 | 3,055 | 16 | 414,253 | 33 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,719 | 4 | 3,494 | 544 |
| triage | claude-sonnet-5-5 | 2 | 2,573 | 4 | 41,322 | 21 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,524 | 4 | 3,494 | 514 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,348 | 4 | 41,726 | 27 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,206 | 4 | 41,723 | 7 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28 - | claude-haiku-5-5 | 2 | 1,115 | 4 | 41,689 | 15 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 963 | 4 | 41,724 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 924 | 4 | 41,766 | 38 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 822 | 4 | 3,494 | 324 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 820 | 4 | 41,728 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 674 | 4 | 41,723 | 136 |
| capture:provenance | claude-sonnet-5-5 | 2 | 324 | 4 | 36,953 | 4 |


wall: 1657s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 3,483 | 90,805 | 33 | 11:16:29 | 11:17:03 |
| machine | 11 | 19,060 | 582,562 | 1601 | 11:16:29 | 11:43:10 |
| review | 3 | 17,762 | 1,636,815 | 86 | 11:16:29 | 11:17:55 |
| triage | 1 | 2,573 | 41,322 | 21 | 11:43:10 | 11:43:31 |
| capture | 1 | 324 | 36,953 | 4 | 11:43:31 | 11:43:35 |
| synthesize | 1 | 5,843 | 51,910 | 32 | 11:43:35 | 11:44:07 |

- **claude-opus-5-5**: 3 agent · 29 calls · out 17,762 · in 58 · cache_read 1,636,815 · cache_create 228,329
- **claude-haiku-5-5**: 11 agent · 27 calls · out 19,060 · in 54 · cache_read 582,562 · cache_create 564,737
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 12,223 · in 18 · cache_read 220,990 · cache_create 203,546

### S4 vòng 2 — 27805eaf (M5 chấm-1) — wf_76e385c0-816 (17 agent, 37,595 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash db/db-thu.sh oneinvest_suite_pb28al | claude-haiku-5-5 | 7 | 7,370 | 14 | 280,285 | 479 |
| review:measurement | claude-opus-5-5 | 5 | 5,811 | 12 | 252,421 | 57 |
| synthesize:report | claude-sonnet-5-5 | 2 | 4,724 | 4 | 49,419 | 27 |
| review:conventions | claude-opus-5-5 | 7 | 4,474 | 14 | 361,468 | 44 |
| review:bugs | claude-opus-5-5 | 9 | 3,945 | 20 | 514,552 | 40 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28 - | claude-haiku-5-5 | 2 | 1,720 | 4 | 41,713 | 19 |
| triage | claude-sonnet-5-5 | 2 | 1,368 | 4 | 39,969 | 12 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,242 | 4 | 41,670 | 7 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,210 | 4 | 41,673 | 18 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 911 | 4 | 3,494 | 495 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 853 | 4 | 41,671 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 838 | 4 | 41,713 | 38 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 815 | 4 | 41,675 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 810 | 4 | 3,494 | 541 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 625 | 4 | 41,670 | 135 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 557 | 4 | 38,167 | 303 |
| capture:provenance | claude-sonnet-5-5 | 2 | 322 | 4 | 36,900 | 4 |


wall: 1592s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 11 | 16,951 | 617,225 | 1548 | 12:05:26 | 12:31:14 |
| review | 3 | 14,230 | 1,128,441 | 58 | 12:05:26 | 12:06:24 |
| triage | 1 | 1,368 | 39,969 | 12 | 12:31:14 | 12:31:26 |
| capture | 1 | 322 | 36,900 | 4 | 12:31:26 | 12:31:31 |
| synthesize | 1 | 4,724 | 49,419 | 27 | 12:31:31 | 12:31:57 |

- **claude-haiku-5-5**: 11 agent · 27 calls · out 16,951 · in 54 · cache_read 617,225 · cache_create 528,529
- **claude-opus-5-5**: 3 agent · 21 calls · out 14,230 · in 46 · cache_read 1,128,441 · cache_create 246,250
- **claude-sonnet-5-5**: 3 agent · 6 calls · out 6,414 · in 12 · cache_read 126,288 · cache_create 150,541

### S4 vòng 3 — 7d8645ed (M5 chấm-1) — wf_20e96e94-969 (18 agent, 55,330 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 9 | 15,252 | 20 | 637,424 | 146 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28al | claude-haiku-5-5 | 7 | 6,511 | 14 | 280,031 | 476 |
| review:conventions | claude-opus-5-5 | 14 | 6,167 | 28 | 942,160 | 62 |
| synthesize:report | claude-sonnet-5-5 | 2 | 5,061 | 4 | 50,167 | 29 |
| review:bugs | claude-opus-5-5 | 10 | 4,622 | 20 | 534,957 | 48 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 3,486 | 6 | 90,882 | 31 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,527 | 4 | 3,494 | 496 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,394 | 4 | 3,494 | 542 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28 - | claude-haiku-5-5 | 2 | 1,657 | 4 | 41,720 | 17 |
| triage | claude-sonnet-5-5 | 2 | 1,391 | 4 | 40,323 | 12 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,255 | 4 | 41,684 | 18 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 969 | 4 | 41,681 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 836 | 4 | 38,174 | 303 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 765 | 4 | 41,724 | 38 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 732 | 4 | 41,686 | 5 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 715 | 4 | 41,682 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 668 | 4 | 41,681 | 136 |
| capture:provenance | claude-sonnet-5-5 | 2 | 322 | 4 | 36,911 | 4 |


wall: 1593s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 3,486 | 90,882 | 31 | 12:47:21 | 12:47:51 |
| machine | 11 | 19,029 | 617,051 | 1548 | 12:47:21 | 13:13:08 |
| review | 3 | 26,041 | 2,114,541 | 147 | 12:47:21 | 12:49:47 |
| triage | 1 | 1,391 | 40,323 | 12 | 13:13:08 | 13:13:20 |
| capture | 1 | 322 | 36,911 | 4 | 13:13:20 | 13:13:24 |
| synthesize | 1 | 5,061 | 50,167 | 29 | 13:13:24 | 13:13:53 |

- **claude-opus-5-5**: 3 agent · 33 calls · out 26,041 · in 68 · cache_read 2,114,541 · cache_create 269,000
- **claude-haiku-5-5**: 11 agent · 27 calls · out 19,029 · in 54 · cache_read 617,051 · cache_create 527,991
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 10,260 · in 18 · cache_read 218,283 · cache_create 200,791

### S4 vòng 4 — a4904da1 (M5 chấm-1) — wf_4d83f356-b7e (17 agent, 40,682 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 7 | 9,290 | 16 | 447,965 | 89 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28al | claude-haiku-5-5 | 7 | 6,753 | 14 | 280,474 | 477 |
| review:bugs | claude-opus-5-5 | 8 | 5,161 | 18 | 451,351 | 52 |
| synthesize:report | claude-sonnet-5-5 | 2 | 4,909 | 4 | 49,073 | 27 |
| review:conventions | claude-opus-5-5 | 10 | 3,428 | 22 | 555,141 | 35 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,401 | 4 | 3,494 | 498 |
| triage | claude-sonnet-5-5 | 2 | 1,142 | 4 | 39,604 | 10 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,097 | 4 | 41,681 | 18 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,027 | 4 | 41,678 | 6 |
| machine:bash db/db-thu.sh oneinvest_suite_pb28 - | claude-haiku-5-5 | 2 | 1,009 | 4 | 41,717 | 15 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 803 | 4 | 41,721 | 38 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 775 | 4 | 41,679 | 5 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 745 | 4 | 41,683 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 637 | 4 | 3,494 | 540 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 559 | 4 | 41,678 | 136 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 525 | 4 | 38,171 | 301 |
| capture:provenance | claude-sonnet-5-5 | 2 | 421 | 4 | 36,908 | 5 |


wall: 1590s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 11 | 16,331 | 617,470 | 1548 | 13:25:46 | 13:51:35 |
| review | 3 | 17,879 | 1,454,457 | 90 | 13:25:46 | 13:27:16 |
| triage | 1 | 1,142 | 39,604 | 10 | 13:51:35 | 13:51:45 |
| capture | 1 | 421 | 36,908 | 5 | 13:51:45 | 13:51:49 |
| synthesize | 1 | 4,909 | 49,073 | 27 | 13:51:49 | 13:52:16 |

- **claude-opus-5-5**: 3 agent · 25 calls · out 17,879 · in 56 · cache_read 1,454,457 · cache_create 263,027
- **claude-haiku-5-5**: 11 agent · 27 calls · out 16,331 · in 54 · cache_read 617,470 · cache_create 527,938
- **claude-sonnet-5-5**: 3 agent · 6 calls · out 6,472 · in 12 · cache_read 125,585 · cache_create 150,028

