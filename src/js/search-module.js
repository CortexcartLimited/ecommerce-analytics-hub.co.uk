/**
 * Search Module
 * Client-side filtering of analytics platforms by features and budget.
 * Loads data/platforms.json on init. Filters by selected features (AND logic)
 * and budget range. Debounces input to 300ms. Fires search_performed GA4 event.
 *
 * Requirements: 5.4
 */
var SearchModule = (function () {
  'use strict';

  var _container = null;
  var _resultsContainer = null;
  var _platforms = [];
  var _currentResults = [];
  var _dataUrl = '';
  var _debounceTimer = null;
  var _initialised = false;

  /**
   * Initialise the search module.
   * Loads platform data from the given URL and binds UI event listeners.
   * @param {string} containerSelector - CSS selector for the search module container (e.g. '#searchModule')
   * @param {string} dataUrl - URL to the platforms JSON data file
   */
  function init(containerSelector, dataUrl) {
    _container = document.querySelector(containerSelector);
    if (!_container) {
      return;
    }

    _dataUrl = dataUrl || 'data/platforms.json';
    _resultsContainer = _container.querySelector('#searchResults') || document.getElementById('searchResults');

    _loadData();
    _bindEvents();
    _initialised = true;
  }

  /**
   * Programmatically trigger a filter with optional parameters.
   * If no arguments, reads current UI state (checkboxes + sliders).
   * @param {Object} [options] - Optional filter parameters
   * @param {string[]} [options.features] - Feature IDs to filter by
   * @param {Object} [options.budgetRange] - Budget range object
   * @param {number} [options.budgetRange.min] - Minimum budget
   * @param {number} [options.budgetRange.max] - Maximum budget
   */
  function filter(options) {
    if (!_initialised || _platforms.length === 0) {
      return;
    }

    var features;
    var budgetRange;

    if (options && typeof options === 'object') {
      features = options.features || [];
      budgetRange = options.budgetRange || _getBudgetRangeFromUI();
    } else {
      features = _getSelectedFeatures();
      budgetRange = _getBudgetRangeFromUI();
    }

    _currentResults = _filterPlatforms(features, budgetRange);
    _renderResults(_currentResults, features, budgetRange);
  }

  /**
   * Reset the search module to its initial state.
   * Clears all checkboxes, resets budget sliders, and clears results.
   */
  function reset() {
    if (!_container) {
      return;
    }

    // Uncheck all feature checkboxes
    var checkboxes = _container.querySelectorAll('input[data-feature]');
    for (var i = 0; i < checkboxes.length; i++) {
      checkboxes[i].checked = false;
    }

    // Reset budget sliders to their min/max defaults
    var budgetMin = _container.querySelector('#budgetMin') || document.getElementById('budgetMin');
    var budgetMax = _container.querySelector('#budgetMax') || document.getElementById('budgetMax');

    if (budgetMin) {
      budgetMin.value = budgetMin.min || 0;
    }
    if (budgetMax) {
      budgetMax.value = budgetMax.max || 50000;
    }

    _currentResults = [];
    _renderDefaultMessage();
  }

  /**
   * Get the current filtered results.
   * @returns {Object[]} Array of platform objects matching the current filter
   */
  function getResults() {
    return _currentResults.slice();
  }

  // --- Private helpers ---

  /**
   * Fetch platform data from the JSON file.
   */
  function _loadData() {
    fetch(_dataUrl)
      .then(function (response) {
        if (!response.ok) {
          throw new Error('HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        _platforms = data.platforms || [];
        _renderDefaultMessage();
      })
      .catch(function (error) {
        console.error('SearchModule: Failed to load platform data', error);
        _renderError();
      });
  }

  /**
   * Bind change and input events on checkboxes and range sliders.
   */
  function _bindEvents() {
    if (!_container) {
      return;
    }

    // Feature checkboxes
    var checkboxes = _container.querySelectorAll('input[data-feature]');
    for (var i = 0; i < checkboxes.length; i++) {
      checkboxes[i].addEventListener('change', _onInputChange);
    }

    // Budget range sliders
    var budgetMin = _container.querySelector('#budgetMin') || document.getElementById('budgetMin');
    var budgetMax = _container.querySelector('#budgetMax') || document.getElementById('budgetMax');

    if (budgetMin) {
      budgetMin.addEventListener('input', _onInputChange);
    }
    if (budgetMax) {
      budgetMax.addEventListener('input', _onInputChange);
    }
  }

  /**
   * Debounced input handler — waits 300ms before filtering.
   */
  function _onInputChange() {
    if (_debounceTimer) {
      clearTimeout(_debounceTimer);
    }

    _debounceTimer = setTimeout(function () {
      _debounceTimer = null;
      filter();
    }, 300);
  }

  /**
   * Get selected features from checkbox inputs.
   * @returns {string[]} Array of feature IDs
   */
  function _getSelectedFeatures() {
    var features = [];
    if (!_container) {
      return features;
    }

    var checkboxes = _container.querySelectorAll('input[data-feature]:checked');
    for (var i = 0; i < checkboxes.length; i++) {
      features.push(checkboxes[i].getAttribute('data-feature'));
    }

    return features;
  }

  /**
   * Get budget range from range slider inputs.
   * @returns {{ min: number, max: number }}
   */
  function _getBudgetRangeFromUI() {
    var budgetMin = _container
      ? _container.querySelector('#budgetMin') || document.getElementById('budgetMin')
      : document.getElementById('budgetMin');
    var budgetMax = _container
      ? _container.querySelector('#budgetMax') || document.getElementById('budgetMax')
      : document.getElementById('budgetMax');

    var min = budgetMin ? parseFloat(budgetMin.value) || 0 : 0;
    var max = budgetMax ? parseFloat(budgetMax.value) || 50000 : 50000;

    return { min: min, max: max };
  }

  /**
   * Filter platforms matching ALL selected features AND within budget range.
   * Budget check: cheapest plan monthlyPrice must be >= min and <= max.
   * @param {string[]} features - Required features (AND logic)
   * @param {{ min: number, max: number }} budgetRange - Budget range
   * @returns {Object[]} Filtered platforms
   */
  function _filterPlatforms(features, budgetRange) {
    return _platforms.filter(function (platform) {
      // Feature AND logic: platform must have ALL selected features
      if (features.length > 0) {
        for (var i = 0; i < features.length; i++) {
          if (platform.features.indexOf(features[i]) === -1) {
            return false;
          }
        }
      }

      // Budget range: cheapest plan monthlyPrice within range
      var cheapestPrice = _getCheapestPrice(platform);
      if (cheapestPrice < budgetRange.min || cheapestPrice > budgetRange.max) {
        return false;
      }

      return true;
    });
  }

  /**
   * Get the cheapest monthly price for a platform.
   * @param {Object} platform - Platform object
   * @returns {number} Cheapest monthly price
   */
  function _getCheapestPrice(platform) {
    if (!platform.pricing || !platform.pricing.plans || platform.pricing.plans.length === 0) {
      return 0;
    }

    var cheapest = platform.pricing.plans[0].monthlyPrice;
    for (var i = 1; i < platform.pricing.plans.length; i++) {
      if (platform.pricing.plans[i].monthlyPrice < cheapest) {
        cheapest = platform.pricing.plans[i].monthlyPrice;
      }
    }

    return cheapest;
  }

  /**
   * Render filtered results as platform cards into #searchResults.
   * Also fires the search_performed GA4 event.
   * @param {Object[]} results - Filtered platforms
   * @param {string[]} features - Selected features
   * @param {{ min: number, max: number }} budgetRange - Budget range
   */
  function _renderResults(results, features, budgetRange) {
    if (!_resultsContainer) {
      return;
    }

    // If no features selected and default budget, show prompt message
    if (features.length === 0) {
      _renderDefaultMessage();
      return;
    }

    // Fire analytics event
    _trackSearch(features, budgetRange, results.length);

    if (results.length === 0) {
      _resultsContainer.innerHTML =
        '<div class="alert alert-info" role="status">' +
        '<p>No platforms match your selected criteria. Try adjusting your filters.</p>' +
        '</div>';
      return;
    }

    var html = '<div class="row g-3" role="list" aria-label="Search results">';

    for (var i = 0; i < results.length; i++) {
      html += _buildPlatformCard(results[i]);
    }

    html += '</div>';
    _resultsContainer.innerHTML = html;
  }

  /**
   * Build HTML for a single platform card.
   * @param {Object} platform - Platform object
   * @returns {string} HTML string
   */
  function _buildPlatformCard(platform) {
    var cheapestPrice = _getCheapestPrice(platform);
    var priceLabel = cheapestPrice === 0 ? 'Free' : '£' + cheapestPrice + '/mo';
    var comparisonUrl = '/' + platform.slug + '/';
    var ratingStars = _buildRatingStars(platform.rating);

    return (
      '<div class="col-md-6 col-lg-4" role="listitem">' +
      '<div class="card h-100 shadow-sm">' +
      '<div class="card-body">' +
      '<h3 class="card-title h5">' + _escapeHtml(platform.name) + '</h3>' +
      '<p class="card-text text-muted mb-1">' + _escapeHtml(platform.category) + '</p>' +
      '<p class="card-text fw-bold text-primary mb-1">From ' + priceLabel + '</p>' +
      '<p class="card-text mb-2">' + ratingStars + ' ' + platform.rating + '/5</p>' +
      '<a href="' + comparisonUrl + '" class="btn btn-outline-primary btn-sm">View Comparison</a>' +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  /**
   * Build a visual star rating string.
   * @param {number} rating - Rating value (0-5)
   * @returns {string} Star characters
   */
  function _buildRatingStars(rating) {
    var full = Math.floor(rating);
    var half = rating % 1 >= 0.5 ? 1 : 0;
    var empty = 5 - full - half;
    var stars = '';

    for (var i = 0; i < full; i++) {
      stars += '&#9733;';
    }
    if (half) {
      stars += '&#9734;';
    }
    for (var j = 0; j < empty; j++) {
      stars += '&#9734;';
    }

    return '<span aria-label="Rating: ' + rating + ' out of 5 stars">' + stars + '</span>';
  }

  /**
   * Render the default "Select features above" message.
   */
  function _renderDefaultMessage() {
    if (!_resultsContainer) {
      return;
    }

    _resultsContainer.innerHTML =
      '<div class="text-muted text-center py-4" role="status">' +
      '<p>Select features above to find matching analytics platforms.</p>' +
      '</div>';
  }

  /**
   * Render an error message when data fails to load.
   */
  function _renderError() {
    if (!_resultsContainer) {
      return;
    }

    _resultsContainer.innerHTML =
      '<div class="alert alert-warning" role="alert">' +
      '<p>Search is temporarily unavailable. Please try again later.</p>' +
      '</div>';
  }

  /**
   * Fire the search_performed GA4 event via Analytics module.
   * @param {string[]} features - Selected features
   * @param {{ min: number, max: number }} budgetRange - Budget range
   * @param {number} resultsCount - Number of results found
   */
  function _trackSearch(features, budgetRange, resultsCount) {
    if (typeof window.Analytics !== 'undefined' && typeof window.Analytics.trackEvent === 'function') {
      window.Analytics.trackEvent('search_performed', {
        features: features,
        budget_range: budgetRange.min + '-' + budgetRange.max,
        results_count: resultsCount
      });
    }
  }

  /**
   * Escape HTML special characters to prevent XSS.
   * @param {string} str - Input string
   * @returns {string} Escaped string
   */
  function _escapeHtml(str) {
    if (!str) {
      return '';
    }
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Public API
  return {
    init: init,
    filter: filter,
    reset: reset,
    getResults: getResults
  };
})();

// Auto-init on DOMContentLoaded
document.addEventListener('DOMContentLoaded', function () {
  SearchModule.init('#searchModule', 'data/platforms.json');
});
