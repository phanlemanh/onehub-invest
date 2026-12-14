
### S4 vòng 3 (M5, wf_0a16854c-b65) — wf_0a16854c-b65 (23 agent, 59,423 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-5 | 2 | 8,701 | 4 | 56,679 | 48 |
| review:bugs | claude-opus-5-5 | 17 | 7,526 | 34 | 1,229,152 | 114 |
| review:conventions | claude-opus-5-5 | 17 | 6,071 | 36 | 1,145,715 | 97 |
| review:measurement | claude-opus-5-5 | 7 | 4,666 | 14 | 383,106 | 71 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,211 | 6 | 93,158 | 28 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 10 | 3,564 | 20 | 227,866 | 2531 |
| judge:E8:domain-correctness | claude-sonnet-5-5 | 2 | 3,198 | 4 | 38,449 | 23 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,080 | 4 | 41,847 | 144 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,354 | 4 | 7,054 | 565 |
| judge:E8:spec-alignment | claude-sonnet-5-5 | 2 | 2,167 | 4 | 42,241 | 17 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,104 | 4 | 41,848 | 10 |
| judge:E8:operational-feasibility | claude-sonnet-5-5 | 2 | 2,057 | 4 | 42,243 | 15 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,633 | 4 | 41,852 | 9 |
| triage | claude-sonnet-5-5 | 2 | 1,555 | 4 | 40,998 | 17 |
| machine:node --test --test-concurrency=1 pipelin | claude-haiku-5-5 | 2 | 1,191 | 4 | 41,839 | 11 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,061 | 4 | 41,850 | 25 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 936 | 4 | 41,890 | 41 |
| machine:cd data-api && node --import tsx --test | claude-haiku-5-5 | 2 | 660 | 4 | 41,845 | 9 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 602 | 4 | 7,054 | 538 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 573 | 4 | 7,054 | 327 |
| machine:bash db/db-thu.sh oneinvest_suite_pb37ap | claude-haiku-5-5 | 2 | 559 | 4 | 41,903 | 14 |
| refute:cap-khoa-doi-tac.md | claude-sonnet-5-5 | 2 | 550 | 4 | 37,618 | 7 |
| capture:provenance | claude-sonnet-5-5 | 2 | 404 | 4 | 37,046 | 6 |


wall: 4271s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,211 | 93,158 | 28 | 10:52:31 | 10:53:00 |
| machine | 12 | 18,317 | 583,902 | 4192 | 10:52:31 | 12:02:23 |
| judge | 3 | 7,422 | 122,933 | 23 | 10:52:31 | 10:52:55 |
| review | 3 | 18,263 | 2,757,973 | 117 | 10:52:31 | 10:54:28 |
| triage | 1 | 1,555 | 40,998 | 17 | 12:02:23 | 12:02:41 |
| refute | 1 | 550 | 37,618 | 7 | 12:02:41 | 12:02:48 |
| capture | 1 | 404 | 37,046 | 6 | 12:02:48 | 12:02:54 |
| synthesize | 1 | 8,701 | 56,679 | 48 | 12:02:54 | 12:03:43 |

- **claude-sonnet-5-5**: 8 agent · 17 calls · out 22,843 · in 34 · cache_read 388,432 · cache_create 445,240
- **claude-opus-5-5**: 3 agent · 41 calls · out 18,263 · in 84 · cache_read 2,757,973 · cache_create 257,538
- **claude-haiku-5-5**: 12 agent · 32 calls · out 18,317 · in 64 · cache_read 583,902 · cache_create 762,344

### S4 vòng 4 (vượt trần) — wf_71bf7542-9c0 (15 agent, 71,175 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 36 | 39,721 | 72 | 2,351,268 | 3581 |
| review:bugs | claude-opus-5-5 | 19 | 5,881 | 38 | 1,157,338 | 83 |
| synthesize:report | claude-sonnet-5-5 | 4 | 4,821 | 8 | 179,258 | 29 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,114 | 4 | 42,655 | 145 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,715 | 4 | 3,527 | 327 |
| review:conventions | claude-opus-5-5 | 8 | 2,630 | 16 | 433,288 | 43 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,559 | 4 | 3,527 | 548 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,223 | 4 | 3,527 | 555 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,922 | 4 | 42,656 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,712 | 4 | 42,660 | 9 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,127 | 4 | 42,658 | 18 |
| review:measurement | claude-opus-5-5 | 3 | 896 | 6 | 94,017 | 14 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 842 | 4 | 42,698 | 39 |
| machine:node --test --test-concurrency=1 pipelin | claude-haiku-5-5 | 2 | 678 | 4 | 42,647 | 7 |
| capture:provenance | claude-sonnet-5-5 | 2 | 334 | 4 | 37,854 | 5 |


wall: 5272s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 10 | 56,613 | 2,617,823 | 5237 | 12:35:56 | 14:03:13 |
| review | 3 | 9,407 | 1,684,643 | 85 | 12:35:56 | 12:37:21 |
| capture | 1 | 334 | 37,854 | 5 | 14:03:13 | 14:03:18 |
| synthesize | 1 | 4,821 | 179,258 | 29 | 14:03:19 | 14:03:48 |

- **claude-haiku-5-5**: 10 agent · 54 calls · out 56,613 · in 108 · cache_read 2,617,823 · cache_create 579,691
- **claude-opus-5-5**: 3 agent · 30 calls · out 9,407 · in 60 · cache_read 1,684,643 · cache_create 201,340
- **claude-sonnet-5-5**: 2 agent · 6 calls · out 5,155 · in 12 · cache_read 217,112 · cache_create 107,069

