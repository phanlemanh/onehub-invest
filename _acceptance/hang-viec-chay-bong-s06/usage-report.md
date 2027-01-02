### S4 round 1 — wf_3033e24d-16c (24 agent, 107,527 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:measurement | claude-opus-5-6 | 6 | 15,123 | 12 | 585,744 | 130 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 15 | 14,893 | 30 | 814,778 | 1176 |
| review:conventions | claude-opus-5-6 | 8 | 13,086 | 16 | 930,207 | 117 |
| synthesize:report | claude-sonnet-5-6 | 4 | 13,037 | 8 | 234,438 | 72 |
| review:bugs | claude-opus-5-6 | 6 | 12,874 | 12 | 476,496 | 118 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 6,628 | 6 | 110,365 | 87 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 10 | 4,607 | 20 | 405,793 | 1309 |
| triage | claude-sonnet-5-6 | 2 | 4,158 | 4 | 49,712 | 26 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 3,120 | 10 | 152,755 | 740 |
| refute:doi-chieu.mjs | claude-sonnet-5-6 | 4 | 2,891 | 8 | 176,394 | 23 |
| machine:bash db/db-thu.sh oneinvest_suite_slm -- | claude-haiku-5-5 | 2 | 2,342 | 4 | 46,730 | 29 |
| machine:node --test pipeline/scripts/hang-viec-b | claude-haiku-5-5 | 2 | 2,259 | 4 | 43,152 | 10 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,061 | 4 | 46,702 | 262 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,014 | 4 | 46,703 | 9 |
| machine:bash db/db-thu.sh oneinvest_suite_hvb -- | claude-haiku-5-5 | 2 | 1,359 | 4 | 46,728 | 54 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,340 | 4 | 46,705 | 34 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 1,166 | 4 | 46,693 | 36 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 754 | 4 | 46,707 | 6 |
| machine:bash _acceptance/so-luot-chay-moi-job/pr | claude-haiku-5-5 | 2 | 747 | 4 | 46,698 | 24 |
| machine:bash _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 738 | 4 | 46,694 | 7 |
| machine:bash _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 656 | 4 | 46,697 | 15 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 646 | 4 | 46,745 | 86 |
| machine:node _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 637 | 4 | 46,694 | 6 |
| capture:provenance | claude-sonnet-5-6 | 2 | 391 | 4 | 41,900 | 4 |


wall: 3927s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 41,083 | 1,992,447 | 132 | 20:02:26 | 20:04:38 |
| machine | 16 | 39,339 | 1,976,974 | 3801 | 20:02:26 | 21:05:47 |
| baseline | 1 | 6,628 | 110,365 | 87 | 20:02:26 | 20:03:54 |
| triage | 1 | 4,158 | 49,712 | 26 | 21:05:48 | 21:06:13 |
| refute | 1 | 2,891 | 176,394 | 23 | 21:06:13 | 21:06:36 |
| capture | 1 | 391 | 41,900 | 4 | 21:06:36 | 21:06:41 |
| synthesize | 1 | 13,037 | 234,438 | 72 | 21:06:41 | 21:07:53 |

- **claude-opus-5-6**: 3 agent · 20 calls · out 41,083 · in 40 · cache_read 1,992,447 · cache_create 535,501
- **claude-haiku-5-5**: 16 agent · 56 calls · out 39,339 · in 112 · cache_read 1,976,974 · cache_create 848,292
- **claude-sonnet-5-6**: 5 agent · 15 calls · out 27,105 · in 30 · cache_read 612,809 · cache_create 326,341

### S4 round 2 — wf_777642ac-09f (26 agent, 128,635 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 27 | 26,273 | 54 | 1,676,980 | 2440 |
| review:bugs | claude-opus-5-6 | 7 | 19,515 | 14 | 721,861 | 169 |
| synthesize:report | claude-sonnet-5-6 | 5 | 14,608 | 10 | 352,853 | 79 |
| review:measurement | claude-opus-5-6 | 7 | 12,870 | 14 | 824,805 | 109 |
| review:conventions | claude-opus-5-6 | 12 | 12,500 | 26 | 2,033,095 | 115 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 7,056 | 6 | 110,920 | 95 |
| triage | claude-sonnet-5-6 | 2 | 5,590 | 4 | 51,209 | 33 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 8 | 4,603 | 16 | 304,221 | 1031 |
| refute:bao-cao.mjs | claude-sonnet-5-6 | 5 | 3,509 | 10 | 261,042 | 27 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,031 | 4 | 46,854 | 259 |
| machine:bash db/db-thu.sh oneinvest_suite_slm -- | claude-haiku-5-5 | 2 | 2,333 | 4 | 46,879 | 32 |
| refute:185_hang_viec.sql | claude-sonnet-5-6 | 3 | 2,308 | 6 | 101,503 | 17 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 1,980 | 6 | 52,080 | 658 |
| refute:185_hang_viec.sql | claude-sonnet-5-6 | 2 | 1,791 | 4 | 42,531 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,580 | 4 | 46,857 | 34 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,202 | 4 | 46,855 | 11 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,157 | 4 | 46,894 | 73 |
| machine:bash _acceptance/so-luot-chay-moi-job/pr | claude-haiku-5-5 | 2 | 1,040 | 4 | 46,847 | 27 |
| machine:bash _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 998 | 4 | 46,846 | 19 |
| machine:node --test pipeline/scripts/hang-viec-b | claude-haiku-5-5 | 2 | 822 | 4 | 43,232 | 6 |
| machine:bash db/db-thu.sh oneinvest_suite_hvb -- | claude-haiku-5-5 | 2 | 751 | 4 | 46,877 | 53 |
| machine:bash _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 709 | 4 | 46,774 | 7 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 703 | 4 | 3,536 | 424 |
| machine:node _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 656 | 4 | 46,774 | 7 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 653 | 4 | 46,859 | 11 |
| capture:provenance | claude-sonnet-5-6 | 2 | 397 | 4 | 41,980 | 4 |


wall: 5225s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 16 | 48,491 | 2,595,365 | 5081 | 22:06:31 | 23:31:11 |
| review | 3 | 44,885 | 3,579,761 | 171 | 22:06:31 | 22:09:21 |
| baseline | 1 | 7,056 | 110,920 | 95 | 22:06:31 | 22:08:06 |
| triage | 1 | 5,590 | 51,209 | 33 | 23:31:11 | 23:31:44 |
| refute | 3 | 7,608 | 405,076 | 28 | 23:31:44 | 23:32:12 |
| capture | 1 | 397 | 41,980 | 4 | 23:32:12 | 23:32:16 |
| synthesize | 1 | 14,608 | 352,853 | 79 | 23:32:16 | 23:33:35 |

- **claude-haiku-5-5**: 16 agent · 64 calls · out 48,491 · in 128 · cache_read 2,595,365 · cache_create 903,545
- **claude-opus-5-6**: 3 agent · 26 calls · out 44,885 · in 54 · cache_read 3,579,761 · cache_create 662,444
- **claude-sonnet-5-6**: 7 agent · 22 calls · out 35,259 · in 44 · cache_read 962,038 · cache_create 480,885

### S4 round 3 — wf_8ad18817-eee (26 agent, 176,132 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 76 | 76,879 | 152 | 7,144,974 | 7726 |
| review:bugs | claude-opus-5-6 | 6 | 20,075 | 12 | 581,727 | 180 |
| synthesize:report | claude-sonnet-5-6 | 5 | 16,054 | 10 | 379,496 | 87 |
| review:measurement | claude-opus-5-6 | 6 | 14,855 | 12 | 652,697 | 123 |
| review:conventions | claude-opus-5-6 | 6 | 10,551 | 12 | 498,316 | 88 |
| triage | claude-sonnet-5-6 | 2 | 5,962 | 4 | 52,978 | 35 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 9 | 5,312 | 18 | 417,624 | 1236 |
| machine:node --test pipeline/scripts/hang-viec-b | claude-haiku-5-5 | 2 | 2,742 | 4 | 46,807 | 12 |
| refute:hang-viec-bong.test.mjs | claude-sonnet-5-6 | 4 | 2,683 | 8 | 157,051 | 21 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 2,663 | 12 | 206,448 | 862 |
| refute:dot.mjs | claude-sonnet-5-6 | 3 | 2,299 | 6 | 104,833 | 17 |
| refute:185_hang_viec.sql | claude-sonnet-5-6 | 3 | 2,115 | 6 | 97,533 | 16 |
| refute:185_hang_viec.sql | claude-sonnet-5-6 | 3 | 1,950 | 6 | 99,481 | 16 |
| machine:bash db/db-thu.sh oneinvest_suite_hvb -- | claude-haiku-5-5 | 2 | 1,727 | 4 | 46,916 | 64 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,593 | 4 | 46,896 | 27 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,121 | 4 | 46,933 | 82 |
| machine:bash _acceptance/so-luot-chay-moi-job/pr | claude-haiku-5-5 | 2 | 1,096 | 4 | 46,886 | 35 |
| machine:bash _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 994 | 4 | 46,885 | 25 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 838 | 4 | 46,894 | 12 |
| machine:bash _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 773 | 4 | 46,813 | 7 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 737 | 4 | 7,072 | 459 |
| machine:bash db/db-thu.sh oneinvest_suite_slm -- | claude-haiku-5-5 | 2 | 694 | 4 | 46,918 | 32 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 692 | 4 | 46,898 | 14 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 667 | 4 | 46,893 | 265 |
| machine:node _acceptance/hang-viec-chay-bong-s06 | claude-haiku-5-5 | 2 | 633 | 4 | 46,813 | 7 |
| capture:provenance | claude-sonnet-5-6 | 2 | 427 | 4 | 42,019 | 5 |


wall: 11000s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 16 | 99,161 | 8,338,670 | 10851 | 01:48:37 | 04:49:28 |
| review | 3 | 45,481 | 1,732,740 | 181 | 01:48:37 | 01:51:38 |
| triage | 1 | 5,962 | 52,978 | 35 | 04:49:28 | 04:50:03 |
| refute | 4 | 9,047 | 458,898 | 23 | 04:50:03 | 04:50:25 |
| capture | 1 | 427 | 42,019 | 5 | 04:50:25 | 04:50:30 |
| synthesize | 1 | 16,054 | 379,496 | 87 | 04:50:30 | 04:51:57 |

- **claude-haiku-5-5**: 16 agent · 117 calls · out 99,161 · in 234 · cache_read 8,338,670 · cache_create 962,980
- **claude-opus-5-6**: 3 agent · 18 calls · out 45,481 · in 36 · cache_read 1,732,740 · cache_create 577,094
- **claude-sonnet-5-6**: 7 agent · 22 calls · out 31,490 · in 44 · cache_read 933,391 · cache_create 468,419

