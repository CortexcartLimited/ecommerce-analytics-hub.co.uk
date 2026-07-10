/**
 * Property-Based Tests: Resource Preloader
 *
 * Tests for resource hint injection and ordering correctness.
 */

'use strict';

const fc = require('fast-check');

/* Feature: core-web-vitals-optimisation, Property 5: Resource hint injection and ordering */

const { injectResourceHints } = require('../resource-preloader');

// ─── Generators ──────────────────────────────────────────────────────────────

/**
 * Generate third-party origin domains (not the site's own domain).
 */
const thirdPartyDomainArb = fc.constantFrom(
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdnjs.cloudflare.com',
  'unpkg.com',
  'ajax.googleapis.com',
  'stackpath.bootstrapcdn.com',
  'code.jquery.com',
  'maxcdn.bootstrapcdn.com',
  'cdn.example.com'
);

/**
 * Generate a third-party URL with a path.
 */
const thirdPartyUrlArb = fc.tuple(
  thirdPartyDomainArb,
  fc.constantFrom(
    '/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
    '/npm/chart.js@4.0.0/dist/chart.min.js',
    '/ajax/libs/font-awesome/6.0.0/css/all.min.css',
    '/css2?family=Roboto',
    '/s/roboto/v30/font.woff2',
    '/libs/jquery/3.6.0/jquery.min.js',
    '/lib/vue@3.3.0/dist/vue.global.js',
    '/npm/axios@1.4.0/dist/axios.min.js'
  )
).map(([domain, path]) => `https://${domain}${path}`);

/**
 * Generate a stylesheet link element referencing a third-party URL.
 */
const stylesheetLinkArb = thirdPartyUrlArb
  .filter(url => url.endsWith('.css') || url.includes('css'))
  .map(url => `<link rel="stylesheet" href="${url}">`);

/**
 * Generate a script element referencing a third-party URL.
 */
const scriptTagArb = thirdPartyUrlArb
  .filter(url => url.endsWith('.js'))
  .map(url => `<script src="${url}"></script>`);

/**
 * Generate meta tags that might appear in head.
 */
const metaTagArb = fc.constantFrom(
  '<meta charset="UTF-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '<meta name="description" content="Test page">',
  '<meta name="robots" content="index, follow">'
);

/**
 * Generate a title element.
 */
const titleArb = fc.constantFrom(
  '<title>Test Page</title>',
  '<title>My Site</title>',
  '<title>Analytics Hub</title>'
);

/**
 * Generate an HTML document with third-party references in the head.
 * Ensures at least one third-party stylesheet or script is present.
 */
const htmlDocWithThirdPartyArb = fc.tuple(
  fc.array(metaTagArb, { minLength: 1, maxLength: 3 }),
  titleArb,
  fc.array(stylesheetLinkArb, { minLength: 1, maxLength: 3 }),
  fc.array(scriptTagArb, { minLength: 0, maxLength: 2 })
).map(([metas, title, stylesheets, scripts]) => {
  const headContent = [
    '  ' + metas.join('\n  '),
    '  ' + title,
    '  ' + stylesheets.join('\n  '),
    ...(scripts.length > 0 ? ['  ' + scripts.join('\n  ')] : [])
  ].join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
${headContent}
</head>
<body>
  <h1>Test Page</h1>
</body>
</html>`;
});

/**
 * Generate an HTML document that always includes a cdn.jsdelivr.net reference
 * (to ensure condition (a) is testable) plus additional third-party origins.
 */
const htmlDocWithJsdelivrArb = fc.tuple(
  fc.array(metaTagArb, { minLength: 1, maxLength: 3 }),
  titleArb,
  fc.constantFrom(
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">',
    '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.2.3/dist/css/bootstrap.min.css">'
  ),
  fc.array(
    fc.oneof(stylesheetLinkArb, scriptTagArb),
    { minLength: 0, maxLength: 3 }
  )
).map(([metas, title, jsdelivrLink, extras]) => {
  const headContent = [
    '  ' + metas.join('\n  '),
    '  ' + title,
    '  ' + jsdelivrLink,
    ...(extras.length > 0 ? ['  ' + extras.join('\n  ')] : [])
  ].join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
${headContent}
</head>
<body>
  <h1>Test Page</h1>
</body>
</html>`;
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Extract the <head> content from an HTML string.
 */
function extractHead(html) {
  const match = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  return match ? match[1] : '';
}

/**
 * Extract all unique third-party origins from href/src attributes in the original HTML.
 */
function extractOriginsFromHtml(html) {
  const urlRegex = /(?:href|src)\s*=\s*["'](https:\/\/[^"'\s/]+)/gi;
  const origins = new Set();
  let match;
  while ((match = urlRegex.exec(html)) !== null) {
    origins.add(match[1]);
  }
  return origins;
}

/**
 * Find all elements in the head content matching a pattern, returning their indices.
 */
function findAllIndices(headContent, regex) {
  const indices = [];
  let match;
  const globalRegex = new RegExp(regex.source, 'gi');
  while ((match = globalRegex.exec(headContent)) !== null) {
    indices.push(match.index);
  }
  return indices;
}

// ─── Property Tests ──────────────────────────────────────────────────────────

/**
 * Validates: Requirements 3.1, 3.3, 3.4
 *
 * For any HTML document referencing third-party origins, after the Resource
 * Preloader processes it: (a) a <link rel="preconnect"> tag for cdn.jsdelivr.net
 * SHALL appear in <head>, (b) a <link rel="dns-prefetch"> tag SHALL exist for
 * every unique third-party origin referenced in the document, and (c) all
 * preconnect and dns-prefetch tags SHALL appear before any <link rel="stylesheet">
 * or <script> tags in <head>.
 */
describe('Property 5: Resource hint injection and ordering', () => {
  const seed = Date.now();
  console.log(`fast-check seed (Property 5): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('(a) preconnect for cdn.jsdelivr.net appears in <head>', () => {
    fc.assert(
      fc.property(htmlDocWithJsdelivrArb, (html) => {
        const result = injectResourceHints(html);
        const headContent = extractHead(result);

        // Check that a preconnect link for cdn.jsdelivr.net exists in head
        const preconnectRegex = /<link\s[^>]*rel\s*=\s*["']preconnect["'][^>]*href\s*=\s*["']https:\/\/cdn\.jsdelivr\.net["'][^>]*>/i;
        const preconnectRegex2 = /<link\s[^>]*href\s*=\s*["']https:\/\/cdn\.jsdelivr\.net["'][^>]*rel\s*=\s*["']preconnect["'][^>]*>/i;

        const hasPreconnect = preconnectRegex.test(headContent) || preconnectRegex2.test(headContent);

        if (!hasPreconnect) {
          throw new Error(
            `Expected <link rel="preconnect"> for cdn.jsdelivr.net in <head>.\n` +
            `Input HTML:\n${html}\n\n` +
            `Output <head>:\n${headContent}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('(b) dns-prefetch exists for every unique third-party origin', () => {
    fc.assert(
      fc.property(htmlDocWithThirdPartyArb, (html) => {
        const originalOrigins = extractOriginsFromHtml(html);
        const result = injectResourceHints(html);
        const headContent = extractHead(result);

        for (const origin of originalOrigins) {
          // Escape the origin for regex use
          const escapedOrigin = origin.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const dnsPrefetchRegex = new RegExp(
            `<link\\s[^>]*rel\\s*=\\s*["']dns-prefetch["'][^>]*href\\s*=\\s*["']${escapedOrigin}["'][^>]*>`,
            'i'
          );
          const dnsPrefetchRegex2 = new RegExp(
            `<link\\s[^>]*href\\s*=\\s*["']${escapedOrigin}["'][^>]*rel\\s*=\\s*["']dns-prefetch["'][^>]*>`,
            'i'
          );

          const hasDnsPrefetch = dnsPrefetchRegex.test(headContent) || dnsPrefetchRegex2.test(headContent);

          if (!hasDnsPrefetch) {
            throw new Error(
              `Expected <link rel="dns-prefetch"> for origin "${origin}" in <head>.\n` +
              `All origins found in input: ${JSON.stringify([...originalOrigins])}\n\n` +
              `Output <head>:\n${headContent}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  test('(c) all preconnect and dns-prefetch tags appear before any stylesheet or script in <head>', () => {
    fc.assert(
      fc.property(htmlDocWithThirdPartyArb, (html) => {
        const result = injectResourceHints(html);
        const headContent = extractHead(result);

        // Find the positions of all preconnect and dns-prefetch links
        const hintRegex = /<link\s[^>]*rel\s*=\s*["'](?:preconnect|dns-prefetch)["'][^>]*>/gi;
        const hintPositions = [];
        let match;
        while ((match = hintRegex.exec(headContent)) !== null) {
          hintPositions.push({ index: match.index, tag: match[0] });
        }

        // Find the positions of all stylesheet links and script tags
        const stylesheetRegex = /<link\s[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/gi;
        const scriptRegex = /<script[\s>]/gi;

        const blockingPositions = [];

        let stylesheetMatch;
        while ((stylesheetMatch = stylesheetRegex.exec(headContent)) !== null) {
          blockingPositions.push({ index: stylesheetMatch.index, tag: stylesheetMatch[0] });
        }

        let scriptMatch;
        while ((scriptMatch = scriptRegex.exec(headContent)) !== null) {
          blockingPositions.push({ index: scriptMatch.index, tag: scriptMatch[0] });
        }

        if (blockingPositions.length === 0 || hintPositions.length === 0) {
          // If no blocking elements or no hints, ordering constraint is vacuously true
          return true;
        }

        // The earliest blocking position must be after all hint positions
        const earliestBlocking = Math.min(...blockingPositions.map(p => p.index));
        const latestHint = Math.max(...hintPositions.map(p => p.index));

        if (latestHint >= earliestBlocking) {
          throw new Error(
            `Resource hints must appear BEFORE stylesheet/script tags in <head>.\n` +
            `Latest hint position: ${latestHint}\n` +
            `Earliest stylesheet/script position: ${earliestBlocking}\n\n` +
            `Output <head>:\n${headContent}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('(a) preconnect for cdn.jsdelivr.net with varied document structures', () => {
    fc.assert(
      fc.property(htmlDocWithThirdPartyArb, (html) => {
        const result = injectResourceHints(html);
        const headContent = extractHead(result);

        // The preconnect for cdn.jsdelivr.net should always be present since
        // injectResourceHints always injects it regardless of input
        const preconnectRegex = /<link\s[^>]*rel\s*=\s*["']preconnect["'][^>]*href\s*=\s*["']https:\/\/cdn\.jsdelivr\.net["'][^>]*>/i;
        const preconnectRegex2 = /<link\s[^>]*href\s*=\s*["']https:\/\/cdn\.jsdelivr\.net["'][^>]*rel\s*=\s*["']preconnect["'][^>]*>/i;

        const hasPreconnect = preconnectRegex.test(headContent) || preconnectRegex2.test(headContent);

        if (!hasPreconnect) {
          throw new Error(
            `Expected <link rel="preconnect"> for cdn.jsdelivr.net in <head>.\n` +
            `Output <head>:\n${headContent}`
          );
        }

        return true;
      }),
      fcParams
    );
  });
});
