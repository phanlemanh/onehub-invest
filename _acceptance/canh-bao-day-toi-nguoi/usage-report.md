### S4 round 1 — wf_84b4a8fe-1cd (33 agent, 139,158 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 35 | 37,028 | 70 | 2,116,794 | 3281 |
| review:measurement | claude-opus-5-5 | 11 | 17,874 | 22 | 800,095 | 176 |
| review:conventions | claude-opus-5-5 | 19 | 14,160 | 38 | 1,442,939 | 155 |
| review:bugs | claude-opus-5-5 | 11 | 13,674 | 22 | 680,920 | 145 |
| synthesize:report | claude-sonnet-5-5 | 2 | 12,135 | 4 | 57,953 | 66 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 8,896 | 6 | 98,521 | 61 |
| triage | claude-sonnet-5-5 | 2 | 7,394 | 4 | 43,065 | 48 |
| refute:canh-bao-day.mjs | claude-sonnet-5-5 | 5 | 2,121 | 10 | 155,140 | 20 |
| refute:dieu-kien.mjs | claude-sonnet-5-5 | 5 | 1,961 | 10 | 160,344 | 19 |
| refute:so-viec.mjs | claude-sonnet-5-5 | 5 | 1,859 | 10 | 160,279 | 17 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,812 | 4 | 37,477 | 202 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 3 | 1,650 | 6 | 42,675 | 629 |
| machine:node scripts/canh-bao-day/acceptance.mjs | claude-haiku-5-5 | 2 | 1,524 | 4 | 37,463 | 39 |
| refute:canh-bao-day.mjs | claude-sonnet-5-5 | 5 | 1,248 | 10 | 159,423 | 13 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,244 | 4 | 37,480 | 27 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 1,199 | 4 | 37,482 | 6 |
| refute:canh-bao-day.test.mjs | claude-sonnet-5-5 | 4 | 1,166 | 8 | 117,520 | 12 |
| machine:node scripts/canh-bao-day/acceptance.mjs | claude-haiku-5-5 | 2 | 987 | 4 | 37,462 | 13 |
| refute:acceptance.mjs | claude-sonnet-5-5 | 3 | 981 | 6 | 77,321 | 10 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 904 | 4 | 37,475 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 903 | 4 | 37,477 | 131 |
| refute:acceptance.mjs | claude-sonnet-5-5 | 2 | 850 | 4 | 36,183 | 9 |
| refute:canh-bao-day.test.mjs | claude-sonnet-5-5 | 3 | 848 | 6 | 79,426 | 10 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 837 | 4 | 37,475 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 807 | 4 | 37,478 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 712 | 4 | 37,475 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 680 | 4 | 37,475 | 6 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 680 | 4 | 37,475 | 4 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 677 | 4 | 37,475 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 675 | 4 | 37,475 | 6 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 625 | 4 | 37,475 | 6 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 616 | 4 | 37,468 | 300 |
| capture:provenance | claude-sonnet-5-5 | 2 | 431 | 4 | 32,827 | 4 |


wall: 4722s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 18 | 53,560 | 2,759,056 | 4582 | 20:29:47 | 21:46:09 |
| baseline | 1 | 8,896 | 98,521 | 61 | 20:29:47 | 20:30:48 |
| review | 3 | 45,708 | 2,923,954 | 178 | 20:29:54 | 20:32:51 |
| triage | 1 | 7,394 | 43,065 | 48 | 21:46:09 | 21:46:57 |
| refute | 8 | 11,034 | 945,636 | 21 | 21:46:57 | 21:47:18 |
| capture | 1 | 431 | 32,827 | 4 | 21:47:18 | 21:47:23 |
| synthesize | 1 | 12,135 | 57,953 | 66 | 21:47:23 | 21:48:28 |

- **claude-haiku-5-5**: 18 agent · 70 calls · out 53,560 · in 140 · cache_read 2,759,056 · cache_create 740,120
- **claude-opus-5-5**: 3 agent · 41 calls · out 45,708 · in 82 · cache_read 2,923,954 · cache_create 289,753
- **claude-sonnet-5-5**: 12 agent · 41 calls · out 39,890 · in 82 · cache_read 1,178,002 · cache_create 543,790

### S4 round 2 — wf_e67a31d2-289 (24 agent, 89,394 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 43 | 41,983 | 86 | 2,647,385 | 4130 |
| review:bugs | claude-opus-5-5 | 7 | 6,813 | 14 | 318,364 | 71 |
| synthesize:report | claude-sonnet-5-5 | 2 | 6,284 | 4 | 50,668 | 34 |
| review:measurement | claude-opus-5-5 | 9 | 6,118 | 18 | 499,809 | 64 |
| review:conventions | claude-opus-5-5 | 5 | 3,863 | 10 | 205,719 | 41 |
| triage | claude-sonnet-5-5 | 2 | 3,139 | 4 | 38,604 | 24 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,892 | 4 | 38,172 | 137 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,609 | 4 | 38,163 | 306 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 3 | 2,540 | 6 | 40,973 | 640 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 2,416 | 4 | 38,172 | 277 |
| machine:node scripts/canh-bao-day/acceptance.mjs | claude-haiku-5-5 | 2 | 1,389 | 4 | 38,158 | 49 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,172 | 4 | 38,175 | 21 |
| machine:node scripts/canh-bao-day/acceptance.mjs | claude-haiku-5-5 | 2 | 860 | 4 | 38,157 | 13 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 853 | 4 | 38,170 | 7 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 747 | 4 | 38,170 | 5 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 729 | 4 | 38,173 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 727 | 4 | 38,170 | 7 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 672 | 4 | 38,170 | 6 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 671 | 4 | 38,177 | 5 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 655 | 4 | 38,170 | 6 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 642 | 4 | 38,170 | 4 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 630 | 4 | 38,170 | 6 |
| machine:node --test --test-name-pattern 'VH1-AC- | claude-haiku-5-5 | 2 | 562 | 4 | 38,170 | 6 |
| capture:provenance | claude-sonnet-5-5 | 2 | 428 | 4 | 33,522 | 6 |


wall: 5585s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| machine | 18 | 62,749 | 3,299,065 | 5521 | 03:52:07 | 05:24:08 |
| review | 3 | 16,794 | 1,023,892 | 72 | 03:52:14 | 03:53:25 |
| triage | 1 | 3,139 | 38,604 | 24 | 05:24:08 | 05:24:33 |
| capture | 1 | 428 | 33,522 | 6 | 05:24:33 | 05:24:39 |
| synthesize | 1 | 6,284 | 50,668 | 34 | 05:24:39 | 05:25:13 |

- **claude-haiku-5-5**: 18 agent · 78 calls · out 62,749 · in 156 · cache_read 3,299,065 · cache_create 717,009
- **claude-opus-5-5**: 3 agent · 21 calls · out 16,794 · in 42 · cache_read 1,023,892 · cache_create 218,376
- **claude-sonnet-5-5**: 3 agent · 6 calls · out 9,851 · in 12 · cache_read 122,794 · cache_create 143,873

