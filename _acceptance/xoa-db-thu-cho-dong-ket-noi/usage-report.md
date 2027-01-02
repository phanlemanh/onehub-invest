### S4 round 1 — wf_34c20ecd-786 (22 agent, 71,037 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| synthesize:report | claude-sonnet-5-6 | 5 | 8,904 | 10 | 279,980 | 53 |
| review:conventions | claude-opus-5-6 | 6 | 8,387 | 12 | 436,035 | 89 |
| review:measurement | claude-opus-5-6 | 5 | 8,384 | 10 | 320,125 | 166 |
| review:bugs | claude-opus-5-6 | 5 | 7,814 | 10 | 330,866 | 114 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,782 | 6 | 111,330 | 152 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 5,285 | 20 | 415,112 | 1215 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 3,784 | 12 | 227,747 | 872 |
| machine:for n in '1 4' '2 4' '3 4' '4 2' '5 1'; | claude-haiku-5-5 | 3 | 2,777 | 6 | 95,531 | 109 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,743 | 4 | 7,072 | 514 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 2,571 | 6 | 99,951 | 20 |
| triage | claude-sonnet-5-6 | 2 | 2,055 | 4 | 46,350 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,750 | 4 | 47,048 | 33 |
| machine:bash _acceptance/xoa-db-thu-cho-dong-ket | claude-haiku-5-5 | 2 | 1,234 | 4 | 47,046 | 30 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,211 | 4 | 47,046 | 17 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,176 | 4 | 47,050 | 15 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,145 | 4 | 47,085 | 92 |
| machine:bash _acceptance/xoa-db-thu-cho-dong-ket | claude-haiku-5-5 | 2 | 1,145 | 4 | 47,043 | 27 |
| machine:bash _acceptance/xoa-db-thu-cho-dong-ket | claude-haiku-5-5 | 2 | 1,082 | 4 | 47,043 | 35 |
| machine:bash _acceptance/xoa-db-thu-cho-dong-ket | claude-haiku-5-5 | 2 | 1,045 | 4 | 47,045 | 27 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 661 | 4 | 7,072 | 342 |
| machine:cd pipeline && node --test scripts/xoa-d | claude-haiku-5-5 | 2 | 552 | 4 | 46,957 | 8 |
| capture:provenance | claude-sonnet-5-6 | 2 | 550 | 4 | 42,164 | 5 |


wall: 3422s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 24,585 | 1,087,026 | 167 | 06:25:24 | 06:28:11 |
| baseline | 1 | 6,782 | 111,330 | 152 | 06:25:24 | 06:27:56 |
| machine | 15 | 28,161 | 1,275,848 | 3351 | 06:25:24 | 07:21:14 |
| triage | 1 | 2,055 | 46,350 | 14 | 07:21:14 | 07:21:28 |
| capture | 1 | 550 | 42,164 | 5 | 07:21:28 | 07:21:33 |
| synthesize | 1 | 8,904 | 279,980 | 53 | 07:21:33 | 07:22:26 |

- **claude-sonnet-5-6**: 4 agent · 12 calls · out 18,291 · in 24 · cache_read 479,824 · cache_create 245,057
- **claude-opus-5-6**: 3 agent · 16 calls · out 24,585 · in 32 · cache_read 1,087,026 · cache_create 335,695
- **claude-haiku-5-5**: 15 agent · 44 calls · out 28,161 · in 88 · cache_read 1,275,848 · cache_create 871,655

