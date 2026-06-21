# Requirements Document

## Introduction

Performance optimisation of ecommerce-analytics-hub.co.uk targeting Core Web Vitals compliance, sub-2-second page load times, and a Lighthouse performance score of 95 or above. The site is a static HTML site served via CloudFront (PriceClass_100 — North America and Europe edge locations) to UK users. This feature enhances the existing Node.js build pipeline with image compression, CSS/JS minification, resource preloading, service worker caching, and real-user performance monitoring.

## Glossary

- **Build_Pipeline**: The Node.js build script (build/build.js) that processes source HTML, inlines critical CSS, resolves include directives, and outputs optimised static files to the dist/ directory
- **Service_Worker**: A JavaScript file registered in the browser that intercepts network requests and serves cached responses for repeat visits
- **Image_Processor**: The build-time module that converts source images to WebP format with fallback and applies compression
- **CSS_Minifier**: The build-time module that minifies all CSS files, removing whitespace, comments, and redundant rules
- **JS_Minifier**: The build-time module that minifies all JavaScript files, removing whitespace and shortening variable names where safe
- **Resource_Preloader**: The build-time module that injects preload link tags for critical fonts, stylesheets, and scripts into HTML head elements
- **Performance_Monitor**: A lightweight client-side script that collects Core Web Vitals metrics (LCP, FID, CLS, INP, TTFB) and reports them to an analytics endpoint
- **CloudFront_Distribution**: The AWS CloudFront CDN distribution serving the site with HTTP/2 and HTTP/3 support, configured with PriceClass_100 (Europe and North America edge locations)
- **Lazy_Loader**: The build-time mechanism that adds native lazy loading attributes to images positioned below the initial viewport fold

## Requirements

### Requirement 1: Image Lazy Loading

**User Story:** As a UK visitor, I want images below the fold to load only when I scroll near them, so that the initial page renders faster.

#### Acceptance Criteria

1. WHEN the Build_Pipeline processes an HTML file, THE Lazy_Loader SHALL add a `loading="lazy"` attribute to all `<img>` elements located outside hero sections
2. WHEN the Build_Pipeline processes an HTML file, THE Lazy_Loader SHALL preserve any existing `loading` attribute without modification
3. WHEN the Build_Pipeline processes an HTML file, THE Lazy_Loader SHALL add explicit `width` and `height` attributes to all `<img>` elements that lack dimension attributes, derived from the source image file metadata
4. WHEN an image has a `loading="lazy"` attribute, THE Lazy_Loader SHALL set `decoding="async"` on that image element

### Requirement 2: Critical CSS Inlining

**User Story:** As a UK visitor, I want above-the-fold content to render immediately without waiting for external stylesheets, so that I perceive the page as fast-loading.

#### Acceptance Criteria

1. WHEN the Build_Pipeline processes an HTML file, THE Build_Pipeline SHALL inline the contents of critical.css into a `<style>` element within the `<head>` section
2. WHEN critical.css is inlined, THE Build_Pipeline SHALL remove the corresponding external `<link>` reference to critical.css from the output HTML
3. WHEN non-critical stylesheets (main.css, comparison-tables.css) are referenced, THE Build_Pipeline SHALL defer their loading using the `rel="preload" as="style"` pattern with an onload handler
4. THE Build_Pipeline SHALL keep the inlined critical CSS below 14KB when compressed with gzip

### Requirement 3: Resource Preloading

**User Story:** As a UK visitor, I want key resources to begin downloading early, so that the page becomes interactive sooner.

#### Acceptance Criteria

1. WHEN the Build_Pipeline processes an HTML file, THE Resource_Preloader SHALL inject `<link rel="preconnect">` tags for cdn.jsdelivr.net into the document head
2. WHEN the Build_Pipeline processes an HTML file, THE Resource_Preloader SHALL inject `<link rel="preload">` tags for the Bootstrap CSS bundle referenced in the document
3. WHEN the Build_Pipeline processes an HTML file, THE Resource_Preloader SHALL inject `<link rel="dns-prefetch">` tags for all third-party origins referenced in the document
4. THE Resource_Preloader SHALL place all preconnect and preload tags before any stylesheet or script references in the document head

### Requirement 4: Image Compression and WebP Conversion

**User Story:** As a UK visitor on varying connection speeds, I want images served in modern compressed formats, so that pages load with minimal bandwidth usage.

#### Acceptance Criteria

1. WHEN the Build_Pipeline processes source images, THE Image_Processor SHALL convert all JPEG and PNG images to WebP format
2. WHEN the Image_Processor converts an image to WebP, THE Image_Processor SHALL retain the original format file as a fallback
3. WHEN the Image_Processor generates WebP images, THE Build_Pipeline SHALL output `<picture>` elements with a WebP `<source>` and an original-format `<img>` fallback
4. WHEN the Image_Processor compresses images, THE Image_Processor SHALL target a quality setting that keeps file size below 100KB for hero images and below 50KB for thumbnail images
5. THE Image_Processor SHALL preserve the original image aspect ratio during conversion

### Requirement 5: CSS and JavaScript Minification

**User Story:** As a UK visitor, I want all CSS and JavaScript files to be as small as possible, so that download and parse times are minimised.

#### Acceptance Criteria

1. WHEN the Build_Pipeline produces output files, THE CSS_Minifier SHALL minify all CSS files in the dist/css/ directory, removing comments, whitespace, and redundant rules
2. WHEN the Build_Pipeline produces output files, THE JS_Minifier SHALL minify all JavaScript files in the dist/js/ directory, removing comments and whitespace
3. WHEN the CSS_Minifier minifies a CSS file, THE CSS_Minifier SHALL produce output that is functionally equivalent to the source CSS
4. WHEN the JS_Minifier minifies a JavaScript file, THE JS_Minifier SHALL produce output that is functionally equivalent to the source JavaScript
5. IF the CSS_Minifier or JS_Minifier encounters a syntax error in a source file, THEN THE Build_Pipeline SHALL log a descriptive error message and exit with a non-zero status code

### Requirement 6: Service Worker Caching

**User Story:** As a returning UK visitor, I want previously loaded pages and assets to be served from a local cache, so that repeat visits load almost instantly.

#### Acceptance Criteria

1. THE Build_Pipeline SHALL generate a service-worker.js file in the dist/ root directory
2. WHEN a visitor first loads a page, THE Service_Worker SHALL cache all static assets (HTML, CSS, JS, images) referenced by that page
3. WHEN a cached asset is requested on a subsequent visit, THE Service_Worker SHALL serve the cached version and update the cache in the background (stale-while-revalidate strategy)
4. WHEN the site is redeployed with updated assets, THE Service_Worker SHALL detect the new version and replace stale cache entries within one subsequent page load
5. WHEN a visitor is offline, THE Service_Worker SHALL serve cached pages and display a fallback message for uncached resources
6. THE Service_Worker SHALL use a cache version identifier derived from the build timestamp to enable cache invalidation on deployment

### Requirement 7: UK Server Location Optimisation

**User Story:** As a UK-based visitor, I want the site served from geographically close edge locations, so that network latency is minimised.

#### Acceptance Criteria

1. THE CloudFront_Distribution SHALL use PriceClass_100 which includes European edge locations serving UK users
2. THE CloudFront_Distribution SHALL set a Cache-Control max-age of 86400 seconds for static assets (CSS, JS, images) and 3600 seconds for HTML documents
3. THE CloudFront_Distribution SHALL enable Brotli and gzip compression for text-based assets (HTML, CSS, JS, SVG, JSON)
4. THE CloudFront_Distribution SHALL serve content using HTTP/2 and HTTP/3 protocols
5. WHEN HTML pages are served, THE CloudFront_Distribution SHALL include a `Link` response header with preload directives for critical resources

### Requirement 8: Performance Monitoring

**User Story:** As the site owner, I want to collect real-user Core Web Vitals data from UK visitors, so that I can track performance over time and detect regressions.

#### Acceptance Criteria

1. THE Performance_Monitor SHALL measure Largest Contentful Paint (LCP), First Input Delay (FID), Cumulative Layout Shift (CLS), Interaction to Next Paint (INP), and Time to First Byte (TTFB) using the web-vitals library
2. WHEN a Core Web Vitals measurement is captured, THE Performance_Monitor SHALL report the metric name, value, navigation type, and page URL to the analytics endpoint
3. THE Performance_Monitor SHALL load asynchronously and add no more than 2KB (compressed) to the initial page weight
4. THE Performance_Monitor SHALL batch metric reports and send them using the `navigator.sendBeacon` API to avoid blocking page unload
5. IF the web-vitals library fails to load, THEN THE Performance_Monitor SHALL degrade silently without producing console errors or affecting page functionality
6. THE Performance_Monitor SHALL include the visitor connection type (4G, 3G, 2G) when available via the Network Information API

### Requirement 9: Performance Targets

**User Story:** As the site owner, I want measurable performance thresholds enforced, so that the site consistently achieves high Lighthouse scores and fast load times for UK users.

#### Acceptance Criteria

1. THE Build_Pipeline SHALL produce pages where Largest Contentful Paint occurs within 2000 milliseconds on a simulated 4G connection from a London-based test point
2. THE Build_Pipeline SHALL produce pages where Cumulative Layout Shift is below 0.1
3. THE Build_Pipeline SHALL produce pages where Total Blocking Time is below 200 milliseconds
4. THE Build_Pipeline SHALL produce pages that achieve a Lighthouse Performance score of 95 or above when tested with default mobile throttling settings
5. THE Build_Pipeline SHALL produce pages where the total transferred page weight (HTML, CSS, JS, images, fonts) is below 500KB for the initial page load
