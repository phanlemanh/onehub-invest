### S4 round 1 — wf_7ba8c9c3-f3a (34 agent, 115,757 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-5 | 14 | 19,870 | 32 | 1,232,143 | 201 |
| review:bugs | claude-opus-5-5 | 21 | 14,659 | 44 | 1,614,752 | 190 |
| synthesize:report | claude-sonnet-5-5 | 2 | 13,926 | 4 | 54,842 | 80 |
| review:conventions | claude-opus-5-5 | 20 | 11,150 | 44 | 1,539,948 | 132 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,978 | 6 | 96,182 | 47 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 15 | 7,052 | 30 | 543,508 | 1883 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 10 | 4,830 | 20 | 329,813 | 1111 |
| triage | claude-sonnet-5-5 | 2 | 4,772 | 4 | 39,424 | 32 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 3 | 2,684 | 6 | 45,001 | 645 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,590 | 4 | 36,312 | 207 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,058 | 4 | 36,313 | 9 |
| judge:E9:operational-feasibility | claude-sonnet-5-5 | 3 | 1,760 | 6 | 77,747 | 15 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,745 | 4 | 36,313 | 9 |
| judge:E9:spec-alignment | claude-sonnet-5-5 | 3 | 1,661 | 6 | 77,671 | 12 |
| refute:bai-anh-thanh-tin.itest.mjs | claude-sonnet-5-5 | 6 | 1,654 | 14 | 249,975 | 16 |
| refute:bai-anh-thanh-tin.test.mjs | claude-sonnet-5-5 | 5 | 1,547 | 10 | 200,967 | 16 |
| refute:bai-anh-thanh-tin.itest.mjs | claude-sonnet-5-5 | 4 | 1,491 | 8 | 107,932 | 15 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,300 | 4 | 36,315 | 24 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,156 | 4 | 36,313 | 281 |
| refute:bai-anh-thanh-tin.itest.mjs | claude-sonnet-5-5 | 4 | 1,084 | 8 | 112,353 | 12 |
| judge:E9:domain-correctness | claude-sonnet-5-5 | 2 | 993 | 4 | 32,230 | 8 |
| refute:bai-anh-thanh-tin.itest.mjs | claude-sonnet-5-5 | 3 | 986 | 6 | 87,561 | 11 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 814 | 4 | 36,313 | 216 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 792 | 4 | 36,313 | 213 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 752 | 4 | 36,313 | 212 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 683 | 4 | 36,313 | 215 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 682 | 4 | 36,313 | 218 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 680 | 4 | 36,313 | 202 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 678 | 4 | 3,497 | 461 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 622 | 4 | 36,317 | 5 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 593 | 4 | 36,307 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 572 | 4 | 36,312 | 129 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 519 | 4 | 36,307 | 4 |
| capture:provenance | claude-sonnet-5-5 | 2 | 424 | 4 | 31,547 | 5 |


wall: 3498s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,978 | 96,182 | 47 | 11:59:26 | 12:00:14 |
| machine | 19 | 30,802 | 1,466,506 | 3364 | 11:59:26 | 12:55:30 |
| judge | 3 | 4,414 | 187,648 | 35 | 12:00:23 | 12:00:58 |
| review | 3 | 45,679 | 4,386,843 | 323 | 12:00:58 | 12:06:21 |
| triage | 1 | 4,772 | 39,424 | 32 | 12:55:30 | 12:56:02 |
| refute | 5 | 6,762 | 758,788 | 18 | 12:56:02 | 12:56:20 |
| capture | 1 | 424 | 31,547 | 5 | 12:56:20 | 12:56:24 |
| synthesize | 1 | 13,926 | 54,842 | 80 | 12:56:24 | 12:57:44 |

- **claude-opus-5-5**: 3 agent · 55 calls · out 45,679 · in 120 · cache_read 4,386,843 · cache_create 354,511
- **claude-sonnet-5-5**: 12 agent · 39 calls · out 39,276 · in 80 · cache_read 1,168,431 · cache_create 572,291
- **claude-haiku-5-5**: 19 agent · 60 calls · out 30,802 · in 120 · cache_read 1,466,506 · cache_create 803,358

