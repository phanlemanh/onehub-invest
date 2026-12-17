### VH4 S4 vòng 1 (wf_be20d082-9ee) — wf_be20d082-9ee (20 agent, 65,884 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 13 | 13,676 | 26 | 990,386 | 130 |
| review:conventions | claude-opus-5-5 | 28 | 12,094 | 56 | 1,937,592 | 126 |
| review:bugs | claude-opus-5-5 | 16 | 7,878 | 32 | 904,800 | 81 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,173 | 4 | 53,224 | 40 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,603 | 6 | 92,149 | 31 |
| triage | claude-sonnet-5-5 | 2 | 3,790 | 4 | 42,557 | 28 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,637 | 4 | 3,494 | 336 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,939 | 4 | 41,398 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,723 | 4 | 41,402 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,600 | 4 | 41,397 | 269 |
| machine:node --test scripts/dead-man.test.mjs | claude-haiku-5-5 | 2 | 1,380 | 4 | 41,220 | 12 |
| judge:E6:spec-alignment | claude-sonnet-5-5 | 3 | 1,342 | 6 | 88,998 | 17 |
| judge:E6:domain-correctness | claude-sonnet-5-5 | 3 | 1,308 | 6 | 85,243 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,147 | 4 | 41,400 | 23 |
| judge:E6:operational-feasibility | claude-sonnet-5-5 | 3 | 1,097 | 6 | 89,006 | 14 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 684 | 4 | 41,397 | 135 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 529 | 4 | 41,272 | 77 |
| machine:node --test scripts/dead-man-workflow.te | claude-haiku-5-5 | 2 | 483 | 4 | 41,224 | 5 |
| machine:node --test pipeline/lib/ops-flow-down-s | claude-haiku-5-5 | 2 | 469 | 4 | 41,232 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 332 | 4 | 36,627 | 5 |


wall: 852s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,603 | 92,149 | 31 | 09:04:42 | 09:05:13 |
| machine | 10 | 12,591 | 375,436 | 780 | 09:04:42 | 09:17:42 |
| judge | 3 | 3,747 | 263,247 | 22 | 09:04:42 | 09:05:05 |
| review | 3 | 33,648 | 3,832,778 | 131 | 09:04:42 | 09:06:54 |
| triage | 1 | 3,790 | 42,557 | 28 | 09:17:42 | 09:18:10 |
| capture | 1 | 332 | 36,627 | 5 | 09:18:10 | 09:18:15 |
| synthesize | 1 | 7,173 | 53,224 | 40 | 09:18:15 | 09:18:55 |

- **claude-opus-5-5**: 3 agent · 57 calls · out 33,648 · in 114 · cache_read 3,832,778 · cache_create 264,876
- **claude-sonnet-5-5**: 7 agent · 18 calls · out 19,645 · in 36 · cache_read 487,804 · cache_create 345,263
- **claude-haiku-5-5**: 10 agent · 20 calls · out 12,591 · in 40 · cache_read 375,436 · cache_create 423,100


### VH4 S4 vòng 2 (wf_b8011464-b62) — wf_b8011464-b62 (19 agent, 56,956 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:conventions | claude-opus-5-5 | 36 | 14,250 | 74 | 2,610,754 | 152 |
| review:measurement | claude-opus-5-5 | 13 | 9,942 | 26 | 867,419 | 98 |
| review:bugs | claude-opus-5-5 | 16 | 7,868 | 34 | 972,230 | 86 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,683 | 4 | 51,179 | 37 |
| triage | claude-sonnet-5-5 | 2 | 3,116 | 4 | 41,568 | 26 |
| judge:E6:operational-feasibility | claude-sonnet-5-5 | 3 | 2,137 | 6 | 83,891 | 20 |
| judge:E6:domain-correctness | claude-sonnet-5-5 | 3 | 2,015 | 6 | 85,655 | 25 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,711 | 4 | 41,277 | 8 |
| machine:node --test scripts/dead-man.test.mjs | claude-haiku-5-5 | 2 | 1,647 | 4 | 41,437 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,234 | 4 | 41,275 | 18 |
| judge:E6:spec-alignment | claude-sonnet-5-5 | 3 | 1,141 | 6 | 89,410 | 17 |
| machine:node --test pipeline/lib/ops-flow-down-s | claude-haiku-5-5 | 2 | 870 | 4 | 41,449 | 6 |
| machine:node --test scripts/dead-man-workflow.te | claude-haiku-5-5 | 2 | 857 | 4 | 41,441 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 652 | 4 | 41,272 | 273 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 651 | 4 | 3,494 | 337 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 649 | 4 | 41,489 | 80 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 597 | 4 | 41,272 | 130 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 530 | 4 | 41,273 | 4 |
| capture:provenance | claude-sonnet-5-5 | 2 | 406 | 4 | 36,502 | 9 |


wall: 842s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 10 | 9,398 | 375,679 | 771 | 09:53:45 | 10:06:35 |
| judge | 3 | 5,293 | 258,956 | 25 | 09:53:45 | 09:54:10 |
| review | 3 | 32,060 | 4,450,403 | 152 | 09:53:45 | 09:56:17 |
| triage | 1 | 3,116 | 41,568 | 26 | 10:06:35 | 10:07:01 |
| capture | 1 | 406 | 36,502 | 9 | 10:07:01 | 10:07:09 |
| synthesize | 1 | 6,683 | 51,179 | 37 | 10:07:09 | 10:07:47 |

- **claude-opus-5-5**: 3 agent · 65 calls · out 32,060 · in 134 · cache_read 4,450,403 · cache_create 268,562
- **claude-sonnet-5-5**: 6 agent · 15 calls · out 15,498 · in 30 · cache_read 388,205 · cache_create 290,620
- **claude-haiku-5-5**: 10 agent · 20 calls · out 9,398 · in 40 · cache_read 375,679 · cache_create 425,035


### VH4 S4 vòng 3 (wf_5f31b029-ecd) — wf_5f31b029-ecd (19 agent, 35,579 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:conventions | claude-opus-5-5 | 14 | 6,360 | 28 | 747,763 | 67 |
| synthesize:report | claude-sonnet-5-5 | 4 | 4,660 | 8 | 165,276 | 29 |
| review:bugs | claude-opus-5-5 | 9 | 4,349 | 20 | 483,292 | 51 |
| review:measurement | claude-opus-5-5 | 6 | 3,566 | 12 | 259,215 | 35 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,662 | 4 | 37,956 | 296 |
| machine:node --test scripts/dead-man.test.mjs | claude-haiku-5-5 | 2 | 1,692 | 4 | 41,430 | 14 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,685 | 4 | 41,625 | 8 |
| judge:E6:operational-feasibility | claude-sonnet-5-5 | 3 | 1,429 | 6 | 89,422 | 16 |
| judge:E6:domain-correctness | claude-sonnet-5-5 | 3 | 1,346 | 6 | 85,637 | 16 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,284 | 4 | 41,623 | 18 |
| triage | claude-sonnet-5-5 | 2 | 1,213 | 4 | 39,919 | 9 |
| judge:E6:spec-alignment | claude-sonnet-5-5 | 3 | 1,156 | 6 | 89,402 | 12 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,042 | 4 | 41,621 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 663 | 4 | 41,482 | 25 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 607 | 4 | 6,988 | 352 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 533 | 4 | 41,620 | 151 |
| machine:node --test scripts/dead-man-workflow.te | claude-haiku-5-5 | 2 | 513 | 4 | 41,434 | 5 |
| machine:node --test pipeline/lib/ops-flow-down-s | claude-haiku-5-5 | 2 | 491 | 4 | 41,442 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 328 | 4 | 36,850 | 4 |


wall: 873s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 10 | 11,172 | 377,221 | 831 | 10:13:12 | 10:27:04 |
| judge | 3 | 3,931 | 264,461 | 18 | 10:13:12 | 10:13:30 |
| review | 3 | 14,275 | 1,490,270 | 67 | 10:13:12 | 10:14:20 |
| triage | 1 | 1,213 | 39,919 | 9 | 10:27:04 | 10:27:13 |
| capture | 1 | 328 | 36,850 | 4 | 10:27:13 | 10:27:16 |
| synthesize | 1 | 4,660 | 165,276 | 29 | 10:27:16 | 10:27:45 |

- **claude-opus-5-5**: 3 agent · 29 calls · out 14,275 · in 60 · cache_read 1,490,270 · cache_create 212,768
- **claude-sonnet-5-5**: 6 agent · 17 calls · out 10,132 · in 34 · cache_read 506,506 · cache_create 289,087
- **claude-haiku-5-5**: 10 agent · 20 calls · out 11,172 · in 40 · cache_read 377,221 · cache_create 426,973


### VH4 S4 vòng 4 (wf_6709a347-366, M5) — wf_6709a347-366 (12 agent, 23,285 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-5 | 10 | 6,080 | 20 | 553,208 | 53 |
| review:measurement | claude-opus-5-5 | 6 | 4,819 | 14 | 246,477 | 48 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,935 | 4 | 41,483 | 8 |
| review:conventions | claude-opus-5-5 | 5 | 1,850 | 10 | 181,969 | 20 |
| triage | claude-sonnet-5-5 | 2 | 1,748 | 4 | 40,062 | 16 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,697 | 4 | 41,487 | 8 |
| review:bugs | claude-opus-5-5 | 6 | 1,594 | 12 | 232,852 | 18 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,210 | 4 | 41,485 | 19 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 737 | 4 | 6,988 | 316 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 639 | 4 | 3,494 | 332 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 568 | 4 | 41,482 | 127 |
| capture:provenance | claude-sonnet-5-5 | 2 | 408 | 4 | 36,712 | 8 |


wall: 887s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 6 | 6,786 | 176,419 | 810 | 01:50:51 | 02:04:21 |
| review | 3 | 8,263 | 661,298 | 49 | 01:50:51 | 01:51:40 |
| triage | 1 | 1,748 | 40,062 | 16 | 02:04:21 | 02:04:37 |
| capture | 1 | 408 | 36,712 | 8 | 02:04:37 | 02:04:45 |
| synthesize | 1 | 6,080 | 553,208 | 53 | 02:04:45 | 02:05:37 |

- **claude-sonnet-5-5**: 3 agent · 14 calls · out 8,236 · in 28 · cache_read 629,982 · cache_create 153,413
- **claude-opus-5-5**: 3 agent · 17 calls · out 8,263 · in 36 · cache_read 661,298 · cache_create 161,158
- **claude-haiku-5-5**: 6 agent · 12 calls · out 6,786 · in 24 · cache_read 176,419 · cache_create 308,264

