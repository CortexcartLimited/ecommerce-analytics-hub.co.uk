# Design Document

## Overview

This design describes a static competitive analysis website for "ecommerce-analytics-hub.co.uk" — a lead generation engine targeting UK e-commerce businesses comparing analytics platforms. The site funnels visitors toward CortexCart consultation services through SEO-optimised comparison content, feature matrices, and pricing breakdowns in GBP.

The architecture is a fully static site (HTML/CSS/JS) built with Bootstrap 5, deployed on AWS infrastructure (S3, CloudFront, Route 53, ACM, SES). A serverless contact form backend uses API Gateway + Lambda + SES for form processing. The site is optimised for Core Web Vitals, accessibility (WCAG 2.1 AA), and UK-focused SEO.

### Key Design Decisions

1. **Static-first architecture** — No server-side rendering. All pages are pre-built HTML served from S3 via CloudFront, ensuring minimal latency and cost.
2. **Serverless form backend** — API Gateway + Lambda + SES handles contact form and email capture submissions without maintaining servers.
3. **Client-side search** — A JSON-based search index loaded on demand enables platform filtering without a backend API.
4. **Bootstrap 5 with custom theme** — Provides responsive, accessible components out of the box with a professional blue/white colour scheme.
5. **CloudFormation for IaC** — All AWS resources provisioned declaratively for repeatable deployments.
6. **GA4 with consent management** — Tracking loads only after cookie consent, complying with UK ICO regulations.

## Architecture

### System Architecture Diagram

```mermaid
graph TB
    subgraph "User Browser"
        A[Visitor] --> B[CloudFront Edge]
    end

    subgraph "AWS Edge"
        B --> C[CloudFront Distribution]
        C -->|Static Assets| D[S3 Bucket]
        C -->|Form API| E[API Gateway]
    end

    subgraph "AWS Serverless"
        E --> F[Lambda Function]
        F --> G[SES - Email Delivery]
    end

    subgraph "DNS & SSL"
        H[Route 53] --> C
        I[ACM Certificate] --> C
    end

    subgraph "Analytics"
        A -->|Events| J[Google Analytics 4]
    end
```

### Request Flow

1. **DNS Resolution**: Visitor requests `ecommerce-analytics-hub.co.uk` → Route 53 resolves to CloudFront distribution
2. **TLS Handshake**: CloudFront presents ACM certificate for HTTPS
3. **Asset Delivery**: CloudFront serves cached static files from S3 origin (gzip/Brotli compressed)
4. **Client-Side Rendering**: Browser renders HTML, loads Bootstrap CSS, executes JS modules
5. **Form Submission**: Contact form POSTs to API Gateway → Lambda validates and forwards via SES
6. **Analytics**: GA4 fires events after cookie consent granted

### Deployment Architecture

```mermaid
graph LR
    A[Developer] -->|deploy.sh| B[AWS CLI / CloudFormation]
    B --> C[Create/Update S3 Bucket]
    B --> D[Create/Update CloudFront]
    B --> E[Create/Update Route 53]
    B --> F[Create/Update ACM Cert]
    B --> G[Create/Update API Gateway + Lambda]
    A -->|sync| C
    A -->|invalidate| D
```

## Components and Interfaces

### File/Folder Structure

```
ecommerce-analytics-hub.co.uk/
├── src/
│   ├── index.html                          # Homepage
│   ├── contact.html                        # Contact page
│   ├── privacy-policy.html                 # Privacy policy
│   ├── google-analytics-alternatives/
│   │   └── index.html
│   ├── shopify-analytics-vs-competitors/
│   │   └── index.html
│   ├── klaviyo-alternative-platforms/
│   │   └── index.html
│   ├── triple-whale-comparison/
│   │   └── index.html
│   ├── adobe-analytics-alternatives/
│   │   └── index.html
│   ├── hotjar-vs-competitors/
│   │   └── index.html
│   ├── mixpanel-ecommerce-review/
│   │   └── index.html
│   ├── segment-alternatives-uk/
│   │   └── index.html
│   ├── css/
│   │   ├── critical.css                    # Inlined critical CSS
│   │   ├── main.css                        # Main stylesheet (deferred)
│   │   └── comparison-tables.css           # Table-specific styles
│   ├── js/
│   │   ├── search-module.js                # Client-side search logic
│   │   ├── contact-form.js                 # Form validation and submission
│   │   ├── email-capture.js                # Email capture form handler
│   │   ├── exit-intent.js                  # Exit-intent popup logic
│   │   ├── cookie-consent.js               # Cookie consent banner
│   │   ├── analytics.js                    # GA4 event helpers
│   │   └── comparison-matrix.js            # Table interaction (sort/filter)
│   ├── img/
│   │   ├── hero/                           # Hero section images
│   │   ├── platforms/                      # Platform logos
│   │   ├── video-thumbnails/               # Video placeholder thumbnails
│   │   └── icons/                          # UI icons (SVG)
│   ├── data/
│   │   └── platforms.json                  # Platform data for search index
│   └── includes/
│       ├── header.html                     # Reusable header partial
│       ├── footer.html                     # Reusable footer partial
│       ├── cta-consultation.html           # CTA component partial
│       ├── cta-assessment.html             # Assessment CTA partial
│       ├── exit-intent-modal.html          # Exit-intent modal partial
│       ├── cookie-banner.html              # Cookie consent banner partial
│       └── email-capture-form.html         # Email capture partial
├── infrastructure/
│   ├── cloudformation.yaml                 # Main CloudFormation template
│   ├── lambda/
│   │   └── contact-form-handler/
│   │       ├── index.js                    # Lambda handler code
│   │       └── package.json
│   └── deploy.sh                           # Deployment script
├── build/
│   └── build.js                            # Build script (inlines partials, critical CSS)
├── README.md
└── package.json
```

### Component Architecture

#### 1. Header Component (`includes/header.html`)

**Responsibility**: Consistent navigation across all pages with responsive mobile menu.

**Interface**:
- Renders site logo, navigation links to all comparison pages, and a "Get Consultation" CTA button
- Uses Bootstrap 5 navbar with collapse on mobile
- Includes ARIA landmarks (`role="banner"`, `nav` element with `aria-label`)

#### 2. Footer Component (`includes/footer.html`)

**Responsibility**: Site-wide footer with branding, links, and legal information.

**Interface**:
- "Powered by CortexCart" branding
- Links to privacy policy, contact page, and all comparison pages
- Copyright notice and GDPR statement
- ARIA landmark (`role="contentinfo"`)

#### 3. CTA Components (`includes/cta-consultation.html`, `includes/cta-assessment.html`)

**Responsibility**: Reusable call-to-action blocks directing visitors to CortexCart services.

**Interface**:
- `cta-consultation`: Displays "Get Expert Consultation" with link to CortexCart
- `cta-assessment`: Displays "Get Professional Assessment" with link to CortexCart
- Both fire GA4 custom events on click (`cta_click` event with label and page path)
- Accessible: keyboard-focusable, sufficient colour contrast, clear link purpose

#### 4. Search Module (`js/search-module.js`)

**Responsibility**: Client-side filtering of analytics platforms by features and budget.

**Interface**:
```javascript
// Public API
SearchModule.init(containerSelector, dataUrl)
SearchModule.filter({ features: string[], budgetRange: { min: number, max: number } })
SearchModule.reset()
SearchModule.getResults() → Platform[]
```

**Behaviour**:
- Loads `data/platforms.json` on initialisation
- Filters platforms matching ALL selected features AND within budget range
- Updates DOM to show/hide platform cards
- Debounces input to 300ms for performance
- Emits `search_performed` GA4 event

#### 5. Contact Form Module (`js/contact-form.js`)

**Responsibility**: Client-side validation and AJAX submission of the contact form.

**Interface**:
```javascript
// Public API
ContactForm.init(formSelector, apiEndpoint)
ContactForm.validate() → { valid: boolean, errors: { field: string, message: string }[] }
ContactForm.submit() → Promise<{ success: boolean, message: string }>
```

**Validation Rules**:
- `name`: Required, minimum 2 characters
- `email`: Required, valid email format (RFC 5322 simplified)
- `company`: Optional
- `message`: Optional
- `gdprConsent`: Required (checkbox must be checked)

**Submission Flow**:
1. Validate all fields client-side
2. POST JSON to API Gateway endpoint
3. On success: display confirmation message, fire `generate_lead` GA4 event
4. On error: display user-friendly error, retain form data

#### 6. Exit-Intent Module (`js/exit-intent.js`)

**Responsibility**: Detect exit intent on desktop and display a modal overlay.

**Interface**:
```javascript
// Public API
ExitIntent.init(modalSelector, options)
ExitIntent.hasBeenShown() → boolean
ExitIntent.dismiss()
```

**Behaviour**:
- Listens for `mouseout` event on `document` where `clientY < 0` (cursor leaves viewport top)
- Checks `sessionStorage` flag; does not display if already shown this session
- Does not activate on mobile (detected via `window.matchMedia('(hover: none)')`)
- Dismissible via: click outside modal, Escape key, dismiss button
- Sets `sessionStorage` flag on display to prevent re-triggering

#### 7. Cookie Consent Module (`js/cookie-consent.js`)

**Responsibility**: Manage cookie consent banner and conditionally load GA4.

**Interface**:
```javascript
// Public API
CookieConsent.init(bannerSelector)
CookieConsent.hasConsented() → boolean
CookieConsent.accept()
CookieConsent.reject()
```

**Behaviour**:
- Displays banner on first visit (checks `localStorage` for stored preference)
- If accepted: loads GA4 tracking script, stores consent in `localStorage`
- If rejected: does not load GA4, stores rejection in `localStorage`
- Banner does not reappear once a choice is stored

#### 8. Email Capture Module (`js/email-capture.js`)

**Responsibility**: Handle inline email capture forms on comparison pages.

**Interface**:
```javascript
// Public API
EmailCapture.init(formSelector, apiEndpoint)
EmailCapture.validate(email) → boolean
EmailCapture.submit(email) → Promise<{ success: boolean }>
```

**Behaviour**:
- Validates email format client-side
- POSTs to API Gateway endpoint
- On success: displays confirmation, fires `email_capture` GA4 event
- On error: displays error message

#### 9. Analytics Helper Module (`js/analytics.js`)

**Responsibility**: Wrapper for GA4 event tracking with consent checks.

**Interface**:
```javascript
// Public API
Analytics.init(measurementId)
Analytics.trackEvent(eventName, parameters)
Analytics.trackConversion(conversionName, parameters)
Analytics.isEnabled() → boolean
```

**Behaviour**:
- Only fires events if `CookieConsent.hasConsented() === true`
- Provides consistent event parameter structure (page_path, event_label)
- Queues events fired before consent and replays them if consent is later granted

#### 10. Comparison Matrix Module (`js/comparison-matrix.js`)

**Responsibility**: Interactive table sorting and responsive behaviour for comparison matrices.

**Interface**:
```javascript
// Public API
ComparisonMatrix.init(tableSelector)
ComparisonMatrix.sort(columnIndex, direction)
ComparisonMatrix.enableResponsiveScroll()
```

**Behaviour**:
- Adds click-to-sort on table headers
- On viewports < 768px: enables horizontal scroll container
- Maintains ARIA attributes for sorted columns (`aria-sort`)

### Serverless Backend Components

#### 11. API Gateway

**Configuration**:
- REST API with two POST endpoints:
  - `/contact` — Contact form submissions
  - `/email-capture` — Email guide requests
- CORS enabled for `ecommerce-analytics-hub.co.uk` origin
- Request validation via API Gateway request models
- Rate limiting: 10 requests per second per IP (to prevent abuse)

#### 12. Lambda Function (`infrastructure/lambda/contact-form-handler/index.js`)

**Responsibility**: Validate form submissions and send emails via SES.

**Interface**:
- Input: JSON body with `name`, `email`, `company`, `message`, `type` (contact | email-capture)
- Output: `{ statusCode: 200|400|500, body: { success: boolean, message: string } }`

**Behaviour**:
- Validates input server-side (double validation)
- For `type: "contact"`: Sends form data to CortexCart email via SES
- For `type: "email-capture"`: Sends guide download link to visitor email via SES
- Returns appropriate error codes with descriptive messages

### Build System

#### 13. Build Script (`build/build.js`)

**Responsibility**: Assemble final HTML from partials and optimise assets.

**Process**:
1. Read all HTML files from `src/`
2. Replace `<!-- include:filename.html -->` directives with partial content
3. Inline `critical.css` into `<style>` tags in `<head>`
4. Add `loading="lazy"` to below-fold images
5. Minify HTML output
6. Copy assets (CSS, JS, images, data) to `dist/` folder
7. Generate sitemap.xml

## Data Models

### Platform Data (`data/platforms.json`)

```json
{
  "platforms": [
    {
      "id": "google-analytics",
      "name": "Google Analytics 4",
      "slug": "google-analytics-alternatives",
      "category": "Web Analytics",
      "features": ["ecommerce-tracking", "custom-events", "audience-segmentation", "real-time-reports"],
      "pricing": {
        "currency": "GBP",
        "plans": [
          { "name": "Free", "monthlyPrice": 0, "annualPrice": 0 },
          { "name": "360", "monthlyPrice": 10000, "annualPrice": 100000 }
        ]
      },
      "rating": 4.2,
      "pros": ["Free tier available", "Deep Google ecosystem integration"],
      "cons": ["Complex setup", "Data sampling on free tier"],
      "gdprCompliant": true,
      "ukSpecific": "UK data residency available via EU region settings"
    }
  ]
}
```

### Contact Form Submission Payload

```json
{
  "name": "string (required, min 2 chars)",
  "email": "string (required, valid email)",
  "company": "string (optional)",
  "message": "string (optional)",
  "gdprConsent": "boolean (required, must be true)",
  "type": "contact",
  "source": "string (page path where form was submitted)"
}
```

### Email Capture Payload

```json
{
  "email": "string (required, valid email)",
  "gdprConsent": "boolean (required, must be true)",
  "type": "email-capture",
  "guide": "string (guide identifier)",
  "source": "string (page path)"
}
```

### GA4 Event Schema

| Event Name | Parameters | Trigger |
|---|---|---|
| `generate_lead` | `source`, `page_path` | Contact form submission |
| `cta_click` | `cta_label`, `page_path` | CTA button click |
| `email_capture` | `guide`, `page_path` | Email capture submission |
| `search_performed` | `features`, `budget_range`, `results_count` | Search filter applied |
| `exit_intent_shown` | `page_path` | Exit-intent popup displayed |
| `exit_intent_converted` | `page_path` | Exit-intent email submitted |

### SEO Schema Markup (per Comparison Page)

```json
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "Google Analytics 4",
  "description": "Web analytics platform for e-commerce tracking",
  "offers": {
    "@type": "AggregateOffer",
    "priceCurrency": "GBP",
    "lowPrice": "0",
    "highPrice": "10000"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.2",
    "bestRating": "5",
    "reviewCount": "1200"
  }
}
```

```json
{
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": "What are the best alternatives to Google Analytics for UK e-commerce?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "..."
      }
    }
  ]
}
```

### CloudFormation Resource Model

| Resource | Type | Key Properties |
|---|---|---|
| S3 Bucket | `AWS::S3::Bucket` | WebsiteConfiguration, BucketPolicy (OAC) |
| CloudFront Distribution | `AWS::CloudFront::Distribution` | Origins (S3), ViewerCertificate (ACM), CacheBehaviors |
| Origin Access Control | `AWS::CloudFront::OriginAccessControl` | SigningProtocol: sigv4 |
| Route 53 Record (apex) | `AWS::Route53::RecordSet` | AliasTarget → CloudFront |
| Route 53 Record (www) | `AWS::Route53::RecordSet` | AliasTarget → CloudFront |
| ACM Certificate | `AWS::CertificateManager::Certificate` | DomainName, SubjectAlternativeNames, ValidationMethod: DNS |
| API Gateway | `AWS::ApiGateway::RestApi` | POST /contact, POST /email-capture |
| Lambda Function | `AWS::Lambda::Function` | Runtime: nodejs20.x, Handler: index.handler |
| SES Identity | Manual config | Verified domain for sending |

## Correctness Properties

*A property is a characteristic or behaviour that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Pricing always displayed in GBP

*For any* platform pricing data object rendered by the comparison matrix or comparison page template, the output HTML SHALL contain the "£" symbol and a valid numeric amount with no other currency symbols present.

**Validates: Requirements 6.3, 16.1**

### Property 2: Title tag length constraint

*For any* valid page in the site (given a platform name and page type), the generated title tag SHALL be at most 60 characters in length and SHALL follow the pattern "[Platform] vs Competitors | UK E-commerce Analytics Hub" (or homepage variant).

**Validates: Requirements 7.1**

### Property 3: Meta description length constraint

*For any* generated meta description string for a page, the output SHALL be at most 155 characters in length and SHALL contain the target keyword for that page.

**Validates: Requirements 7.2**

### Property 4: Internal linking minimum

*For any* Comparison_Page in the site, the page HTML SHALL contain hyperlinks to at least 3 other distinct Comparison_Pages within the site.

**Validates: Requirements 7.5**

### Property 5: Contact form validation correctness

*For any* input to the contact form validation function: if `name` is empty or fewer than 2 characters, OR `email` is not a valid email format, OR `gdprConsent` is false, THEN the validation SHALL return `valid: false` with appropriate error messages. Conversely, if all required fields are valid, validation SHALL return `valid: true`.

**Validates: Requirements 8.2, 8.6**

### Property 6: Email format validation correctness

*For any* string input to the email validation function, the function SHALL return `true` if and only if the string conforms to a valid email format (contains exactly one `@`, has a non-empty local part, and has a domain with at least one dot).

**Validates: Requirements 10.2**

### Property 7: Cookie consent gates analytics loading

*For any* sequence of user consent interactions, the GA4 tracking code SHALL only be active (firing events) when `CookieConsent.hasConsented()` returns `true`. If consent has not been granted or has been rejected, no analytics events SHALL be dispatched.

**Validates: Requirements 9.4**

### Property 8: Exit-intent displays at most once per session

*For any* sequence of exit-intent trigger events (cursor leaving viewport top) within a single browser session, the Exit_Intent_Popup SHALL be displayed at most once. After the first display (whether dismissed or converted), subsequent triggers SHALL NOT display the popup again.

**Validates: Requirements 11.2**

### Property 9: Non-decorative images have alt text

*For any* `<img>` element in the built site output that is not marked as decorative (i.e., does not have `role="presentation"` or `alt=""`), the element SHALL have a non-empty `alt` attribute.

**Validates: Requirements 13.2**

### Property 10: Colour contrast compliance

*For any* text colour and background colour pair defined in the site's CSS, the computed contrast ratio SHALL be at least 4.5:1 for normal text (< 18pt or < 14pt bold) and at least 3:1 for large text (≥ 18pt or ≥ 14pt bold).

**Validates: Requirements 13.4**

### Property 11: Below-fold images are lazy-loaded

*For any* `<img>` element in the built HTML output that the build system identifies as below-the-fold, the element SHALL have the attribute `loading="lazy"`.

**Validates: Requirements 14.4**

## Error Handling

### Client-Side Errors

| Scenario | Handling Strategy |
|---|---|
| Contact form API unreachable | Display "Unable to submit form. Please try again or email us directly at [address]." Retain all form data. |
| Contact form API returns 4xx | Display specific validation error from API response. Highlight invalid fields. |
| Contact form API returns 5xx | Display "Something went wrong on our end. Please try again in a moment." Retain form data. |
| Email capture API error | Display inline error below the email field. Retain entered email. |
| Search data (platforms.json) fails to load | Display "Search is temporarily unavailable" in the search container. Log error to console. |
| GA4 script blocked (ad blocker) | Gracefully degrade — site functions normally without analytics. No user-facing error. |
| Cookie consent localStorage unavailable | Default to not loading GA4. Show consent banner on every page load. |

### Server-Side Errors (Lambda)

| Scenario | Handling Strategy |
|---|---|
| Invalid request body | Return 400 with `{ success: false, message: "Please provide [missing fields]" }` |
| Email validation fails server-side | Return 400 with `{ success: false, message: "Please provide a valid email address" }` |
| SES send failure | Log error to CloudWatch. Return 500 with `{ success: false, message: "Unable to process your request" }` |
| SES rate limit exceeded | Return 503 with `{ success: false, message: "Service temporarily busy" }`. Include `Retry-After` header. |
| Unexpected exception | Log full stack trace to CloudWatch. Return 500 with generic error message. Never expose internal details. |

### Deployment Errors

| Scenario | Handling Strategy |
|---|---|
| AWS credentials missing/invalid | Print "Error: AWS credentials not configured. Run 'aws configure' first." Exit code 1. |
| S3 sync failure | Print error details from AWS CLI. Halt deployment. Do not invalidate CloudFront. |
| CloudFront invalidation failure | Print warning but do not fail deployment (content will eventually refresh via TTL). |
| CloudFormation stack failure | Print stack events showing the failed resource. Initiate automatic rollback. |
| SSL certificate validation timeout | Print "Certificate DNS validation pending. Ensure Route 53 records are correct." Exit code 1. |

### Build Errors

| Scenario | Handling Strategy |
|---|---|
| Missing partial file | Print "Error: Include file [filename] not found." Exit code 1. Do not produce partial output. |
| Invalid HTML in source | Print warning with file and line. Continue build (don't block on HTML validation). |
| Missing platforms.json | Print "Error: data/platforms.json not found. Search module will not function." Exit code 1. |

## Testing Strategy

### Unit Tests (Example-Based)

Unit tests verify specific, concrete scenarios using a test runner (Jest for Node.js/Lambda code, and a browser-based runner or jsdom for client-side modules).

**Lambda Function Tests**:
- Valid contact form submission → returns 200
- Missing required fields → returns 400 with field-specific errors
- Invalid email format → returns 400
- SES failure mock → returns 500 with user-friendly message
- Email capture with valid email → returns 200
- Rate limit scenario → returns 503

**Build Script Tests**:
- Partials correctly inlined into HTML
- Critical CSS inlined in `<style>` tag
- Non-critical CSS has `rel="preload"` or deferred loading
- Sitemap.xml generated with all page URLs
- One H1 per page in output
- Schema markup present on comparison pages

**UI Component Tests (jsdom)**:
- Exit-intent modal shows on simulated mouseout with `clientY < 0`
- Exit-intent does not show on mobile media query match
- Cookie consent banner appears on first visit
- Cookie consent stores preference in localStorage
- CTA click fires analytics event (mocked)

### Property-Based Tests

Property-based tests use a PBT library (fast-check for JavaScript) to verify universal properties across generated inputs. Each test runs a minimum of 100 iterations.

**Library**: `fast-check` (JavaScript/TypeScript)

**Configuration**: Minimum 100 iterations per property, seed logged for reproducibility.

**Tests**:

1. **Feature: ecommerce-analytics-hub, Property 1: Pricing always displayed in GBP**
   - Generate random platform pricing objects
   - Render through pricing template function
   - Assert output contains "£" and valid numeric amount

2. **Feature: ecommerce-analytics-hub, Property 2: Title tag length constraint**
   - Generate random platform names (varying lengths)
   - Generate title through template function
   - Assert length ≤ 60 characters

3. **Feature: ecommerce-analytics-hub, Property 3: Meta description length constraint**
   - Generate random keywords and description templates
   - Generate meta description through template function
   - Assert length ≤ 155 characters and contains keyword

4. **Feature: ecommerce-analytics-hub, Property 5: Contact form validation correctness**
   - Generate random form inputs (valid and invalid names, emails, consent states)
   - Run through validation function
   - Assert: invalid inputs → `valid: false` with errors; valid inputs → `valid: true`

5. **Feature: ecommerce-analytics-hub, Property 6: Email format validation correctness**
   - Generate random strings (valid emails, invalid strings, edge cases)
   - Run through email validation function
   - Assert: true if and only if valid email format

6. **Feature: ecommerce-analytics-hub, Property 7: Cookie consent gates analytics**
   - Generate random sequences of consent/reject/check actions
   - Simulate through consent state machine
   - Assert: analytics events only dispatched when consent is active

7. **Feature: ecommerce-analytics-hub, Property 8: Exit-intent at most once per session**
   - Generate random sequences of trigger events
   - Simulate through exit-intent state machine
   - Assert: popup shown count ≤ 1

### Integration Tests

- **Contact form end-to-end**: Submit form via API Gateway → verify Lambda executes → verify SES sends email (using SES sandbox)
- **Email capture end-to-end**: Submit email → verify confirmation email sent
- **CloudFront delivery**: Request pages via HTTPS → verify correct response headers, compression, caching
- **DNS resolution**: Verify apex and www domains resolve to CloudFront

### Performance Tests

- **Lighthouse CI**: Run on each page, assert performance score ≥ 90, LCP ≤ 2.5s, CLS ≤ 0.1
- **WebPageTest**: Verify first byte time and full page load on simulated 4G

### Accessibility Tests

- **axe-core automated scans**: Run on all pages, assert zero critical/serious violations
- **Manual testing**: Keyboard navigation, screen reader compatibility (NVDA/VoiceOver)
- Note: Full WCAG 2.1 AA validation requires manual testing with assistive technologies and expert accessibility review

### SEO Validation Tests

- Verify each page has valid Schema_Markup (JSON-LD parseable, correct @type)
- Verify each page has exactly one H1
- Verify all internal links are not broken (no 404s)
- Verify sitemap.xml is valid and contains all page URLs

