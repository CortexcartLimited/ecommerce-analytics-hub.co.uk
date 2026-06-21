# Implementation Plan: Core Web Vitals Optimisation

## Overview

Extend the existing Node.js build pipeline with image compression, CSS/JS minification, resource preloading, lazy loading injection, service worker generation, and client-side performance monitoring. Each module is implemented as a standalone file under `build/`, integrated into the existing `build/build.js` orchestrator, and validated with property-based and unit tests.

## Tasks

- [x] 1. Install dependencies and set up module structure
  - [x] 1.1 Add production dependencies (sharp, terser, clean-css, workbox-build, web-vitals) and create placeholder module files
    - Add `sharp`, `terser`, `clean-css`, `workbox-build` to `devDependencies` in `package.json`
    - Add `web-vitals` to `dependencies` in `package.json`
    - Create empty module files: `build/image-processor.js`, `build/css-minifier.js`, `build/js-minifier.js`, `build/resource-preloader.js`, `build/lazy-loader.js`, `build/service-worker-generator.js`
    - Create `src/js/performance-monitor.js` placeholder
    - Create test directory `build/tests/` if it does not exist
    - _Requirements: 4.1, 5.1, 5.2, 6.1, 8.1_

- [ ] 2. Implement CSS Minifier module
  - [ ] 2.1 Implement `build/css-minifier.js` with `minifyCss` and `minifyAllCss` functions
    - Use `clean-css` to minify CSS strings
    - Include filename in error messages for syntax errors
    - `minifyCss(css, filename)` returns minified string or throws on syntax error
    - `minifyAllCss(srcDir, distDir)` reads all `.css` files from srcDir, minifies, writes to distDir
    - _Requirements: 5.1, 5.3, 5.5_

  - [ ] 2.2 Write property test for CSS minification functional equivalence
    - **Property 8: CSS minification functional equivalence**
    - **Validates: Requirements 5.1, 5.3**
    - File: `build/tests/property-minification.test.js`

  - [ ] 2.3 Write property test for CSS minifier error signalling
    - **Property 10: Minifier error signalling (CSS)**
    - **Validates: Requirements 5.5**
    - File: `build/tests/property-minification.test.js`

- [ ] 3. Implement JS Minifier module
  - [ ] 3.1 Implement `build/js-minifier.js` with `minifyJs` and `minifyAllJs` functions
    - Use `terser` to minify JavaScript strings
    - Include filename in error messages for syntax errors
    - `minifyJs(js, filename)` returns minified string or throws on syntax error
    - `minifyAllJs(srcDir, distDir)` reads all `.js` files from srcDir, minifies, writes to distDir
    - _Requirements: 5.2, 5.4, 5.5_

  - [ ] 3.2 Write property test for JS minification removes comments
    - **Property 9: JS minification removes comments**
    - **Validates: Requirements 5.2**
    - File: `build/tests/property-minification.test.js`

  - [ ] 3.3 Write property test for JS minifier error signalling
    - **Property 10: Minifier error signalling (JS)**
    - **Validates: Requirements 5.5**
    - File: `build/tests/property-minification.test.js`

- [ ] 4. Checkpoint - Ensure minification tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Implement Image Processor module
  - [x] 5.1 Implement `build/image-processor.js` with `processImage` and `processAllImages` functions
    - Use `sharp` to convert JPEG/PNG to WebP
    - Extract width/height metadata from source images
    - Apply quality settings: hero images < 100KB, thumbnails < 50KB
    - Categorise images by directory (`img/hero/` → hero, `img/video-thumbnails/` → thumbnail, else general)
    - Retain original format file as fallback alongside WebP output
    - Preserve aspect ratio during conversion
    - Return `ImageResult` objects with paths, dimensions, sizes
    - _Requirements: 4.1, 4.2, 4.4, 4.5_

  - [ ] 5.2 Write property test for aspect ratio preservation
    - **Property 7: Aspect ratio preservation**
    - **Validates: Requirements 4.5**
    - File: `build/tests/property-image-transformer.test.js`

  - [ ] 5.3 Write unit tests for image size budgets
    - Test hero images compress below 100KB
    - Test thumbnail images compress below 50KB
    - _Requirements: 4.4_

- [ ] 6. Implement Lazy Loader module
  - [ ] 6.1 Implement `build/lazy-loader.js` with `addLazyLoadingAttributes` function
    - Parse HTML and locate all `<img>` elements
    - Add `loading="lazy"` and `decoding="async"` to images outside hero sections that lack a `loading` attribute
    - Preserve existing `loading` attributes unchanged
    - Add `width` and `height` attributes from the dimensions map for images that lack them
    - Leave images inside hero sections unchanged
    - _Requirements: 1.1, 1.2, 1.3, 1.4_

  - [ ] 6.2 Write property test for lazy loading correctness
    - **Property 1: Lazy loading correctness**
    - **Validates: Requirements 1.1, 1.2, 1.4**
    - File: `build/tests/property-lazy-loader.test.js`

  - [ ] 6.3 Write property test for image dimension injection
    - **Property 2: Image dimension injection**
    - **Validates: Requirements 1.3**
    - File: `build/tests/property-lazy-loader.test.js`

- [ ] 7. Implement Resource Preloader module
  - [ ] 7.1 Implement `build/resource-preloader.js` with `injectResourceHints` function
    - Parse HTML head section
    - Inject `<link rel="preconnect">` for cdn.jsdelivr.net
    - Inject `<link rel="preload">` for the Bootstrap CSS bundle
    - Inject `<link rel="dns-prefetch">` for all third-party origins
    - Place all preconnect/preload/dns-prefetch tags before any existing stylesheet or script references in `<head>`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [ ] 7.2 Write property test for resource hint injection and ordering
    - **Property 5: Resource hint injection and ordering**
    - **Validates: Requirements 3.1, 3.3, 3.4**
    - File: `build/tests/property-resource-preloader.test.js`

  - [ ] 7.3 Write unit test for Bootstrap preload injection
    - Verify preload tag is generated for Bootstrap CSS
    - _Requirements: 3.2_

- [ ] 8. Implement Critical CSS Inlining and Non-Critical Deferral
  - [ ] 8.1 Update `build/build.js` to inline critical CSS and defer non-critical stylesheets
    - Read `src/css/critical.css` content and inject into a `<style>` element in `<head>`
    - Remove the external `<link>` reference to critical.css from output
    - Replace `<link rel="stylesheet">` for main.css and comparison-tables.css with `<link rel="preload" as="style">` + onload handler + `<noscript>` fallback
    - Warn during build if inlined critical CSS exceeds 14KB gzipped
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ] 8.2 Write property test for critical CSS inlining round-trip
    - **Property 3: Critical CSS inlining round-trip**
    - **Validates: Requirements 2.1, 2.2**
    - File: `build/tests/property-css-inliner.test.js`

  - [ ] 8.3 Write property test for non-critical CSS deferral
    - **Property 4: Non-critical CSS deferral**
    - **Validates: Requirements 2.3**
    - File: `build/tests/property-css-inliner.test.js`

- [ ] 9. Implement HTML Image-to-Picture Transformation
  - [ ] 9.1 Implement `transformImagesToPicture` in `build/build.js`
    - Replace `<img>` tags that have WebP conversions with `<picture>` elements
    - Include `<source type="image/webp">` with WebP path
    - Retain original `<img>` as fallback inside `<picture>`
    - _Requirements: 4.3_

  - [ ] 9.2 Write property test for picture element transformation
    - **Property 6: Picture element transformation**
    - **Validates: Requirements 4.3**
    - File: `build/tests/property-image-transformer.test.js`

- [ ] 10. Checkpoint - Ensure all build module tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Implement Service Worker Generator
  - [ ] 11.1 Implement `build/service-worker-generator.js` with `generateServiceWorker` function
    - Accept array of asset paths and a build timestamp version string
    - Generate service worker JavaScript using Workbox stale-while-revalidate strategy
    - Include precache manifest of all static assets
    - Embed cache version identifier derived from build timestamp
    - Handle offline fallback for uncached resources
    - Detect new version on redeployment and replace stale entries
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6_

  - [ ] 11.2 Write property test for service worker cache versioning
    - **Property 11: Service worker cache versioning**
    - **Validates: Requirements 6.6**
    - File: `build/tests/property-service-worker.test.js`

  - [ ] 11.3 Write unit tests for service worker generation
    - Verify file output to dist/ root
    - Verify stale-while-revalidate strategy in generated code
    - Verify offline fallback logic
    - _Requirements: 6.1, 6.2, 6.5_

- [ ] 12. Implement Performance Monitor
  - [ ] 12.1 Implement `src/js/performance-monitor.js`
    - Load web-vitals library asynchronously
    - Measure LCP, FID, CLS, INP, TTFB
    - Batch metrics and report via `navigator.sendBeacon`
    - Include metric name, value, navigation type, page URL, and connection type in payload
    - Fall back to XMLHttpRequest if sendBeacon is unavailable
    - Degrade silently if web-vitals fails to load (no console errors)
    - Keep compressed size under 2KB
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 8.6_

  - [ ] 12.2 Write property test for performance metric payload completeness
    - **Property 12: Performance metric payload completeness**
    - **Validates: Requirements 8.2**
    - File: `build/tests/property-performance-monitor.test.js`

  - [ ] 12.3 Write unit tests for performance monitor
    - Test all 5 metric types are measured
    - Test sendBeacon usage
    - Test graceful degradation when web-vitals fails
    - Test connection type inclusion
    - _Requirements: 8.1, 8.4, 8.5, 8.6_

- [ ] 13. Integrate all modules into build pipeline
  - [ ] 13.1 Wire all modules into `build/build.js` orchestration
    - Import and invoke image-processor, css-minifier, js-minifier, resource-preloader, lazy-loader, service-worker-generator
    - Execute in correct order: images → CSS minification → JS minification → HTML transforms (lazy loading, resource hints, critical CSS, picture elements) → service worker generation
    - Pass ImageResult data between image processor and lazy-loader/picture-transformer
    - Ensure dist/ directory is created and cleaned before build
    - Register service worker in HTML output
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1, 6.1_

  - [ ] 13.2 Write integration tests for build pipeline
    - Run full build on source files and verify dist/ output
    - Verify critical CSS is inlined in output HTML
    - Verify lazy loading attributes present on below-fold images
    - Verify WebP sources in picture elements
    - Verify service-worker.js exists in dist/
    - _Requirements: 1.1, 2.1, 4.3, 6.1_

- [ ] 14. Update CloudFront infrastructure configuration
  - [ ] 14.1 Update `infrastructure/cloudformation.yaml` with performance-optimised settings
    - Set PriceClass_100 on CloudFront distribution
    - Configure Cache-Control: max-age=86400 for CSS, JS, images; max-age=3600 for HTML
    - Enable Brotli and gzip compression for text-based assets
    - Enable HTTP/2 and HTTP/3
    - Add Link response header with preload directives for critical resources
    - Set Cache-Control: max-age=0, no-cache for service-worker.js
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

- [ ] 15. Final checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- The project uses JavaScript (Node.js) throughout — no pseudocode translation needed
- Dependencies: sharp, terser, clean-css, workbox-build (devDependencies); web-vitals (dependency)
- All build modules are under `build/`, test files under `build/tests/`
- The performance monitor is the only runtime addition (`src/js/performance-monitor.js`)

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "5.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.2", "3.3", "5.2", "5.3", "6.1", "7.1"] },
    { "id": 3, "tasks": ["6.2", "6.3", "7.2", "7.3", "8.1", "9.1", "12.1"] },
    { "id": 4, "tasks": ["8.2", "8.3", "9.2", "11.1", "12.2", "12.3"] },
    { "id": 5, "tasks": ["11.2", "11.3", "13.1", "14.1"] },
    { "id": 6, "tasks": ["13.2"] }
  ]
}
```
