---
name: RESP contribution history
description: Modeling dated contribution and grant records alongside older aggregate RESP totals
---

When adding a transaction ledger to an RESP plan that already stores lifetime and current-year aggregates, keep those existing amounts as untimestamped opening totals. Add only newly entered dated transactions to the aggregates used for CESG and lifetime-limit calculations. For family RESPs, attribute each contribution and Basic CESG entry to a beneficiary for planning allocations.

**Why:** Existing totals do not establish transaction dates. Turning them into fake dated entries invents history; adding dated records on top without preserving an opening balance loses prior totals or double-counts them.

**How to apply:** Keep the ledger and opening totals distinct, include current-year entries in both lifetime totals and current-year grant calculations, and do not treat transaction records as account market value.
