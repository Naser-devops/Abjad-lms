import { useRef, useState, useEffect } from "react";
import { AVATARS } from "@interviewflowai/talking-avatar";
import { TalkingAvatarView } from "@interviewflowai/talking-avatar/react";
import localAvatarUrl from "@interviewflowai/talking-avatar/avatars/male.glb?url";
import modelUrl from "@interviewflowai/talking-avatar/viseme-model.bin?url";
import { useTranslation } from "react-i18next";
import Button from "../../../components/common/Button";
import ErrorMessage from "../../../components/feedback/ErrorMessage";
import { getCsrfCookie } from "../../../api/axios";
import { askTutor, speakTutorReply, transcribeTutorRecording } from "../../student/api/tutor";

const recordingFormats = [
  { type: "audio/webm;codecs=opus", name: "recording.webm" },
  { type: "audio/ogg;codecs=opus", name: "recording.ogg" },
  { type: "audio/mp4", name: "recording.m4a" },
];

function stopTracks(stream) {
  stream?.getTracks().forEach((track) => track.stop());
}

function releaseRecording(recording) {
  if (!recording) return;
  clearTimeout(recording.timer);
  if (recording.recorder.state !== "inactive") recording.recorder.stop();
  stopTracks(recording.stream);
}

export default function TalkingAvatarVoiceChat() {
  const { t } = useTranslation("public");
  const avatarRef = useRef(null);
  const historyRef = useRef([]);
  const recordingRef = useRef(null);
  const workRef = useRef(null);
  const clipRef = useRef(null);

  useEffect(() => () => {
    workRef.current?.abort();
    releaseRecording(recordingRef.current);
  }, []);

  const [aiReply, setAiReply] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState("");
  const [transcript, setTranscript] = useState("");
  const [question, setQuestion] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isPreparingMic, setIsPreparingMic] = useState(false);
  const [sttLang, setSttLang] = useState("ar-SA");
  const [avatarStage, setAvatarStage] = useState("omar");
  const [fallbackAudio, setFallbackAudio] = useState(null);

  useEffect(() => () => {
    if (fallbackAudio) URL.revokeObjectURL(fallbackAudio);
  }, [fallbackAudio]);

  async function playReply(reply, signal) {
    setIsSpeaking(true);
    try {
      const audio = clipRef.current ?? await speakTutorReply(reply, signal);
      signal.throwIfAborted();
      clipRef.current = audio;
      try {
        const avatar = avatarRef.current;
        if (!avatar) throw new Error("Avatar is unavailable");
        await avatar.ready;
        signal.throwIfAborted();
        await avatar.speak(audio);
      } catch {
        if (!signal.aborted) setFallbackAudio(URL.createObjectURL(audio));
      }
    } catch (requestError) {
      if (!signal.aborted) setError(requestError.response?.status === 429 ? "rateLimit" : "playbackError");
    } finally {
      if (!signal.aborted) setIsSpeaking(false);
    }
  }

  async function answerQuestion(text, language, signal) {
    setTranscript(text);
    const reply = await askTutor(text, historyRef.current, language, signal);
    signal.throwIfAborted();
    setAiReply(reply);
    historyRef.current = [...historyRef.current, { role: "user", text }, { role: "model", text: reply }].slice(-20);
    return reply;
  }

  async function sendRecording(recording, language, signal) {
    setIsThinking(true);
    try {
      const text = (await transcribeTutorRecording(recording, language, signal)).trim();
      signal.throwIfAborted();
      if (!text) {
        setError("noSpeech");
        return;
      }
      const reply = await answerQuestion(text, language, signal);
      setIsThinking(false);
      await playReply(reply, signal);
    } catch (requestError) {
      if (!signal.aborted) setError(requestError.response?.status === 429 ? "rateLimit" : "processingError");
    } finally {
      if (!signal.aborted) setIsThinking(false);
    }
  }

  const cancelCurrentWork = () => {
    workRef.current?.abort();
    releaseRecording(recordingRef.current);
    recordingRef.current = null;
    avatarRef.current?.stopSpeaking();
    setFallbackAudio(null);
    setIsThinking(false);
    setIsSpeaking(false);
    setIsListening(false);
    setIsPreparingMic(false);
  };

  async function handleStartListening() {
    cancelCurrentWork();
    setError("");
    const format = recordingFormats.find(({ type }) => window.MediaRecorder?.isTypeSupported(type));
    if (!format || !navigator.mediaDevices?.getUserMedia) {
      setError("unsupported");
      return;
    }

    setIsPreparingMic(true);
    const work = new AbortController();
    workRef.current = work;
    const { signal } = work;
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (signal.aborted) {
        stopTracks(stream);
        return;
      }
      const recorder = new MediaRecorder(stream, { mimeType: format.type, audioBitsPerSecond: 64000 });
      const chunks = [];
      const current = { recorder, stream, timer: null };
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onerror = () => {
        if (signal.aborted) return;
        cancelCurrentWork();
        setError("recordingError");
      };
      recorder.onstop = () => {
        releaseRecording(current);
        if (signal.aborted) return;
        recordingRef.current = null;
        setIsListening(false);
        if (!chunks.length) {
          setError("noSpeech");
          return;
        }
        const file = new File(chunks, format.name, { type: recorder.mimeType.split(";")[0] });
        void sendRecording(file, sttLang, signal);
      };
      recorder.start();
      current.timer = setTimeout(() => recorder.state === "recording" && recorder.stop(), 30000);
      recordingRef.current = current;
      clipRef.current = null;
      setAiReply("");
      setTranscript("");
      setIsListening(true);
    } catch (micError) {
      stopTracks(stream);
      if (!signal.aborted) setError(micError.name === "NotAllowedError" ? "micPermission" : "micError");
    } finally {
      if (!signal.aborted) setIsPreparingMic(false);
    }
  }

  const stopListening = () => {
    const recorder = recordingRef.current?.recorder;
    if (recorder?.state === "recording") recorder.stop();
  };

  const replayReply = () => {
    cancelCurrentWork();
    setError("");
    const work = new AbortController();
    workRef.current = work;
    void playReply(aiReply, work.signal);
  };

  async function submitQuestion(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || isListening || isPreparingMic || isThinking) return;

    cancelCurrentWork();
    clipRef.current = null;
    setAiReply("");
    setError("");
    setIsThinking(true);
    const work = new AbortController();
    workRef.current = work;
    try {
      await getCsrfCookie();
      work.signal.throwIfAborted();
      await answerQuestion(text, sttLang, work.signal);
      setQuestion("");
    } catch (requestError) {
      if (!work.signal.aborted) setError(requestError.response?.status === 429 ? "rateLimit" : "questionError");
    } finally {
      if (!work.signal.aborted) setIsThinking(false);
    }
  }

  const resetChat = () => {
    cancelCurrentWork();
    historyRef.current = [];
    clipRef.current = null;
    setAiReply("");
    setError("");
    setTranscript("");
    setQuestion("");
  };

  return (
    <div className="p-4 text-center">
      {avatarStage !== "unavailable" && <div className="mx-auto h-64 w-full max-w-2xl overflow-hidden rounded-lg border border-border sm:h-80">
        <TalkingAvatarView key={avatarStage}
          ref={avatarRef}
          avatarUrl={avatarStage === "omar" ? AVATARS.omar : localAvatarUrl}
          modelUrl={modelUrl}
          className="size-full"
          status={isThinking ? "thinking" : "listening"}
          onError={() => setAvatarStage(current => (
            current !== avatarStage ? current : current === "omar" ? "local" : "unavailable"
          ))}
        />
      </div>}

      {transcript && <p className="mt-4 break-words" dir="auto"><b>{t("tutor.you")}</b> {transcript}</p>}
      <p role="status" className="mt-2 min-h-6 text-sm text-muted">
        {isPreparingMic ? t("common:ux.tutorMic") : isListening ? t("common:ux.tutorRecording") :
          isThinking ? t("tutor.thinking") : isSpeaking ? t("common:ux.tutorSpeaking") : ""}
      </p>
      <div role="status" aria-atomic="true" className="mt-2 break-words text-heading">
        {aiReply && !isThinking && <p dir="auto">{aiReply}</p>}
      </div>
      {aiReply && !fallbackAudio && <Button onClick={replayReply} className="mt-2" variant="outline"
        disabled={isListening || isPreparingMic || isThinking || isSpeaking}>{t("tutor.replay")}</Button>}
      {fallbackAudio && <audio className="mx-auto mt-3 max-w-full" controls src={fallbackAudio} aria-label={t("tutor.replay")} />}
      {error && <ErrorMessage className="mt-2">{t(`tutor.${error}`)}</ErrorMessage>}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <label htmlFor="tutor-microphone-language" className="text-sm font-semibold">{t("tutor.microphoneLanguage")}</label>
        <select id="tutor-microphone-language" className="min-h-11 rounded-sm border border-control-border bg-surface px-3 text-heading"
          value={sttLang}
          onChange={(e) => setSttLang(e.target.value)}
          disabled={isListening || isPreparingMic}
        >
          <option value="ar-SA">العربية (MSA)</option>
          <option value="en-US">English</option>
          <option value="zh-CN">中文 (Chinese)</option>
          <option value="fr-FR">Français</option>
          <option value="es-ES">Español</option>
        </select>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {!isListening ? (
          <Button onClick={handleStartListening} loading={isPreparingMic}>{t("tutor.record")}</Button>
        ) : (
          <Button onClick={stopListening} variant="danger">{t("tutor.stop")}</Button>
        )}
        <Button onClick={resetChat} variant="outline">{t("tutor.reset")}</Button>
      </div>
      <p className="mt-2 text-sm text-muted">{t("tutor.recordingNotice")}</p>
      <details className="mt-5 border-t border-border pt-2 text-start">
        <summary className="min-h-11 rounded-sm py-2 font-semibold text-primary">{t("tutor.writeInstead")}</summary>
        <form className="grid gap-2 pt-2" onSubmit={submitQuestion}>
          <label htmlFor="tutor-question" className="font-medium">{t("tutor.question")}</label>
          <textarea id="tutor-question" className="control" dir="auto" rows={3} maxLength={4000} required
            value={question} onChange={event => setQuestion(event.target.value)} />
          <Button type="submit" className="justify-self-start" disabled={!question.trim() || isListening || isPreparingMic || isThinking}>{t("tutor.sendQuestion")}</Button>
        </form>
      </details>
    </div>
  );
}
