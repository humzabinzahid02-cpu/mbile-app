export const menuItems = [
  {
    id: 'pizza-pepperoni',
    name: 'Pepperoni Passion',
    price: 13.99,
    image: require('../../assets/images/pepperoni.png'),
    description: 'Loaded with double pepperoni, melting mozzarella cheese, and our signature slow-cooked tomato sauce.',
    rating: 4.8,
    reviews: 124,
    category: 'Meat Lovers',
    isPizza: true
  },
  {
    id: 'pizza-veggie',
    name: 'Garden Fresh Veggie',
    price: 12.99,
    image: require('../../assets/images/veggie.png'),
    description: 'Green peppers, red onions, mushrooms, black olives, sweet corn, and premium mozzarella on a classic herb base.',
    rating: 4.6,
    reviews: 98,
    category: 'Veggie',
    isPizza: true
  },
  {
    id: 'pizza-bbq',
    name: 'Smoky BBQ Chicken',
    price: 14.99,
    image: require('../../assets/images/bbq_chicken.png'),
    description: 'Tender grilled chicken chunks, smokey barbecue sauce base, caramelized red onions, and fresh cilantro.',
    rating: 4.7,
    reviews: 142,
    category: 'Meat Lovers',
    isPizza: true
  },
  {
    id: 'pizza-margherita',
    name: 'Classic Margherita',
    price: 11.99,
    image: require('../../assets/images/splash.png'),
    description: 'Our premium blend of fresh mozzarella, vine-ripened tomatoes, fresh sweet basil, and a drizzle of extra virgin olive oil.',
    rating: 4.9,
    reviews: 215,
    category: 'Popular',
    isPizza: true
  },
  {
    id: 'side-breadsticks',
    name: 'Garlic Breadsticks',
    price: 5.99,
    image: '', // fallback to clean SVG/icon
    description: 'Warm breadsticks brushed with garlic herb butter, parmesan, and served with a side of house marinara.',
    rating: 4.5,
    reviews: 84,
    category: 'Sides',
    isPizza: false
  },
  {
    id: 'side-mozzarella',
    name: 'Cheesy Mozzarella Sticks',
    price: 6.99,
    image: '',
    description: 'Crispy breaded mozzarella sticks served with a side of warm marinara dipping sauce.',
    rating: 4.6,
    reviews: 73,
    category: 'Sides',
    isPizza: false
  },
  {
    id: 'drink-coke',
    name: 'Mexican Coke (Glass Bottle)',
    price: 2.99,
    image: '',
    description: 'Classic Coca-Cola made with real cane sugar in a nostalgic cold glass bottle.',
    rating: 4.8,
    reviews: 190,
    category: 'Drinks',
    isPizza: false
  },
  {
    id: 'drink-lemonade',
    name: 'San Pellegrino Limonata',
    price: 3.49,
    image: '',
    description: 'Sparkling lemon beverage with natural lemon juice for a refreshing, zesty zip.',
    rating: 4.7,
    reviews: 55,
    category: 'Drinks',
    isPizza: false
  }
];

export const TOPPINGS = [
  { id: 'pepperoni', name: 'Pepperoni', price: 1.50, isMeat: true },
  { id: 'sausage', name: 'Italian Sausage', price: 1.50, isMeat: true },
  { id: 'chicken', name: 'Grilled Chicken', price: 1.75, isMeat: true },
  { id: 'mushrooms', name: 'Fresh Mushrooms', price: 1.00, isMeat: false },
  { id: 'olives', name: 'Black Olives', price: 1.00, isMeat: false },
  { id: 'onions', name: 'Red Onions', price: 1.00, isMeat: false },
  { id: 'bellpeppers', name: 'Bell Peppers', price: 1.00, isMeat: false },
  { id: 'jalapenos', name: 'Jalapeños', price: 1.00, isMeat: false },
  { id: 'pineapple', name: 'Pineapple', price: 1.25, isMeat: false },
  { id: 'extracheese', name: 'Extra Cheese', price: 1.50, isMeat: false }
];

export const CRUSTS = [
  { id: 'thin', name: 'Classic Thin Crust', price: 0.00 },
  { id: 'pan', name: 'Deep Pan Crust', price: 0.00 },
  { id: 'stuffed', name: 'Garlic Stuffed Crust', price: 3.00 },
  { id: 'glutenfree', name: 'Gluten-Free Crust', price: 2.00 }
];

export const SIZES = [
  { id: 'small', name: 'Personal 8"', multiplier: 0.8, priceText: '-$2.00', priceDiff: -2.00 },
  { id: 'medium', name: 'Medium 12"', multiplier: 1.0, priceText: 'Standard', priceDiff: 0.00 },
  { id: 'large', name: 'Large 16"', multiplier: 1.3, priceText: '+$3.00', priceDiff: 3.00 }
];
