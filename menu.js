const PHONE = "919718631329";
const ZOMATO_LINK = "https://www.zomato.com/saharsa/br-19-saharsa-locality/order";
const SWIGGY_LINK = "https://www.swiggy.com/city/saharsa/br-19-restaurant-jay-prabha-nagar-rest1082729";

const menu = {
  "Starters (Veg)": [
    ["Paneer Tikka", 294],
    ["Mushroom Tikka", 364],
    ["Paneer Chilli", 289],
    ["Mushroom Chilli", 364],
    ["Chilli Potato", 199],
    ["Baby Corn Chilli", 262],
    ["Crispy Corn", 199],
    ["Crispy Baby Corn (Serves 2)", 199],
    ["Crispy Corn Salad", 220]
  ],
  "Starters (Chicken)": [
    ["Tandoori Chicken", 363],
    ["Chicken Garlic Tikka", 296],
    ["Chicken Tikka", 294],
    ["Chicken Lolipop (6 Pieces)", 406],
    ["Boneless Chilli Chicken Dry", 386],
    ["Roasted Chicken", 337],
    ["Chicken Malai Tikka", 336],
    ["Chicken Seekh Kebab", 219],
    ["Special Chicken Seekh Kebab", 199]
  ],
  "Main Course (Veg)": [
    ["Mushroom Kadhai", 419],
    ["Mushroom Masala", 392],
    ["Mix Veg", 270],
    ["Dal Fry", 230],
    ["Dal Tadka", 243],
    ["Plain Dal", 149],
    ["Paneer Kadhai", 338],
    ["Shahi Paneer", 323],
    ["Paneer Masala", 296],
    ["Paneer Lababdar", 336],
    ["Paneer Butter Masala", 311]
  ],
  "Main Course (Chicken & Mutton)": [
    ["Chicken Masala", 329],
    ["Chicken Do Pyaaza", 282],
    ["Tawa Chicken", 336],
    ["Lababdar Chicken", 336],
    ["Rara Chicken", 336],
    ["Kadhai Chicken", 309],
    ["Butter Chicken", 329],
    ["Chicken Kolhapuri", 338],
    ["Afghani Chicken", 419],
    ["Boneless Chilli Chicken Gravy", 365],
    ["Mutton Kolhapuri", 322],
    ["Mutton Hari Mirch", 295],
    ["Mutton Curry", 289]
  ],
  "Breads": [
    ["Tandoori Roti", 27],
    ["Tandoori Butter Roti", 34],
    ["Naan Plain", 48],
    ["Butter Naan", 54],
    ["Laccha Paratha", 54],
    ["Garlic Naan", 68]
  ],
  "Rice & Biryani": [
    ["Steamed Plain Rice", 95],
    ["Jeera Rice", 99],
    ["Veg Biryani", 201],
    ["Chicken Dum Biryani", 169],
    ["Roasted Chicken Biryani", 179],
    ["Mutton Biryani", 297]
  ],
  "Fried Rice & Noodles": [
    ["Egg Fried Rice", 162],
    ["Chicken Fried Rice", 201],
    ["Veg Noodles", 137],
    ["Paneer Noodles", 175],
    ["Chilli Garlic Noodles", 171],
    ["Egg Noodles", 160],
    ["Chicken Noodles", 201],
    ["Plain Chicken Chowmein", 199]
  ],
  "Momos": [
    ["Paneer Steamed Momos (8pc)", 120],
    ["Veg Fried Momos (8pc)", 140],
    ["Veg Kurkure Momos (8pc)", 170],
    ["Chicken Steamed Momos (8pc)", 134],
    ["Chicken Kurkure Momos (8pc)", 185],
    ["Chicken Fried Momos (8pc)", 150]
  ],
  "Combos": [
    ["Chicken Butter Masala (4pc) + 4 Roti", 349],
    ["Chicken Masala (4pc) + 4 Roti", 349],
    ["Chicken Curry (2pc) + Jeera Rice", 219]
  ],
  "Meals Under ₹199": [
    ["Paneer Steamed Momos (5pc) + Green Salad", 199],
    ["Veg Noodles + Plain Veg Soup", 199],
    ["Paneer Noodles + Green Salad", 199],
    ["Chicken Steamed Momos (5pc) + Green Salad", 199]
  ]
};

// Turns "Butter Chicken" into "butter-chicken" -- the photo filename
// we look for in photos/menu/. Owner just needs to name the photo
// this way and it will show up automatically.
function slugify(name) {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function buildMenu() {
  const container = document.getElementById("menu-container");
  let html = "";
  for (const category in menu) {
    html += `<div class="menu-category"><h3>${category}</h3><div class="menu-items">`;
    menu[category].forEach(([name, price]) => {
      const msg = encodeURIComponent(`Hi! I want to order: ${name} - Rs.${price}`);
      const slug = slugify(name);
      const photoPath = `photos/menu/${slug}.jpg`;
      html += `
        <div class="menu-item">
          <img class="item-photo" src="${photoPath}" alt="${name}"
               onerror="this.onerror=null;this.src='photos/placeholder.jpg';">
          <div class="item-info">
            <span class="item-name">${name}</span>
            <span class="item-price">₹${price}</span>
          </div>
          <a class="item-order" href="https://wa.me/${PHONE}?text=${msg}" target="_blank">Order</a>
        </div>`;
    });
    html += `</div></div>`;
  }
  container.innerHTML = html;
}

buildMenu();
