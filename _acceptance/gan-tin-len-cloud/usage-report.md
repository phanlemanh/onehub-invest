### S4 round 1 — wf_f4899f67-ed0 (24 agent, 62,977 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 21 | 7,893 | 46 | 1,593,641 | 89 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 18 | 7,556 | 36 | 682,042 | 1784 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,290 | 4 | 48,997 | 40 |
| review:measurement | claude-opus-5-5 | 7 | 6,676 | 14 | 381,532 | 66 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 5,285 | 6 | 89,232 | 36 |
| review:conventions | claude-opus-5-5 | 9 | 4,620 | 20 | 530,110 | 50 |
| machine:bash pipeline/scripts/gan-tin-db.sh kho | claude-haiku-5-5 | 4 | 3,095 | 8 | 123,355 | 155 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,766 | 4 | 6,762 | 383 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,816 | 4 | 38,710 | 310 |
| refute:gan-tin-len-cloud.itest.mjs | claude-sonnet-5-5 | 6 | 1,756 | 12 | 226,419 | 23 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,528 | 4 | 38,711 | 7 |
| triage | claude-sonnet-5-5 | 2 | 1,522 | 4 | 37,818 | 13 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1s - | claude-haiku-5-5 | 2 | 1,404 | 4 | 38,735 | 111 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 1,213 | 8 | 85,381 | 700 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1 -- | claude-haiku-5-5 | 2 | 1,210 | 4 | 38,738 | 236 |
| machine:bash pipeline/scripts/gan-tin-db.sh dem | claude-haiku-5-5 | 2 | 1,176 | 4 | 38,693 | 165 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,057 | 4 | 38,713 | 31 |
| refute:gan-tin-ddl.itest.mjs | claude-sonnet-5-5 | 3 | 997 | 6 | 90,562 | 11 |
| refute:gan-tin-len-cloud.itest.mjs | claude-sonnet-5-5 | 2 | 920 | 4 | 34,206 | 9 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1d - | claude-haiku-5-5 | 2 | 856 | 4 | 38,736 | 54 |
| refute:gan-tin-len-cloud.itest.mjs | claude-sonnet-5-5 | 2 | 768 | 4 | 37,466 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 686 | 4 | 38,710 | 134 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 565 | 4 | 38,715 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 322 | 4 | 34,053 | 6 |


wall: 3438s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 5,285 | 89,232 | 36 | 18:38:05 | 18:38:41 |
| machine | 13 | 24,928 | 1,246,001 | 3354 | 18:38:05 | 19:33:59 |
| review | 3 | 19,189 | 2,505,283 | 90 | 18:38:06 | 18:39:35 |
| triage | 1 | 1,522 | 37,818 | 13 | 19:33:59 | 19:34:13 |
| refute | 4 | 4,441 | 388,653 | 24 | 19:34:13 | 19:34:37 |
| capture | 1 | 322 | 34,053 | 6 | 19:34:37 | 19:34:42 |
| synthesize | 1 | 7,290 | 48,997 | 40 | 19:34:42 | 19:35:23 |

- **claude-opus-5-5**: 3 agent · 37 calls · out 19,189 · in 80 · cache_read 2,505,283 · cache_create 265,633
- **claude-haiku-5-5**: 13 agent · 46 calls · out 24,928 · in 92 · cache_read 1,246,001 · cache_create 579,707
- **claude-sonnet-5-5**: 8 agent · 22 calls · out 18,860 · in 44 · cache_read 598,753 · cache_create 389,389

### S4 round 1 (lượt b, M5) — wf_4fc514f8-fb0 (21 agent, 91,632 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 38 | 38,357 | 76 | 2,395,441 | 3493 |
| review:bugs | claude-opus-5-5 | 17 | 8,320 | 34 | 1,016,132 | 88 |
| review:measurement | claude-opus-5-5 | 10 | 7,237 | 20 | 642,498 | 75 |
| review:conventions | claude-opus-5-5 | 15 | 6,568 | 30 | 856,611 | 73 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 5,838 | 6 | 90,670 | 96 |
| synthesize:report | claude-sonnet-5-5 | 2 | 5,710 | 4 | 47,747 | 32 |
| machine:bash pipeline/scripts/gan-tin-db.sh kho | claude-haiku-5-5 | 5 | 4,363 | 10 | 166,583 | 232 |
| triage | claude-sonnet-5-5 | 2 | 1,762 | 4 | 37,869 | 14 |
| machine:bash pipeline/scripts/gan-tin-db.sh dem | claude-haiku-5-5 | 2 | 1,427 | 4 | 38,595 | 266 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1s - | claude-haiku-5-5 | 2 | 1,400 | 4 | 38,637 | 159 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 3 | 1,397 | 6 | 42,199 | 639 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1 -- | claude-haiku-5-5 | 2 | 1,347 | 4 | 6,762 | 375 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,246 | 4 | 38,615 | 21 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,177 | 4 | 38,613 | 7 |
| refute:do-gan-tin-cloud.mjs | claude-sonnet-5-5 | 4 | 1,134 | 8 | 116,710 | 13 |
| machine:bash db/db-thu.sh oneinvest_suite_vt1d - | claude-haiku-5-5 | 2 | 914 | 4 | 38,638 | 82 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 822 | 4 | 6,762 | 333 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 774 | 4 | 3,381 | 333 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 718 | 4 | 38,612 | 143 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 704 | 4 | 38,617 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 417 | 4 | 33,955 | 4 |


wall: 5037s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 5,838 | 90,670 | 96 | 04:18:21 | 04:19:57 |
| machine | 13 | 54,646 | 2,891,455 | 4975 | 04:18:21 | 05:41:16 |
| review | 3 | 22,125 | 2,515,241 | 90 | 04:18:21 | 04:19:51 |
| triage | 1 | 1,762 | 37,869 | 14 | 05:41:16 | 05:41:30 |
| refute | 1 | 1,134 | 116,710 | 13 | 05:41:30 | 05:41:42 |
| capture | 1 | 417 | 33,955 | 4 | 05:41:42 | 05:41:47 |
| synthesize | 1 | 5,710 | 47,747 | 32 | 05:41:47 | 05:42:18 |

- **claude-haiku-5-5**: 13 agent · 66 calls · out 54,646 · in 132 · cache_read 2,891,455 · cache_create 664,567
- **claude-opus-5-5**: 3 agent · 42 calls · out 22,125 · in 84 · cache_read 2,515,241 · cache_create 248,841
- **claude-sonnet-5-5**: 5 agent · 13 calls · out 14,861 · in 26 · cache_read 326,951 · cache_create 233,854

