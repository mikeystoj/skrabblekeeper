import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { send } = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock('resend', () => ({
  Resend: class {
    emails = { send };
  },
}));

import { sendSaleAlert } from '../email';

beforeEach(() => {
  send.mockReset().mockResolvedValue({ data: { id: '1' }, error: null });
  vi.stubEnv('ADMIN_EMAIL', 'owner@example.com');
  vi.stubEnv('RESEND_API_KEY', 're_test');
});
afterEach(() => vi.unstubAllEnvs());

describe('sendSaleAlert', () => {
  it('sends the buyer, amount and reference to the owner', async () => {
    await sendSaleAlert({ source: 'Website (Stripe)', email: 'buyer@example.com', reference: 'pi_1', amount: '9.99 USD' });
    const mail = send.mock.calls[0][0];
    expect(mail.to).toBe('owner@example.com');
    expect(mail.subject).toBe('[Skrabble Keeper] New Pro sale');
    expect(mail.text).toContain('Buyer: buyer@example.com');
    expect(mail.text).toContain('Amount: 9.99 USD');
    expect(mail.text).toContain('Reference: pi_1');
  });
  it('explains a missing buyer email and marks test purchases', async () => {
    await sendSaleAlert({ source: 'App Store', email: null, reference: 'TX1', test: true });
    const mail = send.mock.calls[0][0];
    expect(mail.subject).toBe('[Skrabble Keeper] TEST Pro sale');
    expect(mail.text).toContain('Buyer: not shared by the app store');
    expect(mail.text).not.toContain('Amount:');
  });
});
