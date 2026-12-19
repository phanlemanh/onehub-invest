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

### S4 vòng 2 — wf_eaf962a0-1ef (34 agent, 75,561 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:conventions | claude-opus-5-5 | 15 | 9,752 | 30 | 999,680 | 98 |
| synthesize:report | claude-sonnet-5-5 | 6 | 9,632 | 12 | 355,340 | 60 |
| review:measurement | claude-opus-5-5 | 7 | 7,703 | 14 | 351,676 | 75 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,883 | 6 | 95,228 | 32 |
| review:bugs | claude-opus-5-5 | 8 | 4,834 | 16 | 431,431 | 50 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 3,812 | 12 | 179,216 | 646 |
| judge:E8:spec-alignment | claude-sonnet-5-5 | 2 | 2,396 | 4 | 41,972 | 22 |
| judge:E8:operational-feasibility | claude-sonnet-5-5 | 2 | 2,180 | 4 | 41,974 | 20 |
| triage | claude-sonnet-5-5 | 2 | 1,972 | 4 | 41,481 | 15 |
| judge:E10:domain-correctness | claude-sonnet-5-5 | 3 | 1,871 | 8 | 118,714 | 18 |
| judge:E8:domain-correctness | claude-sonnet-5-5 | 2 | 1,866 | 4 | 41,972 | 16 |
| judge:E12:domain-correctness | claude-sonnet-5-5 | 3 | 1,705 | 8 | 112,279 | 15 |
| judge:E10:operational-feasibility | claude-sonnet-5-5 | 3 | 1,580 | 8 | 118,718 | 14 |
| judge:E12:spec-alignment | claude-sonnet-5-5 | 3 | 1,541 | 8 | 116,071 | 15 |
| judge:E12:operational-feasibility | claude-sonnet-5-5 | 3 | 1,512 | 8 | 116,075 | 14 |
| machine:node --test _acceptance/anh-tin-chay-tha | claude-haiku-5-5 | 2 | 1,425 | 4 | 42,044 | 12 |
| refute:buoc-4.test.mjs | claude-sonnet-5-5 | 2 | 1,406 | 4 | 40,821 | 12 |
| judge:E10:spec-alignment | claude-sonnet-5-5 | 2 | 1,284 | 4 | 41,853 | 11 |
| judge:E9:domain-correctness | claude-sonnet-5-5 | 3 | 1,274 | 8 | 111,035 | 14 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,151 | 4 | 42,000 | 8 |
| judge:E9:operational-feasibility | claude-sonnet-5-5 | 2 | 1,128 | 4 | 41,772 | 11 |
| judge:E9:spec-alignment | claude-sonnet-5-5 | 2 | 1,088 | 4 | 41,770 | 11 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,024 | 4 | 41,995 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,002 | 4 | 41,888 | 7 |
| machine:node --test _acceptance/anh-tin-chay-tha | claude-haiku-5-5 | 2 | 948 | 4 | 41,995 | 9 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 867 | 4 | 41,930 | 54 |
| refute:evals.yaml | claude-sonnet-5-5 | 3 | 861 | 6 | 82,638 | 9 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 856 | 4 | 41,998 | 7 |
| machine:node --test _acceptance/anh-tin-chay-tha | claude-haiku-5-5 | 2 | 812 | 4 | 41,995 | 9 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 801 | 4 | 41,987 | 6 |
| machine:node --test _acceptance/anh-tin-chay-tha | claude-haiku-5-5 | 2 | 760 | 4 | 41,995 | 9 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 631 | 4 | 0 | 349 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 579 | 4 | 41,995 | 231 |
| capture:provenance | claude-sonnet-5-5 | 2 | 425 | 4 | 37,082 | 5 |


wall: 1412s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 4,883 | 95,228 | 32 | 05:58:08 | 05:58:40 |
| machine | 13 | 14,668 | 641,038 | 1317 | 05:58:08 | 06:20:05 |
| judge | 12 | 19,425 | 944,205 | 25 | 05:58:08 | 05:58:33 |
| review | 3 | 22,289 | 1,782,787 | 98 | 05:58:19 | 05:59:57 |
| triage | 1 | 1,972 | 41,481 | 15 | 06:20:06 | 06:20:21 |
| refute | 2 | 2,267 | 123,459 | 14 | 06:20:21 | 06:20:35 |
| capture | 1 | 425 | 37,082 | 5 | 06:20:35 | 06:20:40 |
| synthesize | 1 | 9,632 | 355,340 | 60 | 06:20:41 | 06:21:40 |

- **claude-opus-5-5**: 3 agent · 30 calls · out 22,289 · in 60 · cache_read 1,782,787 · cache_create 251,013
- **claude-sonnet-5-5**: 18 agent · 48 calls · out 38,604 · in 108 · cache_read 1,596,795 · cache_create 1,148,604
- **claude-haiku-5-5**: 13 agent · 30 calls · out 14,668 · in 60 · cache_read 641,038 · cache_create 601,570

