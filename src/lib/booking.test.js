import { describe, expect, it } from 'vitest';
import { bookingMessage, validateBooking } from './booking.js';

describe('validateBooking', () => {
  it('requires a name and a short description', () => {
    expect(validateBooking({})).toEqual({ name: expect.any(String), message: expect.any(String) });
  });

  it('treats phone as optional but checks it when given', () => {
    const base = { name: 'Asha', message: 'Wedding in May' };
    expect(validateBooking(base)).toEqual({});
    expect(validateBooking({ ...base, phone: '+91 98765 43210' })).toEqual({});
    expect(validateBooking({ ...base, phone: '12ab' })).toHaveProperty('phone');
    expect(validateBooking({ ...base, phone: '123' })).toHaveProperty('phone');
  });
});

describe('bookingMessage', () => {
  it('includes only the details that were filled in', () => {
    expect(bookingMessage({ name: ' Asha ', message: 'Engagement shoot', phone: '' })).toBe(
      "Hi Shreeji Studio! I'd like to enquire about a shoot.\n\nName: Asha\n\nEngagement shoot",
    );
    expect(bookingMessage({ name: 'Asha', phone: '99999 00000', service: 'Product Shoots', message: 'Hi' })).toContain(
      'Phone: 99999 00000\nShoot type: Product Shoots',
    );
  });
});
