/**
 * Property-Based Tests: CSS Inliner
 *
 * Tests for critical CSS inlining and non-critical CSS deferral correctness.
 */

'use strict';

const fc = require('fast-check');

/* Feature: core-web-vitals-optimisation, Property 3: Critical CSS inlining round-trip */

const { inlineCriticalCss, deferNonCriticalCss } = require('../build');

// ─── Generators (Property 3) ────────────────────────────────────────────────

/**
 * Generate a random CSS property name.
 */
const cssPropArbitrary = fc.constantFrom(
  'color', 'background', 'margin', 'padding', 'font-size',
  'display', 'width', 'height', 'border', 'text-align',
  'line-height', 'opacity', 'position', 'top', 'left'
);

/**
 * Generate a random CSS value.
 */
const cssValueArbitrary = fc.constantFrom(
  'red', 'blue', '#fff', '#333', '10px', '1rem', '0',
  'block', 'none', 'flex', '100%', 'auto', 'bold',
  '1.5', 'relative', 'absolute', 'center', 'inherit'
);

/**
 * Generate a random CSS selector.
 */
const cssSelectorArbitrary = fc.constantFrom(
  'body', 'h1', 'h2', 'p', '.container', '.header', '.nav',
  '#main', '.hero', 'a', 'ul', 'li', '.footer', '.btn',
  '.card', 'section', 'article', 'div', 'span', 'img'
);

/**
 * Generate a random CSS rule (selector { prop: value; }).
 */
const cssRuleArbitrary = fc.tuple(
  cssSelectorArbitrary,
  fc.array(
    fc.tuple(cssPropArbitrary, cssValueArbitrary),
    { minLength: 1, maxLength: 4 }
  )
).map(([selector, declarations]) => {
  const decls = declarations.map(([prop, val]) => `  ${prop}: ${val};`).join('\n');
  return `${selector} {\n${decls}\n}`;
});

/**
 * Generate valid CSS content with 1-6 rules.
 */
const cssContentArbitrary = fc.array(cssRuleArbitrary, { minLength: 1, maxLength: 6 })
  .map(rules => rules.join('\n\n'));

/**
 * Generate a random title for the HTML document.
 */
const titleArbitrary = fc.constantFrom(
  'Home', 'About', 'Products', 'Contact', 'Blog',
  'Analytics', 'Dashboard', 'Pricing', 'FAQ', 'Terms'
);

/**
 * Generate optional extra tags that may appear in <head>.
 */
const extraHeadTagsArbitrary = fc.constantFrom(
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '<meta name="description" content="Test page">',
  '<link rel="icon" href="/favicon.ico">'
);

/**
 * Generate the href path for critical.css link tag.
 */
const criticalCssHrefArbitrary = fc.constantFrom(
  'css/critical.css',
  '/css/critical.css',
  './css/critical.css',
  '../css/critical.css',
  'assets/critical.css'
);

/**
 * Generate an HTML document with a <head> section containing a link to critical.css.
 */
const htmlWithCriticalCssLinkArbitrary = fc.record({
  title: titleArbitrary,
  extraHeadTags: fc.array(extraHeadTagsArbitrary, { minLength: 0, maxLength: 3 }),
  criticalCssHref: criticalCssHrefArbitrary,
  bodyContent: fc.constantFrom(
    '<h1>Hello World</h1>',
    '<div class="container"><p>Content here</p></div>',
    '<section class="hero"><img src="hero.jpg" alt="Hero"></section>',
    '<main><article><p>Article content</p></article></main>'
  )
}).map(({ title, extraHeadTags, criticalCssHref, bodyContent }) => {
  const extraTags = extraHeadTags.length > 0
    ? '\n  ' + extraHeadTags.join('\n  ')
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <title>${title}</title>${extraTags}
  <link rel="stylesheet" href="${criticalCssHref}">
</head>
<body>
${bodyContent}
</body>
</html>`;

  return { html, criticalCssHref };
});

// ─── Helpers (Property 3) ────────────────────────────────────────────────────

/**
 * Check if an HTML string contains a <style> element with the given CSS content in <head>.
 */
function hasInlinedStyleInHead(html, cssContent) {
  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  if (!headMatch) return false;
  const headContent = headMatch[1];
  return headContent.includes(`<style>${cssContent.trim()}</style>`);
}

/**
 * Check if an HTML string contains a <link> element referencing critical.css.
 */
function hasCriticalCssLink(html) {
  return /<link[^>]*href="[^"]*critical\.css"[^>]*>/i.test(html);
}

// ─── Property 3 Tests ────────────────────────────────────────────────────────

/**
 * Validates: Requirements 2.1, 2.2
 *
 * For any HTML document with a <head> section and a link reference to critical.css,
 * and given any valid CSS content, after the inliner processes it:
 * (a) a <style> element containing the CSS content SHALL appear within <head>, and
 * (b) no <link> element referencing critical.css SHALL remain in the output.
 */
describe('Property 3: Critical CSS inlining round-trip', () => {
  const seed = Date.now();
  console.log(`fast-check seed (Property 3): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('(a) A <style> element containing the CSS content appears within <head>', () => {
    fc.assert(
      fc.property(
        htmlWithCriticalCssLinkArbitrary,
        cssContentArbitrary,
        ({ html }, cssContent) => {
          const result = inlineCriticalCss(html, cssContent);

          if (!hasInlinedStyleInHead(result, cssContent)) {
            throw new Error(
              `Expected a <style> element containing the CSS content in <head>.\n` +
              `CSS content: ${cssContent.substring(0, 100)}...\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          return true;
        }
      ),
      fcParams
    );
  });

  test('(b) No <link> element referencing critical.css remains in the output', () => {
    fc.assert(
      fc.property(
        htmlWithCriticalCssLinkArbitrary,
        cssContentArbitrary,
        ({ html }, cssContent) => {
          const result = inlineCriticalCss(html, cssContent);

          if (hasCriticalCssLink(result)) {
            throw new Error(
              `A <link> element referencing critical.css should not remain in the output.\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          return true;
        }
      ),
      fcParams
    );
  });

  test('Both conditions hold simultaneously for any valid input', () => {
    fc.assert(
      fc.property(
        htmlWithCriticalCssLinkArbitrary,
        cssContentArbitrary,
        ({ html }, cssContent) => {
          const result = inlineCriticalCss(html, cssContent);

          // (a) Style element with CSS content must be in <head>
          const styleInHead = hasInlinedStyleInHead(result, cssContent);
          // (b) No critical.css link remains
          const linkRemoved = !hasCriticalCssLink(result);

          if (!styleInHead || !linkRemoved) {
            const failures = [];
            if (!styleInHead) failures.push('CSS not inlined in <head>');
            if (!linkRemoved) failures.push('critical.css link still present');

            throw new Error(
              `Round-trip property violated: ${failures.join(', ')}.\n` +
              `Input HTML:\n${html}\n\nOutput HTML:\n${result}`
            );
          }

          return true;
        }
      ),
      fcParams
    );
  });
});

// ─── Property 4: Non-critical CSS deferral ───────────────────────────────────

/* Feature: core-web-vitals-optimisation, Property 4: Non-critical CSS deferral */

// ─── Generators ──────────────────────────────────────────────────────────────

/**
 * Generate a CSS path prefix (absolute, relative, or parent-relative).
 */
const cssPathPrefixArb = fc.constantFrom('css/', '/css/', '../css/');

/**
 * Generate a non-critical CSS filename (main.css or comparison-tables.css).
 */
const nonCriticalCssFileArb = fc.constantFrom('main.css', 'comparison-tables.css');

/**
 * Generate a stylesheet link tag for a non-critical CSS file.
 * Varies attribute ordering: rel before href, or href before rel.
 */
const nonCriticalLinkArb = fc.tuple(
  cssPathPrefixArb,
  nonCriticalCssFileArb,
  fc.boolean() // true = rel first, false = href first
).map(([prefix, file, relFirst]) => {
  const href = `${prefix}${file}`;
  if (relFirst) {
    return `<link rel="stylesheet" href="${href}">`;
  }
  return `<link href="${href}" rel="stylesheet">`;
});

/**
 * Generate additional head elements (meta tags, title, other links).
 */
const miscHeadElementArb = fc.constantFrom(
  '<meta charset="UTF-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
  '<meta name="description" content="Analytics comparison">',
  '<title>Test Page</title>',
  '<link rel="icon" href="/favicon.ico">',
  '<link rel="stylesheet" href="css/critical.css">'
);

/**
 * Generate body content with varied structure.
 */
const bodyContentArb = fc.constantFrom(
  '<h1>Welcome</h1><p>Test content</p>',
  '<section class="hero"><img src="img/hero/banner.jpg" alt="Hero"></section><main><p>Content</p></main>',
  '<div class="container"><article><h2>Title</h2><p>Paragraph</p></article></div>',
  '<header><nav><a href="/">Home</a></nav></header><main><p>Body</p></main>'
);

/**
 * Generate a complete HTML document that references at least one non-critical CSS file.
 */
const htmlDocWithNonCriticalCssArb = fc.tuple(
  fc.array(miscHeadElementArb, { minLength: 1, maxLength: 3 }),
  fc.array(nonCriticalLinkArb, { minLength: 1, maxLength: 2 }),
  bodyContentArb
).map(([headElements, cssLinks, body]) => {
  const headContent = [...headElements, ...cssLinks].join('\n    ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    ${headContent}
</head>
<body>
  ${body}
</body>
</html>`;
});

/**
 * Generate an HTML document that always includes main.css.
 */
const htmlDocWithMainCssArb = fc.tuple(
  fc.array(miscHeadElementArb, { minLength: 1, maxLength: 3 }),
  cssPathPrefixArb,
  fc.boolean(),
  bodyContentArb
).map(([headElements, prefix, relFirst, body]) => {
  const href = `${prefix}main.css`;
  const link = relFirst
    ? `<link rel="stylesheet" href="${href}">`
    : `<link href="${href}" rel="stylesheet">`;
  const headContent = [...headElements, link].join('\n    ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    ${headContent}
</head>
<body>
  ${body}
</body>
</html>`;
});

/**
 * Generate an HTML document that always includes comparison-tables.css.
 */
const htmlDocWithComparisonCssArb = fc.tuple(
  fc.array(miscHeadElementArb, { minLength: 1, maxLength: 3 }),
  cssPathPrefixArb,
  fc.boolean(),
  bodyContentArb
).map(([headElements, prefix, relFirst, body]) => {
  const href = `${prefix}comparison-tables.css`;
  const link = relFirst
    ? `<link rel="stylesheet" href="${href}">`
    : `<link href="${href}" rel="stylesheet">`;
  const headContent = [...headElements, link].join('\n    ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
    ${headContent}
</head>
<body>
  ${body}
</body>
</html>`;
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Extract all non-critical CSS filenames that were originally referenced.
 */
function extractNonCriticalCssRefs(html) {
  const refs = [];
  const regex = /<link[^>]*href="([^"]*(?:main|comparison-tables)\.css)"[^>]*>/gi;
  let match;
  while ((match = regex.exec(html)) !== null) {
    refs.push(match[1]);
  }
  return refs;
}

// ─── Property Tests ──────────────────────────────────────────────────────────

/**
 * Validates: Requirements 2.3
 *
 * For any HTML document referencing main.css or comparison-tables.css via
 * <link rel="stylesheet">, after the deferral transform processes it, those
 * references SHALL be replaced with <link rel="preload" as="style"> elements
 * with an onload handler that swaps to stylesheet, and a <noscript> fallback.
 */
describe('Property 4: Non-critical CSS deferral', () => {
  const seed = Date.now();
  console.log(`fast-check seed (Property 4): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('no <link rel="stylesheet"> for main.css remains after deferral', () => {
    fc.assert(
      fc.property(htmlDocWithMainCssArb, (html) => {
        const result = deferNonCriticalCss(html);

        // No stylesheet link for main.css should remain
        const stylesheetMainRegex = /<link[^>]*rel="stylesheet"[^>]*href="[^"]*main\.css"[^>]*>/i;
        const stylesheetMainRegex2 = /<link[^>]*href="[^"]*main\.css"[^>]*rel="stylesheet"[^>]*>/i;

        // Exclude noscript-wrapped links from the check
        const withoutNoscript = result.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');

        if (stylesheetMainRegex.test(withoutNoscript) || stylesheetMainRegex2.test(withoutNoscript)) {
          throw new Error(
            `Expected no <link rel="stylesheet" href="...main.css"> outside <noscript> after deferral.\n` +
            `Input:\n${html}\n\nOutput:\n${result}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('no <link rel="stylesheet"> for comparison-tables.css remains after deferral', () => {
    fc.assert(
      fc.property(htmlDocWithComparisonCssArb, (html) => {
        const result = deferNonCriticalCss(html);

        // No stylesheet link for comparison-tables.css should remain
        const stylesheetRegex = /<link[^>]*rel="stylesheet"[^>]*href="[^"]*comparison-tables\.css"[^>]*>/i;
        const stylesheetRegex2 = /<link[^>]*href="[^"]*comparison-tables\.css"[^>]*rel="stylesheet"[^>]*>/i;

        // Exclude noscript-wrapped links from the check
        const withoutNoscript = result.replace(/<noscript>[\s\S]*?<\/noscript>/gi, '');

        if (stylesheetRegex.test(withoutNoscript) || stylesheetRegex2.test(withoutNoscript)) {
          throw new Error(
            `Expected no <link rel="stylesheet" href="...comparison-tables.css"> outside <noscript> after deferral.\n` +
            `Input:\n${html}\n\nOutput:\n${result}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('a <link rel="preload" as="style" onload="..."> exists for each non-critical CSS', () => {
    fc.assert(
      fc.property(htmlDocWithNonCriticalCssArb, (html) => {
        const originalRefs = extractNonCriticalCssRefs(html);
        const result = deferNonCriticalCss(html);

        for (const href of originalRefs) {
          // Escape special chars for regex
          const escapedHref = href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

          // Check for preload link with as="style" and onload handler
          const preloadRegex = new RegExp(
            `<link[^>]*rel="preload"[^>]*href="${escapedHref}"[^>]*as="style"[^>]*onload="[^"]*"[^>]*>` +
            `|<link[^>]*rel="preload"[^>]*as="style"[^>]*href="${escapedHref}"[^>]*onload="[^"]*"[^>]*>` +
            `|<link[^>]*href="${escapedHref}"[^>]*rel="preload"[^>]*as="style"[^>]*onload="[^"]*"[^>]*>`,
            'i'
          );

          if (!preloadRegex.test(result)) {
            throw new Error(
              `Expected <link rel="preload" href="${href}" as="style" onload="..."> in output.\n` +
              `Input:\n${html}\n\nOutput:\n${result}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });

  test('a <noscript><link rel="stylesheet" href="..."></noscript> fallback exists for each non-critical CSS', () => {
    fc.assert(
      fc.property(htmlDocWithNonCriticalCssArb, (html) => {
        const originalRefs = extractNonCriticalCssRefs(html);
        const result = deferNonCriticalCss(html);

        for (const href of originalRefs) {
          const escapedHref = href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

          // Check for noscript fallback containing a stylesheet link
          const noscriptRegex = new RegExp(
            `<noscript>\\s*<link[^>]*rel="stylesheet"[^>]*href="${escapedHref}"[^>]*>\\s*<\\/noscript>` +
            `|<noscript>\\s*<link[^>]*href="${escapedHref}"[^>]*rel="stylesheet"[^>]*>\\s*<\\/noscript>`,
            'i'
          );

          if (!noscriptRegex.test(result)) {
            throw new Error(
              `Expected <noscript><link rel="stylesheet" href="${href}"></noscript> fallback in output.\n` +
              `Input:\n${html}\n\nOutput:\n${result}`
            );
          }
        }

        return true;
      }),
      fcParams
    );
  });
});
