# fastest-log-secret-redactor

[![make.fun · u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![rank](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/nelsenwiliam/fastest-log-secret-redactor/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)
[![reward](https://make.fun/badge/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f/nelsenwiliam/fastest-log-secret-redactor/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-log-secret-redactor-mask-pii-keys-6f4a7b4f)

Masks API keys, email addresses and card numbers in a log, byte for byte
otherwise unchanged, as fast as Node.js 22 allows.

The brief's semantics are three sequential replacements (keys, then emails
on the result, then cards on that). The email regex is by far the slow pass
— its local-part character class is attempted at every position — so this
entry replaces it with an `indexOf('@')` scan that computes exactly the
match the regex would take: the maximal local-part run ending at the `@`,
and the domain split at the rightmost dot with a domain character before
it and at least two letters after it (where the greedy domain class
backtracks to). Keys and cards keep their regexes, which the engine
anchors cheaply.

Everything runs on the latin1 view of the input bytes: every character the
patterns name is ASCII, bytes >= 0x80 are non-word characters just like the
non-ASCII characters they encode, and every other byte round-trips
unchanged with no UTF-8 decode/encode cost.

On the 1.8 MB practice log (in-process, this machine): the three-regex
reference takes ~100 ms, of which the email pass alone is ~95 ms; this
entry's pipeline takes ~10 ms (keys ~2 ms, email scan ~2.4 ms, cards
~4.5 ms).
