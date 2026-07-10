/**
 * Resource Preloader Module
 *
 * Injects preconnect, preload, and dns-prefetch resource hints into HTML <head>.
 * Ensures hints are placed before stylesheet and script references for optimal
 * browser prioritisation.
 *
 * @module build/resource-preloader
 * @see Requirements 3.1, 3.2, 3.3, 3.4
 */

'use strict';

/**
 * Extract all unique third-party origins from href and src attributes in the HTML.
 * A third-party origin is any absolute https:// URL with a different host.
 * @param {string} html - HTML content
 * @returns {string[]} Array of unique third-party origin URLs (e.g., "https://cdn.jsdelivr.net")
 */
function extractThirdPartyOrigins(html) {
  const urlRegex = /(?:href|src)\s*=\s*["'](https:\/\/[^"'\s/]+)/gi;
  const origins = new Set();
  let match;

  while ((match = urlRegex.exec(html)) !== null) {
    origins.add(match[1]);
  }

  return Array.from(origins);
}

/**
 * Find the Bootstrap CSS bundle URL referenced in the HTML.
 * Looks for a link to a Bootstrap CSS file on cdn.jsdelivr.net.
 * @param {string} html - HTML content
 * @returns {string|null} Full URL of the Bootstrap CSS bundle, or null if not found
 */
function findBootstrapCssUrl(html) {
  const bootstrapRegex = /href\s*=\s*["'](https:\/\/cdn\.jsdelivr\.net\/[^"']*bootstrap[^"']*\.css[^"']*)["']/i;
  const match = html.match(bootstrapRegex);
  return match ? match[1] : null;
}

/**
 * Inject resource hints into HTML.
 * @param {string} html - HTML content
 * @returns {string} HTML with resource hints injected
 */
function injectResourceHints(html) {
  // Extract the <head> section
  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  if (!headMatch) {
    return html;
  }

  const headContent = headMatch[1];

  // Build resource hint tags
  const hints = [];

  // Requirement 3.1: Preconnect for cdn.jsdelivr.net
  hints.push('<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>');

  // Requirement 3.2: Preload the Bootstrap CSS bundle
  const bootstrapUrl = findBootstrapCssUrl(html);
  if (bootstrapUrl) {
    hints.push(`<link rel="preload" href="${bootstrapUrl}" as="style">`);
  }

  // Requirement 3.3: DNS-prefetch for all third-party origins
  const origins = extractThirdPartyOrigins(html);
  for (const origin of origins) {
    hints.push(`<link rel="dns-prefetch" href="${origin}">`);
  }

  // Requirement 3.4: Place all hints before any <link rel="stylesheet"> or <script> tags in <head>
  // Find the first stylesheet link (handles rel="stylesheet" in any position) or script tag
  const firstStylesheetRegex = /<link\s[^>]*rel\s*=\s*["']stylesheet["'][^>]*>/i;
  const firstLinkHrefStylesheet = /<link\s[^>]*href\s*=\s*["'][^"']*["'][^>]*rel\s*=\s*["']stylesheet["'][^>]*>/i;
  const firstScriptRegex = /<script[\s>]/i;

  // Find all candidate positions
  const stylesheetMatch = headContent.match(firstStylesheetRegex);
  const linkHrefMatch = headContent.match(firstLinkHrefStylesheet);
  const scriptMatch = headContent.match(firstScriptRegex);

  // Pick the earliest match
  let insertionIndex = -1;

  const candidates = [];
  if (stylesheetMatch) {
    candidates.push({ index: headContent.indexOf(stylesheetMatch[0]), str: stylesheetMatch[0] });
  }
  if (linkHrefMatch) {
    candidates.push({ index: headContent.indexOf(linkHrefMatch[0]), str: linkHrefMatch[0] });
  }
  if (scriptMatch) {
    candidates.push({ index: headContent.indexOf(scriptMatch[0]), str: scriptMatch[0] });
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => a.index - b.index);
    insertionIndex = candidates[0].index;
  }

  let newHeadContent;
  if (insertionIndex >= 0) {
    // Insert hints before the first stylesheet or script reference
    const before = headContent.slice(0, insertionIndex);
    const after = headContent.slice(insertionIndex);

    // Detect indentation by looking at what's on the line containing the insertion point
    const lastNewline = before.lastIndexOf('\n');
    const linePrefix = lastNewline >= 0 ? before.slice(lastNewline + 1) : '';
    // If the line prefix is all whitespace, that's the indent for this line
    const indent = /^\s*$/.test(linePrefix) ? linePrefix : '    ';

    // Build hints block. The `before` already ends with whitespace (the indent),
    // so the first hint replaces that existing indent position.
    // We trim trailing whitespace from `before` (the line's indent), then add our hints
    // each on their own properly indented line, ending with the indent for the original tag.
    const trimmedBefore = before.slice(0, lastNewline >= 0 ? lastNewline + 1 : before.length);
    const hintsBlock = hints.map(h => `${indent}${h}`).join('\n') + '\n';
    newHeadContent = trimmedBefore + hintsBlock + indent + after;
  } else {
    // No stylesheet or script in head — append before </head>
    const indent = '    ';
    const hintsBlock = '\n' + hints.map(h => `${indent}${h}`).join('\n') + '\n';
    newHeadContent = headContent + hintsBlock;
  }

  // Replace the original head content with the modified one.
  // Use the head opening/closing tags as anchors for precise replacement.
  const headOpenTag = html.match(/<head[^>]*>/i)[0];
  const headOpenIndex = html.indexOf(headOpenTag);
  const innerStart = headOpenIndex + headOpenTag.length;
  const innerEnd = innerStart + headContent.length;
  return html.slice(0, innerStart) + newHeadContent + html.slice(innerEnd);
}

module.exports = { injectResourceHints };
