# E-commerce Analytics Hub

A competitive analysis website targeting UK e-commerce businesses comparing analytics platforms. The site generates leads for [CortexCart](https://cortexcart.com) consultation services through SEO-optimised comparison content, feature matrices, and pricing breakdowns in GBP.

**Live domain**: ecommerce-analytics-hub.co.uk

## Prerequisites

- **Node.js** 18+ (for the build system)
- **AWS CLI** configured with credentials (`aws configure`)
- **Domain**: `ecommerce-analytics-hub.co.uk` registered and pointed to AWS
- **Route 53**: Hosted zone created for the domain
- **SES**: Domain verified in AWS SES for sending emails

## Configuration

The following variables are used across infrastructure and deployment:

| Variable | Description | Example |
|----------|-------------|---------|
| `DOMAIN_NAME` | Site domain | `ecommerce-analytics-hub.co.uk` |
| `HOSTED_ZONE_ID` | Route 53 hosted zone ID | `Z0123456789ABCDEF` |
| `CONTACT_EMAIL` | Email receiving form submissions | `hello@cortexcart.com` |
| `GA4_MEASUREMENT_ID` | Google Analytics 4 measurement ID | `G-XXXXXXXXXX` |
| `API_ENDPOINT` | API Gateway URL for form backend | `https://abc123.execute-api.eu-west-2.amazonaws.com/prod` |

These are referenced in `infrastructure/cloudformation.yaml` and the deployment script.

## Installation

```bash
npm install
```

Installs build dependencies (`fs-extra`, `html-minifier`).

## Build

```bash
npm run build
```

This runs `build/build.js`, which:

1. Processes all HTML files in `src/`, replacing `<!-- include:filename.html -->` directives with partial content from `src/includes/`
2. Inlines `src/css/critical.css` into a `<style>` tag in each page's `<head>`
3. Adds `loading="lazy"` to below-fold images (outside hero sections)
4. Minifies HTML output (collapses whitespace, removes comments)
5. Copies static assets (CSS, JS, images, data) to `dist/`
6. Generates `sitemap.xml` with all page URLs

Output is written to the `dist/` directory. To clean previous builds:

```bash
npm run clean
```

## Development Workflow

1. Edit source files in `src/` (HTML pages, CSS, JS modules, partials in `includes/`)
2. Run `npm run build` to produce the optimised output
3. Check the `dist/` directory to verify changes — open HTML files directly in a browser for local preview
4. Commit both `src/` changes and any updated assets

Partials (`src/includes/`) are shared components (header, footer, CTAs, cookie banner). Edit them once and they propagate to all pages on next build.

## Deployment

```bash
./infrastructure/deploy.sh
```

The deployment script handles:

- Provisioning/updating AWS infrastructure via CloudFormation (S3, CloudFront, Route 53, ACM, API Gateway, Lambda)
- Syncing `dist/` contents to the S3 bucket
- Creating a CloudFront cache invalidation

**Flags**:

| Flag | Description |
|------|-------------|
| `--skip-infra` | Skip CloudFormation stack update, only sync files and invalidate cache |
| `--stack-name NAME` | Override the CloudFormation stack name |
| `--region REGION` | AWS region (defaults to `eu-west-2`) |

For first-time deployment, run without flags to create all infrastructure. Subsequent content-only updates can use `--skip-infra` for faster deploys.

## Architecture

```
┌─────────────┐     ┌────────────────┐     ┌──────────┐
│   Browser   │────▶│  CloudFront    │────▶│ S3 Bucket│
└─────────────┘     │  (CDN + HTTPS) │     │ (Static) │
                    └────────────────┘     └──────────┘
                           │
                           │ /contact, /email-capture
                           ▼
                    ┌──────────────┐     ┌────────┐     ┌─────┐
                    │ API Gateway  │────▶│ Lambda │────▶│ SES │
                    └──────────────┘     └────────┘     └─────┘
```

- **Static site**: HTML/CSS/JS served from S3 via CloudFront with HTTPS (ACM certificate)
- **DNS**: Route 53 manages apex and www records pointing to CloudFront
- **Serverless backend**: API Gateway + Lambda handles contact form and email capture submissions
- **Email delivery**: SES sends form notifications and guide emails
- **Analytics**: GA4 loads conditionally after cookie consent

All infrastructure is defined as code in `infrastructure/cloudformation.yaml`.

## File Structure

```
ecommerce-analytics-hub.co.uk/
├── src/
│   ├── index.html                          # Homepage
│   ├── contact.html                        # Contact page
│   ├── privacy-policy.html                 # Privacy policy
│   ├── google-analytics-alternatives/      # Comparison pages
│   ├── shopify-analytics-vs-competitors/   #   (one per platform)
│   ├── klaviyo-alternative-platforms/
│   ├── triple-whale-comparison/
│   ├── adobe-analytics-alternatives/
│   ├── hotjar-vs-competitors/
│   ├── mixpanel-ecommerce-review/
│   ├── segment-alternatives-uk/
│   ├── css/                                # Stylesheets
│   ├── js/                                 # Client-side modules
│   ├── img/                                # Images and icons
│   ├── data/platforms.json                 # Platform data (search index)
│   └── includes/                           # Reusable HTML partials
├── build/
│   └── build.js                            # Build script
├── infrastructure/
│   ├── cloudformation.yaml                 # AWS infrastructure template
│   ├── lambda/contact-form-handler/        # Lambda function source
│   └── deploy.sh                           # Deployment script
├── dist/                                   # Built output (gitignored)
├── package.json
└── README.md
```

## Customisation

### Adding a new comparison page

1. Create a new directory under `src/` (e.g. `src/new-platform-review/`)
2. Add an `index.html` using an existing comparison page as a template
3. Include the standard partials (`<!-- include:header.html -->`, `<!-- include:footer.html -->`, etc.)
4. Add internal links to/from at least 3 other comparison pages
5. Update the navigation in `src/includes/header.html` if adding to the main menu
6. Run `npm run build` — the sitemap updates automatically

### Updating platform data

Edit `src/data/platforms.json` to add or modify platform entries. Each platform object includes:

- `name`, `slug`, `category`
- `features` array (used by the search filter)
- `pricing` with GBP plans
- `pros`, `cons`, `rating`
- `gdprCompliant` and `ukSpecific` fields

### Changing branding

- **Colours**: Edit CSS custom properties in `src/css/critical.css` and `src/css/main.css`
- **Logo/site name**: Update `src/includes/header.html` and `src/includes/footer.html`
- **CTA copy**: Edit `src/includes/cta-consultation.html` and `src/includes/cta-assessment.html`
- **Footer branding**: "Powered by CortexCart" text is in `src/includes/footer.html`

### Changing the contact email

Update the `CONTACT_EMAIL` parameter in `infrastructure/cloudformation.yaml` and redeploy the stack.
