// Remembers the customer's name, phone and delivery address on this
// device (localStorage) so they don't have to type it every time they
// order. This is NOT a real account/login -- it's just a convenience
// so WhatsApp orders always include their contact details.

const CUSTOMER_KEY = "br19_customer_info";
let pendingOrder = null;      // { name, price } waiting for customer details
let reviewOrder = null;       // { name, price, qty } currently in the review popup

function getCustomerInfo() {
  const raw = localStorage.getItem(CUSTOMER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function saveCustomerInfoToStorage(info) {
  localStorage.setItem(CUSTOMER_KEY, JSON.stringify(info));
}

function openCustomerModal() {
  const existing = getCustomerInfo();
  if (existing) {
    document.getElementById("custName").value = existing.name || "";
    document.getElementById("custPhone").value = existing.phone || "";
    document.getElementById("custAddress").value = existing.address || "";
  }
  document.getElementById("customerModal").style.display = "flex";
}

function closeCustomerModal() {
  document.getElementById("customerModal").style.display = "none";
  pendingOrder = null;
  sessionStorage.setItem("br19_skipped_details", "1");
}

function submitCustomerInfo() {
  const name = document.getElementById("custName").value.trim();
  const phone = document.getElementById("custPhone").value.trim();
  const address = document.getElementById("custAddress").value.trim();
  const errorEl = document.getElementById("customerFormError");

  if (!name || !phone || !address) {
    errorEl.textContent = "Please fill in all three fields.";
    return;
  }
  errorEl.textContent = "";

  saveCustomerInfoToStorage({ name, phone, address });
  document.getElementById("customerModal").style.display = "none";

  if (pendingOrder) {
    const order = pendingOrder;
    pendingOrder = null;
    openOrderReviewModal(order.name, order.price);
  }
}

// ---------- Order review (quantity + confirm) ----------

function openOrderReviewModal(dishName, price) {
  reviewOrder = { name: dishName, price: price, qty: 1 };
  document.getElementById("reviewDishName").textContent = dishName;
  document.getElementById("reviewDishPrice").textContent = "₹" + price + " each";
  document.getElementById("reviewQty").textContent = reviewOrder.qty;
  document.getElementById("locationNote").textContent = "";
  document.getElementById("orderReviewModal").style.display = "flex";
}

function closeOrderReviewModal() {
  document.getElementById("orderReviewModal").style.display = "none";
  reviewOrder = null;
}

function changeReviewQty(delta) {
  if (!reviewOrder) return;
  reviewOrder.qty = Math.max(1, reviewOrder.qty + delta);
  document.getElementById("reviewQty").textContent = reviewOrder.qty;
}

// Called from the "Order" button on each menu item.
function handleOrderClick(dishName, price) {
  const customer = getCustomerInfo();
  if (!customer) {
    pendingOrder = { name: dishName, price: price };
    openCustomerModal();
    return;
  }
  openOrderReviewModal(dishName, price);
}

// Tries to get the customer's live GPS location (with their permission).
// Resolves to a Google Maps link, or null if denied/unavailable.
function attemptGetLocation() {
  return new Promise(resolve => {
    if (!navigator.geolocation) { resolve(null); return; }
    navigator.geolocation.getCurrentPosition(
      pos => resolve(`https://www.google.com/maps?q=${pos.coords.latitude},${pos.coords.longitude}`),
      () => resolve(null),
      { timeout: 6000 }
    );
  });
}

async function confirmOrderAndSend() {
  if (!reviewOrder) return;
  const noteEl = document.getElementById("locationNote");
  noteEl.textContent = "📍 Getting your location...";

  const locationLink = await attemptGetLocation();
  const customer = getCustomerInfo();

  const lines = [
    `Hi BR 19 Restaurant! I'd like to order:`,
    `${reviewOrder.name} x${reviewOrder.qty} - ₹${reviewOrder.price} each`,
    ``,
    `Name: ${customer.name}`,
    `Phone: ${customer.phone}`,
    `Delivery Address: ${customer.address}`
  ];
  if (locationLink) {
    lines.push(`Live Location: ${locationLink}`);
    noteEl.textContent = "✅ Location added. Opening WhatsApp...";
  } else {
    noteEl.textContent = "Opening WhatsApp (location not shared)...";
  }

  const msg = encodeURIComponent(lines.join("\n"));
  window.open(`https://wa.me/919718631329?text=${msg}`, "_blank");

  setTimeout(() => {
    closeOrderReviewModal();
  }, 800);
}

// Show the details form automatically as soon as the site loads,
// if we don't already have the customer's details saved on this phone,
// and they haven't already skipped it once this visit.
window.addEventListener("DOMContentLoaded", () => {
  if (!getCustomerInfo() && !sessionStorage.getItem("br19_skipped_details")) {
    openCustomerModal();
  }
});
