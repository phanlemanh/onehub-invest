### S4 round 1 — wf_8dd17eb6-5d8 (23 agent, 96,648 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 41 | 40,297 | 82 | 2,904,228 | 3772 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,084 | 4 | 51,717 | 42 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,907 | 6 | 96,323 | 69 |
| review:bugs | claude-opus-5-5 | 12 | 5,835 | 28 | 708,770 | 63 |
| review:measurement | claude-opus-5-5 | 6 | 3,584 | 12 | 266,819 | 38 |
| review:conventions | claude-opus-5-5 | 6 | 3,440 | 12 | 276,244 | 36 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,999 | 4 | 38,649 | 138 |
| machine:bash db/db-thu.sh oneinvest_suite_on19s | claude-haiku-5-5 | 3 | 2,809 | 6 | 81,462 | 41 |
| machine:bash db/db-thu.sh oneinvest_suite_on19m | claude-haiku-5-5 | 3 | 2,723 | 6 | 81,455 | 71 |
| machine:bash db/db-thu.sh oneinvest_suite_on19p | claude-haiku-5-5 | 3 | 2,667 | 6 | 81,351 | 61 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,526 | 4 | 6,762 | 534 |
| triage | claude-sonnet-5-5 | 2 | 2,185 | 4 | 38,044 | 17 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,011 | 4 | 38,650 | 9 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 1,774 | 4 | 38,640 | 303 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,381 | 4 | 38,649 | 282 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,233 | 4 | 38,652 | 25 |
| machine:bash db/db-thu.sh oneinvest_suite_on19a | claude-haiku-5-5 | 2 | 1,151 | 4 | 38,678 | 32 |
| machine:cd app && node --import tsx --test tests | claude-haiku-5-5 | 2 | 1,012 | 4 | 38,626 | 12 |
| machine:bash db/db-thu.sh oneinvest_suite_on19 - | claude-haiku-5-5 | 2 | 943 | 4 | 38,679 | 18 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 713 | 4 | 38,654 | 5 |
| machine:cd app && node --import tsx --test tests | claude-haiku-5-5 | 2 | 521 | 4 | 38,630 | 49 |
| machine:node _acceptance/so-nhom-tieu-de-mo-ta/p | claude-haiku-5-5 | 2 | 433 | 4 | 38,646 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 420 | 4 | 33,991 | 6 |


wall: 5133s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 7,907 | 96,323 | 69 | 05:42:38 | 05:43:47 |
| machine | 16 | 65,193 | 3,580,411 | 5067 | 05:42:38 | 07:07:05 |
| review | 3 | 12,859 | 1,251,833 | 64 | 05:42:38 | 05:43:43 |
| triage | 1 | 2,185 | 38,044 | 17 | 07:07:05 | 07:07:23 |
| capture | 1 | 420 | 33,991 | 6 | 07:07:23 | 07:07:28 |
| synthesize | 1 | 8,084 | 51,717 | 42 | 07:07:28 | 07:08:11 |

- **claude-haiku-5-5**: 16 agent · 74 calls · out 65,193 · in 148 · cache_read 3,580,411 · cache_create 684,417
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 18,596 · in 18 · cache_read 220,075 · cache_create 199,077
- **claude-opus-5-5**: 3 agent · 24 calls · out 12,859 · in 52 · cache_read 1,251,833 · cache_create 264,431

