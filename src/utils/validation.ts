const PAKISTAN_PHONE_REGEX = /^(?:\+92|0092|92|0)?3\d{9}$/;

export function normalizePhoneInput(raw: string): string {
  return raw.replace(/[\s\-()]/g, '');
}

export function isValidPakistanPhone(raw: string): boolean {
  const cleaned = normalizePhoneInput(raw);
  if (!cleaned) return false;
  return PAKISTAN_PHONE_REGEX.test(cleaned);
}

export function toWhatsAppDigits(raw: string | null | undefined, fallback = '923061065700'): string {
  const digits = (raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return fallback;
  if (digits.startsWith('92') && digits.length >= 12) return digits;
  if (digits.startsWith('0092') && digits.length >= 14) return digits.slice(2);
  if (digits.startsWith('03') && digits.length === 11) return `92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `92${digits}`;
  return digits.length >= 10 ? digits : fallback;
}

export interface CheckoutFormValues {
  fullName: string;
  mobileNumber: string;
  whatsappNumber: string;
  deliveryAddress: string;
  city: string;
  deliveryInstructions: string;
}

export interface CheckoutFormErrors {
  fullName?: string;
  mobileNumber?: string;
  whatsappNumber?: string;
  deliveryAddress?: string;
  city?: string;
  deliveryInstructions?: string;
}

export function validateCheckoutForm(values: CheckoutFormValues): CheckoutFormErrors {
  const errors: CheckoutFormErrors = {};

  const fullName = values.fullName.trim();
  if (fullName.length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  } else if (fullName.length > 120) {
    errors.fullName = 'Full name must be 120 characters or fewer.';
  }

  if (!isValidPakistanPhone(values.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid Pakistani mobile number (e.g., 0306 1065700 or +92 306 1065700).';
  }

  const effectiveWhatsApp = values.whatsappNumber.trim() || values.mobileNumber.trim();
  if (!isValidPakistanPhone(effectiveWhatsApp)) {
    errors.whatsappNumber = 'Enter a valid Pakistani WhatsApp number (e.g., 0306 1065700).';
  }

  const address = values.deliveryAddress.trim();
  if (address.length < 5) {
    errors.deliveryAddress = 'Please enter your complete delivery address (at least 5 characters).';
  } else if (address.length > 300) {
    errors.deliveryAddress = 'Delivery address must be 300 characters or fewer.';
  }

  const city = values.city.trim();
  if (city.length < 2) {
    errors.city = 'Please enter a delivery city.';
  } else if (city.length > 80) {
    errors.city = 'City name must be 80 characters or fewer.';
  }

  if (values.deliveryInstructions.trim().length > 500) {
    errors.deliveryInstructions = 'Delivery instructions must be 500 characters or fewer.';
  }

  return errors;
}

export const PRIMARY_DELIVERY_CITIES = ['Daska', 'Sialkot', 'Gujranwala'] as const;

export function isPrimaryServiceCity(city: string): boolean {
  const normalized = city.trim().toLowerCase();
  if (!normalized) return true;
  return PRIMARY_DELIVERY_CITIES.some((entry) => entry.toLowerCase() === normalized);
}
