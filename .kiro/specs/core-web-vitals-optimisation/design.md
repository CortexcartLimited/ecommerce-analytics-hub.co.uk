# Design Document: Core Web Vitals Optimisation

## Overview

This design extends the existing Node.js build pipeline (`build/build.js`) to produce a fully performance-optimised static site achieving Core Web Vitals compliance, sub-2-second LCP, and Lighthouse scores of 95+. The architecture is build-time-centric — all optimisation happens during the build step, producing a `dist/` directory that is deployed as-is to S3/CloudFront. A lightweight client-side performance monitor and service worker are the only runtime additions.

### Design Decisions

1. **Build-time over runtime** — All image compression, CSS/JS minification, resource preloading, and lazy-loading injection happen at build time. This keeps the deployed artefacts simple static files with no server-side processing.
2. **Extend existing build.js** — Rather than introducing a new build tool (e.g., Webpack, Vite), we extend the current custom Node.js build script. This avoids dependency bloat and preserves the team's familiarity with the codebase.
3. **sharp for image processing** — The `sharp` library provides fast WebP conversion and metadata extraction (width/height) with minimal dependencies.
4. **terser for JS, clean-css for CSS** — Industry-standard minifiers that integrate cleanly into a Node.js script without requiring a bundler.
5. **web-vitals library for RUM** — Google's official library (< 2KB gzipped) for measuring Core Web Vitals, loaded asynchronously.
6. **Workbox for service worker** — Google's Workbox provides reliable stale-while-revalidate caching with cache versioning, avoiding hand-rolled service worker complexity.

## Architecture

```mermaid
flowchart TD
    subgraph BuildPipeline["Build Pipeline (Node.js)"]
        A[Source HTML] --> B[Process Includes]
        B --> C[Inline Critical CSS]
        C --> D[Inject Preconnect/Preload]
        D --> E[Defer Non-Critical CSS]
        E --> F[Add Lazy Loading + Dimensions]
        F --> G[Minify HTML]
        G --> H[Output HTML to dist/]

        I[Source Images] --> J[Image Processor]
        J --> K[WebP Conversion]
        J --> L[Original Fallback]
        K --> M[dist/img/]
        L --> M

        N[Source CSS] --> O[CSS Minifier]
        O --> P[dist/css/]

        Q[Source JS] --> R[JS Minifier]
        R --> S[dist/js/]

        T[Service Worker Template] --> U[Inject Cache Manifest]
        U --> V[dist/service-worker.js]
    end

    subgraph Runtime["Client Runtime"]
        W[Performance Monitor] --> X[web-vitals]
        X --> Y[Batch + sendBeacon]
        Z[Service Worker] --> AA[Stale-While-Revalidate]
    end

    subgraph Infrastructure["AWS Infrastructure"]
        BB[S3 Bucket] --> CC[CloudFront PriceClass_100]
        CC --> DD[Brotli/gzip Compression]
        CC --> EE[HTTP/2 + HTTP/3]
        CC --> FF[Cache-Control Headers]
    end

    H --> BB
    M --> BB
    P --> BB
    S --> BB
    V --> BB
```

## Components and Interfaces

### 1. Image Processor Module (`build/image-processor.js`)

**Responsibility:** Convert source images to WebP with fallback, extract dimensions, enforce size budgets.

```javascript
/**
 * @typedef {Object} ImageResult
 * @property {string} webpPath - Relative path to WebP output
 * @property {string} fallbackPath - Relative path to original format output
 * @property {number} width - Image width in pixels
 * @property {number} height - Image height in pixels
 * @property {'hero' | 'thumbnail' | 'general'} category - Size budget category
 */

/**
 * Process a single source image.
 * @param {string} srcPath - Absolute path to source image
 * @param {string} destDir - Absolute path to output directory
 * @returns {Promise<ImageResult>}
 */
async function processImage(srcPath, destDir) { /* ... */ }

/**
 * Process all images in the source directory.
 * @param {string} srcImgDir - Source images directory
 * @param {string} distImgDir - Destination images directory
 * @returns {Promise<ImageResult[]>}
 */
async function processAllImages(srcImgDir, distImgDir) { /* ... */ }
```

### 2. CSS Minifier Module (`build/css-minifier.js`)

**Responsibility:** Minify all CSS files while preserving functional equivalence.

```javascript
/**
 * Minify a CSS string.
 * @param {string} css - Raw CSS content
 * @param {string} filename - Source filename (for error reporting)
 * @returns {string} Minified CSS
 * @throws {Error} If CSS contains syntax errors
 */
function minifyCss(css, filename) { /* ... */ }

/**
 * Minify all CSS files in a directory.
 * @param {string} srcDir - Source CSS directory
 * @param {string} distDir - Destination CSS directory
 * @returns {Promise<void>}
 */
async function minifyAllCss(srcDir, distDir) { /* ... */ }
```

### 3. JS Minifier Module (`build/js-minifier.js`)

**Responsibility:** Minify all JavaScript files while preserving functional equivalence.

```javascript
/**
 * Minify a JavaScript string.
 * @param {string} js - Raw JavaScript content
 * @param {string} filename - Source filename (for error reporting)
 * @returns {Promise<string>} Minified JavaScript
 * @throws {Error} If JS contains syntax errors
 */
async function minifyJs(js, filename) { /* ... */ }

/**
 * Minify all JS files in a directory.
 * @param {string} srcDir - Source JS directory
 * @param {string} distDir - Destination JS directory
 * @returns {Promise<void>}
 */
async function minifyAllJs(srcDir, distDir) { /* ... */ }
```

### 4. Resource Preloader Module (`build/resource-preloader.js`)

**Responsibility:** Inject preconnect, preload, and dns-prefetch tags into HTML head.

```javascript
/**
 * Inject resource hints into HTML.
 * @param {string} html - HTML content
 * @returns {string} HTML with resource hints injected
 */
function injectResourceHints(html) { /* ... */ }
```

### 5. Lazy Loader Module (`build/lazy-loader.js`)

**Responsibility:** Add `loading="lazy"`, `decoding="async"`, and dimension attributes to below-fold images.

```javascript
/**
 * @typedef {Object} ImageDimensions
 * @property {number} width
 * @property {number} height
 */

/**
 * Add lazy loading attributes to below-fold images.
 * @param {string} html - HTML content
 * @param {Map<string, ImageDimensions>} dimensionsMap - Map of image src to dimensions
 * @returns {string} HTML with lazy loading attributes added
 */
function addLazyLoadingAttributes(html, dimensionsMap) { /* ... */ }
```

### 6. Service Worker Generator (`build/service-worker-generator.js`)

**Responsibility:** Generate a versioned service worker with a precache manifest.

```javascript
/**
 * Generate service worker content.
 * @param {string[]} assetPaths - List of relative asset paths to precache
 * @param {string} version - Cache version identifier (build timestamp)
 * @returns {string} Service worker JavaScript content
 */
function generateServiceWorker(assetPaths, version) { /* ... */ }
```

### 7. Performance Monitor (`src/js/performance-monitor.js`)

**Responsibility:** Client-side script that collects Core Web Vitals and reports via sendBeacon.

```javascript
/**
 * Initialise performance monitoring.
 * Loads web-vitals library asynchronously and reports metrics.
 * Total size budget: < 2KB compressed.
 */
function initPerformanceMonitor() { /* ... */ }
```

### 8. HTML Transformer (updates to `build/build.js`)

**Responsibility:** Orchestrate the build pipeline, calling each module in sequence. Replaces `<img>` tags with `<picture>` elements where WebP versions exist.

```javascript
/**
 * Transform img tags to picture elements with WebP sources.
 * @param {string} html - HTML content
 * @param {ImageResult[]} imageResults - Processed image metadata
 * @returns {string} HTML with picture elements
 */
function transformImagesToPicture(html, imageResults) { /* ... */ }
```

## Data Models

### ImageResult

| Field | Type | Description |
|-------|------|-------------|
| `webpPath` | `string` | Relative path from dist/ to WebP file |
| `fallbackPath` | `string` | Relative path from dist/ to original format file |
| `width` | `number` | Intrinsic width in pixels |
| `height` | `number` | Intrinsic height in pixels |
| `category` | `'hero' \| 'thumbnail' \| 'general'` | Determines compression quality target |
| `originalSize` | `number` | Original file size in bytes |
| `webpSize` | `number` | WebP file size in bytes |

### ServiceWorkerManifest

| Field | Type | Description |
|-------|------|-------------|
| `version` | `string` | Build timestamp ISO string |
| `assets` | `string[]` | Relative paths of all static assets to precache |
| `htmlPages` | `string[]` | Relative paths of all HTML pages |

### PerformanceMetricPayload

| Field | Type | Description |
|-------|------|-------------|
| `name` | `string` | Metric name: LCP, FID, CLS, INP, TTFB |
| `value` | `number` | Metric value |
| `navigationType` | `string` | 'navigate', 'reload', 'back_forward', 'prerender' |
| `url` | `string` | Page URL where metric was captured |
| `connectionType` | `string \| null` | Effective connection type (4g, 3g, 2g) or null |
| `timestamp` | `number` | Unix timestamp of measurement |

### CloudFront Cache Policy

| Asset Type | Cache-Control | Description |
|------------|--------------|-------------|
| HTML | `max-age=3600, public` | 1 hour cache for pages |
| CSS, JS | `max-age=86400, public, immutable` | 24 hour cache for static assets |
| Images | `max-age=86400, public, immutable` | 24 hour cache for images |
| service-worker.js | `max-age=0, no-cache` | Always revalidate SW |



## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Lazy loading correctness

*For any* HTML document containing `<img>` elements, after the Lazy Loader processes it: (a) all images outside hero sections that did not already have a `loading` attribute SHALL have `loading="lazy"` and `decoding="async"` added, (b) all images with an existing `loading` attribute SHALL remain unchanged, and (c) all images inside hero sections SHALL remain unchanged.

**Validates: Requirements 1.1, 1.2, 1.4**

### Property 2: Image dimension injection

*For any* HTML document containing `<img>` elements without `width` and `height` attributes, and given a dimensions map derived from source image metadata, after the Lazy Loader processes it, every `<img>` element SHALL have explicit `width` and `height` attributes matching the source image dimensions.

**Validates: Requirements 1.3**

### Property 3: Critical CSS inlining round-trip

*For any* HTML document with a `<head>` section and a link reference to critical.css, and given any valid CSS content, after the inliner processes it: (a) a `<style>` element containing the CSS content SHALL appear within `<head>`, and (b) no `<link>` element referencing critical.css SHALL remain in the output.

**Validates: Requirements 2.1, 2.2**

### Property 4: Non-critical CSS deferral

*For any* HTML document referencing main.css or comparison-tables.css via `<link rel="stylesheet">`, after the deferral transform processes it, those references SHALL be replaced with `<link rel="preload" as="style">` elements with an `onload` handler that swaps to stylesheet, and a `<noscript>` fallback.

**Validates: Requirements 2.3**

### Property 5: Resource hint injection and ordering

*For any* HTML document referencing third-party origins, after the Resource Preloader processes it: (a) a `<link rel="preconnect">` tag for cdn.jsdelivr.net SHALL appear in `<head>`, (b) a `<link rel="dns-prefetch">` tag SHALL exist for every unique third-party origin referenced in the document, and (c) all preconnect and dns-prefetch tags SHALL appear before any `<link rel="stylesheet">` or `<script>` tags in `<head>`.

**Validates: Requirements 3.1, 3.3, 3.4**

### Property 6: Picture element transformation

*For any* HTML document containing `<img>` elements that reference images with available WebP conversions, after the transformer processes it, those `<img>` elements SHALL be wrapped in `<picture>` elements containing a `<source type="image/webp">` with the WebP path and the original `<img>` as fallback.

**Validates: Requirements 4.3**

### Property 7: Aspect ratio preservation

*For any* source image with dimensions width W and height H, after the Image Processor converts it to WebP, the output image dimensions SHALL have the same aspect ratio (W/H) as the original within a tolerance of 0.01.

**Validates: Requirements 4.5**

### Property 8: CSS minification functional equivalence

*For any* valid CSS input, the output of the CSS Minifier SHALL parse to an equivalent set of rules, selectors, and property-value pairs as the original input (ignoring comments and whitespace differences).

**Validates: Requirements 5.1, 5.3**

### Property 9: JS minification removes comments

*For any* valid JavaScript input containing single-line or multi-line comments, the output of the JS Minifier SHALL contain no comment tokens while remaining syntactically valid JavaScript.

**Validates: Requirements 5.2**

### Property 10: Minifier error signalling

*For any* string that is not syntactically valid CSS (when fed to the CSS Minifier) or not syntactically valid JavaScript (when fed to the JS Minifier), the minifier SHALL throw an error with a descriptive message containing the filename.

**Validates: Requirements 5.5**

### Property 11: Service worker cache versioning

*For any* build timestamp string, the generated service worker content SHALL contain a cache version identifier derived from that timestamp, and two service workers generated with different timestamps SHALL have different version identifiers.

**Validates: Requirements 6.6**

### Property 12: Performance metric payload completeness

*For any* Core Web Vitals metric (with random name, value, and navigation type), the Performance Monitor's report payload SHALL include the fields: `name`, `value`, `navigationType`, `url`, and `connectionType` (when available).

**Validates: Requirements 8.2**

## Error Handling

### Build-Time Errors

| Scenario | Handling |
|----------|----------|
| CSS syntax error during minification | Log error with filename and line number, exit process with code 1 |
| JS syntax error during minification | Log error with filename and line number, exit process with code 1 |
| Source image missing during HTML processing | Log warning, skip picture element transformation, retain original img tag |
| Include file not found | Log error with include filename, exit process with code 1 (existing behavior) |
| Image processing failure (corrupt file) | Log warning with filename, skip that image, continue build |
| Critical CSS exceeds 14KB gzipped | Log warning during build (non-fatal — developer should reduce CSS) |
| Output directory write failure | Log error, exit process with code 1 |

### Runtime Errors (Client-Side)

| Scenario | Handling |
|----------|----------|
| web-vitals library fails to load | Silent degradation — no metrics collected, no console errors |
| sendBeacon unavailable | Fall back to synchronous XMLHttpRequest on page unload |
| Network Information API unavailable | Report `connectionType: null` in payload |
| Service worker registration fails | Site functions normally without caching (progressive enhancement) |
| Cache storage quota exceeded | Evict oldest cached assets, log to console |

## Testing Strategy

### Property-Based Tests (fast-check)

The project already uses `fast-check` (^3.15.0) and Jest (^29.7.0). Property-based tests validate the correctness properties defined above.

**Configuration:**
- Library: fast-check (already in devDependencies)
- Runner: Jest
- Minimum iterations: 100 per property
- Tag format: `/* Feature: core-web-vitals-optimisation, Property N: description */`

**Test files:**
- `build/tests/property-lazy-loader.test.js` — Properties 1, 2
- `build/tests/property-css-inliner.test.js` — Properties 3, 4
- `build/tests/property-resource-preloader.test.js` — Property 5
- `build/tests/property-image-transformer.test.js` — Properties 6, 7
- `build/tests/property-minification.test.js` — Properties 8, 9, 10
- `build/tests/property-service-worker.test.js` — Property 11
- `build/tests/property-performance-monitor.test.js` — Property 12

### Unit Tests (Jest)

Example-based tests for specific scenarios:

- **Resource Preloader:** Bootstrap preload injection (Requirement 3.2)
- **Performance Monitor:** Verifies all 5 metric types are measured (8.1), sendBeacon usage (8.4), graceful degradation (8.5), connection type inclusion (8.6)
- **Image Processor:** Hero images < 100KB, thumbnails < 50KB (4.4)
- **Service Worker:** File generation in dist/ root (6.1)

### Integration Tests

- **Lighthouse CI:** Automated Lighthouse audits asserting LCP < 2s, CLS < 0.1, TBT < 200ms, score >= 95 (Requirements 9.1–9.4)
- **Page weight audit:** Sum transferred bytes per page, assert < 500KB (Requirement 9.5)
- **Service Worker behavior:** Browser-based tests for caching strategy (6.2–6.5)
- **CloudFront configuration:** Verify headers (Cache-Control, compression, HTTP version) against live distribution (7.1–7.5)

### Smoke Tests

- Critical CSS gzip size < 14KB (Requirement 2.4)
- Performance monitor compressed size < 2KB (Requirement 8.3)
- service-worker.js exists in dist/ after build (Requirement 6.1)
- CloudFormation template has PriceClass_100 (Requirement 7.1)
