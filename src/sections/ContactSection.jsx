import { useId, useRef, useState } from 'react';
import { WhatsAppIcon } from '../components/Icons.jsx';
import Reveal from '../components/Reveal.jsx';
import { site, whatsappUrl } from '../config/site.js';
import { categories } from '../content/portfolio.js';
import { services } from '../content/services.js';
import { bookingMessage, validateBooking } from '../lib/booking.js';
import './ContactSection.css';

const SHOOT_TYPES = [
  ...services.map((s) => s.title),
  ...categories.filter((c) => !c.service).map((c) => `${c.title} Photography`),
  'Something else',
];

const EMPTY = { name: '', phone: '', service: '', message: '' };

export default function ContactSection() {
  const id = useId();
  const formRef = useRef(null);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [sentUrl, setSentUrl] = useState(null);

  const update = (field) => (event) => {
    const value = event.target.value;
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onSubmit = (event) => {
    event.preventDefault();
    const found = validateBooking(values);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      formRef.current.elements.namedItem(firstInvalid)?.focus();
      return;
    }
    const url = whatsappUrl(bookingMessage(values));
    window.open(url, '_blank', 'noopener,noreferrer');
    // Popup blockers can't be detected with noopener, so always offer a direct link too.
    setSentUrl(url);
  };

  const field = (name) => ({
    id: `${id}-${name}`,
    name,
    value: values[name],
    onChange: update(name),
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? `${id}-${name}-error` : undefined,
  });

  const error = (name) =>
    errors[name] && (
      <p id={`${id}-${name}-error`} className="form-error">
        {errors[name]}
      </p>
    );

  return (
    <section id="contact" className="contact" aria-labelledby="contact-title">
      <div className="contact-inner container">
        <Reveal className="contact-header">
          <p className="section-label">Get In Touch</p>
          <h2 id="contact-title" className="section-title">
            Book Your
            <br />
            Shoot
          </h2>
          <div className="section-line" />
          <p className="section-intro">
            Ready to create something extraordinary? Tell us about your vision and we’ll reply on WhatsApp to plan a
            photography experience that exceeds every expectation.
          </p>
        </Reveal>

        <Reveal as="form" ref={formRef} className="contact-form" onSubmit={onSubmit} noValidate delay={120}>
          <div className="form-group">
            <label className="sr-only" htmlFor={`${id}-name`}>
              Your name
            </label>
            <div className="form-control">
              <input type="text" placeholder="Your Name" autoComplete="name" required {...field('name')} />
              <span className="form-line" />
            </div>
            {error('name')}
          </div>

          <div className="form-group">
            <label className="sr-only" htmlFor={`${id}-phone`}>
              Phone number (optional)
            </label>
            <div className="form-control">
              <input type="tel" placeholder="Phone Number (optional)" autoComplete="tel" inputMode="tel" {...field('phone')} />
              <span className="form-line" />
            </div>
            {error('phone')}
          </div>

          <div className="form-group">
            <label className="sr-only" htmlFor={`${id}-service`}>
              Type of shoot
            </label>
            <div className="form-control">
              <select className={values.service ? '' : 'is-placeholder'} {...field('service')}>
                <option value="">Type of shoot</option>
                {SHOOT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <span className="form-line" />
            </div>
          </div>

          <div className="form-group">
            <label className="sr-only" htmlFor={`${id}-message`}>
              About your project
            </label>
            <div className="form-control">
              <textarea placeholder="Tell us about your project…" rows={4} required {...field('message')} />
              <span className="form-line" />
            </div>
            {error('message')}
          </div>

          <button type="submit" className="btn btn--block contact-submit">
            <WhatsAppIcon /> Book Your Shoot
          </button>

          <p className="contact-status" role="status">
            {sentUrl && (
              <>
                WhatsApp should have opened in a new tab.{' '}
                <a href={sentUrl} target="_blank" rel="noopener noreferrer">
                  Didn’t open? Continue here
                </a>
                .
              </>
            )}
          </p>

          <p className="contact-alt">
            Prefer to talk? Call <a href={`tel:${site.contact.phone}`}>{site.contact.phoneDisplay}</a> or email{' '}
            <a href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
