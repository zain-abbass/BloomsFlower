import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, ExternalLink, MessageCircle } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { buildWhatsAppUrl } from '../../utils/formatters';
import { isValidPakistanPhone, PRIMARY_DELIVERY_CITIES } from '../../utils/validation';

export const EVENT_INQUIRY_TYPES = [
  'Nikah',
  'Mehndi / Mayon',
  'Barat',
  'Walima',
  'Wedding Car Decoration',
  'Bridal Flower Jewelry',
  'Marquee Decoration',
  'Outdoor Lighting',
  'Room / Masehri Decoration',
  'Other',
] as const;

export type EventInquiryType = (typeof EVENT_INQUIRY_TYPES)[number];

interface EventInquiryFormValues {
  customerName: string;
  mobileNumber: string;
  whatsappNumber: string;
  eventType: EventInquiryType;
  eventDate: string;
  venue: string;
  city: string;
  guestCount: string;
  requirements: string;
  additionalMessage: string;
}

type EventInquiryErrors = Partial<Record<keyof EventInquiryFormValues, string>>;

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function validateInquiry(values: EventInquiryFormValues): EventInquiryErrors {
  const errors: EventInquiryErrors = {};
  const today = getTodayDateString();

  const name = values.customerName.trim();
  if (name.length < 2) {
    errors.customerName = 'Please enter your name (at least 2 characters).';
  } else if (name.length > 100) {
    errors.customerName = 'Name must be 100 characters or fewer.';
  }

  if (!isValidPakistanPhone(values.mobileNumber)) {
    errors.mobileNumber = 'Enter a valid Pakistani mobile number (e.g., 0306 1065700).';
  }

  if (!isValidPakistanPhone(values.whatsappNumber)) {
    errors.whatsappNumber = 'Enter a valid Pakistani WhatsApp number (e.g., 0306 1065700).';
  }

  if (!EVENT_INQUIRY_TYPES.includes(values.eventType)) {
    errors.eventType = 'Please choose an event type.';
  }

  if (!values.eventDate) {
    errors.eventDate = 'Please select your event date.';
  } else if (values.eventDate < today) {
    errors.eventDate = 'Event date cannot be in the past.';
  }

  const venue = values.venue.trim();
  if (venue.length < 3) {
    errors.venue = 'Please enter the event venue or location.';
  } else if (venue.length > 200) {
    errors.venue = 'Venue / location must be 200 characters or fewer.';
  }

  const city = values.city.trim();
  if (city.length < 2) {
    errors.city = 'Please enter the event city.';
  } else if (city.length > 80) {
    errors.city = 'City must be 80 characters or fewer.';
  }

  if (values.guestCount.trim()) {
    const num = Number(values.guestCount);
    if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1 || num > 50000) {
      errors.guestCount = 'Enter a realistic guest count between 1 and 50,000.';
    }
  }

  const req = values.requirements.trim();
  if (req.length < 10) {
    errors.requirements = 'Please briefly describe your decoration requirements (at least 10 characters).';
  } else if (req.length > 1000) {
    errors.requirements = 'Decoration requirements must be 1,000 characters or fewer.';
  }

  if (values.additionalMessage.trim().length > 600) {
    errors.additionalMessage = 'Additional message must be 600 characters or fewer.';
  }

  return errors;
}

function buildInquiryMessage(values: EventInquiryFormValues, businessName: string): string {
  const lines = [
    `Assalam-o-Alaikum ${businessName},`,
    '',
    'Inquiry Type: Wedding & Event Decoration Inquiry',
    `Customer Name: ${values.customerName.trim()}`,
    `Mobile Number: ${values.mobileNumber.trim()}`,
    `WhatsApp Number: ${values.whatsappNumber.trim()}`,
    `Event Type: ${values.eventType}`,
    `Event Date: ${values.eventDate}`,
    `Event Venue / Location: ${values.venue.trim()}`,
    `City: ${values.city.trim()}`,
  ];

  if (values.guestCount.trim()) {
    lines.push(`Approximate Guest Count: ${values.guestCount.trim()}`);
  }

  lines.push('', `Decoration Requirements:\n${values.requirements.trim()}`);

  if (values.additionalMessage.trim()) {
    lines.push('', `Additional Message:\n${values.additionalMessage.trim()}`);
  }

  return lines.join('\n');
}

interface EventInquiryFormProps {
  selectedEventType?: EventInquiryType | null;
}

export function EventInquiryForm({ selectedEventType }: EventInquiryFormProps) {
  const { contactInfo, businessProfile } = useSiteSettings();
  const minDate = useMemo(() => getTodayDateString(), []);

  const [values, setValues] = useState<EventInquiryFormValues>({
    customerName: '',
    mobileNumber: '',
    whatsappNumber: '',
    eventType: selectedEventType ?? 'Nikah',
    eventDate: '',
    venue: '',
    city: 'Daska',
    guestCount: '',
    requirements: '',
    additionalMessage: '',
  });
  const [whatsappTouched, setWhatsappTouched] = useState(false);
  const [errors, setErrors] = useState<EventInquiryErrors>({});
  const [preparing, setPreparing] = useState(false);
  const [preparedUrl, setPreparedUrl] = useState<string | null>(null);
  const [preparedMessage, setPreparedMessage] = useState<string>('');
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const launchLinkRef = useRef<HTMLAnchorElement | null>(null);
  const submitGuardRef = useRef(false);

  useEffect(() => {
    if (selectedEventType) {
      setValues((prev) => ({ ...prev, eventType: selectedEventType }));
      setPreparedUrl(null);
      setErrors((prev) => ({ ...prev, eventType: undefined }));
    }
  }, [selectedEventType]);

  function updateField<K extends keyof EventInquiryFormValues>(
    key: K,
    value: EventInquiryFormValues[K]
  ) {
    setValues((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'mobileNumber' && !whatsappTouched && typeof value === 'string') {
        next.whatsappNumber = value;
      }
      return next;
    });
    if (key === 'whatsappNumber') {
      setWhatsappTouched(true);
    }
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (preparedUrl) {
      setPreparedUrl(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitGuardRef.current) return;

    const validationErrors = validateInquiry(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setPreparedUrl(null);
      return;
    }

    submitGuardRef.current = true;
    setPreparing(true);
    setErrors({});

    const message = buildInquiryMessage(values, businessProfile.business_name);
    const url = buildWhatsAppUrl(contactInfo.whatsapp_digits, message);

    setPreparedMessage(message);
    setPreparedUrl(url);

    // Launch WhatsApp via a standard anchor element on the next frame and release double-submit guard
    window.requestAnimationFrame(() => {
      if (launchLinkRef.current) {
        launchLinkRef.current.href = url;
        launchLinkRef.current.click();
      }
      window.setTimeout(() => {
        submitGuardRef.current = false;
        setPreparing(false);
      }, 600);
    });
  }

  async function handleCopy(text: string, kind: 'phone' | 'message') {
    try {
      await navigator.clipboard.writeText(text);
      if (kind === 'phone') {
        setCopiedPhone(true);
        window.setTimeout(() => setCopiedPhone(false), 1800);
      } else {
        setCopiedMessage(true);
        window.setTimeout(() => setCopiedMessage(false), 1800);
      }
    } catch {
      // Clipboard may be blocked in restricted iframes; visible text remains selectable.
    }
  }

  return (
    <div className="border border-[#DEDAD0] bg-white p-6 sm:p-9 space-y-6">
      {/* Hidden anchor used to open WhatsApp cleanly without window.open */}
      <a
        ref={launchLinkRef}
        href={preparedUrl ?? '#'}
        target="_blank"
        rel="noopener noreferrer"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
      >
        Launch WhatsApp
      </a>

      <div className="border-b border-[#DEDAD0] pb-4 space-y-1.5">
        <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium">
          WhatsApp Quotation Request
        </p>
        <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#292B26]">
          Inquire About Your Event
        </h2>
        <p className="text-sm text-[#5C5E56] leading-relaxed">
          Complete the details below to prepare your event inquiry message for WhatsApp. Nothing is
          stored online, and our team reviews availability and quotes personally.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="inq-name" className="block text-sm font-medium text-[#292B26]">
              Customer Name <span className="text-[#9B6758]">*</span>
            </label>
            <input
              id="inq-name"
              type="text"
              required
              maxLength={100}
              autoComplete="name"
              value={values.customerName}
              onChange={(e) => updateField('customerName', e.target.value)}
              placeholder="Your full name"
              className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.customerName && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.customerName}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inq-mobile" className="block text-sm font-medium text-[#292B26]">
              Mobile Number <span className="text-[#9B6758]">*</span>
            </label>
            <input
              id="inq-mobile"
              type="tel"
              required
              autoComplete="tel"
              value={values.mobileNumber}
              onChange={(e) => updateField('mobileNumber', e.target.value)}
              placeholder="0306 1065700"
              className="w-full h-11 px-3.5 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.mobileNumber && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.mobileNumber}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inq-whatsapp" className="block text-sm font-medium text-[#292B26]">
              WhatsApp Number <span className="text-[#9B6758]">*</span>
            </label>
            <input
              id="inq-whatsapp"
              type="tel"
              required
              value={values.whatsappNumber}
              onChange={(e) => updateField('whatsappNumber', e.target.value)}
              placeholder="0306 1065700"
              className="w-full h-11 px-3.5 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.whatsappNumber && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.whatsappNumber}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inq-type" className="block text-sm font-medium text-[#292B26]">
              Event Type <span className="text-[#9B6758]">*</span>
            </label>
            <select
              id="inq-type"
              required
              value={values.eventType}
              onChange={(e) => updateField('eventType', e.target.value as EventInquiryType)}
              className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            >
              {EVENT_INQUIRY_TYPES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            {errors.eventType && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.eventType}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inq-date" className="block text-sm font-medium text-[#292B26]">
              Event Date <span className="text-[#9B6758]">*</span>
            </label>
            <input
              id="inq-date"
              type="date"
              required
              min={minDate}
              value={values.eventDate}
              onChange={(e) => updateField('eventDate', e.target.value)}
              className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.eventDate && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.eventDate}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="inq-venue" className="block text-sm font-medium text-[#292B26]">
              Event Venue / Location <span className="text-[#9B6758]">*</span>
            </label>
            <input
              id="inq-venue"
              type="text"
              required
              maxLength={200}
              value={values.venue}
              onChange={(e) => updateField('venue', e.target.value)}
              placeholder="Marquee, marriage hall, farmhouse, or home address"
              className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.venue && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.venue}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="inq-city" className="block text-sm font-medium text-[#292B26]">
              City <span className="text-[#9B6758]">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5 pb-1">
              {PRIMARY_DELIVERY_CITIES.map((cityOpt) => (
                <button
                  key={cityOpt}
                  type="button"
                  onClick={() => updateField('city', cityOpt)}
                  className={`px-2.5 py-1 text-xs font-medium transition-colors ${
                    values.city.trim().toLowerCase() === cityOpt.toLowerCase()
                      ? 'bg-[#174B38] text-[#F7F4EC]'
                      : 'bg-[#EFECE2] text-[#292B26] hover:bg-[#DCE6D9]'
                  }`}
                >
                  {cityOpt}
                </button>
              ))}
            </div>
            <input
              id="inq-city"
              type="text"
              required
              maxLength={80}
              value={values.city}
              onChange={(e) => updateField('city', e.target.value)}
              placeholder="e.g., Daska"
              className="w-full h-11 px-3.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.city && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.city}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:self-end">
            <label htmlFor="inq-guests" className="block text-sm font-medium text-[#292B26]">
              Approximate Guest Count{' '}
              <span className="text-[#5C5E56] font-normal">(optional)</span>
            </label>
            <input
              id="inq-guests"
              type="number"
              min={1}
              max={50000}
              step={1}
              value={values.guestCount}
              onChange={(e) => updateField('guestCount', e.target.value)}
              placeholder="e.g., 250"
              className="w-full h-11 px-3.5 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.guestCount && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.guestCount}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="inq-requirements" className="block text-sm font-medium text-[#292B26]">
              Decoration Requirements <span className="text-[#9B6758]">*</span>
            </label>
            <textarea
              id="inq-requirements"
              rows={4}
              required
              maxLength={1000}
              value={values.requirements}
              onChange={(e) => updateField('requirements', e.target.value)}
              placeholder="Tell us about your preferred flowers, color palette, stage size, marquee, lighting, car decor, or bridal floral jewelry…"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.requirements && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.requirements}
              </p>
            )}
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="inq-message" className="block text-sm font-medium text-[#292B26]">
              Additional Message <span className="text-[#5C5E56] font-normal">(optional)</span>
            </label>
            <textarea
              id="inq-message"
              rows={2}
              maxLength={600}
              value={values.additionalMessage}
              onChange={(e) => updateField('additionalMessage', e.target.value)}
              placeholder="Preferred timing, reference theme, or any questions…"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
            />
            {errors.additionalMessage && (
              <p role="alert" className="text-xs text-[#9E3F3F]">
                {errors.additionalMessage}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={preparing}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-12 px-7 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] disabled:opacity-50 transition-colors"
        >
          <MessageCircle className="w-4 h-4" aria-hidden="true" />
          <span>{preparing ? 'Preparing WhatsApp Message…' : 'Prepare Inquiry in WhatsApp'}</span>
        </button>
      </form>

      {preparedUrl && (
        <div
          role="status"
          aria-live="polite"
          className="border border-[#174B38]/35 bg-[#DCE6D9]/45 p-5 space-y-4"
        >
          <p className="text-sm text-[#174B38] leading-relaxed font-medium">
            Your inquiry details are ready in WhatsApp. Please press Send to share your inquiry with
            Blooms Flower. Our team will contact you to discuss availability and quotation.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={preparedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Open WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={() => void handleCopy(contactInfo.whatsapp_number, 'phone')}
              className="inline-flex items-center gap-2 h-11 px-4 text-xs font-medium border border-[#174B38]/35 bg-white text-[#174B38] hover:border-[#174B38]"
            >
              {copiedPhone ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Number Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="font-mono">{contactInfo.whatsapp_number}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleCopy(preparedMessage, 'message')}
              className="inline-flex items-center gap-2 h-11 px-4 text-xs font-medium border border-[#DEDAD0] bg-white text-[#292B26] hover:border-[#174B38]"
            >
              {copiedMessage ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Message Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Inquiry Text</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-[#5C5E56]">
            If WhatsApp does not open automatically, tap <strong>Open WhatsApp</strong> above or
            copy our number ({contactInfo.whatsapp_number}) to message us directly.
          </p>
        </div>
      )}
    </div>
  );
}
