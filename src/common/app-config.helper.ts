import { IAppConfigs } from './constants';
import { validateAndSanitizeUrl } from './helpers';
import logger from './logger';

export const fetchAppConfigs = async () => {
  try {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';
    const fetchUrl = `${basePath}/api/config`;
    // Validate the URL to prevent SSRF
    const validatedUrl = validateAndSanitizeUrl(fetchUrl, true); // Allow internal URLs for config
    const response = await fetch(validatedUrl);
    const data: IAppConfigs = await response.json();
    // Sanitize sensitive data before returning
    const sanitizedData = sanitizeAppConfigs(data);

    return sanitizedData;
  } catch (error) {
    logger.error(error);
    return {};
  }
};

// Sanitize sensitive configuration data
const sanitizeAppConfigs = (config: IAppConfigs): IAppConfigs => {
  // Start with default configs to ensure all required properties exist
  const sanitized = { ...config };

  // Remove or mask sensitive payment gateway information
  if (sanitized.paymentGateway?.stripe?.stripePublicKey) {
    // Only keep the public key if it's actually a public key (starts with pk_)
    if (!sanitized.paymentGateway.stripe.stripePublicKey.startsWith('pk_')) {
      sanitized.paymentGateway.stripe.stripePublicKey = '';
    }
  }

  // Remove internal server URLs that might leak infrastructure information
  const sensitiveKeys = [
    'internalApiUrl', 'adminApiUrl', 'databaseUrl', 'redisUrl',
    'elasticsearchUrl', 'internalServiceUrl', 'secretKey', 'privateKey'
  ];

  sensitiveKeys.forEach(key => {
    if ((sanitized as any)[key]) {
      (sanitized as any)[key] = '';
    }
  });

  // Remove any internal URLs or sensitive paths
  if (sanitized.termsAndConditionsUrl) {
    try {
      sanitized.termsAndConditionsUrl = validateAndSanitizeUrl(sanitized.termsAndConditionsUrl, false);
    } catch {
      sanitized.termsAndConditionsUrl = '';
    }
  }

  // Sanitize any URLs that might contain sensitive information
  const urlFields = ['privacyPolicyUrl', 'helpUrl', 'supportUrl'];
  urlFields.forEach(field => {
    if ((sanitized as any)[field]) {
      try {
        (sanitized as any)[field] = validateAndSanitizeUrl((sanitized as any)[field], false);
      } catch {
        (sanitized as any)[field] = '';
      }
    }
  });

  return sanitized;
};
