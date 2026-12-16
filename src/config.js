// ---- Things YOU (the developer) change before publishing ----

// A small JSON file you host anywhere public (GitHub raw, Firebase Hosting, your website).
// When you release a new version, bump "latestVersion" in that file and every user gets the update popup.
// See version.json in the project root for the format. Leave '' to turn the check off.
export const UPDATE_CHECK_URL = 'https://bloom-period-tracker.pages.dev/version.json';

// Your store pages (fill in after you publish).
// The app is shared as an APK from the website, so the update button downloads the newest APK.
export const PLAY_STORE_URL = 'https://github.com/nitesh2907/bloom-period-tracker/releases/latest/download/bloom.apk';
export const APP_STORE_URL = 'https://apps.apple.com/app/id0000000000';

// Quick-commerce apps for ordering pads. Opening these links opens the app if it is installed.
export const SHOPS = [
  { id: 'blinkit', logo: require('../assets/shops/blinkit.png'), name: 'Blinkit', color: '#F8CB46', text: '#1A1A1A', url: (q) => `https://blinkit.com/s/?q=${encodeURIComponent(q)}` },
  { id: 'instamart', logo: require('../assets/shops/instamart.png'), name: 'Swiggy Instamart', color: '#FC8019', text: '#FFFFFF', url: (q) => `https://www.swiggy.com/instamart/search?custom_back=true&query=${encodeURIComponent(q)}` },
  { id: 'zepto', logo: require('../assets/shops/zepto.png'), name: 'Zepto', color: '#5E1A8C', text: '#FFFFFF', url: (q) => `https://www.zeptonow.com/search?query=${encodeURIComponent(q)}` },
  { id: 'bbnow', logo: require('../assets/shops/bigbasket.png'), name: 'BigBasket', color: '#84C225', text: '#1A1A1A', url: (q) => `https://www.bigbasket.com/ps/?q=${encodeURIComponent(q)}` },
];

// Restaurant food delivery (for her cravings). Opens the Swiggy app if installed.
export const FOOD_ORDER_URL = (q) => `https://www.swiggy.com/search?query=${encodeURIComponent(q)}`;

// "Order food" buttons: open the Zomato / Swiggy app straight away (website if the app isn't installed).
// `search` = link that opens that app's search results for a food (used for her saved snacks).
// Zomato has no public search link, so the app copies the food name for her to paste instead.
export const FOOD_APPS = [
  { id: 'zomato', name: 'Zomato', logo: require('../assets/shops/zomato.png'), color: '#E23744', app: 'zomato://', web: 'https://www.zomato.com/' },
  { id: 'swiggy', name: 'Swiggy', logo: require('../assets/shops/swiggy.png'), color: '#FF5200', app: 'swiggy://', web: 'https://www.swiggy.com/', search: (q) => `https://www.swiggy.com/search?query=${encodeURIComponent(q)}` },
];

// Shown once in a "What's new" popup after she updates to this version.
export const WHATS_NEW = [
  'Save your favourite snacks & food – tap one to see its rates on Zomato or Swiggy.',
  'Your period now ends by itself after your set number of days (you can still stop it early).',
  'A notification when your period is over, with how many days until the next one.',
  'Bloom checks for new versions whenever you open it.',
];
