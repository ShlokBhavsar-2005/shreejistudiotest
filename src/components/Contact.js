import React, { useState } from 'react';

export default function Contact() {
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleWhatsApp = () => {
    const text = `Hi, I'm ${form.name || 'interested in a shoot'}.\nPhone: ${form.phone || 'N/A'}\n${form.message || ''}`;
    window.open(`https://wa.me/919979886815?text=${encodeURIComponent(text)}`, '_blank');
  };

  return (
    <section id="contact" className="contact">
      <div className="contact-inner">
        <div className="contact-header reveal">
          <p className="section-label">Get In Touch</p>
          <h2 className="section-title">Book Your<br />Shoot</h2>
          <div className="section-line" />
          <p>Ready to create something extraordinary? Let's talk about your vision. We'll craft a photography experience that exceeds every expectation.</p>
        </div>

        <div className="contact-form reveal reveal-delay-1">
          <div className="form-group">
            <input type="text" placeholder="Your Name" value={form.name} onChange={set('name')} />
            <div className="form-line" />
          </div>
          <div className="form-group">
            <input type="tel" placeholder="Phone Number" value={form.phone} onChange={set('phone')} />
            <div className="form-line" />
          </div>
          <div className="form-group">
            <textarea placeholder="Tell us about your project..." value={form.message} onChange={set('message')} />
            <div className="form-line" />
          </div>
          <div className="contact-actions">
            <button className="btn-primary" onClick={handleWhatsApp}>
              Book Your Shoot
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}