### S4 round 1 — wf_f0132385-d3a (20 agent, 79,692 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 15 | 16,029 | 30 | 809,675 | 1284 |
| synthesize:report | claude-sonnet-5-6 | 4 | 9,106 | 8 | 201,511 | 53 |
| review:bugs | claude-opus-5-6 | 8 | 8,355 | 16 | 687,156 | 128 |
| machine:bash db/db-thu.sh oneinvest_suite_ht90 - | claude-haiku-5-5 | 8 | 8,181 | 16 | 373,520 | 630 |
| review:conventions | claude-opus-5-6 | 7 | 6,613 | 14 | 542,234 | 59 |
| review:measurement | claude-opus-5-6 | 4 | 6,116 | 8 | 181,955 | 52 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 5,932 | 6 | 108,119 | 253 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,570 | 6 | 98,980 | 16 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,434 | 10 | 150,040 | 877 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,394 | 4 | 46,651 | 268 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,096 | 4 | 46,652 | 14 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,821 | 4 | 46,656 | 12 |
| triage | claude-sonnet-5-6 | 2 | 1,749 | 4 | 46,431 | 11 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,607 | 4 | 46,654 | 46 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,101 | 4 | 46,691 | 115 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 1,027 | 4 | 46,642 | 15 |
| machine:node _acceptance/hai-ca-app-chap-chon/ra | claude-haiku-5-5 | 2 | 783 | 4 | 46,575 | 42 |
| machine:node _acceptance/hai-ca-app-chap-chon/ra | claude-haiku-5-5 | 2 | 765 | 4 | 46,571 | 5 |
| machine:bash _acceptance/hai-ca-app-chap-chon/ra | claude-haiku-5-5 | 2 | 628 | 4 | 46,573 | 5 |
| capture:provenance | claude-sonnet-5-6 | 2 | 385 | 4 | 41,771 | 4 |


wall: 3389s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 13 | 41,436 | 1,851,880 | 3321 | 20:17:41 | 21:13:02 |
| review | 3 | 21,084 | 1,411,345 | 129 | 20:17:41 | 20:19:50 |
| baseline | 1 | 5,932 | 108,119 | 253 | 20:17:41 | 20:21:55 |
| triage | 1 | 1,749 | 46,431 | 11 | 21:13:02 | 21:13:13 |
| capture | 1 | 385 | 41,771 | 4 | 21:13:13 | 21:13:17 |
| synthesize | 1 | 9,106 | 201,511 | 53 | 21:13:17 | 21:14:10 |

- **claude-haiku-5-5**: 13 agent · 49 calls · out 41,436 · in 98 · cache_read 1,851,880 · cache_create 668,575
- **claude-sonnet-5-6**: 4 agent · 11 calls · out 17,172 · in 22 · cache_read 397,832 · cache_create 299,388
- **claude-opus-5-6**: 3 agent · 19 calls · out 21,084 · in 38 · cache_read 1,411,345 · cache_create 365,212

### S4 round 2 — wf_c071cfe2-a24 (15 agent, 52,177 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-6 | 4 | 9,723 | 8 | 216,233 | 57 |
| review:bugs | claude-opus-5-6 | 5 | 7,105 | 10 | 293,083 | 99 |
| review:conventions | claude-opus-5-6 | 5 | 5,758 | 10 | 303,425 | 49 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 5,652 | 20 | 412,839 | 1131 |
| review:measurement | claude-opus-5-6 | 4 | 4,865 | 8 | 207,136 | 41 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 3,353 | 10 | 159,784 | 725 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,124 | 4 | 46,685 | 248 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,559 | 6 | 99,130 | 14 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,133 | 4 | 46,686 | 15 |
| triage | claude-sonnet-5-6 | 2 | 2,101 | 4 | 46,442 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,613 | 4 | 46,688 | 27 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,437 | 4 | 46,690 | 13 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,254 | 4 | 46,725 | 88 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 995 | 4 | 46,676 | 14 |
| capture:provenance | claude-sonnet-5-6 | 2 | 505 | 4 | 41,805 | 5 |


wall: 2351s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 17,728 | 803,644 | 100 | 21:21:11 | 21:22:52 |
| machine | 9 | 22,120 | 951,903 | 2276 | 21:21:11 | 21:59:07 |
| triage | 1 | 2,101 | 46,442 | 14 | 21:59:07 | 21:59:21 |
| capture | 1 | 505 | 41,805 | 5 | 21:59:21 | 21:59:26 |
| synthesize | 1 | 9,723 | 216,233 | 57 | 21:59:26 | 22:00:23 |

- **claude-sonnet-5-6**: 3 agent · 8 calls · out 12,329 · in 16 · cache_read 304,480 · cache_create 232,470
- **claude-opus-5-6**: 3 agent · 14 calls · out 17,728 · in 28 · cache_read 803,644 · cache_create 332,447
- **claude-haiku-5-5**: 9 agent · 30 calls · out 22,120 · in 60 · cache_read 951,903 · cache_create 506,889

