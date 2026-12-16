### S4 round 1 — wf_243043e4-6f8 (28 agent, 140,207 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 43 | 25,524 | 90 | 5,303,080 | 268 |
| review:conventions | claude-opus-5-5 | 45 | 20,481 | 96 | 5,466,900 | 219 |
| synthesize:report | claude-sonnet-5-5 | 2 | 13,956 | 4 | 69,129 | 78 |
| review:measurement | claude-opus-5-5 | 9 | 13,160 | 22 | 721,328 | 125 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,326 | 6 | 101,736 | 43 |
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 16 | 6,765 | 32 | 707,393 | 1825 |
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 16 | 6,759 | 32 | 690,732 | 1879 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 17 | 6,356 | 34 | 705,075 | 1850 |
| triage | claude-sonnet-5-5 | 2 | 6,043 | 4 | 45,554 | 41 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4v - | claude-haiku-5-5 | 14 | 5,632 | 28 | 562,894 | 1696 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 7 | 3,312 | 14 | 225,485 | 713 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4s - | claude-haiku-5-5 | 10 | 3,085 | 20 | 361,961 | 1073 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 2,448 | 8 | 93,515 | 654 |
| refute:173_danh_ba_len_cloud.sql | claude-sonnet-5-5 | 5 | 2,152 | 10 | 176,096 | 20 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,081 | 4 | 41,786 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,711 | 4 | 41,790 | 8 |
| judge:E13:domain-correctness | claude-sonnet-5-5 | 3 | 1,710 | 8 | 89,406 | 14 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,682 | 4 | 41,785 | 230 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4a - | claude-haiku-5-5 | 2 | 1,594 | 4 | 41,853 | 93 |
| judge:E13:operational-feasibility | claude-sonnet-5-5 | 3 | 1,473 | 8 | 93,202 | 12 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4p - | claude-haiku-5-5 | 2 | 1,450 | 4 | 41,823 | 87 |
| judge:E13:spec-alignment | claude-sonnet-5-5 | 2 | 1,256 | 4 | 41,571 | 10 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,115 | 4 | 41,788 | 32 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4d - | claude-haiku-5-5 | 2 | 923 | 4 | 41,817 | 109 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4o - | claude-haiku-5-5 | 2 | 861 | 4 | 41,813 | 144 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 547 | 4 | 0 | 470 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 487 | 4 | 41,828 | 41 |
| capture:provenance | claude-sonnet-5-5 | 2 | 318 | 4 | 36,980 | 4 |


wall: 4154s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 7,326 | 101,736 | 43 | 04:22:23 | 04:23:06 |
| machine | 17 | 46,808 | 3,723,338 | 4009 | 04:22:23 | 05:29:13 |
| judge | 3 | 4,439 | 224,179 | 14 | 04:22:23 | 04:22:37 |
| review | 3 | 59,165 | 11,491,308 | 270 | 04:22:23 | 04:26:53 |
| triage | 1 | 6,043 | 45,554 | 41 | 05:29:13 | 05:29:54 |
| refute | 1 | 2,152 | 176,096 | 20 | 05:29:54 | 05:30:14 |
| capture | 1 | 318 | 36,980 | 4 | 05:30:14 | 05:30:19 |
| synthesize | 1 | 13,956 | 69,129 | 78 | 05:30:19 | 05:31:38 |

- **claude-opus-5-5**: 3 agent · 97 calls · out 59,165 · in 208 · cache_read 11,491,308 · cache_create 482,424
- **claude-sonnet-5-5**: 8 agent · 22 calls · out 34,234 · in 48 · cache_read 653,674 · cache_create 432,312
- **claude-haiku-5-5**: 17 agent · 104 calls · out 46,808 · in 208 · cache_read 3,723,338 · cache_create 1,009,107

### S4 round 2 — wf_0148352c-50d (30 agent, 297,649 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 52 | 57,677 | 104 | 4,048,850 | 4864 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 47 | 48,236 | 94 | 3,335,592 | 4509 |
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 35 | 36,711 | 70 | 2,151,188 | 3464 |
| review:bugs | claude-opus-5-5 | 46 | 35,867 | 92 | 6,228,980 | 353 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4v - | claude-haiku-5-5 | 28 | 27,306 | 56 | 1,561,396 | 2728 |
| review:conventions | claude-opus-5-5 | 26 | 15,476 | 56 | 2,781,413 | 161 |
| review:measurement | claude-opus-5-5 | 16 | 14,605 | 36 | 1,475,447 | 141 |
| synthesize:report | claude-sonnet-5-5 | 2 | 12,920 | 4 | 61,581 | 72 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,987 | 6 | 107,485 | 226 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4a - | claude-haiku-5-5 | 13 | 5,540 | 26 | 502,744 | 1524 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4s - | claude-haiku-5-5 | 13 | 5,235 | 26 | 513,708 | 1526 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4p - | claude-haiku-5-5 | 13 | 5,203 | 26 | 517,128 | 1176 |
| triage | claude-sonnet-5-5 | 2 | 4,737 | 4 | 44,100 | 34 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,590 | 4 | 3,527 | 559 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,045 | 4 | 3,527 | 566 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,854 | 4 | 41,815 | 232 |
| judge:E13:domain-correctness | claude-sonnet-5-5 | 3 | 1,693 | 8 | 93,783 | 14 |
| judge:E13:operational-feasibility | claude-sonnet-5-5 | 3 | 1,632 | 8 | 93,787 | 14 |
| judge:E13:spec-alignment | claude-sonnet-5-5 | 2 | 1,349 | 4 | 41,604 | 12 |
| refute:properties-ban-chieu.test.ts | claude-sonnet-5-5 | 5 | 1,262 | 10 | 174,894 | 15 |
| refute:sync-cloud-danh-ba.test.mjs | claude-sonnet-5-5 | 3 | 1,082 | 6 | 83,716 | 11 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,061 | 4 | 41,818 | 25 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4d - | claude-haiku-5-5 | 2 | 1,052 | 4 | 41,847 | 183 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,041 | 4 | 41,816 | 6 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 940 | 4 | 41,858 | 42 |
| refute:properties-ban-chieu.test.ts | claude-sonnet-5-5 | 2 | 581 | 4 | 37,164 | 6 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4o - | claude-haiku-5-5 | 2 | 562 | 4 | 41,843 | 227 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 559 | 4 | 7,054 | 344 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 519 | 4 | 41,820 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 327 | 4 | 37,014 | 4 |


wall: 6417s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 7,987 | 107,485 | 226 | 05:49:17 | 05:53:04 |
| machine | 17 | 198,131 | 12,937,531 | 6290 | 05:49:17 | 07:34:08 |
| judge | 3 | 4,674 | 229,174 | 14 | 05:49:18 | 05:49:32 |
| review | 3 | 65,948 | 10,485,840 | 353 | 05:49:18 | 05:55:11 |
| triage | 1 | 4,737 | 44,100 | 34 | 07:34:08 | 07:34:41 |
| refute | 3 | 2,925 | 295,774 | 16 | 07:34:42 | 07:34:58 |
| capture | 1 | 327 | 37,014 | 4 | 07:34:58 | 07:35:02 |
| synthesize | 1 | 12,920 | 61,581 | 72 | 07:35:02 | 07:36:14 |

- **claude-haiku-5-5**: 17 agent · 221 calls · out 198,131 · in 442 · cache_read 12,937,531 · cache_create 1,125,233
- **claude-opus-5-5**: 3 agent · 88 calls · out 65,948 · in 184 · cache_read 10,485,840 · cache_create 493,597
- **claude-sonnet-5-5**: 10 agent · 27 calls · out 33,570 · in 58 · cache_read 775,128 · cache_create 499,364

