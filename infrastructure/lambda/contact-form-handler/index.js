'use strict';

const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');

const ses = new SESClient({ region: process.env.AWS_REGION || 'eu-west-2' });

const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'hello@cortexcart.com';
const DOMAIN_NAME = process.env.DOMAIN_NAME || 'ecommerce-analytics-hub.co.uk';

/**
 * Build a CORS-enabled response object.
 */
function buildResponse(statusCode, body, headers = {}) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': `https://${DOMAIN_NAME}`,
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      ...headers,
    },
    body: JSON.stringify(body),
  };
}

/**
 * Validate an email address format.
 * Checks for exactly one @, non-empty local part, and domain with at least one dot.
 */
function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const parts = email.split('@');
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  if (!local || local.length === 0) return false;
  if (!domain || !domain.includes('.')) return false;
  // Check domain parts are non-empty
  const domainParts = domain.split('.');
  if (domainParts.some((part) => part.length === 0)) return false;
  return true;
}

/**
 * Validate a contact form submission.
 */
function validateContactPayload(body) {
  const errors = [];

  if (!body.name || typeof body.name !== 'string' || body.name.trim().length < 2) {
    errors.push('name (minimum 2 characters)');
  }

  if (!isValidEmail(body.email)) {
    errors.push('a valid email address');
  }

  if (body.gdprConsent !== true) {
    errors.push('GDPR consent');
  }

  return errors;
}

/**
 * Validate an email-capture submission.
 */
function validateEmailCapturePayload(body) {
  const errors = [];

  if (!isValidEmail(body.email)) {
    errors.push('a valid email address');
  }

  if (body.gdprConsent !== true) {
    errors.push('GDPR consent');
  }

  return errors;
}

/**
 * Send contact form data to the CortexCart email address.
 */
async function sendContactEmail(body) {
  const { name, email, company, message, source } = body;

  const emailBody = [
    'New contact form submission from ecommerce-analytics-hub.co.uk',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Company: ${company || 'Not provided'}`,
    `Message: ${message || 'No message'}`,
    `Source page: ${source || 'Unknown'}`,
    '',
    'This visitor has given GDPR consent to be contacted.',
  ].join('\n');

  const params = {
    Source: `noreply@${DOMAIN_NAME}`,
    Destination: {
      ToAddresses: [CONTACT_EMAIL],
    },
    Message: {
      Subject: {
        Data: `New enquiry from ${name} via ecommerce-analytics-hub.co.uk`,
        Charset: 'UTF-8',
      },
      Body: {
        Text: {
          Data: emailBody,
          Charset: 'UTF-8',
        },
      },
    },
  };

  const command = new SendEmailCommand(params);
  await ses.send(command);
}

/**
 * Send a guide download link to the visitor's email.
 */
async function sendEmailCaptureConfirmation(body) {
  const { email, guide, source } = body;

  const guideTitle = guide || 'E-commerce Analytics Comparison Guide';
  const guideLink = `https://${DOMAIN_NAME}/guides/${guide || 'comparison-guide'}.pdf`;

  const emailBody = [
    `Hello,`,
    '',
    `Thank you for your interest in our ${guideTitle}.`,
    '',
    `You can download your guide here:`,
    guideLink,
    '',
    `If you have any questions about choosing the right analytics platform for your UK e-commerce business, feel free to reply to this email.`,
    '',
    `Best regards,`,
    `The E-commerce Analytics Hub Team`,
    `Powered by CortexCart`,
  ].join('\n');

  const params = {
    Source: `noreply@${DOMAIN_NAME}`,
    Destination: {
      ToAddresses: [email],
    },
    Message: {
      Subject: {
        Data: `Your ${guideTitle} is ready to download`,
        Charset: 'UTF-8',
      },
      Body: {
        Text: {
          Data: emailBody,
          Charset: 'UTF-8',
        },
      },
    },
  };

  const command = new SendEmailCommand(params);
  await ses.send(command);
}

/**
 * Lambda handler entry point.
 */
exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return buildResponse(200, {});
  }

  let body;

  try {
    body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
  } catch (err) {
    return buildResponse(400, {
      success: false,
      message: 'Please provide a valid JSON request body.',
    });
  }

  if (!body || typeof body !== 'object') {
    return buildResponse(400, {
      success: false,
      message: 'Please provide a valid JSON request body.',
    });
  }

  const { type } = body;

  try {
    if (type === 'contact') {
      const errors = validateContactPayload(body);

      if (errors.length > 0) {
        // Check if the only issue is email format specifically
        if (errors.length === 1 && errors[0] === 'a valid email address') {
          return buildResponse(400, {
            success: false,
            message: 'Please provide a valid email address.',
          });
        }
        return buildResponse(400, {
          success: false,
          message: `Please provide ${errors.join(', ')}.`,
        });
      }

      await sendContactEmail(body);

      return buildResponse(200, {
        success: true,
        message: 'Thank you for your enquiry. We will be in touch shortly.',
      });
    } else if (type === 'email-capture') {
      const errors = validateEmailCapturePayload(body);

      if (errors.length > 0) {
        if (errors.length === 1 && errors[0] === 'a valid email address') {
          return buildResponse(400, {
            success: false,
            message: 'Please provide a valid email address.',
          });
        }
        return buildResponse(400, {
          success: false,
          message: `Please provide ${errors.join(', ')}.`,
        });
      }

      await sendEmailCaptureConfirmation(body);

      return buildResponse(200, {
        success: true,
        message: 'Thank you! Check your email for the download link.',
      });
    } else {
      return buildResponse(400, {
        success: false,
        message: 'Please provide a valid request type (contact or email-capture).',
      });
    }
  } catch (err) {
    console.error('Lambda handler error:', err);

    // Check for SES throttling / rate limit
    if (err.name === 'Throttling' || err.name === 'TooManyRequestsException' || err.$metadata?.httpStatusCode === 429) {
      return buildResponse(503, {
        success: false,
        message: 'Service temporarily busy. Please try again in a moment.',
      }, { 'Retry-After': '60' });
    }

    return buildResponse(500, {
      success: false,
      message: 'Unable to process your request. Please try again later.',
    });
  }
};
