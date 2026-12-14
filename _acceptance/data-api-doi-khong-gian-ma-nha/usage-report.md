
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

