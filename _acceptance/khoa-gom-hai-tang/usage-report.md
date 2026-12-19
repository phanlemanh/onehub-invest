### S4 vòng 1 (M5, BLOCKED) — wf_7fb3dc99-f1e (22 agent, 117,049 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 16 | 15,436 | 32 | 718,925 | 1416 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 33 | 13,860 | 66 | 1,577,298 | 3304 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 13 | 13,205 | 26 | 563,140 | 1121 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 11,352 | 20 | 446,273 | 786 |
| review:bugs | claude-opus-5-5 | 11 | 8,747 | 22 | 704,781 | 88 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,094 | 4 | 50,047 | 42 |
| review:measurement | claude-opus-5-5 | 11 | 7,620 | 22 | 733,557 | 73 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 7,150 | 12 | 215,253 | 370 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,488 | 6 | 136,324 | 77 |
| review:conventions | claude-opus-5-5 | 11 | 4,207 | 22 | 621,527 | 46 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 5 | 4,085 | 10 | 168,994 | 242 |
| triage | claude-sonnet-5-5 | 2 | 3,345 | 4 | 39,566 | 25 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 3,229 | 8 | 125,342 | 133 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,655 | 4 | 39,310 | 320 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 4 | 1,380 | 8 | 129,656 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,307 | 4 | 39,322 | 34 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,121 | 4 | 39,311 | 7 |
| refute:gt5-phan-khu.mjs | claude-sonnet-5-5 | 2 | 971 | 4 | 37,848 | 9 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 894 | 4 | 39,320 | 6 |
| refute:thuoc.sh | claude-sonnet-5-5 | 2 | 820 | 4 | 34,594 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 768 | 4 | 39,324 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 315 | 4 | 34,371 | 4 |


wall: 7829s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,488 | 136,324 | 77 | 17:14:43 | 17:16:00 |
| machine | 12 | 75,062 | 4,011,812 | 7744 | 17:14:43 | 19:23:47 |
| review | 3 | 20,574 | 2,059,865 | 88 | 17:14:43 | 17:16:11 |
| triage | 1 | 3,345 | 39,566 | 25 | 19:23:47 | 19:24:11 |
| refute | 3 | 3,171 | 202,098 | 14 | 19:24:11 | 19:24:26 |
| capture | 1 | 315 | 34,371 | 4 | 19:24:26 | 19:24:29 |
| synthesize | 1 | 8,094 | 50,047 | 42 | 19:24:29 | 19:25:12 |

- **claude-haiku-5-5**: 12 agent · 97 calls · out 75,062 · in 194 · cache_read 4,011,812 · cache_create 530,289
- **claude-opus-5-5**: 3 agent · 33 calls · out 20,574 · in 66 · cache_read 2,059,865 · cache_create 160,295
- **claude-sonnet-5-5**: 7 agent · 17 calls · out 21,413 · in 34 · cache_read 462,406 · cache_create 278,096

### Vòng 2 — S4 trên M5 (wf_bc8d25d7-f62) — wf_bc8d25d7-f62 (18 agent, 88,284 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 16 | 15,351 | 32 | 719,988 | 1369 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 11 | 10,595 | 22 | 456,004 | 904 |
| review:conventions | claude-opus-5-5 | 21 | 8,811 | 42 | 1,782,261 | 96 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 8 | 8,718 | 16 | 306,690 | 557 |
| review:measurement | claude-opus-5-5 | 9 | 8,251 | 18 | 625,876 | 82 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,700 | 4 | 48,423 | 36 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 6,207 | 10 | 170,057 | 282 |
| review:bugs | claude-opus-5-5 | 9 | 5,629 | 20 | 511,203 | 60 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 6 | 5,078 | 12 | 213,961 | 317 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 3,285 | 8 | 126,053 | 138 |
| triage | claude-sonnet-5-5 | 2 | 2,425 | 4 | 39,624 | 18 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 3 | 2,276 | 6 | 79,559 | 11 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,305 | 4 | 39,509 | 26 |
| refute:mau-giu-rieng.mjs | claude-sonnet-5-5 | 3 | 1,142 | 6 | 94,639 | 10 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 893 | 4 | 39,507 | 6 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 738 | 4 | 39,511 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 459 | 4 | 39,497 | 282 |
| capture:provenance | claude-sonnet-5-5 | 2 | 421 | 4 | 34,738 | 4 |


wall: 3965s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 11 | 54,905 | 2,230,336 | 3897 | 01:49:46 | 02:54:44 |
| review | 3 | 22,691 | 2,919,340 | 96 | 01:49:46 | 01:51:23 |
| triage | 1 | 2,425 | 39,624 | 18 | 02:54:44 | 02:55:02 |
| refute | 1 | 1,142 | 94,639 | 10 | 02:55:02 | 02:55:12 |
| capture | 1 | 421 | 34,738 | 4 | 02:55:12 | 02:55:16 |
| synthesize | 1 | 6,700 | 48,423 | 36 | 02:55:16 | 02:55:52 |

- **claude-haiku-5-5**: 11 agent · 61 calls · out 54,905 · in 122 · cache_read 2,230,336 · cache_create 469,422
- **claude-opus-5-5**: 3 agent · 39 calls · out 22,691 · in 80 · cache_read 2,919,340 · cache_create 333,044
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 10,688 · in 18 · cache_read 217,424 · cache_create 205,633

### S4 round 3 — wf_a6acb0d3-d6a (24 agent, 195,478 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 46 | 45,899 | 92 | 3,246,272 | 4383 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 38 | 37,914 | 76 | 2,405,014 | 3607 |
| review:bugs | claude-opus-5-5 | 29 | 19,495 | 60 | 5,127,696 | 197 |
| review:measurement | claude-opus-5-5 | 13 | 11,950 | 26 | 1,601,617 | 113 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 9 | 9,544 | 18 | 388,456 | 700 |
| synthesize:report | claude-sonnet-5-5 | 4 | 9,374 | 8 | 197,394 | 57 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 9,202 | 18 | 385,396 | 743 |
| review:conventions | claude-opus-5-5 | 14 | 8,900 | 28 | 1,669,309 | 88 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 9 | 8,888 | 18 | 383,972 | 679 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,163 | 6 | 108,135 | 138 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 4,540 | 10 | 182,515 | 256 |
| triage | claude-sonnet-5-5 | 2 | 4,311 | 4 | 42,904 | 31 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,660 | 4 | 7,054 | 350 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 3 | 2,196 | 6 | 88,672 | 65 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 3 | 2,068 | 6 | 88,681 | 11 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 3 | 1,996 | 6 | 88,606 | 64 |
| refute:phan-khu.json | claude-sonnet-5-5 | 4 | 1,570 | 8 | 124,829 | 16 |
| refute:gt5-db.mjs | claude-sonnet-5-5 | 5 | 1,330 | 10 | 178,397 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,241 | 4 | 41,516 | 27 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,206 | 4 | 76,650 | 10 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 943 | 4 | 41,514 | 7 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 891 | 4 | 41,518 | 7 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 881 | 4 | 41,556 | 50 |
| capture:provenance | claude-sonnet-5-5 | 2 | 316 | 4 | 36,708 | 5 |


wall: 6634s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,163 | 108,135 | 138 | 22:42:57 | 22:45:15 |
| machine | 15 | 130,069 | 7,507,392 | 6524 | 22:42:57 | 00:31:41 |
| review | 3 | 40,345 | 8,398,622 | 197 | 22:42:57 | 22:46:14 |
| triage | 1 | 4,311 | 42,904 | 31 | 00:31:41 | 00:32:12 |
| refute | 2 | 2,900 | 303,226 | 18 | 00:32:12 | 00:32:30 |
| capture | 1 | 316 | 36,708 | 5 | 00:32:30 | 00:32:34 |
| synthesize | 1 | 9,374 | 197,394 | 57 | 00:32:35 | 00:33:31 |

- **claude-haiku-5-5**: 15 agent · 137 calls · out 130,069 · in 274 · cache_read 7,507,392 · cache_create 754,896
- **claude-opus-5-5**: 3 agent · 56 calls · out 40,345 · in 114 · cache_read 8,398,622 · cache_create 538,020
- **claude-sonnet-5-5**: 6 agent · 20 calls · out 25,064 · in 40 · cache_read 688,367 · cache_create 311,374

### S4 vòng 4 — wf_01e0a77e-a31 (27 agent, 239,469 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 47 | 49,747 | 94 | 3,369,356 | 4534 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 37 | 39,077 | 74 | 2,353,899 | 3617 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 29 | 28,279 | 58 | 1,647,309 | 2464 |
| review:bugs | claude-opus-5-5 | 21 | 17,492 | 44 | 2,199,926 | 170 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 14 | 13,477 | 28 | 659,652 | 1077 |
| review:measurement | claude-opus-5-5 | 14 | 13,229 | 30 | 1,575,172 | 124 |
| review:conventions | claude-opus-5-5 | 21 | 12,264 | 42 | 1,720,411 | 122 |
| synthesize:report | claude-sonnet-5-5 | 2 | 12,211 | 4 | 58,033 | 65 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 10 | 10,606 | 20 | 437,441 | 814 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 10,451 | 20 | 434,399 | 769 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 10 | 9,155 | 20 | 435,354 | 772 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 4,275 | 10 | 181,239 | 261 |
| triage | claude-sonnet-5-5 | 2 | 4,195 | 4 | 45,426 | 30 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 4 | 2,330 | 8 | 135,081 | 13 |
| refute:duong-noi.sh | claude-sonnet-5-5 | 5 | 1,380 | 10 | 173,976 | 16 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,368 | 4 | 41,823 | 9 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 2 | 1,241 | 4 | 40,618 | 12 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,192 | 4 | 41,854 | 22 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,073 | 4 | 41,894 | 51 |
| refute:gt5-quet-ten.test.mjs | claude-sonnet-5-5 | 3 | 1,035 | 6 | 83,542 | 11 |
| refute:ham-gom.sh | claude-sonnet-5-5 | 3 | 957 | 6 | 84,649 | 11 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 895 | 4 | 41,852 | 6 |
| refute:ham-gom.sh | claude-sonnet-5-5 | 3 | 869 | 6 | 80,436 | 10 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 2 | 861 | 4 | 40,798 | 10 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 823 | 4 | 41,856 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 671 | 4 | 7,054 | 370 |
| capture:provenance | claude-sonnet-5-5 | 2 | 316 | 4 | 37,046 | 5 |


wall: 6952s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 15 | 173,419 | 9,870,063 | 6834 | 00:56:06 | 02:50:00 |
| review | 3 | 42,985 | 5,495,509 | 171 | 00:56:06 | 00:58:57 |
| triage | 1 | 4,195 | 45,426 | 30 | 02:50:01 | 02:50:30 |
| refute | 6 | 6,343 | 504,019 | 18 | 02:50:30 | 02:50:48 |
| capture | 1 | 316 | 37,046 | 5 | 02:50:48 | 02:50:53 |
| synthesize | 1 | 12,211 | 58,033 | 65 | 02:50:54 | 02:51:58 |

- **claude-haiku-5-5**: 15 agent · 178 calls · out 173,419 · in 356 · cache_read 9,870,063 · cache_create 843,235
- **claude-opus-5-5**: 3 agent · 56 calls · out 42,985 · in 116 · cache_read 5,495,509 · cache_create 423,538
- **claude-sonnet-5-5**: 9 agent · 24 calls · out 23,065 · in 48 · cache_read 644,524 · cache_create 417,585

### S4 vòng 5 — wf_5c9b1bd9-5c7 (23 agent, 288,960 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 50 | 51,860 | 100 | 3,616,655 | 4840 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 47 | 48,432 | 94 | 3,290,424 | 4558 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 30 | 29,632 | 60 | 1,727,351 | 2699 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 24 | 23,803 | 48 | 1,280,106 | 2113 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 23 | 22,516 | 46 | 1,233,631 | 2140 |
| review:bugs | claude-opus-5-5 | 18 | 16,708 | 38 | 1,646,034 | 165 |
| review:measurement | claude-opus-5-5 | 18 | 14,160 | 36 | 1,826,036 | 133 |
| review:conventions | claude-opus-5-5 | 28 | 13,874 | 58 | 2,488,992 | 147 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 10 | 11,827 | 20 | 447,064 | 824 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 11 | 11,233 | 22 | 496,365 | 876 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 11 | 10,485 | 22 | 492,153 | 849 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,453 | 4 | 55,340 | 44 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,172 | 6 | 104,415 | 237 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 5,536 | 10 | 181,091 | 252 |
| triage | claude-sonnet-5-5 | 2 | 3,892 | 4 | 43,491 | 28 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 4 | 1,666 | 8 | 124,340 | 15 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,360 | 4 | 41,846 | 8 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,242 | 4 | 41,807 | 16 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,201 | 4 | 41,844 | 20 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 988 | 4 | 41,842 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 852 | 4 | 41,884 | 52 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 737 | 4 | 3,527 | 356 |
| capture:provenance | claude-sonnet-5-5 | 2 | 331 | 4 | 37,036 | 5 |


wall: 7328s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,172 | 104,415 | 237 | 03:27:14 | 03:31:11 |
| machine | 15 | 221,704 | 12,977,590 | 7235 | 03:27:14 | 05:27:49 |
| review | 3 | 44,742 | 5,961,062 | 167 | 03:27:14 | 03:30:01 |
| triage | 1 | 3,892 | 43,491 | 28 | 05:27:50 | 05:28:18 |
| refute | 1 | 1,666 | 124,340 | 15 | 05:28:18 | 05:28:33 |
| capture | 1 | 331 | 37,036 | 5 | 05:28:33 | 05:28:38 |
| synthesize | 1 | 8,453 | 55,340 | 44 | 05:28:39 | 05:29:22 |

- **claude-haiku-5-5**: 15 agent · 223 calls · out 221,704 · in 446 · cache_read 12,977,590 · cache_create 898,143
- **claude-opus-5-5**: 3 agent · 64 calls · out 44,742 · in 132 · cache_read 5,961,062 · cache_create 423,885
- **claude-sonnet-5-5**: 5 agent · 13 calls · out 22,514 · in 26 · cache_read 364,622 · cache_create 264,152

### S4 vòng 6 — wf_25375658-40c (27 agent, 302,271 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 51 | 47,162 | 102 | 3,627,517 | 4653 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 44 | 44,542 | 88 | 2,977,955 | 4406 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 29 | 29,857 | 58 | 1,665,674 | 2762 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 23 | 24,714 | 46 | 1,267,127 | 2199 |
| review:bugs | claude-opus-5-5 | 30 | 24,256 | 60 | 3,240,795 | 244 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 23 | 24,078 | 46 | 1,236,479 | 2184 |
| review:measurement | claude-opus-5-5 | 21 | 19,724 | 42 | 2,215,314 | 192 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 11 | 11,577 | 22 | 500,533 | 879 |
| review:conventions | claude-opus-5-5 | 21 | 11,148 | 44 | 1,889,386 | 120 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 10 | 10,817 | 20 | 446,565 | 817 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 11 | 10,448 | 22 | 498,931 | 857 |
| synthesize:report | claude-sonnet-5-5 | 2 | 10,183 | 4 | 56,572 | 53 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,800 | 6 | 107,388 | 224 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 6,616 | 10 | 185,939 | 272 |
| triage | claude-sonnet-5-5 | 2 | 3,523 | 4 | 43,913 | 26 |
| machine:node _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 3 | 2,847 | 6 | 90,150 | 15 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 5 | 1,918 | 10 | 179,915 | 18 |
| refute:evals.yaml | claude-sonnet-5-5 | 4 | 1,577 | 8 | 131,309 | 15 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,270 | 4 | 42,415 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,257 | 4 | 42,413 | 21 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 4 | 1,203 | 8 | 131,540 | 12 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,117 | 4 | 42,448 | 14 |
| refute:gom-tin-hai-tang.test.mjs | claude-sonnet-5-5 | 3 | 1,107 | 6 | 84,093 | 12 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 909 | 4 | 42,411 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 710 | 4 | 42,453 | 51 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 593 | 4 | 7,054 | 354 |
| capture:provenance | claude-sonnet-5-5 | 2 | 318 | 4 | 37,605 | 5 |


wall: 7168s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,800 | 107,388 | 224 | 08:14:11 | 08:17:56 |
| machine | 16 | 218,514 | 12,716,064 | 7063 | 08:14:11 | 10:11:55 |
| review | 3 | 55,128 | 7,345,495 | 246 | 08:14:11 | 08:18:17 |
| triage | 1 | 3,523 | 43,913 | 26 | 10:11:55 | 10:12:22 |
| refute | 4 | 5,805 | 526,857 | 20 | 10:12:22 | 10:12:41 |
| capture | 1 | 318 | 37,605 | 5 | 10:12:41 | 10:12:46 |
| synthesize | 1 | 10,183 | 56,572 | 53 | 10:12:47 | 10:13:40 |

- **claude-haiku-5-5**: 16 agent · 222 calls · out 218,514 · in 444 · cache_read 12,716,064 · cache_create 940,046
- **claude-opus-5-5**: 3 agent · 72 calls · out 55,128 · in 146 · cache_read 7,345,495 · cache_create 451,976
- **claude-sonnet-5-5**: 8 agent · 25 calls · out 28,629 · in 50 · cache_read 772,335 · cache_create 404,527

### S4 vòng 7 — wf_f0e2378b-434 (26 agent, 275,129 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 42 | 42,519 | 84 | 2,838,469 | 4153 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 41 | 40,215 | 82 | 2,656,380 | 3993 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 26 | 25,462 | 52 | 1,415,105 | 2493 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 22 | 22,687 | 44 | 1,154,758 | 2027 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 22 | 20,360 | 44 | 1,162,657 | 2027 |
| review:measurement | claude-opus-5-5 | 14 | 18,493 | 30 | 1,379,354 | 171 |
| review:bugs | claude-opus-5-5 | 21 | 17,504 | 44 | 2,230,952 | 176 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 10 | 11,080 | 20 | 438,945 | 793 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 12 | 10,708 | 24 | 556,825 | 851 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 10 | 10,704 | 20 | 440,774 | 800 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 11 | 10,691 | 22 | 487,330 | 816 |
| review:conventions | claude-opus-5-5 | 19 | 9,005 | 40 | 1,447,844 | 97 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,794 | 6 | 106,331 | 201 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,976 | 4 | 53,860 | 42 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 6,158 | 10 | 182,318 | 254 |
| triage | claude-sonnet-5-5 | 2 | 3,103 | 4 | 42,179 | 23 |
| refute:chay-thu.sh | claude-sonnet-5-5 | 4 | 1,358 | 8 | 133,998 | 14 |
| machine:bash _acceptance/khoa-gom-hai-tang/probe | claude-haiku-5-5 | 2 | 1,352 | 4 | 41,904 | 16 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,328 | 4 | 41,824 | 19 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,022 | 4 | 41,822 | 6 |
| refute:duong-noi.sh | claude-sonnet-5-5 | 3 | 998 | 6 | 83,586 | 11 |
| refute:gt5-db.mjs | claude-sonnet-5-5 | 3 | 908 | 6 | 83,220 | 10 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 881 | 4 | 41,864 | 46 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 875 | 4 | 41,826 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 615 | 4 | 3,527 | 337 |
| capture:provenance | claude-sonnet-5-5 | 2 | 333 | 4 | 37,016 | 5 |


wall: 6525s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,794 | 106,331 | 201 | 01:04:48 | 01:08:08 |
| machine | 16 | 206,657 | 11,546,328 | 6438 | 01:04:48 | 02:52:06 |
| review | 3 | 45,002 | 5,058,150 | 177 | 01:04:48 | 01:07:45 |
| triage | 1 | 3,103 | 42,179 | 23 | 02:52:06 | 02:52:29 |
| refute | 3 | 3,264 | 300,804 | 16 | 02:52:30 | 02:52:45 |
| capture | 1 | 333 | 37,016 | 5 | 02:52:46 | 02:52:50 |
| synthesize | 1 | 7,976 | 53,860 | 42 | 02:52:51 | 02:53:32 |

- **claude-haiku-5-5**: 16 agent · 213 calls · out 206,657 · in 426 · cache_read 11,546,328 · cache_create 928,660
- **claude-opus-5-5**: 3 agent · 54 calls · out 45,002 · in 114 · cache_read 5,058,150 · cache_create 445,349
- **claude-sonnet-5-5**: 7 agent · 19 calls · out 23,470 · in 38 · cache_read 540,190 · cache_create 361,463

### S4 round 8 — wf_51b420ae-92e (18 agent, 102,906 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 35 | 36,904 | 70 | 2,213,581 | 3507 |
| machine:GT5_NGUON=oneinvest_may_thu bash _accept | claude-haiku-5-5 | 22 | 23,399 | 44 | 1,156,711 | 2128 |
| synthesize:report | claude-sonnet-5-5 | 3 | 7,906 | 6 | 129,504 | 46 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 16 | 7,531 | 32 | 655,208 | 1851 |
| review:measurement | claude-opus-5-5 | 7 | 4,409 | 14 | 313,309 | 45 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 3,511 | 6 | 91,290 | 28 |
| review:conventions | claude-opus-5-5 | 6 | 3,366 | 12 | 253,568 | 35 |
| review:bugs | claude-opus-5-5 | 6 | 2,989 | 12 | 267,101 | 33 |
| triage | claude-sonnet-5-5 | 2 | 2,725 | 4 | 41,886 | 20 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 2,443 | 8 | 94,028 | 667 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,073 | 10 | 137,392 | 850 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,245 | 4 | 41,930 | 28 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,209 | 4 | 41,928 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,075 | 4 | 41,932 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 595 | 4 | 7,072 | 597 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 578 | 4 | 3,536 | 361 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 551 | 4 | 41,970 | 57 |
| capture:provenance | claude-sonnet-5-5 | 2 | 397 | 4 | 37,113 | 6 |


wall: 4506s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 10,764 | 833,978 | 46 | 13:04:24 | 13:05:10 |
| machine | 11 | 77,603 | 4,435,288 | 4432 | 13:04:25 | 14:18:16 |
| baseline | 1 | 3,511 | 91,290 | 28 | 13:04:25 | 13:04:53 |
| triage | 1 | 2,725 | 41,886 | 20 | 14:18:18 | 14:18:38 |
| capture | 1 | 397 | 37,113 | 6 | 14:18:38 | 14:18:43 |
| synthesize | 1 | 7,906 | 129,504 | 46 | 14:18:44 | 14:19:30 |

- **claude-haiku-5-5**: 11 agent · 94 calls · out 77,603 · in 188 · cache_read 4,435,288 · cache_create 701,245
- **claude-sonnet-5-5**: 4 agent · 10 calls · out 14,539 · in 20 · cache_read 299,793 · cache_create 214,271
- **claude-opus-5-5**: 3 agent · 19 calls · out 10,764 · in 38 · cache_read 833,978 · cache_create 193,828

