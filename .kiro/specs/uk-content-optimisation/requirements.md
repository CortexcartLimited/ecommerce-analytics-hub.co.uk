# Requirements Document

## Introduction

This feature deepens and systematises UK-specific content across all 8 existing comparison pages on ecommerce-analytics-hub.co.uk. The existing pages already contain some UK content (GDPR mentions, GBP pricing, British English). This enhancement adds dedicated GDPR compliance sections, real UK e-commerce brand case studies, Brexit data transfer considerations, UK business regulation references, verified GBP pricing with explicit VAT treatment, and targeted UK keyword optimisation. The goal is to establish the site as the definitive UK-focused resource for e-commerce analytics platform comparisons.

## Glossary

- **Comparison_Page**: A dedicated page comparing a specific analytics platform against competitors, located at one of the 8 defined URL paths
- **GDPR_Section**: A dedicated content section on each Comparison_Page addressing UK GDPR, Data Protection Act 2018, ICO enforcement actions, and PECR regulations specific to that platform
- **Brexit_Section**: A dedicated content section addressing post-Brexit data transfer implications, UK adequacy decisions, and Standard Contractual Clauses relevant to that platform
- **UK_Case_Study**: A real-world example referencing a named UK e-commerce business and its use of or relevance to the analytics platform being discussed
- **VAT_Notice**: A clearly visible statement explaining the VAT treatment of displayed pricing (20% UK VAT, inclusive vs exclusive, reverse charge for non-UK providers)
- **UK_Keyword**: A search keyword following one of the target patterns: "[Platform] alternative UK", "UK ecommerce analytics tools", "[Platform] vs competitors Britain", or "GDPR compliant analytics platform"
- **UK_Regulation_Reference**: A reference to a specific UK business regulation including Companies House, HMRC digital services VAT, ICO registration, or Consumer Rights Act 2015
- **Regional_Example**: A business example or reference specific to London, Manchester, Birmingham, or other UK regions
- **ICO**: The UK Information Commissioner's Office, the regulator for data protection
- **PECR**: The Privacy and Electronic Communications Regulations, governing electronic marketing and cookies in the UK
- **SCC**: Standard Contractual Clauses, the legal mechanism for international data transfers post-Brexit
- **UK_Adequacy_Decision**: The formal decision by the EU Commission recognising the UK as providing adequate data protection standards

## Requirements

### Requirement 1: Dedicated GDPR Compliance Sections

**User Story:** As a UK e-commerce business owner, I want dedicated GDPR compliance information on each comparison page, so that I can assess whether a platform meets UK data protection requirements before purchasing.

#### Acceptance Criteria

1. WHEN a Visitor loads a Comparison_Page, THE Comparison_Page SHALL display a GDPR_Section with a heading containing "UK GDPR Compliance" that names the specific platform being reviewed in the heading or opening paragraph
2. THE GDPR_Section SHALL reference the Data Protection Act 2018 as the UK's implementation of GDPR and state the year it came into force (2018)
3. THE GDPR_Section SHALL reference at least one named ICO enforcement action, published guidance document, or formal investigation related to analytics tracking, cookies, or personal data processing by technology companies
4. THE GDPR_Section SHALL address PECR requirements for cookie consent and electronic marketing by stating whether the specific platform uses cookies or similar tracking technologies and what consent mechanism is required under PECR Regulation 6
5. THE GDPR_Section SHALL state the platform's data processing location at country level (e.g., "United Kingdom", "United States", "European Union member state") and shall state whether the platform offers a Data Processing Agreement to its customers
6. THE GDPR_Section SHALL describe at least two lawful basis options available for data collection when using the platform under UK GDPR Article 6, including consent and legitimate interest, and shall state whether the platform provides built-in mechanisms to support each lawful basis
7. THE GDPR_Section SHALL be positioned after the feature comparison table and before the FAQ section on each Comparison_Page
8. IF the platform being reviewed has been the subject of a data protection authority ruling or ICO correspondence, THEN THE GDPR_Section SHALL reference that specific ruling or correspondence by name or date

### Requirement 2: UK E-commerce Brand Case Studies

**User Story:** As a UK e-commerce business owner, I want to see how real UK brands use these analytics platforms, so that I can relate the platform capabilities to businesses similar to mine.

#### Acceptance Criteria

1. WHEN a Visitor loads a Comparison_Page, THE Comparison_Page SHALL include at least 3 UK_Case_Studies referencing named UK e-commerce businesses, where each case study describes that business's use of or relevance to the analytics platform discussed on that specific Comparison_Page
2. THE UK_Case_Studies SHALL reference businesses from the following pool: ASOS, Boohoo, Gymshark, THG (The Hut Group), MADE.com, Missguided, Pretty Little Thing, Greggs, Ocado, NEXT, John Lewis, Marks and Spencer, Argos, Currys, and Selfridges
3. EACH UK_Case_Study SHALL reference a distinct business within that page and describe a specific analytics use case relevant to that business (attribution modelling, personalisation, conversion tracking, or customer segmentation) in no fewer than 50 words
4. THE UK_Case_Studies SHALL appear within a section using an H2 heading containing "UK E-commerce" or "UK Brand"
5. THE Comparison_Pages SHALL collectively reference at least 8 distinct UK e-commerce businesses across all pages

### Requirement 3: GBP Pricing with VAT Clarification

**User Story:** As a UK e-commerce business owner, I want all pricing displayed in GBP with clear VAT treatment, so that I can accurately budget for platform costs.

#### Acceptance Criteria

1. THE Comparison_Page SHALL display all platform pricing exclusively in British Pounds Sterling (£) rounded to whole pounds for plans priced at £1 or above, and to two decimal places for plans priced below £1
2. EACH pricing table on a Comparison_Page SHALL include a VAT_Notice positioned immediately below or adjacent to the pricing figures, stating whether prices are inclusive or exclusive of 20% UK VAT
3. WHERE a platform provider is based outside the UK, THE Comparison_Page SHALL explain the reverse charge VAT mechanism by stating that the UK business must self-account for 20% VAT and that no VAT is charged on the provider's invoice
4. THE pricing section SHALL state whether UK VAT-registered businesses can reclaim VAT on the subscription via their VAT return
5. THE pricing section SHALL include a statement of at least one sentence referencing the HMRC digital services VAT rules that require non-UK SaaS providers selling to UK businesses to register for UK VAT or rely on the reverse charge mechanism
6. WHEN displaying annual pricing, THE Comparison_Page SHALL show both the monthly equivalent (annual total divided by 12, rounded to two decimal places) and the annual total in GBP
7. EACH pricing table on a Comparison_Page SHALL display a "pricing last verified" date indicating the month and year the GBP prices were confirmed accurate against the provider's published pricing

### Requirement 4: Brexit Data Transfer Considerations

**User Story:** As a UK e-commerce business owner, I want to understand the Brexit implications for data transfers with each platform, so that I can ensure continued compliance when using platforms that process data outside the UK.

#### Acceptance Criteria

1. WHEN a Visitor loads a Comparison_Page, THE Comparison_Page SHALL display a Brexit_Section with a heading containing "Brexit" or "Post-Brexit Data Transfers"
2. THE Brexit_Section SHALL state the current status of the UK adequacy decision (including its expiry date or review period) and list at least 1 specific implication for data transfers between UK businesses and EU-based services
3. THE Brexit_Section SHALL state whether the platform relies on Standard Contractual Clauses for UK-EU data flows
4. THE Brexit_Section SHALL identify the platform's data processing locations by country and state whether personal data leaves the UK jurisdiction
5. WHERE the platform transfers personal data outside the UK, THE Brexit_Section SHALL reference the UK International Data Transfer Agreement (IDTA) and state whether the platform relies on the IDTA as its transfer mechanism
6. WHERE a platform processes data in the United States, THE Brexit_Section SHALL state whether the platform is certified under the UK-US Data Bridge and describe how this certification (or lack thereof) affects UK customer data transfers
7. IF a platform processes all data exclusively within the UK, THEN THE Brexit_Section SHALL state that no international data transfer mechanism is required for that platform

### Requirement 5: UK Business Regulation References

**User Story:** As a UK e-commerce business owner, I want references to UK business regulations relevant to analytics platforms, so that I understand my compliance obligations beyond data protection.

#### Acceptance Criteria

1. THE Comparison_Page SHALL reference Companies House registration requirements when discussing enterprise analytics platform vendors operating in the UK
2. THE Comparison_Page SHALL reference HMRC digital services VAT obligations for non-UK platform providers
3. THE Comparison_Page SHALL reference ICO registration requirements for businesses processing personal data via analytics platforms
4. THE Comparison_Page SHALL reference the Consumer Rights Act 2015 regarding the Visitor's rights when purchasing SaaS subscriptions from analytics providers
5. THE UK_Regulation_References SHALL appear within the GDPR_Section or a dedicated "UK Regulatory Considerations" subsection on each Comparison_Page

### Requirement 6: British English Spelling Consistency

**User Story:** As a UK e-commerce business owner, I want all content written in British English, so that the site feels authoritative and locally relevant.

#### Acceptance Criteria

1. THE Site SHALL use British English spelling (per Oxford English Dictionary conventions) throughout all page content including headings, body text, meta descriptions, and alt text, excluding third-party product names and brand names that use American English spelling (e.g., 'Google Optimize' remains unchanged)
2. THE Site SHALL use British English spelling conventions across these categories: -isation (not -ization), -ise (not -ize), -our (not -or), -yse (not -yze), -re (not -er for centre/metre), and -ogue (not -og), including "optimisation", "personalisation", "behaviour", "colour", "analyse", and "organisation"
3. THE Site SHALL use British English punctuation conventions: single quotation marks for primary quotes, double quotation marks for quotes within quotes, and no Oxford comma in lists
4. THE Site SHALL use British date formatting (DD/MM/YYYY) for all human-visible dates in content, while machine-readable date attributes (e.g., datetime in HTML) may use ISO 8601 format
5. IF existing content on a Comparison_Page contains American English spellings that are not part of a third-party product name or brand name, THEN THE content update process SHALL correct those spellings to British English

### Requirement 7: Regional UK Business Examples

**User Story:** As a UK e-commerce business owner, I want to see regional business examples from across the UK, so that the content feels relevant regardless of where my business is located.

#### Acceptance Criteria

1. THE Comparison_Pages SHALL collectively include at least 3 Regional_Examples referencing London-based businesses or agencies
2. THE Comparison_Pages SHALL collectively include at least 2 Regional_Examples referencing Manchester-based businesses or agencies
3. THE Comparison_Pages SHALL collectively include at least 2 Regional_Examples referencing Birmingham-based businesses or agencies
4. EACH Regional_Example SHALL name the city and describe a specific analytics use case relevant to that region's e-commerce sector
5. THE Regional_Examples SHALL be distributed across at least 5 of the 8 Comparison_Pages

### Requirement 8: UK Keyword Targeting

**User Story:** As a site operator, I want each comparison page optimised for UK-specific search keywords, so that the site ranks for UK-intent queries in Google.

#### Acceptance Criteria

1. EACH Comparison_Page SHALL target at least one keyword following the pattern "[Platform] alternative UK" within its H1, meta description, or first `<p>` element of the page body content
2. EACH Comparison_Page SHALL include the exact phrase "UK ecommerce analytics tools" or a variant that preserves all four words in the same sentence with at most one additional word inserted between them, at least once within the body content
3. EACH Comparison_Page SHALL include a keyword following the pattern "[Platform] vs competitors Britain" or "best [platform] alternatives Britain" within a H2 or H3 heading
4. EACH Comparison_Page SHALL include the exact phrase "GDPR compliant analytics platform" or a variant that preserves all four words in the same sentence with at most one additional word inserted between them, within the GDPR_Section content
5. THE FAQ section on each Comparison_Page SHALL include at least 2 distinct UK_Keywords (as defined in the Glossary) distributed across its questions and answers
6. WHEN updating meta descriptions, THE meta description SHALL contain the "[Platform] alternative UK" keyword for that page's platform within a maximum length of 155 characters
7. EACH Comparison_Page SHALL include UK_Keywords in at least 3 distinct HTML element types chosen from: H1, H2, H3, meta description, `<p>` body text, and FAQ content

### Requirement 9: Structured Content Organisation per Page

**User Story:** As a Visitor, I want UK-specific content organised in a consistent structure across all pages, so that I can find the information I need predictably.

#### Acceptance Criteria

1. EACH Comparison_Page SHALL follow this section order for UK-specific content: UK_Case_Studies section, then GDPR_Section, then Brexit_Section, then UK_Regulation_References
2. THE UK-specific content sections SHALL be placed after the existing feature comparison table and pricing breakdown sections
3. THE UK-specific content sections SHALL be placed before the existing FAQ section
4. EACH UK-specific section SHALL use a H2 heading for the section title and H3 headings for subsections
5. EACH Comparison_Page SHALL include internal links from the UK-specific sections to at least 2 other Comparison_Pages where contextually relevant

### Requirement 10: Updated FAQ Sections with UK Focus

**User Story:** As a Visitor searching for UK-specific analytics information, I want FAQ sections that address UK-specific concerns, so that my specific questions about compliance and pricing are answered.

#### Acceptance Criteria

1. EACH Comparison_Page FAQ section SHALL include at least 2 new questions specifically addressing UK GDPR compliance for that platform
2. EACH Comparison_Page FAQ section SHALL include at least 1 question addressing UK pricing and VAT for that platform
3. EACH Comparison_Page FAQ section SHALL include at least 1 question addressing post-Brexit data transfer implications for that platform
4. THE FAQ questions SHALL use natural language phrasing that matches UK search intent (using "UK", "Britain", "British", or "GDPR" in the question text)
5. THE FAQ answers SHALL reference specific UK regulations, dates, or enforcement actions rather than generic compliance statements
6. THE FAQ section SHALL include updated FAQPage Schema_Markup in JSON-LD format reflecting the new UK-focused questions

