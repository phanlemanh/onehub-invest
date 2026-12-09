### VH4 S4 vòng 1 (wf_be20d082-9ee) — wf_be20d082-9ee (20 agent, 65,884 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 13 | 13,676 | 26 | 990,386 | 130 |
| review:conventions | claude-opus-5-5 | 28 | 12,094 | 56 | 1,937,592 | 126 |
| review:bugs | claude-opus-5-5 | 16 | 7,878 | 32 | 904,800 | 81 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,173 | 4 | 53,224 | 40 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,603 | 6 | 92,149 | 31 |
| triage | claude-sonnet-5-5 | 2 | 3,790 | 4 | 42,557 | 28 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,637 | 4 | 3,494 | 336 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,939 | 4 | 41,398 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,723 | 4 | 41,402 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,600 | 4 | 41,397 | 269 |
| machine:node --test scripts/dead-man.test.mjs | claude-haiku-5-5 | 2 | 1,380 | 4 | 41,220 | 12 |
| judge:E6:spec-alignment | claude-sonnet-5-5 | 3 | 1,342 | 6 | 88,998 | 17 |
| judge:E6:domain-correctness | claude-sonnet-5-5 | 3 | 1,308 | 6 | 85,243 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,147 | 4 | 41,400 | 23 |
| judge:E6:operational-feasibility | claude-sonnet-5-5 | 3 | 1,097 | 6 | 89,006 | 14 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 684 | 4 | 41,397 | 135 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 529 | 4 | 41,272 | 77 |
| machine:node --test scripts/dead-man-workflow.te | claude-haiku-5-5 | 2 | 483 | 4 | 41,224 | 5 |
| machine:node --test pipeline/lib/ops-flow-down-s | claude-haiku-5-5 | 2 | 469 | 4 | 41,232 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 332 | 4 | 36,627 | 5 |


wall: 852s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,603 | 92,149 | 31 | 09:04:42 | 09:05:13 |
| machine | 10 | 12,591 | 375,436 | 780 | 09:04:42 | 09:17:42 |
| judge | 3 | 3,747 | 263,247 | 22 | 09:04:42 | 09:05:05 |
| review | 3 | 33,648 | 3,832,778 | 131 | 09:04:42 | 09:06:54 |
| triage | 1 | 3,790 | 42,557 | 28 | 09:17:42 | 09:18:10 |
| capture | 1 | 332 | 36,627 | 5 | 09:18:10 | 09:18:15 |
| synthesize | 1 | 7,173 | 53,224 | 40 | 09:18:15 | 09:18:55 |

- **claude-opus-5-5**: 3 agent · 57 calls · out 33,648 · in 114 · cache_read 3,832,778 · cache_create 264,876
- **claude-sonnet-5-5**: 7 agent · 18 calls · out 19,645 · in 36 · cache_read 487,804 · cache_create 345,263
- **claude-haiku-5-5**: 10 agent · 20 calls · out 12,591 · in 40 · cache_read 375,436 · cache_create 423,100

