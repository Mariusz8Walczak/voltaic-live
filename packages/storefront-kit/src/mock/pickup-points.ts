import type { PickupPoint } from "../types.js";

/** Fictional lockers for the mock backend (codes start with "DEMO", they do not exist at InPost). */
export const MOCK_PICKUP_POINTS: readonly PickupPoint[] = [
  { id: "DEMO01M", name: "Paczkomat DEMO01M", street: "ul. Floriańska 12", postcode: "31-021", city: "Kraków", description: "przy wejściu do pasażu", open247: true },
  { id: "DEMO02M", name: "Paczkomat DEMO02M", street: "ul. Kalwaryjska 40", postcode: "30-504", city: "Kraków", description: "parking sklepu spożywczego", open247: true },
  { id: "DEMO03A", name: "Paczkomat DEMO03A", street: "ul. Marszałkowska 100", postcode: "00-026", city: "Warszawa", description: "przy stacji metra", open247: true },
  { id: "DEMO04A", name: "Paczkomat DEMO04A", street: "ul. Grójecka 75", postcode: "02-094", city: "Warszawa", description: "w galerii, poziom 0", open247: false },
  { id: "DEMO05G", name: "Paczkomat DEMO05G", street: "ul. Grunwaldzka 82", postcode: "80-244", city: "Gdańsk", description: "obok apteki", open247: true },
  { id: "DEMO06W", name: "Paczkomat DEMO06W", street: "ul. Świdnicka 30", postcode: "50-068", city: "Wrocław", description: "przy przystanku", open247: true },
  { id: "DEMO07P", name: "Paczkomat DEMO07P", street: "ul. Półwiejska 2", postcode: "61-888", city: "Poznań", description: "przy wejściu od parkingu", open247: true },
  { id: "DEMO08L", name: "Paczkomat DEMO08L", street: "ul. Piotrkowska 150", postcode: "90-063", city: "Łódź", description: "w bramie kamienicy", open247: false },
];

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase();

/** Every word of the query must appear in the point's code, city, postcode or street. Max 10 results. */
export function searchMockPickupPoints(text: string): PickupPoint[] {
  const words = fold(text).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return MOCK_PICKUP_POINTS.filter((p) => {
    const hay = fold(`${p.id} ${p.city} ${p.postcode} ${p.street}`);
    return words.every((w) => hay.includes(w));
  }).slice(0, 10);
}
