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

