### S4 round 1, lượt BLOCKED hạ tầng — wf_e48ad617-e6c (20 agent, 74,026 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 15 | 15,695 | 30 | 817,585 | 1376 |
| synthesize:report | claude-sonnet-5-6 | 3 | 7,931 | 6 | 123,381 | 46 |
| review:bugs | claude-opus-5-6 | 8 | 7,409 | 16 | 675,615 | 319 |
| review:measurement | claude-opus-5-6 | 6 | 7,101 | 12 | 400,923 | 67 |
| review:conventions | claude-opus-5-6 | 7 | 5,565 | 14 | 502,300 | 355 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 5,013 | 18 | 360,278 | 1158 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 4,905 | 6 | 105,487 | 44 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,873 | 4 | 46,800 | 278 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,790 | 10 | 155,273 | 719 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,753 | 4 | 7,072 | 543 |
| triage | claude-sonnet-5-6 | 2 | 2,449 | 4 | 46,179 | 17 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,681 | 4 | 46,803 | 37 |
| machine:bash _acceptance/bo-lich-s16-khoi-canh-b | claude-haiku-5-5 | 2 | 1,238 | 4 | 46,727 | 14 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,191 | 4 | 46,805 | 13 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,161 | 4 | 46,801 | 10 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,131 | 4 | 46,840 | 81 |
| machine:bash _acceptance/bo-lich-s16-khoi-canh-b | claude-haiku-5-5 | 2 | 1,059 | 4 | 46,728 | 8 |
| machine:bash _acceptance/bo-lich-s16-khoi-canh-b | claude-haiku-5-5 | 2 | 820 | 4 | 46,727 | 8 |
| machine:bash _acceptance/bo-lich-s16-khoi-canh-b | claude-haiku-5-5 | 2 | 750 | 4 | 46,730 | 7 |
| capture:provenance | claude-sonnet-5-6 | 2 | 511 | 4 | 41,925 | 5 |


wall: 4299s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 13 | 38,155 | 1,761,169 | 4231 | 01:02:18 | 02:12:49 |
| review | 3 | 20,075 | 1,578,838 | 355 | 01:02:18 | 01:08:13 |
| baseline | 1 | 4,905 | 105,487 | 44 | 01:02:18 | 01:03:03 |
| triage | 1 | 2,449 | 46,179 | 17 | 02:12:50 | 02:13:07 |
| capture | 1 | 511 | 41,925 | 5 | 02:13:07 | 02:13:12 |
| synthesize | 1 | 7,931 | 123,381 | 46 | 02:13:12 | 02:13:58 |

- **claude-haiku-5-5**: 13 agent · 49 calls · out 38,155 · in 98 · cache_read 1,761,169 · cache_create 738,079
- **claude-sonnet-5-6**: 4 agent · 10 calls · out 15,796 · in 20 · cache_read 316,972 · cache_create 230,627
- **claude-opus-5-6**: 3 agent · 21 calls · out 20,075 · in 42 · cache_read 1,578,838 · cache_create 345,182

