import { metaTags } from './seo.js';

const selectorFor = ({ tag, attrs }) =>
  tag === 'link'
    ? `link[rel="${attrs.rel}"]`
    : attrs.name
      ? `meta[name="${attrs.name}"]`
      : `meta[property="${attrs.property}"]`;

/**
 * Applies route metadata to <head>, updating the tags the build prerendered
 * (marked `data-seo`) rather than duplicating them.
 */
export function applyHeadMeta(meta) {
  const head = document.head;
  document.title = meta.title;

  const current = new Set();
  for (const descriptor of metaTags(meta)) {
    let el = head.querySelector(selectorFor(descriptor));
    if (!el) {
      el = document.createElement(descriptor.tag);
      head.appendChild(el);
    }
    for (const [name, value] of Object.entries(descriptor.attrs)) el.setAttribute(name, value);
    el.setAttribute('data-seo', '');
    current.add(el);
  }

  head.querySelectorAll('[data-seo]').forEach((el) => {
    const isJsonLd = el.getAttribute('type') === 'application/ld+json';
    if (isJsonLd || !current.has(el)) el.remove();
  });

  for (const data of meta.jsonLd) {
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.setAttribute('data-seo', '');
    script.textContent = JSON.stringify(data);
    head.appendChild(script);
  }
}
