# FoodOrder — 30-Day Sprint Plan & Task Tracker

Dokumen ini merangkum perencanaan sprint selama **30 hari** untuk pengembangan platform **FoodOrder**, lengkap dengan pembagian sprint, story point, label area kerja, deskripsi, subtask, dan status pengerjaan berdasarkan kondisi aktual codebase saat ini (Stage 1–5, Audit Hardening, Role Navigation, Midtrans Sandbox QRIS, dan Cloudinary Live Setup selesai; tersisa fitur Review/Admin Ops & Deployment Stage 6).

**Keterangan Status:**
- `[x]` = Sudah dikerjakan dan terverifikasi
- `[ ]` = Belum dikerjakan (backlog / Stage 6)

---

## Ringkasan Sprint (30 Hari)

| Sprint | Rentang Hari | Fokus Utama | Total Story Points | Selesai | Sisa | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **Sprint 1** | Hari 1–7 | Project Setup, Database Schema, Auth & RBAC (Stage 1 & 2) | 24 | 24 | 0 | Selesai |
| **Sprint 2** | Hari 8–14 | Restaurant, Category, Menu CRUD & Cloudinary Upload (Stage 3) | 23 | 23 | 0 | Selesai |
| **Sprint 3** | Hari 15–21 | Shopping Cart, Transactional Checkout & Order Flow (Stage 4) | 24 | 24 | 0 | Selesai |
| **Sprint 4** | Hari 22–30 | Payment, QRIS Midtrans, Dashboards, Hardening & Deployment (Stage 5 & 6) | 55 | 39 | 16 | Berjalan (39/55 SP Selesai) |
| **Total** | **30 Hari** | **Full-Stack FoodOrder (Stage 1–6)** | **126** | **110** | **16** | **87.3% Selesai** |

---

## Sprint 1 (Hari 1–7) — Foundation, Database & Authentication

### [x] TASK-101: Inisialisasi Struktur Monorepo & Konfigurasi Dasar
- **Sprint:** Sprint 1 (Hari 1–2)
- **Story Point:** 3
- **Label:** `backend` `frontend` `docs`
- **Deskripsi:** Menyiapkan struktur modular `frontend/`, `backend/`, dan `docs/`, konfigurasi Express.js, React 19 + Vite, Tailwind CSS v4 (tema Orange, White, Cream, Dark Navy), ESLint, Jest/Supertest, Vitest/React Testing Library, serta dokumentasi awal.
- **Subtask:**
  - [x] Setup struktur folder `backend/`, `frontend/`, `docs/`, dan `.gitignore`
  - [x] Konfigurasi `env.js` dengan validasi Zod, Helmet, CORS, dan global error handler
  - [x] Buat endpoint health check `GET /api/v1/health` beserta test `health.test.js`
  - [x] Setup UI foundation (`AppShell`, `Button`, `Card`, `LoadingSkeleton`, `EmptyState`, `ErrorState`, `Toast`)
  - [x] Tulis `docs/setup.md`, `docs/architecture.md`, dan `docs/database.md`

### [x] TASK-102: Desain Skema Database PostgreSQL & Migrasi Awal Prisma
- **Sprint:** Sprint 1 (Hari 2–3)
- **Story Point:** 5
- **Label:** `database` `backend`
- **Deskripsi:** Merancang 10 model relasional pada `prisma/schema.prisma` (`User`, `Restaurant`, `Category`, `MenuItem`, `Cart`, `CartItem`, `Order`, `OrderItem`, `Payment`, `Review`) dengan tipe `Decimal(12, 2)` untuk nominal uang, constraint unik, index, dan menjalankan migrasi awal ke Neon PostgreSQL.
- **Subtask:**
  - [x] Definisikan enum `UserRole`, `OrderStatus`, `PaymentMethod`, dan `PaymentStatus`
  - [x] Definisikan relasi, foreign key, index, dan unique constraint seluruh model
  - [x] Pastikan `OrderItem` menyimpan snapshot `itemName`, `unitPrice`, dan `subtotal`
  - [x] Jalankan `prisma validate`, `prisma generate`, dan migration `20261210025509_init` di Neon PostgreSQL

### [x] TASK-103: Backend Authentication, JWT, bcrypt & RBAC
- **Sprint:** Sprint 1 (Hari 4–5)
- **Story Point:** 8
- **Label:** `backend` `security` `testing`
- **Deskripsi:** Mengimplementasikan sistem registrasi publik (`CUSTOMER` only), login dengan `bcrypt` & JWT, middleware `authenticate` dan `authorize`, profil `/auth/me`, `/auth/logout`, rate limiter khusus auth, serta pengujian integrasi lengkap.
- **Subtask:**
  - [x] Buat validator Zod `registerSchema` & `loginSchema` (cegah eskalasi role lewat register)
  - [x] Implementasikan `auth.service.js` dengan `bcrypt` hash & `SAFE_USER_SELECT` (tanpa `passwordHash`)
  - [x] Implementasikan middleware `authenticate.js`, `authorize.js`, dan `authRateLimiter`
  - [x] Buat endpoint `/api/v1/auth/register`, `/login`, `/me`, `/logout`, `/admin-check`, `/owner-check`
  - [x] Tulis dan jalankan `tests/auth.test.js` (9 skenario lulus terhadap Neon PostgreSQL)

### [x] TASK-104: Frontend AuthContext, Axios Interceptor & Route Protection
- **Sprint:** Sprint 1 (Hari 6–7)
- **Story Point:** 8
- **Label:** `frontend` `security` `testing`
- **Deskripsi:** Membangun sistem autentikasi di React berupa `AuthContext`, penyimpanan token di memori + `sessionStorage`, Axios interceptor untuk header `Bearer` & penanganan `401`, halaman Login/Register/Unauthorized, serta `ProtectedRoute` berbasis role.
- **Subtask:**
  - [x] Implementasikan `authStorage.js` dan interceptor request/response di `services/api.js`
  - [x] Bangun `AuthContext.jsx` + `useAuth.js` dengan hidrasi sesi `/auth/me`
  - [x] Buat `LoginPage.jsx`, `RegisterPage.jsx`, `UnauthorizedPage.jsx`, dan redirect sesuai role
  - [x] Implementasikan `ProtectedRoute.jsx` dan update navigasi sidebar `AppShell.jsx`
  - [x] Tulis dan jalankan `src/tests/Auth.test.jsx` (6 skenario lulus)

---

## Sprint 2 (Hari 8–14) — Restaurant, Category & Menu Management

### [x] TASK-201: Backend CRUD Restaurant & Category + Validasi Kepemilikan
- **Sprint:** Sprint 2 (Hari 8–9)
- **Story Point:** 5
- **Label:** `backend` `security`
- **Deskripsi:** Membangun API pengelolaan restoran (`OWNER` hanya mengelola restoran miliknya sendiri, `ADMIN` sesuai kebijakan) dan kategori makanan (`ADMIN` only), lengkap dengan generator slug unik, pencarian, filter status buka, dan pagination.
- **Subtask:**
  - [x] Buat `slug.js` (`slugify` & `generateUniqueSlug`)
  - [x] Implementasikan `restaurant.validator.js`, `restaurant.service.js`, `restaurant.controller.js`, `restaurant.routes.js`
  - [x] Implementasikan `category.validator.js`, `category.service.js`, `category.controller.js`, `category.routes.js`
  - [x] Terapkan validasi kepemilikan `assertRestaurantAccess` dan proteksi hapus kategori yang masih dipakai

### [x] TASK-202: Backend CRUD MenuItem & Upload Gambar Cloudinary
- **Sprint:** Sprint 2 (Hari 10–11)
- **Story Point:** 8
- **Label:** `backend` `security` `testing`
- **Deskripsi:** Membangun API `MenuItem` dengan validasi harga (`> 0`), stok (`>= 0`), filter kategori, pencarian, sorting, pagination, toggle ketersediaan, serta upload gambar via `multer` + Cloudinary dengan validasi tipe file dan ukuran maksimal 5MB.
- **Subtask:**
  - [x] Setup middleware `upload.js` (`multer.memoryStorage`, allowlist JPEG/PNG/WebP, max 5MB)
  - [x] Buat `upload.service.js` untuk upload & cleanup gambar Cloudinary
  - [x] Implementasikan `menu.validator.js`, `menu.service.js`, `menu.controller.js`, `menu.routes.js`
  - [x] Pastikan `CUSTOMER` dilarang mengelola menu dan `OWNER` tidak bisa mengubah menu restoran milik `OWNER` lain
  - [x] Tulis dan jalankan `tests/restaurantMenu.test.js` (5 skenario lulus)

### [x] TASK-203: Frontend Restaurant & Menu Discovery (Public & Customer)
- **Sprint:** Sprint 2 (Hari 12–13)
- **Story Point:** 5
- **Label:** `frontend`
- **Deskripsi:** Membuat halaman eksplorasi restoran dan menu yang responsif lengkap dengan search bar, filter kategori, filter buka/tutup, sorting harga, pagination, loading skeleton, error state, dan empty state.
- **Subtask:**
  - [x] Buat `restaurant.service.js`, `category.service.js`, `menu.service.js`, dan `formatters.js`
  - [x] Buat komponen `RestaurantCard.jsx`, `MenuCard.jsx`, dan `Pagination.jsx`
  - [x] Bangun `RestaurantsPage.jsx`, `RestaurantDetailPage.jsx`, dan `MenusPage.jsx`

### [x] TASK-204: Frontend Workspace Manajemen Restoran & Menu (Owner & Admin)
- **Sprint:** Sprint 2 (Hari 13–14)
- **Story Point:** 5
- **Label:** `frontend` `testing`
- **Deskripsi:** Membangun antarmuka manajemen restoran dan menu khusus `OWNER` (tambah/edit/hapus restoran & menu, toggle ketersediaan, upload gambar) serta pengelolaan kategori khusus `ADMIN`, beserta pengujian komponen.
- **Subtask:**
  - [x] Buat `MenuForm.jsx` reusable dengan preview & upload gambar Cloudinary
  - [x] Bangun `OwnerRestaurantsPage.jsx`, `AddMenuPage.jsx`, `EditMenuPage.jsx`, dan `AdminCategoriesPage.jsx`
  - [x] Proteksi seluruh route management dengan `ProtectedRoute`
  - [x] Tulis dan jalankan `src/tests/RestaurantMenu.test.jsx` (5 skenario lulus)

---

## Sprint 3 (Hari 15–21) — Shopping Cart & Order Management

### [x] TASK-301: Backend Shopping Cart & Validasi Stok / Restoran Tunggal
- **Sprint:** Sprint 3 (Hari 15–16)
- **Story Point:** 8
- **Label:** `backend` `security`
- **Deskripsi:** Mengimplementasikan keranjang belanja terisolasi per `CUSTOMER` dengan validasi stok, ketersediaan menu, status buka restoran, aturan satu restoran per keranjang, serta kalkulasi subtotal dan delivery fee di backend.
- **Subtask:**
  - [x] Buat `cart.validator.js`, `cart.service.js`, `cart.controller.js`, dan `cart.routes.js`
  - [x] Terapkan isolasi `userId` dan validasi kepemilikan item cart (`403 FORBIDDEN` untuk user lain)
  - [x] Terapkan deteksi lintas restoran (`409 DIFFERENT_RESTAURANT` + opsi `replaceCart`)

### [x] TASK-302: Backend Checkout Transaksional & Manajemen Status Order
- **Sprint:** Sprint 3 (Hari 17–18)
- **Story Point:** 8
- **Label:** `backend` `database` `security` `testing`
- **Deskripsi:** Membangun proses checkout di dalam `prisma.$transaction` untuk memvalidasi dan mengurangi stok secara atomik (1x per checkout), membuat snapshot `OrderItem`, menghitung total di backend, serta mengelola lifecycle status order (`PENDING` -> `CONFIRMED` -> `PREPARING` -> `READY` -> `DELIVERING` -> `COMPLETED` / `CANCELLED`).
- **Subtask:**
  - [x] Implementasikan `order.validator.js` (termasuk normalisasi alias `ON_DELIVERY` -> `DELIVERING`)
  - [x] Implementasikan `checkoutFromCart` dengan pengurangan stok atomik (`updateMany` `stock >= quantity`) & pengosongan cart
  - [x] Implementasikan `listCustomerOrders`, `listOwnerOrders`, `listAllOrders`, `getOrderById`, `updateOrderStatus`, `cancelCustomerOrder`
  - [x] Pastikan pembatalan memulihkan stok dan state machine mencegah transisi ilegal
  - [x] Tulis dan jalankan `tests/cartOrder.test.js` (5 skenario lulus termasuk rollback transaksi gagal)

### [x] TASK-303: Frontend Cart, Checkout Confirmation & Order Pages
- **Sprint:** Sprint 3 (Hari 19–21)
- **Story Point:** 8
- **Label:** `frontend` `testing`
- **Deskripsi:** Membangun `CartContext`, tombol Add to Cart pada katalog menu, halaman Cart lengkap dengan ubah kuantitas dan konfirmasi checkout, halaman riwayat pesanan CUSTOMER, halaman pesanan masuk OWNER, dan halaman detail pesanan.
- **Subtask:**
  - [x] Buat `cart.service.js`, `order.service.js`, `CartContext.jsx`, dan `useCart.js`
  - [x] Update `MenuCard.jsx`, `MenusPage.jsx`, `RestaurantDetailPage.jsx`, dan badge jumlah cart di `AppShell.jsx`
  - [x] Bangun `CartPage.jsx`, `CustomerOrdersPage.jsx`, `OwnerOrdersPage.jsx`, `OrderDetailPage.jsx`, dan `OrderStatusBadge.jsx`
  - [x] Tulis dan jalankan `src/tests/CartOrder.test.jsx` (3 skenario lulus)

---

## Sprint 4 (Hari 22–30) — Payment Simulation, Dashboards, Admin Ops & Deployment

### [x] TASK-401: Backend Simulasi Pembayaran & Integritas Transaksi
- **Sprint:** Sprint 4 (Hari 22–23)
- **Story Point:** 8
- **Label:** `backend` `database` `security`
- **Deskripsi:** Mengimplementasikan simulasi pembayaran tanpa payment gateway sungguhan (`SIMULATED_CARD`, `SIMULATED_EWALLET`, `SIMULATED_VA`, `CASH_ON_DELIVERY`), validasi nominal dari `Order.totalAmount` backend, pencegahan pembayaran ganda, dan konsistensi status `Order` & `Payment` dalam `prisma.$transaction`.
- **Subtask:**
  - [x] Buat `payment.validator.js`, `payment.service.js`, `payment.controller.js`, dan `payment.routes.js`
  - [x] Cegah pembayaran ganda (`409 ALREADY_PAID`) dan blokir pembayaran lintas user (`403 FORBIDDEN`)
  - [x] Update otomatis `Order.status` ke `CONFIRMED` saat pembayaran `PAID`, dan `Payment.status` ke `REFUNDED` jika order `PAID` dibatalkan
  - [x] Sediakan endpoint `GET /api/v1/payments/my`, `GET /api/v1/payments/:id`, dan `GET /api/v1/payments` (`ADMIN`)

### [x] TASK-402: Backend Statistik Penjualan Dashboard Owner & Admin
- **Sprint:** Sprint 4 (Hari 24–25)
- **Story Point:** 5
- **Label:** `backend` `database` `testing`
- **Deskripsi:** Membuat endpoint agregasi statistik untuk Dashboard `OWNER` (terisolasi per pemilik restoran) dan Dashboard `ADMIN` (statistik global) dengan memastikan hanya transaksi berstatus `PAID` dan order non-cancelled yang dihitung sebagai pendapatan.
- **Subtask:**
  - [x] Buat `dashboard.validator.js`, `dashboard.service.js`, `dashboard.controller.js`, dan `dashboard.routes.js`
  - [x] Implementasikan `GET /api/v1/dashboard/owner` (total order, status breakdown, pendapatan `PAID`, trend harian, top 5 menu terlaris)
  - [x] Implementasikan `GET /api/v1/dashboard/admin` (jumlah user per role, restoran, order, transaksi berhasil, pendapatan & rata-rata order)
  - [x] Tulis dan jalankan `tests/paymentDashboard.test.js` (4 skenario lulus)

### [x] TASK-403: Frontend Pembayaran Simulasi, Riwayat & Dashboard Recharts
- **Sprint:** Sprint 4 (Hari 26–27)
- **Story Point:** 8
- **Label:** `frontend` `testing`
- **Deskripsi:** Membangun halaman pembayaran simulasi, halaman hasil sukses/gagal, riwayat pembayaran, tampilan status pembayaran pada detail pesanan, serta Dashboard Owner dan Admin dengan grafik Recharts.
- **Subtask:**
  - [x] Buat `payment.service.js`, `dashboard.service.js`, `paymentStatus.js`, dan `PaymentStatusBadge.jsx`
  - [x] Bangun `PaymentPage.jsx`, `PaymentResultPage.jsx`, dan `PaymentHistoryPage.jsx`
  - [x] Integrasikan status pembayaran & tombol `Pay Now` / `Retry Payment` di `OrderDetailPage.jsx` dan `CustomerOrdersPage.jsx`
  - [x] Bangun `OwnerDashboardPage.jsx` (BarChart + tabel top menu) dan `AdminDashboardPage.jsx` (AreaChart + breakdown transaksi)
  - [x] Tulis dan jalankan `src/tests/PaymentDashboard.test.jsx` (4 skenario lulus)

### [x] TASK-404: Database Seeder, Audit Hardening & Optimasi Bundle Frontend
- **Sprint:** Sprint 4 (Hari 26–27)
- **Story Point:** 5
- **Label:** `backend` `frontend` `database` `security`
- **Deskripsi:** Membuat seeder untuk 3 role (`ADMIN`, `RESTAURANT_OWNER`, `CUSTOMER`), memperbaiki temuan audit keamanan & stabilitas (Low-to-High), serta mengoptimalkan bundle Vite dengan `React.lazy` + `manualChunks`.
- **Subtask:**
  - [x] Buat `prisma/seed.js` dengan akun demo untuk 3 role, kategori, restoran, dan menu awal
  - [x] Patch `multer` via `npm audit fix`, aktifkan `trust proxy`, dan perbaiki handler JSON/FK Prisma
  - [x] Tambahkan `optionalAuthenticate.js` untuk menyembunyikan restoran/menu/kategori non-aktif dari publik
  - [x] Terapkan atomic conditional update pada simulasi pembayaran dan transaksi `replaceCart`
  - [x] Terapkan `React.lazy` + `Suspense` dan `manualChunks` di `vite.config.js` (0 chunk-size warning)

### [x] TASK-405: Penyesuaian Navigasi per Role & Konfigurasi Live Cloudinary
- **Sprint:** Sprint 4 (Hari 27)
- **Story Point:** 5
- **Label:** `frontend` `security` `devops` `testing`
- **Deskripsi:** Merapikan halaman & sidebar agar terpisah ketat per role (`Guest`, `CUSTOMER`, `RESTAURANT_OWNER`, `ADMIN`), menyatukan rute `/customer` -> `/orders`, serta mengonfigurasi kredensial live Cloudinary dan memverifikasi upload gambar.
- **Subtask:**
  - [x] Redirect `/customer` ke `/orders` dan batasi seluruh rute `/owner/*` hanya untuk `RESTAURANT_OWNER`
  - [x] Pisahkan item sidebar di `AppShell.jsx` per role dan tambahkan 4 test guard/navigasi di `Auth.test.jsx`
  - [x] Konfigurasi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET` di `backend/.env`
  - [x] Verifikasi koneksi `cloudinary.api.ping()` dan uji upload/cleanup gambar via `upload.service.js`

### [x] TASK-406: Integrasi Pembayaran QRIS Dinamis (Midtrans Sandbox)
- **Sprint:** Sprint 4 (Hari 28)
- **Story Point:** 8
- **Label:** `backend` `frontend` `database` `security` `testing`
- **Deskripsi:** Mengintegrasikan pembayaran QRIS dinamis menggunakan Midtrans Core API (Sandbox) dengan verifikasi webhook SHA-512, idempotency, dan tampilan QR code dinamis di frontend sambil mempertahankan mode simulasi.
- **Subtask:**
  - [x] Tambah enum `MIDTRANS_QRIS`, status `EXPIRED`, dan kolom QRIS pada `schema.prisma` + migrasi `20261215105400_add_midtrans_qris_payment`
  - [x] Buat client `config/midtrans.js` (`createQrisCharge`, `getTransactionStatus`, `verifyNotificationSignature`)
  - [x] Implementasikan endpoint `POST /payments/qris`, webhook `POST /payments/midtrans/notification`, dan `GET /payments/:id/status`
  - [x] Perbarui `PaymentPage.jsx`, `PaymentResultPage.jsx`, dan `PaymentHistoryPage.jsx` untuk QRIS dinamis & status `EXPIRED`
  - [x] Tulis dan jalankan `tests/qrisPayment.test.js` (5 skenario) serta 2 test QRIS di `PaymentDashboard.test.jsx`

### [ ] TASK-407: Fitur Review Pelanggan & Panel Manajemen Penuh Admin (Stage 6)
- **Sprint:** Sprint 4 (Hari 29)
- **Story Point:** 5
- **Label:** `backend` `frontend` `testing`
- **Deskripsi:** Melengkapi fitur inti yang tersisa sebelum rilis produksi: modul ulasan pelanggan (`Review` untuk order berstatus `COMPLETED`) serta antarmuka Admin untuk mengelola user (`isActive` / role), memantau seluruh restoran, dan memonitor seluruh order.
- **Subtask:**
  - [ ] Buat API `Review` (`POST /api/v1/reviews`, `GET /api/v1/restaurants/:id/reviews`) untuk pesanan selesai
  - [ ] Buat API Admin manajemen user & restoran (`GET/PATCH /api/v1/admin/users`, `PATCH /api/v1/admin/restaurants/:id/status`)
  - [ ] Bangun UI halaman Admin Manage Users, Manage Restaurants, dan Monitor Orders
  - [ ] Tambahkan form & daftar ulasan pada `OrderDetailPage.jsx` dan `RestaurantDetailPage.jsx`
  - [ ] Tambahkan unit & integration test backend/frontend untuk fitur Review dan Admin management

### [ ] TASK-408: Audit Keamanan Final & Dokumentasi API (Stage 6)
- **Sprint:** Sprint 4 (Hari 29–30)
- **Story Point:** 3
- **Label:** `backend` `frontend` `security` `docs`
- **Deskripsi:** Melakukan audit keamanan final menjelang rilis produksi (termasuk dependency audit `zod` / `npm audit`, validasi endpoint baru QRIS, rate limiter, CORS, dan dokumentasi API lengkap).
- **Subtask:**
  - [ ] Audit ulang seluruh endpoint untuk memastikan tidak ada kebocoran secret/credential, bypass ownership, atau trust input sensitif
  - [ ] Jalankan `npm audit` pada backend & frontend serta evaluasi upgrade kerentanan yang tersisa
  - [ ] Lengkapi dokumentasi API final (termasuk endpoint QRIS & Review) di `docs/api.md`

### [ ] TASK-409: End-to-End Verification & Deployment Production (Stage 6)
- **Sprint:** Sprint 4 (Hari 30)
- **Story Point:** 8
- **Label:** `devops` `testing` `docs`
- **Deskripsi:** Menyiapkan konfigurasi deployment produksi untuk **Frontend (Vercel)**, **Backend (Render)**, **Database (Neon PostgreSQL)**, **Media Storage (Cloudinary)**, dan aktivasi merchant **Midtrans**, serta memverifikasi seluruh test suite & smoke test produksi.
- **Subtask:**
  - [ ] Siapkan konfigurasi `vercel.json` (SPA rewrite) dan `render.yaml` / build & start command
  - [ ] Konfigurasi environment variables produksi (Neon `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`, `CLOUDINARY_*`, `MIDTRANS_*`)
  - [ ] Jalankan `prisma migrate deploy` dan seed akun awal (`ADMIN`) bila diperlukan di environment produksi
  - [ ] Verifikasi final `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run build`, dan smoke test live URL
  - [ ] Push rilis final ke GitHub dan dokumentasikan panduan deployment di `docs/deployment.md`
