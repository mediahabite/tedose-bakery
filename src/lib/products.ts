export type CategorySlug =
  | "artisan-breads"
  | "specialty-cakes"
  | "gourmet-doughnuts"
  | "french-pastries"
  | "sweet-tarts"
  | "fresh-cookies";

export type Category = {
  slug: CategorySlug;
  name: string;
  image: string;
};

export type ProductOption = {
  id: string;
  label: string;
  price: number; // Naira
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: CategorySlug;
  image: string;
  price: number; // Naira, used when the product has no options
  compareAt?: number; // original price, shows a discount badge
  options?: ProductOption[];
  description: string;
  featured?: boolean;
  popular?: boolean;
};

// Photos from Unsplash (unsplash.com/license), stored in /public/images so the
// site doesn't depend on hotlinking. Swap in your own product photography.
const img = (id: string) => `/images/${id}.jpg`;

export const IMAGES = {
  hero: img("1568254183919-78a4f43a2877"),
  bakeryDisplay: img("1517433670267-08bbd4be890f"),
  kneading: img("1517686469429-8bdb88b9f907"),
  bakeryInterior: img("1587241321921-91a834d6d191"),
};

export const categories: Category[] = [
  { slug: "artisan-breads", name: "Artisan Breads", image: img("1509440159596-0249088772ff") },
  { slug: "specialty-cakes", name: "Specialty Cakes", image: img("1578985545062-69928b1d9587") },
  { slug: "gourmet-doughnuts", name: "Gourmet Doughnuts", image: img("1551024601-bec78aea704b") },
  { slug: "french-pastries", name: "French Pastries", image: img("1555507036-ab1f4038808a") },
  { slug: "sweet-tarts", name: "Sweet Tarts", image: img("1519915028121-7d3463d20b13") },
  { slug: "fresh-cookies", name: "Fresh Cookies", image: img("1499636136210-6f4ee915583e") },
];

export const products: Product[] = [
  {
    id: "p01",
    slug: "signature-berry-chocolate-drip-cake",
    name: "Signature Berry Chocolate Drip Cake",
    category: "specialty-cakes",
    image: img("1578985545062-69928b1d9587"),
    price: 28990,
    options: [
      { id: "6in", label: '6" (serves 8)', price: 28990 },
      { id: "8in", label: '8" (serves 14)', price: 35500 },
      { id: "10in", label: '10" (serves 22)', price: 42000 },
    ],
    description:
      "Three layers of dark Belgian chocolate sponge, whipped ganache and a glossy chocolate drip, crowned with piped rosettes and fresh berries.",
    featured: true,
  },
  {
    id: "p02",
    slug: "heritage-crust-sourdough",
    name: "Heritage Crust Sourdough",
    category: "artisan-breads",
    image: img("1549931319-a545dcf3bc73"),
    price: 8500,
    description:
      "A 36-hour cold-fermented loaf with a blistered, caramelised crust and an open, tangy crumb. Made with stone-milled organic flour.",
    featured: true,
  },
  {
    id: "p03",
    slug: "artisanal-glazed-doughnut-box",
    name: "Artisanal Glazed Doughnut Box",
    category: "gourmet-doughnuts",
    image: img("1551024601-bec78aea704b"),
    price: 16990,
    description:
      "Six brioche doughnuts dipped in vanilla, chocolate and strawberry glazes and finished with rainbow sprinkles.",
    featured: true,
  },
  {
    id: "p04",
    slug: "golden-french-viennoiserie-basket",
    name: "Golden French Viennoiserie Basket",
    category: "french-pastries",
    image: img("1530610476181-d83430b64dcd"),
    price: 14490,
    description:
      "A breakfast basket of eight laminated butter croissants, baked golden and flaky every morning before sunrise.",
    featured: true,
  },
  {
    id: "p05",
    slug: "toasted-almond-frangipane-croissant",
    name: "Toasted Almond Frangipane Croissant",
    category: "french-pastries",
    image: img("1555507036-ab1f4038808a"),
    price: 5980,
    compareAt: 6500,
    description:
      "Twice-baked croissant filled with almond frangipane, topped with toasted flaked almonds and a dusting of icing sugar.",
    popular: true,
  },
  {
    id: "p06",
    slug: "wild-blueberry-streusel-muffin",
    name: "Wild Blueberry Streusel Muffin (4pcs)",
    category: "french-pastries",
    image: img("1607958996333-41aef7caefaa"),
    price: 4250,
    compareAt: 4500,
    description:
      "Tender buttermilk muffins bursting with wild blueberries under a crunchy brown-sugar streusel.",
    popular: true,
  },
  {
    id: "p07",
    slug: "traditional-crisp-french-baguette",
    name: "Traditional Crisp French Baguette",
    category: "artisan-breads",
    image: img("1608198093002-ad4e005484ec"),
    price: 3950,
    options: [
      { id: "single", label: "Single baguette", price: 3950 },
      { id: "pack3", label: "Pack of 3", price: 10500 },
    ],
    description:
      "Long-fermented baguette with a crackling crust and airy, cream-coloured crumb — the way Parisian boulangeries make it.",
    popular: true,
  },
  {
    id: "p08",
    slug: "assorted-parisian-macarons",
    name: "Assorted Parisian Macarons (12pcs)",
    category: "french-pastries",
    image: img("1569864358642-9d1684040f43"),
    price: 19200,
    compareAt: 26000,
    description:
      "A dozen almond meringue macarons in pistachio, raspberry, salted caramel, vanilla bean, lemon and chocolate.",
    popular: true,
  },
  {
    id: "p09",
    slug: "valrhona-pain-au-chocolat",
    name: "Valrhona Pain au Chocolat",
    category: "french-pastries",
    image: img("1483695028939-5bb13f8648b0"),
    price: 4500,
    compareAt: 5500,
    description:
      "Buttery laminated dough wrapped around two batons of Valrhona dark chocolate.",
    popular: true,
  },
  {
    id: "p10",
    slug: "fresh-strawberry-cream-verrines",
    name: "Fresh Strawberry Cream Verrines (4pcs)",
    category: "sweet-tarts",
    image: img("1488477181946-6428a0291777"),
    price: 7600,
    compareAt: 9500,
    description:
      "Layers of vanilla panna cotta, strawberry compote and fresh strawberries in individual glass jars.",
    popular: true,
  },
  {
    id: "p11",
    slug: "organic-multi-seed-country-loaf",
    name: "Organic Multi-Seed Country Loaf",
    category: "artisan-breads",
    image: img("1509440159596-0249088772ff"),
    price: 8280,
    compareAt: 9000,
    description:
      "Whole-grain country loaf packed with sunflower, pumpkin, flax and sesame seeds.",
    popular: true,
  },
  {
    id: "p12",
    slug: "toasted-lemon-meringue-tart",
    name: "Toasted Lemon Meringue Tart",
    category: "sweet-tarts",
    image: img("1519915028121-7d3463d20b13"),
    price: 6150,
    compareAt: 6500,
    description:
      "Sweet shortcrust filled with sharp lemon curd under a cloud of torched Italian meringue.",
    popular: true,
  },
  {
    id: "p13",
    slug: "strawberry-funfetti-drip-cake",
    name: "Strawberry Funfetti Drip Cake",
    category: "specialty-cakes",
    image: img("1621303837174-89787a7d4729"),
    price: 32500,
    description:
      "Confetti vanilla sponge, strawberry buttercream and a pink white-chocolate drip. A birthday favourite.",
    popular: true,
  },
  {
    id: "p14",
    slug: "mixed-berry-lattice-pie",
    name: "Mixed Berry Lattice Pie",
    category: "sweet-tarts",
    image: img("1464305795204-6f5bbfc7fb81"),
    price: 12800,
    description:
      "All-butter pastry with a hand-woven lattice over a jammy filling of blackberries, raspberries and cherries.",
  },
  {
    id: "p15",
    slug: "fresh-fruit-tartlets",
    name: "Fresh Fruit Tartlets (6pcs)",
    category: "sweet-tarts",
    image: img("1495147466023-ac5c588e2e94"),
    price: 11500,
    description: "Crisp tartlet shells, crème pâtissière and seasonal fresh fruit.",
  },
  {
    id: "p16",
    slug: "classic-chocolate-chip-cookies",
    name: "Classic Chocolate Chip Cookies (6pcs)",
    category: "fresh-cookies",
    image: img("1499636136210-6f4ee915583e"),
    price: 4200,
    description:
      "Chewy-centred, crisp-edged cookies with pools of dark chocolate and a pinch of sea salt.",
  },
  {
    id: "p17",
    slug: "brown-butter-cookie-tin",
    name: "Brown Butter Cookie Tin",
    category: "fresh-cookies",
    image: img("1558961363-fa8fdf82db35"),
    price: 7800,
    description: "A gift tin of twelve brown-butter cookies — perfect for sharing (or not).",
  },
  {
    id: "p18",
    slug: "fudgy-cocoa-brownies",
    name: "Fudgy Cocoa Brownies (4pcs)",
    category: "fresh-cookies",
    image: img("1606313564200-e75d5e30476c"),
    price: 6000,
    compareAt: 6800,
    description: "Dense, crackle-topped brownies made with 70% dark chocolate.",
  },
  {
    id: "p19",
    slug: "cookies-and-cream-cupcakes",
    name: "Cookies & Cream Cupcakes (6pcs)",
    category: "specialty-cakes",
    image: img("1612203985729-70726954388c"),
    price: 7200,
    description: "Dark cocoa cupcakes, cookie-crumb buttercream and a whole chocolate sandwich cookie.",
  },
  {
    id: "p20",
    slug: "gourmet-filled-doughnuts",
    name: "Gourmet Filled Doughnuts (4pcs)",
    category: "gourmet-doughnuts",
    image: img("1612240498936-65f5101365d2"),
    price: 9500,
    compareAt: 11000,
    description: "Pillowy doughnuts filled with vanilla custard, salted caramel, raspberry jam and Nutella.",
    popular: true,
  },
];

export function getProduct(slug: string) {
  return products.find((p) => p.slug === slug);
}

export function getProductById(id: string) {
  return products.find((p) => p.id === id);
}

export function getCategory(slug: string) {
  return categories.find((c) => c.slug === slug);
}

export function categoryCount(slug: CategorySlug) {
  return products.filter((p) => p.category === slug).length;
}

/** Lowest and highest price a product can sell for. */
export function priceRange(p: Product): [number, number] {
  if (!p.options?.length) return [p.price, p.price];
  const prices = p.options.map((o) => o.price);
  return [Math.min(...prices), Math.max(...prices)];
}

/** Resolve the unit price of a product + option. Returns undefined for an invalid option. */
export function unitPrice(p: Product, optionId?: string): number | undefined {
  if (!p.options?.length) return optionId ? undefined : p.price;
  const opt = p.options.find((o) => o.id === optionId);
  return opt?.price;
}

export function discountPercent(p: Product) {
  if (!p.compareAt || p.compareAt <= p.price) return 0;
  return Math.round(((p.compareAt - p.price) / p.compareAt) * 100);
}

export const DELIVERY_FEE = 1500; // Naira, flat rate
export const FREE_DELIVERY_THRESHOLD = 50000;

export function deliveryFee(subtotal: number) {
  return subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE;
}

export function formatNaira(amount: number) {
  return "₦" + amount.toLocaleString("en-NG", { maximumFractionDigits: 0 });
}
