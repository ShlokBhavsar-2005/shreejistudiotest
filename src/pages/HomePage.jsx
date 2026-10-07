import AboutSection from '../sections/AboutSection.jsx';
import ContactSection from '../sections/ContactSection.jsx';
import FeaturedSection from '../sections/featured/FeaturedSection.jsx';
import IntroOverlay from '../sections/IntroOverlay.jsx';
import PortfolioSection from '../sections/PortfolioSection.jsx';
import ServicesSection from '../sections/ServicesSection.jsx';

export default function HomePage() {
  return (
    <>
      <IntroOverlay />
      <FeaturedSection />
      <PortfolioSection />
      <AboutSection />
      <ServicesSection />
      <ContactSection />
    </>
  );
}
