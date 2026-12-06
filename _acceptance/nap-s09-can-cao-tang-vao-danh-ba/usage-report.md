### S4 round 1 — wf_3866fc59-9c0 (25 agent, 112,311 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| ui:E12 | claude-sonnet-5-5 | 50 | 20,261 | 104 | 6,048,955 | 408 |
| ui:E11 | claude-sonnet-5-5 | 38 | 17,412 | 80 | 4,311,885 | 627 |
| synthesize:report | claude-sonnet-5-5 | 2 | 10,956 | 4 | 54,726 | 60 |
| review:bugs | claude-opus-5-5 | 12 | 9,260 | 26 | 763,645 | 97 |
| review:conventions | claude-opus-5-5 | 15 | 8,693 | 30 | 1,047,343 | 94 |
| review:measurement | claude-opus-5-5 | 8 | 8,392 | 18 | 490,101 | 83 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 20 | 6,960 | 40 | 755,952 | 2077 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 4,317 | 6 | 84,880 | 27 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 7 | 3,529 | 14 | 201,224 | 805 |
| triage | claude-sonnet-5-5 | 2 | 3,165 | 4 | 39,253 | 24 |
| machine:node pipeline/scripts/danh-ba-s09-can-th | claude-haiku-5-5 | 2 | 2,011 | 4 | 38,228 | 256 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 1,939 | 4 | 38,272 | 9 |
| refute:s09-can-cao-tang-mau.mjs | claude-sonnet-5-5 | 4 | 1,892 | 8 | 114,424 | 20 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,759 | 4 | 38,271 | 222 |
| refute:s09-can-dung.mjs | claude-sonnet-5-5 | 4 | 1,757 | 8 | 113,996 | 19 |
| machine:node --test pipeline/lib/s09-can-cao-tan | claude-haiku-5-5 | 2 | 1,573 | 4 | 38,220 | 9 |
| refute:s09-can-dung.mjs | claude-sonnet-5-5 | 5 | 1,456 | 10 | 162,859 | 17 |
| refute:danh-ba-s09-can-that.mjs | claude-sonnet-5-5 | 3 | 1,233 | 6 | 76,139 | 14 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 1,222 | 4 | 38,226 | 48 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,146 | 4 | 38,238 | 43 |
| refute:danh-ba-s09-can.itest.mjs | claude-sonnet-5-5 | 3 | 983 | 6 | 78,557 | 13 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 834 | 4 | 38,276 | 7 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 593 | 4 | 38,271 | 133 |
| machine:node --test --test-concurrency=1 pipelin | claude-haiku-5-5 | 2 | 519 | 4 | 38,228 | 39 |
| capture:provenance | claude-sonnet-5-5 | 2 | 449 | 4 | 33,628 | 6 |


wall: 3454s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 11 | 22,085 | 1,301,406 | 3343 | 08:13:56 | 09:09:40 |
| baseline | 1 | 4,317 | 84,880 | 27 | 08:13:56 | 08:14:23 |
| ui | 2 | 37,673 | 10,360,840 | 1035 | 08:13:56 | 08:31:11 |
| review | 3 | 26,345 | 2,301,089 | 98 | 08:13:56 | 08:15:35 |
| triage | 1 | 3,165 | 39,253 | 24 | 09:09:40 | 09:10:03 |
| refute | 5 | 7,321 | 545,975 | 21 | 09:10:03 | 09:10:24 |
| capture | 1 | 449 | 33,628 | 6 | 09:10:24 | 09:10:30 |
| synthesize | 1 | 10,956 | 54,726 | 60 | 09:10:30 | 09:11:30 |

- **claude-sonnet-5-5**: 11 agent · 116 calls · out 63,881 · in 240 · cache_read 11,119,302 · cache_create 641,202
- **claude-opus-5-5**: 3 agent · 35 calls · out 26,345 · in 74 · cache_read 2,301,089 · cache_create 317,229
- **claude-haiku-5-5**: 11 agent · 45 calls · out 22,085 · in 90 · cache_read 1,301,406 · cache_create 460,832

