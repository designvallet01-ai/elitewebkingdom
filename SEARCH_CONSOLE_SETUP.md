# Search Console & Analytics Setup Guide

## Existing Verified Integrations (Preserved)
- **Google Analytics 4:** `G-EWK9985369` (with Google Consent Mode v2 default-denied privacy configuration in `index.html`).
- **Google Search Console Verification Meta:** `pnR1PBRLPWPdqY4ZMtrk36m8n_bYpLDXRCihjVPWqas` (in `index.html`).

## Manual Steps After Deployment
1. **Google Search Console**
   - Open Search Console for `https://www.elitewebkingdom.in/`.
   - Submit both sitemaps:
     - `https://www.elitewebkingdom.in/sitemap.xml`
     - `https://www.elitewebkingdom.in/compiler/sitemap.xml`
   - Request indexing for `/`, `/compiler/`, `/web-development-dharmavaram`, `/software-development-anantapur`, and `/web-development-andhra-pradesh`.
2. **Bing Webmaster Tools**
   - Import property directly from Google Search Console and verify sitemap submission.
3. **Recommended Privacy-Safe GA4 Events**
   - `project_enquiry_submitted` (no email/phone/message)
   - `whatsapp_click` (location label only)
   - `ide_download` (platform key only: `macSilicon`, `macIntel`, `windows`)
   - `code_execution_success` (language name only — never source code)
