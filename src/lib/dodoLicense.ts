import {
  DEV_TEST_KEYS,
  DODO_LICENSE_VALIDATE_URL,
} from '../config/payments';

export interface LicenseValidationResult {
  valid: boolean;
  normalizedKey: string;
  message?: string;
}

export async function validateDodoLicenseKey(
  rawKey: string,
  tier: 'featured' | 'hero'
): Promise<LicenseValidationResult> {
  const key = rawKey.trim();
  if (!key) {
    return {
      valid: false,
      normalizedKey: '',
      message: 'Please enter a valid Dodo Payments license key or test key.',
    };
  }

  const upperKey = key.toUpperCase();

  // Support explicit dev test keys
  if (upperKey === DEV_TEST_KEYS.hero) {
    return { valid: true, normalizedKey: upperKey };
  }
  if (upperKey === DEV_TEST_KEYS.featured) {
    if (tier === 'hero') {
      return {
        valid: false,
        normalizedKey: upperKey,
        message: `${DEV_TEST_KEYS.featured} is valid for Featured Spot ($29). Use ${DEV_TEST_KEYS.hero} for Launch Booster Hero.`,
      };
    }
    return { valid: true, normalizedKey: upperKey };
  }

  try {
    const response = await fetch(DODO_LICENSE_VALIDATE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ license_key: key }),
    });

    if (!response.ok) {
      return {
        valid: false,
        normalizedKey: key,
        message:
          'License key could not be verified. Check your key or use a dev test key.',
      };
    }

    const payload = (await response.json()) as {
      valid?: boolean;
      status?: string;
    };

    const isValid =
      payload.valid === true || payload.status?.toLowerCase() === 'active';

    if (!isValid) {
      return {
        valid: false,
        normalizedKey: key,
        message: 'This license key is inactive or invalid.',
      };
    }

    return { valid: true, normalizedKey: key };
  } catch {
    return {
      valid: false,
      normalizedKey: key,
      message:
        'Unable to reach Dodo Payments license validation. Check your network or use a dev test key.',
    };
  }
}
