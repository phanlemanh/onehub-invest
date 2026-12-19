### PB27 S4 vòng 1 (M5, chấm-1, wf_ce6fecc6-795) — wf_ce6fecc6-795 (21 agent, 66,735 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 8 | 8,963 | 16 | 330,389 | 575 |
| machine:bash db/db-thu.sh oneinvest_suite_pb27 - | claude-haiku-5-5 | 7 | 8,044 | 14 | 282,954 | 496 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,950 | 4 | 53,525 | 38 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,439 | 6 | 102,445 | 237 |
| review:conventions | claude-opus-5-5 | 10 | 6,067 | 20 | 565,453 | 59 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 5,538 | 8 | 134,332 | 143 |
| review:measurement | claude-opus-5-5 | 4 | 5,297 | 10 | 152,973 | 52 |
| review:bugs | claude-opus-5-5 | 10 | 5,053 | 22 | 542,835 | 51 |
| triage | claude-sonnet-5-5 | 2 | 2,557 | 4 | 41,478 | 20 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,533 | 6 | 88,355 | 12 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,315 | 4 | 41,545 | 24 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,096 | 4 | 3,494 | 486 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,047 | 4 | 41,547 | 7 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 938 | 4 | 41,414 | 6 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 937 | 4 | 41,543 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 902 | 4 | 41,585 | 39 |
| triage | claude-sonnet-5-5 | 2 | 882 | 4 | 43,671 | 9 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 730 | 4 | 41,533 | 303 |
| machine:node _acceptance/openapi-servers-dia-chi | claude-haiku-5-5 | 2 | 566 | 4 | 41,425 | 4 |
| machine:node _acceptance/openapi-servers-dia-chi | claude-haiku-5-5 | 2 | 562 | 4 | 41,427 | 4 |
| capture:provenance | claude-sonnet-5-5 | 2 | 319 | 4 | 36,772 | 5 |


wall: 1666s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,439 | 102,445 | 237 | 05:10:52 | 05:14:49 |
| machine | 13 | 33,171 | 1,171,543 | 1595 | 05:10:52 | 05:37:27 |
| review | 3 | 16,417 | 1,261,261 | 59 | 05:10:52 | 05:11:51 |
| triage | 2 | 3,439 | 85,149 | 29 | 05:37:27 | 05:37:56 |
| capture | 1 | 319 | 36,772 | 5 | 05:37:56 | 05:38:01 |
| synthesize | 1 | 6,950 | 53,525 | 38 | 05:38:01 | 05:38:39 |

- **claude-haiku-5-5**: 13 agent · 40 calls · out 33,171 · in 80 · cache_read 1,171,543 · cache_create 582,842
- **claude-sonnet-5-5**: 5 agent · 11 calls · out 17,147 · in 22 · cache_read 277,891 · cache_create 248,369
- **claude-opus-5-5**: 3 agent · 24 calls · out 16,417 · in 52 · cache_read 1,261,261 · cache_create 235,291

