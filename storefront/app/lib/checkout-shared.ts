import type { ContactInput } from "@voltaic/commerce-client-saleor";

/** Checkout form data and validation shared by the server action and the browser (no server-only imports here). */

export const US_STATES: [string, string][] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"], ["CO", "Colorado"], ["CT", "Connecticut"],
  ["DE", "Delaware"], ["DC", "District of Columbia"], ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"], ["ME", "Maine"], ["MD", "Maryland"],
  ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"], ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"],
  ["NV", "Nevada"], ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"], ["NC", "North Carolina"],
  ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"], ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"],
  ["SD", "South Dakota"], ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"], ["WA", "Washington"],
  ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
];

export type ContactForm = Omit<ContactInput, "country">;
export type FieldErrors = Partial<Record<keyof ContactForm, string>>;

/** Server-side validation (the browser checks too, but this is the one that counts). */
export function validateContact(f: Partial<ContactForm>): FieldErrors {
  const e: FieldErrors = {};
  const req = (k: keyof ContactForm, label: string) => {
    if (!String(f[k] ?? "").trim()) e[k] = `Enter your ${label}.`;
  };
  req("email", "email address");
  req("firstName", "first name");
  req("lastName", "last name");
  req("streetAddress1", "street address");
  req("city", "city");
  req("countryArea", "state");
  req("postalCode", "ZIP code");
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = "Enter an email address like name@example.com.";
  if (f.postalCode && !/^\d{5}(-\d{4})?$/.test(f.postalCode.trim())) e.postalCode = "Enter a 5-digit ZIP code, for example 43215.";
  if (f.countryArea && !US_STATES.some(([c]) => c === f.countryArea)) e.countryArea = "Choose a state.";
  if (f.phone && !/^\+?[\d\s().-]{7,20}$/.test(f.phone)) e.phone = "Enter a phone number with area code, or leave it empty.";
  return e;
}

/** Saleor address-validation field names -> our form fields. */
export function saleorFieldToForm(field: string | null | undefined): keyof ContactForm | undefined {
  const map: Record<string, keyof ContactForm> = {
    email: "email", firstName: "firstName", lastName: "lastName", streetAddress1: "streetAddress1", streetAddress2: "streetAddress2",
    city: "city", postalCode: "postalCode", countryArea: "countryArea", phone: "phone",
  };
  return field ? map[field] : undefined;
}

