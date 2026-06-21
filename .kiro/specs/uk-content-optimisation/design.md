# Design Document: UK Content Optimisation

## Overview

This design describes how to add UK-specific content sections to the 8 existing comparison pages on ecommerce-analytics-hub.co.uk. The work is purely content-oriented: new HTML sections inserted into existing static page files, following established Bootstrap 5 patterns and the existing build system (include directives, CSS inlining, dist output).

Each comparison page will receive four new content sections inserted between the existing pricing breakdown and FAQ sections: UK Case Studies, GDPR Compliance, Brexit Data Transfers, and UK Regulatory Considerations. The FAQ sections will be extended with UK-focused questions and updated JSON-LD schema markup. Meta descriptions and headings will be updated with UK keyword targeting.

### Key Design Decisions

1. **Inline content, not partials** — Each page's UK sections contain platform-specific content that varies significantly per page, so they are written directly into each page's HTML rather than as shared includes.
2. **Consistent section ordering** — All 8 pages follow the identical section order for UK content to establish user expectations and simplify testing.
3. **No new CSS required** — All UK sections use existing Bootstrap 5 utility classes and the site's established card/alert/accordion patterns.
4. **No JavaScript changes** — The new content is static HTML. The only structured data change is extending the existing FAQPage JSON-LD blocks.
5. **Content data in platforms.json** — UK-specific platform data (GDPR details, data processing locations, VAT treatment) is already partially in `platforms.json` and will be extended.

## Architecture

### Content Insertion Points

Each comparison page currently follows this structure:

```
Hero Section (H1, intro paragraph)
Feature Comparison Table
Pricing Breakdown (with VAT note)
Pros and Cons
CTA Assessment
Video Placeholder
FAQ Section
Email Capture
```

After this enhancement, the structure becomes:

```
Hero Section (H1 updated with UK keyword, intro paragraph updated)
Feature Comparison Table
Pricing Breakdown (updated with verification date, HMRC reference, annual/monthly dual display)
Pros and Cons
CTA Assessment
Video Placeholder
── NEW UK CONTENT STARTS HERE ──
UK E-commerce Brand Case Studies (H2)
UK GDPR Compliance for [Platform] (H2)
  └── PECR & Cookie Requirements (H3)
  └── Lawful Basis for Data Collection (H3)
  └── UK Regulatory Considerations (H3)
Post-Brexit Data Transfers (H2)
  └── UK Adequacy Decision (H3)
  └── Transfer Mechanisms (H3)
── NEW UK CONTENT ENDS HERE ──
FAQ Section (extended with new UK questions, updated JSON-LD)
Email Capture
```


### Page-Level Changes Diagram

```mermaid
graph TD
    subgraph "Each Comparison Page"
        A[Hero - H1 + meta updated] --> B[Feature Comparison Table]
        B --> C[Pricing Breakdown - updated]
        C --> D[Pros and Cons]
        D --> E[CTA Assessment]
        E --> F[Video Section]
        F --> G["UK Case Studies (NEW)"]
        G --> H["UK GDPR Compliance (NEW)"]
        H --> I["Post-Brexit Data Transfers (NEW)"]
        I --> J["FAQ Section (EXTENDED)"]
        J --> K[Email Capture]
    end
```

## Components and Interfaces

### 1. UK Case Studies Section Template

Each page includes 3 case studies using this HTML pattern:

```html
<section class="mb-5" aria-labelledby="uk-case-studies-heading">
    <h2 id="uk-case-studies-heading" class="h3 fw-bold mb-4">UK E-commerce Brands Using [Platform Category] Analytics</h2>
    <p class="text-muted mb-4">How leading British e-commerce businesses leverage [platform type] for growth.</p>

    <div class="row g-4">
        <div class="col-md-4">
            <div class="card h-100 border-0 shadow-sm">
                <div class="card-body">
                    <h3 class="h5 fw-bold">[Brand Name]</h3>
                    <p class="text-muted small mb-2">[City] · [Category]</p>
                    <p>[50+ word description of analytics use case]</p>
                </div>
            </div>
        </div>
        <!-- Repeat for 2 more case studies -->
    </div>
</section>
```

### 2. GDPR Compliance Section Template

```html
<section class="mb-5" aria-labelledby="gdpr-compliance-heading">
    <h2 id="gdpr-compliance-heading" class="h3 fw-bold mb-4">UK GDPR Compliance: [Platform Name]</h2>
    <p>[Opening paragraph naming platform, referencing Data Protection Act 2018,
    and including "GDPR compliant analytics platform" keyword phrase]</p>

    <div class="card border-warning mb-4">
        <div class="card-body">
            <h3 class="h5 fw-bold">ICO Enforcement & Guidance</h3>
            <p>[Named ICO enforcement action or guidance document reference]</p>
            <p>[Platform-specific DPA ruling if applicable, per requirement 1.8]</p>
        </div>
    </div>

    <h3 class="h5 fw-bold mt-4">PECR & Cookie Requirements</h3>
    <p>[Whether platform uses cookies/tracking tech, PECR Regulation 6 consent requirement]</p>

    <h3 class="h5 fw-bold mt-4">Data Processing & Lawful Basis</h3>
    <p>[Data processing location at country level, DPA availability]</p>
    <p>[Two lawful basis options: consent and legitimate interest, with platform mechanisms]</p>

    <h3 class="h5 fw-bold mt-4">UK Regulatory Considerations</h3>
    <ul>
        <li>[Companies House registration for enterprise vendors]</li>
        <li>[HMRC digital services VAT obligations]</li>
        <li>[ICO registration requirements]</li>
        <li>[Consumer Rights Act 2015 SaaS subscription rights]</li>
    </ul>

    <p>For related UK compliance considerations, see our
        <a href="/[related-page-1]/">[Related Platform]</a> and
        <a href="/[related-page-2]/">[Related Platform]</a> comparisons.</p>
</section>
```

### 3. Brexit Data Transfers Section Template

```html
<section class="mb-5" aria-labelledby="brexit-section-heading">
    <h2 id="brexit-section-heading" class="h3 fw-bold mb-4">Post-Brexit Data Transfers: [Platform Name]</h2>

    <h3 class="h5 fw-bold">UK Adequacy Decision</h3>
    <p>[Current adequacy status, expiry/review date, implications for UK-EU data flows]</p>

    <h3 class="h5 fw-bold mt-4">Transfer Mechanisms for [Platform]</h3>
    <p>[Data processing locations by country]</p>
    <p>[Whether data leaves UK jurisdiction]</p>
    <p>[SCC reliance for UK-EU flows]</p>
    <p>[IDTA reference if data transferred outside UK]</p>
    <p>[UK-US Data Bridge certification status if US processing]</p>

    <div class="alert alert-info" role="note">
        <strong>Note:</strong> [Statement about no transfer mechanism required
        if platform processes exclusively in UK, OR summary of applicable mechanisms]
    </div>
</section>
```

### 4. Updated Pricing Section Pattern

The existing pricing section is enhanced with:

```html
<!-- Added after existing pricing table -->
<p class="text-muted small mt-2">
    <em>Pricing last verified: [Month Year]</em>
</p>

<!-- Enhanced VAT notice (replaces existing alert) -->
<div class="alert alert-info" role="note">
    <strong>VAT Notice:</strong> All prices are exclusive of 20% UK VAT.
    UK VAT-registered businesses can reclaim VAT on these subscriptions
    via their VAT return. [Platform] is based in [Country] — under HMRC
    digital services VAT rules, [reverse charge explanation OR direct VAT
    charge explanation]. See HMRC guidance on digital services VAT for
    non-UK SaaS providers.
</div>

<!-- Annual pricing with dual display -->
<tr>
    <th scope="row">[Platform]</th>
    <td>£[annual_total]/year (£[annual_total/12 rounded 2dp]/month)</td>
</tr>
```

### 5. Updated FAQ Section Pattern

New FAQ items are appended to the existing accordion:

```html
<!-- New UK GDPR FAQ items -->
<div class="accordion-item">
    <h3 class="accordion-header" id="faqHeadUK1">
        <button class="accordion-button collapsed" type="button"
            data-bs-toggle="collapse" data-bs-target="#faqCollapseUK1"
            aria-expanded="false" aria-controls="faqCollapseUK1">
            Is [Platform] GDPR compliant for UK businesses under the Data Protection Act 2018?
        </button>
    </h3>
    <div id="faqCollapseUK1" class="accordion-collapse collapse"
        aria-labelledby="faqHeadUK1" data-bs-parent="#faqAccordion">
        <div class="accordion-body">
            [Answer referencing specific UK regulations, dates, ICO guidance]
        </div>
    </div>
</div>
```

The FAQPage JSON-LD in `<head>` is updated to include all new questions:

```json
{
    "@type": "Question",
    "name": "Is [Platform] GDPR compliant for UK businesses under the Data Protection Act 2018?",
    "acceptedAnswer": {
        "@type": "Answer",
        "text": "[Same answer text as accordion body]"
    }
}
```


### 6. H1 and Meta Description Updates

Each page's `<h1>` and `<meta name="description">` are updated to include the "[Platform] alternative UK" keyword pattern:

| Page | Updated H1 | Meta Description (≤155 chars) |
|------|-----------|-------------------------------|
| google-analytics-alternatives | Best Google Analytics Alternative UK: Top Platforms for E-commerce 2024 | Compare the best Google Analytics alternative UK options for e-commerce. GBP pricing, GDPR compliance, and UK ecommerce analytics tools compared. |
| shopify-analytics-vs-competitors | Shopify Analytics vs Competitors Britain: UK E-commerce Comparison 2024 | Shopify Analytics alternative UK comparison for e-commerce. Feature breakdown, GBP pricing, and GDPR compliant analytics platform options. |
| klaviyo-alternative-platforms | Best Klaviyo Alternative UK: Email Marketing Analytics for E-commerce | Klaviyo alternative UK platforms compared for e-commerce email marketing. GBP pricing, GDPR compliance, and UK ecommerce analytics tools. |
| triple-whale-comparison | Triple Whale vs Competitors Britain: UK Attribution Analytics 2024 | Triple Whale alternative UK options for e-commerce attribution. GBP pricing, GDPR compliant analytics platform comparisons for UK brands. |
| adobe-analytics-alternatives | Best Adobe Analytics Alternative UK: Enterprise Platforms Compared | Adobe Analytics alternative UK options for enterprise e-commerce. GBP pricing, GDPR compliant analytics platform reviews for UK retailers. |
| hotjar-vs-competitors | Hotjar vs Competitors Britain: UK Behaviour Analytics Compared 2024 | Hotjar alternative UK options for e-commerce behaviour analytics. GBP pricing, GDPR compliance, and UK ecommerce analytics tools reviewed. |
| mixpanel-ecommerce-review | Mixpanel Alternative UK: Product Analytics for E-commerce Reviewed | Mixpanel alternative UK platforms for e-commerce product analytics. GDPR compliant analytics platform options with GBP pricing compared. |
| segment-alternatives-uk | Best Segment Alternative UK: Customer Data Platforms for E-commerce | Segment alternative UK platforms for e-commerce data management. GBP pricing, GDPR compliance, and UK ecommerce analytics tools compared. |

### 7. UK Keyword Integration in Subheadings

Each page includes a H2 or H3 containing the "[Platform] vs competitors Britain" or "best [platform] alternatives Britain" pattern. These are placed as the first subheading within the case studies or GDPR sections:

- Within Case Studies section: `<h3>` comparing the platform against British market alternatives
- Within GDPR section: `<h3>` on UK-specific compliance comparison

## Data Models

### Extended Platform Data

The `platforms.json` file's `ukSpecific` field is expanded to a structured object providing content data for the new sections:

```json
{
  "id": "google-analytics",
  "name": "Google Analytics 4",
  "ukContent": {
    "gdpr": {
      "dataProcessingLocation": "United States (with EU region option)",
      "offersDPA": true,
      "usesCookies": true,
      "pecrConsentRequired": true,
      "lawfulBases": ["consent", "legitimate interest"],
      "lawfulBasisMechanisms": {
        "consent": "Consent Mode v2 with granular consent signals",
        "legitimateInterest": "IP anonymisation and data minimisation settings"
      },
      "icoReference": "ICO reprimand to HMRC (2019) for GA tracking without proper consent notices",
      "specificRuling": "Austrian DPA ruling (2022) finding GA4 non-compliant under EU GDPR, influencing ICO guidance"
    },
    "brexit": {
      "dataLeavesUK": true,
      "processingCountries": ["United States", "EU member states"],
      "usesSCC": true,
      "usesIDTA": true,
      "ukUSDataBridge": false,
      "ukOnlyProcessing": false
    },
    "vatTreatment": {
      "providerCountry": "United States",
      "reverseChargeApplies": false,
      "directVATCharged": true,
      "vatReclaimable": true,
      "pricingExcludesVAT": true
    },
    "pricingLastVerified": "01/2025"
  }
}
```


### UK Brand to Page Mapping

Each comparison page receives 3 case studies from this allocation:

| Page | Brand 1 | Brand 2 | Brand 3 | Regional Coverage |
|------|---------|---------|---------|-------------------|
| google-analytics-alternatives | ASOS | Gymshark | Ocado | London, Leicester, London |
| shopify-analytics-vs-competitors | Gymshark | Boohoo | Greggs | Leicester, Manchester, Newcastle |
| klaviyo-alternative-platforms | Boohoo | ASOS | Pretty Little Thing | Manchester, London, Manchester |
| triple-whale-comparison | Gymshark | THG (The Hut Group) | MADE.com | Leicester, Manchester, London |
| adobe-analytics-alternatives | John Lewis | Marks and Spencer | NEXT | London, London, Leicester |
| hotjar-vs-competitors | Currys | Selfridges | Argos | London, London, Birmingham |
| mixpanel-ecommerce-review | THG (The Hut Group) | Ocado | ASOS | Manchester, London, London |
| segment-alternatives-uk | NEXT | John Lewis | Missguided | Leicester, London, Manchester |

**Distinct brands used**: ASOS, Gymshark, Ocado, Boohoo, Greggs, Pretty Little Thing, THG, MADE.com, John Lewis, Marks and Spencer, NEXT, Currys, Selfridges, Argos, Missguided = **15 distinct brands** (exceeds minimum of 8).

### Regional Example Distribution Plan

| Region | Minimum Required | Pages Covered | Example Businesses |
|--------|-----------------|---------------|-------------------|
| London | 3 | google-analytics, klaviyo, adobe-analytics, hotjar, mixpanel, segment | ASOS (HQ Holborn), Ocado (HQ Hatfield/London ops), MADE.com (Camden), John Lewis (Victoria), Selfridges (Oxford St), Argos (Milton Keynes/London) |
| Manchester | 2 | shopify, klaviyo, triple-whale, mixpanel, segment | Boohoo (Dale St), Pretty Little Thing (Ancoats), THG (Airport City), Missguided (Salford) |
| Birmingham | 2 | hotjar, segment | Gymshark (Solihull/Birmingham area), Currys (Fort Dunlop, Birmingham) |
| Other UK regions | — | shopify, adobe-analytics | Greggs (Newcastle), NEXT (Enderby, Leicester), Marks and Spencer (nationwide HQ London) |

**Distribution across pages**: Regional examples appear on all 8 pages (exceeds minimum of 5).

### FAQ Extension Data Model

Each page receives 4 new FAQ items:

| FAQ Category | Count per Page | Question Pattern |
|--------------|---------------|-----------------|
| UK GDPR Compliance | 2 | "Is [Platform] GDPR compliant for UK businesses?", "What UK data protection laws apply to [Platform]?" |
| UK Pricing & VAT | 1 | "How much does [Platform] cost in the UK including VAT?" |
| Post-Brexit Data | 1 | "How does Brexit affect [Platform] data transfers for UK businesses?" |

Each answer must reference:
- A specific UK regulation by name (e.g., "Data Protection Act 2018")
- A specific date or time period
- A named enforcement body or action (e.g., "ICO", "HMRC")

## Correctness Properties

*A property is a characteristic or behaviour that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Section ordering on all pages

*For any* comparison page HTML output, the UK-specific sections SHALL appear in this exact order: UK Case Studies section, then GDPR Compliance section, then Brexit Data Transfers section. All three SHALL appear after the pricing breakdown section and before the FAQ section in the DOM.

**Validates: Requirements 1.7, 9.1, 9.2, 9.3**


### Property 2: UK case study businesses from approved pool

*For any* UK case study referenced on any comparison page, the business name SHALL be a member of the approved pool: ASOS, Boohoo, Gymshark, THG (The Hut Group), MADE.com, Missguided, Pretty Little Thing, Greggs, Ocado, NEXT, John Lewis, Marks and Spencer, Argos, Currys, and Selfridges.

**Validates: Requirements 2.2**

### Property 3: Case study minimum word count

*For any* individual UK case study block on any comparison page, the descriptive paragraph SHALL contain at least 50 words (excluding the brand name heading and city/category label).

**Validates: Requirements 2.3**

### Property 4: British English spelling compliance

*For any* text content on any page (excluding third-party brand names), the content SHALL NOT contain American English spellings from these patterns: words ending in -ization (should be -isation), -ize (should be -ise), -or where British form uses -our (e.g., behavior→behaviour, color→colour), -yze (should be -yse), -er where British form uses -re (center→centre), or -og where British form uses -ogue (catalog→catalogue).

**Validates: Requirements 6.1, 6.2**

### Property 5: British date formatting

*For any* human-visible date displayed in content on any page, the date SHALL conform to DD/MM/YYYY format (day before month), not MM/DD/YYYY.

**Validates: Requirements 6.4**

### Property 6: Platform keyword in primary elements

*For any* comparison page with a target platform name, the page SHALL contain the phrase "[Platform] alternative UK" (or "[Platform] alternatives UK") within at least one of: the H1 element, the meta description, or the first `<p>` element in the main content. The meta description SHALL be at most 155 characters.

**Validates: Requirements 8.1, 8.6**

### Property 7: Competitor keyword in subheadings

*For any* comparison page with a target platform name, the page SHALL contain a H2 or H3 element whose text includes "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain".

**Validates: Requirements 8.3**

### Property 8: UK keyword element distribution

*For any* comparison page, UK keywords (as defined in the glossary: "[Platform] alternative UK", "UK ecommerce analytics tools", "[Platform] vs competitors Britain", "GDPR compliant analytics platform") SHALL appear in at least 3 distinct HTML element types chosen from: H1, H2, H3, meta description, `<p>` body text, and FAQ content.

**Validates: Requirements 8.7**

### Property 9: Heading hierarchy in UK sections

*For any* UK-specific content section (Case Studies, GDPR, Brexit, Regulations), the section title SHALL use a H2 element, and any subsections within it SHALL use H3 elements. No H4 or lower headings SHALL be used as section titles within these blocks.

**Validates: Requirements 9.4**

### Property 10: FAQ questions contain UK intent markers

*For any* newly added FAQ question (those addressing UK GDPR, UK pricing, or Brexit), the question text SHALL contain at least one of: "UK", "Britain", "British", or "GDPR".

**Validates: Requirements 10.4**

### Property 11: FAQPage schema markup validity

*For any* comparison page, the JSON-LD script block with `@type: "FAQPage"` SHALL be valid JSON, SHALL have `@context: "https://schema.org"`, and SHALL contain a `mainEntity` array where every visible FAQ accordion question on the page has a corresponding `Question` entry in the schema with matching `name` and `acceptedAnswer.text` values.

**Validates: Requirements 10.6**

### Property 12: Annual pricing dual display

*For any* platform pricing displayed with an annual plan, the page SHALL show both the annual total in GBP (e.g., "£1,000/year") and the monthly equivalent calculated as annual total divided by 12, rounded to two decimal places (e.g., "£83.33/month").

**Validates: Requirements 3.6**

## Error Handling

Since this feature is purely static content additions, there are no runtime errors to handle. The relevant error scenarios are:

### Build-Time Errors

| Scenario | Handling Strategy |
|----------|-------------------|
| Missing platform data in `platforms.json` for a new UK field | Build script logs warning: "Platform [id] missing ukContent fields". Build continues but flags incomplete pages. |
| Malformed JSON-LD in FAQ schema | Build script validates JSON-LD syntax. If invalid, logs error with file path and fails build to prevent deploying broken schema. |
| Include directive referencing non-existent file | Existing build behaviour: logs error and exits with code 1. No change needed. |

### Content Validation Errors

| Scenario | Handling Strategy |
|----------|-------------------|
| Case study word count below 50 | Content validation script flags: "[Page]: Case study for [Brand] has only [N] words (minimum 50)". |
| American English spelling detected | Spelling lint flags specific words and locations. Does not block build — treated as a warning during content review. |
| Meta description exceeds 155 characters | Build-time check logs: "[Page] meta description is [N] chars (max 155)". Fails build. |
| UK section appears out of order | HTML structure validator flags ordering violation. Fails build. |

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests verify specific content presence and structure on each of the 8 pages:

**Content Presence Tests** (per page):
- GDPR section exists with correct heading format
- Brexit section exists with correct heading format
- Case studies section exists with correct heading format
- At least 3 case study cards present
- VAT notice present below pricing table
- "pricing last verified" date present
- Companies House reference present
- HMRC digital services reference present
- ICO registration reference present
- Consumer Rights Act 2015 reference present
- At least 2 internal links in UK sections to other comparison pages
- Meta description ≤ 155 characters
- "UK ecommerce analytics tools" phrase present in body

**FAQ Extension Tests** (per page):
- At least 2 GDPR-related FAQ questions present
- At least 1 pricing/VAT FAQ question present
- At least 1 Brexit/data transfer FAQ question present
- JSON-LD FAQPage schema includes new questions
- FAQ answers reference specific regulations/dates (not generic)


**Cross-Page Tests**:
- At least 8 distinct UK brands referenced across all pages
- At least 3 London regional examples across all pages
- At least 2 Manchester regional examples across all pages
- At least 2 Birmingham regional examples across all pages
- Regional examples distributed across at least 5 of 8 pages

**British English Tests**:
- Scan all page content for known American spellings
- Verify date formats in content are DD/MM/YYYY
- Verify single quotation marks used for primary quotes

### Property-Based Tests

Property-based tests use `fast-check` (JavaScript) to verify universal properties across generated inputs. Each test runs a minimum of 100 iterations.

**Library**: `fast-check`
**Configuration**: Minimum 100 iterations per property, seed logged for reproducibility.

**Tests**:

1. **Feature: uk-content-optimisation, Property 1: Section ordering on all pages**
   - Generate random page HTML structures with UK sections in various positions
   - Parse DOM and verify ordering: case studies → GDPR → Brexit, all after pricing and before FAQ

2. **Feature: uk-content-optimisation, Property 4: British English spelling compliance**
   - Generate random English text strings containing potential British/American variants
   - Run through spelling checker function
   - Verify American patterns are detected and flagged

3. **Feature: uk-content-optimisation, Property 5: British date formatting**
   - Generate random dates (day, month, year components)
   - Run through date formatting function
   - Verify output matches DD/MM/YYYY pattern

4. **Feature: uk-content-optimisation, Property 6: Platform keyword in primary elements**
   - Generate random platform names of varying lengths
   - Generate page meta/H1/first paragraph using template
   - Verify "[Platform] alternative UK" appears in at least one target element and meta ≤ 155 chars

5. **Feature: uk-content-optimisation, Property 8: UK keyword element distribution**
   - Generate random page content with varying keyword placements across element types
   - Count distinct element types containing UK keywords
   - Verify count >= 3

6. **Feature: uk-content-optimisation, Property 11: FAQPage schema markup validity**
   - Generate random sets of FAQ question/answer pairs
   - Render through schema generation function
   - Verify output is valid JSON with correct @type, @context, and matching entries

7. **Feature: uk-content-optimisation, Property 12: Annual pricing dual display**
   - Generate random annual price values (integers and decimals)
   - Run through pricing display function
   - Verify output contains both annual total and correct monthly equivalent (annual/12 rounded to 2dp)

### Integration Tests

- **Full build validation**: Run build script, verify all 8 dist pages contain new UK sections
- **Schema markup validation**: Parse all JSON-LD blocks from built pages, validate against Schema.org specifications
- **Internal link integrity**: Verify all internal links in UK sections resolve to existing pages (no 404s)
- **HTML validation**: Run W3C validator on all built pages to catch structural issues

### Content Lint Script

A new content validation script (`build/validate-uk-content.js`) checks:
- Section ordering per page
- Minimum case study count and word count
- Required keyword presence
- British English spelling (dictionary-based scan)
- Meta description length
- FAQPage schema completeness

This runs as part of the build pipeline before deployment.
