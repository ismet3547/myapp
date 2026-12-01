export const brand = {
  name: "MyApp",
  tagline: "Your work. Your space. Your business.",
  description: "Showcase your work, share your skills, promote your products and turn visitors into customers — all through one personal link.",
  proPrice: 9,
};

export const sections = ["work", "services", "products", "about"] as const;
export const sectionNames = { work: "Work", services: "Services", products: "Products", about: "About" };
export const availability = {
  accepting: "Accepting new clients",
  appointment: "Available by appointment",
  unavailable: "Currently unavailable",
  commissions: "Open for commissions",
};
export const contactKinds = ["email", "phone", "whatsapp", "website"] as const;
export const actions = ["booking", "quote", "products", "contact", "website", "whatsapp", "email", "phone"] as const;
export const actionLabels = {
  booking: "Request a booking", quote: "Request a quote", products: "View products", contact: "Get in touch",
  website: "Visit website", whatsapp: "WhatsApp", email: "Send an email", phone: "Call",
};
export const inquiryNames = { booking: "Booking", quote: "Quote", product: "Product", contact: "Contact" };
export const reportReasons = {
  spam: "Spam", impersonation: "Impersonation", inappropriate: "Inappropriate content",
  copyright: "Copyright violation", fraud: "Fraud or misleading content", other: "Other",
};
export const uploadLimit = 10_000_000;
export const imageLimit = 10;
export const imageWidths = [320, 640, 1280, 1920] as const;
export type ImageWidth = typeof imageWidths[number];
export const stagingBucket = "myapp-staging";
export const imageBucket = "myapp-images";
export const galleryPageSize = 12;
export const listPageSize = 24;
export const reservedUsernames = new Set([
  "admin", "api", "auth", "billing", "dashboard", "examples", "features", "forgot-password", "login", "logout",
  "onboarding", "pricing", "privacy", "register", "reset-password", "support", "terms", "_next", "assets", "demo",
  "images", "media", "sitemap", "sitemaps", "robots", "favicon", "internal",
]);

export function imageSrc(id: string, width: ImageWidth = 640) {
  return "/api/media/" + id + "/" + width;
}
