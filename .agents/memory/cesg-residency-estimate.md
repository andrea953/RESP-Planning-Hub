---
name: CESG residency estimate
description: Planning convention for estimating Basic CESG room when a beneficiary became resident in Canada after birth.
---

Default the Canadian residency date to the beneficiary’s birth date, but allow users to enter a later date. Estimate Basic CESG room from the later of the birth year, residency year, and 1998 program start year. Preserve recorded CESG already entered and label the result as an estimate.

**Why:** A child’s limited Canadian residency may reduce the years for which CESG room accrued, but the RESP promoter’s records and the exact eligibility facts control the official amount.

**How to apply:** Use the residency year for calendar-year room estimates, show a confirmation warning, and direct families to their financial institution or RESP promoter for the official grant record. Parse `YYYY-MM-DD` values as calendar dates or extract the year directly; UTC parsing followed by local-time year access can shift January 1 into the previous year.