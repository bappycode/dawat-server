// Fictional demo data for the catalog. Used only by seed-demo.ts.
// Every business, person and phone number here is made up.
import type { MenuItemCategory } from "../modules/packages/package.model.js";

// Photos from Unsplash. Every id was requested and loaded before it was added here.
const photo = (id: string) => `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=crop`;

const photos = {
  banquetHall: photo("photo-1519167758481-83f550bb49b3"),
  tableSetting: photo("photo-1464366400600-7168b8af9bc3"),
  buffet: photo("photo-1555244162-803834f70033"),
  longTable: photo("photo-1511795409834-ef04bbd61622"),
  finePlate: photo("photo-1414235077428-338989a2e8c0"),
  healthyBowl: photo("photo-1512621776951-a57141f2eefd"),
  salad: photo("photo-1540189549336-e6e99c3679fe"),
  cafeHall: photo("photo-1555396273-367ea4eb4db5"),
  spread: photo("photo-1493770348161-369560ae357d"),
  balloons: photo("photo-1530103862676-de8c9debad1d"),
  pizza: photo("photo-1565299624946-b28f40a0ae38"),
  cake: photo("photo-1565958011703-44f9829ba187"),
  grill: photo("photo-1555939594-58d7cb561ad1"),
  ribs: photo("photo-1544025162-d76694265947"),
  tandoori: photo("photo-1567188040759-fb8a883dc6d8"),
  riceAndPrawn: photo("photo-1559847844-5315695dadae"),
  curries: photo("photo-1585937421612-70a008356fbe"),
  samosa: photo("photo-1601050690597-df0568f70950"),
  naanCurry: photo("photo-1565557623262-b51c2513a641"),
  festivePlatter: photo("photo-1606787366850-de6330128bfc"),
};

export const demoCategories = [
  { name: "Wedding", slug: "wedding", description: "Grand feasts for the biggest day of your life.", image: photos.banquetHall },
  { name: "Corporate", slug: "corporate", description: "Lunch boxes, conferences and office events.", image: photos.cafeHall },
  { name: "Birthday", slug: "birthday", description: "Party food for kids and grown-ups alike.", image: photos.balloons },
  { name: "Outdoor and BBQ", slug: "outdoor-bbq", description: "Grills, kebabs and picnic spreads.", image: photos.grill },
  { name: "Family Gathering", slug: "family-gathering", description: "Home-style dawat for the whole family.", image: photos.spread },
  { name: "Festival", slug: "festival", description: "Iftar parties, Eid and other celebrations.", image: photos.festivePlatter },
];

export const demoManagers = [
  {
    key: "royal",
    ownerName: "Rafiq Hasan",
    email: "demo.royalfeast@dawat.example",
    businessName: "Royal Feast Catering",
    description: "Twelve years of wedding and corporate catering in Dhaka, with an in-house team of 40 cooks and servers.",
    address: "Gulshan 2, Dhaka",
    phone: "+880 1700 000001",
    image: photos.banquetHall,
  },
  {
    key: "spice",
    ownerName: "Nusrat Jahan",
    email: "demo.spiceroute@dawat.example",
    businessName: "Spice Route Caterers",
    description: "Traditional Chattogram flavours: mezban beef, biryani and festival specials, cooked fresh on site.",
    address: "Agrabad, Chattogram",
    phone: "+880 1700 000002",
    image: photos.curries,
  },
  {
    key: "green",
    ownerName: "Tanvir Ahmed",
    email: "demo.greenleaf@dawat.example",
    businessName: "Green Leaf Kitchen",
    description: "Fresh, light and colourful menus for parties, picnics and outdoor events around Khulna.",
    address: "Sonadanga, Khulna",
    phone: "+880 1700 000003",
    image: photos.salad,
  },
];

type DemoMenuItem = { name: string; description: string; category: MenuItemCategory };

type DemoPackage = {
  manager: string; // key of a demo manager
  category: string; // slug of a demo category
  name: string;
  shortDescription: string;
  description: string;
  images: string[];
  pricePerPerson: number;
  minGuests: number;
  menuItems: DemoMenuItem[];
  additionalInfo?: string;
  isFeatured?: boolean;
};

export const demoPackages: DemoPackage[] = [
  // ---------- Wedding ----------
  {
    manager: "royal",
    category: "wedding",
    name: "Royal Wedding Feast",
    shortDescription: "Our signature seven-course wedding spread with live kebab counter and full table service.",
    description:
      "The package families ask for by name. Fully staffed table service, a live kebab counter, and a dessert station, so your guests are looked after from the first welcome drink to the last sweet.",
    images: [photos.banquetHall, photos.buffet, photos.tableSetting],
    pricePerPerson: 2400,
    minGuests: 100,
    isFeatured: true,
    additionalInfo: "Includes 12 servers, buffet décor and cleaning. Venue booking is not included.",
    menuItems: [
      { name: "Chicken Tikka", description: "Charcoal-grilled, marinated overnight.", category: "appetizer" },
      { name: "Fish Fry", description: "Crisp rui fillets with tamarind chutney.", category: "appetizer" },
      { name: "Kacchi Biryani", description: "Slow-cooked mutton with aged basmati.", category: "main_course" },
      { name: "Beef Rezala", description: "Creamy white gravy in the Dhaka style.", category: "main_course" },
      { name: "Chicken Roast", description: "Sweet and mild, with a fried egg.", category: "main_course" },
      { name: "Mixed Vegetable", description: "Seasonal vegetables, lightly spiced.", category: "side" },
      { name: "Borhani", description: "Spiced mint yogurt drink.", category: "beverage" },
      { name: "Firni and Jorda", description: "Rice pudding and sweet saffron rice.", category: "dessert" },
    ],
  },
  {
    manager: "royal",
    category: "wedding",
    name: "Grand Reception Buffet",
    shortDescription: "A generous buffet for large reception parties, with six main dishes and two dessert counters.",
    description:
      "Built for 150 guests and more. A long buffet line keeps the queue short, and our team refills the counters all evening.",
    images: [photos.buffet, photos.tableSetting],
    pricePerPerson: 1650,
    minGuests: 150,
    menuItems: [
      { name: "Vegetable Spring Roll", description: "Served hot with sweet chilli sauce.", category: "appetizer" },
      { name: "Polao", description: "Fragrant rice cooked in ghee.", category: "main_course" },
      { name: "Mutton Korma", description: "Rich, slow-cooked, mildly spiced.", category: "main_course" },
      { name: "Chicken Bhuna", description: "Dry-style, with fried onion.", category: "main_course" },
      { name: "Green Salad", description: "Cucumber, tomato and lemon.", category: "side" },
      { name: "Rasmalai", description: "Soft cheese dumplings in sweet milk.", category: "dessert" },
      { name: "Soft Drinks", description: "A choice of three flavours.", category: "beverage" },
    ],
  },
  {
    manager: "spice",
    category: "wedding",
    name: "Intimate Nikah Banquet",
    shortDescription: "A warm sit-down menu for smaller nikah gatherings of 40 to 100 guests.",
    description:
      "Perfect for a close family nikah. Served at the table, so there is no queue and no rush, with the full taste of a traditional Chattogram dawat.",
    images: [photos.longTable, photos.finePlate],
    pricePerPerson: 950,
    minGuests: 40,
    menuItems: [
      { name: "Chicken Samosa", description: "Hand-folded, served on arrival.", category: "appetizer" },
      { name: "Tehari", description: "Beef tehari in mustard oil.", category: "main_course" },
      { name: "Chicken Roast", description: "Rich and slightly sweet.", category: "main_course" },
      { name: "Dal Tadka", description: "Yellow lentils with garlic.", category: "side" },
      { name: "Shahi Tukra", description: "Fried bread in saffron milk.", category: "dessert" },
      { name: "Lassi", description: "Sweet chilled yogurt drink.", category: "beverage" },
    ],
  },

  // ---------- Corporate ----------
  {
    manager: "royal",
    category: "corporate",
    name: "Executive Lunch Box",
    shortDescription: "Individually packed lunch boxes delivered on time to your office or meeting room.",
    description:
      "Each box is packed fresh the same morning and sealed for delivery. A balanced meal with rice, a main dish, a side and a dessert, ready for a busy team.",
    images: [photos.healthyBowl, photos.salad],
    pricePerPerson: 480,
    minGuests: 30,
    menuItems: [
      { name: "Steamed Rice", description: "Aromatic rice, packed separately.", category: "main_course" },
      { name: "Chicken Curry", description: "Home-style, medium spice.", category: "main_course" },
      { name: "Egg Bhaji", description: "Light vegetarian side.", category: "side" },
      { name: "Garden Salad", description: "Cucumber, carrot and lemon.", category: "side" },
      { name: "Mishti Doi", description: "Sweet yogurt in a small cup.", category: "dessert" },
      { name: "Bottled Water", description: "500 ml.", category: "beverage" },
    ],
  },
  {
    manager: "spice",
    category: "corporate",
    name: "Conference Day Package",
    shortDescription: "Tea breaks, a hot lunch and snacks for full-day conferences and training sessions.",
    description:
      "One price covers the whole day: morning tea with snacks, a seated or buffet lunch, and an afternoon tea break. We set up before you arrive and clear up afterwards.",
    images: [photos.cafeHall, photos.spread],
    pricePerPerson: 720,
    minGuests: 50,
    menuItems: [
      { name: "Singara and Puri", description: "Morning tea snacks.", category: "appetizer" },
      { name: "Chicken Biryani", description: "Lunch main, with raita.", category: "main_course" },
      { name: "Beef Bhuna", description: "Optional second main.", category: "main_course" },
      { name: "Vegetable Salad", description: "Fresh and crunchy.", category: "side" },
      { name: "Sweet Yogurt", description: "A cool end to lunch.", category: "dessert" },
      { name: "Tea and Coffee", description: "Served at both breaks.", category: "beverage" },
    ],
  },

  // ---------- Birthday ----------
  {
    manager: "green",
    category: "birthday",
    name: "Kids Birthday Party Spread",
    shortDescription: "Pizza, finger food and a cake table that children actually finish.",
    description:
      "Kid-sized portions, mild flavours and bright presentation. We bring the food, plates and a cake table. You bring the balloons.",
    images: [photos.balloons, photos.pizza, photos.cake],
    pricePerPerson: 650,
    minGuests: 25,
    menuItems: [
      { name: "Mini Pizza", description: "Cheese and chicken toppings.", category: "main_course" },
      { name: "Chicken Nuggets", description: "With ketchup.", category: "appetizer" },
      { name: "Fried Noodles", description: "Mild, with vegetables.", category: "main_course" },
      { name: "French Fries", description: "Crisp and salted.", category: "side" },
      { name: "Birthday Cake Slices", description: "Vanilla and chocolate.", category: "dessert" },
      { name: "Fruit Juice", description: "Mango and orange.", category: "beverage" },
    ],
  },
  {
    manager: "royal",
    category: "birthday",
    name: "Celebration Dinner Table",
    shortDescription: "A relaxed sit-down dinner for adult birthdays and anniversaries at home or at a hall.",
    description:
      "A four-course dinner with a dessert table centred on your cake. We handle serving and clearing, so the host can enjoy the evening too.",
    images: [photos.cake, photos.finePlate],
    pricePerPerson: 1100,
    minGuests: 30,
    menuItems: [
      { name: "Prawn Cocktail", description: "Chilled, with lemon.", category: "appetizer" },
      { name: "Grilled Chicken", description: "Herb marinade, with sauce.", category: "main_course" },
      { name: "Butter Naan", description: "Fresh from the tawa.", category: "side" },
      { name: "Chocolate Pudding", description: "Warm, with cream.", category: "dessert" },
      { name: "Mint Lemonade", description: "Fresh and cold.", category: "beverage" },
    ],
  },

  // ---------- Outdoor and BBQ ----------
  {
    manager: "green",
    category: "outdoor-bbq",
    name: "Backyard BBQ Party",
    shortDescription: "Live grill, marinated meats and fresh sides for garden parties and rooftop evenings.",
    description:
      "Our chef brings the grill and cooks in front of your guests. Meats are marinated for 24 hours, and the sides keep it fresh and light.",
    images: [photos.grill, photos.ribs],
    pricePerPerson: 890,
    minGuests: 30,
    isFeatured: true,
    additionalInfo: "Needs an open area with space for the grill. We bring gas and charcoal.",
    menuItems: [
      { name: "Seekh Kebab", description: "Minced beef with herbs.", category: "appetizer" },
      { name: "Grilled Chicken Legs", description: "Smoky and juicy.", category: "main_course" },
      { name: "BBQ Beef Ribs", description: "Sticky glaze, slow roasted.", category: "main_course" },
      { name: "Corn on the Cob", description: "Buttered and lightly salted.", category: "side" },
      { name: "Coleslaw", description: "Creamy and crunchy.", category: "side" },
      { name: "Fruit Punch", description: "Cold and not too sweet.", category: "beverage" },
    ],
  },
  {
    manager: "green",
    category: "outdoor-bbq",
    name: "Picnic Grill Feast",
    shortDescription: "A packed picnic grill set for river trips, parks and day outings.",
    description:
      "Everything arrives ready to grill or eat, in cooler boxes. Includes skewers, sides, drinks and disposable plates, so there is nothing to clean up afterwards.",
    images: [photos.tandoori, photos.ribs],
    pricePerPerson: 780,
    minGuests: 40,
    menuItems: [
      { name: "Chicken Tikka Skewers", description: "Ready to grill.", category: "main_course" },
      { name: "Paneer Skewers", description: "Vegetarian option.", category: "main_course" },
      { name: "Roti", description: "Soft, packed warm.", category: "side" },
      { name: "Mint Chutney", description: "Fresh and sharp.", category: "side" },
      { name: "Cold Drinks", description: "Chilled in the cooler box.", category: "beverage" },
    ],
  },

  // ---------- Family Gathering ----------
  {
    manager: "spice",
    category: "family-gathering",
    name: "Family Dawat Biryani Set",
    shortDescription: "Biryani, kebab and dessert, cooked on site for a proper family dawat at home.",
    description:
      "The easiest way to host: our cooks arrive with the pots, cook the biryani in front of you and leave your kitchen clean. Serves 20 to 60 guests.",
    images: [photos.riceAndPrawn, photos.curries],
    pricePerPerson: 560,
    minGuests: 20,
    menuItems: [
      { name: "Chicken Kebab", description: "Pan-grilled starter.", category: "appetizer" },
      { name: "Chicken Biryani", description: "Dum-cooked, with potato and egg.", category: "main_course" },
      { name: "Borhani", description: "Mint and yogurt drink.", category: "beverage" },
      { name: "Salad and Raita", description: "To cool the spice.", category: "side" },
      { name: "Firni", description: "Chilled rice pudding.", category: "dessert" },
    ],
  },

  // ---------- Festival ----------
  {
    manager: "spice",
    category: "festival",
    name: "Iftar Party Package",
    shortDescription: "A full iftar spread with fried snacks, haleem, sharbat and dates for 50 guests or more.",
    description:
      "Everything for a traditional iftar, ready on the table at sunset: crisp piyaju and beguni, a thick haleem, fresh chola and cooling sharbat.",
    images: [photos.samosa, photos.naanCurry],
    pricePerPerson: 520,
    minGuests: 50,
    menuItems: [
      { name: "Piyaju and Beguni", description: "Lentil and eggplant fritters.", category: "appetizer" },
      { name: "Chola Mix", description: "Spiced chickpeas with onion.", category: "appetizer" },
      { name: "Beef Haleem", description: "Slow-cooked, thick and rich.", category: "main_course" },
      { name: "Jilapi", description: "Crisp, golden and sweet.", category: "dessert" },
      { name: "Dates", description: "To open the fast.", category: "other" },
      { name: "Rooh Afza Sharbat", description: "Cold rose sharbat.", category: "beverage" },
    ],
  },
  {
    manager: "green",
    category: "festival",
    name: "Eid Gathering Platter",
    shortDescription: "Sweet and savoury Eid platters, ready to serve to visiting guests all day.",
    description:
      "Eid means open doors all day. These platters keep the table full: semai, savoury snacks, polao and roast, refilled by our team if you like.",
    images: [photos.festivePlatter, photos.naanCurry],
    pricePerPerson: 1250,
    minGuests: 60,
    menuItems: [
      { name: "Chicken Samosa", description: "Crisp pastry, spiced filling.", category: "appetizer" },
      { name: "Polao and Roast", description: "The classic Eid plate.", category: "main_course" },
      { name: "Beef Kala Bhuna", description: "Dark, rich and slow cooked.", category: "main_course" },
      { name: "Semai", description: "Sweet vermicelli with milk.", category: "dessert" },
      { name: "Chomchom", description: "Soft sweet in syrup.", category: "dessert" },
      { name: "Lemon Sharbat", description: "Cold and sweet-sour.", category: "beverage" },
    ],
  },
];
