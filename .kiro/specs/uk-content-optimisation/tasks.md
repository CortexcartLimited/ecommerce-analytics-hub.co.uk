# Implementation Plan: UK Content Optimisation

## Overview

Add UK-specific content sections (case studies, GDPR compliance, Brexit data transfers, UK regulatory considerations) to all 8 existing comparison pages, extend FAQ sections with UK-focused questions and JSON-LD schema, update pricing with VAT details, and create a content validation script. All work is HTML content additions and a single JSON data file update — no new infrastructure or JavaScript UI changes.

## Tasks

- [x] 1. Update platforms.json with UK content data
  - [x] 1.1 Add ukContent structured data to platforms.json
    - Extend each platform entry in `src/data/platforms.json` with the `ukContent` object containing `gdpr`, `brexit`, `vatTreatment`, and `pricingLastVerified` fields
    - Follow the schema defined in the design document Data Models section
    - Include data processing locations, DPA availability, cookie usage, lawful bases, ICO references, SCC/IDTA usage, VAT treatment, and provider country for all 8 platforms
    - _Requirements: 1.5, 1.6, 3.2, 3.3, 3.5, 4.3, 4.4, 4.5, 4.6_

- [x] 2. Update google-analytics-alternatives page
  - [x] 2.1 Add UK content sections to google-analytics-alternatives
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (ASOS - London, Gymshark - Leicester, Ocado - London) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 3. Update shopify-analytics-vs-competitors page
  - [x] 3.1 Add UK content sections to shopify-analytics-vs-competitors
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (Gymshark - Leicester, Boohoo - Manchester, Greggs - Newcastle) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 4. Update klaviyo-alternative-platforms page
  - [x] 4.1 Add UK content sections to klaviyo-alternative-platforms
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (Boohoo - Manchester, ASOS - London, Pretty Little Thing - Manchester) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 5. Update triple-whale-comparison page
  - [x] 5.1 Add UK content sections to triple-whale-comparison
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (Gymshark - Leicester, THG - Manchester, MADE.com - London) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 6. Update adobe-analytics-alternatives page
  - [x] 6.1 Add UK content sections to adobe-analytics-alternatives
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (John Lewis - London, Marks and Spencer - London, NEXT - Leicester) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 7. Update hotjar-vs-competitors page
  - [x] 7.1 Add UK content sections to hotjar-vs-competitors
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (Currys - London, Selfridges - London, Argos - Birmingham) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 8. Update mixpanel-ecommerce-review page
  - [x] 8.1 Add UK content sections to mixpanel-ecommerce-review
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (THG - Manchester, Ocado - London, ASOS - London) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 9. Update segment-alternatives-uk page
  - [x] 9.1 Add UK content sections to segment-alternatives-uk
    - Update H1 and meta description with UK keyword targeting per design table
    - Update pricing section with VAT notice, verification date, and annual/monthly dual display
    - Add UK Case Studies section (NEXT - Leicester, John Lewis - London, Missguided - Manchester) with 50+ word descriptions each
    - Add UK GDPR Compliance section with ICO enforcement reference, PECR requirements, lawful basis options, and UK regulatory considerations subsection
    - Add Post-Brexit Data Transfers section with adequacy decision, transfer mechanisms, and processing locations
    - Add internal links to at least 2 other comparison pages within UK sections
    - Extend FAQ accordion with 4 new UK-focused questions (2 GDPR, 1 VAT, 1 Brexit)
    - Update FAQPage JSON-LD schema in head to include new questions
    - Ensure all content uses British English spelling
    - Include "[Platform] vs competitors Britain" or "best [Platform] alternatives Britain" in a H2/H3
    - Include "UK ecommerce analytics tools" and "GDPR compliant analytics platform" phrases
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.1–3.7, 4.1–4.7, 5.1–5.5, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.5, 10.1–10.6_

- [x] 10. Checkpoint - Verify all 8 pages have correct UK content
  - Ensure all pages build successfully, verify section ordering is consistent across all 8 pages, ask the user if questions arise.

- [x] 11. Create content validation script
  - [x] 11.1 Create validate-uk-content.js script
    - Create `build/validate-uk-content.js` that reads all 8 built HTML pages from `dist/`
    - Implement section ordering validation (Case Studies → GDPR → Brexit, after pricing, before FAQ)
    - Implement case study count check (minimum 3 per page) and word count check (minimum 50 words per case study)
    - Implement UK keyword presence checks ("UK ecommerce analytics tools", "GDPR compliant analytics platform", "[Platform] alternative UK")
    - Implement meta description length check (≤ 155 characters)
    - Implement FAQPage JSON-LD schema completeness check (all visible accordion questions have matching schema entries)
    - Implement British English spelling scan (flag -ization, -ize, -or/-our, -yze, -er/-re, -og/-ogue patterns, excluding brand names)
    - Implement cross-page checks: ≥8 distinct brands, ≥3 London examples, ≥2 Manchester examples, ≥2 Birmingham examples, regional distribution across ≥5 pages
    - Output clear pass/fail with specific error messages including file path and issue
    - Exit with code 0 on pass, code 1 on any failure
    - _Requirements: 1.1–1.8, 2.1–2.5, 3.7, 6.1–6.5, 7.1–7.5, 8.1–8.7, 9.1–9.4, 10.1–10.6_

  - [x] 11.2 Write property test for section ordering (Property 1)
    - **Property 1: Section ordering on all pages**
    - Generate random page HTML structures with UK sections in various positions
    - Parse DOM and verify ordering: case studies → GDPR → Brexit, all after pricing and before FAQ
    - **Validates: Requirements 1.7, 9.1, 9.2, 9.3**

  - [x] 11.3 Write property test for British English spelling (Property 4)
    - **Property 4: British English spelling compliance**
    - Generate random English text strings containing potential British/American variants
    - Run through spelling checker function extracted from validate-uk-content.js
    - Verify American patterns (-ization, -ize, -or, -yze, -er, -og) are detected and flagged
    - **Validates: Requirements 6.1, 6.2**

  - [x] 11.4 Write property test for date formatting (Property 5)
    - **Property 5: British date formatting**
    - Generate random dates (day, month, year components)
    - Run through date formatting function
    - Verify output matches DD/MM/YYYY pattern
    - **Validates: Requirements 6.4**

  - [x] 11.5 Write property test for platform keyword in primary elements (Property 6)
    - **Property 6: Platform keyword in primary elements**
    - Generate random platform names of varying lengths
    - Generate page meta/H1/first paragraph using template functions
    - Verify "[Platform] alternative UK" appears in at least one target element and meta ≤ 155 chars
    - **Validates: Requirements 8.1, 8.6**

  - [x] 11.6 Write property test for UK keyword element distribution (Property 8)
    - **Property 8: UK keyword element distribution**
    - Generate random page content with varying keyword placements across element types
    - Count distinct element types containing UK keywords
    - Verify count >= 3
    - **Validates: Requirements 8.7**

  - [x] 11.7 Write property test for FAQPage schema validity (Property 11)
    - **Property 11: FAQPage schema markup validity**
    - Generate random sets of FAQ question/answer pairs
    - Render through schema generation function
    - Verify output is valid JSON with correct @type, @context, and matching entries
    - **Validates: Requirements 10.6**

  - [x] 11.8 Write property test for annual pricing dual display (Property 12)
    - **Property 12: Annual pricing dual display**
    - Generate random annual price values (integers and decimals)
    - Run through pricing display function
    - Verify output contains both annual total and correct monthly equivalent (annual/12 rounded to 2dp)
    - **Validates: Requirements 3.6**

- [x] 12. Final checkpoint - Run validation and verify build
  - Run `build/validate-uk-content.js` against all 8 built pages
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each page task (2–9) is independent and can be executed in parallel once task 1 (platforms.json) is complete
- Task 11.1 (validation script) can also be developed in parallel with page tasks since it reads from `dist/` output
- Property tests (11.2–11.8) validate universal correctness properties from the design document
- All page tasks follow the same pattern: H1/meta update → pricing update → case studies → GDPR → Brexit → FAQ extension → JSON-LD update
- The validation script serves as both a CI gate and a development aid for catching content issues early
- No new CSS, JavaScript UI, or infrastructure changes are required

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "4.1", "5.1", "6.1", "7.1", "8.1", "9.1", "11.1"] },
    { "id": 2, "tasks": ["11.2", "11.3", "11.4", "11.5", "11.6", "11.7", "11.8"] }
  ]
}
```
