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

