// Site-wide details used by the navbar and footer (footer-only links live in Footer.tsx).
// Update contact info and links here — they change everywhere.

export const site = {
  name: "Moksha Voyage",
  tagline: "Compassionate Support for the Final Journey",
  description:
    "Moksha Voyage provides compassionate funeral, cremation and repatriation services with complete end-to-end support for rituals and antim sanskar as per Hindu traditions.",
  phone: "+91 9220147229",
  phoneHref: "tel:+919220147229",
  email: "info@mokshavoyage.in",
};

export type NavLink = {
  label: string;
  href: string;
  children?: { label: string; href: string }[];
};

export const serviceNavChildren: NonNullable<NavLink["children"]> = [
  { label: "All Services", href: "/services" },
  { label: "Transportation & Repatriation", href: "/services/transportation-and-repatriation" },
  { label: "Mortuary & Preservation", href: "/services/mortuary-preservation" },
  { label: "Cremation & Antim Sanskar", href: "/services/cremation-antim-sanskar" },
  { label: "Religious Rituals & Ceremonies", href: "/services/religious-rituals-ceremonies" },
  { label: "Documentation & Legal Assistance", href: "/services/documentation-legal-assistance" },
  { label: "Family Assistance & Coordination", href: "/services/family-assistance-coordination" },
  { label: "Pandit / Purohit Support", href: "/services/pandit-purohit-support" },
  { label: "Asthi Visarjan", href: "/services/asthi-visarjan" },
  { label: "Pind Daan", href: "/services/pind-daan" },
  { label: "Tarpan", href: "/services/tarpan" },
  { label: "Shradh", href: "/services/shradh" },
  { label: "Terahvi (13th Day) & Barsi", href: "/services/terahvi-barsi" },
  { label: "International Repatriation", href: "/services/international-repatriation" },
  { label: "Floral Decoration & Venue", href: "/services/floral-decoration-venue" },
  { label: "Brahmin Bhoj & Catering", href: "/services/brahmin-bhoj-catering" },
  { label: "Travel & Accommodation", href: "/services/travel-and-accommodation" },
  { label: "Live Streaming & Memorial", href: "/services/live-streaming-memorial" },
  { label: "Pre-Planning Assistance", href: "/services/pre-planning-assistance" },
];

export const preBookingNavChildren: NonNullable<NavLink["children"]> = [
  { label: "Pre-Booking", href: "/pre-booking" },
  { label: "Pre-Booking Registration", href: "/pre-booking-registration" },
  { label: "Samman Sewa", href: "/services/samman-sewa" },
  { label: "Shraddha Sewa", href: "/services/shraddha-sewa" },
  { label: "Moksha Sankalp Sewa", href: "/services/moksha-sankalp-sewa" },
  { label: "Antim Sanskar & Funeral", href: "/services/cremation-antim-sanskar" },
  { label: "Asthi & Sacred Immersion", href: "/services/asthi-visarjan" },
  { label: "Post-Cremation Rituals", href: "/services/terahvi-barsi" },
  { label: "Spiritual Pooja & Paath", href: "/services/pandit-purohit-support" },
  { label: "Monthly & Annual Rituals", href: "/services/shradh" },
  { label: "Family & Ritual Coordination", href: "/services/family-assistance-coordination" },
];

export const navLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "About Us", href: "/about-us" },
  { label: "Our Services", href: "/services", children: serviceNavChildren },
  { label: "International", href: "/international" },
  { label: "Pre-Booking", href: "/pre-booking", children: preBookingNavChildren },
  // Hidden from the menu for now (pages still exist): Process, Service Areas
  // { label: "Process", href: "/how-it-works" },
  // { label: "Service Areas", href: "/service-areas" },
  { label: "Blog", href: "/resources" },
  { label: "Media", href: "/media" },
  { label: "Career", href: "/careers" },
  { label: "Contact Us", href: "/contact-us" },
  { label: "Volunteer", href: "/volunteer" },
  { label: "Donate", href: "/donate" },
];

// Social profiles (footer + floating buttons). `icon`: Flaticon name, or
// "facebook-f" / "linkedin-in" for the SVG letter marks (see components/ui/SocialIcon).
// `color` = brand colour used by the floating buttons.
// A button shows only when its href is a real profile (https://www.facebook.com/<page>); these bare homepages are
// placeholders, so the buttons stay hidden until the profile links are entered in Pages & CMS (lib/useSite.ts).
export const socialLinks = [
  { label: "Facebook", href: "https://www.facebook.com/mokshavoyage.in", icon: "facebook-f", color: "#1877f2" },
  { label: "Instagram", href: "https://www.instagram.com/mokshavoyage.in/", icon: "fi-brands-instagram", color: "#e1306c" },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/moksha-voyage/", icon: "linkedin-in", color: "#0a66c2" },
  { label: "YouTube", href: "https://www.youtube.com/@MokshaVoyage", icon: "fi-brands-youtube", color: "#ff0000" },
];

// WhatsApp chat link (same number as `site.phone`).
export const whatsappHref =
  "https://wa.me/919220147229?text=" + encodeURIComponent("Hello Moksha Voyage, I need assistance.");
