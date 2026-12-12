### S4 vòng 1 — 9726fab3 (M5 chấm-1) — wf_5be93bce-afa (26 agent, 89,795 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 19 | 13,083 | 40 | 1,525,066 | 133 |
| synthesize:report | claude-sonnet-5-5 | 2 | 12,416 | 4 | 58,718 | 69 |
| review:measurement | claude-opus-5-5 | 15 | 11,261 | 30 | 1,050,078 | 112 |
| review:conventions | claude-opus-5-5 | 14 | 9,543 | 28 | 921,654 | 93 |
| ui:E4 | claude-sonnet-5-5 | 14 | 6,746 | 28 | 1,079,950 | 193 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,660 | 6 | 93,991 | 38 |
| triage | claude-sonnet-5-5 | 2 | 3,385 | 4 | 42,926 | 25 |
| judge:E12:spec-alignment | claude-sonnet-5-5 | 3 | 2,827 | 8 | 107,029 | 23 |
| judge:E12:operational-feasibility | claude-sonnet-5-5 | 3 | 2,759 | 8 | 107,033 | 22 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,733 | 4 | 3,494 | 324 |
| refute:docs.test.ts | claude-sonnet-5-5 | 9 | 2,665 | 18 | 351,144 | 29 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,462 | 4 | 3,494 | 550 |
| judge:E12:domain-correctness | claude-sonnet-5-5 | 2 | 1,928 | 4 | 37,928 | 20 |
| machine:bash db/db-thu.sh oneinvest_suite_dapi - | claude-haiku-5-5 | 2 | 1,861 | 4 | 6,988 | 590 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,314 | 4 | 41,409 | 26 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 1,289 | 4 | 41,548 | 8 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,170 | 4 | 41,458 | 39 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,152 | 4 | 41,416 | 7 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,099 | 4 | 3,494 | 582 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,045 | 4 | 41,415 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,002 | 4 | 41,420 | 7 |
| refute:docs.test.ts | claude-sonnet-5-5 | 4 | 915 | 8 | 121,200 | 11 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 771 | 4 | 41,415 | 137 |
| machine:bash scripts/data-api-docs-bat-dau-nhanh | claude-haiku-5-5 | 2 | 742 | 4 | 41,540 | 83 |
| machine:node scripts/data-api-docs-ten-nguon.mjs | claude-haiku-5-5 | 2 | 637 | 4 | 41,535 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 330 | 4 | 36,656 | 5 |


wall: 1811s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,660 | 93,991 | 38 | 05:49:02 | 05:49:39 |
| ui | 1 | 6,746 | 1,079,950 | 193 | 05:49:02 | 05:52:15 |
| machine | 13 | 17,277 | 390,626 | 1682 | 05:49:02 | 06:17:04 |
| judge | 3 | 7,514 | 251,990 | 24 | 05:49:02 | 05:49:26 |
| review | 3 | 33,887 | 3,496,798 | 134 | 05:49:02 | 05:51:16 |
| triage | 1 | 3,385 | 42,926 | 25 | 06:17:04 | 06:17:28 |
| refute | 2 | 3,580 | 472,344 | 31 | 06:17:28 | 06:17:59 |
| capture | 1 | 330 | 36,656 | 5 | 06:17:59 | 06:18:04 |
| synthesize | 1 | 12,416 | 58,718 | 69 | 06:18:04 | 06:19:13 |

- **claude-opus-5-5**: 3 agent · 48 calls · out 33,887 · in 98 · cache_read 3,496,798 · cache_create 286,588
- **claude-sonnet-5-5**: 10 agent · 44 calls · out 38,631 · in 92 · cache_read 2,036,575 · cache_create 587,975
- **claude-haiku-5-5**: 13 agent · 26 calls · out 17,277 · in 52 · cache_read 390,626 · cache_create 663,406

### S4 vòng 2 — 453ed0f3 (M5 chấm-1) — wf_36b094fc-d9a (24 agent, 78,058 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 11 | 9,653 | 24 | 731,426 | 93 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,409 | 4 | 56,625 | 52 |
| review:conventions | claude-opus-5-5 | 11 | 8,603 | 22 | 656,321 | 83 |
| ui:E4 | claude-sonnet-5-5 | 14 | 8,569 | 28 | 1,084,833 | 186 |
| review:measurement | claude-opus-5-5 | 7 | 7,547 | 14 | 344,241 | 74 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,663 | 6 | 93,808 | 36 |
| triage | claude-sonnet-5-5 | 2 | 3,095 | 4 | 41,988 | 23 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,047 | 4 | 41,761 | 143 |
| judge:E12:operational-feasibility | claude-sonnet-5-5 | 3 | 2,767 | 8 | 112,176 | 22 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,717 | 4 | 37,952 | 309 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,553 | 4 | 3,494 | 545 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,417 | 4 | 6,988 | 499 |
| judge:E12:spec-alignment | claude-sonnet-5-5 | 2 | 2,065 | 4 | 41,588 | 17 |
| judge:E12:domain-correctness | claude-sonnet-5-5 | 2 | 1,940 | 4 | 37,829 | 15 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,701 | 4 | 41,766 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,192 | 4 | 41,764 | 19 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 3 | 1,138 | 6 | 84,206 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,026 | 4 | 41,761 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 922 | 4 | 41,804 | 38 |
| machine:node scripts/data-api-docs-ten-nguon.mjs | claude-haiku-5-5 | 2 | 863 | 4 | 41,436 | 6 |
| machine:bash scripts/data-api-docs-bat-dau-nhanh | claude-haiku-5-5 | 2 | 689 | 4 | 41,441 | 15 |
| machine:bash db/db-thu.sh oneinvest_suite_dapi - | claude-haiku-5-5 | 2 | 659 | 4 | 6,988 | 512 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 503 | 4 | 41,449 | 8 |
| capture:provenance | claude-sonnet-5-5 | 2 | 320 | 4 | 36,991 | 4 |


wall: 1653s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,663 | 93,808 | 36 | 09:54:14 | 09:54:50 |
| ui | 1 | 8,569 | 1,084,833 | 186 | 09:54:14 | 09:57:19 |
| machine | 13 | 19,427 | 472,810 | 1574 | 09:54:14 | 10:20:28 |
| judge | 3 | 6,772 | 191,593 | 24 | 09:54:14 | 09:54:37 |
| review | 3 | 25,803 | 1,731,988 | 94 | 09:54:14 | 09:55:48 |
| triage | 1 | 3,095 | 41,988 | 23 | 10:20:28 | 10:20:51 |
| capture | 1 | 320 | 36,991 | 4 | 10:20:51 | 10:20:55 |
| synthesize | 1 | 9,409 | 56,625 | 52 | 10:20:55 | 10:21:47 |

- **claude-opus-5-5**: 3 agent · 29 calls · out 25,803 · in 60 · cache_read 1,731,988 · cache_create 262,581
- **claude-sonnet-5-5**: 8 agent · 30 calls · out 32,828 · in 62 · cache_read 1,505,838 · cache_create 512,905
- **claude-haiku-5-5**: 13 agent · 27 calls · out 19,427 · in 54 · cache_read 472,810 · cache_create 628,274

