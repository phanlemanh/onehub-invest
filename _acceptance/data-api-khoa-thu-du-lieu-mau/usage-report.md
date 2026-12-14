### S4 round 1 — wf_41ca4c96-ad7 (20 agent, 57,475 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 10 | 9,182 | 22 | 655,548 | 88 |
| review:conventions | claude-opus-5-5 | 13 | 8,447 | 28 | 845,149 | 83 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,186 | 4 | 63,798 | 44 |
| review:bugs | claude-opus-5-5 | 10 | 6,190 | 22 | 622,328 | 62 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,340 | 6 | 99,558 | 207 |
| machine:bash db/db-thu.sh oneinvest_suite_pb31al | claude-haiku-5-5 | 6 | 2,894 | 12 | 189,618 | 848 |
| triage | claude-sonnet-5-5 | 2 | 2,721 | 4 | 45,411 | 19 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,981 | 4 | 45,106 | 16 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,804 | 4 | 45,106 | 16 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,753 | 4 | 45,149 | 23 |
| machine:bash db/db-thu.sh oneinvest_suite_pb31 - | claude-haiku-5-5 | 2 | 1,617 | 4 | 45,151 | 15 |
| refute:schema.sql | claude-sonnet-5-5 | 4 | 1,448 | 8 | 137,115 | 14 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,395 | 4 | 45,098 | 24 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 1,200 | 4 | 45,097 | 147 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,013 | 4 | 45,106 | 6 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 998 | 4 | 45,109 | 7 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 711 | 4 | 45,111 | 5 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 694 | 4 | 45,107 | 5 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 561 | 4 | 45,118 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 340 | 4 | 40,347 | 4 |


wall: 931s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 23,819 | 2,123,025 | 89 | 07:38:18 | 07:39:47 |
| baseline | 1 | 4,340 | 99,558 | 207 | 07:38:19 | 07:41:46 |
| machine | 12 | 16,621 | 685,876 | 849 | 07:38:19 | 07:52:28 |
| triage | 1 | 2,721 | 45,411 | 19 | 07:52:28 | 07:52:47 |
| refute | 1 | 1,448 | 137,115 | 14 | 07:52:47 | 07:53:01 |
| capture | 1 | 340 | 40,347 | 4 | 07:53:01 | 07:53:05 |
| synthesize | 1 | 8,186 | 63,798 | 44 | 07:53:05 | 07:53:49 |

- **claude-opus-5-5**: 3 agent · 33 calls · out 23,819 · in 72 · cache_read 2,123,025 · cache_create 269,561
- **claude-sonnet-5-5**: 5 agent · 13 calls · out 17,035 · in 26 · cache_read 386,229 · cache_create 275,897
- **claude-haiku-5-5**: 12 agent · 28 calls · out 16,621 · in 56 · cache_read 685,876 · cache_create 550,171

### S4 round 2 — wf_927235ee-eb8 (19 agent, 61,943 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:conventions | claude-opus-5-5 | 19 | 11,124 | 40 | 1,388,384 | 111 |
| review:bugs | claude-opus-5-5 | 13 | 11,105 | 28 | 1,118,662 | 108 |
| review:measurement | claude-opus-5-5 | 9 | 7,477 | 20 | 599,155 | 72 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,324 | 4 | 57,576 | 33 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,338 | 6 | 100,102 | 208 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,048 | 4 | 45,380 | 145 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 7 | 3,026 | 14 | 242,523 | 720 |
| triage | claude-sonnet-5-5 | 2 | 2,945 | 4 | 45,284 | 22 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,817 | 6 | 49,229 | 630 |
| machine:bash db/db-thu.sh oneinvest_suite_pb31al | claude-haiku-5-5 | 4 | 2,204 | 8 | 99,709 | 754 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 1,254 | 4 | 45,392 | 7 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,253 | 4 | 45,383 | 21 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,029 | 4 | 45,423 | 65 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 879 | 4 | 45,381 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 827 | 4 | 45,380 | 5 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 700 | 4 | 45,385 | 5 |
| machine:bash db/db-thu.sh oneinvest_suite_pb31 - | claude-haiku-5-5 | 2 | 658 | 4 | 45,425 | 35 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 586 | 4 | 6,988 | 408 |
| capture:provenance | claude-sonnet-5-5 | 2 | 349 | 4 | 40,621 | 4 |


wall: 2063s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 29,706 | 3,106,201 | 111 | 07:58:58 | 08:00:49 |
| baseline | 1 | 4,338 | 100,102 | 208 | 07:58:58 | 08:02:26 |
| machine | 12 | 18,281 | 761,598 | 2003 | 07:58:58 | 08:32:21 |
| triage | 1 | 2,945 | 45,284 | 22 | 08:32:21 | 08:32:43 |
| capture | 1 | 349 | 40,621 | 4 | 08:32:43 | 08:32:47 |
| synthesize | 1 | 6,324 | 57,576 | 33 | 08:32:47 | 08:33:21 |

- **claude-opus-5-5**: 3 agent · 41 calls · out 29,706 · in 88 · cache_read 3,106,201 · cache_create 323,664
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 13,956 · in 18 · cache_read 243,583 · cache_create 220,050
- **claude-haiku-5-5**: 12 agent · 32 calls · out 18,281 · in 64 · cache_read 761,598 · cache_create 677,974

