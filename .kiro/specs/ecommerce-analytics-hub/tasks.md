# Implementation Plan: E-commerce Analytics Hub

## Overview

A static competitive analysis website for ecommerce-analytics-hub.co.uk, built with Bootstrap 5, deployed on AWS (S3, CloudFront, Route 53, ACM, SES). Implementation follows a bottom-up approach: infrastructure first, then build system, then core pages, then interactive JS modules, then deployment automation.

## Tasks

- [x] 1. Set up project structure, package.json, and build tooling
  - Create the directory structure as defined in the design (src/, infrastructure/, build/)
  - Create package.json with project metadata and build dependencies (html-minifier, fs-extra)
  - Create build/build.js that processes HTML includes, inlines critical CSS, adds lazy-loading, minifies HTML, generates sitemap.xml, and copies assets to dist/
  - _Requirements: 1.3, 14.4, 14.5_

- [x] 2. Create CloudFormation infrastructure template
  - [x] 2.1 Create infrastructure/cloudformation.yaml with S3 bucket, Origin Access Control, and bucket policy
    - S3 bucket configured for static hosting with index.html default document
    - Bucket policy restricting access to CloudFront via OAC
    - _Requirements: 1.1, 1.2_

  - [x] 2.2 Add CloudFront distribution to cloudformation.yaml
    - Distribution using S3 origin with OAC
    - HTTPS-only with HTTP-to-HTTPS redirect
    - Cache-control with 86400s minimum TTL
    - Gzip and Brotli compression enabled
    - ViewerCertificate referencing ACM cert
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [x] 2.3 Add ACM certificate to cloudformation.yaml
    - Cover ecommerce-analytics-hub.co.uk and *.ecommerce-analytics-hub.co.uk
    - Provisioned in us-east-1
    - DNS validation method
    - _Requirements: 4.1, 4.2, 4.3_

  - [x] 2.4 Add Route 53 hosted zone and records to cloudformation.yaml
    - A record alias for apex domain → CloudFront
    - A record alias for www subdomain → CloudFront
    - DNS validation records for ACM certificate
    - _Requirements: 3.1, 3.2, 3.3_

  - [x] 2.5 Add API Gateway, Lambda function, and SES resources to cloudformation.yaml
    - REST API with POST /contact and POST /email-capture endpoints
    - CORS configured for the domain origin
    - Lambda function (nodejs20.x runtime)
    - IAM role with SES send permissions
    - _Requirements: 8.3, 10.3_

- [x] 3. Implement Lambda contact form handler
  - [x] 3.1 Create infrastructure/lambda/contact-form-handler/index.js and package.json
    - Handle two types: "contact" (sends form data to CortexCart email) and "email-capture" (sends guide link to visitor)
    - Server-side validation: name required (min 2 chars), email required (valid format), gdprConsent required (true)
    - Return appropriate status codes (200, 400, 500) with descriptive messages
    - _Requirements: 8.3, 8.5, 10.3_

  - [ ]* 3.2 Write unit tests for Lambda handler
    - Test valid contact submission returns 200
    - Test missing required fields returns 400
    - Test SES error returns 500 with user-friendly message
    - _Requirements: 8.3, 8.5_

- [x] 4. Create shared HTML partials and CSS
  - [x] 4.1 Create src/includes/header.html
    - Bootstrap 5 navbar with responsive collapse
    - Navigation links to all 8 comparison pages plus homepage and contact
    - "Get Consultation" CTA button in nav
    - ARIA landmarks (role="banner", nav with aria-label)
    - _Requirements: 12.1, 13.3, 13.5_

  - [x] 4.2 Create src/includes/footer.html
    - "Powered by CortexCart" branding
    - Links to privacy policy, contact, and all comparison pages
    - Copyright and GDPR statement
    - ARIA landmark (role="contentinfo")
    - _Requirements: 5.5, 13.5_

  - [x] 4.3 Create src/includes/cta-consultation.html and src/includes/cta-assessment.html
    - cta-consultation: "Get Expert Consultation" with CortexCart link
    - cta-assessment: "Get Professional Assessment" with CortexCart link
    - Both keyboard-focusable with visible focus indicators
    - data-attributes for GA4 event tracking (cta_label, page_path)
    - _Requirements: 5.3, 6.5, 9.3, 13.3_

  - [x] 4.4 Create src/includes/exit-intent-modal.html
    - Modal overlay with email capture field and dismiss button
    - Value offer messaging (free comparison guide)
    - GDPR consent statement
    - Dismissible via close button, outside click, Escape key
    - _Requirements: 11.1, 11.3, 11.4_

  - [x] 4.5 Create src/includes/cookie-banner.html
    - Accept/Reject buttons
    - Clear explanation of cookie usage per UK ICO requirements
    - _Requirements: 9.4_

  - [x] 4.6 Create src/includes/email-capture-form.html
    - Email input with validation
    - GDPR-compliant consent statement
    - Submit button with loading state
    - _Requirements: 10.1, 10.2, 10.4_

  - [x] 4.7 Create src/css/critical.css and src/css/main.css
    - critical.css: above-fold styles (hero, nav, comparison matrix header) — will be inlined by build
    - main.css: Bootstrap 5 theme overrides with blue/white colour scheme, focus indicators, 4.5:1 contrast ratios
    - _Requirements: 12.1, 12.3, 13.4, 14.5_

  - [x] 4.8 Create src/css/comparison-tables.css
    - Responsive table styles: horizontal scroll on viewports < 768px
    - Stacked/card layout alternative for mobile
    - Sortable column header indicators
    - _Requirements: 12.4_

- [x] 5. Checkpoint
  - Ensure build script runs successfully assembling partials
  - Ensure CloudFormation template validates with `aws cloudformation validate-template`
  - Ask the user if questions arise.

- [x] 6. Build the Homepage (src/index.html)
  - [x] 6.1 Create src/index.html with hero section, comparison matrix, search module, and CTA
    - Hero heading: "Find the Perfect E-commerce Analytics Platform for Your UK Business"
    - Comparison matrix with 8+ platforms showing features, GBP pricing, ratings
    - Include search-module container (feature filters and budget range slider)
    - CTA: "Get Expert Consultation" linking to CortexCart
    - Include header/footer partials, exit-intent modal, cookie banner
    - Schema.org Organization markup in JSON-LD
    - Title tag ≤ 60 chars, meta description ≤ 155 chars
    - Exactly one H1 tag
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 7.1, 7.2, 7.3_

  - [x] 6.2 Create src/data/platforms.json with data for all 8 platforms
    - Include id, name, slug, category, features array, pricing in GBP with plans, rating, pros, cons, gdprCompliant flag, ukSpecific notes
    - Reference GDPR and VAT where applicable
    - _Requirements: 5.2, 16.1, 16.2, 16.3_

- [x] 7. Build Comparison Pages
  - [x] 7.1 Create src/google-analytics-alternatives/index.html
    - Feature comparison table (5+ competing platforms)
    - Pricing breakdown in GBP (£)
    - Pros and cons for Google Analytics
    - CTA "Get Professional Assessment"
    - Sidebar with links to 3+ related comparison pages
    - FAQ section (5+ questions) with FAQPage schema markup
    - Video placeholder with thumbnail and play button overlay
    - Email capture form for comparison guide
    - Product schema markup in JSON-LD
    - GDPR and VAT references in pricing content
    - British English spelling throughout
    - Title tag ≤ 60 chars, meta description ≤ 155 chars, one H1
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.2 Create src/shopify-analytics-vs-competitors/index.html
    - Same structure as 7.1 adapted for Shopify Analytics content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.3 Create src/klaviyo-alternative-platforms/index.html
    - Same structure as 7.1 adapted for Klaviyo content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.4 Create src/triple-whale-comparison/index.html
    - Same structure as 7.1 adapted for Triple Whale content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.5 Create src/adobe-analytics-alternatives/index.html
    - Same structure as 7.1 adapted for Adobe Analytics content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.6 Create src/hotjar-vs-competitors/index.html
    - Same structure as 7.1 adapted for Hotjar content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.7 Create src/mixpanel-ecommerce-review/index.html
    - Same structure as 7.1 adapted for Mixpanel content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

  - [x] 7.8 Create src/segment-alternatives-uk/index.html
    - Same structure as 7.1 adapted for Segment content
    - _Requirements: 6.1–6.8, 7.1–7.6, 10.1, 16.1–16.4_

- [x] 8. Build Contact and Supporting Pages
  - [x] 8.1 Create src/contact.html
    - Form fields: name, email, company, message
    - GDPR consent checkbox (required)
    - Client-side validation indicators
    - Include header/footer partials
    - _Requirements: 8.1, 8.2, 8.6_

  - [x] 8.2 Create src/privacy-policy.html
    - GDPR-compliant privacy policy content
    - Cookie usage explanation
    - Data handling practices
    - _Requirements: 9.4, 16.2_

- [x] 9. Checkpoint
  - Run build script and verify all pages assemble correctly
  - Verify all internal links resolve (no broken hrefs)
  - Ask the user if questions arise.

- [x] 10. Implement JavaScript modules
  - [x] 10.1 Create src/js/cookie-consent.js
    - Display banner on first visit (check localStorage)
    - Accept: store consent, load GA4
    - Reject: store rejection, do not load GA4
    - Do not re-display once choice stored
    - _Requirements: 9.4_

  - [x] 10.2 Create src/js/analytics.js
    - Wrapper for GA4 with consent check (only fire if consented)
    - trackEvent(eventName, parameters) and trackConversion(conversionName, parameters)
    - Event queue: store events fired before consent, replay on acceptance
    - _Requirements: 9.1, 9.2, 9.3_

  - [x] 10.3 Create src/js/contact-form.js
    - Validate: name (required, min 2 chars), email (required, valid format), gdprConsent (required)
    - POST JSON to API Gateway /contact endpoint
    - On success: show confirmation within 3 seconds, fire generate_lead GA4 event
    - On error: show user-friendly error, retain entered data
    - _Requirements: 8.2, 8.4, 8.5, 9.2_

  - [x] 10.4 Create src/js/email-capture.js
    - Validate email format client-side
    - POST to API Gateway /email-capture endpoint
    - On success: show confirmation, fire email_capture GA4 event
    - On error: show error message
    - _Requirements: 10.2, 10.3_

  - [x] 10.5 Create src/js/exit-intent.js
    - Detect mouseout where clientY < 0 (cursor leaves top of viewport)
    - Check sessionStorage; do not show if already displayed this session
    - Do not activate on mobile (window.matchMedia('(hover: none)'))
    - Dismiss via: outside click, Escape key, close button
    - Set sessionStorage flag on display
    - Fire exit_intent_shown GA4 event
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [x] 10.6 Create src/js/search-module.js
    - Load platforms.json on init
    - Filter by selected features (AND logic) and budget range (min/max)
    - Debounce input to 300ms
    - Update DOM to show/hide platform cards
    - Fire search_performed GA4 event
    - _Requirements: 5.4_

  - [x] 10.7 Create src/js/comparison-matrix.js
    - Click-to-sort on table headers (ascending/descending toggle)
    - Responsive: horizontal scroll on viewports < 768px
    - Update aria-sort attribute on sorted columns
    - _Requirements: 12.4, 13.3, 13.5_

- [x] 11. Checkpoint
  - Run build script and verify dist/ output is complete
  - Verify JavaScript modules load without console errors
  - Ask the user if questions arise.

- [x] 12. Accessibility and performance hardening
  - [x] 12.1 Add ARIA landmarks, roles, and alt text across all pages
    - Ensure all non-decorative images have alt attributes
    - Ensure all interactive elements are keyboard-navigable with visible focus
    - Add ARIA landmarks for page regions (main, nav, banner, contentinfo)
    - _Requirements: 13.1, 13.2, 13.3, 13.5_

  - [x] 12.2 Add lazy-loading attributes and performance optimisations
    - Verify build script adds loading="lazy" to below-fold images
    - Verify critical CSS is inlined and main.css is deferred
    - Verify all above-fold content renders within LCP budget (no render-blocking resources)
    - _Requirements: 14.1, 14.2, 14.3, 14.4, 14.5_

  - [ ]* 12.3 Run Lighthouse audit and fix any issues
    - Verify WCAG 2.1 AA compliance via automated accessibility audit
    - Verify performance scores meet Core Web Vitals thresholds
    - Fix any contrast, focus, or semantic issues reported
    - _Requirements: 12.5, 13.1, 13.4, 14.1, 14.2, 14.3_

- [x] 13. Create deployment script and documentation
  - [x] 13.1 Create infrastructure/deploy.sh
    - Deploy CloudFormation stack (create or update)
    - Sync dist/ files to S3 bucket
    - Invalidate CloudFront cache
    - Include error handling: halt on failure with descriptive error messages
    - _Requirements: 15.1, 15.2, 15.4_

  - [x] 13.2 Create README.md
    - Document prerequisites (AWS CLI, Node.js, domain registered)
    - Document configuration variables (domain, email addresses, GA4 measurement ID)
    - Document build and deployment steps
    - _Requirements: 15.3_

- [x] 14. Final checkpoint
  - Run full build and verify dist/ contains all expected files
  - Validate CloudFormation template
  - Verify deploy.sh is executable and handles errors correctly
  - Ensure all tests pass, ask the user if questions arise.

## Task Dependency Graph

```json
{
  "waves": [
    {
      "wave": 1,
      "tasks": ["1"],
      "description": "Project structure, package.json, and build tooling"
    },
    {
      "wave": 2,
      "tasks": ["2", "4"],
      "description": "CloudFormation infrastructure and shared HTML partials/CSS (parallel)"
    },
    {
      "wave": 3,
      "tasks": ["3", "5"],
      "description": "Lambda handler and first checkpoint"
    },
    {
      "wave": 4,
      "tasks": ["6", "7", "8"],
      "description": "Homepage, comparison pages, and supporting pages (parallel)"
    },
    {
      "wave": 5,
      "tasks": ["9"],
      "description": "Checkpoint - verify all pages assemble"
    },
    {
      "wave": 6,
      "tasks": ["10"],
      "description": "JavaScript modules"
    },
    {
      "wave": 7,
      "tasks": ["11"],
      "description": "Checkpoint - JS modules working"
    },
    {
      "wave": 8,
      "tasks": ["12"],
      "description": "Accessibility and performance hardening"
    },
    {
      "wave": 9,
      "tasks": ["13"],
      "description": "Deployment script and documentation"
    },
    {
      "wave": 10,
      "tasks": ["14"],
      "description": "Final checkpoint"
    }
  ]
}
```

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each comparison page (tasks 7.1–7.8) follows the same template structure; a single template can be created first and replicated with platform-specific content
- The build script (task 1) must be working before page assembly tasks can produce final output
- CloudFormation and Lambda (tasks 2–3) can be developed in parallel with frontend tasks (4–10)
- Property-based testing is not applicable for this project (static HTML/CSS/JS site with IaC)
