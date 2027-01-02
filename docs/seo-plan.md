# SEO / Technical SEO / AI SEO Plan — AU Auto Spares Direct

Date: 2027-01-02
Status: Draft — awaiting owner approval before implementation

---

## Executive Summary

The site is a **Vite + React 19 single-page application** (SPA) with Express dev server, Tailwind v4, and Firebase/Firestore. It has **682 pages** of content (520 products, 83 brands, 66 subcategories, 12 categories, 1 homepage) and **12,433 mapped keywords** — but **zero SEO infrastructure**. Google cannot index any page beyond the shell HTML.

**The single biggest blocker is the SPA architecture.** Everything below depends on fixing that first. Two paths are available:

| Approach | Effort | SEO ceiling | Recommendation |
|---|---|---|---|
| **A. Next.js App Router rebuild** | ~2–3 weeks | Full SSR/SSG, maximum SEO | **Recommended** |
| **B. Vite SSR/SSG plugin** | ~1–2 weeks | Good SSR, more fragile | Viable fallback |

**Recommendation: Next.js App Router** — it gives us SSR, SSG, ISR, built-in image optimization (AVIF via `next/image`), API routes, middleware, and the entire Vercel deployment pipeline. The current Express server logic (orders, ABN verification, VIN decoder) ports cleanly to Next.js API routes.

---

## Part 1 — Technical SEO (the foundation)

Everything here must be in place before on-page or AI SEO can work.

### 1.1 Server-Side Rendering / Static Generation

**Current state:** Pure client-side SPA. Google's crawler gets an empty `<div id="root"></div>`. No product, category, or brand page is indexable.

**Fix (Next.js rebuild):**

| Page type | Count | Rendering | Revalidation |
|---|---|---|---|
| Homepage | 1 | SSG | ISR 1 hour |
| Category pages | 12 | SSG | ISR 24 hours |
| Subcategory pages | 66 | SSG | ISR 24 hours |
| Brand pages | 83 | SSG | ISR 24 hours |
| Product pages | 520 | SSG | ISR 1 hour |
| Blog posts | 20+ (planned) | SSG | ISR 24 hours |
| Content pages (About, FAQ, Contact) | ~5 | SSG | ISR 7 days |

All 682+ pages become fully rendered HTML that Google can crawl and index immediately.

### 1.2 URL Structure

**Current state:** Client-side routing via `pathname` matching in `useStore()`. URLs like `/parts/:category/:slug` and `/shop/:category` exist in the browser but serve the same shell HTML to crawlers.

**Proposed canonical URL structure (Next.js App Router):**

```
/                                    → Homepage
/shop/                               → All products
/shop/[category]/                    → Category page
/shop/[category]/[subcategory]/      → Subcategory page
/brands/                             → All brands
/brands/[brand]/                     → Brand page
/parts/[category]/[slug]/            → Product detail page
/blog/                               → Blog index
/blog/[slug]/                        → Blog post
/about/                              → About
/contact/                            → Contact
/faq/                                → FAQ
/wholesale/                          → Wholesale
```

- Trailing slashes enforced (`trailingSlash: true` in next.config)
- All lowercase, hyphenated slugs
- No query parameters for filtering (use URL segments)
- 301 redirects from any old URL patterns

### 1.3 Meta Tags & Head Management

**Current state:** No `<title>` per page, no meta descriptions, no canonical tags, no Open Graph.

**Fix:** Next.js `generateMetadata()` on every route:

| Element | Template |
|---|---|
| **Title** | `{Primary Keyword} | AU Auto Spares Direct` (50–60 chars) |
| **Meta description** | Primary keyword + value proposition + CTA (150–160 chars) |
| **Canonical** | `https://auautosparesdirect.com{path}/` |
| **OG tags** | title, description, image, type, url |
| **Twitter card** | summary_large_image |

Product pages additionally get:
- `<meta name="robots" content="index, follow">`
- Price and availability in meta (for Google Merchant Center)

### 1.4 Sitemap & Robots.txt

**Current state:** Neither exists.

**Fix:**

**robots.txt** (static, in `public/`):
```
User-agent: *
Allow: /
Disallow: /admin/
Disallow: /account/
Disallow: /api/

Sitemap: https://auautosparesdirect.com/sitemap.xml
```

**sitemap.xml** (generated at build via Next.js `sitemap.ts`):
- Split sitemaps: `sitemap-pages.xml`, `sitemap-products.xml`, `sitemap-brands.xml`, `sitemap-blog.xml`
- Image sitemap entries for product images
- `<lastmod>` from product data timestamps
- `<changefreq>` and `<priority>` per page type
- Submitted to Google Search Console and Bing Webmaster Tools

### 1.5 Structured Data (JSON-LD)

**Current state:** No structured data whatsoever.

**Fix — one JSON-LD block per page type:**

| Page type | Schema types |
|---|---|
| Homepage | `Organization`, `WebSite` (with `SearchAction`), `BreadcrumbList` |
| Category / Subcategory | `CollectionPage`, `BreadcrumbList`, `ItemList` (products) |
| Brand page | `Brand`, `BreadcrumbList`, `ItemList` |
| Product page | `Product` (with `Offer`, `AggregateRating` from verified reviews), `BreadcrumbList` |
| Blog post | `Article` (with `Person` author), `BreadcrumbList`, `FAQPage` (if FAQ section) |
| FAQ page | `FAQPage`, `BreadcrumbList` |
| Contact page | `LocalBusiness`, `BreadcrumbList` |

**Validation:** Every JSON-LD block parsed by a JSON parser before shipping. Tested with Google's Rich Results Test on one representative URL per schema type.

### 1.6 Core Web Vitals

**Targets (Google thresholds):**

| Metric | Target | How |
|---|---|---|
| LCP | ≤ 2.5s | `next/image` with AVIF, priority loading for hero, static generation |
| INP | ≤ 200ms | Minimal client JS, code splitting, lazy hydration |
| CLS | ≤ 0.1 | Explicit image dimensions, font-display: swap, no layout shifts |

**Specifics:**
- `next/image` for all product images (automatic AVIF/WebP, responsive srcset, lazy loading)
- Font preloading with `font-display: swap`
- Critical CSS inlined by Next.js
- Route-based code splitting (automatic with App Router)
- Lighthouse 95+ target on all page types

### 1.7 Mobile-First

**Current state:** Tailwind responsive classes present but not verified against real mobile viewports.

**Fix:**
- Test all page types at 375px, 768px, 1024px, 1440px
- No horizontal scrolling on any viewport
- Touch targets ≥ 48px
- Mobile-optimized product grid (1 column on phone, 2 on tablet, 3–4 on desktop)
- Sticky mobile header with search, cart, menu

### 1.8 Internal Linking

**Current state:** Basic navigation links only.

**Fix — structured internal linking:**
- **Breadcrumbs** on every page: Home → Category → Subcategory → Product
- **Category pages** link to all subcategories and featured products
- **Product pages** link to: related products (same subcategory), compatible products (same vehicle fitment), the parent category, the brand page
- **Brand pages** link to all products by that brand, grouped by category
- **Blog posts** link to relevant products and categories (2–4 product links per post)
- **Footer** links to all 12 categories and top brands

### 1.9 HTTPS, Redirects & Canonicals

- Force HTTPS (Vercel handles this)
- Trailing slash enforcement with 301 redirects
- `www` → non-www canonical (or vice versa, owner's choice)
- Canonical tags on every page pointing to the canonical URL
- No duplicate content: one URL per page, canonicals resolve all variations

---

## Part 2 — On-Page SEO (the keywords)

Built on the 12,433-keyword pool and 682-page keyword map already completed.

### 2.1 Keyword Implementation Per Page

Each page gets its keywords placed in:

| Element | Primary keyword | Supporting keywords | Tags |
|---|---|---|---|
| Title tag | Yes (near start) | — | — |
| H1 | Yes | — | — |
| Meta description | Yes | 1–2 woven in | — |
| URL slug | Yes (simplified) | — | — |
| First paragraph | Yes (first 100 words) | — | — |
| H2/H3 headings | — | Yes (1 per heading) | — |
| Body copy | Natural usage ~1.5% | Natural spread ~3% combined | — |
| Image alt text | Hero image | Other images | — |
| Schema description | Yes | — | — |
| Internal anchor text | — | Yes (from other pages) | — |
| Page tags/labels | — | — | All 5 tags |

### 2.2 Category & Subcategory Pages

Each category page becomes a **content-rich hub**, not just a product grid:

- **H1** with primary keyword
- **Intro paragraph** (100–150 words) explaining the category, weaving in primary + 1–2 supporting keywords
- **Subcategory grid** with thumbnail, name, product count
- **Featured products** section (top 6–8 by popularity or margin)
- **Buying guide snippet** (200–300 words) — "How to choose the right [category]"
- **FAQ section** (3–5 questions) using question-intent keywords
- **Brand logos** for brands available in this category

### 2.3 Product Pages

Each product page:

- **H1** = product name (incorporating primary keyword naturally)
- **Key specs table** (OEM number, vehicle fitment, dimensions, weight)
- **Description** (150–300 words) with primary and supporting keywords
- **Fitment checker** ("Does this fit my vehicle?" interactive element)
- **Related products** grid (4–6 items)
- **Mini-FAQ** (2–3 questions specific to the product or subcategory)
- **Reviews section** (existing verified reviews — untouched per owner's rule)
- **Breadcrumb**: Home → Category → Subcategory → Product

### 2.4 Brand Pages

Each brand page:

- **H1** = "{Brand Name} Parts & Accessories Australia"
- **Brand overview** (100–200 words)
- **Products by category** grouped sections
- **Cross-links** to categories this brand appears in

### 2.5 Homepage

Per the completed homepage keyword mapping:

- **H1** incorporating "toyota spare parts near me" or "car parts store near me"
- **Hero section** with value proposition and primary CTA
- **Category grid** linking to all 12 categories
- **Featured products** carousel
- **Trust signals**: Trustpilot 4.9, ABN, dispatch locations
- **FAQ section** (5–6 questions) using homepage question-intent keywords

### 2.6 Blog Content Plan

**20 posts minimum, day one of launch.** Each post:

- Anchored on a Transactional keyword (Commercial only when no T fits)
- 1,500+ words
- KD 1–28, real volume
- Per the blog-post skill rules (see `blog-post` skill for full spec)

**Priority topics** (from keyword gap analysis — topics competitors cover badly or not at all):

1. Brake pad replacement guides by vehicle (Toyota HiLux, Ford Ranger, etc.)
2. Oil filter cross-reference guides (Ryco vs Wesfil vs K&N)
3. 4x4 suspension lift kit buying guides (2-inch lift kits by vehicle)
4. Radiator replacement — signs, costs, DIY vs mechanic
5. Car battery buying guide for Australian conditions
6. LED light bar legality and installation (state-by-state ADR rules)
7. Diesel DPF cleaning and replacement guide
8. Timing belt vs timing chain — when to replace
9. Tow bar selection and installation guide
10. Brake rotor types — slotted vs drilled vs standard

(Full 20+ topic list to be generated from keyword-map gap analysis during implementation.)

---

## Part 3 — AI SEO / GEO / AEO (AI visibility layer)

Making the site visible to AI assistants, Google AI Overviews, and agentic commerce.

### 3.1 AI Overviews Optimization

Per Google's AI Optimization Guide (May 2026):
- AI Overviews run on **core ranking** — no special markup needed
- Eligibility = **indexed + snippet-eligible** (which requires SSR — see Part 1)
- Passage-level citation via query fan-out — so every H2 section should open with a **direct, self-contained 40–60 word answer**
- No special `llms.txt` needed for Google Search (Google doesn't use it)
- Measurement via **Search Generative AI performance report** in Google Search Console

**Action:** Every category buying guide section and every FAQ answer is written answer-first (the claim, then the evidence). Short, fact-dense paragraphs that can be cited standalone.

### 3.2 Agent-Ready Files

Ship the full static agent-ready file set:

| File | Purpose |
|---|---|
| `/.well-known/llms.txt` | Site description, product catalog summary, contact info for LLM consumption |
| `/.well-known/ai-plugin.json` | OpenAI plugin manifest (read-only product search) |
| `/robots.txt` | Allow AI crawlers (Google-Extended, etc.) |
| Structured JSON-LD | Machine-readable product data on every page |

**Agent ceiling on Vercel:** With real API routes, we can ship:
- Product search API (`/api/products/search`)
- Fitment lookup API (`/api/fitment/check`)
- These become agent-discoverable endpoints

### 3.3 Structured Data for AI

Beyond basic Schema.org (covered in Part 1):

- **Product schema** with full `Offer` details (price, currency, availability, shipping)
- **AggregateRating** from verified reviews
- **Vehicle fitment** as `isRelatedTo` or `isAccessoryOrSparePartFor` (Schema.org automotive)
- **BreadcrumbList** on every page (AI assistants use breadcrumbs to understand site hierarchy)
- **FAQPage** schema on every page with FAQ content

### 3.4 Content for AI Citation

AI systems cite **specific, factual, well-structured content**. Every page should have:

- **Specs tables** (not buried in prose — structured data AI can extract)
- **Price + availability** visible and in schema
- **Fitment data** structured (Year/Make/Model/Engine)
- **Comparison content** ("X vs Y" format that AI Overviews love to cite)
- **"How to choose"** sections with clear criteria

### 3.5 Google Merchant Center

For product visibility in Google Shopping and AI-powered shopping:

- Submit product feed via Merchant Center
- Include: title, description, price, availability, GTIN/MPN, brand, condition, image
- Shipping and return policy structured data
- **No UCP/ACP declaration** — Google's Universal Commerce Protocol is US-only rollout as of 2027, Australia expected later

---

## Part 4 — Off-Page & Ongoing SEO

### 4.1 Google Search Console

- Verify property (DNS TXT record or HTML file)
- Submit all sitemaps
- Monitor: indexing status, crawl errors, Core Web Vitals, Search performance
- Enable Search Generative AI performance report
- Review and fix any manual actions

### 4.2 Bing Webmaster Tools

- Verify and submit sitemaps
- Enable IndexNow for instant indexing on content changes
- Monitor AI Performance report (Copilot citations)

### 4.3 Google Business Profile

- Claim and verify business listing for Burton, SA 5110
- Add: business hours, photos, product categories, service areas
- Link to website
- Encourage review collection (links to existing Trustpilot strategy)

### 4.4 Ongoing Content

- **2–4 blog posts per month** targeting new keywords from the unmapped pool (5,823 remaining)
- **Seasonal content** (summer driving prep, winter maintenance, 4x4 touring season)
- **Product page updates** when new stock arrives
- **Competitor monitoring** — monthly keyword gap check

---

## Part 5 — Implementation Priority

### Phase 1 — Foundation (weeks 1–3)
1. **Next.js rebuild** — migrate from Vite SPA to Next.js App Router
2. **SSG all 682 pages** with proper meta tags, canonicals, breadcrumbs
3. **Structured data** on every page (JSON-LD)
4. **Sitemap generation** (split sitemaps with images)
5. **robots.txt**
6. **Core Web Vitals** optimization (images, fonts, code splitting)
7. **Deploy to Vercel** via GitHub

### Phase 2 — On-Page SEO (weeks 3–4)
8. **Implement keyword map** — titles, H1s, meta descriptions, body copy for all 682 pages
9. **Category content hubs** — buying guides, FAQs, brand grids
10. **Internal linking** — breadcrumbs, related products, cross-category links
11. **Image optimization** — AVIF, descriptive alt text, lazy loading

### Phase 3 — Content & AI (weeks 4–6)
12. **First 20 blog posts** — per blog-post skill spec
13. **Agent-ready files** — llms.txt, ai-plugin.json, product search API
14. **Google Search Console & Merchant Center** setup
15. **Bing Webmaster Tools** + IndexNow

### Phase 4 — Ongoing (monthly)
16. **2–4 new blog posts** per month
17. **Keyword gap monitoring** (quarterly Semrush re-pull)
18. **Core Web Vitals monitoring**
19. **Search Console performance review**
20. **Competitor position tracking**

---

## Metrics to Track

| Metric | Tool | Target (6 months) |
|---|---|---|
| Indexed pages | Google Search Console | 682+ |
| Organic traffic | GSC / Analytics | 2,000+ sessions/month |
| Average position | GSC | Top 20 for T1 keywords |
| Core Web Vitals | GSC / Lighthouse | All green (LCP ≤2.5s, INP ≤200ms, CLS ≤0.1) |
| Lighthouse score | Chrome DevTools | 95+ on all page types |
| Rich results | GSC | Product, FAQ, Breadcrumb showing |
| AI Overview appearances | GSC AI Performance | Tracking baseline |
| Conversion rate | Analytics | 2–3% (industry benchmark for auto parts) |

---

## Dependencies & Decisions Needed

1. **Approve Next.js rebuild** — this is the foundation. Without SSR, nothing else works.
2. **Domain setup** — `auautosparesdirect.com` DNS pointed to Vercel
3. **Google Search Console access** — need to verify the domain
4. **Google Merchant Center** — need to set up the account
5. **Blog author** — who is the author for schema `Person`? (owner name + bio)
6. **Image assets** — hero images, category photos (real workshop/product photos preferred over stock)

---

## Data Files (reference)

- `docs/keywords-clean.json` — 12,433 filtered keywords
- `docs/keyword-map-data.json` — 682-page keyword mapping
- `docs/keyword-map.md` — Human-readable keyword map summary
- `docs/competitors.md` — 13-competitor analysis
- `docs/keywords/*.json` — Raw Semrush data (1,011 + 13 files)
