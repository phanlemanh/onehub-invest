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

### S4 round 3 — wf_1a3469c6-78e (31 agent, 290,077 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 53 | 55,592 | 106 | 4,006,412 | 5304 |
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 54 | 55,429 | 108 | 4,230,562 | 5412 |
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 39 | 36,006 | 78 | 2,407,611 | 3699 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4v - | claude-haiku-5-5 | 30 | 29,065 | 60 | 1,705,065 | 2838 |
| review:bugs | claude-opus-5-5 | 28 | 22,136 | 60 | 3,513,569 | 221 |
| review:conventions | claude-opus-5-5 | 27 | 15,660 | 56 | 2,579,431 | 163 |
| review:measurement | claude-opus-5-5 | 15 | 13,651 | 36 | 1,662,867 | 136 |
| synthesize:report | claude-sonnet-5-5 | 2 | 10,147 | 4 | 55,714 | 56 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4a - | claude-haiku-5-5 | 17 | 8,157 | 34 | 731,866 | 1726 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,024 | 6 | 103,961 | 150 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4s - | claude-haiku-5-5 | 16 | 6,453 | 32 | 657,743 | 1613 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4p - | claude-haiku-5-5 | 9 | 4,927 | 18 | 326,927 | 1180 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 3,415 | 8 | 94,259 | 621 |
| triage | claude-sonnet-5-5 | 2 | 3,160 | 4 | 42,325 | 22 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,978 | 4 | 41,840 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,731 | 4 | 41,844 | 8 |
| refute:sync-cloud-danh-ba.test.mjs | claude-sonnet-5-5 | 5 | 1,445 | 10 | 178,747 | 18 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,408 | 4 | 41,842 | 28 |
| judge:E13:operational-feasibility | claude-sonnet-5-5 | 2 | 1,160 | 4 | 41,601 | 10 |
| refute:projects.test.ts | claude-sonnet-5-5 | 3 | 1,137 | 6 | 85,412 | 13 |
| refute:sync-cloud.mjs | claude-sonnet-5-5 | 4 | 1,070 | 8 | 130,240 | 13 |
| judge:E13:domain-correctness | claude-sonnet-5-5 | 2 | 1,002 | 4 | 37,807 | 9 |
| judge:E13:spec-alignment | claude-sonnet-5-5 | 2 | 990 | 4 | 41,599 | 9 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 973 | 4 | 41,882 | 63 |
| refute:danh-ba-len-cloud-ddl.itest.mjs | claude-sonnet-5-5 | 3 | 958 | 6 | 83,351 | 9 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 908 | 4 | 41,839 | 227 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4d - | claude-haiku-5-5 | 2 | 899 | 4 | 41,842 | 137 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4o - | claude-haiku-5-5 | 2 | 799 | 4 | 41,838 | 182 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 728 | 4 | 7,054 | 596 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 660 | 4 | 7,054 | 353 |
| capture:provenance | claude-sonnet-5-5 | 2 | 409 | 4 | 37,038 | 5 |


wall: 7316s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,024 | 103,961 | 150 | 08:42:03 | 08:44:33 |
| machine | 17 | 209,128 | 14,467,480 | 7212 | 08:42:03 | 10:42:15 |
| judge | 3 | 3,152 | 121,007 | 12 | 08:42:03 | 08:42:15 |
| review | 3 | 51,447 | 7,755,867 | 223 | 08:42:03 | 08:45:46 |
| triage | 1 | 3,160 | 42,325 | 22 | 10:42:15 | 10:42:37 |
| refute | 4 | 4,610 | 477,750 | 20 | 10:42:37 | 10:42:58 |
| capture | 1 | 409 | 37,038 | 5 | 10:42:58 | 10:43:03 |
| synthesize | 1 | 10,147 | 55,714 | 56 | 10:43:03 | 10:43:59 |

- **claude-haiku-5-5**: 17 agent · 240 calls · out 209,128 · in 480 · cache_read 14,467,480 · cache_create 1,143,819
- **claude-opus-5-5**: 3 agent · 70 calls · out 51,447 · in 152 · cache_read 7,755,867 · cache_create 499,620
- **claude-sonnet-5-5**: 11 agent · 30 calls · out 29,502 · in 60 · cache_read 837,795 · cache_create 548,711

### S4 round 3 (chạy lại tại 5caf976e) — wf_8daf775c-fb6 (26 agent, 296,771 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 60 | 62,738 | 120 | 4,926,107 | 5646 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 53 | 51,342 | 106 | 3,852,087 | 5211 |
| machine:bash pipeline/scripts/danh-ba-cloud-db.s | claude-haiku-5-5 | 37 | 38,726 | 74 | 2,323,496 | 3621 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4v - | claude-haiku-5-5 | 30 | 28,960 | 60 | 1,706,277 | 2835 |
| review:conventions | claude-opus-5-5 | 39 | 26,264 | 78 | 4,699,931 | 271 |
| review:bugs | claude-opus-5-5 | 27 | 20,236 | 58 | 3,276,861 | 205 |
| review:measurement | claude-opus-5-5 | 13 | 12,386 | 30 | 1,238,142 | 124 |
| synthesize:report | claude-sonnet-5-5 | 2 | 11,362 | 4 | 57,987 | 63 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,118 | 6 | 104,161 | 165 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4s - | claude-haiku-5-5 | 18 | 6,554 | 36 | 762,210 | 1636 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4a - | claude-haiku-5-5 | 14 | 6,272 | 28 | 613,555 | 1709 |
| triage | claude-sonnet-5-5 | 2 | 4,591 | 4 | 43,484 | 32 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4p - | claude-haiku-5-5 | 13 | 4,154 | 26 | 525,293 | 1292 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,476 | 4 | 3,527 | 591 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,027 | 4 | 41,900 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,957 | 4 | 41,904 | 9 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,371 | 4 | 41,902 | 27 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4d - | claude-haiku-5-5 | 2 | 1,011 | 4 | 41,904 | 166 |
| machine:bash db/db-thu.sh oneinvest_suite_dn4o - | claude-haiku-5-5 | 2 | 1,000 | 4 | 41,900 | 212 |
| refute:so-route-danh-ba.mjs | claude-sonnet-5-5 | 3 | 990 | 6 | 82,525 | 10 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 984 | 4 | 41,942 | 47 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 885 | 4 | 3,527 | 577 |
| refute:dem-danh-ba-cloud.mjs | claude-sonnet-5-5 | 3 | 702 | 6 | 82,248 | 8 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 676 | 4 | 41,899 | 228 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 651 | 4 | 7,054 | 361 |
| capture:provenance | claude-sonnet-5-5 | 2 | 338 | 4 | 37,098 | 5 |


wall: 7174s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 8,118 | 104,161 | 165 | 10:48:31 | 10:51:16 |
| machine | 17 | 211,784 | 15,016,484 | 7062 | 10:48:31 | 12:46:13 |
| review | 3 | 58,886 | 9,214,934 | 271 | 10:48:31 | 10:53:02 |
| triage | 1 | 4,591 | 43,484 | 32 | 12:46:13 | 12:46:46 |
| refute | 2 | 1,692 | 164,773 | 10 | 12:46:46 | 12:46:56 |
| capture | 1 | 338 | 37,098 | 5 | 12:46:56 | 12:47:01 |
| synthesize | 1 | 11,362 | 57,987 | 63 | 12:47:02 | 12:48:05 |

- **claude-haiku-5-5**: 17 agent · 245 calls · out 211,784 · in 490 · cache_read 15,016,484 · cache_create 1,159,895
- **claude-opus-5-5**: 3 agent · 79 calls · out 58,886 · in 166 · cache_read 9,214,934 · cache_create 488,276
- **claude-sonnet-5-5**: 6 agent · 15 calls · out 26,101 · in 30 · cache_read 407,503 · cache_create 311,064

