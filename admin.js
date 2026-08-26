// ============ SETUP: edit these two lines after you upload this file ============
const GITHUB_OWNER = "Br19saharsa";   // your GitHub username
const GITHUB_REPO  = "br19-restaurant";         // your repository name
const GITHUB_BRANCH = "main";
// ==================================================================================

// Password is stored as a hash, not plain text, so it isn't obvious in the file.
// Default password is: br19admin123  (change it -- see AdminSetup.txt)
const PASSWORD_HASH = "03d786374997b10fe96e0675bcced8f6f776f244e56d4d4bc198ccc7538d0cc7";

async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function tryLogin() {
  const input = document.getElementById("passwordInput").value;
  const hash = await sha256(input);
  const errorEl = document.getElementById("loginError");
  if (hash === PASSWORD_HASH) {
    document.getElementById("lockScreen").style.display = "none";
    document.getElementById("panel").style.display = "block";
    menuReady.then(populateDishDropdown);
    checkTokenSaved();
  } else {
    errorEl.textContent = "Wrong password, try again.";
  }
}

function slugify(name) {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function populateDishDropdown() {
  const slugSelects = [document.getElementById("dishSelect"), document.getElementById("availDishSelect")];
  slugSelects.forEach(select => {
    if (!select) return;
    select.innerHTML = "";
    for (const category in menu) {
      const group = document.createElement("optgroup");
      group.label = category;
      menu[category].forEach(([name]) => {
        const opt = document.createElement("option");
        opt.value = slugify(name);
        opt.textContent = name;
        group.appendChild(opt);
      });
      select.appendChild(group);
    }
  });

  // price dropdown needs category+name (not slug) so we can locate it in menu-data.json
  const priceSelect = document.getElementById("priceDishSelect");
  if (priceSelect) {
    priceSelect.innerHTML = "";
    for (const category in menu) {
      const group = document.createElement("optgroup");
      group.label = category;
      menu[category].forEach(([name]) => {
        const opt = document.createElement("option");
        opt.value = `${category}|||${name}`;
        opt.textContent = name;
        group.appendChild(opt);
      });
      priceSelect.appendChild(group);
    }
    prefillCurrentPrice();
  }
}

function prefillCurrentPrice() {
  const priceSelect = document.getElementById("priceDishSelect");
  if (!priceSelect || !priceSelect.value) return;
  const [category, name] = priceSelect.value.split("|||");
  const item = (menu[category] || []).find(([n]) => n === name);
  document.getElementById("newPriceInput").value = item ? item[1] : "";
}

function checkTokenSaved() {
  const token = localStorage.getItem("br19_gh_token");
  if (token) {
    document.getElementById("tokenSetup").style.display = "none";
    document.getElementById("uploadSection").style.display = "block";
  }
}

function saveToken() {
  const token = document.getElementById("tokenInput").value.trim();
  if (!token) return;
  localStorage.setItem("br19_gh_token", token);
  checkTokenSaved();
}

function forgetKey() {
  localStorage.removeItem("br19_gh_token");
  document.getElementById("tokenSetup").style.display = "block";
  document.getElementById("uploadSection").style.display = "none";
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function githubUploadFile(path, base64Content, commitMessage, statusEl) {
  const token = localStorage.getItem("br19_gh_token");
  const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/${path}`;

  statusEl.className = "admin-status pending";
  statusEl.textContent = "Uploading...";

  try {
    // check if file already exists, to get its sha (needed to overwrite)
    let sha = undefined;
    const existing = await fetch(apiUrl + `?ref=${GITHUB_BRANCH}`, {
      headers: { Authorization: `token ${token}` }
    });
    if (existing.status === 200) {
      const data = await existing.json();
      sha = data.sha;
    }

    const res = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `token ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: commitMessage,
        content: base64Content,
        branch: GITHUB_BRANCH,
        ...(sha ? { sha } : {})
      })
    });

    if (res.ok) {
      statusEl.className = "admin-status ok";
      statusEl.textContent = "✅ Uploaded! It may take a minute to show on the site.";
    } else {
      const err = await res.json();
      statusEl.className = "admin-status err";
      statusEl.textContent = "❌ Failed: " + (err.message || "check your key and try again.");
    }
  } catch (e) {
    statusEl.className = "admin-status err";
    statusEl.textContent = "❌ Something went wrong. Check your internet and try again.";
  }
}

async function uploadDishPhoto() {
  const slug = document.getElementById("dishSelect").value;
  const fileInput = document.getElementById("dishPhoto");
  const statusEl = document.getElementById("dishStatus");
  if (!fileInput.files.length) {
    statusEl.className = "admin-status err";
    statusEl.textContent = "Please choose a photo first.";
    return;
  }
  const base64 = await fileToBase64(fileInput.files[0]);
  await githubUploadFile(`photos/menu/${slug}.jpg`, base64, `Add photo for ${slug}`, statusEl);
}

async function uploadGalleryPhoto() {
  const fileInput = document.getElementById("galleryPhoto");
  const statusEl = document.getElementById("galleryStatus");
  if (!fileInput.files.length) {
    statusEl.className = "admin-status err";
    statusEl.textContent = "Please choose a photo first.";
    return;
  }
  const timestamp = Date.now();
  const base64 = await fileToBase64(fileInput.files[0]);
  await githubUploadFile(`photos/gallery-${timestamp}.jpg`, base64, `Add gallery photo`, statusEl);
}

async function setAvailability(isAvailable) {
  const slug = document.getElementById("availDishSelect").value;
  const statusEl = document.getElementById("availStatus");
  const token = localStorage.getItem("br19_gh_token");
  const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/availability.json`;

  statusEl.className = "admin-status pending";
  statusEl.textContent = "Saving...";

  try {
    let data = {};
    let sha;
    const existing = await fetch(apiUrl + `?ref=${GITHUB_BRANCH}`, {
      headers: { Authorization: `token ${token}` }
    });
    if (existing.status === 200) {
      const json = await existing.json();
      sha = json.sha;
      data = JSON.parse(decodeURIComponent(escape(atob(json.content))));
    }
    data[slug] = isAvailable;

    const newContent = btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))));
    const res = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `token ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: `Mark ${slug} as ${isAvailable ? "available" : "sold out"}`,
        content: newContent,
        branch: GITHUB_BRANCH,
        ...(sha ? { sha } : {})
      })
    });

    if (res.ok) {
      statusEl.className = "admin-status ok";
      statusEl.textContent = isAvailable
        ? "✅ Marked available on the website."
        : "🚫 Marked sold out on the website.";
    } else {
      const err = await res.json();
      statusEl.className = "admin-status err";
      statusEl.textContent = "❌ Failed: " + (err.message || "check your key and try again.");
    }
  } catch (e) {
    statusEl.className = "admin-status err";
    statusEl.textContent = "❌ Something went wrong. Check your internet and try again.";
  }
}

async function updatePrice() {
  const raw = document.getElementById("priceDishSelect").value;
  const [category, name] = raw.split("|||");
  const newPriceRaw = document.getElementById("newPriceInput").value.trim();
  const statusEl = document.getElementById("priceStatus");
  const token = localStorage.getItem("br19_gh_token");
  const apiUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/contents/menu-data.json`;

  if (!newPriceRaw) {
    statusEl.className = "admin-status err";
    statusEl.textContent = "Please enter a price.";
    return;
  }

  statusEl.className = "admin-status pending";
  statusEl.textContent = "Saving...";

  try {
    const existing = await fetch(apiUrl + `?ref=${GITHUB_BRANCH}`, {
      headers: { Authorization: `token ${token}` }
    });
    if (existing.status !== 200) throw new Error("Could not read the current menu.");
    const json = await existing.json();
    const sha = json.sha;
    const data = JSON.parse(decodeURIComponent(escape(atob(json.content))));

    const items = data[category];
    const idx = items.findIndex(item => item[0] === name);
    if (idx === -1) throw new Error("Dish not found.");

    // Numbers stay numbers (so ₹ formatting matches); "199/349" style stays text.
    const newPrice = /^\d+$/.test(newPriceRaw) ? Number(newPriceRaw) : newPriceRaw;
    items[idx][1] = newPrice;

    const newContent = btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))));
    const res = await fetch(apiUrl, {
      method: "PUT",
      headers: {
        Authorization: `token ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: `Update price: ${name} -> ${newPriceRaw}`,
        content: newContent,
        branch: GITHUB_BRANCH,
        sha
      })
    });

    if (res.ok) {
      statusEl.className = "admin-status ok";
      statusEl.textContent = `✅ ${name} price updated to ₹${newPriceRaw}.`;
      menu[category][idx][1] = newPrice; // keep dropdown in sync without reloading
    } else {
      const err = await res.json();
      statusEl.className = "admin-status err";
      statusEl.textContent = "❌ Failed: " + (err.message || "check your key and try again.");
    }
  } catch (e) {
    statusEl.className = "admin-status err";
    statusEl.textContent = "❌ Something went wrong. Check your internet and try again.";
  }
}
