import { SITE_CONFIG } from '../config/siteConfig';
import type { PublicPaymentMethod } from '../types/database';
import { buildWhatsAppUrl, formatPKR } from './formatters';
import { toWhatsAppDigits } from './validation';

export interface WhatsAppOrderLine {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface WhatsAppOrderPayload {
  customerName: string;
  customerPhone: string;
  whatsappNumber: string;
  deliveryAddress: string;
  city: string;
  deliveryInstructions?: string;
  orderDate?: Date;
  items: WhatsAppOrderLine[];
  subtotal: number;
  deliveryCharges: number;
  grandTotal: number;
  paymentMethod: PublicPaymentMethod;
}

export const ORDER_WHATSAPP_DIGITS = SITE_CONFIG.primaryWhatsAppDigits; // '923061065700'

function formatOrderDate(date: Date): string {
  return date.toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function buildPaymentInfoLines(method: PublicPaymentMethod): string[] {
  const lines: string[] = [`Method: ${method.display_name}`];
  const configuredInstructions = method.payment_instructions?.trim();

  if (method.payment_method === 'cod') {
    lines.push(
      `Instructions: ${
        configuredInstructions ||
        'Payment will be collected in cash when your order is delivered.'
      }`
    );
    return lines;
  }

  const receiptRaw = method.receipt_whatsapp_number?.trim() || ORDER_WHATSAPP_DIGITS;
  const receiptDigits = toWhatsAppDigits(receiptRaw, ORDER_WHATSAPP_DIGITS);

  if (method.payment_method === 'jazzcash' || method.payment_method === 'easypaisa') {
    const label = method.payment_method === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
    if (method.account_holder_name?.trim()) {
      lines.push(`Account Holder Name: ${method.account_holder_name.trim()}`);
    }
    if (method.mobile_number?.trim()) {
      lines.push(`${label} Mobile Number: ${method.mobile_number.trim()}`);
    }
    if (method.account_number?.trim()) {
      lines.push(`Account Number: ${method.account_number.trim()}`);
    }
    lines.push(
      `Instructions: ${
        configuredInstructions ||
        `Please send payment using the ${label} details above and share your payment receipt screenshot on WhatsApp (${receiptDigits}).`
      }`
    );
    lines.push(`Receipt WhatsApp Number: ${receiptDigits}`);
    return lines;
  }

  // Bank Transfer
  if (method.bank_name?.trim()) {
    lines.push(`Bank Name: ${method.bank_name.trim()}`);
  }
  if (method.account_title?.trim()) {
    lines.push(`Account Title: ${method.account_title.trim()}`);
  }
  if (method.account_number?.trim()) {
    lines.push(`Account Number: ${method.account_number.trim()}`);
  }
  if (method.iban?.trim()) {
    lines.push(`IBAN: ${method.iban.trim()}`);
  }
  if (method.branch_name?.trim()) {
    lines.push(`Branch: ${method.branch_name.trim()}`);
  }
  lines.push(
    `Instructions: ${
      configuredInstructions ||
      `Please transfer the order total to the bank account details above and share your payment receipt screenshot on WhatsApp (${receiptDigits}).`
    }`
  );
  lines.push(`Receipt WhatsApp Number: ${receiptDigits}`);
  return lines;
}

/**
 * Formats a direct WhatsApp order request message containing customer details,
 * verified item prices/subtotals, delivery charges (when applicable), grand total,
 * and instructions for ONLY the selected payment method.
 *
 * Does not generate order references or imply database storage.
 */
export function buildWhatsAppOrderMessage(payload: WhatsAppOrderPayload): string {
  const orderDate = formatOrderDate(payload.orderDate ?? new Date());
  const effectiveWhatsApp = payload.whatsappNumber.trim() || payload.customerPhone.trim();

  const lines: string[] = [
    'BLOOMS FLOWER – NEW ORDER REQUEST',
    '--------------------------------',
    `Customer Name: ${payload.customerName.trim()}`,
    `Phone Number: ${payload.customerPhone.trim()}`,
    `WhatsApp Number: ${effectiveWhatsApp}`,
    `Delivery Address: ${payload.deliveryAddress.trim()}`,
    `City: ${payload.city.trim()}`,
  ];

  if (payload.deliveryInstructions?.trim()) {
    lines.push(`Delivery Instructions: ${payload.deliveryInstructions.trim()}`);
  }

  lines.push(
    `Order Date: ${orderDate}`,
    `Selected Payment Method: ${payload.paymentMethod.display_name}`,
    '',
    'ORDER ITEMS',
    '--------------------------------'
  );

  payload.items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.name}`,
      `   Qty: ${item.quantity} | Unit Price: ${formatPKR(item.unitPrice)} | Subtotal: ${formatPKR(item.lineTotal)}`
    );
  });

  lines.push(
    '',
    'ORDER SUMMARY',
    '--------------------------------',
    `Subtotal: ${formatPKR(payload.subtotal)}`
  );

  if (payload.deliveryCharges > 0) {
    lines.push(`Delivery Charges: ${formatPKR(payload.deliveryCharges)}`);
  }

  lines.push(
    `Grand Total: ${formatPKR(payload.grandTotal)}`,
    '',
    'PAYMENT INFORMATION',
    '--------------------------------',
    ...buildPaymentInfoLines(payload.paymentMethod),
    '',
    'Please confirm availability and delivery timing. Thank you!'
  );

  return lines.join('\n');
}

export function buildWhatsAppOrderUrl(message: string): string {
  return buildWhatsAppUrl(ORDER_WHATSAPP_DIGITS, message);
}
