<?php

namespace Database\Seeders;

use App\Models\Level;
use App\Models\Quiz;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PlacementTestSeeder extends Seeder
{
    public function run(): void
    {
        $title = 'اختبار تحديد مستوى اللغة العربية';
        $questions = $this->questions();

        foreach ([13, 14, 15] as $number) {
            if (! is_file(public_path("placement-audio/question-{$number}.mp3"))) {
                throw new RuntimeException("The audio file for placement question {$number} is missing.");
            }
        }

        DB::transaction(function () use ($title, $questions) {
            $published = Quiz::where('type', 'placement')->where('status', 'published')->get();

            if ($published->isNotEmpty()) {
                $quiz = $published->first();
                if ($published->count() !== 1 || $quiz->title !== $title || $quiz->questions()->count() !== count($questions)) {
                    throw new RuntimeException('A published placement test already exists. Its data was left unchanged.');
                }
            }

            foreach (['Beginner', 'Intermediate', 'Advanced'] as $name) {
                if (! Level::where('name', $name)->exists()) {
                    $level = new Level;
                    $level->name = $name;
                    $level->sort_order = (int) Level::max('sort_order') + 1;
                    $level->save();
                }
            }

            if ($published->isNotEmpty()) {
                return;
            }

            $quiz = new Quiz;
            $quiz->title = $title;
            $quiz->type = 'placement';
            $quiz->status = 'published';
            $quiz->save();

            foreach ($questions as $index => [$text, $options, $correctIndex, $audio]) {
                $question = $quiz->questions()->make([
                    'question_text' => $text,
                    'question_type' => 'mcq',
                    'options' => $options,
                    'sort_order' => $index + 1,
                    'audio_url' => $audio,
                ]);
                $question->correct_answer = ['value' => $options[$correctIndex]];
                $question->save();
            }
        });
    }

    private function questions(): array
    {
        return [
            // Vocabulary (1–4)
            ['أيّ كلمة تدلّ على شيء نستخدمه لفتح الباب؟',
                ['قلم', 'مفتاح', 'كتاب', 'كوب'], 1, null],
            ['في جملة «ازدحم الشارع بعد انتهاء المباراة»، ما معنى «ازدحم»؟',
                ['أصبح هادئًا', 'أصبح مظلمًا', 'أصبح أوسع', 'امتلأ بالناس'], 3, null],
            ['قال الموظّف «أرغب في تأجيل الموعد». ماذا يقصد؟',
                ['يريد نقل الموعد إلى وقت لاحق', 'يريد تقديم الموعد', 'يريد إلغاء الموعد نهائيًا', 'يريد تأكيد الموعد'], 0, null],
            ['في جملة «أبدى المدير تحفّظًا على الاقتراح»، ما معنى «أبدى تحفّظًا»؟',
                ['وافق فورًا', 'قدّم اقتراحًا مشابهًا', 'عبّر عن تردّد أو اعتراض', 'طلب تنفيذ الاقتراح بسرعة'], 2, null],

            // Grammar (5–8)
            ['اختر الكلمة المناسبة لإكمال الجملة «___ طالبةٌ جديدةٌ».',
                ['هو', 'هي', 'نحن', 'هما'], 1, null],
            ['اختر الفعل المناسب «أمسِ، ___ سامرٌ رسالةً إلى صديقه».',
                ['كتبَ', 'يكتبُ', 'اكتبْ', 'سيكتبُ'], 0, null],
            ['اختر الفعل المضبوط بالشكل الصحيح «لم ___ الطالبُ إلى الجامعة».',
                ['يذهبُ', 'يذهبَ', 'ذهبَ', 'يذهبْ'], 3, null],
            ['اختر الكلمة المضبوطة بالشكل الصحيح «إنَّ ___ جاهزتان للمقابلة».',
                ['الطالبتانِ', 'الطالباتِ', 'الطالبتينِ', 'الطالبةَ'], 2, null],

            // Reading (9–12)
            ["تعمل ليلى في مكتبة قريبة من بيتها. تذهب إليها مشيًا كل صباح.\n\nكيف تذهب ليلى إلى عملها؟",
                ['بالحافلة', 'بالسيارة', 'بالقطار', 'سيرًا على الأقدام'], 3, null],
            ["كان موعد اجتماع الفريق يوم الثلاثاء، لكنّ المدير نقله إلى الخميس بسبب سفر اثنين من الأعضاء.\n\nمتى سيجتمع الفريق؟",
                ['الثلاثاء', 'الخميس', 'الأربعاء', 'الجمعة'], 1, null],
            ["أراد خالد شراء حاسوب جديد، لكنه أصلح حاسوبه القديم حين عرف أن إصلاحه لن يكلّفه سوى ربع ثمن الجهاز الجديد.\n\nلماذا اختار خالد إصلاح حاسوبه؟",
                ['لأن الحاسوب الجديد غير متوفّر', 'لأن إصلاحه يستغرق وقتًا أطول', 'لأن الإصلاح أقل كلفة من الشراء', 'لأن صديقه أراد شراء الجهاز القديم'], 2, null],
            ["أعلنت المكتبة تمديد ساعات العمل المسائية استجابةً لطلبات الطلاب. وبعد شهر، تبيّن أن الزيارات المسائية تتركّز في يومين من الأسبوع، فقرّرت الإبقاء على التمديد في هذين اليومين فقط.\n\nما الذي يفسّر قرار المكتبة الأخير؟",
                ['الإقبال المسائي كان متركّزًا في يومين', 'الطلاب طلبوا إغلاق المكتبة مساءً', 'الزيارات المسائية كانت متساوية طوال الأسبوع', 'المكتبة ألغت كل ساعات العمل المسائية'], 0, null],

            // Listening (13–15)
            ['استمع إلى التسجيل، ثم أجب. متى تُغلق المكتبة؟',
                ['التاسعة صباحًا', 'الخامسة صباحًا', 'الخامسة مساءً', 'التاسعة مساءً'], 2, '/placement-audio/question-13.mp3'],
            ['استمع إلى التسجيل، ثم أجب. أين طلب المتحدّث من هناء أن تنتظره؟',
                ['عند المدخل الرئيسي', 'داخل المقهى', 'عند مخرج المحطة', 'قرب مكتب التذاكر'], 0, '/placement-audio/question-14.mp3'],
            ['استمع إلى التسجيل، ثم أجب. ما التغيير الذي أُعلن عنه؟',
                ['تأخّر موعد البدء', 'أُلغيت الورشة', 'تغيّر الموعد والقاعة معًا', 'تغيّرت القاعة وبقي الموعد كما هو'], 3, '/placement-audio/question-15.mp3'],
        ];
    }
}
