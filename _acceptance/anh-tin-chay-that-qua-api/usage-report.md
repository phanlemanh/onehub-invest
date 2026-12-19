### S4 vòng 1 — wf_8120323c-06a (33 agent, 98,628 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 21 | 15,639 | 42 | 1,885,467 | 156 |
| review:measurement | claude-opus-5-5 | 16 | 13,659 | 32 | 1,410,602 | 132 |
| synthesize:report | claude-sonnet-5-5 | 2 | 11,472 | 4 | 57,727 | 63 |
| review:conventions | claude-opus-5-5 | 17 | 10,093 | 34 | 1,557,316 | 104 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,238 | 6 | 92,935 | 34 |
| judge:E8:operational-feasibility | claude-sonnet-5-5 | 2 | 3,116 | 4 | 41,794 | 25 |
| judge:E8:spec-alignment | claude-sonnet-5-5 | 3 | 2,964 | 6 | 109,504 | 24 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,756 | 4 | 0 | 361 |
| triage | claude-sonnet-5-5 | 2 | 2,686 | 4 | 41,973 | 19 |
| judge:E8:domain-correctness | claude-sonnet-5-5 | 2 | 2,389 | 4 | 41,792 | 23 |
| judge:E12:domain-correctness | claude-sonnet-5-5 | 3 | 2,169 | 8 | 85,732 | 18 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,112 | 6 | 46,642 | 632 |
| judge:E10:spec-alignment | claude-sonnet-5-5 | 3 | 1,948 | 8 | 115,218 | 16 |
| judge:E12:spec-alignment | claude-sonnet-5-5 | 2 | 1,667 | 4 | 41,596 | 15 |
| judge:E9:domain-correctness | claude-sonnet-5-5 | 3 | 1,630 | 8 | 107,461 | 18 |
| judge:E9:spec-alignment | claude-sonnet-5-5 | 3 | 1,531 | 8 | 107,461 | 16 |
| judge:E10:operational-feasibility | claude-sonnet-5-5 | 2 | 1,499 | 4 | 41,675 | 16 |
| judge:E10:domain-correctness | claude-sonnet-5-5 | 3 | 1,450 | 8 | 115,140 | 14 |
| judge:E12:operational-feasibility | claude-sonnet-5-5 | 3 | 1,446 | 8 | 89,528 | 13 |
| refute:evals.yaml | claude-sonnet-5-5 | 3 | 1,369 | 8 | 87,134 | 12 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,325 | 4 | 41,937 | 53 |
| refute:buoc-4.test.mjs | claude-sonnet-5-5 | 4 | 1,310 | 8 | 126,136 | 13 |
| judge:E9:operational-feasibility | claude-sonnet-5-5 | 2 | 1,219 | 4 | 41,592 | 15 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,162 | 4 | 41,886 | 7 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,134 | 4 | 41,899 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,082 | 4 | 41,895 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,057 | 4 | 41,894 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 915 | 4 | 41,897 | 6 |
| machine:node _acceptance/anh-tin-chay-that-qua-a | claude-haiku-5-5 | 2 | 893 | 4 | 41,821 | 12 |
| machine:node --test _acceptance/anh-tin-chay-tha | claude-haiku-5-5 | 2 | 841 | 4 | 41,815 | 10 |
| machine:node _acceptance/anh-tin-chay-that-qua-a | claude-haiku-5-5 | 2 | 725 | 4 | 41,822 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 708 | 4 | 41,894 | 232 |
| capture:provenance | claude-sonnet-5-5 | 2 | 424 | 4 | 37,089 | 5 |


wall: 1416s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,238 | 92,935 | 34 | 05:25:12 | 05:25:46 |
| machine | 12 | 14,710 | 465,402 | 1315 | 05:25:12 | 05:47:07 |
| judge | 12 | 23,028 | 938,493 | 27 | 05:25:12 | 05:25:39 |
| review | 3 | 39,391 | 4,853,385 | 158 | 05:25:23 | 05:28:02 |
| triage | 1 | 2,686 | 41,973 | 19 | 05:47:07 | 05:47:26 |
| refute | 2 | 2,679 | 213,270 | 14 | 05:47:26 | 05:47:40 |
| capture | 1 | 424 | 37,089 | 5 | 05:47:40 | 05:47:45 |
| synthesize | 1 | 11,472 | 57,727 | 63 | 05:47:46 | 05:48:48 |

- **claude-opus-5-5**: 3 agent · 54 calls · out 39,391 · in 108 · cache_read 4,853,385 · cache_create 380,594
- **claude-sonnet-5-5**: 18 agent · 47 calls · out 44,527 · in 108 · cache_read 1,381,487 · cache_create 1,035,449
- **claude-haiku-5-5**: 12 agent · 25 calls · out 14,710 · in 50 · cache_read 465,402 · cache_create 558,677

