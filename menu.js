const PHONE = "919718631329";
const ZOMATO_LINK = "https://www.zomato.com/saharsa/br-19-saharsa-locality/order";
const SWIGGY_LINK = "https://www.swiggy.com/city/saharsa/br-19-restaurant-jay-prabha-nagar-rest1082729";

// The actual menu (names + prices) now lives in menu-data.json so the
// owner can change prices from the Owner Panel without touching code.
let menu = {};
const menuReady = fetch("menu-data.json")
  .then(res => res.json())
  .then(data => { menu = data; return menu; })
  .catch(() => { menu = {}; return menu; });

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

function buildMenu(availability) {
  availability = availability || {};
  const container = document.getElementById("menu-container");
  if (!container) return; // not on this page (e.g. admin panel) -- skip safely
  let html = "";
  for (const category in menu) {
    html += `<div class="menu-category"><h3>${category}</h3><div class="menu-items">`;
    menu[category].forEach(([name, price]) => {
      const slug = slugify(name);
      const photoPath = `photos/menu/${slug}.jpg`;
      const isAvailable = availability[slug] !== false; // default true if not listed
      const safeName = name.replace(/'/g, "\\'");
      html += `
        <div class="menu-item${isAvailable ? "" : " sold-out"}">
          <img class="item-photo" src="${photoPath}" alt="${name}"
               onerror="this.onerror=null;this.src='photos/placeholder.jpg';">
          <div class="item-info">
            <span class="item-name">${name}</span>
            <span class="item-price">₹${price}</span>
          </div>
          ${isAvailable
            ? `<button class="item-order" onclick="handleOrderClick('${safeName}', '${price}')">Order</button>`
            : `<span class="item-soldout-badge">Sold Out</span>`}
        </div>`;
    });
    html += `</div></div>`;
  }
  container.innerHTML = html;
}

function loadMenuWithAvailability() {
  Promise.all([
    menuReady,
    fetch("availability.json").then(res => res.ok ? res.json() : {}).catch(() => ({}))
  ]).then(([_, availability]) => buildMenu(availability));
}

loadMenuWithAvailability();
