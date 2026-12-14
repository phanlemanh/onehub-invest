### S4 round 3 — wf_e2579123-306 (23 agent, 151,396 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 56 | 58,632 | 112 | 4,466,944 | 5418 |
| review:measurement | claude-opus-5-5 | 13 | 13,767 | 28 | 1,127,080 | 147 |
| review:bugs | claude-opus-5-5 | 24 | 12,394 | 50 | 2,451,010 | 161 |
| ui:E13 | claude-sonnet-5-5 | 30 | 12,118 | 60 | 3,174,967 | 174 |
| review:conventions | claude-opus-5-5 | 22 | 10,432 | 48 | 2,093,707 | 130 |
| synthesize:report | claude-sonnet-5-5 | 4 | 10,431 | 8 | 208,013 | 55 |
| ui:E11 | claude-sonnet-5-5 | 22 | 7,696 | 48 | 2,178,491 | 225 |
| triage | claude-sonnet-5-5 | 3 | 7,150 | 6 | 104,355 | 44 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 5 | 3,122 | 10 | 142,045 | 728 |
| refute:quality-gom-mu.ts | claude-sonnet-5-5 | 6 | 2,090 | 14 | 247,273 | 20 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,014 | 4 | 45,295 | 9 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 1,736 | 8 | 95,503 | 684 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,664 | 4 | 45,299 | 8 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,635 | 4 | 45,056 | 33 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,272 | 4 | 45,297 | 31 |
| machine:cd agent && bash ../db/db-thu.sh oneinve | claude-haiku-5-5 | 2 | 1,015 | 4 | 45,035 | 21 |
| machine:cd agent && node --import tsx scripts/gt | claude-haiku-5-5 | 2 | 745 | 4 | 44,988 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 719 | 4 | 3,527 | 378 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 714 | 4 | 45,337 | 61 |
| machine:cd agent && node --import tsx --test --t | claude-haiku-5-5 | 2 | 615 | 4 | 44,993 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 598 | 4 | 45,294 | 145 |
| machine:node --test pipeline/scripts/doc-gop-gom | claude-haiku-5-5 | 2 | 507 | 4 | 44,992 | 14 |
| capture:provenance | claude-sonnet-5-5 | 2 | 330 | 4 | 40,496 | 5 |


wall: 7590s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 14 | 74,988 | 5,159,605 | 7464 | 03:05:19 | 05:09:43 |
| review | 3 | 36,593 | 5,671,797 | 163 | 03:05:19 | 03:08:02 |
| ui | 2 | 19,814 | 5,353,458 | 399 | 03:05:19 | 03:11:58 |
| triage | 1 | 7,150 | 104,355 | 44 | 05:09:43 | 05:10:27 |
| refute | 1 | 2,090 | 247,273 | 20 | 05:10:29 | 05:10:48 |
| capture | 1 | 330 | 40,496 | 5 | 05:10:48 | 05:10:53 |
| synthesize | 1 | 10,431 | 208,013 | 55 | 05:10:54 | 05:11:49 |

- **claude-haiku-5-5**: 14 agent · 87 calls · out 74,988 · in 174 · cache_read 5,159,605 · cache_create 802,145
- **claude-opus-5-5**: 3 agent · 59 calls · out 36,593 · in 126 · cache_read 5,671,797 · cache_create 393,575
- **claude-sonnet-5-5**: 6 agent · 67 calls · out 39,815 · in 140 · cache_read 5,953,595 · cache_create 453,745

