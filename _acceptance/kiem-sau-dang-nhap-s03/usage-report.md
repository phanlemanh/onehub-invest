### S4 round 2 — wf_001380a5-5a9 (20 agent, 120,228 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 31 | 30,157 | 62 | 1,991,692 | 2879 |
| review:bugs | claude-opus-5-6 | 13 | 19,800 | 26 | 1,877,983 | 196 |
| synthesize:report | claude-sonnet-5-6 | 4 | 13,875 | 8 | 216,017 | 78 |
| review:measurement | claude-opus-5-6 | 6 | 11,693 | 12 | 542,770 | 100 |
| ui:E10 | claude-sonnet-5-6 | 11 | 10,621 | 22 | 1,160,780 | 109 |
| review:conventions | claude-opus-5-6 | 7 | 9,374 | 14 | 572,971 | 88 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 5,270 | 18 | 367,909 | 1152 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 4,665 | 6 | 105,303 | 89 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 2,276 | 12 | 206,126 | 905 |
| triage | claude-sonnet-5-6 | 2 | 2,086 | 4 | 47,213 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,843 | 4 | 46,981 | 34 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,814 | 4 | 46,983 | 15 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,316 | 4 | 46,979 | 12 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,078 | 4 | 47,018 | 76 |
| chep-anh:ui | claude-haiku-5-5 | 2 | 1,019 | 4 | 42,493 | 5 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 799 | 4 | 47,090 | 65 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 742 | 4 | 47,010 | 38 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 723 | 4 | 7,072 | 371 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 691 | 4 | 7,072 | 537 |
| capture:provenance | claude-sonnet-5-6 | 2 | 386 | 4 | 42,367 | 4 |


wall: 6186s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 11 | 46,709 | 2,861,932 | 6084 | 03:32:59 | 05:14:23 |
| review | 3 | 40,867 | 2,993,724 | 197 | 03:32:59 | 03:36:16 |
| ui | 1 | 10,621 | 1,160,780 | 109 | 03:32:59 | 03:34:48 |
| baseline | 1 | 4,665 | 105,303 | 89 | 03:32:59 | 03:34:28 |
| chep-anh | 1 | 1,019 | 42,493 | 5 | 05:14:23 | 05:14:29 |
| triage | 1 | 2,086 | 47,213 | 13 | 05:14:29 | 05:14:42 |
| capture | 1 | 386 | 42,367 | 4 | 05:14:42 | 05:14:46 |
| synthesize | 1 | 13,875 | 216,017 | 78 | 05:14:46 | 05:16:05 |

- **claude-haiku-5-5**: 12 agent · 64 calls · out 47,728 · in 128 · cache_read 2,904,425 · cache_create 763,357
- **claude-opus-5-6**: 3 agent · 26 calls · out 40,867 · in 52 · cache_read 2,993,724 · cache_create 554,475
- **claude-sonnet-5-6**: 5 agent · 22 calls · out 31,633 · in 44 · cache_read 1,571,680 · cache_create 385,357

