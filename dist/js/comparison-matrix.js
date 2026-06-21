/**
 * Comparison Matrix Module
 * Interactive table sorting and responsive scroll behaviour for comparison matrices.
 *
 * Behaviour:
 * - Click-to-sort on table headers with aria-sort attribute
 * - Toggles between ascending/descending on repeat clicks
 * - Updates aria-sort attribute for screen readers
 * - On viewports < 768px, adds "is-scrollable" class to .comparison-table-container
 * - Detects scroll position and toggles is-scrolled-start/middle/end classes
 *
 * Requirements: 12.4, 13.3, 13.5
 */
var ComparisonMatrix = (function () {
  'use strict';

  var BREAKPOINT = 768;

  /**
   * Sort the table body rows by the given column index and direction.
   * @param {HTMLTableElement} table
   * @param {number} columnIndex
   * @param {string} direction - "ascending" or "descending"
   */
  function sort(table, columnIndex, direction) {
    var tbody = table.querySelector('tbody');
    if (!tbody) {
      return;
    }

    var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));

    rows.sort(function (a, b) {
      var cellA = a.cells[columnIndex];
      var cellB = b.cells[columnIndex];

      if (!cellA || !cellB) {
        return 0;
      }

      var textA = (cellA.textContent || '').trim().toLowerCase();
      var textB = (cellB.textContent || '').trim().toLowerCase();

      // Attempt numeric comparison
      var numA = parseFloat(textA.replace(/[^0-9.\-]/g, ''));
      var numB = parseFloat(textB.replace(/[^0-9.\-]/g, ''));

      var comparison;
      if (!isNaN(numA) && !isNaN(numB)) {
        comparison = numA - numB;
      } else {
        comparison = textA.localeCompare(textB);
      }

      return direction === 'descending' ? -comparison : comparison;
    });

    // Re-append rows in sorted order
    for (var i = 0; i < rows.length; i++) {
      tbody.appendChild(rows[i]);
    }
  }

  /**
   * Handle click on a sortable header.
   * @param {HTMLTableElement} table
   * @param {HTMLTableCellElement} th
   */
  function handleHeaderClick(table, th) {
    var currentSort = th.getAttribute('aria-sort');
    var newDirection;

    if (currentSort === 'ascending') {
      newDirection = 'descending';
    } else {
      newDirection = 'ascending';
    }

    // Reset all sortable headers in this table to "none"
    var headers = table.querySelectorAll('th[aria-sort]');
    for (var i = 0; i < headers.length; i++) {
      headers[i].setAttribute('aria-sort', 'none');
    }

    // Set the clicked header to the new direction
    th.setAttribute('aria-sort', newDirection);

    // Determine column index
    var headerRow = th.parentElement;
    var columnIndex = Array.prototype.indexOf.call(headerRow.cells, th);

    // Perform the sort
    sort(table, columnIndex, newDirection);
  }

  /**
   * Attach click and keyboard handlers to sortable headers.
   * @param {HTMLTableElement} table
   */
  function attachSortHandlers(table) {
    var sortableHeaders = table.querySelectorAll('th[aria-sort]');

    for (var i = 0; i < sortableHeaders.length; i++) {
      (function (th) {
        // Make headers focusable for keyboard navigation
        if (!th.hasAttribute('tabindex')) {
          th.setAttribute('tabindex', '0');
        }

        // Set role for accessibility
        th.setAttribute('role', 'columnheader');

        // Click handler
        th.addEventListener('click', function () {
          handleHeaderClick(table, th);
        });

        // Keyboard handler: Enter or Space to trigger sort
        th.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleHeaderClick(table, th);
          }
        });
      })(sortableHeaders[i]);
    }
  }

  /**
   * Update scroll position classes on a container element.
   * @param {HTMLElement} container
   */
  function updateScrollClasses(container) {
    var scrollLeft = container.scrollLeft;
    var scrollWidth = container.scrollWidth;
    var clientWidth = container.clientWidth;
    var maxScroll = scrollWidth - clientWidth;

    // Remove all scroll position classes
    container.classList.remove('is-scrolled-start', 'is-scrolled-middle', 'is-scrolled-end');

    if (maxScroll <= 0) {
      // No scrolling possible
      container.classList.add('is-scrolled-start');
      return;
    }

    if (scrollLeft <= 1) {
      container.classList.add('is-scrolled-start');
    } else if (scrollLeft >= maxScroll - 1) {
      container.classList.add('is-scrolled-end');
    } else {
      container.classList.add('is-scrolled-middle');
    }
  }

  /**
   * Enable responsive scroll behaviour for a table container.
   * On viewports < 768px, add "is-scrollable" and track scroll position.
   * @param {HTMLElement} container
   */
  function enableResponsiveScroll(container) {
    function handleResize() {
      if (window.innerWidth < BREAKPOINT) {
        container.classList.add('is-scrollable');
        updateScrollClasses(container);
      } else {
        container.classList.remove('is-scrollable');
        container.classList.remove('is-scrolled-start', 'is-scrolled-middle', 'is-scrolled-end');
      }
    }

    // Listen for scroll events on the container
    container.addEventListener('scroll', function () {
      if (container.classList.contains('is-scrollable')) {
        updateScrollClasses(container);
      }
    });

    // Handle resize
    window.addEventListener('resize', debounce(handleResize, 150));

    // Initial check
    handleResize();
  }

  /**
   * Simple debounce utility.
   * @param {Function} fn
   * @param {number} delay
   * @returns {Function}
   */
  function debounce(fn, delay) {
    var timer = null;
    return function () {
      var context = this;
      var args = arguments;
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(function () {
        fn.apply(context, args);
      }, delay);
    };
  }

  /**
   * Initialise the comparison matrix module.
   * Finds all .comparison-table elements and attaches sort handlers.
   * Also enables responsive scroll on their containers.
   * @param {string} [tableSelector] - CSS selector for tables. Defaults to '.comparison-table'.
   */
  function init(tableSelector) {
    var selector = tableSelector || '.comparison-table';
    var tables = document.querySelectorAll(selector);

    for (var i = 0; i < tables.length; i++) {
      var table = tables[i];

      // Attach sort handlers to sortable headers
      attachSortHandlers(table);

      // Find the closest .comparison-table-container or table-responsive parent
      var container = table.closest('.comparison-table-container');
      if (!container) {
        container = table.closest('.table-responsive');
      }

      if (container) {
        enableResponsiveScroll(container);
      }
    }
  }

  // Public API
  return {
    init: init,
    sort: function (tableSelector, columnIndex, direction) {
      var table = document.querySelector(tableSelector || '.comparison-table');
      if (table) {
        sort(table, columnIndex, direction);
      }
    },
    enableResponsiveScroll: function (containerSelector) {
      var container = document.querySelector(containerSelector || '.comparison-table-container');
      if (container) {
        enableResponsiveScroll(container);
      }
    }
  };
})();

// Auto-initialise when the DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function () {
    ComparisonMatrix.init();
  });
} else {
  ComparisonMatrix.init();
}
