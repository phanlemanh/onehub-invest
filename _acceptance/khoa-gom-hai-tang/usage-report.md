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

