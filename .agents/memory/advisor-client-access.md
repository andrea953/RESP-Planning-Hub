---
name: Advisor and client access
description: Access model for private advisor records and client-facing saved RESP plans
---

Clients are not app users and should not be asked to sign in. Advisors own and edit private client files. A client may view the entire saved file using a revocable, read-only share link supplied by the advisor.

**Why:** The user explicitly corrected an earlier assumption about client sign-in, then clarified that clients still need access to everything in their file. A private link meets both requirements without creating client accounts.

**How to apply:** Keep future client-facing additions in the read-only shared view and owner-scoped advisor workspace unless the user explicitly changes this access model. Warn advisors that possession of the share link grants viewing access.