import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Modal from "../../../../components/common/Modal";
import Select from "../../../../components/forms/Select";
import Textarea from "../../../../components/forms/Textarea";
import { getAllOptions, writeContent } from "../../contentApi";
import { useTranslation } from "react-i18next";

import { Sparkles, ArrowUpRight } from "lucide-react";

import Button from "../../../../components/common/Button";

function AIShortcut({ onGenerate }) {

    const { t } = useTranslation("dashboard");
    const [open, setOpen] = useState(false);

    return (

        <>
        <section
            className="
                relative overflow-hidden
                rounded-lg bg-primary
                p-6 text-on-primary
                shadow-card
            "
        >

            {/* Decorative background icon */}
            <Sparkles
                size={150}
                aria-hidden="true"
                className="
                    pointer-events-none
                    absolute -bottom-8 -end-8
                    opacity-10
                "
            />

            <div className="relative space-y-4">

                <div className="inline-flex rounded-md bg-white/10 p-3">

                    <Sparkles size={26} />

                </div>

                <h2 className="text-xl font-bold text-inherit">

                    {t("aiAssistant")}

                </h2>

                <p className="text-sm leading-7 text-inherit">

                    {t("aiDescription")}

                </p>

                <Button
                    variant="secondary"
                    onClick={onGenerate ?? (() => setOpen(true))}
                    endIcon={
                        <ArrowUpRight
                            size={18}
                            className="rtl:-scale-x-100"
                        />
                    }
                >

                    {t("generateQuestions")}

                </Button>

            </div>

        </section>
        {open && <ExerciseGenerator onClose={() => setOpen(false)} />}
        </>

    );

}

function ExerciseGenerator({ onClose }) {
    const { t } = useTranslation();
    const [courses, setCourses] = useState([]);
    const [drafts, setDrafts] = useState([]);
    const [courseId, setCourseId] = useState("");
    const [draftId, setDraftId] = useState("");
    const [content, setContent] = useState("");
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState("");
    const draft = drafts.find(item => String(item.id) === draftId);

    useEffect(() => {
        const controller = new AbortController();
        const url = courseId ? '/api/instructor/courses/' + courseId + '/quizzes' : '/api/instructor/courses';
        getAllOptions(url, courseId ? { status: 'draft' } : {}, controller.signal)
            .then(items => {
                if (controller.signal.aborted) return;
                if (courseId) setDrafts(items.filter(item => item.type === 'exercise' && item.lesson_id));
                else setCourses(items);
            })
            .catch(() => { if (!controller.signal.aborted) setMessage('generationFailed'); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [courseId]);

    async function generate() {
        if (!draft || busy) return;
        setBusy(true);
        setMessage("");
        try {
            const result = await writeContent('post', '/api/instructor/ai/preview', {
                task: 'exercise', course_id: Number(courseId), lesson_id: draft.lesson_id,
                content: content.trim(), count: 3,
            });
            setQuestions(result.questions);
        } catch {
            setMessage('generationFailed');
        } finally {
            setBusy(false);
        }
    }

    async function append() {
        if (!draft || busy || !questions.length) return;
        setBusy(true);
        try {
            const url = '/api/instructor/courses/' + courseId + '/quizzes/' + draft.id + '/ai/confirm';
            await writeContent('post', url, { confirmed: true, questions });
            setMessage('questionsAdded');
        } catch {
            // A lost response may still mean the server saved the questions.
            setMessage('checkDraft');
        } finally {
            setQuestions([]);
            setBusy(false);
        }
    }

    const finished = message === 'questionsAdded' || message === 'checkDraft';
    return <Modal open onClose={() => !busy && onClose()} title={t('previewExercise')} size="lg">
        <div className="space-y-4">
            <Select label={t('chooseCourse')} value={courseId} disabled={busy || loading || finished}
                onChange={event => {
                    setCourseId(event.target.value);
                    setLoading(true);
                    setDraftId("");
                    setDrafts([]);
                    setQuestions([]);
                    setContent("");
                    setMessage("");
                }}>
                <option value="">{t('chooseCourse')}</option>
                {courses.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
            </Select>
            {loading && <p role="status">{t('loading')}</p>}
            {!loading && !message && ((!courseId && !courses.length) || (courseId && !drafts.length)) &&
                <Link className="text-primary underline" to={courseId ? '/instructor/courses/' + courseId + '?tab=lessons' : '/instructor/courses'}>
                    {t('createExerciseFirst')}
                </Link>}
            {drafts.length > 0 && <Select label={t('chooseDraft')} value={draftId} disabled={busy || finished}
                onChange={event => { setDraftId(event.target.value); setQuestions([]); setMessage(""); setContent(""); }}>
                <option value="">{t('chooseDraft')}</option>
                {drafts.map(item => <option key={item.id} value={item.id}>{item.title} (#{item.id})</option>)}
            </Select>}
            {draft && !finished && <>
                <Textarea label={t('exerciseSource')} maxLength={20000} value={content} disabled={busy}
                    onChange={event => { setContent(event.target.value); setQuestions([]); setMessage(""); }} />
                <p>{t('aiPreviewNotice')}</p>
                <Button disabled={busy || content.trim().length < 10} onClick={generate}>{t('previewExercise')}</Button>
            </>}
            {questions.map((item, index) => <div key={index} className="rounded-md border border-border p-3">
                <p dir="auto">{item.question_text}</p>
                <ul>{item.options?.map(option => <li key={option} dir="auto">{option}</li>)}</ul>
                <strong>{t('generatedAnswer')} <bdi>{String(item.correct_answer.value)}</bdi></strong>
                {item.explanation && <p dir="auto">{item.explanation}</p>}
            </div>)}
            {questions.length > 0 && <Button disabled={busy} onClick={append}>{t('appendToDraft')}</Button>}
            {message && <p role="status">{t(message)}</p>}
            {finished && draft && <Link className="text-primary underline"
                to={'/instructor/courses/' + courseId + '/lessons/' + draft.lesson_id + '/exercises'}>
                {t('openExercises')}
            </Link>}
        </div>
    </Modal>;
}

export default AIShortcut;
