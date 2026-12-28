# Manual Actions Required — Elite Web Kingdom SEO

| Action | Priority | Status | Details |
|---|---|---|---|
| Verify & supply official social media URLs (LinkedIn, Instagram, Facebook, X, YouTube) | High | REQUIRES MANUAL ACTION | Once provided, add to footer and JSON-LD `sameAs` array |
| Configure SPF, DKIM, and DMARC DNS records for `elitewebkingdom.in` | High | REQUIRES MANUAL ACTION | Follow `DNS_CONFIGURATION.md` based on your active email provider |
| Submit updated `sitemap.xml` in Google Search Console & Bing Webmaster Tools | High | REQUIRES MANUAL ACTION | Submit `https://www.elitewebkingdom.in/sitemap.xml` and `https://www.elitewebkingdom.in/compiler/sitemap.xml` after deploy |
| Set up Google Business Profile (Dharmavaram, AP, India) if eligible | Medium | REQUIRES MANUAL ACTION | Ensure consistent NAP across website and directory profiles |
| Run live PageSpeed Insights / Lighthouse & Google Rich Results Test post-deploy | Medium | REQUIRES MANUAL ACTION | Verify CWV field/lab metrics and structured data validity |
| Optional: Configure `OPENAI_API_KEY` or `GEMINI_API_KEY` in Vercel Env Vars | Low | REQUIRES CREDENTIALS | Enables live LLM responses in Elite AI Assistant & Elite IDE AI Developer sidebar |
| Optional: Meta Pixel / Microsoft Clarity IDs | Low | REQUIRES CREDENTIALS | Add only with valid IDs and Consent Mode v2 gating |
| Confirm SEOptimer re-scan after deployment | Medium | REQUIRES MANUAL ACTION | Re-run https://www.seoptimer.com/www.elitewebkingdom.in after approving deploy |
