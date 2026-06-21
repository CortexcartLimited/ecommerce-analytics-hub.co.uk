/**
 * Contact Form Module
 * Handles client-side validation and AJAX submission of the contact form.
 * Requirements: 8.2, 8.4, 8.5, 9.2
 */
var ContactForm = (function () {
    'use strict';

    var API_ENDPOINT = 'https://YOUR-API-ID.execute-api.eu-west-2.amazonaws.com/prod/contact';

    var form = null;
    var formStatus = null;
    var fields = {};

    /**
     * Validate an email address format.
     * Checks for exactly one @, non-empty local part, and domain with at least one dot.
     */
    function isValidEmail(email) {
        if (!email || typeof email !== 'string') return false;
        var parts = email.split('@');
        if (parts.length !== 2) return false;
        var local = parts[0];
        var domain = parts[1];
        if (!local || local.length === 0) return false;
        if (!domain || domain.length === 0) return false;
        if (domain.indexOf('.') === -1) return false;
        // Basic regex for additional sanity checking
        var emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    /**
     * Validate all form fields.
     * Returns { valid: boolean, errors: [{ field: string, message: string }] }
     */
    function validate() {
        var errors = [];

        // Name: required, min 2 chars
        var name = fields.name ? fields.name.value.trim() : '';
        if (!name || name.length < 2) {
            errors.push({ field: 'contactName', message: 'Please enter your full name (at least 2 characters).' });
        }

        // Email: required, valid format
        var email = fields.email ? fields.email.value.trim() : '';
        if (!email || !isValidEmail(email)) {
            errors.push({ field: 'contactEmail', message: 'Please enter a valid email address.' });
        }

        // GDPR Consent: required checkbox
        var consent = fields.gdprConsent ? fields.gdprConsent.checked : false;
        if (!consent) {
            errors.push({ field: 'gdprConsent', message: 'You must consent to data processing to submit this form.' });
        }

        return {
            valid: errors.length === 0,
            errors: errors
        };
    }

    /**
     * Apply Bootstrap validation classes based on validation result.
     */
    function applyValidationUI(validationResult) {
        // Clear all previous validation states
        clearValidationUI();

        if (validationResult.valid) {
            // Mark all required fields as valid
            if (fields.name) fields.name.classList.add('is-valid');
            if (fields.email) fields.email.classList.add('is-valid');
            if (fields.gdprConsent) fields.gdprConsent.classList.add('is-valid');
        } else {
            // Mark invalid fields
            var invalidFields = {};
            validationResult.errors.forEach(function (error) {
                invalidFields[error.field] = true;
                var el = document.getElementById(error.field);
                if (el) {
                    el.classList.add('is-invalid');
                }
            });

            // Mark fields not in error as valid (for required fields only)
            if (!invalidFields.contactName && fields.name && fields.name.value.trim().length >= 2) {
                fields.name.classList.add('is-valid');
            }
            if (!invalidFields.contactEmail && fields.email && fields.email.value.trim()) {
                fields.email.classList.add('is-valid');
            }
            if (!invalidFields.gdprConsent && fields.gdprConsent && fields.gdprConsent.checked) {
                fields.gdprConsent.classList.add('is-valid');
            }
        }

        // Add was-validated to form
        form.classList.add('was-validated');
    }

    /**
     * Clear all Bootstrap validation classes from form fields.
     */
    function clearValidationUI() {
        var inputs = form.querySelectorAll('.is-valid, .is-invalid');
        for (var i = 0; i < inputs.length; i++) {
            inputs[i].classList.remove('is-valid', 'is-invalid');
        }
        form.classList.remove('was-validated');
    }

    /**
     * Display a status message in the #formStatus element.
     */
    function showStatus(message, type) {
        if (!formStatus) return;
        var alertClass = type === 'success' ? 'alert-success' : 'alert-danger';
        formStatus.innerHTML = '<div class="alert ' + alertClass + '" role="alert">' + message + '</div>';
    }

    /**
     * Clear the form status message.
     */
    function clearStatus() {
        if (formStatus) {
            formStatus.innerHTML = '';
        }
    }

    /**
     * Submit the form data via POST to the API endpoint.
     * Returns a Promise-like structure using XMLHttpRequest for broad compatibility.
     */
    function submit() {
        var payload = {
            name: fields.name ? fields.name.value.trim() : '',
            email: fields.email ? fields.email.value.trim() : '',
            company: fields.company ? fields.company.value.trim() : '',
            message: fields.message ? fields.message.value.trim() : '',
            gdprConsent: true,
            type: 'contact',
            source: window.location.pathname
        };

        return new Promise(function (resolve, reject) {
            var xhr = new XMLHttpRequest();
            xhr.open('POST', API_ENDPOINT, true);
            xhr.setRequestHeader('Content-Type', 'application/json');
            xhr.timeout = 3000; // 3 second timeout

            xhr.onload = function () {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        var response = JSON.parse(xhr.responseText);
                        resolve({ success: true, message: response.message || 'Thank you! Your consultation request has been submitted successfully. We will be in touch within 1 working day.' });
                    } catch (e) {
                        resolve({ success: true, message: 'Thank you! Your consultation request has been submitted successfully. We will be in touch within 1 working day.' });
                    }
                } else if (xhr.status >= 400 && xhr.status < 500) {
                    try {
                        var errorResponse = JSON.parse(xhr.responseText);
                        reject({ success: false, message: errorResponse.message || 'Please check your form details and try again.' });
                    } catch (e) {
                        reject({ success: false, message: 'Please check your form details and try again.' });
                    }
                } else {
                    reject({ success: false, message: 'Something went wrong on our end. Please try again in a moment.' });
                }
            };

            xhr.onerror = function () {
                reject({ success: false, message: 'Unable to submit form. Please try again or email us directly.' });
            };

            xhr.ontimeout = function () {
                reject({ success: false, message: 'The request timed out. Please check your connection and try again.' });
            };

            xhr.send(JSON.stringify(payload));
        });
    }

    /**
     * Handle real-time validation on blur for a given field.
     */
    function validateFieldOnBlur(fieldId) {
        var el = document.getElementById(fieldId);
        if (!el) return;

        el.addEventListener('blur', function () {
            // Remove existing classes
            el.classList.remove('is-valid', 'is-invalid');

            if (fieldId === 'contactName') {
                var val = el.value.trim();
                if (val.length === 0) {
                    // Don't show invalid state for untouched empty fields unless form was submitted
                    if (form.classList.contains('was-validated')) {
                        el.classList.add('is-invalid');
                    }
                } else if (val.length < 2) {
                    el.classList.add('is-invalid');
                } else {
                    el.classList.add('is-valid');
                }
            } else if (fieldId === 'contactEmail') {
                var emailVal = el.value.trim();
                if (emailVal.length === 0) {
                    if (form.classList.contains('was-validated')) {
                        el.classList.add('is-invalid');
                    }
                } else if (!isValidEmail(emailVal)) {
                    el.classList.add('is-invalid');
                } else {
                    el.classList.add('is-valid');
                }
            }
        });
    }

    /**
     * Handle real-time validation on change for the GDPR consent checkbox.
     */
    function validateConsentOnChange() {
        var el = fields.gdprConsent;
        if (!el) return;

        el.addEventListener('change', function () {
            el.classList.remove('is-valid', 'is-invalid');
            if (el.checked) {
                el.classList.add('is-valid');
            } else if (form.classList.contains('was-validated')) {
                el.classList.add('is-invalid');
            }
        });
    }

    /**
     * Handle form submission.
     */
    function handleSubmit(event) {
        event.preventDefault();
        clearStatus();

        var validationResult = validate();
        applyValidationUI(validationResult);

        if (!validationResult.valid) {
            // Focus first invalid field for accessibility
            var firstError = validationResult.errors[0];
            if (firstError) {
                var firstInvalidEl = document.getElementById(firstError.field);
                if (firstInvalidEl && firstInvalidEl.focus) {
                    firstInvalidEl.focus();
                }
            }
            return;
        }

        // Disable submit button during request
        var submitBtn = form.querySelector('button[type="submit"]');
        var originalText = submitBtn ? submitBtn.textContent : '';
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';
        }

        submit()
            .then(function (result) {
                showStatus(result.message, 'success');
                form.reset();
                clearValidationUI();

                // Fire GA4 conversion event
                if (typeof Analytics !== 'undefined' && Analytics.trackConversion) {
                    Analytics.trackConversion('generate_lead', { source: 'contact_form' });
                }
            })
            .catch(function (error) {
                showStatus(error.message, 'error');
                // Retain form data — do not reset
                // Mark fields as invalid if API returned validation errors
                applyValidationUI(validate());
            })
            .finally(function () {
                // Re-enable submit button
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = originalText;
                }
            });
    }

    /**
     * Initialise the contact form module.
     * Attaches submit listener and real-time validation on blur.
     */
    function init(formSelector, apiEndpoint) {
        form = document.querySelector(formSelector || '#contactForm');
        if (!form) return;

        if (apiEndpoint) {
            API_ENDPOINT = apiEndpoint;
        }

        formStatus = document.getElementById('formStatus');

        // Cache field references
        fields.name = document.getElementById('contactName');
        fields.email = document.getElementById('contactEmail');
        fields.company = document.getElementById('contactCompany');
        fields.message = document.getElementById('contactMessage');
        fields.gdprConsent = document.getElementById('gdprConsent');

        // Attach submit handler
        form.addEventListener('submit', handleSubmit);

        // Attach real-time validation on blur
        validateFieldOnBlur('contactName');
        validateFieldOnBlur('contactEmail');
        validateConsentOnChange();
    }

    // Public API
    return {
        init: init,
        validate: validate,
        submit: submit
    };

})();

// Auto-initialise when DOM is ready
document.addEventListener('DOMContentLoaded', function () {
    ContactForm.init('#contactForm');
});
