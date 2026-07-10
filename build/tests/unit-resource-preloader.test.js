/**
 * Unit tests for the Resource Preloader module.
 * Validates Requirement 3.2: Bootstrap CSS preload injection
 */

'use strict';

const { injectResourceHints } = require('../resource-preloader');

describe('injectResourceHints - Bootstrap preload (Requirement 3.2)', () => {
  test('generates a preload tag for Bootstrap CSS from cdn.jsdelivr.net', () => {
    const html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
</head>
<body><p>Hello</p></body>
</html>`;

    const result = injectResourceHints(html);
    expect(result).toContain(
      '<link rel="preload" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" as="style">'
    );
  });

  test('does not generate a Bootstrap preload tag when no Bootstrap reference exists', () => {
    const html = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <link rel="stylesheet" href="/css/main.css">
</head>
<body><p>No Bootstrap here</p></body>
</html>`;

    const result = injectResourceHints(html);
    expect(result).not.toContain('rel="preload"');
  });
});
