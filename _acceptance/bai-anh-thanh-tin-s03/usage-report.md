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

### S4 round 3 — wf_fff7159f-c1b (27 agent, 176,578 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 45 | 47,608 | 90 | 2,967,532 | 4106 |
| review:bugs | claude-opus-5-5 | 46 | 33,726 | 96 | 6,472,043 | 359 |
| review:conventions | claude-opus-5-5 | 56 | 25,498 | 118 | 6,407,814 | 290 |
| review:measurement | claude-opus-5-5 | 14 | 16,184 | 30 | 1,344,393 | 160 |
| synthesize:report | claude-sonnet-5-5 | 2 | 11,778 | 4 | 54,381 | 68 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 9,593 | 6 | 97,903 | 222 |
| triage | claude-sonnet-5-5 | 2 | 5,324 | 4 | 38,750 | 37 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 11 | 4,378 | 22 | 369,920 | 971 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 6 | 3,650 | 12 | 165,146 | 872 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 2,243 | 8 | 80,615 | 628 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,906 | 4 | 36,338 | 8 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 5 | 1,816 | 10 | 122,736 | 727 |
| refute:sync-cloud.mjs | claude-sonnet-5-5 | 4 | 1,330 | 8 | 110,288 | 12 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,282 | 4 | 36,340 | 20 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,253 | 4 | 6,994 | 422 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,155 | 4 | 6,994 | 328 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 972 | 4 | 6,994 | 322 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 923 | 4 | 6,994 | 329 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 841 | 4 | 36,328 | 304 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 778 | 4 | 36,337 | 200 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 722 | 4 | 6,994 | 324 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 716 | 4 | 36,342 | 5 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 700 | 4 | 36,332 | 5 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 624 | 4 | 36,332 | 5 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 593 | 4 | 36,337 | 129 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 555 | 4 | 6,994 | 562 |
| capture:provenance | claude-sonnet-5-5 | 2 | 430 | 4 | 31,572 | 5 |


wall: 6492s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 19 | 72,715 | 4,038,599 | 6370 | 22:23:08 | 00:09:19 |
| baseline | 1 | 9,593 | 97,903 | 222 | 22:23:08 | 22:26:50 |
| review | 3 | 75,408 | 14,224,250 | 450 | 22:27:00 | 22:34:30 |
| triage | 1 | 5,324 | 38,750 | 37 | 00:09:19 | 00:09:55 |
| refute | 1 | 1,330 | 110,288 | 12 | 00:09:55 | 00:10:08 |
| capture | 1 | 430 | 31,572 | 5 | 00:10:08 | 00:10:12 |
| synthesize | 1 | 11,778 | 54,381 | 68 | 00:10:12 | 00:11:20 |

- **claude-haiku-5-5**: 19 agent · 99 calls · out 72,715 · in 198 · cache_read 4,038,599 · cache_create 1,046,272
- **claude-opus-5-5**: 3 agent · 116 calls · out 75,408 · in 244 · cache_read 14,224,250 · cache_create 538,919
- **claude-sonnet-5-5**: 5 agent · 13 calls · out 28,455 · in 26 · cache_read 332,894 · cache_create 249,952

### Vòng 5 (M5, wf_7738b9d3-c6a) — wf_7738b9d3-c6a (27 agent, 81,471 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 23 | 15,441 | 46 | 1,877,161 | 162 |
| review:measurement | claude-opus-5-5 | 13 | 10,823 | 26 | 1,049,402 | 106 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,715 | 4 | 54,471 | 52 |
| review:conventions | claude-opus-5-5 | 20 | 9,266 | 40 | 1,379,820 | 98 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,307 | 6 | 101,095 | 43 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 6 | 3,628 | 12 | 172,599 | 942 |
| triage | claude-sonnet-5-5 | 2 | 3,209 | 4 | 41,341 | 24 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,328 | 10 | 131,521 | 790 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,074 | 4 | 40,871 | 9 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 4 | 1,885 | 8 | 88,535 | 694 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,818 | 4 | 40,875 | 8 |
| judge:E9:spec-alignment | claude-sonnet-5-5 | 4 | 1,263 | 8 | 129,233 | 12 |
| judge:E9:domain-correctness | claude-sonnet-5-5 | 3 | 1,195 | 6 | 80,659 | 11 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 1,152 | 4 | 6,988 | 516 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,112 | 4 | 40,873 | 26 |
| judge:E9:operational-feasibility | claude-sonnet-5-5 | 3 | 1,029 | 6 | 84,583 | 10 |
| refute:bai-anh-thanh-tin.test.mjs | claude-sonnet-5-5 | 3 | 990 | 6 | 78,710 | 10 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 781 | 4 | 6,988 | 354 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 771 | 4 | 40,594 | 262 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 751 | 4 | 40,594 | 262 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 735 | 4 | 40,594 | 256 |
| machine:bash _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 699 | 4 | 40,594 | 225 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 631 | 4 | 40,870 | 145 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 533 | 4 | 3,494 | 441 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 526 | 4 | 40,588 | 5 |
| machine:node _acceptance/bai-anh-thanh-tin-s03/p | claude-haiku-5-5 | 2 | 485 | 4 | 40,588 | 4 |
| capture:provenance | claude-sonnet-5-5 | 2 | 324 | 4 | 36,100 | 4 |


wall: 1509s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 35,530 | 4,306,383 | 168 | 23:49:45 | 23:52:33 |
| baseline | 1 | 8,307 | 101,095 | 43 | 23:49:45 | 23:50:29 |
| judge | 3 | 3,487 | 294,475 | 13 | 23:49:45 | 23:49:59 |
| machine | 16 | 19,909 | 817,166 | 1418 | 23:49:45 | 00:13:24 |
| triage | 1 | 3,209 | 41,341 | 24 | 00:13:24 | 00:13:48 |
| refute | 1 | 990 | 78,710 | 10 | 00:13:48 | 00:13:58 |
| capture | 1 | 324 | 36,100 | 4 | 00:13:58 | 00:14:02 |
| synthesize | 1 | 9,715 | 54,471 | 52 | 00:14:02 | 00:14:54 |

- **claude-opus-5-5**: 3 agent · 56 calls · out 35,530 · in 112 · cache_read 4,306,383 · cache_create 343,348
- **claude-sonnet-5-5**: 8 agent · 22 calls · out 26,032 · in 44 · cache_read 606,192 · cache_create 385,248
- **claude-haiku-5-5**: 16 agent · 41 calls · out 19,909 · in 82 · cache_read 817,166 · cache_create 813,433

