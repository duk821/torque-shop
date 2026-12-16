# TORQUE — Тюнингийн сэлбэгийн онлайн дэлгүүр

SWE334 Internet Programming · Бие даалтын төсөл

## Төслийн зорилго

Монголд тюнингийн сэлбэг (турбо, тоормос, coilover, өргөлтийн иж бүрдэл, ороогч гэх мэт) худалдан авахад
ихэвчлэн хувь хүмүүсээс, нийгмийн сүлжээгээр дамжуулан захиалдаг тул тухайн сэлбэг машинд тохирох эсэх,
үнэ, хүргэлтийн хугацаа тодорхойгүй байдаг.

TORQUE нь хоёр ангиллаар (**Дрифт ба стрийт**, **Оффроуд**) сэлбэгийг нэг дор харуулж, хэрэглэгч
**өөрийн машины загвараар шүүж** зөвхөн тохирох сэлбэгээ олох, онлайнаар захиалж төлөх, захиалгын төлвөө
хянах, **7–14 хоногт** хүлээн авах боломжийг олгоно.

## Хэрэглэгчийн төрөл

| Төрөл | Боломж |
|---|---|
| Зочин | Бараа үзэх, хайх, шүүх (ангилал, төрөл, машин, үнэ), эрэмбэлэх |
| Хэрэглэгч | Сагс, захиалга үүсгэх, төлбөр төлөх, захиалгын түүх, төлөв хянах |
| Администратор | Бараа нэмэх/засах/устгах, зураг оруулах, захиалгын төлөв өөрчлөх, статистик харах |

## Технологи

- **Frontend:** React 19 + Vite, React Router, Tailwind CSS 4
- **Backend:** Supabase (Auth, PostgreSQL, Storage, RLS)
- **Төлбөр:** QPay (Botxon gateway) + Supabase Edge Function webhook
- **Байршуулалт:** Vercel + өөрийн домэйн (Хамгаалалт-2)

## Суулгах заавар

1. Supabase дээр шинэ төсөл үүсгэнэ.
2. **SQL Editor** → `supabase/schema.sql` файлын агуулгыг бүтнээр нь буулгаад **Run** дарна.
   (Хүснэгт, RLS, Storage bucket, туршилтын өгөгдөл бүгд үүснэ.)
3. **Authentication → Providers → Email** хэсэгт туршилтын үед *Confirm email*-ийг унтрааж болно.
4. Төслөө суулгана:
   ```bash
   npm install
   cp .env.example .env     # Windows: copy .env.example .env
   ```
5. `.env` файлд **Project Settings → API** хэсгээс `Project URL` болон `anon public` түлхүүрийг бичнэ.
   **service_role түлхүүрийг хэзээ ч энд бичихгүй.**
6. Ажиллуулна:
   ```bash
   npm run dev
   ```
   → http://localhost:5173
7. Вэбээр бүртгүүлээд, өөрийгөө админ болгоно (SQL Editor):
   ```sql
   update public.profiles set role = 'admin'
   where id = (select id from auth.users where email = 'tanii@email.com');
   ```

## Хавтасны бүтэц

```
src/
├── lib/            supabase клиент, үнэ/огноо форматлах
├── context/        AuthContext (нэвтрэлт, role), CartContext (сагс)
├── components/     Layout, ProductCard, ProtectedRoute, ConfirmDialog, Loader ...
└── pages/
    ├── Home, Products, ProductDetail, Cart, Checkout, Orders, OrderDetail
    ├── Login, Register, ForgotPassword, ResetPassword
    └── admin/      Dashboard, AdminProducts, ProductForm, AdminOrders
supabase/
├── schema.sql      хүснэгт, RLS, функц, туршилтын өгөгдөл
└── erd.dbml        ERD (dbdiagram.io)
```

## Өгөгдлийн сан (9 хүснэгт)

`profiles`, `categories`, `part_types`, `car_models`, `products`, `product_compatibility`,
`orders`, `order_items`, `payments`

- **1:N** — categories → products, part_types → products, profiles → orders, orders → order_items
- **N:M** — products ↔ car_models (`product_compatibility`), orders ↔ products (`order_items`)

ERD-г `supabase/erd.dbml` файлыг [dbdiagram.io](https://dbdiagram.io)-д буулгаж харна.

## Аюулгүй байдал

- Бүх 9 хүснэгтэд RLS идэвхтэй. Зочин зөвхөн каталог харна, хэрэглэгч зөвхөн өөрийн захиалгыг харна,
  админ бүгдийг удирдана.
- Захиалгыг `create_order()` функцээр үүсгэнэ — үнийг өгөгдлийн сангаас авдаг тул frontend-ээс үнэ өөрчлөх боломжгүй.
- Хэрэглэгч `role` баганаа өөрчилж өөрийгөө админ болгож чадахгүй (column-level grant).
- Зураг: зөвхөн админ оруулна, JPG/PNG/WEBP, 2MB хүртэл.

## QPay төлбөр (Botxon gateway)

Код: `supabase/functions/qpay/` (Edge Function), `src/components/QPayPayment.jsx` (захиалгын хуудас).

1. Хуучин өгөгдлийн сантай бол **SQL Editor** дээр `supabase/qpay.sql`-ийг ажиллуулна.
2. `supabase/functions/.env` файлд Botxon-оос авсан `gw_live_…` ба `whsec_…` түлхүүрээ бичнэ (git-д орохгүй).
3. Байршуулна (`<ref>` = Supabase төслийн ID):
   ```bash
   npx supabase login
   npx supabase secrets set --env-file supabase/functions/.env --project-ref <ref>
   npx supabase functions deploy qpay --no-verify-jwt --project-ref <ref>
   ```
   `--no-verify-jwt` нь Botxon webhook-д хэрэгтэй; invoice/check дуудлагад хэрэглэгчийн токеныг код өөрөө шалгана.
4. Botxon дээр webhook URL: `https://<ref>.supabase.co/functions/v1/qpay/webhook`

Урсгал: «QPay-ээр төлөх» → QR / банкны товч → webhook (гарын үсэг + дүн шалгана) эсвэл 5 сек тутмын polling → захиалга `paid`.
10 минутад төлөгдөөгүй бол «Дахин шалгах» / «Шинэ QR авах»; нэхэмжлэл хүчингүй болбол шинэ QR авна. Давхар webhook ирсэн ч нэг л удаа бичигдэнэ.
Signature тест: `node --experimental-strip-types --test supabase/functions/qpay/signature.test.ts`
