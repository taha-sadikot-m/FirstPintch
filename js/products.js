/* First Pinch product catalogue: the ONLY place to edit products and prices.
 *
 * price: number in ₹ (customer price), or null for "Price on request".
 *   A null-price item can still be added to the cart; the WhatsApp order marks it "price to confirm".
 * litres: how much drink one pack makes (used for the "per glass" value; 1 glass = 200 ml).
 * Prices below are from First Pinch's retail price list (Nov 2026).
 */
window.FP_CONFIG = {
  whatsapp: '916352423566',          // international format, no + or spaces
  phoneDisplay: '+91 63524 23566',
  instagram: 'https://www.instagram.com/first.pinch/',
  founderInstagram: 'https://www.instagram.com/recipes.by.farida/',
  glassMl: 200,
};

window.FP_CATEGORIES = [
  { id: 'mocktails', name: 'Mocktail Premixes', short: 'Mocktails', tagline: 'Café-style mocktails, ready in 30 seconds', image: 'assets/photos/hero-tray.webp' },
  { id: 'wellness', name: 'Wellness Powders', short: 'Wellness', tagline: 'Your everyday spoon of goodness', image: 'assets/photos/wellness-duo.webp' },
  { id: 'refreshers', name: 'Sharbat & Refreshers', short: 'Refreshers', tagline: 'Desi sharbats & instant coolers', image: 'assets/products/limbu-sharbat.webp' },
  { id: 'mukhwas', name: 'Mukhwas & Candy', short: 'Mukhwas', tagline: 'The after-meal crunch', image: 'assets/products/til-gotli-mukhwas.webp' },
];

(function () {
  const mocktailSizes = (p30, p150, p210) => [
    { id: '30g', label: '30 g', note: 'Makes 1 glass', litres: 0.2, price: p30 },
    { id: '150g', label: '150 g', note: 'Makes 1 litre', litres: 1, price: p150 },
    { id: '210g', label: '210 g', note: 'Makes 1.5 litres', litres: 1.5, price: p210 },
  ];
  const REGULAR = () => mocktailSizes(30, 90, 125);
  const PREMIUM = () => mocktailSizes(35, 100, 140);
  const MOCKTAIL_HOW = ['Take 200 ml chilled water', 'Add the full pack of premix', 'Add ice as required', 'Mix well & serve chilled'];
  const mocktail = (id, name, tier, desc, moods, color) => ({
    id, name, category: 'mocktails', tier, desc, moods, color,
    image: `assets/products/${id}.webp`, glass: `assets/photos/glass-${id}.webp`,
    variants: tier === 'premium' ? PREMIUM() : REGULAR(), how: MOCKTAIL_HOW,
  });

  window.FP_PRODUCTS = [
    // ---- Mocktail premixes: Regular ----
    mocktail('kala-khatta-twist', 'Kala Khatta Twist', 'regular', 'The tangy-sweet desi classic, with a twist. A deep purple glass everyone recognises.', ['tangy'], '#8E1F6E'),
    mocktail('limbu-soda', 'Limbu Soda', 'regular', 'Classic nimbu soda: tangy, a little salty, endlessly refreshing.', ['tangy'], '#B57A22'),
    mocktail('zesty-orange', 'Zesty Orange', 'regular', 'Bright, juicy orange with a zesty kick.', ['fruity'], '#E8701E'),
    mocktail('pineapple-punch', 'Pineapple Punch', 'regular', 'Sunny pineapple, sweet and tangy.', ['fruity'], '#D9A21A'),
    mocktail('orange-coffee', 'Orange Coffee', 'regular', 'Cold coffee meets orange: the layered café favourite.', ['cafe'], '#7A4426'),
    // ---- Mocktail premixes: Premium ----
    mocktail('mojito', 'Mojito', 'premium', 'Mint and lime, the café mojito, completely alcohol-free.', ['minty'], '#4E8A2E'),
    mocktail('blueberry-blast', 'Blueberry Blast', 'premium', 'Bold blueberry in a stunning blue-to-purple glass.', ['fruity'], '#3550C8'),
    mocktail('strawberry-bliss', 'Strawberry Bliss', 'premium', 'Sweet strawberry with a fresh, fruity finish.', ['fruity'], '#D8344E'),
    mocktail('tropical-fruit-punch', 'Tropical Fruit Punch', 'premium', 'A sunny mix of tropical fruit flavours in one glass.', ['fruity'], '#EE8A24'),
    mocktail('lemonade', 'Lemonade', 'premium', 'Crisp, zingy lemonade.', ['tangy'], '#8DB520'),

    // ---- Wellness powders (100 g) ----
    { id: 'moringa-powder', name: 'Moringa Powder', category: 'wellness', color: '#5A7E12',
      desc: 'Dried moringa (saragva) leaves, finely ground. Homemade with care.',
      ideas: ['1 tsp in warm water with lemon', 'In thepla, paratha or roti dough', 'Stirred into dal or smoothies'],
      image: 'assets/products/moringa-powder.webp', variants: [{ id: '100g', label: '100 g', price: 50 }] },
    { id: 'abc-powder', name: 'ABC Powder', category: 'wellness', color: '#C2365E',
      desc: 'Amla, beetroot and carrot in one powder.',
      ideas: ['In a glass of water', 'In juice or smoothies', 'With your morning moringa'],
      image: 'assets/products/abc-powder.webp', variants: [{ id: '100g', label: '100 g', price: 100 }] },
    { id: 'beetroot-powder', name: 'Beetroot Powder', category: 'wellness', color: '#8E1745', badge: 'New',
      desc: 'The deep colour of beetroot, ready in a spoon.',
      ideas: ['Pink beetroot latte with warm milk', 'In roti or paratha dough', 'In smoothies'],
      image: 'assets/products/beetroot-powder.webp', variants: [{ id: '100g', label: '100 g', price: 50 }] },
    { id: 'amla-beetroot-powder', name: 'Amla Beetroot Powder', category: 'wellness', color: '#B3203F', badge: 'New',
      desc: 'Amla and beetroot, together in one spoon.',
      ideas: ['In a glass of water', 'In juice', 'In smoothies'],
      image: 'assets/products/amla-beetroot-powder.webp', variants: [{ id: '100g', label: '100 g', price: 90 }] },

    // ---- Sharbat & refreshers ----
    { id: 'amla-beetroot-sharbat', name: 'Amla Beetroot Sharbat', category: 'refreshers', color: '#B3203F',
      desc: 'A refreshing desi sharbat with amla and beetroot.', how: ['Take 200 ml water', 'Add 2 tbsp of premix', 'Add ice cubes as required', 'Mix well & serve chilled'],
      image: 'assets/products/amla-beetroot-sharbat.webp', variants: [{ id: '100g', label: '100 g', price: 60 }] },
    { id: 'limbu-sharbat', name: 'Limbu Sharbat', category: 'refreshers', color: '#E0A21A',
      desc: 'The classic nimbu sharbat, ready in seconds.', how: ['Take 200 ml chilled water', 'Add the full pack', 'Add ice as required', 'Mix well & serve chilled'],
      image: 'assets/products/limbu-sharbat.webp', variants: [{ id: '30g', label: '30 g', price: null }] },
    { id: 'tender-coconut-water', name: 'Tender Coconut Water', category: 'refreshers', color: '#3E8FB0',
      desc: 'A light tender-coconut refresher premix.',
      image: 'assets/products/tender-coconut-water.webp', variants: [{ id: 'pack', label: 'Pack', price: null }] },
    { id: 'cold-cocoa', name: 'Cold Cocoa', category: 'refreshers', color: '#6B3A22',
      desc: 'Instant cold cocoa, no cooking required.',
      image: 'assets/products/cold-cocoa.webp', variants: [{ id: '30g', label: '30 g', price: null }] },

    // ---- Mukhwas & candy ----
    { id: 'til-alsi-mukhwas', name: 'Til Alsi Mukhwas', category: 'mukhwas', color: '#B07A1E',
      desc: 'Roasted til & alsi: the after-meal crunch.',
      image: 'assets/products/til-alsi-mukhwas.webp', variants: [{ id: 'pack', label: 'Pack', price: null }] },
    { id: 'til-gotli-mukhwas', name: 'Til Gotli Mukhwas', category: 'mukhwas', color: '#8A5A1A',
      desc: 'Classic til gotli mukhwas for after meals.',
      image: 'assets/products/til-gotli-mukhwas.webp', variants: [{ id: 'pack', label: 'Pack', price: null }] },
    { id: 'paan-mukhwas', name: 'Paan Mukhwas', category: 'mukhwas', color: '#7A1E2A', badge: 'New',
      desc: 'Paan-flavoured mukhwas: the classic after-meal treat.',
      image: 'assets/products/paan-mukhwas.webp', variants: [{ id: 'pack', label: 'Pack', price: null }] },
    { id: 'mix-seeds-mukhwas', name: 'Mix Seeds Mukhwas', category: 'mukhwas', color: '#6E7F2A', badge: 'New',
      desc: 'A mix of seeds for after meals. Healthy, tasty, refreshing.',
      image: 'assets/products/mix-seeds-mukhwas.webp', variants: [{ id: 'pack', label: 'Pack', price: null }] },
    { id: 'amla-candy', name: 'Amla Candy', category: 'mukhwas', color: '#9AA83A',
      desc: 'Sweet and tangy amla candy.',
      image: 'assets/products/amla-candy.webp', variants: [{ id: 'pack', label: 'Pack', price: null }] },
  ];

  // Pairs well with: shown in the quick view and cart.
  window.FP_PAIRS = {
    'moringa-powder': ['abc-powder', 'beetroot-powder'],
    'abc-powder': ['moringa-powder', 'amla-beetroot-powder'],
    'beetroot-powder': ['moringa-powder', 'abc-powder'],
    'amla-beetroot-powder': ['moringa-powder', 'beetroot-powder'],
    mocktails: ['til-alsi-mukhwas', 'amla-candy'],
    refreshers: ['amla-candy', 'til-gotli-mukhwas'],
    mukhwas: ['kala-khatta-twist', 'mojito'],
  };

  // Hero colour themes per mocktail: [glow, deep] (same palette as the Mehmaan Menu reel).
  window.FP_PALETTES = {
    'mojito': ['#3F8A3A', '#0F2A12'], 'blueberry-blast': ['#3550C8', '#0E1446'], 'strawberry-bliss': ['#D8344E', '#4E0815'],
    'lemonade': ['#8DB520', '#1F3606'], 'tropical-fruit-punch': ['#EE8A24', '#5A2006'], 'kala-khatta-twist': ['#A0257C', '#30072A'],
    'limbu-soda': ['#C99332', '#3E2606'], 'zesty-orange': ['#F06A1E', '#5A1C04'], 'pineapple-punch': ['#E3AC1C', '#4A3004'],
    'orange-coffee': ['#8A4A28', '#1E0D06'],
  };

  window.FP_MOODS = [
    { id: 'all', label: 'All flavours' },
    { id: 'tangy', label: 'Tangy & desi' },
    { id: 'fruity', label: 'Fruity' },
    { id: 'minty', label: 'Fresh & minty' },
    { id: 'cafe', label: 'Café' },
  ];
})();
