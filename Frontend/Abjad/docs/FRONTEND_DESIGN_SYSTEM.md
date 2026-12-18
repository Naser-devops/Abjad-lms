# أبجد | دليل نظام التصميم للواجهة

## التشغيل بعد استلام المشروع

من مجلد `Frontend/Abjad` مع Node 24 وnpm افتح الطرفية وشغّل الأوامر التالية.

```sh
npm ci
npm run lint
npm run build
npm run dev
```

افتح عنوان Vite المطبوع مع `/__design/instructor` من دون الفراغ. تتوفر أيضًا `admin` و`student` و`public` و`auth` بدل instructor. يعرض محدد التخطيط نفس مكتبة العناصر داخل هياكل مختلفة. مسار التطوير معزول بشرط `import.meta.env.DEV`. الأسماء التي لا تملك وجهة تظهر في المعاينة فقط. لا تحتاج خادم Laravel أو حسابًا أو بيانات. يعرض الجذر العنوان الحالي داخل الغلاف العام.

## الهوية البصرية

استخدم `Logo` للكتاب المفتوح والنقطة. الخيار `compact` يُظهر الرمز وحده. حافظ على اتجاه العلامة حتى عند عكس الواجهة. تقتصر الزخرفة الهندسية والتدرجات على مساحات مميزة مثل لوحة المصادقة.

| الأصل | القيمة | الاستخدام |
|---|---|---|
|deep|#0B2028|الشريط الجانبي والخلفية الداكنة|
|teal|#124B52|الزر الرئيسي الفاتح|
|sea|#208B8D|العناصر الزخرفية|
|mint|#5EDBC7|التمييز والإجراء في الداكن|
|soft|#DCECEB|التحويم الفاتح|
|fog|#F5F8FA|الخلفية الفاتحة|
|paper|#FFFFFF|السطح الفاتح|
|ocean|#15343E|السطح الداكن|

`src/index.css` هو نقطة استيراد Tailwind 4 والثيم والقواعد العامة. عدّل القيم داخل `styles/theme.css` فقط. استخدم `bg-background` للصفحة و`bg-surface` للبطاقة و`bg-surface-elevated` للقائمة و`hover:bg-surface-hover` للتحويم. اختر `text-heading` و`text-text` و`text-muted` حسب الأهمية. للزر استخدم `bg-primary text-on-primary`. الألوان الدلالية success وwarning وerror وinfo ترافقها تسمية وأيقونة. حد الحقل `border-control-border` أقوى من الفاصل `border-border`. اترك مؤشر التركيز ظاهرًا.

النص الثانوي الفاتح #536B75 يحقق 5.28 على الخلفية. الأحمر الداكن المخصص للأخطاء #FF9696 والأزرق #83BCFF يحققان 6.31 و6.66 على السطح الداكن. الأبيض على sea يحقق 4.09 فقط، لذلك تجنب النص الصغير عليه. التدرجات المتاحة `--gradient-primary` و`--gradient-button` و`--gradient-accent` و`--gradient-light` و`--gradient-dark`. استخدم `ink` للقراءة بلون فاتح فوق تدرج محمي.

الخطوط المحلية Outfit وCairo بأوزان 400 و500 و600 و700 و800 داخل `assets/fonts` مع رخصتي OFL. حجم النص 16، والصغير 14، والعنوان 28–36، والعرض 38–64 بكسل بحسب الشاشة. ارتفاع السطر 1.5 للإنجليزية و1.8 للعربية. استخدم `tabular-nums` للأرقام. وحدة المسافة ربع rem. استخدم درجات Tailwind ‏1 و2 و3 و4 و6 و8 و12 و16 للحصول على 4 و8 و12 و16 و24 و32 و48 و64 بكسل عند الحجم الافتراضي. الزوايا sm وmd وlg وxl تقابل 8 و12 و16 و24. `shadow-card` للبطاقات و`shadow-floating` للنوافذ. مدة الحركة 150 و200 و300 ملي ثانية. الحركات `fade` و`reveal` و`stagger` تحترم تقليل الحركة.

## خريطة الفريق

```text
src/
  api/                  عميل الشبكة لاحقًا
  app/                  الحالة المشتركة لاحقًا
  assets/fonts/         الخطوط والتراخيص
  components/
    common/             عناصر مشتركة
    forms/              حقول أصلية
    feedback/           الانتظار والخطأ والتأكيد
    tables/             عرض البيانات والصفحات
  config/navigation/    إعداد القوائم حسب الدور
  features/
    auth/ public/ instructor/ admin/ student/
  hooks/                useTheme وموضع useAuth
  i18n/                 تهيئة i18next
  layouts/              أغلفة الصفحات
  locales/en/           common وnavigation وvalidation
  locales/ar/           المفاتيح المقابلة بالعربية
  preview/              معاينة التطوير
  routes/               AppRoutes ومواضع الحراس المستقبلية
  styles/               theme.css وglobal.css
  utils/                التاريخ والعملة والمدة
```

## الثيم واللغة

ينفّذ `index.html` اختيار الثيم قبل الرسم. يأخذ `abjad-theme` المحفوظ أو تفضيل النظام. يزامن `useTheme()` أزرار ThemeToggle ويعيد `theme` و`toggle`. يستقل اختيار `abjad-sidebar-compact` عن درج الهاتف. تبدّل LanguageSwitcher اللغة عبر i18next وتحفظها في `abjad-language`. الإنجليزية الافتراضية والاحتياطية. يتغير lang وdir على الجذر معًا. لا تحفظ رموز الدخول محليًا.

```jsx
const { t } = useTranslation()
const heading = t('navigation:courses')
const message = t('validation:required')
const pageLabel = t('page', { page: 1, total: 3 })
```

أضف المفتاح نفسه إلى ملفي اللغة داخل النطاق المناسب. استخدم common للأزرار وnavigation للقوائم وvalidation للأخطاء. مستقبلًا سجّل نطاق الميزة داخل i18n عند الحاجة. استخدم `ms-` و`pe-` و`start-` و`text-start`، واعكس السهم الاتجاهي فقط. اكتب المحتوى العربي داخل `<section lang="ar" dir="rtl">` واعزل الاسم المختلط بـ `<bdi>`. استخدم `formatDate(timestamp)` مع توقيت Asia/Amman، و`formatCurrency(amount, currency)` برمز العملة القادم من البيانات، و`formatDuration(seconds)` للمدة. الأرقام الغربية هي الافتراضية.

## مكوّنات الواجهة

جميع المكوّنات تصدّر default. الأمثلة مقتطفات داخل مكوّن React. استخدم `useState` للحالة المحلية. اترك العمليات والتحقق والصلاحيات للصفحة.

```jsx
<Button type="submit" loading={isSubmitting} fullWidth>{t('save')}</Button>
<Button variant="outline" size="sm" startIcon={<Plus size={18} />} onClick={open}>
  {t('edit')}
</Button>
<Button size="icon" variant="ghost" aria-label={t('close')} startIcon={<X />} onClick={close} />
```

الأنماط primary وsecondary وoutline وghost وdanger. الأحجام sm وmd وlg وicon. النوع الافتراضي button. يدعم endIcon وdisabled. لا تستخدم زرًا بلا اسم مقروء.

```jsx
const { register, formState: { errors } } = useForm()
<Input label={t('name')} required hint={t('example')}
  error={errors.name?.message}
  {...register('name', { required: t('validation:required') })} />
<Input type="password" label={t('password')} autoComplete="current-password" />
<Select label={t('choice')} options={options} {...register('choice')} />
```

يمرر React 19 الخاصية ref للعنصر الأصلي. خيارات Select كائنات value وlabel وdisabled اختياري. تدعم Textarea عدد rows، وتستخدم Checkbox وRadio خصائص checked وname وvalue. يدعم FileUpload خصائص accept وmultiple. يقرأ صاحب الصفحة الملفات من الحدث. SearchInput حقل بحث دون استدعاء شبكة. استخدم label دائمًا ومرّر نص الخطأ المترجم.

```jsx
const [opened, setOpened] = useState(false)
<Button onClick={() => setOpened(true)}>{t('dialog')}</Button>
<Modal title={t('dialog')} size="md" open={opened} onClose={() => setOpened(false)}>
  <p>{t('sample')}</p>
</Modal>
```

تشارك Drawer وModal نفس العقد. الأحجام sm وmd وlg وsidebar. استعمل حالة open للفتح والإغلاق. يعود التركيز للمشغّل عند الإغلاق. تنفّذ ConfirmDialog دالة onConfirm فقط عند اختيارها، ويحدد المستدعي busy وconfirmLabel ووقت الإغلاق. لا تكرر الطلب آليًا.

```jsx
<DataTable label={t('name')} columns={[
  { key: 'name', label: t('name') },
  { key: 'status', label: t('status'), render: (value) => <Badge>{t(value)}</Badge> },
]} rows={rows} rowKey="id" loading={loading} error={errorMessage}
  actions={(row) => <Button onClick={() => view(row)}>{t('info')}</Button>} />
<Pagination meta={meta} onPageChange={setPage} disabled={loading} />
```

يتلقى render القيمة والصف. استخدم rowKey كاسم حقل فريد أو دالة. مرّر empty لتخصيص الفراغ. يحتوي الجدول التمرير داخله. تحتاج meta إلى current_page وlast_page من Laravel. يجلب مالك الميزة الصفحة المطلوبة ويحدّث البيانات.

| المكوّن | العقد |
|---|---|
|PageHeader وCard|title وactions، ولرأس الصفحة description وbreadcrumbs، وللبطاقة children|
|StatCard|label وvalue وicon وloading. غياب القيمة يعرض شرطة ويظل الصفر ظاهرًا|
|Badge|tone بقيم success أو warning أو error أو info أو neutral. مرّر ترجمة حالة الدورة أو الطلب أو الحساب كنص|
|Avatar وProgressBar|src وname وsize للصورة. label وvalue وmax للتقدم|
|Breadcrumb|items بعناصر label وto. احذف to للصفحة الحالية|
|Dropdown|trigger وitems بعناصر label وonSelect وdisabled اختياري. تدعم الأسهم وEscape|
|Tooltip|label حول مشغّل له اسم مستقل، ولا تعتمد عليه وحده لتفسير إجراء|
|Tabs|label وitems بعناصر value وlabel وcontent وdisabled. تحكم عبر value وonChange|
|Loader وSkeleton|label للانتظار وlines للهيكل المؤقت|
|EmptyState وErrorMessage|title وdescription وaction وicon للفراغ. مرّر الخطأ كنص داخل ErrorMessage|

يوجد Toaster واحد في App. استخدم `toast.success(t('success'))` أو `toast.error(t('validation:failed'))` من react-hot-toast. تبقى رسائل الحقول بجانب الحقل.

## تطوير صفحة جديدة بعد إسناد الميزة

1. ضع الصفحة في `features/<role>/pages`، ومكوّناتها الخاصة داخل مجلد الميزة. راجع المكتبة قبل إضافة مكوّن عام. تبقى styles وlayouts وcomponents وi18n وconfig/navigation وutils مشتركة.
2. اختر PublicLayout للمحتوى العام مع destinations وhero وaccount وfooter حسب الحاجة. استخدم PageHeader للعنوان المدمج. حاوية العرض 1320 والترويسة 72 أو 64. يضع AuthLayout محتوى Outlet مكان النموذج.
3. استخدم InstructorLayout أو AdminLayout أو StudentLayout تحت الحارس المناسب المتفق عليه مستقبلًا. يملك DashboardLayout عرض الجانب 260 أو 72 ودرج الشاشات الأصغر من 66rem والشريط العلوي 64. يقبل title وsearch وnotifications وaccount وonLogout كمدخلات. لا تضع حارسًا داخل التصميم.
4. سجّل مسار الصفحة الفعلي في فرع الدور مع Outlet بعد اكتمالها. أضف المفتاح باللغتين ثم عنصرًا مثل `{ id: 'courses', icon: BookOpen }` في المجموعة المناسبة إن لم يوجد. مرّر `destinations={{ courses: courseListPath }}` من الموجّه. يعبر courseListPath عن رابط React المسجل. لا تضع مسار API أو رابطًا وهميًا. لا تستخدم preview خارج التطوير. تمرّر الإدارة children لمجموعة المستخدمين. يفوض تسجيل الخروج إلى onLogout.
5. افحص الشاشتين 320 و390 ثم 768 و1024 و1440 و1920 باللغتين والثيمين. جرّب Tab وEscape والأسهم وتقليل الحركة والنص الطويل. نفّذ lint وbuild.

## نقاط الربط المستقبلية

يبقى axios.js لخيارات Sanctum مع withCredentials وwithXSRFToken وCSRF. يبقى store.js وuseAuth.js لحالة الحساب عند إنجازها. تخصص GuestRoute وProtectedRoute وAuthRoutes وInstructorRoutes للحماية والربط. استخدم can_access_dashboard من الخادم قبل لوحة المدرّس واحترم التعليق. لا تمنح قائمة التنقل صلاحيات. تبقى دورات الإدارة للقراءة وإدارة المحتوى للمالك. لا تعرض إشعارات أو رصيدًا أو اسمًا دون بيانات. لا تعِد إرسال طلبات مالية أو نماذج تلقائيًا. لا يوجد ربط API أو حساب تجريبي في هذا الإصدار.
