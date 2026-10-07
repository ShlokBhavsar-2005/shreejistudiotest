import Reveal from '../components/Reveal.jsx';
import { InstagramIcon, MailIcon, PhoneIcon, WhatsAppIcon } from '../components/Icons.jsx';
import { site, whatsappUrl } from '../config/site.js';
import './SiteFooter.css';

const channels = [
  { name: 'Instagram', detail: site.social.instagram.handle, href: site.social.instagram.url, Icon: InstagramIcon },
  { name: 'WhatsApp', detail: site.contact.phoneDisplay, href: whatsappUrl(), Icon: WhatsAppIcon },
  { name: 'Phone', detail: site.contact.phoneDisplay, href: `tel:${site.contact.phone}`, Icon: PhoneIcon },
  { name: 'Email', detail: site.contact.email, href: `mailto:${site.contact.email}`, Icon: MailIcon },
];

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <section className="connect container" aria-labelledby="connect-title">
        <Reveal as="p" className="section-label">
          Connect
        </Reveal>
        <Reveal as="h2" id="connect-title" className="section-title connect-title" delay={120}>
          Stay Connected
        </Reveal>
        <Reveal className="section-line connect-line" delay={240} />
        <ul className="connect-grid" role="list">
          {channels.map(({ name, detail, href, Icon }, i) => {
            const external = href.startsWith('http');
            return (
              <Reveal as="li" key={name} delay={120 * (i + 1)}>
                <a
                  className="connect-card"
                  href={href}
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  <Icon className="connect-icon" />
                  <span className="connect-name">{name}</span>
                  <span className="connect-detail">{detail}</span>
                  {external && <span className="sr-only">(opens in a new tab)</span>}
                </a>
              </Reveal>
            );
          })}
        </ul>
      </section>

      <div className="footer-bottom container">
        <p className="footer-copy">
          © {new Date().getFullYear()} {site.name}. All rights reserved. {site.photographer} Photography.
        </p>
        <p className="footer-tagline">{site.tagline}</p>
      </div>
    </footer>
  );
}
