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

### S4 round 2 — wf_5823ed1c-dcb (37 agent, 175,013 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 37 | 40,077 | 74 | 2,234,058 | 3614 |
| review:bugs | claude-opus-5-5 | 29 | 27,390 | 62 | 3,228,400 | 304 |
| review:conventions | claude-opus-5-5 | 51 | 25,121 | 104 | 5,774,358 | 304 |
| review:measurement | claude-opus-5-5 | 21 | 18,602 | 48 | 2,173,454 | 204 |
| synthesize:report | claude-sonnet-5-5 | 4 | 14,840 | 8 | 193,246 | 86 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 9,533 | 6 | 97,974 | 129 |
| triage | claude-sonnet-5-5 | 2 | 4,890 | 4 | 39,779 | 32 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,177 | 4 | 36,389 | 137 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 4 | 2,522 | 8 | 80,421 | 754 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,933 | 4 | 36,390 | 8 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,824 | 4 | 36,390 | 281 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,739 | 4 | 6,994 | 414 |
| judge:E9:spec-alignment | claude-sonnet-5-5 | 3 | 1,616 | 6 | 83,379 | 14 |
| refute:sync-cloud.test.mjs | claude-sonnet-5-5 | 4 | 1,505 | 8 | 114,738 | 15 |
| judge:E9:operational-feasibility | claude-sonnet-5-5 | 3 | 1,385 | 6 | 81,835 | 12 |
| judge:E9:domain-correctness | claude-sonnet-5-5 | 3 | 1,367 | 6 | 77,361 | 11 |
| refute:dot-bien-ket-qua.txt | claude-sonnet-5-5 | 3 | 1,280 | 6 | 73,455 | 16 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,253 | 4 | 36,392 | 20 |
| refute:bai-anh-thanh-tin.itest.mjs | claude-sonnet-5-5 | 3 | 1,154 | 6 | 76,370 | 12 |
| refute:bai-anh-thanh-tin.mjs | claude-sonnet-5-5 | 2 | 1,115 | 4 | 31,927 | 12 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,086 | 4 | 6,994 | 472 |
| refute:do-dung.mjs | claude-sonnet-5-5 | 3 | 1,000 | 6 | 74,081 | 12 |
| refute:luat-7.mjs | claude-sonnet-5-5 | 4 | 887 | 8 | 112,532 | 12 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 885 | 4 | 6,994 | 525 |
| refute:bai-anh-thanh-tin.itest.mjs | claude-sonnet-5-5 | 2 | 845 | 4 | 35,092 | 9 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 841 | 4 | 36,390 | 213 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 821 | 4 | 36,384 | 5 |
| refute:do-may-thu.mjs | claude-sonnet-5-5 | 2 | 815 | 4 | 35,018 | 10 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 774 | 4 | 36,390 | 207 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 731 | 4 | 36,390 | 207 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 723 | 4 | 36,384 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 620 | 4 | 36,389 | 190 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 611 | 4 | 36,394 | 5 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 570 | 4 | 3,497 | 376 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 531 | 4 | 3,497 | 581 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 522 | 4 | 36,390 | 202 |
| capture:provenance | claude-sonnet-5-5 | 2 | 428 | 4 | 31,624 | 4 |


wall: 5824s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 9,533 | 97,974 | 129 | 14:25:44 | 14:27:53 |
| machine | 19 | 61,240 | 2,779,127 | 5686 | 14:25:44 | 16:00:30 |
| judge | 3 | 4,368 | 242,575 | 36 | 14:28:04 | 14:28:41 |
| review | 3 | 71,113 | 11,176,212 | 331 | 14:28:41 | 14:34:12 |
| triage | 1 | 4,890 | 39,779 | 32 | 16:00:30 | 16:01:01 |
| refute | 8 | 8,601 | 553,213 | 17 | 16:01:01 | 16:01:18 |
| capture | 1 | 428 | 31,624 | 4 | 16:01:18 | 16:01:22 |
| synthesize | 1 | 14,840 | 193,246 | 86 | 16:01:22 | 16:02:48 |

- **claude-haiku-5-5**: 19 agent · 75 calls · out 61,240 · in 150 · cache_read 2,779,127 · cache_create 912,752
- **claude-opus-5-5**: 3 agent · 101 calls · out 71,113 · in 214 · cache_read 11,176,212 · cache_create 492,118
- **claude-sonnet-5-5**: 15 agent · 43 calls · out 42,660 · in 86 · cache_read 1,158,411 · cache_create 675,508

