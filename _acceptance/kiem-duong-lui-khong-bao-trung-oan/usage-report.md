### S4 round 1 (73f4029ef) — wf_5cd251ed-ae6 — wf_5cd251ed-ae6 (24 agent, 105,776 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 27 | 26,455 | 54 | 1,685,634 | 2606 |
| review:bugs | claude-opus-5-6 | 6 | 11,955 | 12 | 418,993 | 125 |
| review:measurement | claude-opus-5-6 | 5 | 8,631 | 10 | 270,966 | 84 |
| review:conventions | claude-opus-5-6 | 5 | 7,461 | 10 | 318,084 | 77 |
| synthesize:report | claude-sonnet-5-6 | 2 | 7,144 | 4 | 59,909 | 35 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,932 | 6 | 111,257 | 54 |
| machine:bash db/db-thu.sh oneinvest_suite_ht81_e | claude-haiku-5-5 | 5 | 4,944 | 10 | 205,623 | 309 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 7 | 4,719 | 14 | 257,249 | 988 |
| machine:bash db/db-thu.sh oneinvest_suite_ht81_e | claude-haiku-5-5 | 3 | 3,620 | 6 | 99,908 | 68 |
| triage | claude-sonnet-5-6 | 2 | 3,066 | 4 | 48,116 | 19 |
| machine:bash db/db-thu.sh oneinvest_suite_ht81_e | claude-haiku-5-5 | 3 | 3,052 | 6 | 99,891 | 92 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,958 | 4 | 46,921 | 240 |
| refute:do.mjs | claude-sonnet-5-6 | 4 | 2,708 | 8 | 160,183 | 19 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,097 | 6 | 52,152 | 646 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,694 | 4 | 46,924 | 26 |
| machine:node _acceptance/kiem-duong-lui-khong-ba | claude-haiku-5-5 | 2 | 1,314 | 4 | 46,847 | 10 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,198 | 4 | 46,927 | 10 |
| machine:node _acceptance/kiem-duong-lui-khong-ba | claude-haiku-5-5 | 2 | 1,143 | 4 | 43,311 | 12 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,141 | 4 | 46,931 | 14 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 926 | 4 | 46,966 | 80 |
| machine:node _acceptance/kiem-duong-lui-khong-ba | claude-haiku-5-5 | 2 | 788 | 4 | 46,847 | 7 |
| machine:node _acceptance/kiem-duong-lui-khong-ba | claude-haiku-5-5 | 2 | 725 | 4 | 46,847 | 7 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 705 | 4 | 3,536 | 407 |
| capture:provenance | claude-sonnet-5-6 | 2 | 400 | 4 | 42,054 | 4 |


wall: 5577s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 16 | 57,479 | 2,822,514 | 5499 | 07:36:29 | 09:08:09 |
| review | 3 | 28,047 | 1,008,043 | 126 | 07:36:29 | 07:38:36 |
| baseline | 1 | 6,932 | 111,257 | 54 | 07:36:29 | 07:37:23 |
| triage | 1 | 3,066 | 48,116 | 19 | 09:08:09 | 09:08:28 |
| refute | 1 | 2,708 | 160,183 | 19 | 09:08:28 | 09:08:47 |
| capture | 1 | 400 | 42,054 | 4 | 09:08:47 | 09:08:52 |
| synthesize | 1 | 7,144 | 59,909 | 35 | 09:08:52 | 09:09:27 |

- **claude-haiku-5-5**: 16 agent · 68 calls · out 57,479 · in 136 · cache_read 2,822,514 · cache_create 917,944
- **claude-opus-5-6**: 3 agent · 16 calls · out 28,047 · in 32 · cache_read 1,008,043 · cache_create 323,747
- **claude-sonnet-5-6**: 5 agent · 13 calls · out 20,250 · in 26 · cache_read 421,519 · cache_create 310,898

