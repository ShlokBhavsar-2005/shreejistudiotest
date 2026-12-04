import { site } from '../config/site.js';

const PHONE_PATTERN = /^\+?[\d\s()-]{7,20}$/;

/** @returns {Record<string, string>} field → error message (empty when valid) */
export function validateBooking({ name = '', phone = '', message = '' }) {
  const errors = {};
  if (name.trim().length < 2) errors.name = 'Please enter your name.';
  if (phone.trim() && (!PHONE_PATTERN.test(phone.trim()) || phone.replace(/\D/g, '').length < 7)) {
    errors.phone = 'Please enter a valid phone number, or leave it blank.';
  }
  if (message.trim().length < 5) errors.message = 'Tell us a little about the shoot you have in mind.';
  return errors;
}

/** The WhatsApp message sent when a visitor submits the enquiry form. */
export function bookingMessage({ name = '', phone = '', service = '', message = '' }) {
  return [
    `Hi ${site.name}! I'd like to enquire about a shoot.`,
    '',
    `Name: ${name.trim()}`,
    phone.trim() && `Phone: ${phone.trim()}`,
    service && `Shoot type: ${service}`,
    '',
    message.trim(),
  ]
    .filter((line) => line !== false && line !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}
