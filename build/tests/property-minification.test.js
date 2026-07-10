/**
 * Property-Based Tests: Minification
 *
 * Tests for CSS and JS minifier correctness properties.
 */

'use strict';

const fc = require('fast-check');

/* Feature: core-web-vitals-optimisation, Property 8: CSS minification functional equivalence */
/* Feature: core-web-vitals-optimisation, Property 10: Minifier error signalling (JS) */
/* Feature: core-web-vitals-optimisation, Property 10: Minifier error signalling (CSS) */

const { minifyCss } = require('../css-minifier');
const { minifyJs } = require('../js-minifier');

// ─── Generators: Invalid JS ─────────────────────────────────────────────────

/**
 * Generate strings that are guaranteed to be syntactically invalid JavaScript.
 * Each string is pre-verified to NOT be parseable by using patterns that are
 * structurally impossible in JS grammar.
 */
const invalidJsArbitrary = fc.oneof(
  // Unclosed parentheses / brackets / braces — guaranteed parse errors
  fc.constantFrom(
    'function foo( {',
    'var x = (1 + 2;',
    'if (true { console.log("a") }',
    'let arr = [1, 2, 3;',
    'const obj = { a: 1, b:',
    '(((( var',
    'function(',
    'var x = {'
  ),
  // Invalid identifier starts / keyword misuse that terser rejects
  fc.constantFrom(
    'var 123abc = true;',
    'let = 5;',
    'const const = 1;',
    'function() { return }(',
    'var x = @invalid;',
    'let #notprivate = 1;',
    'const x = \\u;',
    'var x = {,};'
  ),
  // Unmatched string literals — always a parse error
  fc.constantFrom(
    'var x = "hello;',
    "var y = 'world;",
    'let z = `template',
    'console.log("unterminated',
    "const s = 'abc",
    'var a = "line1\n',
    "let b = 'test"
  ),
  // Generated patterns: valid keyword + guaranteed-invalid suffix
  fc.tuple(
    fc.constantFrom('function', 'class', 'if', 'while', 'for', 'switch'),
    fc.constantFrom(' @@@', ' <<<', ' >>>', ' #!#', ' \\\\\\', ' {;;}', ' (,)')
  ).map(([keyword, garbage]) => `${keyword}${garbage}`)
);

// ─── Generators: Invalid CSS ─────────────────────────────────────────────────

/**
 * Generator for CSS strings that clean-css will flag as having issues.
 * clean-css is lenient — it treats most syntax problems as warnings.
 * The implementation treats warnings as errors, so we focus on patterns
 * known to produce warnings in clean-css.
 */
const invalidCssArbitrary = fc.oneof(
  // Pattern 1: Empty property values — clean-css warns about these
  fc.record({
    selector: fc.constantFrom('a', 'div', 'h1', 'p', '.cls', '#id', 'span', 'section'),
    property: fc.constantFrom('color', 'margin', 'padding', 'font-size', 'display', 'width', 'height', 'border')
  }).map(({ selector, property }) => `${selector} { ${property}: ; }`),

  // Pattern 2: Multiple empty property values in one rule
  fc.record({
    selector: fc.constantFrom('div', 'span', 'section', '.wrapper', '#main'),
    properties: fc.array(
      fc.constantFrom('color', 'margin', 'padding', 'font-size', 'display'),
      { minLength: 1, maxLength: 4 }
    )
  }).map(({ selector, properties }) => {
    const decls = properties.map(p => `${p}: ;`).join(' ');
    return `${selector} { ${decls} }`;
  }),

  // Pattern 3: Broken @import with unclosed string
  fc.constantFrom(
    '@import url("unclosed',
    "@import url('unclosed",
    '@import "missing-end',
    "@import 'missing-end"
  ),

  // Pattern 4: Unclosed brackets in url()
  fc.record({
    selector: fc.constantFrom('body', 'div', '.bg', '#hero'),
    url: fc.string({ minLength: 1, maxLength: 10 })
  }).map(({ selector, url }) => `${selector} { background: url(${url}; }`),

  // Pattern 5: Broken @media with empty property values
  fc.record({
    property: fc.constantFrom('color', 'margin', 'padding', 'width')
  }).map(({ property }) => `@media screen { .x { ${property}: ; } }`)
);

// ─── Generators: Valid CSS ───────────────────────────────────────────────────

// CSS properties paired with values that won't be transformed by clean-css.
// This avoids colour-name/hex interchange and leading-zero removal issues.
const CSS_PROPERTY_VALUES = {
  'font-size': ['10px', '20px', '1em', '2rem', '14px', '16px'],
  'margin': ['10px', '20px', '1em', '2rem', 'auto'],
  'padding': ['10px', '20px', '1em', '2rem', '5px'],
  'border': ['1px solid #123456', '2px dashed #654321'],
  'display': ['block', 'inline', 'flex', 'grid', 'none'],
  'width': ['10px', '20px', '100%', '50%', 'auto'],
  'height': ['10px', '20px', '100%', '50%', 'auto'],
  'position': ['absolute', 'relative', 'fixed', 'static'],
  'top': ['10px', '20px', '1em', '2rem', '5px'],
  'left': ['10px', '20px', '1em', '2rem', '5px'],
  'right': ['10px', '20px', '1em', '2rem', '5px'],
  'bottom': ['10px', '20px', '1em', '2rem', '5px'],
  'opacity': ['1', '.5', '.8', '.3'],
  'z-index': ['1', '2', '10', '100'],
  'overflow': ['hidden', 'auto', 'scroll', 'visible'],
  'text-align': ['center', 'left', 'right', 'justify'],
  'font-weight': ['400', '700', '100', '300'],
  'line-height': ['1', '1.5', '2', '20px']
};

const CSS_PROP_NAMES = Object.keys(CSS_PROPERTY_VALUES);

// Simple CSS selectors
const CSS_SELECTORS = [
  'body', 'h1', 'h2', 'h3', 'p', 'a', 'span', 'div',
  'ul', 'li', 'nav', 'main', 'section', 'article', 'footer', 'header'
];

// Class-based selectors
const CSS_CLASS_SELECTORS = [
  '.container', '.wrapper', '.content', '.header', '.footer',
  '.nav', '.btn', '.card', '.title', '.text',
  '.active', '.hidden', '.visible', '.primary', '.secondary'
];

// Combined selector arbitrary
const selectorArbitrary = fc.oneof(
  fc.constantFrom(...CSS_SELECTORS),
  fc.constantFrom(...CSS_CLASS_SELECTORS),
  fc.tuple(
    fc.constantFrom(...CSS_SELECTORS),
    fc.constantFrom(...CSS_CLASS_SELECTORS)
  ).map(([el, cls]) => `${el} ${cls}`)
);

// Property-value pair arbitrary — uses paired values to avoid minifier transformations
const propertyValueArbitrary = fc.constantFrom(...CSS_PROP_NAMES).chain(prop => {
  const values = CSS_PROPERTY_VALUES[prop];
  return fc.constantFrom(...values).map(val => `  ${prop}: ${val}`);
});

// Single CSS rule arbitrary (selector + 1-4 declarations)
const cssRuleArbitrary = fc.tuple(
  selectorArbitrary,
  fc.array(propertyValueArbitrary, { minLength: 1, maxLength: 4 })
).map(([selector, properties]) => {
  // Deduplicate properties by name (keep last)
  const seen = new Map();
  for (const prop of properties) {
    const name = prop.split(':')[0].trim();
    seen.set(name, prop);
  }
  const uniqueProps = Array.from(seen.values());
  return `${selector} {\n${uniqueProps.join(';\n')};\n}`;
});

// CSS comment arbitrary
const cssCommentArbitrary = fc.stringOf(
  fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz '.split('')),
  { minLength: 1, maxLength: 20 }
).map(content => `/* ${content} */`);

// Complete CSS stylesheet arbitrary (1-5 rules, optionally with comments)
const cssStylesheetArbitrary = fc.tuple(
  fc.array(cssRuleArbitrary, { minLength: 1, maxLength: 5 }),
  fc.array(cssCommentArbitrary, { minLength: 0, maxLength: 3 })
).map(([rules, comments]) => {
  const parts = [];
  for (let i = 0; i < rules.length; i++) {
    if (i < comments.length) {
      parts.push(comments[i]);
    }
    parts.push(rules[i]);
  }
  return parts.join('\n\n');
});

// ─── CSS Parsing Helpers ─────────────────────────────────────────────────────

/**
 * Simple CSS parser that extracts rules as { selector, properties } objects.
 * Ignores comments and whitespace differences.
 */
function parseCssRules(css) {
  // Remove comments
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');

  const rules = [];
  let depth = 0;
  let currentBlock = '';
  let currentSelector = '';

  for (let i = 0; i < noComments.length; i++) {
    const char = noComments[i];

    if (char === '{') {
      if (depth === 0) {
        currentSelector = currentBlock.trim();
        currentBlock = '';
      } else {
        currentBlock += char;
      }
      depth++;
    } else if (char === '}') {
      depth--;
      if (depth === 0) {
        const properties = parseProperties(currentBlock);
        if (currentSelector && properties.length > 0) {
          rules.push({
            selector: normaliseSelector(currentSelector),
            properties: properties.sort((a, b) => a.name.localeCompare(b.name))
          });
        }
        currentBlock = '';
        currentSelector = '';
      } else {
        currentBlock += char;
      }
    } else {
      currentBlock += char;
    }
  }

  return rules;
}

/**
 * Parse CSS property declarations from a block body.
 */
function parseProperties(block) {
  const declarations = block.split(';').filter(d => d.trim().length > 0);
  return declarations.map(decl => {
    const colonIndex = decl.indexOf(':');
    if (colonIndex === -1) return null;
    const name = decl.slice(0, colonIndex).trim().toLowerCase();
    const value = normaliseCssValue(decl.slice(colonIndex + 1).trim().toLowerCase());
    return { name, value };
  }).filter(Boolean);
}

/**
 * Normalise a CSS value for equivalence comparison.
 * Handles minifier optimisations like:
 * - "0.5" → ".5" (leading zero removal)
 * - "0px" → "0" (unit removal on zero)
 * - "bold" ↔ "700", "normal" ↔ "400" (font-weight equivalences)
 * - colour name ↔ hex (red ↔ #f00, black ↔ #000, etc.)
 */
function normaliseCssValue(value) {
  // Known font-weight equivalences
  const fontWeightMap = {
    'bold': '700',
    'normal': '400'
  };

  // Known colour equivalences (name → canonical hex short form)
  const colourMap = {
    'red': '#f00', '#ff0000': '#f00',
    'green': '#008000',
    'blue': '#00f', '#0000ff': '#00f',
    'black': '#000', '#000000': '#000',
    'white': '#fff', '#ffffff': '#fff',
    'yellow': '#ff0', '#ffff00': '#ff0',
    'cyan': '#0ff', '#00ffff': '#0ff',
    'magenta': '#f0f', '#ff00ff': '#f0f'
  };

  let normalised = value
    // Normalise leading-zero decimals: 0.5 → .5
    .replace(/\b0+(\.\d+)/g, '$1')
    // Normalise unit removal on zero: 0px, 0em, 0rem → 0
    .replace(/\b0(px|em|rem|%|pt|vh|vw)\b/g, '0');

  // Check font-weight equivalences
  if (fontWeightMap[normalised]) {
    normalised = fontWeightMap[normalised];
  }

  // Check colour equivalences
  if (colourMap[normalised]) {
    normalised = colourMap[normalised];
  }

  // Shorten 6-digit hex to 3-digit where possible: #aabbcc → #abc
  normalised = normalised.replace(/#([0-9a-f])\1([0-9a-f])\2([0-9a-f])\3/gi, '#$1$2$3');

  return normalised;
}

/**
 * Normalise a CSS selector by collapsing whitespace.
 */
function normaliseSelector(selector) {
  return selector.replace(/\s+/g, ' ').trim().toLowerCase();
}

/**
 * Compare two parsed CSS rule sets for functional equivalence.
 * Returns true if they contain the same selectors with the same properties.
 */
function areCssRulesEquivalent(rulesA, rulesB) {
  if (rulesA.length !== rulesB.length) return false;

  for (let i = 0; i < rulesA.length; i++) {
    const ruleA = rulesA[i];
    const ruleB = rulesB[i];

    if (ruleA.selector !== ruleB.selector) return false;
    if (ruleA.properties.length !== ruleB.properties.length) return false;

    for (let j = 0; j < ruleA.properties.length; j++) {
      if (ruleA.properties[j].name !== ruleB.properties[j].name) return false;
      if (ruleA.properties[j].value !== ruleB.properties[j].value) return false;
    }
  }

  return true;
}

// ─── Property Tests ──────────────────────────────────────────────────────────

/**
 * Validates: Requirements 5.5
 *
 * For any string that is not syntactically valid JavaScript (when fed to the
 * JS Minifier), the minifier SHALL throw an error with a descriptive message
 * containing the filename.
 */
describe('Property 10: Minifier error signalling (JS)', () => {
  const seed = Date.now();
  console.log(`fast-check seed: ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('Invalid JS input causes minifyJs to throw an error containing the filename', async () => {
    await fc.assert(
      fc.asyncProperty(invalidJsArbitrary, async (invalidJs) => {
        const filename = 'test-file.js';
        let threw = false;
        let caughtError = null;

        try {
          await minifyJs(invalidJs, filename);
        } catch (err) {
          threw = true;
          caughtError = err;
        }

        // The minifier MUST reject syntactically invalid JS
        if (!threw) {
          throw new Error(
            `Expected minifyJs to throw for invalid JS: "${invalidJs}", but it succeeded`
          );
        }

        // The error message MUST contain the filename for diagnostic context
        if (!caughtError.message.includes(filename)) {
          throw new Error(
            `Error message does not contain filename "${filename}". ` +
            `Got: "${caughtError.message}"`
          );
        }
      }),
      fcParams
    );
  });
});

// ─── Property 9: JS minification removes comments ───────────────────────────

/* Feature: core-web-vitals-optimisation, Property 9: JS minification removes comments */

/**
 * Validates: Requirements 5.2
 *
 * For any valid JavaScript input containing single-line or multi-line comments,
 * the output of the JS Minifier SHALL contain no comment tokens while remaining
 * syntactically valid JavaScript.
 */
describe('Property 9: JS minification removes comments', () => {
  const seed = Date.now();
  console.log(`fast-check seed (P9): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  // ─── Property 9 Generators ──────────────────────────────────────────────────

  /**
   * Generate valid variable names (simple identifiers).
   */
  const identifierArb = fc.stringOf(
    fc.constantFrom('a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'x', 'y', 'z'),
    { minLength: 1, maxLength: 4 }
  ).map(s => 'v' + s);

  /**
   * Generate safe single-line comment content.
   */
  const singleLineCommentContentArb = fc.constantFrom(
    'TODO fix this', 'FIXME', 'NOTE important', 'remove me',
    'debug only', 'temporary hack', 'legacy code', 'refactor later',
    'this handles edge case', 'workaround for bug 123'
  );

  /**
   * Generate safe multi-line comment content (no premature close).
   */
  const multiLineCommentContentArb = fc.constantFrom(
    'This is a block comment', 'Author: test', 'Version 1.0',
    'Multi-line documentation', 'TODO: refactor this section',
    'Copyright 2024', 'Licensed under MIT', 'DEPRECATED'
  );

  /**
   * Generate valid JS statements.
   */
  const jsStatementArb = fc.oneof(
    fc.tuple(identifierArb, fc.integer({ min: 0, max: 9999 }))
      .map(([name, val]) => `var ${name} = ${val};`),
    fc.tuple(identifierArb, fc.constantFrom('hello', 'world', 'test', 'foo', 'bar'))
      .map(([name, val]) => `var ${name} = "${val}";`),
    fc.tuple(identifierArb, fc.boolean())
      .map(([name, val]) => `var ${name} = ${val};`),
    fc.tuple(identifierArb, fc.array(fc.integer({ min: 0, max: 99 }), { minLength: 0, maxLength: 3 }))
      .map(([name, arr]) => `var ${name} = [${arr.join(', ')}];`),
    identifierArb.map(name => `function ${name}() { return 1; }`)
  );

  /**
   * Generate valid JavaScript with single-line comments injected.
   */
  const jsWithSingleLineCommentArb = fc.tuple(
    fc.array(jsStatementArb, { minLength: 1, maxLength: 4 }),
    singleLineCommentContentArb,
    fc.nat({ max: 3 })
  ).map(([statements, commentContent, insertIdx]) => {
    const idx = insertIdx % (statements.length + 1);
    const comment = `// ${commentContent}`;
    const parts = [...statements];
    parts.splice(idx, 0, comment);
    return parts.join('\n');
  });

  /**
   * Generate valid JavaScript with multi-line comments injected.
   */
  const jsWithMultiLineCommentArb = fc.tuple(
    fc.array(jsStatementArb, { minLength: 1, maxLength: 4 }),
    multiLineCommentContentArb,
    fc.nat({ max: 3 })
  ).map(([statements, commentContent, insertIdx]) => {
    const idx = insertIdx % (statements.length + 1);
    const comment = `/* ${commentContent} */`;
    const parts = [...statements];
    parts.splice(idx, 0, comment);
    return parts.join('\n');
  });

  /**
   * Generate valid JavaScript with both single-line and multi-line comments.
   */
  const jsWithBothCommentsArb = fc.tuple(
    fc.array(jsStatementArb, { minLength: 2, maxLength: 5 }),
    singleLineCommentContentArb,
    multiLineCommentContentArb
  ).map(([statements, singleContent, multiContent]) => {
    const parts = [...statements];
    parts.splice(1, 0, `// ${singleContent}`);
    parts.splice(parts.length - 1, 0, `/* ${multiContent} */`);
    return parts.join('\n');
  });

  /**
   * Generate JS with inline comments (comment at end of a statement line).
   */
  const jsWithInlineCommentArb = fc.tuple(
    jsStatementArb,
    singleLineCommentContentArb
  ).map(([statement, commentContent]) => {
    return `${statement} // ${commentContent}`;
  });

  // ─── Property 9 Helpers ─────────────────────────────────────────────────────

  /**
   * Check if a string contains JS comment tokens outside of string literals.
   */
  function containsCommentTokens(code) {
    const withoutStrings = code
      .replace(/"(?:[^"\\]|\\.)*"/g, '""')
      .replace(/'(?:[^'\\]|\\.)*'/g, "''")
      .replace(/`(?:[^`\\]|\\.)*`/g, '``');

    return withoutStrings.includes('//') || withoutStrings.includes('/*');
  }

  /**
   * Check if code is syntactically valid JavaScript.
   */
  function isSyntacticallyValid(code) {
    try {
      new Function(code);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ─── Property 9 Tests ───────────────────────────────────────────────────────

  test('Single-line comments are removed after minification', async () => {
    await fc.assert(
      fc.asyncProperty(jsWithSingleLineCommentArb, async (jsCode) => {
        const minified = await minifyJs(jsCode, 'test.js');

        if (containsCommentTokens(minified)) {
          throw new Error(
            `Minified output still contains comment tokens.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        if (!isSyntacticallyValid(minified)) {
          throw new Error(
            `Minified output is not syntactically valid JavaScript.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('Multi-line comments are removed after minification', async () => {
    await fc.assert(
      fc.asyncProperty(jsWithMultiLineCommentArb, async (jsCode) => {
        const minified = await minifyJs(jsCode, 'test.js');

        if (containsCommentTokens(minified)) {
          throw new Error(
            `Minified output still contains comment tokens.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        if (!isSyntacticallyValid(minified)) {
          throw new Error(
            `Minified output is not syntactically valid JavaScript.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('Mixed single-line and multi-line comments are all removed', async () => {
    await fc.assert(
      fc.asyncProperty(jsWithBothCommentsArb, async (jsCode) => {
        const minified = await minifyJs(jsCode, 'test.js');

        if (containsCommentTokens(minified)) {
          throw new Error(
            `Minified output still contains comment tokens.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        if (!isSyntacticallyValid(minified)) {
          throw new Error(
            `Minified output is not syntactically valid JavaScript.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('Inline comments at end of statements are removed', async () => {
    await fc.assert(
      fc.asyncProperty(jsWithInlineCommentArb, async (jsCode) => {
        const minified = await minifyJs(jsCode, 'test.js');

        if (containsCommentTokens(minified)) {
          throw new Error(
            `Minified output still contains comment tokens.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        if (!isSyntacticallyValid(minified)) {
          throw new Error(
            `Minified output is not syntactically valid JavaScript.\n` +
            `Input:\n${jsCode}\n\nOutput:\n${minified}`
          );
        }

        return true;
      }),
      fcParams
    );
  });
});

/**
 * Validates: Requirements 5.5
 *
 * For any string that is not syntactically valid CSS (when fed to the CSS Minifier),
 * the minifier SHALL throw an error with a descriptive message containing the filename.
 */
describe('Property 10: Minifier error signalling (CSS)', () => {
  const seed = Date.now();
  console.log(`fast-check seed (CSS): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('Invalid CSS input causes minifyCss to throw an error containing the filename', () => {
    fc.assert(
      fc.property(invalidCssArbitrary, (invalidCss) => {
        const filename = 'test-file.css';

        expect(() => {
          minifyCss(invalidCss, filename);
        }).toThrow();

        // Verify the error message contains the filename
        try {
          minifyCss(invalidCss, filename);
        } catch (err) {
          expect(err.message).toContain(filename);
        }
      }),
      fcParams
    );
  });

  test('Error message includes any provided filename', () => {
    fc.assert(
      fc.property(
        invalidCssArbitrary,
        fc.string({ minLength: 1, maxLength: 30 }).map(s => s.replace(/[^\w.-]/g, '_') + '.css'),
        (invalidCss, filename) => {
          expect(() => {
            minifyCss(invalidCss, filename);
          }).toThrow();

          try {
            minifyCss(invalidCss, filename);
          } catch (err) {
            expect(err.message).toContain(filename);
          }
        }
      ),
      fcParams
    );
  });
});

/**
 * Validates: Requirements 5.1, 5.3
 *
 * For any valid CSS input, the output of the CSS Minifier SHALL parse to an
 * equivalent set of rules, selectors, and property-value pairs as the original
 * input (ignoring comments and whitespace differences).
 */
describe('Property 8: CSS minification functional equivalence', () => {
  const seed = Date.now();
  console.log(`fast-check seed (Property 8): ${seed}`);

  const fcParams = { numRuns: 100, seed };

  test('minified CSS is functionally equivalent to the original input', () => {
    fc.assert(
      fc.property(cssStylesheetArbitrary, (css) => {
        const minified = minifyCss(css, 'test.css');

        const originalRules = parseCssRules(css);
        const minifiedRules = parseCssRules(minified);

        if (!areCssRulesEquivalent(originalRules, minifiedRules)) {
          throw new Error(
            `Minified CSS is not functionally equivalent.\n` +
            `Original CSS:\n${css}\n\n` +
            `Minified CSS:\n${minified}\n\n` +
            `Original rules: ${JSON.stringify(originalRules, null, 2)}\n\n` +
            `Minified rules: ${JSON.stringify(minifiedRules, null, 2)}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('minified CSS output is shorter or equal in length to the input', () => {
    fc.assert(
      fc.property(cssStylesheetArbitrary, (css) => {
        const minified = minifyCss(css, 'test.css');

        if (minified.length > css.length) {
          throw new Error(
            `Minified CSS is longer than original.\n` +
            `Original (${css.length} chars): ${css}\n` +
            `Minified (${minified.length} chars): ${minified}`
          );
        }

        return true;
      }),
      fcParams
    );
  });

  test('minified CSS contains no comments', () => {
    fc.assert(
      fc.property(cssStylesheetArbitrary, (css) => {
        const minified = minifyCss(css, 'test.css');

        if (minified.includes('/*') || minified.includes('*/')) {
          throw new Error(
            `Minified CSS still contains comments.\n` +
            `Original: ${css}\n` +
            `Minified: ${minified}`
          );
        }

        return true;
      }),
      fcParams
    );
  });
});
