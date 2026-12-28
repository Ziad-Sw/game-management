# Game Management

نظام إدارة يومي لمحل ألعاب وتسلية (بلايستيشن، بلياردو، وبينغ بونغ) مع إدارة ورديات، جلسات تشغيل، مشروبات، ومصاريف — مبني ليعمل بسرعة على الكمبيوتر والموبايل.

## تجربة مباشرة

https://game-management-ps.vercel.app

للتجربة، استخدم معرّف الدخول: `DEMO2026` (المحل التجريبي المعزول من migration `014_add_demo_shop.sql`).

## إيه اللي بيعمله

- جلسات تشغيل مفتوحة المدة أو بعدد الجيمات: البداية والنهاية والتكلفة كلها بتتحسب على السيرفر، مش في المتصفح.
- ورديات: لحد 4 ورديات في اليوم، ومش مسموح تقفل وردية وفيها جلسة لسه مفتوحة.
- مشروبات ومصاريف مرتبطة بالوردية.
- صلاحيات `owner` و`staff`، وكل عملية كتابة (وإدارة الفريق) بتتحقق من الصلاحية قبل التنفيذ.
- مهمة تنظيف مجدولة (`/api/cron/cleanup` — `GET` أو `POST`) محمية بـ `Authorization: Bearer <CRON_SECRET>` مع دعم `CRON_DRY_RUN=true`.

## التقنيات

- Next.js 16 (App Router) + React 19 + TypeScript
- Tailwind CSS v4
- Supabase: PostgreSQL (الوصول من السيرفر عبر `SUPABASE_SERVICE_ROLE_KEY`)
- Vercel للنشر والـ Cron (`vercel.json`)

## البداية محليًا

1. انسخ `.env.local.example` إلى `.env.local` واملأ المتغيرات المطلوبة:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `AUTH_SESSION_SECRET` (قيمة عشوائية طويلة ومستقلة — مطلوبة لتوقيع الكوكيز، ولا يوجد fallback)
   - `CRON_SECRET`
   - `CRON_DRY_RUN` (`true` كوضع افتراضي آمن)
2. نفّذ الـ migrations في `supabase/migrations/` بالترتيب التالي (`001`–`015`):
   - `001_initial_schema.sql` — الجداول التسعة الأساسية + صف المحل الافتراضي
   - `002_update_shifts_per_day_max.sql` — رفع الحد الأقصى للورديات إلى 4
   - `003_add_owner_name_to_shops.sql` — إضافة `owner_name`
   - `004_add_station_counts_to_shops.sql` — أعداد الأجهزة وتفعيل البينغ بونغ
   - `005_add_pingpong_to_station_type_check.sql` — دعم `pingpong`
   - `006_migrate_ps_station_count_to_stations.sql` — مزامنة `ps_station_count` مع `stations`
   - `007_add_duration_hours_to_sessions.sql` — إضافة `duration_hours`
   - `008_add_billing_mode_and_email.sql` — التسعير المزدوج + `billing_mode` + `email`
   - `009_add_deactivated_at_to_users.sql` — توقيت الحذف الناعم للموظفين
   - `010_expenses_add_fields.sql` — جعل `expenses.shift_id` nullable + `category` + `expense_date`
   - `011_billiard_game_entries.sql` — جدول جيمات البلياردو وهيكلة `pricing_rules`
   - `012_station_game_entries.sql` — جدول جيمات البلايستيشن والبينغ بونغ
   - `013_add_games_model_to_sessions.sql` — عمود `sessions.games_model`
   - `014_add_demo_shop.sql` — *(خاص بنسخة الـ portfolio فقط)* بيانات المحل التجريبي المعزول (`DEMO2026`) — يُستثنى في قواعد بيانات العملاء
   - `015_lock_down_rls.sql` — تفعيل RLS على الجداول الـ 11 كلها وحذف سياسات `mvp_allow_all_*` (الوصول يتم عبر `service_role` من السيرفر فقط)
3. أنشئ أول حساب `owner` يدويًا عبر Supabase SQL Editor (لا توجد صفحة تسجيل ذاتي):
   ```sql
   INSERT INTO public.users (shop_id, login_id, display_name, role, permissions, is_active)
   VALUES (
     '00000000-0000-4000-8000-000000000001',
     'REPLACE_WITH_STRONG_UNIQUE_ID',
     'صاحب المحل',
     'owner',
     '{"manage_sessions": true, "manage_shifts": true, "record_sales": true, "manage_settings": true, "manage_team": true}'::jsonb,
     TRUE
   );
   ```
   بعد تسجيل الدخول، اضبط اسم المحل والأجهزة والأسعار من `/settings`.
4. `npm install`
5. `npm run dev`
6. افتح `http://localhost:3000`
