### S4 vòng 1 — 7873cb30 (M5 chấm-1) — wf_c339befc-d91 (25 agent, 91,226 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 12 | 11,196 | 24 | 894,988 | 107 |
| synthesize:report | claude-sonnet-5-5 | 2 | 10,921 | 4 | 58,862 | 60 |
| review:bugs | claude-opus-5-5 | 19 | 9,407 | 38 | 1,494,071 | 96 |
| judge:E14:spec-alignment | claude-sonnet-5-5 | 3 | 8,230 | 6 | 99,762 | 61 |
| judge:E14:domain-correctness | claude-sonnet-5-5 | 4 | 8,095 | 8 | 203,373 | 60 |
| review:conventions | claude-opus-5-5 | 16 | 7,577 | 32 | 1,146,783 | 76 |
| ui:E9 | claude-sonnet-5-5 | 14 | 6,124 | 28 | 1,079,212 | 161 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,717 | 6 | 94,481 | 44 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 7 | 4,393 | 14 | 224,386 | 729 |
| judge:E14:operational-feasibility | claude-sonnet-5-5 | 3 | 3,401 | 6 | 110,316 | 27 |
| triage | claude-sonnet-5-5 | 2 | 3,173 | 4 | 42,367 | 24 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,554 | 4 | 3,494 | 543 |
| machine:bash db/db-thu.sh oneinvest_suite_dapi - | claude-haiku-5-5 | 2 | 1,804 | 4 | 6,988 | 573 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,654 | 4 | 41,770 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,173 | 4 | 41,768 | 25 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 869 | 4 | 41,766 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 852 | 4 | 41,765 | 5 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 787 | 4 | 41,727 | 6 |
| machine:node scripts/data-api-docs-ten-nguon.mjs | claude-haiku-5-5 | 2 | 767 | 4 | 41,707 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 752 | 4 | 41,765 | 158 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 740 | 4 | 41,808 | 40 |
| machine:bash _acceptance/tai-lieu-data-api-tham- | claude-haiku-5-5 | 2 | 630 | 4 | 41,729 | 5 |
| refute:tham-chieu.ts | claude-sonnet-5-5 | 2 | 562 | 4 | 37,364 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 527 | 4 | 0 | 345 |
| capture:provenance | claude-sonnet-5-5 | 2 | 321 | 4 | 36,995 | 4 |


wall: 1952s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,717 | 94,481 | 44 | 23:23:00 | 23:23:44 |
| ui | 1 | 6,124 | 1,079,212 | 161 | 23:23:00 | 23:25:41 |
| machine | 13 | 17,502 | 610,673 | 1859 | 23:23:00 | 23:53:58 |
| judge | 3 | 19,726 | 413,451 | 63 | 23:23:00 | 23:24:03 |
| review | 3 | 28,180 | 3,535,842 | 108 | 23:23:00 | 23:24:48 |
| triage | 1 | 3,173 | 42,367 | 24 | 23:53:58 | 23:54:22 |
| refute | 1 | 562 | 37,364 | 6 | 23:54:22 | 23:54:28 |
| capture | 1 | 321 | 36,995 | 4 | 23:54:28 | 23:54:32 |
| synthesize | 1 | 10,921 | 58,862 | 60 | 23:54:32 | 23:55:32 |

- **claude-opus-5-5**: 3 agent · 47 calls · out 28,180 · in 94 · cache_read 3,535,842 · cache_create 292,231
- **claude-sonnet-5-5**: 9 agent · 35 calls · out 45,544 · in 70 · cache_read 1,762,732 · cache_create 640,976
- **claude-haiku-5-5**: 13 agent · 31 calls · out 17,502 · in 62 · cache_read 610,673 · cache_create 674,885

### S4 vòng 2 — 65497412 (M5 chấm-1) — wf_ddd35740-805 (25 agent, 99,958 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 23 | 10,858 | 46 | 1,831,745 | 235 |
| judge:E14:spec-alignment | claude-sonnet-5-5 | 3 | 10,738 | 6 | 110,957 | 78 |
| judge:E14:operational-feasibility | claude-sonnet-5-5 | 4 | 10,386 | 10 | 208,416 | 80 |
| review:measurement | claude-opus-5-5 | 13 | 10,211 | 28 | 973,796 | 108 |
| judge:E14:domain-correctness | claude-sonnet-5-5 | 3 | 9,147 | 6 | 107,198 | 66 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,045 | 4 | 57,454 | 50 |
| review:conventions | claude-opus-5-5 | 15 | 7,286 | 32 | 1,128,658 | 79 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 17 | 6,394 | 34 | 736,661 | 1858 |
| ui:E9 | claude-sonnet-5-5 | 10 | 5,600 | 20 | 757,624 | 161 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,739 | 6 | 94,521 | 38 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,512 | 4 | 3,494 | 487 |
| machine:bash db/db-thu.sh oneinvest_suite_dapi - | claude-haiku-5-5 | 2 | 1,689 | 4 | 3,494 | 444 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,688 | 4 | 42,008 | 7 |
| triage | claude-sonnet-5-5 | 2 | 1,663 | 4 | 41,344 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,097 | 4 | 42,006 | 18 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,027 | 4 | 42,003 | 6 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 881 | 4 | 42,004 | 5 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 848 | 4 | 42,046 | 38 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 758 | 4 | 41,737 | 8 |
| refute:tham-chieu.ts | claude-sonnet-5-5 | 3 | 686 | 6 | 80,669 | 8 |
| machine:node scripts/data-api-docs-ten-nguon.mjs | claude-haiku-5-5 | 2 | 670 | 4 | 41,717 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 612 | 4 | 3,494 | 541 |
| machine:bash _acceptance/tai-lieu-data-api-tham- | claude-haiku-5-5 | 2 | 571 | 4 | 41,739 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 536 | 4 | 42,003 | 135 |
| capture:provenance | claude-sonnet-5-5 | 2 | 316 | 4 | 37,233 | 4 |


wall: 3171s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,739 | 94,521 | 38 | 00:06:21 | 00:06:59 |
| machine | 13 | 19,283 | 1,124,406 | 3096 | 00:06:21 | 00:57:57 |
| ui | 1 | 5,600 | 757,624 | 161 | 00:06:21 | 00:09:02 |
| judge | 3 | 30,271 | 426,571 | 82 | 00:06:21 | 00:07:43 |
| review | 3 | 28,355 | 3,934,199 | 236 | 00:06:21 | 00:10:17 |
| triage | 1 | 1,663 | 41,344 | 13 | 00:57:57 | 00:58:11 |
| refute | 1 | 686 | 80,669 | 8 | 00:58:11 | 00:58:18 |
| capture | 1 | 316 | 37,233 | 4 | 00:58:18 | 00:58:22 |
| synthesize | 1 | 9,045 | 57,454 | 50 | 00:58:22 | 00:59:12 |

- **claude-opus-5-5**: 3 agent · 51 calls · out 28,355 · in 106 · cache_read 3,934,199 · cache_create 311,582
- **claude-sonnet-5-5**: 9 agent · 32 calls · out 52,320 · in 66 · cache_read 1,495,416 · cache_create 659,554
- **claude-haiku-5-5**: 13 agent · 41 calls · out 19,283 · in 82 · cache_read 1,124,406 · cache_create 682,858


### S4 vòng 3 — tại 584f11ba (M5 chấm-1) — wf_5e1d7ee2-3b1 (24 agent, 95,835 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 12 | 10,708 | 26 | 917,400 | 106 |
| review:bugs | claude-opus-5-5 | 18 | 10,156 | 38 | 1,461,453 | 104 |
| synthesize:report | claude-sonnet-5-5 | 2 | 10,151 | 4 | 62,856 | 59 |
| judge:E14:operational-feasibility | claude-sonnet-5-5 | 5 | 9,838 | 10 | 294,657 | 77 |
| review:conventions | claude-opus-5-5 | 19 | 9,058 | 40 | 1,488,082 | 96 |
| judge:E14:domain-correctness | claude-sonnet-5-5 | 6 | 8,115 | 12 | 355,198 | 63 |
| judge:E14:spec-alignment | claude-sonnet-5-5 | 7 | 6,106 | 14 | 482,089 | 52 |
| ui:E9 | claude-sonnet-5-5 | 12 | 5,250 | 24 | 910,010 | 148 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 16 | 5,144 | 32 | 648,716 | 1822 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,802 | 6 | 94,630 | 38 |
| triage | claude-sonnet-5-5 | 2 | 2,653 | 4 | 41,727 | 19 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,217 | 4 | 3,494 | 512 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,779 | 4 | 42,071 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,301 | 4 | 42,066 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,257 | 4 | 42,066 | 7 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,227 | 4 | 42,069 | 18 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,179 | 4 | 42,066 | 7 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,049 | 4 | 42,109 | 6 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 867 | 4 | 42,067 | 5 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 818 | 4 | 41,755 | 8 |
| machine:node scripts/data-api-docs-ten-nguon.mjs | claude-haiku-5-5 | 2 | 626 | 4 | 41,735 | 5 |
| machine:bash _acceptance/tai-lieu-data-api-tham- | claude-haiku-5-5 | 2 | 622 | 4 | 41,757 | 5 |
| machine:bash db/db-thu.sh oneinvest_suite_dapi - | claude-haiku-5-5 | 2 | 585 | 4 | 3,494 | 471 |
| capture:provenance | claude-sonnet-5-5 | 2 | 327 | 4 | 37,296 | 4 |


wall: 2474s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,802 | 94,630 | 38 | 02:35:15 | 02:35:53 |
| ui | 1 | 5,250 | 910,010 | 148 | 02:35:15 | 02:37:43 |
| machine | 13 | 18,671 | 1,075,465 | 2392 | 02:35:15 | 03:15:07 |
| judge | 3 | 24,059 | 1,131,944 | 79 | 02:35:15 | 02:36:34 |
| review | 3 | 29,922 | 3,866,935 | 108 | 02:35:15 | 02:37:03 |
| triage | 1 | 2,653 | 41,727 | 19 | 03:15:07 | 03:15:26 |
| capture | 1 | 327 | 37,296 | 4 | 03:15:26 | 03:15:30 |
| synthesize | 1 | 10,151 | 62,856 | 59 | 03:15:30 | 03:16:29 |

- **claude-opus-5-5**: 3 agent · 49 calls · out 29,922 · in 104 · cache_read 3,866,935 · cache_create 328,239
- **claude-sonnet-5-5**: 8 agent · 39 calls · out 47,242 · in 78 · cache_read 2,278,463 · cache_create 624,380
- **claude-haiku-5-5**: 13 agent · 40 calls · out 18,671 · in 80 · cache_read 1,075,465 · cache_create 636,334


### S4 vòng 4 — tại 888cc500 (M5 chấm-1) — wf_e930d16a-d2a (15 agent, 32,306 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-5 | 5 | 7,415 | 10 | 274,964 | 45 |
| review:bugs | claude-opus-5-5 | 8 | 4,666 | 16 | 371,321 | 46 |
| review:conventions | claude-opus-5-5 | 7 | 3,215 | 14 | 287,571 | 34 |
| review:measurement | claude-opus-5-5 | 6 | 3,208 | 12 | 227,298 | 33 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,992 | 4 | 41,774 | 141 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,840 | 4 | 3,494 | 400 |
| triage | claude-sonnet-5-5 | 2 | 1,702 | 4 | 40,766 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,118 | 4 | 41,777 | 17 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,112 | 4 | 6,988 | 540 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,016 | 4 | 41,774 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 847 | 4 | 41,817 | 38 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 647 | 4 | 41,775 | 4 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 579 | 4 | 41,779 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 534 | 4 | 3,494 | 535 |
| capture:provenance | claude-sonnet-5-5 | 2 | 415 | 4 | 37,004 | 5 |


wall: 1751s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 9 | 11,685 | 264,672 | 1687 | 07:33:24 | 08:01:31 |
| review | 3 | 11,089 | 886,190 | 47 | 07:33:24 | 07:34:11 |
| triage | 1 | 1,702 | 40,766 | 14 | 08:01:31 | 08:01:45 |
| capture | 1 | 415 | 37,004 | 5 | 08:01:45 | 08:01:50 |
| synthesize | 1 | 7,415 | 274,964 | 45 | 08:01:50 | 08:02:35 |

- **claude-sonnet-5-5**: 3 agent · 9 calls · out 9,532 · in 18 · cache_read 352,734 · cache_create 162,863
- **claude-opus-5-5**: 3 agent · 21 calls · out 11,089 · in 42 · cache_read 886,190 · cache_create 165,347
- **claude-haiku-5-5**: 9 agent · 18 calls · out 11,685 · in 36 · cache_read 264,672 · cache_create 471,764

