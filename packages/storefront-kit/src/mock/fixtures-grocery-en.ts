import type { Category, ContentPage, FoodInfo, Post } from "../types.js";
import { EN_VIEW_LABEL, buildFixtureProduct, countProducts, type FixtureSpec } from "./fixture-builder.js";
import { placeholderImage } from "./placeholder.js";

/**
 * Synthetic US grocery catalogue (family `harvest`, showcase shop "Greenfold Market", PRD-012): local fresh produce and
 * pantry with delivery windows. English, USD, weights in lb/oz, fictional farms. Nutrition values illustrative. Deterministic.
 */

const PRODUCER = "Greenfold Market, 123 Example Road, Springfield, USA (fictional)";

function food(ingredients: string, allergens: string[], kcal: number, net: string, storage: string): FoodInfo {
  return {
    ingredients,
    allergens,
    nutritionBasis: "100 g",
    nutrition: [
      { label: "Calories", value: `${kcal}` },
      { label: "Total fat", value: "—" },
      { label: "Saturated fat", value: "—" },
      { label: "Total carbohydrate", value: "—" },
      { label: "Total sugars", value: "—" },
      { label: "Protein", value: "—" },
      { label: "Sodium", value: "—" },
    ],
    netQuantity: net,
    storage,
    producer: PRODUCER,
  };
}

export const categories: Category[] = [
  { id: "g-vegetables", slug: "vegetables", name: "Vegetables", description: "Picked the day before delivery.", productCount: 0, image: placeholderImage("Vegetables", 100, "basket", 800, 800, true) },
  { id: "g-fruit", slug: "fruit", name: "Fruit", description: "Seasonal fruit from local orchards.", productCount: 0, image: placeholderImage("Fruit", 10, "fruit", 800, 800, true) },
  { id: "g-bakery", slug: "bakery", name: "Bakery", description: "Sourdough baked every morning.", productCount: 0, image: placeholderImage("Bakery", 35, "loaf", 800, 800, true) },
  { id: "g-dairy", slug: "dairy-eggs", name: "Dairy & eggs", description: "Milk, butter, cheese and eggs from small local farms.", productCount: 0, image: placeholderImage("Dairy and eggs", 200, "bottle", 800, 800, true) },
  { id: "g-pantry", slug: "pantry", name: "Pantry", description: "Honey, nut butters, grains and oils.", productCount: 0, image: placeholderImage("Pantry", 40, "box", 800, 800, true) },
  { id: "g-boxes", slug: "produce-boxes", name: "Produce boxes", description: "A week of seasonal produce, ready to go.", productCount: 0, image: placeholderImage("Produce boxes", 90, "box", 800, 800, true) },
];

const cert = (organic: boolean): [string, string, string, string] => ["certification", "Certification", organic ? "organic" : "conventional", organic ? "Organic" : "Conventional"];
const diet = (v: "vegan" | "vegetarian"): [string, string, string, string] => ["diet", "Diet", v, v === "vegan" ? "Vegan" : "Vegetarian"];
const glutenFree: [string, string, string, string] = ["diet", "Diet", "gluten-free", "Gluten-free"];

const specs: FixtureSpec[] = [
  { id: "g01", name: "Heirloom Tomatoes", category: "g-vegetables", price: 4.99, measure: { size: 1, unit: "lb" }, shape: "fruit", hue: 355, vivid: true, badges: ["seasonal"], rating: [4.8, 120], summary: "1 lb, mixed varieties, vine-ripened.", specs: [["Weight", "1 lb"], ["Grown", "Within 50 miles"]], related: ["g02", "g08"], attributes: [cert(false), diet("vegan"), glutenFree] },
  { id: "g02", name: "Persian Cucumbers", category: "g-vegetables", price: 3.49, measure: { size: 1, unit: "lb" }, shape: "fruit", hue: 110, vivid: true, rating: [4.6, 64], summary: "1 lb, crunchy and thin-skinned. No peeling needed.", specs: [["Weight", "1 lb"]], related: ["g01"], attributes: [cert(false), diet("vegan"), glutenFree] },
  { id: "g03", name: "Organic Rainbow Carrots", category: "g-vegetables", price: 3.99, measure: { size: 2, unit: "lb" }, shape: "fruit", hue: 28, vivid: true, badges: ["bestseller"], rating: [4.7, 88], summary: "2 lb bag, certified organic.", specs: [["Weight", "2 lb"], ["Certification", "USDA Organic (fictional certificate)"]], related: ["g02"], attributes: [cert(true), diet("vegan"), glutenFree] },
  { id: "g04", name: "Honeycrisp Apples", category: "g-fruit", price: 5.49, measure: { size: 2, unit: "lb" }, shape: "fruit", hue: 5, vivid: true, badges: ["bestseller"], rating: [4.8, 210], summary: "2 lb bag, sweet-tart and very crisp.", specs: [["Weight", "2 lb"]], related: ["g05", "g12"], attributes: [cert(false), diet("vegan"), glutenFree] },
  { id: "g05", name: "Bartlett Pears", category: "g-fruit", price: 4.29, compareAt: 4.99, measure: { size: 2, unit: "lb" }, shape: "fruit", hue: 65, vivid: true, badges: ["sale"], rating: [4.5, 41], summary: "2 lb bag. Ripen on the counter in 2–3 days.", specs: [["Weight", "2 lb"]], related: ["g04"], attributes: [cert(false), diet("vegan"), glutenFree] },
  { id: "g06", name: "Organic Blueberries", category: "g-fruit", price: 5.99, measure: { size: 0.375, unit: "lb" }, shape: "fruit", hue: 235, vivid: true, badges: ["seasonal", "new"], rating: [4.9, 57], summary: "6 oz clamshell.", specs: [["Weight", "6 oz"]], related: ["g04"], attributes: [cert(true), diet("vegan"), glutenFree] },
  { id: "g07", name: "Country Sourdough Loaf", category: "g-bakery", price: 8.5, measure: { size: 1.5, unit: "lb" }, shape: "loaf", hue: 30, vivid: true, badges: ["bestseller"], rating: [4.9, 302], summary: "1.5 lb, naturally leavened, baked at 5 a.m.", specs: [["Weight", "1.5 lb"], ["Baked", "Daily at 5 a.m."]], related: ["g08", "g09"], attributes: [cert(true), diet("vegan")], foodInfo: food("organic wheat flour, water, organic whole wheat flour, sea salt. Contains: wheat. Made in a facility that also processes sesame.", ["wheat", "sesame"], 250, "1.5 lb (680 g)", "Store at room temperature in a paper bag. Best within 4 days, or slice and freeze.") },
  { id: "g08", name: "Cultured Butter", category: "g-dairy", price: 6.99, measure: { size: 0.5, unit: "lb" }, shape: "box", hue: 50, vivid: true, rating: [4.7, 95], summary: "8 oz, slow-cultured from local cream.", specs: [["Weight", "8 oz"]], related: ["g07"], attributes: [cert(false), diet("vegetarian"), glutenFree], foodInfo: food("pasteurized cream (milk), cultures. Contains: milk.", ["milk"], 717, "8 oz (227 g)", "Keep refrigerated at 34–40 °F.") },
  { id: "g09", name: "Pasture-Raised Eggs, Dozen", category: "g-dairy", price: 7.49, shape: "box", hue: 45, vivid: true, badges: ["new"], rating: [4.8, 138], summary: "12 large brown eggs from hens on pasture.", specs: [["Size", "Large"], ["Count", "12"]], related: ["g07", "g08"], attributes: [cert(false), diet("vegetarian"), glutenFree], foodInfo: food("eggs. Contains: eggs.", ["eggs"], 143, "12 large eggs", "Keep refrigerated at 34–40 °F.") },
  { id: "g10", name: "Wildflower Honey", category: "g-pantry", price: 11.99, measure: { size: 1, unit: "lb" }, shape: "bottle", hue: 42, vivid: true, rating: [4.9, 76], summary: "16 oz jar, raw and unfiltered.", specs: [["Net weight", "16 oz"]], related: ["g11"], attributes: [cert(false), diet("vegetarian"), glutenFree], foodInfo: food("raw wildflower honey.", [], 304, "16 oz (454 g)", "Store at room temperature. Crystallizes naturally; warm gently to liquefy. Do not feed to infants under 1 year.") },
  { id: "g11", name: "Sunflower Seed Butter", category: "g-pantry", price: 8.49, measure: { size: 1, unit: "lb" }, shape: "bottle", hue: 38, vivid: true, badges: ["new"], rating: [4.6, 44], summary: "16 oz. Peanut-free and tree-nut-free.", specs: [["Net weight", "16 oz"], ["Facility", "Free from peanuts, tree nuts and sesame"]], related: ["g10"], attributes: [cert(false), diet("vegan"), glutenFree], foodInfo: food("roasted sunflower seeds, sea salt.", [], 617, "16 oz (454 g)", "Store at room temperature. Stir before use; refrigerate after opening.") },
  { id: "g12", name: "Weekly Produce Box, Medium", category: "g-boxes", price: 39, shape: "basket", hue: 95, vivid: true, badges: ["bestseller"], rating: [4.8, 176], summary: "About 15 lb of seasonal vegetables and fruit for 2–3 people.", specs: [["Weight", "About 15 lb"], ["Contents", "Changes weekly; we email the list the day before delivery"]], related: ["g13", "g04"], attributes: [cert(false), diet("vegan"), glutenFree] },
  { id: "g13", name: "Organic Produce Box, Large", category: "g-boxes", price: 59, shape: "basket", hue: 120, vivid: true, badges: ["new"], rating: [4.7, 52], summary: "About 22 lb of certified organic produce only.", specs: [["Weight", "About 22 lb"]], related: ["g12"], attributes: [cert(true), diet("vegan"), glutenFree] },
];

export const products = specs.map((s) => buildFixtureProduct({ ...s, extraShapes: ["basket", s.shape] }, "USD", EN_VIEW_LABEL));
countProducts(categories, products);

export const pages: ContentPage[] = [
  { slug: "about", title: "About the market", body: "A fictional local market used as factory test data. Placeholder text." },
  { slug: "shipping-returns", title: "Delivery", body: "We deliver with our own vans in a 2-hour window you choose. $35 minimum order. Free delivery over $75. Pickup at the market is free. Placeholder text." },
  { slug: "contact", title: "Contact", body: "123 Example Road, Springfield, USA. Placeholder text." },
  { slug: "terms", title: "Terms of service", body: "Placeholder terms for a fictional store." },
  { slug: "privacy", title: "Privacy policy", body: "Placeholder privacy policy for a fictional store." },
];

export const posts: Post[] = [
  { slug: "whats-in-season", title: "What's in season this week", excerpt: "December: winter squash, root vegetables and storage apples.", publishedAt: "2026-12-01", image: placeholderImage("In season", 100, "basket", 800, 560, true) },
  { slug: "sourdough-starter", title: "Sourdough starter from scratch", excerpt: "Flour, water and five days of patience.", publishedAt: "2026-11-05", image: placeholderImage("Sourdough", 30, "loaf", 800, 560, true) },
  { slug: "storing-produce", title: "How to store produce in winter", excerpt: "Fridge, pantry or garage?", publishedAt: "2026-10-18", image: placeholderImage("Vegetables", 28, "fruit", 800, 560, true) },
];
