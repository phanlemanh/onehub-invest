### S4 round 1 — wf_568aafc2-e99 (21 agent, 95,762 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| ui:E10 | claude-sonnet-5-5 | 39 | 24,625 | 78 | 4,245,617 | 836 |
| review:bugs | claude-opus-5-5 | 15 | 10,109 | 34 | 1,057,457 | 104 |
| synthesize:report | claude-sonnet-5-5 | 2 | 8,801 | 4 | 51,982 | 47 |
| review:measurement | claude-opus-5-5 | 10 | 7,022 | 22 | 620,228 | 73 |
| review:conventions | claude-opus-5-5 | 13 | 6,639 | 26 | 872,652 | 69 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 17 | 6,339 | 34 | 638,620 | 1848 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 5,010 | 6 | 88,290 | 33 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 5 | 3,628 | 10 | 125,448 | 717 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 3,269 | 12 | 166,466 | 646 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,955 | 4 | 38,934 | 180 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,578 | 4 | 6,762 | 388 |
| machine:cd pipeline && bash ../db/db-thu.sh onei | claude-haiku-5-5 | 2 | 2,570 | 4 | 38,657 | 186 |
| triage | claude-sonnet-5-5 | 2 | 2,422 | 4 | 38,587 | 18 |
| machine:node pipeline/scripts/gia-tot-toa-ranh-g | claude-haiku-5-5 | 2 | 2,096 | 4 | 38,801 | 220 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,999 | 4 | 38,935 | 9 |
| machine:bash pipeline/scripts/gia-tot-toa-db.sh | claude-haiku-5-5 | 2 | 1,538 | 4 | 6,762 | 516 |
| refute:gia-tot-toa-doc.test.tsx | claude-sonnet-5-5 | 5 | 1,374 | 10 | 160,847 | 14 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,198 | 4 | 38,629 | 38 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 659 | 4 | 38,939 | 5 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 605 | 4 | 38,646 | 79 |
| capture:provenance | claude-sonnet-5-5 | 2 | 326 | 4 | 34,277 | 5 |


wall: 3914s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 5,010 | 88,290 | 33 | 20:20:55 | 20:21:27 |
| ui | 1 | 24,625 | 4,245,617 | 836 | 20:20:55 | 20:34:51 |
| machine | 12 | 29,434 | 1,215,599 | 3831 | 20:20:55 | 21:24:46 |
| review | 3 | 23,770 | 2,550,337 | 105 | 20:20:55 | 20:22:40 |
| triage | 1 | 2,422 | 38,587 | 18 | 21:24:46 | 21:25:04 |
| refute | 1 | 1,374 | 160,847 | 14 | 21:25:04 | 21:25:17 |
| capture | 1 | 326 | 34,277 | 5 | 21:25:17 | 21:25:22 |
| synthesize | 1 | 8,801 | 51,982 | 47 | 21:25:22 | 21:26:09 |

- **claude-sonnet-5-5**: 6 agent · 53 calls · out 42,558 · in 106 · cache_read 4,619,600 · cache_create 389,599
- **claude-opus-5-5**: 3 agent · 38 calls · out 23,770 · in 82 · cache_read 2,550,337 · cache_create 304,360
- **claude-haiku-5-5**: 12 agent · 46 calls · out 29,434 · in 92 · cache_read 1,215,599 · cache_create 609,218

### S4 round 2 (M5) — wf_1cf8acf9-20c (21 agent, 128,892 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 39 | 37,612 | 78 | 2,950,648 | 3659 |
| ui:E10 | claude-sonnet-5-5 | 52 | 30,262 | 104 | 5,838,813 | 1078 |
| review:bugs | claude-opus-5-5 | 17 | 10,640 | 36 | 1,331,469 | 111 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,957 | 4 | 50,393 | 43 |
| review:measurement | claude-opus-5-5 | 9 | 7,499 | 20 | 590,193 | 75 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 5,565 | 6 | 89,990 | 93 |
| review:conventions | claude-opus-5-5 | 7 | 4,215 | 14 | 353,237 | 44 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 6 | 4,158 | 12 | 168,088 | 833 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 4 | 3,113 | 8 | 82,633 | 636 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,973 | 4 | 3,381 | 337 |
| triage | claude-sonnet-5-5 | 2 | 2,353 | 4 | 38,081 | 19 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,026 | 4 | 38,966 | 9 |
| machine:node pipeline/scripts/gia-tot-toa-ranh-g | claude-haiku-5-5 | 2 | 1,887 | 4 | 38,832 | 297 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,691 | 4 | 38,970 | 8 |
| machine:bash pipeline/scripts/gia-tot-toa-db.sh | claude-haiku-5-5 | 2 | 1,642 | 4 | 6,762 | 583 |
| refute:deals-toa.ts | claude-sonnet-5-5 | 6 | 1,553 | 12 | 213,486 | 20 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,089 | 4 | 38,968 | 38 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 909 | 4 | 38,677 | 113 |
| machine:cd pipeline && bash ../db/db-thu.sh onei | claude-haiku-5-5 | 2 | 694 | 4 | 38,688 | 240 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 651 | 4 | 38,965 | 167 |
| capture:provenance | claude-sonnet-5-5 | 2 | 403 | 4 | 34,308 | 5 |


wall: 5773s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| baseline | 1 | 5,565 | 89,990 | 93 | 07:34:09 | 07:35:42 |
| machine | 12 | 58,445 | 3,483,578 | 5686 | 07:34:09 | 09:08:55 |
| ui | 1 | 30,262 | 5,838,813 | 1078 | 07:34:09 | 07:52:06 |
| review | 3 | 22,354 | 2,274,899 | 112 | 07:34:09 | 07:36:00 |
| triage | 1 | 2,353 | 38,081 | 19 | 09:08:55 | 09:09:14 |
| refute | 1 | 1,553 | 213,486 | 20 | 09:09:14 | 09:09:34 |
| capture | 1 | 403 | 34,308 | 5 | 09:09:34 | 09:09:39 |
| synthesize | 1 | 7,957 | 50,393 | 43 | 09:09:39 | 09:10:22 |

- **claude-haiku-5-5**: 12 agent · 67 calls · out 58,445 · in 134 · cache_read 3,483,578 · cache_create 650,191
- **claude-sonnet-5-5**: 6 agent · 67 calls · out 48,093 · in 134 · cache_read 6,265,071 · cache_create 405,948
- **claude-opus-5-5**: 3 agent · 33 calls · out 22,354 · in 70 · cache_read 2,274,899 · cache_create 294,975

### S4 round 3 (M5, BLOCKED) — wf_b5821c69-cdc (16 agent, 58,501 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| ui:E10 | claude-sonnet-5-5 | 33 | 21,179 | 66 | 3,742,551 | 670 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 16 | 8,251 | 32 | 775,627 | 1780 |
| synthesize:report | claude-sonnet-5-5 | 5 | 7,306 | 10 | 239,930 | 49 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 8 | 4,299 | 16 | 248,996 | 941 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 8 | 3,897 | 16 | 251,999 | 1026 |
| review:conventions | claude-opus-5-5 | 7 | 2,756 | 14 | 287,631 | 30 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,898 | 4 | 38,943 | 9 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,744 | 4 | 38,947 | 8 |
| review:bugs | claude-opus-5-5 | 6 | 1,562 | 12 | 221,897 | 18 |
| triage | claude-sonnet-5-5 | 3 | 1,493 | 6 | 83,128 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,169 | 4 | 38,637 | 54 |
| review:measurement | claude-opus-5-5 | 3 | 939 | 6 | 82,210 | 11 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 582 | 4 | 38,942 | 262 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 580 | 4 | 38,622 | 79 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 523 | 4 | 6,762 | 394 |
| capture:provenance | claude-sonnet-5-5 | 2 | 323 | 4 | 34,285 | 4 |


wall: 4539s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 9 | 22,943 | 1,477,475 | 4473 | 09:55:00 | 11:09:33 |
| ui | 1 | 21,179 | 3,742,551 | 670 | 09:55:00 | 10:06:09 |
| review | 3 | 5,257 | 591,738 | 30 | 09:55:00 | 09:55:30 |
| triage | 1 | 1,493 | 83,128 | 13 | 11:09:33 | 11:09:45 |
| capture | 1 | 323 | 34,285 | 4 | 11:09:45 | 11:09:50 |
| synthesize | 1 | 7,306 | 239,930 | 49 | 11:09:50 | 11:10:38 |

- **claude-sonnet-5-5**: 4 agent · 43 calls · out 30,301 · in 86 · cache_read 4,099,894 · cache_create 317,147
- **claude-haiku-5-5**: 9 agent · 44 calls · out 22,943 · in 88 · cache_read 1,477,475 · cache_create 489,181
- **claude-opus-5-5**: 3 agent · 16 calls · out 5,257 · in 32 · cache_read 591,738 · cache_create 142,494

### S4 round 4 (M5) — wf_db53cce8-86d (15 agent, 82,623 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 39 | 37,787 | 78 | 2,855,185 | 3630 |
| ui:E10 | claude-sonnet-5-5 | 32 | 18,321 | 64 | 3,402,378 | 447 |
| synthesize:report | claude-sonnet-5-5 | 3 | 5,583 | 6 | 108,328 | 35 |
| review:measurement | claude-opus-5-5 | 13 | 4,178 | 26 | 598,221 | 46 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 5 | 3,644 | 10 | 125,814 | 745 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 2,653 | 10 | 125,460 | 808 |
| review:bugs | claude-opus-5-5 | 7 | 2,131 | 14 | 275,084 | 24 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,820 | 4 | 38,937 | 8 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,660 | 4 | 38,941 | 8 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,212 | 4 | 38,939 | 25 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,110 | 4 | 38,648 | 58 |
| review:conventions | claude-opus-5-5 | 4 | 1,015 | 8 | 126,553 | 12 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 658 | 4 | 38,936 | 155 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 529 | 4 | 6,762 | 316 |
| capture:provenance | claude-sonnet-5-5 | 2 | 322 | 4 | 34,279 | 5 |


wall: 5734s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 9 | 51,073 | 3,307,622 | 5695 | 11:26:54 | 13:01:48 |
| ui | 1 | 18,321 | 3,402,378 | 447 | 11:26:54 | 11:34:21 |
| review | 3 | 7,324 | 999,858 | 47 | 11:26:54 | 11:27:41 |
| capture | 1 | 322 | 34,279 | 5 | 13:01:48 | 13:01:53 |
| synthesize | 1 | 5,583 | 108,328 | 35 | 13:01:53 | 13:02:28 |

- **claude-haiku-5-5**: 9 agent · 61 calls · out 51,073 · in 122 · cache_read 3,307,622 · cache_create 497,167
- **claude-sonnet-5-5**: 3 agent · 37 calls · out 24,226 · in 74 · cache_read 3,544,985 · cache_create 247,833
- **claude-opus-5-5**: 3 agent · 24 calls · out 7,324 · in 48 · cache_read 999,858 · cache_create 157,883

