STAR FASHION SAIDPUR – Online Clothing Store
============================================
Ladies ethnic wear + Kids wear (0–6 years)

HOW TO OPEN
1. Unzip the folder.
2. Double-click  index.html  (opens in Chrome / Edge). No installation needed.
   Optional (recommended for phone testing on same Wi-Fi):
   open PowerShell in this folder and run:   python -m http.server 8000
   then open  http://localhost:8000  (or http://<your-PC-IP>:8000 on mobile)

PAGES / TABS
Home • Shop (filters: category, price, size, in-stock, sort, search) • Categories menu
Product page (size, qty, zoom, wishlist, WhatsApp enquiry) • Cart (coupon, delivery charge)
Checkout (address + COD / UPI on delivery / Bank transfer) • My Account (register, login, orders, cancel)
Wishlist • About • Contact (form + WhatsApp + map) • Admin

ADMIN PANEL   ->  click "Admin" in the menu
Default login :  admin  /  Star@123     (change it in Admin > Settings)
- Dashboard: revenue, orders, stock by category, low / out-of-stock alerts
- Products: add, edit, delete, upload photo, change stock (0 = Out of Stock), hide/show
- Categories: add / edit / delete categories with image
- Orders: change status Placed > Confirmed > Shipped > Delivered / Cancelled (cancel returns stock)
- Customers, Messages (contact form + newsletter)
- Settings: change admin password, backup/restore JSON, export products CSV, reset demo data

COUPONS:  STAR10 (10% off)   WELCOME100 (Rs.100 off on Rs.999+)
Free delivery above Rs.999, else Rs.79  (edit in js/app.js -> FREE_SHIP / SHIP / COUPONS)

FILES
index.html      – page layout, header, footer
css/style.css   – full design (colours at top in :root)
js/data.js      – default products & categories
js/app.js       – shop, cart, user, checkout and admin logic
images/         – sample product photos (AI-generated samples – replace with your real photos)

IMPORTANT – BEFORE GOING LIVE
This version saves products, users and orders in the visitor's browser (localStorage).
It is perfect for design approval, demo and single-PC catalogue management, but for a real public
store where many customers order from their own phones, the data must be moved to a server
database (e.g. Firebase / Supabase / PHP-MySQL) and payments to a gateway (Razorpay / PhonePe / Cashfree).
Admin edits made on one browser are not seen by other visitors until a backend is connected.
