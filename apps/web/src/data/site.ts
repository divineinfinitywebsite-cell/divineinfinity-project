export interface WhatsAppConfig {
  /** Digits only, with country code (wa.me format): no "+", spaces or dashes. */
  number: string;
  /** Pre-filled message. Empty string = no pre-filled text. */
  message: string;
  /** Accessible name of the button. */
  label: string;
  /** Accessible name of the floating region. */
  regionLabel: string;
}

// TODO(client): confirm the real WhatsApp number (with country code) and the pre-filled message.
const whatsapp: WhatsAppConfig = {
  number: "919876543210",
  message: "",
  label: "Chat with us on WhatsApp",
  regionLabel: "Quick contact",
};

export const siteConfig = {
  name: "Divine Infinity Numerology",
  logo: {
    src: "/images/layout/logo.png",
    alt: "Divine Infinity Numerology logo",
  },
  login: {
    label: "Login",
    href: process.env.NEXT_PUBLIC_LMS_URL || "http://localhost:3001/login",
  },
  whatsapp,
  decor: {
    sky: { src: "/images/shared/menu-bg.png" },
    ornament: { src: "/icons/ornament.svg", width: 120, height: 11.41 },
    sectionOrnament: { src: "/icons/section-ornament.svg", width: 362, height: 32.76 },
    sectionOrnamentGold: { src: "/icons/section-ornament-gold.svg", width: 362, height: 34.42 },
    // Laurels: rotated Figma groups exported with the rotation baked in (bounding box 25.8 x 52.28).
    laurelLeft: { src: "/icons/laurel-left.svg", width: 25.8, height: 52.28 },
    laurelRight: { src: "/icons/laurel-right.svg", width: 25.8, height: 52.28 },
  },
} as const;
