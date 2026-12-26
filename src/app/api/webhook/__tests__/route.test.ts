import { describe, it, expect, vi, beforeEach } from 'vitest';

const { constructEvent } = vi.hoisted(() => {
  process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
  return { constructEvent: vi.fn() };
});
vi.mock('@/lib/stripe', () => ({ getStripe: () => ({ webhooks: { constructEvent } }) }));
vi.mock('@/lib/license', () => ({
  generateLicenseKey: vi.fn(() => 'SK-NEW0-NEW0-NEW0'),
  storeLicenseKey: vi.fn(),
  getLicenseByPaymentId: vi.fn(),
}));
vi.mock('@/lib/email', () => ({
  sendLicenseEmail: vi.fn(),
  sendAdminEmail: vi.fn(),
  sendSaleAlert: vi.fn(),
}));

import { POST } from '../route';
import { storeLicenseKey, getLicenseByPaymentId } from '@/lib/license';
import { sendLicenseEmail, sendAdminEmail, sendSaleAlert } from '@/lib/email';

const req = () =>
  new Request('http://x/api/webhook', {
    method: 'POST',
    body: '{}',
    headers: { 'stripe-signature': 'sig' },
  }) as never;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  constructEvent.mockReturnValue({
    type: 'checkout.session.completed',
    livemode: true,
    data: {
      object: {
        id: 'cs_1',
        customer_email: 'buyer@example.com',
        payment_intent: 'pi_1',
        amount_total: 999,
        currency: 'usd',
      },
    },
  });
  vi.mocked(getLicenseByPaymentId).mockResolvedValue(null);
  vi.mocked(sendLicenseEmail).mockResolvedValue({ success: true });
});

describe('POST /api/webhook sale alert', () => {
  it('alerts the owner once for a new sale', async () => {
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(sendSaleAlert).toHaveBeenCalledTimes(1);
    expect(sendSaleAlert).toHaveBeenCalledWith({
      source: 'Website (Stripe)',
      email: 'buyer@example.com',
      reference: 'pi_1',
      amount: '9.99 USD',
      test: false,
    });
  });
  it('does not alert again when Stripe redelivers the event', async () => {
    vi.mocked(getLicenseByPaymentId).mockResolvedValue('SK-OLD0-OLD0-OLD0');
    await POST(req());
    expect(sendSaleAlert).not.toHaveBeenCalled();
  });
  it('does not report a sale when the license could not be saved', async () => {
    vi.mocked(storeLicenseKey).mockRejectedValue(new Error('boom'));
    const res = await POST(req());
    expect(res.status).toBe(500);
    expect(sendSaleAlert).not.toHaveBeenCalled();
    expect(sendAdminEmail).toHaveBeenCalledTimes(1);
  });
  it('still reports the sale when the customer email fails', async () => {
    vi.mocked(sendLicenseEmail).mockRejectedValue(new Error('resend down'));
    const res = await POST(req());
    expect(res.status).toBe(200);
    expect(sendSaleAlert).toHaveBeenCalledTimes(1);
  });
});
