### S4 round 1 (M5) — wf_07db2ee0-304 (30 agent, 91,087 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 26 | 26,152 | 52 | 1,352,574 | 2368 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,659 | 4 | 50,819 | 45 |
| review:measurement | claude-opus-5-5 | 3 | 6,208 | 95 | 109,555 | 55 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 6,097 | 6 | 91,435 | 49 |
| review:bugs | claude-opus-5-5 | 5 | 5,853 | 189 | 246,154 | 57 |
| machine:bash pipeline/scripts/pl38-that.sh | claude-haiku-5-5 | 6 | 5,739 | 12 | 211,244 | 384 |
| review:conventions | claude-opus-5-5 | 4 | 5,171 | 142 | 196,236 | 47 |
| triage | claude-sonnet-5-5 | 2 | 3,696 | 4 | 40,274 | 24 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,497 | 4 | 3,381 | 532 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38d | claude-haiku-5-5 | 2 | 2,312 | 4 | 38,738 | 27 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 1,351 | 6 | 77,023 | 17 |
| refute:transform-chotot-khoa.itest.mjs | claude-sonnet-5-5 | 3 | 1,314 | 6 | 92,967 | 15 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38 - | claude-haiku-5-5 | 2 | 1,314 | 4 | 38,716 | 42 |
| refute:do-s06-cho-thanh-tin.mjs | claude-sonnet-5-5 | 2 | 1,257 | 4 | 37,379 | 15 |
| refute:transform-chotot-khoa.itest.mjs | claude-sonnet-5-5 | 4 | 1,204 | 8 | 115,005 | 17 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,131 | 4 | 38,687 | 25 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38k | claude-haiku-5-5 | 2 | 1,104 | 4 | 38,714 | 35 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 1,051 | 6 | 74,885 | 13 |
| refute:config.yaml | claude-sonnet-5-5 | 3 | 953 | 6 | 74,862 | 11 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 4 | 945 | 8 | 113,436 | 12 |
| machine:bash db/db-thu.sh oneinvest_suite_pl38o | claude-haiku-5-5 | 2 | 915 | 4 | 38,718 | 49 |
| refute:config.yaml | claude-sonnet-5-5 | 4 | 911 | 8 | 116,075 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 817 | 4 | 38,689 | 5 |
| refute:transform-chotot-phan-moi.itest.mjs | claude-sonnet-5-5 | 3 | 790 | 6 | 75,830 | 11 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 758 | 4 | 38,685 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 697 | 4 | 38,675 | 286 |
| refute:do-s06-cho-thanh-tin.itest.mjs | claude-sonnet-5-5 | 3 | 672 | 6 | 75,117 | 9 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 558 | 4 | 38,684 | 131 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 558 | 4 | 38,684 | 278 |
| capture:provenance | claude-sonnet-5-5 | 2 | 403 | 4 | 34,027 | 5 |


wall: 3723s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 6,097 | 91,435 | 49 | 11:49:45 | 11:50:34 |
| machine | 13 | 44,552 | 1,954,189 | 3631 | 11:49:45 | 12:50:16 |
| review | 3 | 17,232 | 551,945 | 58 | 11:49:45 | 11:50:43 |
| triage | 1 | 3,696 | 40,274 | 24 | 12:50:16 | 12:50:39 |
| refute | 10 | 10,448 | 852,579 | 19 | 12:50:39 | 12:50:58 |
| capture | 1 | 403 | 34,027 | 5 | 12:50:58 | 12:51:03 |
| synthesize | 1 | 8,659 | 50,819 | 45 | 12:51:03 | 12:51:48 |

- **claude-haiku-5-5**: 13 agent · 54 calls · out 44,552 · in 108 · cache_read 1,954,189 · cache_create 549,173
- **claude-sonnet-5-5**: 14 agent · 41 calls · out 29,303 · in 82 · cache_read 1,069,134 · cache_create 586,016
- **claude-opus-5-5**: 3 agent · 12 calls · out 17,232 · in 426 · cache_read 551,945 · cache_create 285,181

