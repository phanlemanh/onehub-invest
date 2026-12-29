### S4 round 4 — wf_88a375fd-7de (25 agent, 220,654 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 47 | 46,551 | 94 | 3,534,274 | 4683 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 30 | 29,273 | 60 | 1,908,638 | 2858 |
| review:conventions | claude-opus-5-5 | 11 | 18,925 | 22 | 1,517,182 | 163 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 15 | 16,683 | 30 | 805,047 | 1343 |
| review:measurement | claude-opus-5-5 | 7 | 14,831 | 14 | 658,545 | 125 |
| review:bugs | claude-opus-5-5 | 9 | 14,684 | 18 | 1,144,890 | 124 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 13 | 13,565 | 26 | 675,004 | 1081 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 11 | 10,956 | 22 | 541,553 | 772 |
| synthesize:report | claude-sonnet-5-5 | 2 | 10,547 | 4 | 66,123 | 59 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 10 | 10,317 | 20 | 486,541 | 771 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,730 | 6 | 112,739 | 70 |
| triage | claude-sonnet-5-5 | 2 | 6,545 | 4 | 51,813 | 45 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 6 | 3,294 | 12 | 198,832 | 905 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 4 | 3,162 | 8 | 104,260 | 657 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,680 | 4 | 3,536 | 389 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,703 | 4 | 46,672 | 12 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,697 | 4 | 46,676 | 13 |
| refute:gom-tin-hai-tang.mjs | claude-sonnet-5-5 | 2 | 1,577 | 4 | 42,165 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,415 | 4 | 46,674 | 29 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,158 | 4 | 46,711 | 69 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 2 | 849 | 4 | 43,051 | 15 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 2 | 842 | 4 | 46,589 | 13 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 706 | 4 | 46,671 | 256 |
| machine:cd pipeline && node --test scripts/vocab | claude-haiku-5-5 | 2 | 548 | 4 | 46,594 | 9 |
| capture:provenance | claude-sonnet-5-5 | 2 | 416 | 4 | 41,793 | 7 |


wall: 13978s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 17 | 145,399 | 8,627,323 | 13854 | 12:58:49 | 16:49:43 |
| review | 3 | 48,440 | 3,320,617 | 163 | 12:58:49 | 13:01:32 |
| baseline | 1 | 7,730 | 112,739 | 70 | 12:58:49 | 12:59:59 |
| triage | 1 | 6,545 | 51,813 | 45 | 16:49:43 | 16:50:27 |
| refute | 1 | 1,577 | 42,165 | 13 | 16:50:27 | 16:50:41 |
| capture | 1 | 416 | 41,793 | 7 | 16:50:41 | 16:50:48 |
| synthesize | 1 | 10,547 | 66,123 | 59 | 16:50:48 | 16:51:47 |

- **claude-haiku-5-5**: 17 agent · 154 calls · out 145,399 · in 308 · cache_read 8,627,323 · cache_create 1,066,508
- **claude-opus-5-5**: 3 agent · 27 calls · out 48,440 · in 54 · cache_read 3,320,617 · cache_create 646,110
- **claude-sonnet-5-5**: 5 agent · 11 calls · out 26,815 · in 22 · cache_read 314,633 · cache_create 317,942

### S4 round 5 — wf_46287acb-84f (31 agent, 224,191 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 29 | 31,919 | 58 | 1,882,727 | 2760 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 26 | 26,141 | 52 | 1,607,561 | 2490 |
| synthesize:report | claude-sonnet-5-6 | 9 | 16,434 | 18 | 706,879 | 90 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 16 | 15,925 | 32 | 864,755 | 1419 |
| review:bugs | claude-opus-5-6 | 8 | 15,683 | 18 | 1,090,454 | 130 |
| review:measurement | claude-opus-5-6 | 7 | 13,614 | 14 | 663,678 | 113 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 13 | 12,782 | 26 | 672,664 | 1076 |
| review:conventions | claude-opus-5-6 | 9 | 11,472 | 18 | 1,089,343 | 104 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 10 | 11,220 | 20 | 490,045 | 829 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 10 | 9,353 | 20 | 486,819 | 768 |
| baseline:diffBase | claude-sonnet-5-6 | 3 | 7,651 | 6 | 112,994 | 84 |
| triage | claude-sonnet-5-6 | 2 | 5,333 | 4 | 52,379 | 29 |
| refute:lich-su-gia.mjs | claude-sonnet-5-6 | 6 | 4,074 | 12 | 290,006 | 32 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 3,977 | 10 | 155,125 | 727 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 8 | 3,974 | 16 | 311,761 | 1005 |
| refute:duong-noi-luat.mjs | claude-sonnet-5-6 | 5 | 3,592 | 10 | 214,325 | 29 |
| refute:duong-noi-luat.mjs | claude-sonnet-5-6 | 4 | 3,499 | 8 | 162,622 | 28 |
| refute:transform-zalo.mjs | claude-sonnet-5-6 | 4 | 3,240 | 8 | 156,733 | 24 |
| refute:lich-su-gia.mjs | claude-sonnet-5-6 | 6 | 3,188 | 12 | 263,349 | 26 |
| refute:lich-su-gia.mjs | claude-sonnet-5-6 | 5 | 3,174 | 10 | 214,264 | 24 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 3,093 | 4 | 46,688 | 255 |
| refute:transform-zalo.mjs | claude-sonnet-5-6 | 5 | 2,751 | 10 | 219,728 | 22 |
| machine:cd pipeline && node --test scripts/vocab | claude-haiku-5-5 | 2 | 2,452 | 4 | 46,612 | 13 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 2,078 | 4 | 46,689 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,705 | 4 | 46,693 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,619 | 4 | 46,692 | 36 |
| machine:cd app && bash ../db/db-thu.sh oneinvest | claude-haiku-5-5 | 2 | 1,123 | 4 | 46,728 | 72 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 2 | 1,011 | 4 | 46,605 | 11 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 954 | 4 | 7,072 | 403 |
| machine:bash _acceptance/doi-gia-cung-can/probes | claude-haiku-5-5 | 2 | 771 | 4 | 46,607 | 11 |
| capture:provenance | claude-sonnet-5-6 | 2 | 389 | 4 | 41,809 | 4 |


wall: 12037s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 17 | 130,097 | 6,851,843 | 11881 | 15:22:03 | 18:40:04 |
| review | 3 | 40,769 | 2,843,475 | 131 | 15:22:03 | 15:24:14 |
| baseline | 1 | 7,651 | 112,994 | 84 | 15:22:03 | 15:23:27 |
| triage | 1 | 5,333 | 52,379 | 29 | 18:40:04 | 18:40:33 |
| refute | 7 | 23,518 | 1,521,027 | 33 | 18:40:33 | 18:41:06 |
| capture | 1 | 389 | 41,809 | 4 | 18:41:06 | 18:41:10 |
| synthesize | 1 | 16,434 | 706,879 | 90 | 18:41:10 | 18:42:41 |

- **claude-haiku-5-5**: 17 agent · 135 calls · out 130,097 · in 270 · cache_read 6,851,843 · cache_create 1,039,467
- **claude-sonnet-5-6**: 11 agent · 51 calls · out 53,325 · in 102 · cache_read 2,435,088 · cache_create 758,402
- **claude-opus-5-6**: 3 agent · 24 calls · out 40,769 · in 50 · cache_read 2,843,475 · cache_create 639,914

