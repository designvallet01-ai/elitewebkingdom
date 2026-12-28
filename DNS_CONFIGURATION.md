# DNS & Email Authentication Configuration Guide

**Domain:** `elitewebkingdom.in`  
**Status:** REQUIRES MANUAL ACTION (do not modify DNS records without confirming your active email provider).

## 1. Check Existing Records First
Run from your terminal before making any DNS changes:
```sh
dig TXT elitewebkingdom.in +short
dig MX elitewebkingdom.in +short
dig TXT _dmarc.elitewebkingdom.in +short
```

## 2. SPF Record (Single Record Only)
Never create multiple SPF TXT records on the root domain. Use **only one** SPF record matching your verified mail sender:
- **If using Google Workspace:** `v=spf1 include:_spf.google.com ~all`
- **If using Zoho Mail:** `v=spf1 include:zoho.in ~all`
- **If using Microsoft 365:** `v=spf1 include:spf.protection.outlook.com ~all`
- **If using Resend / transactional API:** combine its `include:` inside the same single `v=spf1 ... ~all` record.

## 3. DKIM
Enable DKIM inside your verified email provider's admin console and add the exact `TXT` or `CNAME` selector records they generate.

## 4. DMARC
Start with monitoring mode (`p=none`) before enforcing `quarantine`/`reject`:
- Host: `_dmarc`
- Type: `TXT`
- Value: `v=DMARC1; p=none; rua=mailto:dmarc@elitewebkingdom.in; fo=1`
*(Only use a monitored mailbox you actually control.)*

## 5. Verification
After propagation, validate via MXToolbox or Google Admin Toolbox Check MX.
