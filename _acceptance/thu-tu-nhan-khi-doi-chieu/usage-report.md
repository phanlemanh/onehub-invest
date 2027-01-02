### S4 round 2 — wf_08a25fe8-b0b (22 agent, 141,619 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 73 | 72,017 | 146 | 6,729,647 | 7262 |
| synthesize:report | claude-sonnet-5-6 | 5 | 11,695 | 10 | 293,243 | 67 |
| review:bugs | claude-opus-5-6 | 7 | 8,917 | 14 | 623,686 | 87 |
| review:measurement | claude-opus-5-6 | 5 | 7,765 | 10 | 341,378 | 72 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,791 | 6 | 111,382 | 55 |
| review:conventions | claude-opus-5-6 | 5 | 5,834 | 10 | 337,624 | 54 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 7 | 4,859 | 14 | 259,280 | 870 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 4,565 | 18 | 361,994 | 1153 |
| machine:bash _acceptance/thu-tu-nhan-khi-doi-chi | claude-haiku-5-5 | 2 | 2,955 | 4 | 47,067 | 253 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,532 | 4 | 0 | 560 |
| triage | claude-sonnet-5-6 | 2 | 1,890 | 4 | 45,982 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,680 | 4 | 47,068 | 28 |
| machine:bash _acceptance/thu-tu-nhan-khi-doi-chi | claude-haiku-5-5 | 2 | 1,339 | 4 | 47,065 | 24 |
| machine:bash _acceptance/thu-tu-nhan-khi-doi-chi | claude-haiku-5-5 | 2 | 1,295 | 4 | 47,065 | 56 |
| machine:bash _acceptance/thu-tu-nhan-khi-doi-chi | claude-haiku-5-5 | 2 | 1,232 | 4 | 47,065 | 19 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,229 | 4 | 47,066 | 12 |
| machine:bash _acceptance/thu-tu-nhan-khi-doi-chi | claude-haiku-5-5 | 2 | 1,150 | 4 | 47,065 | 21 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,099 | 4 | 47,105 | 96 |
| machine:bash _acceptance/thu-tu-nhan-khi-doi-chi | claude-haiku-5-5 | 2 | 1,004 | 4 | 47,066 | 11 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 723 | 4 | 47,065 | 306 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 663 | 4 | 47,070 | 13 |
| capture:provenance | claude-sonnet-5-6 | 2 | 385 | 4 | 42,185 | 4 |


wall: 10772s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 15 | 98,342 | 7,868,688 | 10687 | 01:53:00 | 04:51:08 |
| review | 3 | 22,516 | 1,302,688 | 88 | 01:53:00 | 01:54:28 |
| baseline | 1 | 6,791 | 111,382 | 55 | 01:53:00 | 01:53:55 |
| triage | 1 | 1,890 | 45,982 | 13 | 04:51:08 | 04:51:21 |
| capture | 1 | 385 | 42,185 | 4 | 04:51:21 | 04:51:25 |
| synthesize | 1 | 11,695 | 293,243 | 67 | 04:51:25 | 04:52:32 |

- **claude-haiku-5-5**: 15 agent · 113 calls · out 98,342 · in 226 · cache_read 7,868,688 · cache_create 915,328
- **claude-sonnet-5-6**: 4 agent · 12 calls · out 20,761 · in 24 · cache_read 492,792 · cache_create 255,402
- **claude-opus-5-6**: 3 agent · 17 calls · out 22,516 · in 34 · cache_read 1,302,688 · cache_create 434,251

