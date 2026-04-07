# قائمة المهام الكاملة

---

## أولاً: إعداد البيئة التقنية

- [ ] إنشاء Repository على GitHub (Backend / Admin / Merchant / Driver)
- [ ] إعداد بيئات: dev / staging / production
- [ ] إعداد Docker للتطوير المحلي
- [ ] إعداد CI/CD أساسي
- [ ] اختيار مزود Cloud (AWS / Railway / Render)
- [ ] فتح حساب Google Cloud (Maps API)
- [ ] فتح حساب Unifonic (إشعارات)
- [ ] فتح حساب Geidea (SoftPOS + دفع)
- [ ] فتح حساب Sentry (تتبع الأخطاء)

---

## ثانياً: تصميم قاعدة البيانات

- [x] جدول users (الأدوار: admin/merchant/driver)
- [x] جدول merchants (بيانات التاجر + API keys)
- [x] جدول drivers (بيانات السائق + وثائق + حالة)
- [x] جدول zones (المناطق + أسعارها)
- [x] جدول pricing_rules (سعر أساسي + سعر/كم + ذروة)
- [x] جدول orders (الطلب الكامل)
- [x] جدول order_status_history (تاريخ كل تغيير)
- [x] جدول driver_locations (آخر موقع + تاريخ الرحلة)
- [x] جدول wallets (محافظ التجار والسائقين)
- [x] جدول wallet_transactions (كل حركة مالية)
- [x] جدول withdrawal_requests (طلبات السحب)
- [x] جدول recipient_profiles (موثوقية المستلم)
- [x] جدول driver_rewards (شرائح المكافآت)
- [x] جدول notifications (سجل الإشعارات)
- [x] جدول audit_logs (سجل تغييرات الأدمن)
- [x] جدول return_requests (طلبات الإرجاع)
- [x] جدول surge_pricing (أوقات الذروة)
- [ ] جدول external_shipments (شحنات Aramex/DHL)

---

## ثالثاً: Backend API

### Auth Module:
- [x] POST /auth/register
- [x] POST /auth/login
- [x] POST /auth/send-otp
- [x] POST /auth/verify-otp
- [x] POST /auth/refresh
- [x] POST /auth/logout

### Orders Module:
- [x] POST /pricing/quote (تسعيرة مبدئية)
- [x] POST /orders (إنشاء طلب)
- [x] GET /orders (قائمة الطلبات)
- [x] GET /orders/:id (تفاصيل طلب)
- [x] POST /orders/:id/cancel (إلغاء)
- [x] POST /orders/:id/request-return (طلب إرجاع)
- [x] GET /track/:tracking_number (تتبع عام للمستلم)

### Driver Module:
- [x] POST /driver/availability (تغيير الحالة)
- [x] GET /driver/orders/current
- [x] POST /driver/orders/:id/accept
- [x] POST /driver/orders/:id/reject
- [x] POST /driver/orders/:id/arrive-pickup
- [x] POST /driver/orders/:id/picked-up
- [x] POST /driver/orders/:id/arrive-dropoff
- [x] POST /driver/orders/:id/deliver
- [x] POST /driver/location (إرسال الموقع)
- [x] POST /driver/orders/:orderId/collect-payment (تسجيل الدفع عبر SoftPOS / Geidea)

### Wallet Module:
- [x] GET /wallet (رصيد + ملخص)
- [x] GET /wallet/transactions
- [x] POST /wallet/withdrawals
- [x] GET /wallet/withdrawals

### Merchant Module:
- [x] GET /merchant/orders
- [x] GET /merchant/orders/:id
- [x] GET /merchant/wallet
- [x] GET /merchant/recipient/:phone (موثوقية المستلم)

### Merchant API (خارجي للتجار):
- [x] POST /api/v1/orders (إنشاء طلب من موقع التاجر)
- [x] GET /api/v1/orders/:id
- [x] POST /api/v1/webhook/configure
- [x] توثيق Swagger كامل

### Admin Module:
- [x] GET /admin/orders (مع فلترة وبحث)
- [x] PATCH /admin/orders/:id/assign-driver
- [x] PATCH /admin/orders/:id/status
- [x] GET /admin/drivers/live (مواقع السائقين الحية)
- [x] POST /admin/drivers/:id/toggle
- [x] GET /admin/withdrawals
- [x] PATCH /admin/withdrawals/:id/approve
- [x] PATCH /admin/withdrawals/:id/reject
- [x] GET /admin/zones
- [x] POST /admin/zones
- [x] PATCH /admin/zones/:id
- [x] GET /admin/pricing
- [x] PATCH /admin/pricing
- [x] POST /admin/surge-pricing
- [x] GET /admin/rewards
- [x] POST /admin/rewards
- [x] PATCH /admin/rewards/:id
- [x] DELETE /admin/rewards/:id
- [x] GET /admin/return-requests
- [x] PATCH /admin/return-requests/:id/resolve
- [x] GET /admin/reports

---

## رابعاً: Realtime (WebSocket)

- [x] إعداد Socket.io Gateway
- [x] حدث: order:status:updated
- [x] حدث: driver:location:updated
- [x] حدث: new:order:assigned (للسائق)
- [x] حدث: withdrawal:approved (للتاجر)
- [x] غرف منفصلة لكل طلب (room per order)

---

## خامساً: Admin Dashboard (Next.js 15 + TypeScript + Tailwind — `e:\bsmcdelvr\admin`)

- [x] صفحة تسجيل الدخول (`/login`)
- [x] Dashboard رئيسي — إحصائيات + آخر الطلبات (`/dashboard`)
- [x] إدارة الطلبات — جدول + فلترة + بحث (`/orders`)
- [x] تفاصيل الطلب + سجل الحالات (`/orders/[id]`)
- [x] إدارة السائقين — مراجعة / قبول / رفض / تعليق (`/drivers`)
- [x] السائقون الحيون — موقع + حالة، تحديث تلقائي كل 30 ث (`/drivers/live`)
- [x] إدارة التجار — تفعيل / إيقاف (`/merchants`)
- [x] إدارة السحوبات — موافقة / رفض / تأكيد دفع (`/withdrawals`)
- [x] إدارة التسعير والمناطق + Surge pricing (`/pricing`)
- [x] إدارة شرائح المكافآت CRUD كامل (`/rewards`)
- [x] إدارة طلبات الإرجاع — موافقة / رفض (`/return-requests`)
- [x] التقارير المالية + رسوم بيانية Recharts (`/reports`)
- [x] Auth guard + Zustand store + React Query
- [x] Axios client مع auto-refresh token
- [ ] خريطة السائقين الحية (تحتاج Google Maps API key)

---

## سادساً: Merchant Portal (Next.js 15 + TypeScript + Tailwind — `e:\bsmcdelvr\merchant`)

- [x] صفحة التسجيل والتحقق (`/register` + `/login`)
- [x] Dashboard التاجر (`/dashboard`)
- [x] إنشاء طلب يدوي (`/orders/new`)
- [x] قائمة الطلبات مع الحالات (`/orders`)
- [x] تفاصيل الطلب (`/orders/[id]`)
- [x] المحفظة والحركات (`/wallet`)
- [x] طلب سحب (موجود في `/wallet`)
- [x] إعدادات API (للتجار صاحبي مواقع) (`/api-settings`)
- [x] سجل Webhooks (موجود في `/api-settings`)
- [x] TypeScript يبني بدون أخطاء
- [x] `npm run build` ينجح (9 routes)
- [ ] تتبع حي للشحنة (يحتاج Google Maps API key)

---

## سابعاً: Driver App

- [ ] شاشة التسجيل + رفع الوثائق
- [ ] شاشة انتظار موافقة الأدمن
- [ ] Dashboard السائق
- [ ] قائمة الطلبات المخصصة
- [ ] شاشة تفاصيل الطلب + خريطة
- [ ] تحديث الحالات (استلام / تسليم)
- [ ] **شاشة نقطة البيع (SoftPOS)**
  - [ ] NFC (Tap to Pay)
  - [ ] QR Code
  - [ ] تسجيل كاش
  - [ ] إيصال رقمي
- [ ] شاشة الأرباح
- [ ] شريط تقدم المكافآت
- [ ] الإشعارات
- [ ] شاشة الشكاوي والتواصل

---

## ثامناً: صفحة تتبع المستلم

- [ ] صفحة عامة بدون تسجيل
- [ ] تتبع حي على الخريطة
- [ ] حالات الطلب بشكل مرئي
- [ ] زر تواصل مع السائق
- [ ] تأكيد الاستلام

---

## تاسعاً: الإشعارات

- [ ] WhatsApp: رابط التتبع عند الشحن
- [ ] WhatsApp: تأكيد التسليم
- [ ] SMS: OTP
- [ ] SMS: تحديثات مهمة
- [ ] Push: طلب جديد للسائق
- [ ] Push: تغيير حالة الطلب للتاجر

---

## عاشراً: الأمان والجودة

- [x] JWT + Refresh Token
- [x] Rate Limiting على كل endpoint
- [x] API Keys للتجار الخارجيين
- [x] Webhook signature verification
- [ ] تشفير بيانات حساسة
- [x] منع تعارض الطلبات (Atomic DB updates)

---

## حالة البناء الحالية

### مكتمل 100% — Backend API:
- [x] كل موديولات NestJS (10 موديولات)
- [x] Prisma schema كامل ومولد
- [x] TypeScript يبني بدون أخطاء (`npx tsc --noEmit` = صفر أخطاء)
- [x] `npm run build` ينجح
- [x] Docker + .env.example جاهزان
- [x] POST /driver/orders/:orderId/collect-payment (SoftPOS / Geidea)

### مكتمل 100% — Admin Dashboard:
- [x] Next.js 15 + TypeScript + Tailwind CSS + App Router
- [x] 12 صفحة كاملة (login + dashboard + 10 صفحات إدارة)
- [x] TypeScript يبني بدون أخطاء
- [x] `npm run build` ينجح (15 route)
- [x] `.env.local` جاهز

### مكتمل 100% — Merchant Portal:
- [x] Next.js 15 + TypeScript + Tailwind CSS + App Router
- [x] 9 صفحة كاملة (login + register + dashboard + orders + order detail + new order + wallet + api-settings)
- [x] TypeScript يبني بدون أخطاء
- [x] `npm run build` ينجح (9 routes)
- [x] `.env.local` جاهز
- [x] React Query + Zustand + React Hook Form + Zod

### الخطوات التالية:
- [ ] إنشاء ملف `.env` في Backend من `.env.example`
- [ ] تشغيل `npx prisma migrate dev --name init`
- [ ] رفع التطبيق باستخدام Docker Compose
- [x] Merchant Portal (Next.js) ✅
- [ ] Driver App (React Native / Expo)
- [ ] خريطة Google Maps في Admin (تحتاج API key)
- [ ] Input validation على كل API
- [ ] Audit Log لكل عملية أدمن
- [ ] Tests أساسية (Unit + Integration)
