// Helper function to parse price strings like "6 200 $" to numbers
function parsePrice(priceStr) {
  if (typeof priceStr === 'number') return priceStr;
  if (!priceStr) return 0;
  const cleaned = priceStr.toString().replace(/[^\d.]/g, '').replace(/\s+/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
}

// Helper function to infer category from product title
function inferCategory(title) {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('one piece') || titleLower.includes('zoro') || titleLower.includes('bonney')) return 'marketplace';
  if (titleLower.includes('magic') || titleLower.includes('final fantasy')) return 'mtg';
  if (titleLower.includes('raspberry pi') || titleLower.includes('arcade')) return 'n64';
  if (titleLower.includes('pokemon') || titleLower.includes('pokémon') || titleLower.includes('etb') || titleLower.includes('booster')) return 'pokemon-cards';
  return 'pokemon-cards'; // default
}

// Helper function to infer game from title
function inferGame(title) {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('one piece') || titleLower.includes('zoro') || titleLower.includes('bonney')) return 'One Piece';
  if (titleLower.includes('magic') || titleLower.includes('final fantasy')) return 'Magic';
  if (titleLower.includes('raspberry pi') || titleLower.includes('arcade')) return 'N/A';
  if (titleLower.includes('pokemon') || titleLower.includes('pokémon') || titleLower.includes('etb') || titleLower.includes('booster')) return 'Pokemon';
  return 'Unknown';
}

// Helper function to infer category from title
function inferCategoryFromTitle(title) {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('psa')) return 'graded_card';
  if (titleLower.includes('case')) return 'sealed_case';
  if (titleLower.includes('etb') || titleLower.includes('booster box')) return 'sealed_box';
  if (titleLower.includes('collection') || titleLower.includes('lot')) return 'collection_box';
  if (titleLower.includes('raspberry pi') || titleLower.includes('arcade')) return 'console';
  if (titleLower.includes('pouch')) return 'accessories';
  return 'sealed_box'; // default
}

// Helper function to infer condition from title
function inferCondition(title) {
  const titleLower = title.toLowerCase();
  if (titleLower.includes('psa 10')) return 'PSA 10';
  if (titleLower.includes('sealed')) return 'sealed';
  if (titleLower.includes('new')) return 'new';
  return 'sealed'; // default
}

// AVIF images for products (same order as rawProductsData below)
const productAvifFiles = [
  '480208847_1147212429796983_4583912118397609726_n.avif',
  '489372385_1039807434998729_2733292174240304374_n.avif',
  '564046641_1075000534829423_1036321624150601944_n.avif',
  '564187168_773295228876216_8516211223051652339_n.avif',
  '565135241_1394576058763315_8245953557286460490_n.avif',
  '565757992_1594036661971728_1688013213595941635_n.avif',
  '574575112_1317463132932923_7293444394004908904_n.avif',
  '582412578_1049187357279998_4673102979072188503_n.avif',
  '585602027_1216280810317612_3064238978617181538_n.avif',
  '597602858_2487702094979133_3313645559015855009_n.avif',
  '600335120_25432597079682164_8281598085759649208_n.avif',
  '601466483_2005767866881646_8312150646276454903_n.avif',
  '615834199_1548083833068841_8095813852225029764_n.avif',
  '619137080_803147458852136_5509813038769820482_n.avif',
  '619340669_2051281359057751_2832500036897593083_n.avif',
  '627010417_1075127104793928_3407028849825953463_n.avif',
  '628175748_1652813855880293_2697744750194883644_n.avif',
  '632651981_1530255168270757_2074865276822228336_n.avif',
  '633970050_883369114312838_6114866632325146612_n.avif',
  '634159497_1623664175632964_7332536982193677213_n.avif',
  '637666396_1432296135188618_6622858519315254313_n.avif'
];

// Normalized product data; imageUrl uses AVIF from images-avif folder
const rawProductsData = [
  {"id":2,"title":"Roronoa Zoro Manga Psa 10","price":"6 200 $","status":"Available"},
  {"id":3,"title":"Pokemon Lot ETB","price":"700 $","status":"Available"},
  {"id":4,"title":"Spiritforged Sealed Case","price":"1 530 $","status":"Available"},
  {"id":5,"title":"Prismatic ETB Pokemon Center","price":"525 $","status":"Available"},
  {"id":6,"title":"Lot One Piece Cards","price":"235 $","status":"Available"},
  {"id":7,"title":"Sealed Case ETB Evolution","price":"1 150 $","status":"Available"},
  {"id":8,"title":"Illustration box vol 6","price":"110 $","status":"Available"},
  {"id":9,"title":"One piece OP-11 Sealed Case","price":"6 500 $","status":"Available"},
  {"id":10,"title":"Jewelry Bonney 118 Manga Psa 10","price":"2 000 $","status":"Available"},
  {"id":11,"title":"Booster Box Battle Styles","price":"350 $","status":"Available"},
  {"id":12,"title":"Pokemon 4 Booster Box","price":"1 450 $","status":"Available"},
  {"id":16,"title":"Incineroar Ex Premium Collection","price":"135 $","status":"Available"},
  {"id":18,"title":"Paldean Fates Premium Collection","price":"180 $","status":"Available"},
  {"id":19,"title":"Magic Final Fantasy","price":"330 $","status":"Available"},
  {"id":21,"title":"Black and White Poster Collection","price":"290 $","status":"Available"},
  {"id":22,"title":"Iconic Arcade Raspberry Pi","price":"100 $","status":"Available"},
  {"id":23,"title":"Sealed Pokemon TCG Elite Trainer Boxes","price":"1 400 $","status":"Available"},
  {"id":26,"title":"Pouch Prismatic Evolutions","price":"85 $","status":"Available"},
  {"id":28,"title":"Cynthia Ionos Premium Collection","price":"150 $","status":"Available"},
  {"id":29,"title":"Paldea Evolved Sealed Case","price":"1 900 $","status":"Available"},
  {"id":35,"title":"Generation Special Deck Battle Set","price":"110 $","status":"Available"}
];

// Transform raw data to normalized format
const rawProducts = rawProductsData.map(function(item, index) {
  const game = inferGame(item.title);
  const category = inferCategoryFromTitle(item.title);
  const condition = inferCondition(item.title);
  const price = parsePrice(item.price);
  const status = item.status.toLowerCase() === 'available' ? 'available' : 'unavailable';
  const imageUrl = productAvifFiles[index]
    ? 'images-avif/' + productAvifFiles[index]
    : (item.imageUrl || '');
  
  return {
    id: item.id,
    title: item.title,
    price: price,
    currency: "CAD",
    status: status,
    category: category,
    game: game,
    condition: condition,
    imageUrl: imageUrl
  };
});

// Helper function to map normalized category and game to app category
function mapCategoryToAppCategory(category, game) {
  // Map game to category
  if (game === 'One Piece') return 'marketplace';
  if (game === 'Magic') return 'mtg';
  if (game === 'N/A' || game === 'Unknown') return 'n64';
  // Default to pokemon-cards for Pokemon and other games
  return 'pokemon-cards';
}

// Helper function to map normalized condition to app condition
function mapConditionToAppCondition(condition) {
  if (condition === 'PSA 10' || condition === 'PSA 9' || condition === 'PSA 8') return 'mint';
  if (condition === 'sealed' || condition === 'new') return 'near_mint';
  if (condition === 'unknown') return 'near_mint'; // Default for unknown
  return 'near_mint';
}

// Transform products to match expected structure
const products = rawProducts.map(function(raw) {
  const category = mapCategoryToAppCategory(raw.category, raw.game);
  const price = typeof raw.price === 'number' ? raw.price : parsePrice(raw.price);
  const stock = raw.status === 'available' ? 1 : 0;
  
  // Extract grade from condition if present (PSA 10, etc.)
  const grade = raw.condition && raw.condition.includes('PSA') ? raw.condition : undefined;
  
  // Infer rarity from price
  let rarity = '';
  if (price >= 1000) rarity = 'ultra_rare';
  else if (price >= 500) rarity = 'rare';
  else if (price >= 200) rarity = 'uncommon';
  else rarity = 'common';
  
  // Map condition from normalized data
  const condition = mapConditionToAppCondition(raw.condition);
  
  return {
    id: raw.id,
    name: raw.title,
    nameFr: raw.title, // Can be translated later
    price: price,
    image: raw.imageUrl,
    stock: stock,
    category: category,
    rarity: rarity,
    condition: condition,
    grade: grade || undefined,
    badge: undefined // Can be set manually for featured items
  };
});


const faqItems = [
  { question: "How do you authenticate your cards?", questionFr: "Comment authentifiez-vous vos cartes?", answer: "All cards are inspected by our team of experienced collectors. High-value cards are sent to PSA or BGS for professional grading. We guarantee the authenticity of every item sold.", answerFr: "Toutes les cartes sont inspectées par notre équipe de collectionneurs expérimentés. Les cartes de haute valeur sont envoyées à PSA ou BGS pour un gradage professionnel. Nous garantissons l'authenticité de chaque article vendu." },
  { question: "What payment methods do you accept?", questionFr: "Quels modes de paiement acceptez-vous?", answer: "We accept all major credit cards (Visa, Mastercard, American Express) through our secure Stripe payment system. All transactions are encrypted and secure.", answerFr: "Nous acceptons toutes les cartes de crédit principales (Visa, Mastercard, American Express) via notre système de paiement sécurisé Stripe. Toutes les transactions sont cryptées et sécurisées." },
  { question: "Do you ship internationally?", questionFr: "Livrez-vous à l'international?", answer: "Currently, we ship across Canada with free shipping on orders over $100. International shipping is coming soon. All shipments are fully insured and tracked.", answerFr: "Actuellement, nous livrons partout au Canada avec livraison gratuite pour les commandes de plus de 100$. La livraison internationale arrive bientôt. Tous les envois sont entièrement assurés et suivis." },
  { question: "What is your return policy?", questionFr: "Quelle est votre politique de retour?", answer: "We accept returns within 14 days of delivery for items in their original condition. Graded cards and sealed products must be unopened.", answerFr: "Nous acceptons les retours dans les 14 jours suivant la livraison pour les articles dans leur état d'origine. Les cartes gradées et les produits scellés doivent être non ouverts." },
  { question: "How do I track my order?", questionFr: "Comment suivre ma commande?", answer: "Once your order ships, you'll receive a tracking number via email. You can also check your order status in your account dashboard under 'My Orders'.", answerFr: "Une fois votre commande expédiée, vous recevrez un numéro de suivi par courriel. Vous pouvez également vérifier le statut de votre commande dans votre tableau de bord sous 'Mes Commandes'." },
  { question: "Can I sell my cards to PokéStop MTL?", questionFr: "Puis-je vendre mes cartes à PokéStop MTL?", answer: "Yes! We buy collections and individual high-value cards. Contact us through our contact form or visit us in Montreal for an in-person evaluation.", answerFr: "Oui! Nous achetons des collections et des cartes individuelles de haute valeur. Contactez-nous via notre formulaire de contact ou visitez-nous à Montréal pour une évaluation en personne." },
];

const categories = [
  { id: "pokemon-cards", labelKey: "cat.pokemon_cards" },
  { id: "yugioh", labelKey: "cat.yugioh" },
  { id: "mtg", labelKey: "cat.mtg" },
  { id: "n64", labelKey: "cat.n64" },
  { id: "marketplace", labelKey: "cat.marketplace" },
];

const gameFilters = ["pokemon-cards", "yugioh", "mtg", "n64", "marketplace"];
const rarityFilters = ["common", "uncommon", "rare", "ultra_rare", "secret_rare", "illustration_rare"];
const conditionFilters = ["mint", "near_mint", "excellent", "good", "played"];

const translations = {
  en: {
    "nav.home": "Home", "nav.shop": "Shop", "nav.pokemon_cards": "Cards", "nav.pokemon_boxes": "Boxes & Sealed", "nav.about": "About", "nav.contact": "Contact", "nav.faq": "FAQ", "nav.cart": "Cart", "nav.account": "Account", "nav.search": "Search products...",
    "hero.headline": "Trading Cards", "hero.desc": "Rare Pokémon cards, sealed booster boxes, and premium collectibles. Authenticated, graded, and ready for your collection.", "hero.cta": "Explore the Collection",
    "cat.pokemon_cards": "Pokémon Cards", "cat.pokemon_cards_desc": "Singles, holos, and ultra-rare pulls", "cat.pokemon_boxes": "Booster Boxes", "cat.pokemon_boxes_desc": "Sealed products and display boxes", "cat.yugioh": "Yu-Gi-Oh!", "cat.mtg": "Magic: The Gathering", "cat.n64": "Nintendo 64", "cat.marketplace": "My Inventory",
    "featured.title": "Featured Cards", "featured.subtitle": "Hand-picked rare and valuable cards from our vault", "featured.view_all": "View All", "featured.new": "New", "featured.hot": "Hot", "featured.rare": "Rare",
    "shop.title": "Shop", "shop.filters": "Filters", "shop.sort.newest": "Newest", "shop.sort.price_low": "Price: Low to High", "shop.sort.price_high": "Price: High to Low", "shop.sort.name": "Name A-Z", "shop.game": "Game", "shop.rarity": "Rarity", "shop.condition": "Condition", "shop.added": "Added!", "shop.results": "results", "shop.no_results": "No products found", "shop.clear_filters": "Clear Filters",
    "condition.mint": "Mint", "condition.near_mint": "Near Mint", "condition.excellent": "Excellent", "condition.good": "Good", "condition.played": "Played",
    "rarity.common": "Common", "rarity.uncommon": "Uncommon", "rarity.rare": "Rare", "rarity.ultra_rare": "Ultra Rare", "rarity.secret_rare": "Secret Rare", "rarity.illustration_rare": "Illustration Rare",
    "cart.title": "Shopping Cart", "cart.empty": "Your cart is empty", "cart.subtotal": "Subtotal", "cart.shipping": "Shipping", "cart.tax": "Tax (QST + GST)", "cart.total": "Total", "cart.checkout": "Proceed to Checkout", "cart.continue": "Continue Shopping", "cart.remove": "Remove", "cart.free_shipping": "Free shipping on orders over $100",
    "checkout.processing": "Processing...",
    "about.title": "About PokéStop MTL", "about.subtitle": "Your trusted source for premium trading cards and collectibles since 2020", "about.story_title": "Our Story", "about.story": "Born from a passion for collecting, PokéStop MTL started as a small operation in the heart of Montreal. Today, we serve collectors across Canada with authenticated, graded, and carefully curated trading cards and sealed products.", "about.mission_title": "Our Mission", "about.mission": "To provide collectors with a trustworthy, premium marketplace where every card is authenticated and every transaction is secure.", "about.values_title": "Our Values", "about.auth": "Authentication", "about.auth_desc": "Every card is verified for authenticity before listing", "about.trust": "Trust", "about.trust_desc": "Transparent grading, fair pricing, and secure transactions", "about.community": "Community", "about.community_desc": "Building a vibrant collector community in Montreal and beyond", "about.quality": "Quality", "about.quality_desc": "Only the finest cards and products make it to our vault",
    "contact.title": "Contact Us", "contact.subtitle": "Have a question? We'd love to hear from you.", "contact.name": "Name", "contact.email": "Email", "contact.subject": "Subject", "contact.message": "Message", "contact.send": "Send Message", "contact.sent": "Message sent! We'll get back to you soon.", "contact.address": "Montreal, QC, Canada", "contact.hours": "Mon-Fri: 10am - 6pm EST",
    "faq.title": "Frequently Asked Questions", "faq.subtitle": "Everything you need to know about shopping with us",
    "footer.desc": "Montreal's premier destination for rare trading cards, sealed products, and premium collectibles.", "footer.quick_links": "Quick Links", "footer.categories": "Categories", "footer.newsletter": "Newsletter", "footer.newsletter_desc": "Get notified about new arrivals and exclusive drops.", "footer.email_placeholder": "Enter your email", "footer.subscribe": "Subscribe", "footer.subscribed": "You're subscribed! We'll keep you updated.", "footer.invalid_email": "Please enter a valid email (e.g. name@example.com).", "footer.rights": "All rights reserved.", "footer.privacy": "Privacy Policy", "footer.terms": "Terms of Service", "footer.shipping_policy": "Shipping Policy",
    "new_arrivals.title": "New Arrivals", "new_arrivals.subtitle": "Fresh additions to the vault",
    "trust.authenticated": "Authenticated", "trust.graded": "Professionally Graded", "trust.secure": "Secure Checkout", "trust.quality": "Premium Quality",
    "account.title": "My Account", "account.subtitle": "Sign in or create an account to track orders, save your wishlist, and manage your collection.", "account.orders": "My Orders", "account.bids": "My Bids", "account.settings": "Settings", "account.login": "Sign In", "account.register": "Create Account", "account.forgot_password": "Forgot password?", "account.name": "Full name", "account.password_hint": "At least 8 characters",
    "wishlist.title": "My Wishlist", "wishlist.empty": "Your wishlist is empty", "wishlist.browse": "Browse Products",
    "general.coming_soon": "Coming soon",
    "order_summary": "Order Summary", "free": "FREE",
    "price.contact": "Contact",
    "form.processing": "Processing...",
    "form.error": "An error occurred. Please try again.",
  },
  fr: {
    "nav.home": "Accueil", "nav.shop": "Boutique", "nav.pokemon_cards": "Cartes", "nav.pokemon_boxes": "Boîtes & Scellés", "nav.about": "À propos", "nav.contact": "Contact", "nav.faq": "FAQ", "nav.cart": "Panier", "nav.account": "Compte", "nav.search": "Rechercher des produits...",
    "hero.headline": "Cartes à collectionner", "hero.desc": "Cartes Pokémon rares, boîtes de boosters scellées et objets de collection premium. Authentifiés, gradés et prêts pour votre collection.", "hero.cta": "Explorer la Collection",
    "cat.pokemon_cards": "Cartes Pokémon", "cat.pokemon_cards_desc": "Singles, holos et tirages ultra-rares", "cat.pokemon_boxes": "Boîtes de Boosters", "cat.pokemon_boxes_desc": "Produits scellés et boîtes d'affichage", "cat.yugioh": "Yu-Gi-Oh!", "cat.mtg": "Magic: The Gathering", "cat.n64": "Nintendo 64", "cat.marketplace": "Mon Inventaire",
    "featured.title": "Cartes en Vedette", "featured.subtitle": "Cartes rares et précieuses sélectionnées de notre coffre-fort", "featured.view_all": "Voir Tout", "featured.new": "Nouveau", "featured.hot": "Populaire", "featured.rare": "Rare",
    "shop.title": "Boutique", "shop.filters": "Filtres", "shop.sort.newest": "Plus récent", "shop.sort.price_low": "Prix: Croissant", "shop.sort.price_high": "Prix: Décroissant", "shop.sort.name": "Nom A-Z", "shop.game": "Jeu", "shop.rarity": "Rareté", "shop.condition": "État", "shop.added": "Ajouté!", "shop.results": "résultats", "shop.no_results": "Aucun produit trouvé", "shop.clear_filters": "Effacer les Filtres",
    "condition.mint": "Neuf", "condition.near_mint": "Quasi Neuf", "condition.excellent": "Excellent", "condition.good": "Bon", "condition.played": "Joué",
    "rarity.common": "Commune", "rarity.uncommon": "Peu Commune", "rarity.rare": "Rare", "rarity.ultra_rare": "Ultra Rare", "rarity.secret_rare": "Secrète Rare", "rarity.illustration_rare": "Illustration Rare",
    "cart.title": "Panier", "cart.empty": "Votre panier est vide", "cart.subtotal": "Sous-total", "cart.shipping": "Livraison", "cart.tax": "Taxes (TVQ + TPS)", "cart.total": "Total", "cart.checkout": "Passer à la Caisse", "cart.continue": "Continuer les Achats", "cart.remove": "Retirer", "cart.free_shipping": "Livraison gratuite pour les commandes de plus de 100$",
    "checkout.processing": "Traitement en cours...",
    "about.title": "À propos de PokéStop MTL", "about.subtitle": "Votre source de confiance pour les cartes à collectionner et les objets de collection premium depuis 2020", "about.story_title": "Notre Histoire", "about.story": "Née d'une passion pour la collection, PokéStop MTL a commencé comme une petite opération au cœur de Montréal. Aujourd'hui, nous servons des collectionneurs à travers le Canada avec des cartes à collectionner et des produits scellés authentifiés, gradés et soigneusement sélectionnés.", "about.mission_title": "Notre Mission", "about.mission": "Offrir aux collectionneurs un marché premium et digne de confiance où chaque carte est authentifiée et chaque transaction est sécurisée.", "about.values_title": "Nos Valeurs", "about.auth": "Authentification", "about.auth_desc": "Chaque carte est vérifiée pour son authenticité avant la mise en vente", "about.trust": "Confiance", "about.trust_desc": "Gradation transparente, prix équitables et transactions sécurisées", "about.community": "Communauté", "about.community_desc": "Construire une communauté de collectionneurs vibrante à Montréal et au-delà", "about.quality": "Qualité", "about.quality_desc": "Seules les meilleures cartes et produits arrivent dans notre coffre-fort",
    "contact.title": "Contactez-nous", "contact.subtitle": "Une question? Nous serions ravis de vous entendre.", "contact.name": "Nom", "contact.email": "Courriel", "contact.subject": "Sujet", "contact.message": "Message", "contact.send": "Envoyer le Message", "contact.sent": "Message envoyé! Nous vous répondrons bientôt.", "contact.address": "Montréal, QC, Canada", "contact.hours": "Lun-Ven: 10h - 18h HNE",
    "faq.title": "Questions Fréquemment Posées", "faq.subtitle": "Tout ce que vous devez savoir pour magasiner avec nous",
    "footer.desc": "La destination première de Montréal pour les cartes à collectionner rares, les produits scellés et les objets de collection premium.", "footer.quick_links": "Liens Rapides", "footer.categories": "Catégories", "footer.newsletter": "Infolettre", "footer.newsletter_desc": "Soyez notifié des nouveautés et des offres exclusives.", "footer.email_placeholder": "Entrez votre courriel", "footer.subscribe": "S'abonner", "footer.subscribed": "Vous êtes inscrit! Nous vous tiendrons informés.", "footer.invalid_email": "Veuillez entrer un courriel valide (ex. nom@exemple.com).", "footer.rights": "Tous droits réservés.", "footer.privacy": "Politique de Confidentialité", "footer.terms": "Conditions d'Utilisation", "footer.shipping_policy": "Politique de Livraison",
    "new_arrivals.title": "Nouveautés", "new_arrivals.subtitle": "Ajouts récents au coffre-fort",
    "trust.authenticated": "Authentifié", "trust.graded": "Gradés par des pros", "trust.secure": "Paiement sécurisé", "trust.quality": "Qualité premium",
    "account.title": "Mon Compte", "account.subtitle": "Connectez-vous ou créez un compte pour suivre vos commandes, sauvegarder votre liste de souhaits et gérer votre collection.", "account.orders": "Mes Commandes", "account.bids": "Mes Enchères", "account.settings": "Paramètres", "account.login": "Se Connecter", "account.register": "Créer un Compte", "account.forgot_password": "Mot de passe oublié?", "account.name": "Nom complet", "account.password_hint": "Au moins 8 caractères",
    "wishlist.title": "Ma Liste de Souhaits", "wishlist.empty": "Votre liste de souhaits est vide", "wishlist.browse": "Parcourir les Produits",
    "general.coming_soon": "Bientôt disponible",
    "order_summary": "Résumé de la commande", "free": "GRATUIT",
    "price.contact": "Contact",
    "form.processing": "Traitement en cours...",
    "form.error": "Une erreur s'est produite. Veuillez réessayer.",
  },
};
