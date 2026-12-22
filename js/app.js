/* ================= Star Fashion Saidpur – Store Engine ================= */
(() => {
"use strict";
const STORE = "Star Fashion Saidpur";
const K = {prod:"sfs_products",cat:"sfs_categories",users:"sfs_users",sess:"sfs_session",cart:"sfs_cart",orders:"sfs_orders",wish:"sfs_wish",msgs:"sfs_messages",admin:"sfs_admin",adminSess:"sfs_admin_session",ver:"sfs_version"};
const VERSION = "1.0";
const COUPONS = {STAR10:{type:"pct",val:10,label:"10% off"}, WELCOME100:{type:"flat",val:100,min:999,label:"₹100 off on ₹999+"}};
const FREE_SHIP = 999, SHIP = 79;

/* ---------- storage helpers ---------- */
const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { toast("Storage full – use smaller images", true); return false; } };
const hash = s => { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36); };

function seed(force) {
  if (force || get(K.ver) !== VERSION) {
    set(K.prod, DEFAULT_PRODUCTS); set(K.cat, DEFAULT_CATEGORIES);
    if (force || !get(K.admin)) set(K.admin, {user:"admin", pass:hash("Star@123")});
    set(K.ver, VERSION);
  }
}
seed(false);

/* ---------- state accessors ---------- */
const products = () => get(K.prod, []);
const cats = () => get(K.cat, []);
const catName = id => (cats().find(c => c.id === id) || {name:id}).name;
const prodById = id => products().find(p => p.id === id);
const user = () => { const e = get(K.sess); return e ? get(K.users, []).find(u => u.email === e) : null; };
const isAdmin = () => get(K.adminSess) === true;
const cart = () => get(K.cart, []);
const wish = () => get(K.wish, []);

/* ---------- utils ---------- */
const $ = s => document.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const inr = n => "₹" + Math.round(Number(n) || 0).toLocaleString("en-IN");
const pct = p => p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
const stars = r => "★".repeat(Math.round(r || 0)) + "☆".repeat(5 - Math.round(r || 0));
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
function toast(msg, err) { const t = document.createElement("div"); t.className = "toast" + (err ? " err" : ""); t.textContent = msg; $("#toasts").appendChild(t); setTimeout(() => t.remove(), 2800); }
function openModal(html) { $("#modalBox").innerHTML = html; $("#modal").classList.add("show"); }
function closeModal() { $("#modal").classList.remove("show"); }
$("#modal").addEventListener("click", e => { if (e.target.id === "modal" || e.target.closest("[data-close]")) closeModal(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

function readImage(file, cb) { // resize uploads to keep storage small
  const fr = new FileReader();
  fr.onload = () => { const im = new Image(); im.onload = () => { const W = 600, s = Math.min(1, W / im.width); const c = document.createElement("canvas"); c.width = im.width * s; c.height = im.height * s; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL("image/jpeg", .78)); }; im.src = fr.result; };
  fr.readAsDataURL(file);
}

/* ---------- header ---------- */
function refreshHeader() {
  const c = cart().reduce((a, i) => a + i.qty, 0);
  $("#cartCount").textContent = c; $("#wishCount").textContent = wish().length;
  $("#accBtn").title = user() ? "Hi, " + user().name : "Login / Register";
  const cs = cats();
  $("#ddMenu").innerHTML = cs.map(x => `<a href="#/shop/${x.id}"><img src="${esc(x.img)}" alt="">${esc(x.name)}</a>`).join("");
  $("#footCats").innerHTML = cs.map(x => `<a href="#/shop/${x.id}">${esc(x.name)}</a>`).join("");
}
$("#burger").onclick = () => $("#nav").classList.toggle("open");
$("#searchForm").onsubmit = e => { e.preventDefault(); location.hash = "#/shop?q=" + encodeURIComponent($("#searchInput").value.trim()); };
$("#yr").textContent = new Date().getFullYear();

/* ---------- cart / wishlist actions ---------- */
function addToCart(id, size, qty = 1) {
  const p = prodById(id); if (!p || !p.active) return toast("Product not available", true);
  if (p.stock <= 0) return toast("Sorry, this item is out of stock", true);
  size = size || p.sizes[0];
  const c = cart(); const ex = c.find(i => i.id === id && i.size === size);
  const inCart = c.filter(i => i.id === id).reduce((a, i) => a + i.qty, 0);
  if (inCart + qty > p.stock) return toast(`Only ${p.stock} piece(s) in stock`, true);
  ex ? ex.qty += qty : c.push({id, size, qty});
  set(K.cart, c); refreshHeader(); toast(`Added to bag • ${p.name} (${size})`);
}
function toggleWish(id) {
  let w = wish(); const on = w.includes(id);
  w = on ? w.filter(x => x !== id) : [...w, id]; set(K.wish, w); refreshHeader();
  toast(on ? "Removed from wishlist" : "Saved to wishlist ♡");
  document.querySelectorAll(`[data-wish="${id}"]`).forEach(b => { b.classList.toggle("on", !on); b.textContent = !on ? "♥" : "♡"; });
  if (route().page === "wishlist") render();
}

/* ---------- components ---------- */
function card(p) {
  const w = wish().includes(p.id), off = pct(p), oos = p.stock <= 0;
  return `<div class="card fade">
    <div class="ph" data-go="#/product/${p.id}">
      <img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy">
      ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}
      ${off ? `<span class="off">${off}% OFF</span>` : ""}
      <button class="heart ${w ? "on" : ""}" data-wish="${p.id}" aria-label="Wishlist">${w ? "♥" : "♡"}</button>
      ${oos ? `<div class="oos"><span>OUT OF STOCK</span></div>` : ""}
    </div>
    <div class="bd">
      <span class="ct">${esc(catName(p.cat))}</span>
      <h3 data-go="#/product/${p.id}">${esc(p.name)}</h3>
      <div class="stars">${stars(p.rating)} <span class="muted" style="font-size:12px">${p.rating || ""}</span></div>
      <div class="price"><b>${inr(p.price)}</b>${p.mrp > p.price ? `<s>${inr(p.mrp)}</s>` : ""}</div>
      ${!oos && p.stock <= 5 ? `<span class="low">Only ${p.stock} left!</span>` : ""}
      <button class="btn sm" data-add="${p.id}" ${oos ? "disabled" : ""}>${oos ? "Out of Stock" : "🛍 Add to Bag"}</button>
    </div></div>`;
}
const band = (t, s, crumb) => `<section class="ph-band"><div class="wrap"><div class="crumb">${crumb || "Home"}</div><h1>${t}</h1>${s ? `<p>${s}</p>` : ""}</div></section>`;

/* global click delegation */
document.addEventListener("click", e => {
  const a = e.target.closest("[data-add]"); if (a) { e.stopPropagation(); addToCart(a.dataset.add); return; }
  const w = e.target.closest("[data-wish]"); if (w) { e.stopPropagation(); toggleWish(w.dataset.wish); return; }
  const g = e.target.closest("[data-go]"); if (g) { location.hash = g.dataset.go; }
});

/* ---------- router ---------- */
function route() {
  const h = location.hash.replace(/^#\/?/, "") || "home";
  const [path, qs] = h.split("?"); const parts = path.split("/");
  return {page: parts[0] || "home", arg: parts[1], q: new URLSearchParams(qs || "")};
}
const pages = {home, shop, product, cart: cartPage, checkout, account, wishlist: wishPage, about, contact, admin: adminPage};
function render() {
  const r = route(); const fn = pages[r.page] || home;
  $("#nav").classList.remove("open");
  document.querySelectorAll(".nav [data-r]").forEach(a => a.classList.toggle("on", a.dataset.r === r.page));
  app.innerHTML = ""; fn(r); refreshHeader(); window.scrollTo({top: 0});
}
window.addEventListener("hashchange", render);

/* ---------- HOME ---------- */
function home() {
  const P = products().filter(p => p.active), cs = cats();
  const feat = P.filter(p => p.featured).slice(0, 8);
  const best = [...P].sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 4);
  app.innerHTML = `
  <section class="hero"><div class="wrap hero-in">
    <div class="fade">
      <span class="eyebrow">NEW FESTIVE COLLECTION ${new Date().getFullYear()}</span>
      <h1>Grace in every <em>thread</em>,<br>style in every star.</h1>
      <p>Discover hand-picked salwar suits, bridal lehengas, shararas, kurtis, palazzos & cosy pajamas – plus adorable outfits for little Childs up to 6 years.</p>
      <div style="display:flex;gap:12px;flex-wrap:wrap"><a href="#/shop" class="btn gold">Shop Collection →</a><a href="#/shop/lehenga" class="btn ghost">Bridal Lehengas</a></div>
      <div class="hero-stats"><div><b>${P.length}+</b><span>Designs</span></div><div><b>${cs.length}</b><span>Categories</span></div><div><b>COD</b><span>Available</span></div></div>
    </div>
    <div class="hero-img"><img src="images/hero.jpg" alt="Maroon embroidered lehenga">
      <div class="hero-chip" style="left:-10px;top:30%"><b>Up to 45% OFF</b>Wedding Edit</div>
      <div class="hero-chip" style="right:0;bottom:60px"><b>★ 4.8</b>Loved by customers</div>
    </div></div></section>

  <section class="section"><div class="wrap">
    <div class="sec-head"><div><span class="orn">✦ SHOP BY CATEGORY ✦</span><h2>Find Your Style</h2></div><a href="#/shop" class="btn ghost sm">View All</a></div>
    <div class="cats">${cs.map(c => `<div class="cat" data-go="#/shop/${c.id}"><div class="ring"><img src="${esc(c.img)}" alt="${esc(c.name)}"></div><h4>${esc(c.name)}</h4><small>${products().filter(p => p.cat === c.id && p.active).length} styles</small></div>`).join("")}</div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap">
    <div class="sec-head"><div><span class="orn">✦ NEW ARRIVALS ✦</span><h2>Featured Collection</h2></div><p>Fresh styles, handpicked for you</p></div>
    <div class="grid">${feat.map(card).join("") || `<p class="muted">No featured products yet.</p>`}</div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap offer">
    <div class="offer-card o1"><img src="images/sharara.jpg" alt=""><div class="tx"><span class="orn" style="color:#f7d98a">FESTIVE SPECIAL</span><h3>Sharara & Suits<br>Flat 35% Off</h3><a href="#/shop/sharara" class="btn gold sm">Shop Now</a></div></div>
    <div class="offer-card o2"><img src="images/kids-lehenga.jpg" alt=""><div class="tx"><span class="orn" style="color:#f7d98a">LITTLE STARS</span><h3>Kids Wear<br>0 – 6 Years</h3><a href="#/shop/kids" class="btn gold sm">Explore</a></div></div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap">
    <div class="sec-head"><div><span class="orn">✦ CUSTOMER FAVOURITES ✦</span><h2>Top Rated</h2></div></div>
    <div class="grid">${best.map(card).join("")}</div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap features">
    <div class="feat"><i>🚚</i><h4>Free Delivery</h4><p>On all orders above ${inr(FREE_SHIP)}</p></div>
    <div class="feat"><i>💵</i><h4>Cash on Delivery</h4><p>Pay when your order arrives</p></div>
    <div class="feat"><i>🔁</i><h4>Easy Exchange</h4><p>7-day size exchange on unused items</p></div>
    <div class="feat"><i>🧵</i><h4>Quality Fabrics</h4><p>Checked piece-by-piece before dispatch</p></div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap">
    <div class="sec-head"><div><span class="orn">✦ HAPPY CUSTOMERS ✦</span><h2>What They Say</h2></div></div>
    <div class="testi">
      <div class="tcard"><div class="stars">★★★★★</div><p>The bridal lehenga embroidery is even richer in person. Fitting was perfect and delivery was on time.</p><b>Ayesha</b> <span class="muted">• Budaun</span></div>
      <div class="tcard"><div class="stars">★★★★★</div><p>Cotton kurti sets are so comfortable for daily wear. Great colours and fair prices!</p><b>Neha</b> <span class="muted">• Bareilly</span></div>
      <div class="tcard"><div class="stars">★★★★☆</div><p>Bought the peach baby set for my daughter – very soft fabric and cute ruffles.</p><b>Rukhsar</b> <span class="muted">• Saidpur</span></div>
    </div>
  </div></section>

  <section class="section" style="padding-top:0"><div class="wrap news">
    <span class="orn">✦ STAY IN STYLE ✦</span><h2 class="serif" style="color:var(--maroon)">Get New Arrivals First</h2>
    <p class="muted">Share your WhatsApp number or email for festive offers & new collection alerts.</p>
    <form id="newsForm"><input class="inp" required placeholder="Email or WhatsApp number"><button class="btn">Subscribe</button></form>
  </div></section>`;
  $("#newsForm").onsubmit = e => { e.preventDefault(); const m = get(K.msgs, []); m.unshift({id: uid("m"), name: "Subscriber", contact: e.target[0].value, msg: "Newsletter subscription", date: new Date().toISOString()}); set(K.msgs, m); e.target.reset(); toast("Thank you for subscribing! ✨"); };
}

/* ---------- SHOP ---------- */
const shopState = {cats: [], sizes: [], max: 0, inStock: false, sort: "new"};
function shop(r) {
  const P = products().filter(p => p.active), cs = cats();
  const q = (r.q.get("q") || "").toLowerCase();
  if (r.arg) { shopState.cats = [r.arg]; } else if (!q) shopState.cats = shopState._keep ? shopState.cats : [];
  shopState._keep = false;
  const maxPrice = Math.max(1000, ...P.map(p => p.price)); if (!shopState.max || shopState.max > maxPrice) shopState.max = maxPrice;
  const allSizes = [...new Set(P.flatMap(p => p.sizes))];
  const title = r.arg ? catName(r.arg) : q ? `Search: “${esc(q)}”` : "Shop All";
  app.innerHTML = band(title, r.arg ? esc((cs.find(c => c.id === r.arg) || {}).tag || "") : "Ladies ethnic wear & kids wear (0–6 years)", "Home / Shop") + `
  <div class="wrap shop">
    <aside class="filters">
      <h4>Category</h4>${cs.map(c => `<label class="chk"><input type="checkbox" value="${c.id}" data-f="cat" ${shopState.cats.includes(c.id) ? "checked" : ""}> ${esc(c.name)}</label>`).join("")}
      <h4>Max Price: <span id="pv">${inr(shopState.max)}</span></h4><input type="range" id="pr" min="300" max="${maxPrice}" step="100" value="${shopState.max}" style="width:100%;accent-color:var(--maroon)">
      <h4>Size</h4><div class="chips">${allSizes.map(s => `<span class="chip ${shopState.sizes.includes(s) ? "on" : ""}" data-size="${s}">${s}</span>`).join("")}</div>
      <h4>Availability</h4><label class="chk"><input type="checkbox" id="ins" ${shopState.inStock ? "checked" : ""}> In stock only</label>
      <button class="btn ghost sm mt" id="clr" style="width:100%">Clear Filters</button>
    </aside>
    <div>
      <div class="tabs-cat"><span class="chip ${!shopState.cats.length ? "on" : ""}" data-tab="">All</span>${cs.map(c => `<span class="chip ${shopState.cats.length === 1 && shopState.cats[0] === c.id ? "on" : ""}" data-tab="${c.id}">${esc(c.name)}</span>`).join("")}</div>
      <div class="toolbar"><span class="muted" id="cnt"></span>
        <select class="inp" id="sort"><option value="new">Sort: Featured</option><option value="lh">Price: Low to High</option><option value="hl">Price: High to Low</option><option value="rt">Top Rated</option><option value="dc">Biggest Discount</option></select></div>
      <div class="grid" id="sg"></div>
    </div>
  </div>`;
  $("#sort").value = shopState.sort;
  const draw = () => {
    let L = P.filter(p => (!shopState.cats.length || shopState.cats.includes(p.cat)) && p.price <= shopState.max && (!shopState.sizes.length || p.sizes.some(s => shopState.sizes.includes(s))) && (!shopState.inStock || p.stock > 0) && (!q || (p.name + " " + p.desc + " " + catName(p.cat) + " " + p.color + " " + p.fabric).toLowerCase().includes(q)));
    const s = shopState.sort;
    L.sort((a, b) => s === "lh" ? a.price - b.price : s === "hl" ? b.price - a.price : s === "rt" ? (b.rating || 0) - (a.rating || 0) : s === "dc" ? pct(b) - pct(a) : (b.featured - a.featured) || (a.stock <= 0) - (b.stock <= 0));
    $("#cnt").textContent = `${L.length} product${L.length === 1 ? "" : "s"} found`;
    $("#sg").innerHTML = L.map(card).join("") || `<div class="empty" style="grid-column:1/-1"><div class="e">🔍</div><h3>No products match</h3><p class="muted">Try removing a filter.</p></div>`;
  };
  app.querySelectorAll("[data-f=cat]").forEach(c => c.onchange = () => { shopState.cats = [...app.querySelectorAll("[data-f=cat]:checked")].map(x => x.value); if (r.arg) { shopState._keep = true; location.hash = "#/shop"; } else draw(); });
  app.querySelectorAll("[data-tab]").forEach(t => t.onclick = () => { location.hash = t.dataset.tab ? "#/shop/" + t.dataset.tab : "#/shop"; });
  app.querySelectorAll("[data-size]").forEach(c => c.onclick = () => { const s = c.dataset.size; shopState.sizes = shopState.sizes.includes(s) ? shopState.sizes.filter(x => x !== s) : [...shopState.sizes, s]; c.classList.toggle("on"); draw(); });
  $("#pr").oninput = e => { shopState.max = +e.target.value; $("#pv").textContent = inr(shopState.max); draw(); };
  $("#ins").onchange = e => { shopState.inStock = e.target.checked; draw(); };
  $("#sort").onchange = e => { shopState.sort = e.target.value; draw(); };
  $("#clr").onclick = () => { Object.assign(shopState, {cats: [], sizes: [], max: 0, inStock: false, sort: "new"}); location.hash = "#/shop"; render(); };
  draw();
}

/* ---------- PRODUCT ---------- */
function product(r) {
  const p = prodById(r.arg);
  if (!p || !p.active) { app.innerHTML = `<div class="wrap empty"><div class="e">🧵</div><h2>Product not found</h2><a href="#/shop" class="btn mt">Back to Shop</a></div>`; return; }
  let size = p.sizes[0], qty = 1; const oos = p.stock <= 0, off = pct(p), w = wish().includes(p.id);
  const rel = products().filter(x => x.active && x.cat === p.cat && x.id !== p.id).slice(0, 4);
  app.innerHTML = `<div class="wrap"><div class="pd fade">
    <div class="pd-img"><img id="zimg" src="${esc(p.img)}" alt="${esc(p.name)}">${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ""}</div>
    <div>
      <div class="crumb muted"><a href="#/home">Home</a> / <a href="#/shop/${p.cat}">${esc(catName(p.cat))}</a></div>
      <h1>${esc(p.name)}</h1>
      <div class="stars">${stars(p.rating)} <span class="muted">${p.rating || ""} rating</span></div>
      <div class="price mt"><b>${inr(p.price)}</b>${p.mrp > p.price ? `<s>${inr(p.mrp)}</s> <span class="pill g">${off}% OFF</span>` : ""}</div>
      <p class="muted" style="font-size:13px">Inclusive of all taxes</p>
      <p class="mt">${esc(p.desc)}</p>
      <h4 class="mt">Select Size</h4>
      <div class="sizes">${p.sizes.map((s, i) => `<button class="size ${i ? "" : "on"}" data-s="${esc(s)}">${esc(s)}</button>`).join("")}</div>
      <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
        <div class="qty"><button id="qm">−</button><span id="qv">1</span><button id="qp">+</button></div>
        <button class="btn" id="addB" ${oos ? "disabled" : ""}>🛍 Add to Bag</button>
        <button class="btn gold" id="buyB" ${oos ? "disabled" : ""}>Buy Now</button>
        <button class="icon-btn heart ${w ? "on" : ""}" style="position:static" data-wish="${p.id}">${w ? "♥" : "♡"}</button>
      </div>
      <div class="meta">
        <span>Availability</span><div class="${oos ? "outstock" : "instock"}">${oos ? "Out of stock – check back soon" : p.stock <= 5 ? `Only ${p.stock} left – hurry!` : "In stock"}</div>
        <span>Colour</span><div>${esc(p.color || "-")}</div><span>Fabric</span><div>${esc(p.fabric || "-")}</div>
        <span>Category</span><div>${esc(catName(p.cat))}</div><span>Delivery</span><div>Free above ${inr(FREE_SHIP)} • COD available</div>
      </div>
      <a class="btn ghost sm" target="_blank" rel="noopener" href="https://wa.me/917983525376?text=${encodeURIComponent("Hi Star Fashion Saidpur, I'm interested in: " + p.name + " (" + inr(p.price) + ")")}">💬 Ask on WhatsApp</a>
    </div></div>
    ${rel.length ? `<div class="section" style="padding-top:10px"><div class="sec-head"><h2>You May Also Like</h2></div><div class="grid">${rel.map(card).join("")}</div></div>` : ""}
  </div>`;
  app.querySelectorAll(".size").forEach(b => b.onclick = () => { app.querySelectorAll(".size").forEach(x => x.classList.remove("on")); b.classList.add("on"); size = b.dataset.s; });
  $("#qm").onclick = () => { qty = Math.max(1, qty - 1); $("#qv").textContent = qty; };
  $("#qp").onclick = () => { qty = Math.min(Math.max(1, p.stock), qty + 1); $("#qv").textContent = qty; };
  $("#addB").onclick = () => addToCart(p.id, size, qty);
  $("#buyB").onclick = () => { addToCart(p.id, size, qty); location.hash = "#/cart"; };
  const z = $("#zimg"); z.onmousemove = e => { const b = z.getBoundingClientRect(); z.style.transformOrigin = `${(e.clientX - b.left) / b.width * 100}% ${(e.clientY - b.top) / b.height * 100}%`; z.style.transform = "scale(1.8)"; }; z.onmouseleave = () => z.style.transform = "";
}

/* ---------- CART ---------- */
function totals(c, code) {
  const sub = c.reduce((a, i) => { const p = prodById(i.id); return a + (p ? p.price * i.qty : 0); }, 0);
  const mrp = c.reduce((a, i) => { const p = prodById(i.id); return a + (p ? Math.max(p.mrp, p.price) * i.qty : 0); }, 0);
  let disc = 0; const cp = COUPONS[code];
  if (cp && (!cp.min || sub >= cp.min)) disc = cp.type === "pct" ? Math.round(sub * cp.val / 100) : cp.val;
  const ship = sub - disc >= FREE_SHIP || sub === 0 ? 0 : SHIP;
  return {sub, mrp, disc, ship, total: sub - disc + ship};
}
function cartPage() {
  const c = cart().filter(i => prodById(i.id)); set(K.cart, c);
  if (!c.length) { app.innerHTML = band("Shopping Bag", "", "Home / Cart") + `<div class="wrap empty"><div class="e">🛍</div><h2>Your bag is empty</h2><p class="muted">Explore our latest suits, lehengas and kurtis.</p><a href="#/shop" class="btn mt">Start Shopping</a></div>`; return; }
  const code = sessionStorage.getItem("sfs_coupon") || ""; const t = totals(c, code);
  app.innerHTML = band("Shopping Bag", `${c.reduce((a, i) => a + i.qty, 0)} item(s)`, "Home / Cart") + `<div class="wrap cart"><div>${c.map((i, ix) => { const p = prodById(i.id); return `
    <div class="ci"><img src="${esc(p.img)}" alt="" data-go="#/product/${p.id}" style="cursor:pointer">
      <div><span class="ct muted" style="font-size:12px">${esc(catName(p.cat))}</span><h4>${esc(p.name)}</h4><p class="muted" style="font-size:13px">Size: <b>${esc(i.size)}</b> • ${inr(p.price)} each</p>
      ${p.stock <= 0 ? `<span class="low">Now out of stock – please remove</span>` : ""}
      <div class="qty mt" style="margin-top:8px"><button data-q="${ix}" data-d="-1">−</button><span>${i.qty}</span><button data-q="${ix}" data-d="1">+</button></div></div>
      <div style="text-align:right"><b style="color:var(--maroon)">${inr(p.price * i.qty)}</b><br><button class="btn ghost sm mt" data-rm="${ix}">Remove</button></div></div>`; }).join("")}
    <a href="#/shop" class="btn ghost sm">← Continue Shopping</a></div>
    <div class="box"><h3 class="serif" style="color:var(--maroon)">Order Summary</h3>
      <div class="sumrow"><span>Total MRP</span><span>${inr(t.mrp)}</span></div>
      <div class="sumrow"><span>Discount on MRP</span><span style="color:var(--ok)">− ${inr(t.mrp - t.sub)}</span></div>
      ${t.disc ? `<div class="sumrow"><span>Coupon (${esc(code)})</span><span style="color:var(--ok)">− ${inr(t.disc)}</span></div>` : ""}
      <div class="sumrow"><span>Delivery</span><span>${t.ship ? inr(t.ship) : "FREE"}</span></div>
      <div class="sumrow tot"><span>Total</span><span>${inr(t.total)}</span></div>
      ${t.ship ? `<p class="muted" style="font-size:12px">Add ${inr(FREE_SHIP - (t.sub - t.disc))} more for free delivery</p>` : ""}
      <form id="cpF" style="display:flex;gap:6px;margin:14px 0"><input class="inp" id="cpI" placeholder="Coupon code" value="${esc(code)}"><button class="btn sm">Apply</button></form>
      <p class="muted" style="font-size:12px">Try <b>STAR10</b> or <b>WELCOME100</b></p>
      <button class="btn gold mt" style="width:100%" id="goCk">Proceed to Checkout →</button></div></div>`;
  app.querySelectorAll("[data-q]").forEach(b => b.onclick = () => { const c2 = cart(), it = c2[b.dataset.q], p = prodById(it.id); const n = it.qty + +b.dataset.d; if (n < 1) return; const other = c2.filter((x, k) => x.id === it.id && k != b.dataset.q).reduce((a, x) => a + x.qty, 0); if (n + other > p.stock) return toast(`Only ${p.stock} in stock`, true); it.qty = n; set(K.cart, c2); cartPage(); refreshHeader(); });
  app.querySelectorAll("[data-rm]").forEach(b => b.onclick = () => { const c2 = cart(); c2.splice(b.dataset.rm, 1); set(K.cart, c2); cartPage(); refreshHeader(); });
  $("#cpF").onsubmit = e => { e.preventDefault(); const v = $("#cpI").value.trim().toUpperCase(); if (!v) { sessionStorage.removeItem("sfs_coupon"); return cartPage(); } if (!COUPONS[v]) return toast("Invalid coupon code", true); const cp = COUPONS[v]; if (cp.min && t.sub < cp.min) return toast(`Valid on orders above ${inr(cp.min)}`, true); sessionStorage.setItem("sfs_coupon", v); toast(`Coupon applied: ${cp.label}`); cartPage(); };
  $("#goCk").onclick = () => { if (c.some(i => prodById(i.id).stock < i.qty)) return toast("Some items exceed available stock – please update", true); location.hash = user() ? "#/checkout" : "#/account?next=checkout"; };
}

/* ---------- CHECKOUT ---------- */
function checkout() {
  const u = user(); if (!u) { location.hash = "#/account?next=checkout"; return; }
  const c = cart(); if (!c.length) { location.hash = "#/cart"; return; }
  const code = sessionStorage.getItem("sfs_coupon") || ""; const t = totals(c, code); const a = u.address || {};
  app.innerHTML = band("Checkout", "Almost there!", "Home / Cart / Checkout") + `<div class="wrap cart">
    <form class="box" id="ckF"><h3 class="serif" style="color:var(--maroon);margin-bottom:14px">Delivery Address</h3>
      <div class="row2"><div class="fg"><label class="lb">Full Name</label><input class="inp" name="name" required value="${esc(u.name)}"></div><div class="fg"><label class="lb">Mobile</label><input class="inp" name="phone" required pattern="[0-9]{10}" title="10-digit mobile" value="${esc(u.phone || "")}"></div></div>
      <div class="fg"><label class="lb">House / Street / Mohalla</label><input class="inp" name="line" required value="${esc(a.line || "")}"></div>
      <div class="row3"><div class="fg"><label class="lb">City / Town</label><input class="inp" name="city" required value="${esc(a.city || "")}"></div><div class="fg"><label class="lb">State</label><input class="inp" name="state" required value="${esc(a.state || "Uttar Pradesh")}"></div><div class="fg"><label class="lb">PIN Code</label><input class="inp" name="pin" required pattern="[0-9]{6}" value="${esc(a.pin || "")}"></div></div>
      <h3 class="serif" style="color:var(--maroon);margin:10px 0">Payment Method</h3>
      <label class="chk"><input type="radio" name="pay" value="COD" checked> Cash on Delivery</label>
      <label class="chk"><input type="radio" name="pay" value="UPI on Delivery"> UPI / QR on Delivery</label>
      <label class="chk"><input type="radio" name="pay" value="Bank Transfer"> Bank Transfer (details shared on WhatsApp)</label>
      <div class="fg mt"><label class="lb">Order Note (optional)</label><textarea class="inp" name="note" rows="2" placeholder="Stitching / size notes"></textarea></div>
      <button class="btn gold" style="width:100%">Place Order • ${inr(t.total)}</button></form>
    <div class="box"><h3 class="serif" style="color:var(--maroon)">Your Items</h3>${c.map(i => { const p = prodById(i.id); return `<div class="sumrow"><span>${esc(p.name)} (${esc(i.size)}) × ${i.qty}</span><span>${inr(p.price * i.qty)}</span></div>`; }).join("")}
      <div class="sumrow" style="border-top:1px dashed var(--line);margin-top:8px"><span>Subtotal</span><span>${inr(t.sub)}</span></div>${t.disc ? `<div class="sumrow"><span>Coupon</span><span>− ${inr(t.disc)}</span></div>` : ""}<div class="sumrow"><span>Delivery</span><span>${t.ship ? inr(t.ship) : "FREE"}</span></div><div class="sumrow tot"><span>Total</span><span>${inr(t.total)}</span></div></div></div>`;
  $("#ckF").onsubmit = e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target));
    const P = products();
    for (const i of c) { const p = P.find(x => x.id === i.id); const need = c.filter(x => x.id === i.id).reduce((s, x) => s + x.qty, 0); if (!p || p.stock < need) return toast(`${p ? p.name : "Item"} – not enough stock`, true); }
    c.forEach(i => { P.find(x => x.id === i.id).stock -= i.qty; }); set(K.prod, P);
    const order = {id: "SFS" + Date.now().toString().slice(-7), date: new Date().toISOString(), user: u.email, name: f.name, phone: f.phone, address: `${f.line}, ${f.city}, ${f.state} – ${f.pin}`, pay: f.pay, note: f.note, items: c.map(i => { const p = prodById(i.id); return {id: i.id, name: p.name, size: i.size, qty: i.qty, price: p.price, img: p.img}; }), ...t, coupon: code, status: "Placed"};
    const O = get(K.orders, []); O.unshift(order); set(K.orders, O);
    const U = get(K.users, []); const me = U.find(x => x.email === u.email); me.phone = f.phone; me.address = {line: f.line, city: f.city, state: f.state, pin: f.pin}; set(K.users, U);
    set(K.cart, []); sessionStorage.removeItem("sfs_coupon"); refreshHeader();
    app.innerHTML = `<div class="wrap empty fade"><div class="e">🎉</div><h2 class="serif" style="color:var(--maroon)">Order Placed Successfully!</h2><p>Order ID <b>${order.id}</b> • Total <b>${inr(order.total)}</b> • ${esc(order.pay)}</p><p class="muted">We will confirm your order on ${esc(f.phone)} shortly.</p>
      <div style="display:flex;gap:10px;justify-content:center;margin-top:18px;flex-wrap:wrap"><a class="btn" href="#/account">View My Orders</a><a class="btn ghost" target="_blank" rel="noopener" href="https://wa.me/917983525376?text=${encodeURIComponent(`Hi, I placed order ${order.id} for ${inr(order.total)} on Star Fashion Saidpur.`)}">💬 Confirm on WhatsApp</a></div></div>`;
  };
}

/* ---------- ACCOUNT (user logic) ---------- */
function account(r) {
  const u = user(); const next = r.q.get("next");
  if (!u) {
    let mode = "login";
    const draw = () => {
      app.innerHTML = `<div class="wrap"><div class="auth fade"><h2>${mode === "login" ? "Welcome Back" : "Create Account"}</h2><p class="muted" style="text-align:center">${mode === "login" ? "Login to track orders & checkout faster" : "Join Star Fashion Saidpur"}</p>
        <div class="seg"><button class="${mode === "login" ? "on" : ""}" data-m="login">Login</button><button class="${mode === "reg" ? "on" : ""}" data-m="reg">Register</button></div>
        <form id="auF">${mode === "reg" ? `<div class="fg"><label class="lb">Full Name</label><input class="inp" name="name" required></div><div class="fg"><label class="lb">Mobile</label><input class="inp" name="phone" required pattern="[0-9]{10}" title="10-digit mobile"></div>` : ""}
          <div class="fg"><label class="lb">Email</label><input class="inp" type="email" name="email" required></div>
          <div class="fg"><label class="lb">Password</label><input class="inp" type="password" name="pass" required minlength="6"></div>
          <button class="btn" style="width:100%">${mode === "login" ? "Login" : "Create Account"}</button></form></div></div>`;
      app.querySelectorAll("[data-m]").forEach(b => b.onclick = () => { mode = b.dataset.m; draw(); });
      $("#auF").onsubmit = e => {
        e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); f.email = f.email.trim().toLowerCase(); const U = get(K.users, []);
        if (mode === "reg") { if (U.some(x => x.email === f.email)) return toast("Email already registered – please login", true); U.push({name: f.name.trim(), phone: f.phone, email: f.email, pass: hash(f.pass), joined: new Date().toISOString()}); set(K.users, U); toast("Account created! 🎉"); }
        else { const x = U.find(x => x.email === f.email); if (!x || x.pass !== hash(f.pass)) return toast("Incorrect email or password", true); toast("Welcome back, " + x.name); }
        set(K.sess, f.email); location.hash = next ? "#/" + next : "#/account"; if (!next) render();
      };
    }; draw(); return;
  }
  const O = get(K.orders, []).filter(o => o.user === u.email);
  const sc = s => ({Placed: "b", Confirmed: "y", Shipped: "y", Delivered: "g", Cancelled: "r"}[s] || "b");
  app.innerHTML = band("My Account", `Hello, ${esc(u.name)} 👋`, "Home / Account") + `<div class="wrap cart">
    <div><h3 class="serif" style="color:var(--maroon);margin-bottom:12px">My Orders (${O.length})</h3>
    ${O.length ? O.map(o => `<div class="box" style="margin-bottom:14px"><div class="sumrow"><b>#${o.id}</b><span class="pill ${sc(o.status)}">${o.status}</span></div><p class="muted" style="font-size:13px">${new Date(o.date).toLocaleString("en-IN")} • ${esc(o.pay)}</p>
      <div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap">${o.items.map(i => `<img src="${esc(i.img)}" title="${esc(i.name)} (${esc(i.size)}) ×${i.qty}" style="width:54px;height:70px;object-fit:cover;object-position:top;border-radius:8px">`).join("")}</div>
      <div class="sumrow"><span>${o.items.reduce((a, i) => a + i.qty, 0)} item(s)</span><b style="color:var(--maroon)">${inr(o.total)}</b></div>
      ${o.status === "Placed" ? `<button class="btn ghost sm" data-cancel="${o.id}">Cancel Order</button>` : ""}</div>`).join("") : `<div class="box empty"><div class="e">📦</div><p>No orders yet.</p><a href="#/shop" class="btn mt">Shop Now</a></div>`}</div>
    <div class="box"><h3 class="serif" style="color:var(--maroon)">Profile</h3><p class="mt"><b>${esc(u.name)}</b></p><p class="muted">${esc(u.email)}<br>${esc(u.phone || "")}</p>
      ${u.address ? `<p class="mt" style="font-size:14px">📍 ${esc(u.address.line)}, ${esc(u.address.city)}, ${esc(u.address.state)} – ${esc(u.address.pin)}</p>` : ""}
      <div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><a href="#/wishlist" class="btn ghost sm">♡ Wishlist</a><button class="btn sm" id="lo">Logout</button></div></div></div>`;
  $("#lo").onclick = () => { localStorage.removeItem(K.sess); toast("Logged out"); render(); };
  app.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () => { if (!confirm("Cancel this order?")) return; const A = get(K.orders, []); const o = A.find(x => x.id === b.dataset.cancel); o.status = "Cancelled"; const P = products(); o.items.forEach(i => { const p = P.find(x => x.id === i.id); if (p) p.stock += i.qty; }); set(K.prod, P); set(K.orders, A); toast("Order cancelled"); render(); });
}

/* ---------- WISHLIST ---------- */
function wishPage() {
  const L = wish().map(prodById).filter(p => p && p.active);
  app.innerHTML = band("My Wishlist", `${L.length} saved item(s)`, "Home / Wishlist") + `<div class="wrap section">${L.length ? `<div class="grid">${L.map(card).join("")}</div>` : `<div class="empty"><div class="e">♡</div><h3>Your wishlist is empty</h3><a href="#/shop" class="btn mt">Discover Styles</a></div>`}</div>`;
}

/* ---------- ABOUT ---------- */
function about() {
  const cs = cats();
  const info = {"salwar-suit": "Cotton, georgette & festive salwar kameez with dupatta – for daily wear, office and family functions.", lehenga: "Bridal & party lehenga cholis with zari, zardozi and sequin work in rich reds, maroons and pastels.", sharara: "Mirror-work, gota and embroidered sharara sets – the favourite pick for haldi, mehndi and Eid.", kurti: "Printed, block-print and solid kurtis in breathable cotton and rayon for everyday comfort.", palazzo: "Wide-leg, flowy palazzos in prints and solids that pair beautifully with any kurti.", pajama: "Soft cotton night suits and lounge pajamas for restful sleep and relaxed days at home.", kids: "Gentle-fabric ethnic wear for baby girls and little girls from 0 to 6 years – frocks, lehengas and kurta sets."};
  app.innerHTML = band("About Star Fashion Saidpur", "Ladies ethnic wear & little girls' fashion – from Saidpur to your doorstep", "Home / About") + `
  <section class="section"><div class="wrap about-grid">
    <img src="images/hero.jpg" alt="Our collection">
    <div><span class="orn">✦ OUR STORY ✦</span><h2 class="serif" style="font-size:34px;color:var(--maroon);margin-bottom:14px">Celebrating every woman, every occasion</h2>
      <p>Star Fashion Saidpur is a ladies-only ethnic clothing store from Saidpur, District Budaun. We bring together the outfits women actually look for – comfortable everyday kurtis and suits, statement shararas for festivals, and stunning lehengas for the big day.</p>
      <p class="mt">Every design is selected for its fabric, finishing and fit. We check each piece before dispatch, keep prices honest, and offer Cash on Delivery so you can shop with confidence. And for your little princess, we carry soft, skin-friendly ethnic wear from newborn to 6 years.</p>
      <div class="hero-stats" style="color:var(--ink)"><div><b style="color:var(--maroon)">${products().length}+</b><span>Designs</span></div><div><b style="color:var(--maroon)">${cs.length}</b><span>Categories</span></div><div><b style="color:var(--maroon)">0–6</b><span>Years kids range</span></div></div>
    </div></div></section>
  <section class="section" style="padding-top:0"><div class="wrap"><div class="sec-head"><div><span class="orn">✦ WHAT WE SELL ✦</span><h2>Our Product Range</h2></div></div>
    <div class="about-list">${cs.map(c => `<div class="about-item" data-go="#/shop/${c.id}" style="cursor:pointer"><img src="${esc(c.img)}" alt=""><div><h4>${esc(c.name)}</h4><p>${esc(info[c.id] || c.tag || "")}</p></div></div>`).join("")}</div></div></section>
  <section class="section" style="padding-top:0"><div class="wrap features">
    <div class="feat"><i>🧵</i><h4>Fabric First</h4><p>Cotton, rayon, georgette, net, velvet & silk blends chosen for comfort and drape.</p></div>
    <div class="feat"><i>📏</i><h4>Sizes S – XXL</h4><p>Plus kids sizes 0–6 months to 5–6 years.</p></div>
    <div class="feat"><i>✂️</i><h4>Customisation</h4><p>Semi-stitched lehengas & suits can be altered on request.</p></div>
    <div class="feat"><i>💬</i><h4>WhatsApp Support</h4><p>Ask for more photos, colours or sizes anytime.</p></div></div></section>`;
}

/* ---------- CONTACT ---------- */
function contact() {
  const addr = "Ward No. 07, Mohalla Paschim, Anwaar Chowk, Saidpur, District Budaun, Uttar Pradesh – 243725";
  app.innerHTML = band("Contact Us", "We'd love to help you find the perfect outfit", "Home / Contact") + `<section class="section"><div class="wrap contact-grid">
    <div class="cinfo"><h2 class="serif">Star Fashion Saidpur</h2><p style="opacity:.85">Visit our store, call or WhatsApp us for orders, sizes and custom requests.</p>
      <div class="it"><i>📍</i><div><b>Address</b><br>${addr}</div></div>
      <div class="it"><i>📞</i><div><b>Phone / WhatsApp</b><br><a href="tel:+917983525376">+91 79835 25376</a></div></div>
      <div class="it"><i>✉️</i><div><b>Email</b><br><a href="mailto:iamfaizkhan11@gmail.com">iamfaizkhan11@gmail.com</a></div></div>
      <div class="it"><i>🕘</i><div><b>Store Hours</b><br>Mon – Sun, 10:00 AM – 9:00 PM</div></div>
      <iframe class="map" loading="lazy" title="Map" src="https://maps.google.com/maps?q=${encodeURIComponent("Saidpur, Budaun, Uttar Pradesh 243725")}&output=embed"></iframe></div>
    <form class="box" id="ctF"><h3 class="serif" style="color:var(--maroon);margin-bottom:14px">Send us a message</h3>
      <div class="row2"><div class="fg"><label class="lb">Your Name</label><input class="inp" name="name" required></div><div class="fg"><label class="lb">Mobile / Email</label><input class="inp" name="contact" required></div></div>
      <div class="fg"><label class="lb">Topic</label><select class="inp" name="topic"><option>Product enquiry</option><option>Order status</option><option>Size / exchange</option><option>Bulk / wholesale</option><option>Other</option></select></div>
      <div class="fg"><label class="lb">Message</label><textarea class="inp" name="msg" rows="6" required></textarea></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn">Send Message</button><a class="btn ghost" href="https://wa.me/917983525376" target="_blank" rel="noopener">💬 WhatsApp Us</a></div></form></div></section>`;
  $("#ctF").onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const m = get(K.msgs, []); m.unshift({id: uid("m"), ...f, date: new Date().toISOString()}); set(K.msgs, m); e.target.reset(); toast("Message sent! We'll get back to you soon."); };
}

/* ================= ADMIN ================= */
let adminTab = "dash";
function adminPage() {
  if (!isAdmin()) {
    app.innerHTML = `<div class="wrap"><div class="auth fade"><div style="text-align:center;font-size:40px">🔐</div><h2>Admin Login</h2><p class="muted" style="text-align:center">Store management panel</p>
      <form id="adF" class="mt"><div class="fg"><label class="lb">Username</label><input class="inp" name="u" required></div><div class="fg"><label class="lb">Password</label><input class="inp" type="password" name="p" required></div><button class="btn" style="width:100%">Login</button></form>
      <p class="muted mt" style="font-size:12px;text-align:center">Default: admin / Star@123 – change it in Admin → Settings</p></div></div>`;
    $("#adF").onsubmit = e => { e.preventDefault(); const a = get(K.admin); const f = Object.fromEntries(new FormData(e.target)); if (f.u.trim() === a.user && hash(f.p) === a.pass) { set(K.adminSess, true); toast("Welcome, Admin"); render(); } else toast("Invalid admin credentials", true); };
    return;
  }
  const tabs = [["dash", "📊 Dashboard"], ["prod", "👗 Products"], ["cat", "🗂 Categories"], ["ord", "📦 Orders"], ["cust", "👥 Customers"], ["msg", "✉️ Messages"], ["set", "⚙️ Settings"]];
  app.innerHTML = `<div class="wrap admin"><aside class="side"><h4>★ Admin Panel</h4>${tabs.map(([k, l]) => `<button data-at="${k}" class="${adminTab === k ? "on" : ""}">${l}</button>`).join("")}<button id="aLo">🚪 Logout</button></aside><section id="ap" class="fade"></section></div>`;
  app.querySelectorAll("[data-at]").forEach(b => b.onclick = () => { adminTab = b.dataset.at; adminPage(); });
  $("#aLo").onclick = () => { localStorage.removeItem(K.adminSess); toast("Admin logged out"); render(); };
  ({dash: aDash, prod: aProd, cat: aCat, ord: aOrd, cust: aCust, msg: aMsg, set: aSet})[adminTab]($("#ap"));
}
function aDash(el) {
  const P = products(), O = get(K.orders, []), U = get(K.users, []); const live = O.filter(o => o.status !== "Cancelled");
  const rev = live.reduce((a, o) => a + o.total, 0); const oos = P.filter(p => p.stock <= 0), low = P.filter(p => p.stock > 0 && p.stock <= 5);
  const byCat = cats().map(c => ({n: c.name, v: live.flatMap(o => o.items).filter(i => (prodById(i.id) || {}).cat === c.id).reduce((a, i) => a + i.qty * i.price, 0), s: P.filter(p => p.cat === c.id).reduce((a, p) => a + p.stock, 0)}));
  const mx = Math.max(1, ...byCat.map(x => x.s));
  el.innerHTML = `<div class="panel-head"><h2>Dashboard</h2><span class="muted">${new Date().toLocaleDateString("en-IN", {dateStyle: "full"})}</span></div>
  <div class="kpis"><div class="kpi"><span>Revenue</span><b>${inr(rev)}</b></div><div class="kpi"><span>Orders</span><b>${O.length}</b></div><div class="kpi"><span>Products</span><b>${P.length}</b></div><div class="kpi"><span>Customers</span><b>${U.length}</b></div></div>
  <div class="row2"><div class="box"><h3 class="serif" style="color:var(--maroon);margin-bottom:10px">Stock by Category</h3>${byCat.map(x => `<div style="margin:10px 0"><div class="sumrow" style="padding:0"><span>${esc(x.n)}</span><span>${x.s} pcs • sales ${inr(x.v)}</span></div><div class="bar"><i style="width:${x.s / mx * 100}%"></i></div></div>`).join("")}</div>
  <div class="box"><h3 class="serif" style="color:var(--maroon);margin-bottom:10px">Stock Alerts</h3>${oos.length + low.length ? [...oos, ...low].map(p => `<div class="sumrow"><span>${esc(p.name)}</span><span class="pill ${p.stock <= 0 ? "r" : "y"}">${p.stock <= 0 ? "Out of stock" : p.stock + " left"}</span></div>`).join("") + `<button class="btn sm mt" id="toProd">Update Stock →</button>` : `<p class="muted">All products well stocked ✅</p>`}
  <h3 class="serif" style="color:var(--maroon);margin:18px 0 8px">Recent Orders</h3>${O.slice(0, 5).map(o => `<div class="sumrow"><span>#${o.id} • ${esc(o.name)}</span><span>${inr(o.total)}</span></div>`).join("") || `<p class="muted">No orders yet.</p>`}</div></div>`;
  const tp = $("#toProd"); if (tp) tp.onclick = () => { adminTab = "prod"; adminPage(); };
}
function aProd(el) {
  let q = "", fc = "";
  const draw = () => {
    const L = products().filter(p => (!fc || p.cat === fc) && (!q || p.name.toLowerCase().includes(q)));
    $("#ptb").innerHTML = L.map(p => `<tr><td><img src="${esc(p.img)}" alt=""></td><td><b>${esc(p.name)}</b><br><span class="muted" style="font-size:12px">${esc(p.id)} • ${esc(p.sizes.join(", "))}</span></td><td>${esc(catName(p.cat))}</td><td>${inr(p.price)}<br><s class="muted" style="font-size:12px">${inr(p.mrp)}</s></td>
      <td><input class="inp" type="number" min="0" value="${p.stock}" data-stock="${p.id}"> ${p.stock <= 0 ? `<span class="pill r">OOS</span>` : p.stock <= 5 ? `<span class="pill y">Low</span>` : ""}</td>
      <td><label class="chk"><input type="checkbox" data-act="${p.id}" ${p.active ? "checked" : ""}> ${p.active ? "Live" : "Hidden"}</label></td>
      <td style="white-space:nowrap"><button class="btn sm" data-ed="${p.id}">Edit</button> <button class="btn sm danger" data-del="${p.id}">✕</button></td></tr>`).join("") || `<tr><td colspan="7" class="muted">No products</td></tr>`;
    el.querySelectorAll("[data-stock]").forEach(i => i.onchange = () => { const P = products(); const p = P.find(x => x.id === i.dataset.stock); p.stock = Math.max(0, parseInt(i.value) || 0); set(K.prod, P); toast(`Stock updated: ${p.name} → ${p.stock}`); draw(); });
    el.querySelectorAll("[data-act]").forEach(i => i.onchange = () => { const P = products(); const p = P.find(x => x.id === i.dataset.act); p.active = i.checked; set(K.prod, P); toast(p.active ? "Product is live" : "Product hidden from store"); draw(); });
    el.querySelectorAll("[data-ed]").forEach(b => b.onclick = () => prodForm(b.dataset.ed, draw));
    el.querySelectorAll("[data-del]").forEach(b => b.onclick = () => { if (!confirm("Delete this product permanently?")) return; set(K.prod, products().filter(p => p.id !== b.dataset.del)); toast("Product deleted"); draw(); });
  };
  el.innerHTML = `<div class="panel-head"><h2>Products</h2><button class="btn gold" id="addP">＋ Add Product</button></div>
  <div class="toolbar"><input class="inp" id="pq" placeholder="Search products…" style="max-width:280px"><select class="inp" id="pc" style="max-width:220px"><option value="">All categories</option>${cats().map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select></div>
  <p class="muted" style="font-size:13px;margin-bottom:8px">Tip: change the stock number and press Enter/Tab to save. Stock 0 = shows "Out of Stock" on the website.</p>
  <div class="tbl-wrap"><table><thead><tr><th></th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead><tbody id="ptb"></tbody></table></div>`;
  $("#pq").oninput = e => { q = e.target.value.toLowerCase(); draw(); }; $("#pc").onchange = e => { fc = e.target.value; draw(); };
  $("#addP").onclick = () => prodForm(null, draw); draw();
}
function prodForm(id, done) {
  const p = id ? prodById(id) : {name: "", cat: cats()[0]?.id, price: "", mrp: "", stock: 10, sizes: ["S", "M", "L", "XL", "XXL"], color: "", fabric: "", img: "", badge: "", featured: false, active: true, rating: 4.5, desc: ""};
  let img = p.img;
  openModal(`<div class="panel-head"><h2>${id ? "Edit" : "Add"} Product</h2><button class="icon-btn" data-close>✕</button></div>
  <form id="pf"><div class="row2"><div class="fg"><label class="lb">Product Name *</label><input class="inp" name="name" required value="${esc(p.name)}"></div>
    <div class="fg"><label class="lb">Category *</label><select class="inp" name="cat">${cats().map(c => `<option value="${c.id}" ${c.id === p.cat ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></div></div>
    <div class="row3"><div class="fg"><label class="lb">Selling Price ₹ *</label><input class="inp" type="number" min="1" name="price" required value="${p.price}"></div><div class="fg"><label class="lb">MRP ₹</label><input class="inp" type="number" min="0" name="mrp" value="${p.mrp}"></div><div class="fg"><label class="lb">Stock Qty *</label><input class="inp" type="number" min="0" name="stock" required value="${p.stock}"></div></div>
    <div class="fg"><label class="lb">Sizes (comma separated) – e.g. S, M, L, XL or 0-6M, 1-2Y</label><input class="inp" name="sizes" required value="${esc(p.sizes.join(", "))}"></div>
    <div class="row3"><div class="fg"><label class="lb">Colour</label><input class="inp" name="color" value="${esc(p.color)}"></div><div class="fg"><label class="lb">Fabric</label><input class="inp" name="fabric" value="${esc(p.fabric)}"></div><div class="fg"><label class="lb">Badge (optional)</label><input class="inp" name="badge" value="${esc(p.badge)}" placeholder="New / Bestseller"></div></div>
    <div class="fg"><label class="lb">Description</label><textarea class="inp" name="desc" rows="3">${esc(p.desc)}</textarea></div>
    <div class="row2"><div class="fg"><label class="lb">Product Photo (upload)</label><input class="inp" type="file" accept="image/*" id="pimg"><label class="lb mt">…or image URL / path</label><input class="inp" id="purl" value="${img && !img.startsWith("data:") ? esc(img) : ""}" placeholder="images/your-photo.jpg"></div>
      <div style="text-align:center"><img id="pprev" src="${esc(img || "images/kurti.jpg")}" style="height:170px;margin:auto;border-radius:12px;object-fit:cover;aspect-ratio:3/4"></div></div>
    <div style="display:flex;gap:18px;flex-wrap:wrap"><label class="chk"><input type="checkbox" name="featured" ${p.featured ? "checked" : ""}> Show in Featured</label><label class="chk"><input type="checkbox" name="active" ${p.active ? "checked" : ""}> Live on website</label><label class="chk">Rating <input class="inp" style="width:80px" type="number" step=".1" min="0" max="5" name="rating" value="${p.rating}"></label></div>
    <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:16px"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn gold">${id ? "Save Changes" : "Add Product"}</button></div></form>`);
  $("#pimg").onchange = e => { const f = e.target.files[0]; if (f) readImage(f, d => { img = d; $("#pprev").src = d; $("#purl").value = ""; }); };
  $("#purl").oninput = e => { if (e.target.value.trim()) { img = e.target.value.trim(); $("#pprev").src = img; } };
  $("#pf").onsubmit = e => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const P = products();
    const rec = {name: f.name.trim(), cat: f.cat, price: +f.price, mrp: Math.max(+f.mrp || 0, +f.price), stock: Math.max(0, parseInt(f.stock) || 0), sizes: f.sizes.split(",").map(s => s.trim()).filter(Boolean), color: f.color, fabric: f.fabric, badge: f.badge, desc: f.desc, img: img || (cats().find(c => c.id === f.cat) || {}).img || "images/kurti.jpg", featured: !!f.featured, active: !!f.active, rating: Math.min(5, +f.rating || 0)};
    if (!rec.sizes.length) return toast("Add at least one size", true);
    if (id) Object.assign(P.find(x => x.id === id), rec); else P.unshift({id: uid("p"), ...rec});
    if (set(K.prod, P)) { closeModal(); toast(id ? "Product updated ✅" : "Product added ✅"); done && done(); }
  };
}
function aCat(el) {
  const draw = () => {
    const C = cats(), P = products();
    el.innerHTML = `<div class="panel-head"><h2>Categories</h2><button class="btn gold" id="addC">＋ Add Category</button></div>
    <div class="tbl-wrap"><table><thead><tr><th></th><th>Name</th><th>Tagline</th><th>Products</th><th>Actions</th></tr></thead><tbody>${C.map(c => `<tr><td><img src="${esc(c.img)}" alt=""></td><td><b>${esc(c.name)}</b><br><span class="muted" style="font-size:12px">${esc(c.id)}</span></td><td>${esc(c.tag || "")}</td><td>${P.filter(p => p.cat === c.id).length}</td><td><button class="btn sm" data-ce="${c.id}">Edit</button> <button class="btn sm danger" data-cd="${c.id}">✕</button></td></tr>`).join("")}</tbody></table></div>`;
    $("#addC").onclick = () => catForm(null, draw);
    el.querySelectorAll("[data-ce]").forEach(b => b.onclick = () => catForm(b.dataset.ce, draw));
    el.querySelectorAll("[data-cd]").forEach(b => b.onclick = () => { const n = P.filter(p => p.cat === b.dataset.cd).length; if (n) return toast(`Move or delete the ${n} product(s) in this category first`, true); if (!confirm("Delete category?")) return; set(K.cat, C.filter(c => c.id !== b.dataset.cd)); toast("Category deleted"); draw(); refreshHeader(); });
  }; draw();
}
function catForm(id, done) {
  const c = id ? cats().find(x => x.id === id) : {name: "", tag: "", img: ""}; let img = c.img;
  openModal(`<div class="panel-head"><h2>${id ? "Edit" : "Add"} Category</h2><button class="icon-btn" data-close>✕</button></div><form id="cf">
    <div class="fg"><label class="lb">Category Name *</label><input class="inp" name="name" required value="${esc(c.name)}"></div>
    <div class="fg"><label class="lb">Tagline</label><input class="inp" name="tag" value="${esc(c.tag || "")}"></div>
    <div class="fg"><label class="lb">Image</label><input class="inp" type="file" accept="image/*" id="cimg"><img id="cprev" src="${esc(img || "images/kurti.jpg")}" style="height:120px;margin-top:10px;border-radius:50%;aspect-ratio:1;object-fit:cover;object-position:top"></div>
    <div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn gold">Save</button></div></form>`);
  $("#cimg").onchange = e => { const f = e.target.files[0]; if (f) readImage(f, d => { img = d; $("#cprev").src = d; }); };
  $("#cf").onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const C = cats();
    if (id) Object.assign(C.find(x => x.id === id), {name: f.name.trim(), tag: f.tag, img: img || "images/kurti.jpg"});
    else { let nid = slug(f.name) || uid("c"); if (C.some(x => x.id === nid)) nid += "-" + Date.now().toString(36).slice(-3); C.push({id: nid, name: f.name.trim(), tag: f.tag, img: img || "images/kurti.jpg"}); }
    if (set(K.cat, C)) { closeModal(); toast("Category saved ✅"); done(); refreshHeader(); } };
}
function aOrd(el) {
  const ST = ["Placed", "Confirmed", "Shipped", "Delivered", "Cancelled"]; const O = get(K.orders, []);
  el.innerHTML = `<div class="panel-head"><h2>Orders (${O.length})</h2></div>${O.length ? `<div class="tbl-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Payment</th><th>Status</th></tr></thead><tbody>${O.map(o => `<tr><td><b>#${o.id}</b><br><span class="muted" style="font-size:12px">${new Date(o.date).toLocaleString("en-IN")}</span></td><td>${esc(o.name)}<br><span class="muted" style="font-size:12px">${esc(o.phone)}<br>${esc(o.address)}</span></td><td style="font-size:13px">${o.items.map(i => `${esc(i.name)} (${esc(i.size)}) ×${i.qty}`).join("<br>")}${o.note ? `<br><i class="muted">Note: ${esc(o.note)}</i>` : ""}</td><td><b>${inr(o.total)}</b></td><td>${esc(o.pay)}</td><td><select class="inp" style="width:130px" data-os="${o.id}">${ST.map(s => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select></td></tr>`).join("")}</tbody></table></div>` : `<div class="box empty"><div class="e">📦</div><p>No orders yet. Orders placed by customers appear here.</p></div>`}`;
  el.querySelectorAll("[data-os]").forEach(s => s.onchange = () => { const A = get(K.orders, []); const o = A.find(x => x.id === s.dataset.os); const was = o.status; o.status = s.value; const P = products();
    if (was !== "Cancelled" && o.status === "Cancelled") o.items.forEach(i => { const p = P.find(x => x.id === i.id); if (p) p.stock += i.qty; });
    if (was === "Cancelled" && o.status !== "Cancelled") o.items.forEach(i => { const p = P.find(x => x.id === i.id); if (p) p.stock = Math.max(0, p.stock - i.qty); });
    set(K.prod, P); set(K.orders, A); toast(`Order #${o.id} → ${o.status}`); });
}
function aCust(el) {
  const U = get(K.users, []), O = get(K.orders, []);
  el.innerHTML = `<div class="panel-head"><h2>Customers (${U.length})</h2></div>${U.length ? `<div class="tbl-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Mobile</th><th>Joined</th><th>Orders</th><th>Spent</th></tr></thead><tbody>${U.map(u => { const mo = O.filter(o => o.user === u.email && o.status !== "Cancelled"); return `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${esc(u.phone || "")}</td><td>${new Date(u.joined).toLocaleDateString("en-IN")}</td><td>${mo.length}</td><td>${inr(mo.reduce((a, o) => a + o.total, 0))}</td></tr>`; }).join("")}</tbody></table></div>` : `<div class="box empty"><div class="e">👥</div><p>No registered customers yet.</p></div>`}`;
}
function aMsg(el) {
  const M = get(K.msgs, []);
  el.innerHTML = `<div class="panel-head"><h2>Messages & Subscribers (${M.length})</h2>${M.length ? `<button class="btn ghost sm" id="clrM">Clear All</button>` : ""}</div>${M.map(m => `<div class="box" style="margin-bottom:10px"><div class="sumrow"><b>${esc(m.name)} • ${esc(m.contact)}</b><span class="muted" style="font-size:12px">${new Date(m.date).toLocaleString("en-IN")}</span></div>${m.topic ? `<span class="pill b">${esc(m.topic)}</span>` : ""}<p class="mt" style="margin-top:6px">${esc(m.msg)}</p></div>`).join("") || `<div class="box empty"><div class="e">✉️</div><p>No messages yet.</p></div>`}`;
  const c = $("#clrM"); if (c) c.onclick = () => { if (confirm("Delete all messages?")) { set(K.msgs, []); aMsg(el); } };
}
function aSet(el) {
  el.innerHTML = `<div class="panel-head"><h2>Settings</h2></div><div class="row2">
  <form class="box" id="pwF"><h3 class="serif" style="color:var(--maroon);margin-bottom:12px">Change Admin Login</h3><div class="fg"><label class="lb">Username</label><input class="inp" name="u" required value="${esc(get(K.admin).user)}"></div><div class="fg"><label class="lb">Current Password</label><input class="inp" type="password" name="o" required></div><div class="fg"><label class="lb">New Password</label><input class="inp" type="password" name="n" required minlength="6"></div><button class="btn">Update</button></form>
  <div class="box"><h3 class="serif" style="color:var(--maroon);margin-bottom:12px">Backup & Restore</h3><p class="muted" style="font-size:14px">Products, categories, orders and customers are saved in this browser. Download a backup regularly or to move data to another computer.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="btn sm" id="bk">⬇ Download Backup</button><label class="btn ghost sm">⬆ Restore Backup<input type="file" accept=".json" id="rs" hidden></label><button class="btn ghost sm" id="csv">⬇ Products CSV</button></div>
    <h3 class="serif" style="color:var(--err);margin:20px 0 8px">Reset Store</h3><p class="muted" style="font-size:14px">Restore the original demo products & categories (orders and customers are kept).</p><button class="btn danger sm mt" id="rst">Reset Products</button></div></div>`;
  $("#pwF").onsubmit = e => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const a = get(K.admin); if (hash(f.o) !== a.pass) return toast("Current password is wrong", true); set(K.admin, {user: f.u.trim(), pass: hash(f.n)}); toast("Admin login updated ✅"); e.target.reset(); };
  const dl = (name, data, type) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([data], {type})); a.download = name; a.click(); };
  $("#bk").onclick = () => { const d = {}; Object.entries(K).forEach(([k, v]) => { if (!["sess", "adminSess"].includes(k)) d[v] = get(v); }); dl(`StarFashion_Backup_${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(d), "application/json"); };
  $("#rs").onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); Object.entries(d).forEach(([k, v]) => v != null && set(k, v)); toast("Backup restored ✅"); render(); } catch { toast("Invalid backup file", true); } }; r.readAsText(f); };
  $("#csv").onclick = () => { const rows = [["ID", "Name", "Category", "Price", "MRP", "Stock", "Sizes", "Colour", "Fabric", "Live"]].concat(products().map(p => [p.id, p.name, catName(p.cat), p.price, p.mrp, p.stock, p.sizes.join(" | "), p.color, p.fabric, p.active ? "Yes" : "No"])); dl("StarFashion_Products.csv", rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n"), "text/csv"); };
  $("#rst").onclick = () => { if (!confirm("Reset all products & categories to demo data?")) return; set(K.prod, DEFAULT_PRODUCTS); set(K.cat, DEFAULT_CATEGORIES); toast("Store reset"); render(); };
}

render();
})();
