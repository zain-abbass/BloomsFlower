import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { PublicPaymentMethod } from '../../types/database';
import { toWhatsAppDigits } from '../../utils/validation';

interface PaymentInstructionsProps {
  method: PublicPaymentMethod;
  compact?: boolean;
}

function CopyableDetail({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts; ignore silently.
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 py-1.5 border-b border-[#DEDAD0]/70 last:border-b-0">
      <div className="min-w-0">
        <span className="block text-[11px] text-[#5C5E56]">{label}</span>
        <span className="block text-sm font-medium text-[#292B26] font-mono break-all">
          {value}
        </span>
      </div>
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={`Copy ${label}`}
        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#DEDAD0] bg-white text-[#174B38] hover:border-[#174B38] shrink-0 transition-colors"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3" aria-hidden="true" />
            <span>Copied</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" aria-hidden="true" />
            <span>Copy</span>
          </>
        )}
      </button>
    </div>
  );
}

export function PaymentInstructions({ method, compact = false }: PaymentInstructionsProps) {
  const receiptNumberRaw = method.receipt_whatsapp_number?.trim() || '923061065700';
  const receiptDigits = toWhatsAppDigits(receiptNumberRaw);

  if (method.payment_method === 'cod') {
    return (
      <div className={`space-y-2 ${compact ? 'text-xs' : 'text-sm'} text-[#5C5E56] leading-relaxed`}>
        <p>
          {method.payment_instructions?.trim() ||
            'Payment will be collected in cash when your order is delivered.'}
        </p>
      </div>
    );
  }

  if (method.payment_method === 'jazzcash' || method.payment_method === 'easypaisa') {
    const label = method.payment_method === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
    const hasDetails =
      method.account_holder_name || method.mobile_number || method.account_number;

    return (
      <div className="space-y-3 text-sm text-[#292B26]">
        {hasDetails ? (
          <div className="border border-[#DEDAD0] bg-[#F7F4EC]/70 px-3.5 py-2">
            {method.account_holder_name && (
              <div className="py-1.5 border-b border-[#DEDAD0]/70">
                <span className="block text-[11px] text-[#5C5E56]">Account Holder Name</span>
                <span className="block text-sm font-medium text-[#292B26]">
                  {method.account_holder_name}
                </span>
              </div>
            )}
            {method.mobile_number && (
              <CopyableDetail label={`${label} Mobile Number`} value={method.mobile_number} />
            )}
            {method.account_number && (
              <CopyableDetail label="Account Number" value={method.account_number} />
            )}
          </div>
        ) : (
          <p className="text-xs text-[#9B6758]">
            {label} account details will be shared with you directly on WhatsApp.
          </p>
        )}

        <p className="text-xs text-[#5C5E56] leading-relaxed">
          {method.payment_instructions?.trim() ||
            `Please send your payment to the ${label} details shown above. After payment, send your payment screenshot to our WhatsApp receipt number ${receiptDigits}.`}
        </p>

        <CopyableDetail label="WhatsApp Receipt Number" value={receiptNumberRaw} />
      </div>
    );
  }

  // Bank Transfer
  const hasBankDetails =
    method.bank_name ||
    method.account_title ||
    method.account_number ||
    method.iban ||
    method.branch_name;

  return (
    <div className="space-y-3 text-sm text-[#292B26]">
      {hasBankDetails ? (
        <div className="border border-[#DEDAD0] bg-[#F7F4EC]/70 px-3.5 py-2">
          {method.bank_name && (
            <div className="py-1.5 border-b border-[#DEDAD0]/70">
              <span className="block text-[11px] text-[#5C5E56]">Bank Name</span>
              <span className="block text-sm font-medium text-[#292B26]">{method.bank_name}</span>
            </div>
          )}
          {method.account_title && (
            <div className="py-1.5 border-b border-[#DEDAD0]/70">
              <span className="block text-[11px] text-[#5C5E56]">Account Title</span>
              <span className="block text-sm font-medium text-[#292B26]">
                {method.account_title}
              </span>
            </div>
          )}
          {method.account_number && (
            <CopyableDetail label="Account Number" value={method.account_number} />
          )}
          {method.iban && <CopyableDetail label="IBAN" value={method.iban} />}
          {method.branch_name && (
            <div className="py-1.5">
              <span className="block text-[11px] text-[#5C5E56]">Branch</span>
              <span className="block text-sm font-medium text-[#292B26]">{method.branch_name}</span>
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-[#9B6758]">
          Bank transfer account details will be shared with you directly on WhatsApp.
        </p>
      )}

      <p className="text-xs text-[#5C5E56] leading-relaxed">
        {method.payment_instructions?.trim() ||
          `Please transfer your order total to the bank account above and send the payment receipt screenshot to our WhatsApp number ${receiptDigits}.`}
      </p>

      <CopyableDetail label="WhatsApp Receipt Number" value={receiptNumberRaw} />
    </div>
  );
}
