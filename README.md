# 📷 Shreeji Studio — Photography Portfolio

> **Premium photography portfolio website for Chirag Bhavsar.**  
> *"Capturing Moments. Creating Timeless Stories."*

---

## 🌐 Live Preview

Run locally with:

```bash
npm install
npm start
```

The app opens at **http://localhost:3000**

---

## 📖 Table of Contents

- [About the Project](#about-the-project)
- [Design Philosophy](#design-philosophy)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Routing & Pages](#routing--pages)
- [Home Page Layout](#home-page-layout)
- [Component Breakdown](#component-breakdown)
- [Page Components](#page-components)
- [Global UI Features](#global-ui-features)
- [Typography & Design Tokens](#typography--design-tokens)
- [Getting Started](#getting-started)
- [Customisation Guide](#customisation-guide)
- [Available Scripts](#available-scripts)

---

## About the Project

**Shreeji Studio** is a high-end, cinematic multi-page portfolio website built for **Chirag Bhavsar**, a professional photographer with 25+ years of experience. The site is designed as a luxury digital experience — minimal clutter, maximum visual impact — keeping the focus entirely on the photography itself.

The UI uses a strict **black-and-white** palette so that Chirag's colorful work always remains the hero element on every page.

### Key highlights

- **Multi-page architecture** with client-side routing (`react-router-dom` v7)
- **Dedicated gallery pages** for each portfolio category with masonry layout + lightbox
- **Dedicated service pages** with detailed descriptions, deliverables, and WhatsApp booking
- **WebGL featured gallery** (OGL library) with infinite scroll, drag/touch support, and GLSL shaders
- **Cinematic overlays** — film grain, custom cursor glow, scroll progress bar

---

## Design Philosophy

| Principle | Implementation |
|---|---|
| **Cinematic aesthetic** | Film grain overlay, deep blacks, subtle white glows |
| **Typography-first** | Editorial serif headings (Cormorant Garamond, Playfair Display) paired with minimal sans-serif body (Montserrat) |
| **Photography is hero** | Black/white UI keeps the images as the only source of color |
| **Smooth & alive** | Intersection Observer reveal animations, WebGL gallery, cursor glow, scroll progress bar |
| **Mobile-ready** | Responsive layouts with dedicated mobile-only and desktop-only component trees |

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | React 18 (Create React App) |
| **Routing** | [React Router](https://reactrouter.com/) v7 (`react-router-dom`) |
| **3D / WebGL** | [OGL](https://github.com/oframe/ogl) — lightweight WebGL library |
| **Styling** | Vanilla CSS (no framework) |
| **Fonts** | Google Fonts — Cormorant Garamond, Playfair Display, Montserrat |
| **Icons** | Inline SVG (zero dependencies) |
| **Image CDN** | Unsplash (placeholder), picsum.photos (gallery default) |
| **Build Tool** | react-scripts 5 (Webpack under the hood) |

**Runtime Dependencies:**

```json
{
  "ogl": "^1.0.11",
  "react": "^18.2.0",
  "react-dom": "^18.2.0",
  "react-router-dom": "^7.13.2",
  "react-scripts": "5.0.1"
}
```

---

## Project Structure

```
shreeji-studio/
├── public/
│   └── index.html                # HTML shell — meta tags, Google Fonts, title
├── src/
│   ├── index.js                  # React DOM entry + BrowserRouter provider
│   ├── index.css                 # Global design tokens, animations, utilities
│   ├── App.css                   # Section-level component styles (~30KB)
│   ├── App.js                    # Root component — Routes + HomePage assembly
│   ├── assets/
│   │   └── Upng.jpeg             # Local asset (portrait placeholder)
│   ├── components/
│   │   ├── Navbar.js             # Fixed navigation bar with scroll-aware styling
│   │   ├── Featured.js           # Full-screen WebGL infinite scroll gallery
│   │   ├── CircularGallery.js    # OGL-powered WebGL carousel (16KB, self-contained)
│   │   ├── CircularGallery.css   # Canvas wrapper styling
│   │   ├── Portfolio.js          # Category-card grid — navigates to /portfolio/:category
│   │   ├── About.js              # Photographer bio with stats, responsive layout
│   │   ├── Services.js           # Service offering cards — navigates to /services/:slug
│   │   ├── Contact.js            # Booking form + WhatsApp / Call direct links
│   │   ├── Footer.js             # FooterSocials + FooterCopyright (named exports)
│   │   ├── Cursor.js             # Custom radial-glow cursor follower
│   │   ├── ScrollProgress.js     # Top-of-viewport scroll progress bar
│   │   ├── Hero.js               # Full-screen hero section (built, not currently mounted)
│   │   └── ImgPlaceholder.js     # Utility camera-icon placeholder component
│   └── pages/
│       ├── Pages.css             # Shared styles for CategoryPage & ServicePage
│       ├── CategoryPage.js       # Dedicated portfolio category page with masonry + lightbox
│       └── ServicePage.js        # Dedicated service detail page with booking CTA
└── package.json
```

---

## Routing & Pages

The app uses **React Router v7** (`BrowserRouter`) for client-side navigation. Routes are defined in `App.js`:

| Route | Component | Description |
|---|---|---|
| `/` | `HomePage` | Main landing page with all sections |
| `/portfolio/:category` | `CategoryPage` | Category gallery — `wedding`, `interior`, `product`, `corporate`, `events` |
| `/services/:slug` | `ServicePage` | Service detail — `wedding-photography`, `product-shoots`, `interior-photography`, `corporate-shoots` |

**Navigation flow:**
- Clicking a category card on the home page → navigates to `/portfolio/{category}`
- Clicking a service card on the home page → navigates to `/services/{slug}`
- Back buttons on sub-pages → navigate to `/#portfolio` or `/#services` (hash scroll)

`index.js` wraps the entire `<App />` in a `<BrowserRouter>`.

---

## Home Page Layout

The home page (`HomePage` component in `App.js`) is assembled in the following order:

```
┌──────────────────────────────────────┐
│  Navbar  (fixed, scroll-aware)       │
├──────────────────────────────────────┤
│  Featured  (WebGL infinite gallery)  │
├──────────────────────────────────────┤
│  Portfolio  (category cards)         │
├──────────────────────────────────────┤
│  About  (bio + key stats)            │
├──────────────────────────────────────┤
│  Services  (offering cards)          │
├──────────────────────────────────────┤
│  FooterSocials  (social cards)       │
├──────────────────────────────────────┤
│  Contact  (booking form)             │
├──────────────────────────────────────┤
│  FooterCopyright  (copyright bar)    │
└──────────────────────────────────────┘
```

Global overlays that sit on top of everything:
- **Grain** — animated film-grain CSS texture (z-index: 1)
- **Cursor** — custom glow radial cursor (z-index: 99998)
- **ScrollProgress** — 1px white line at top of viewport (z-index: 9999)

---

## Component Breakdown

### `Navbar.js`
- Fixed, transparent navbar that gains a backdrop on scroll (`scrolled` class added at 60px).
- Logo on left: "Shreeji Studio" + subtitle "Photography by Chirag Bhavsar".
- Navigation links: **Portfolio**, **About**, **Services**, **Contact** (Contact styled as CTA button).
- Hamburger button rendered for mobile (menu toggle logic is CSS-ready).

---

### `Featured.js` + `CircularGallery.js`
The most technically complex section — a **WebGL powered infinite scroll gallery**.

**`CircularGallery.js`** is a self-contained OGL (WebGL) component:
- Renders images as 3D planes arranged along a curved arc (`bend` parameter).
- Custom GLSL shaders for: image cover-fit, rounded corners (`roundedBoxSDF`), transparency.
- Infinite scroll with seamless wrapping — images duplicate and teleport to maintain continuity.
- Supports **mouse drag**, **touch swipe**, and **horizontal scroll wheel** input.
- Auto-plays slowly on load (starts at a mid-scroll position and decelerates to a gentle coast).
- Text labels rendered via Canvas 2D API, baked into WebGL textures.
- Fully responsive — resizes handler re-calculates projection and plane scales.
- Clean teardown via `destroy()` — removes all event listeners and the WebGL canvas.

**Props accepted by `CircularGallery`:**

| Prop | Default | Description |
|---|---|---|
| `items` | picsum set | Array of `{ image, text }` objects |
| `bend` | `3` | Arc curvature. Negative = curve up, Positive = curve down |
| `textColor` | `#ffffff` | Label text color |
| `borderRadius` | `0.05` | Rounded corner amount (GLSL SDF) |
| `font` | `bold 30px Figtree` | Canvas text font string |
| `scrollSpeed` | `2` | Drag scroll multiplier |
| `scrollEase` | `0.05` | Lerp ease factor (lower = slower deceleration) |

In `Featured.js` the gallery is configured with `bend={-1}` (subtle upward arc) and `scrollSpeed={2}`.

---

### `Portfolio.js`
Category-card grid that navigates to dedicated gallery pages:

- Renders 5 category cards: **Wedding**, **Interior**, **Product**, **Corporate**, **Events**.
- Each card has a cover image, overlay, category name, and descriptor.
- **Clicking a card** calls `navigate(`/portfolio/${category}`)` — routing to the full `CategoryPage`.
- No inline gallery or lightbox — those live in the dedicated `CategoryPage`.

---

### `About.js`
Split-layout photographer bio section:

- **Left column**: Section label, heading `Chirag Bhavsar`, bio paragraph (25+ years narrative).
- **Right column (desktop)**: Portrait placeholder with glow effect decorative frame.
- **Stats row**: 25+ Years Experience | 2K+ Projects Done | 98% Client Satisfaction.
- **Responsive**: Mobile layout stacks content with a compact photo+stats side-by-side row.
- Reveal-on-scroll animations with staggered `reveal-delay-*` classes.

---

### `Services.js`
Four service offering cards that navigate to dedicated service pages:

| Service | Slug |
|---|---|
| **Wedding Photography** | `wedding-photography` |
| **Product Shoots** | `product-shoots` |
| **Interior Photography** | `interior-photography` |
| **Corporate Shoots** | `corporate-shoots` |

Each card has a name, description, and "View Details →" arrow link. **Clicking a card** calls `navigate(`/services/${slug}`)`.

---

### `Contact.js`
Booking-focused contact section with two interaction paths:

**Form fields:**
- Name (text input)
- Phone Number (tel input)
- Project description (textarea)
- "Book Your Shoot" submit button

**Direct contact buttons:**
- **WhatsApp Us** — `https://wa.me/919979886815` (opens WhatsApp chat directly)
- **Call Now** — `tel:+919979886815` (initiates a phone call on mobile)

---

### `Footer.js`
Split into two **named exports** for flexible layout positioning:

**`FooterSocials`** — "Stay Connected" section with social cards:
- Instagram (`@chiragbhavsarphotography`)
- WhatsApp (`+91 99798 86815`)
- Phone (`+91 99798 86815`)
- Email (`cbhavsar36@gmail.com`)

Each card links to the real platform (Instagram opens the profile, WhatsApp opens a chat, etc.).

**`FooterCopyright`** — copyright bar:
- "© {year} Shreeji Studio. All rights reserved. Chirag Bhavsar Photography."
- "Capturing Moments. Creating Timeless Stories."

---

### `Hero.js` *(built, not currently mounted)*
A full-screen hero section intended as an alternative landing:
- Eyebrow line: "Est. 1999 · Ahmedabad, India".
- Large display title **Shreeji Studio**, tagline, and a "View Portfolio" CTA anchor.
- Animated scroll indicator ("Scroll" text + vertical line).
- Currently not used in `App.js` — the `Featured` WebGL gallery serves as the landing instead.

---

### `Cursor.js`
- Tracks `mousemove` events and positions a 300×300px radial gradient blob.
- Uses `mix-blend-mode: screen` so it subtly illuminates content on hover without being intrusive.
- Fixed positioned, pointer-events none — invisible to click detection.

---

### `ScrollProgress.js`
- Listens to `window.scroll` events and calculates `scrollY / (documentHeight - viewportHeight) * 100`.
- Renders a 1px fixed bar at the top of the viewport that grows from left to right.

---

## Page Components

### `CategoryPage.js` — `/portfolio/:category`

A dedicated full-page gallery for each portfolio category.

**Features:**
- **Full-bleed hero** with background image (fades in on load), breadcrumb label, and category title.
- **Masonry gallery** — CSS columns layout showing 12 images per category with captions on hover.
- **Lightbox** — full-screen overlay with left/right navigation (chevrons, arrow keys, Escape to close).
- **Back button** — returns to home page `/#portfolio` section.
- **Global overlays** — includes Navbar, Cursor, ScrollProgress, and grain overlay.
- **404 handling** — shows "CATEGORY NOT FOUND" with a back button for invalid slugs.

**Supported categories:** `wedding`, `interior`, `product`, `corporate`, `events` (each with 12 curated Unsplash images).

---

### `ServicePage.js` — `/services/:slug`

A detailed service information page with booking CTA.

**Sections:**
1. **Hero** — full-bleed background image with service label and title.
2. **Intro paragraph** — narrative description of the service.
3. **"At a Glance" grid** — 6-cell detail grid showing: shoot duration, deliverables, turnaround time, ideal clients, format, and setup/equipment.
4. **"What's Included" list** — 10-item checklist of service deliverables.
5. **CTA section** — "Ready to begin?" heading with a **WhatsApp booking button** linking to `wa.me/919979886815`.

**Supported services:** `wedding-photography`, `product-shoots`, `interior-photography`, `corporate-shoots`.

**404 handling** — shows "SERVICE NOT FOUND" with a back button for invalid slugs.

---

### `Pages.css`

Shared stylesheet for both page components:
- Hero section (parallax-style background, gradient overlays, label + title typography)
- Back button styling
- Masonry gallery layout (CSS columns, hover captions)
- Lightbox overlay (backdrop blur, navigation buttons)
- Service detail grid (responsive 2/3-column layout)
- Includes list and CTA section
- WhatsApp button with icon styling

---

## Global UI Features

### Reveal-on-Scroll Animations
Set up in `HomePage` using the **Intersection Observer API**:
- Any element with class `reveal` starts invisible and translated down 50px.
- When 10% of the element enters the viewport (with a −60px bottom margin), class `visible` is added.
- Transition: `opacity` and `transform` over 0.9s with a custom cubic-bezier easing.
- Staggered delays via utility classes: `reveal-delay-1` through `reveal-delay-4`.

### Film Grain Overlay
- A `.grain` div sits fixed over the entire page.
- Uses an inline SVG `<feTurbulence>` noise filter as a `background-image`.
- Animated at 0.5s intervals via `steps(1)` timing to simulate real film grain jitter.
- Opacity: 0.025 — barely visible but adds cinematic texture.

### CSS Design Tokens (`:root`)

```css
--black: #000000
--white: #ffffff
--gray-100 through --gray-900   /* neutral scale */
--glow: rgba(255,255,255,0.08)
--glow-strong: rgba(255,255,255,0.15)
--font-display: 'Cormorant Garamond', serif
--font-heading: 'Playfair Display', serif
--font-body: 'Montserrat', sans-serif
```

---

## Typography & Design Tokens

Three font families from Google Fonts, each with a specific role:

| Variable | Font | Use |
|---|---|---|
| `--font-display` | Cormorant Garamond | Hero titles, pull quotes, editorial emphasis |
| `--font-heading` | Playfair Display | Section headings (`h2`, `h3`) |
| `--font-body` | Montserrat (weight 200–600) | Body copy, labels, navigation, form fields |

**Weights loaded**: Cormorant (300, 400, 500, 600 + italics) · Playfair (400, 700 + italic) · Montserrat (200–600)

---

## Getting Started

### Prerequisites
- **Node.js** ≥ 16
- **npm** ≥ 8

### Installation

```bash
# Clone or navigate to the project folder
cd shreeji-studio

# Install dependencies
npm install

# Start the development server
npm start
```

The site will open at `http://localhost:3000` with hot-reload enabled.

### Production Build

```bash
npm run build
```

Outputs an optimised static bundle in the `/build` folder, ready to deploy to any static host (Vercel, Netlify, GitHub Pages, Firebase Hosting, etc).

---

## Customisation Guide

### 1. Update contact number
The real number `919979886815` is already wired into `Contact.js`, `Footer.js`, and `ServicePage.js`. To change it, search and replace across these files:
```jsx
href="https://wa.me/91XXXXXXXXXX"   // WhatsApp
href="tel:+91XXXXXXXXXX"            // Call
```

### 2. Update social media links
In `src/components/Footer.js`, the `socials` array contains real links for Instagram, WhatsApp, Phone, and Email. Update any handles or URLs as needed.

### 3. Replace gallery images
**Featured section (WebGL gallery)** — in `CircularGallery.js`, replace the `defaultItems` array:
```js
const defaultItems = [
  { image: 'YOUR_IMAGE_URL', text: 'Category Label' },
  // ...
];
```
Or pass a custom `items` prop from `Featured.js`.

**Portfolio categories** — in `pages/CategoryPage.js`, update the `categoryData` object with real image URLs and captions for each category.

**Home page category cards** — in `components/Portfolio.js`, update the `categoryCards` array cover images.

### 4. Replace the About portrait
In `About.js`, replace the `.about-frame` / `.about-visual-text` placeholder with an actual `<img>` tag pointing to Chirag's portrait.

### 5. Add a new portfolio category
1. Add a new entry to `categoryData` in `pages/CategoryPage.js` with `label`, `title`, `heroImg`, and `images`.
2. Add a matching card to `categoryCards` in `components/Portfolio.js`.

### 6. Add a new service
1. Add a new entry to `serviceData` in `pages/ServicePage.js` with `label`, `title`, `heroImg`, `intro`, `includes`, and `details`.
2. Add a matching card to the `services` array in `components/Services.js`.

### 7. Adjust the WebGL gallery bend
In `Featured.js`:
```jsx
<CircularGallery bend={-1} />   // negative = arc upward
```
Try values between `-3` and `3` for different curvature effects.

### 8. Enable the Hero section
Import and mount `Hero` in `App.js` above `Featured` if you prefer a text-first landing:
```jsx
import Hero from './components/Hero';
// Inside <div className="app">:
<Navbar />
<Hero />      {/* add this line */}
<Featured />
```

---

## Available Scripts

| Command | Description |
|---|---|
| `npm start` | Start local dev server at http://localhost:3000 |
| `npm run build` | Build optimised production bundle to `/build` |

---

## Browser Support (browserslist)

**Production**: `> 0.2%`, `not dead`, `not op_mini all`  
**Development**: Last 1 version of Chrome, Firefox, Safari

> [!NOTE]
> The WebGL CircularGallery requires a browser that supports WebGL 1.0 — all modern browsers qualify. It degrades gracefully (blank canvas) in unsupported environments.

---

## Credits & Attribution

| Item | Source |
|---|---|
| WebGL carousel technique | Custom OGL implementation |
| Placeholder images | [Unsplash](https://unsplash.com) / [picsum.photos](https://picsum.photos) |
| Fonts | [Google Fonts](https://fonts.google.com) |
| OGL (WebGL library) | [github.com/oframe/ogl](https://github.com/oframe/ogl) |
| React Router | [reactrouter.com](https://reactrouter.com) |
| Photography & Brand | **Chirag Bhavsar / Shreeji Studio** |

---

*© 2026 Shreeji Studio. All rights reserved.*
