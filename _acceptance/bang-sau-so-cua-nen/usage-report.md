### S4 round 1 — wf_274ddece-c6e (25 agent, 81,742 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 14 | 13,914 | 28 | 904,415 | 162 |
| review:measurement | claude-opus-5-5 | 8 | 11,739 | 16 | 471,556 | 109 |
| review:conventions | claude-opus-5-5 | 12 | 10,646 | 24 | 728,549 | 142 |
| synthesize:report | claude-sonnet-5-5 | 2 | 9,287 | 4 | 44,588 | 53 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,893 | 6 | 77,628 | 43 |
| machine:node _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 3,802 | 6 | 63,102 | 24 |
| triage | claude-sonnet-5-5 | 2 | 3,543 | 4 | 30,248 | 27 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 2,702 | 4 | 25,577 | 154 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 2,177 | 6 | 63,000 | 17 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 2,107 | 6 | 62,878 | 17 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 1,978 | 4 | 29,107 | 127 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 3 | 1,455 | 6 | 36,787 | 671 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 1,162 | 6 | 58,654 | 9 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,162 | 4 | 29,122 | 9 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,152 | 4 | 29,088 | 30 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 963 | 4 | 29,080 | 8 |
| machine:bash /private/tmp/claude-501/s/430816865 | claude-haiku-5-5 | 2 | 940 | 4 | 29,077 | 16 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 838 | 4 | 29,090 | 6 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 763 | 4 | 29,080 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 756 | 4 | 29,086 | 6 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 714 | 4 | 29,085 | 230 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 606 | 4 | 29,080 | 20 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 579 | 4 | 29,080 | 6 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 529 | 4 | 29,080 | 5 |
| capture:provenance | claude-sonnet-5-5 | 2 | 335 | 4 | 24,292 | 4 |


wall: 1334s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 36,299 | 2,104,520 | 168 | 03:27:07 | 03:29:55 |
| baseline | 1 | 7,893 | 77,628 | 43 | 03:27:07 | 03:27:50 |
| machine | 18 | 24,385 | 659,053 | 1249 | 03:27:07 | 03:47:55 |
| triage | 1 | 3,543 | 30,248 | 27 | 03:47:55 | 03:48:23 |
| capture | 1 | 335 | 24,292 | 4 | 03:48:23 | 03:48:27 |
| synthesize | 1 | 9,287 | 44,588 | 53 | 03:48:27 | 03:49:20 |

- **claude-opus-5-5**: 3 agent · 34 calls · out 36,299 · in 68 · cache_read 2,104,520 · cache_create 277,427
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 21,058 · in 18 · cache_read 176,756 · cache_create 167,765
- **claude-haiku-5-5**: 18 agent · 41 calls · out 24,385 · in 82 · cache_read 659,053 · cache_create 517,617

### S4 round 2 — wf_8e6c4c54-608 (25 agent, 86,841 out-tok)

| label | model | calls | out | in | cache_read | s |
|---|---|--:|--:|--:|--:|--:|
| review:bugs | claude-opus-5-5 | 18 | 22,560 | 36 | 1,300,226 | 272 |
| review:measurement | claude-opus-5-5 | 10 | 11,417 | 20 | 591,855 | 155 |
| review:conventions | claude-opus-5-5 | 14 | 10,782 | 28 | 873,502 | 130 |
| baseline:diffBase | claude-sonnet-5-5 | 3 | 7,893 | 6 | 77,726 | 42 |
| synthesize:report | claude-sonnet-5-5 | 2 | 7,173 | 4 | 40,922 | 39 |
| machine:node _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 3,922 | 6 | 63,245 | 24 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 5 | 3,213 | 10 | 99,434 | 801 |
| triage | claude-sonnet-5-5 | 2 | 2,509 | 4 | 28,830 | 18 |
| machine:node scripts/suite-neu-doi.mjs app_ui -- | claude-haiku-5-5 | 2 | 2,417 | 4 | 29,156 | 169 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 2,294 | 6 | 63,144 | 17 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 3 | 2,002 | 6 | 62,995 | 18 |
| machine:node scripts/suite-neu-doi.mjs app -- 'c | claude-haiku-5-5 | 2 | 1,333 | 4 | 29,137 | 24 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 1,066 | 4 | 29,171 | 8 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 882 | 4 | 29,129 | 8 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 872 | 4 | 29,129 | 7 |
| machine:node scripts/suite-neu-doi.mjs portal_st | claude-haiku-5-5 | 2 | 836 | 4 | 29,135 | 6 |
| machine:node scripts/suite-neu-doi.mjs ui_lint_r | claude-haiku-5-5 | 2 | 827 | 4 | 29,139 | 6 |
| machine:bash /private/tmp/claude-501/s/430816865 | claude-haiku-5-5 | 2 | 802 | 4 | 29,126 | 15 |
| machine:node scripts/suite-neu-doi.mjs agent -- | claude-haiku-5-5 | 2 | 762 | 4 | 29,152 | 150 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 653 | 4 | 29,129 | 6 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 592 | 4 | 29,129 | 6 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 579 | 4 | 29,129 | 7 |
| machine:bash _acceptance/bang-sau-so-cua-nen/pro | claude-haiku-5-5 | 2 | 560 | 4 | 29,129 | 20 |
| machine:node scripts/suite-neu-doi.mjs pipeline_ | claude-haiku-5-5 | 2 | 543 | 4 | 29,134 | 230 |
| capture:provenance | claude-sonnet-5-5 | 2 | 352 | 4 | 24,341 | 4 |


wall: 1471s

| vai tro | agents | out | cache_read | wall s | bat dau | ket thuc |
|---|--:|--:|--:|--:|---|---|
| review | 3 | 44,759 | 2,765,583 | 279 | 03:58:00 | 04:02:38 |
| baseline | 1 | 7,893 | 77,726 | 42 | 03:58:00 | 03:58:41 |
| machine | 18 | 24,155 | 696,742 | 1409 | 03:58:00 | 04:21:28 |
| triage | 1 | 2,509 | 28,830 | 18 | 04:21:28 | 04:21:47 |
| capture | 1 | 352 | 24,341 | 4 | 04:21:47 | 04:21:51 |
| synthesize | 1 | 7,173 | 40,922 | 39 | 04:21:51 | 04:22:31 |

- **claude-opus-5-5**: 3 agent · 42 calls · out 44,759 · in 84 · cache_read 2,765,583 · cache_create 282,088
- **claude-sonnet-5-5**: 4 agent · 9 calls · out 17,927 · in 18 · cache_read 171,819 · cache_create 162,775
- **claude-haiku-5-5**: 18 agent · 42 calls · out 24,155 · in 84 · cache_read 696,742 · cache_create 518,211

