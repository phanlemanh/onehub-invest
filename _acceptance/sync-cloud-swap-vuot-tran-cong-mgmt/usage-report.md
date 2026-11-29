### S4 round 1 — wf_8a5a60bd-374 (30 agent, 140,136 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:cd pipeline && npm test | claude-haiku-5-5 | 54 | 55,035 | 108 | 3,907,368 | 5418 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 36 | 16,280 | 72 | 1,700,561 | 3809 |
| review:bugs | claude-opus-5-5 | 13 | 10,064 | 28 | 851,078 | 117 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,534 | 4 | 54,430 | 53 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 9,224 | 6 | 96,525 | 165 |
| review:conventions | claude-opus-5-5 | 10 | 6,964 | 20 | 539,881 | 79 |
| review:measurement | claude-opus-5-5 | 7 | 5,963 | 16 | 365,198 | 65 |
| triage | claude-sonnet-5-5 | 2 | 3,436 | 4 | 41,207 | 24 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 2,542 | 8 | 83,589 | 662 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,053 | 4 | 36,066 | 9 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 2 | 1,231 | 4 | 34,828 | 12 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 1,209 | 4 | 36,098 | 198 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 1,195 | 4 | 36,098 | 178 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 4 | 1,193 | 8 | 111,166 | 11 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,176 | 4 | 36,068 | 29 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 3 | 1,116 | 6 | 83,328 | 10 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 1,096 | 4 | 36,098 | 28 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 3 | 1,060 | 6 | 73,736 | 11 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 991 | 4 | 36,098 | 32 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 971 | 4 | 36,098 | 166 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 966 | 4 | 36,065 | 216 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 955 | 4 | 36,098 | 63 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 936 | 4 | 36,098 | 238 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 791 | 4 | 36,065 | 133 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 782 | 4 | 36,098 | 19 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 772 | 4 | 36,098 | 219 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 764 | 4 | 36,070 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 761 | 4 | 3,497 | 342 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 732 | 4 | 36,098 | 18 |
| capture:provenance | claude-sonnet-5-5 | 2 | 344 | 4 | 31,298 | 4 |


wall: 5531s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 9,224 | 96,525 | 165 | 08:42:08 | 08:44:53 |
| machine | 19 | 90,007 | 6,236,329 | 5437 | 08:42:08 | 10:12:45 |
| review | 3 | 22,991 | 1,756,157 | 144 | 08:42:56 | 08:45:19 |
| triage | 1 | 3,436 | 41,207 | 24 | 10:12:45 | 10:13:09 |
| refute | 4 | 4,600 | 303,058 | 13 | 10:13:09 | 10:13:22 |
| capture | 1 | 344 | 31,298 | 4 | 10:13:22 | 10:13:26 |
| synthesize | 1 | 9,534 | 54,430 | 53 | 10:13:26 | 10:14:19 |

- **claude-haiku-5-5**: 19 agent · 126 calls · out 90,007 · in 252 · cache_read 6,236,329 · cache_create 852,452
- **claude-opus-5-5**: 3 agent · 30 calls · out 22,991 · in 64 · cache_read 1,756,157 · cache_create 251,723
- **claude-sonnet-5-5**: 8 agent · 21 calls · out 27,138 · in 42 · cache_read 526,518 · cache_create 358,959


### S4 round 2 — wf_bb420a71-256 (29 agent, 132,016 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:cd pipeline && npm test | claude-haiku-5-5 | 54 | 58,962 | 108 | 3,989,145 | 5361 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 39 | 16,953 | 78 | 1,807,473 | 3503 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 9,161 | 6 | 96,522 | 153 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,032 | 4 | 49,180 | 46 |
| review:measurement | claude-opus-5-5 | 6 | 5,788 | 12 | 235,330 | 63 |
| review:bugs | claude-opus-5-5 | 7 | 4,514 | 16 | 317,975 | 53 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,970 | 4 | 3,497 | 322 |
| review:conventions | claude-opus-5-5 | 5 | 2,460 | 10 | 169,365 | 31 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 3 | 1,910 | 6 | 44,852 | 630 |
| triage | claude-sonnet-5-5 | 2 | 1,893 | 4 | 36,791 | 14 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,743 | 4 | 36,079 | 8 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 2 | 1,699 | 4 | 36,288 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,365 | 4 | 36,081 | 21 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 3 | 1,101 | 6 | 77,038 | 10 |
| refute:sync-cloud-swap-pg.test.mjs | claude-sonnet-5-5 | 2 | 1,071 | 4 | 32,717 | 10 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 974 | 4 | 36,111 | 128 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 925 | 4 | 6,994 | 340 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 895 | 4 | 36,111 | 202 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 878 | 4 | 36,111 | 174 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 858 | 4 | 36,111 | 70 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 856 | 4 | 36,111 | 136 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 856 | 4 | 36,111 | 120 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 826 | 4 | 36,078 | 126 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 825 | 4 | 36,111 | 71 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 807 | 4 | 36,111 | 111 |
| machine:bash db/db-thu.sh oneinvest_suite_ht47 - | claude-haiku-5-5 | 2 | 773 | 4 | 36,111 | 21 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 772 | 4 | 36,083 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 730 | 4 | 36,078 | 198 |
| capture:provenance | claude-sonnet-5-5 | 2 | 419 | 4 | 32,338 | 4 |


wall: 5464s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 9,161 | 96,522 | 153 | 11:06:09 | 11:08:42 |
| machine | 19 | 94,878 | 6,357,359 | 5384 | 11:06:09 | 12:35:53 |
| review | 3 | 12,762 | 722,670 | 86 | 11:08:19 | 11:09:44 |
| triage | 1 | 1,893 | 36,791 | 14 | 12:35:53 | 12:36:06 |
| refute | 3 | 3,871 | 146,043 | 16 | 12:36:06 | 12:36:23 |
| capture | 1 | 419 | 32,338 | 4 | 12:36:23 | 12:36:27 |
| synthesize | 1 | 9,032 | 49,180 | 46 | 12:36:27 | 12:37:13 |

- **claude-haiku-5-5**: 19 agent · 128 calls · out 94,878 · in 256 · cache_read 6,357,359 · cache_create 881,387
- **claude-sonnet-5-5**: 7 agent · 16 calls · out 24,376 · in 32 · cache_read 360,874 · cache_create 323,435
- **claude-opus-5-5**: 3 agent · 18 calls · out 12,762 · in 38 · cache_read 722,670 · cache_create 175,741

