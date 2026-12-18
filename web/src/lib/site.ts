/**
 * Business details shown in the footer, on the contact and policy pages, and in
 * search results. Fill in every "TODO:" before launch: `npm run launch-check`
 * fails while any is left. Razorpay asks for these pages when activating payments,
 * and FSSAI rules require the licence number on the website.
 */
export const BUSINESS = {
  brand: "MasalaKit",
  /** registered name on your FSSAI licence / GST, e.g. "Ghar Ka Masala Foods LLP" */
  legalName: "TODO: registered business name",
  address: "TODO: registered address with pincode",
  email: "TODO: support email",
  /** shown as +91 …; digits only */
  phone: "TODO: support phone (10 digits)",
  /** WhatsApp chat for help and refunds: country code + number, digits only */
  whatsapp: "TODO: whatsapp number e.g. 919876543210",
  /** 14 digits, from foscos.fssai.gov.in */
  fssai: "TODO: FSSAI licence number",
  /** leave empty if not GST registered */
  gstin: "",
  /** Consumer Protection (E-Commerce) Rules 2020: a named grievance officer */
  grievanceOfficer: "TODO: grievance officer name",
  /** courts for the terms of use */
  jurisdictionCity: "TODO: city",
  /** where we deliver: shown on the shipping policy */
  deliveryAreas: "TODO: cities or pincodes you deliver to",
  /** how long an order takes, shown on the shipping policy */
  deliveryTime: "Orders are packed within 1 working day and delivered in 1–3 days.",
  /** date of the current policy text */
  policiesUpdated: "2026-12-18",
};

/** Public origin, used for canonical links, the sitemap and packet QR codes. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export const isTodo = (v: string) => v.startsWith("TODO:");

export const whatsappLink = (text?: string) =>
  isTodo(BUSINESS.whatsapp) ? null : `https://wa.me/${BUSINESS.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
