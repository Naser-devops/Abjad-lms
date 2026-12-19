import { useState, useRef, useCallback, useEffect } from "react";

const ERROR_MESSAGES = {
  "not-allowed": "Microphone permission was denied. Allow the microphone in the browser address bar and try again.",
  "service-not-allowed": "Microphone permission was denied. Allow the microphone in the browser address bar and try again.",
  "audio-capture": "No microphone was found.",
  "no-speech": "I didn't hear anything. Please try again.",
  network: "Speech recognition needs an internet connection.",
};

export function useSpeechToText(lang = "ar-SA") {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const recognitionRef = useRef(null);

  const startListening = useCallback(() => {
    // Prevent two recognition sessions at the same time
    if (recognitionRef.current) return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Speech recognition is not supported in this browser. Please use Chrome or Edge.");
      return;
    }

    setError("");
    setTranscript("");

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      // Join all results so far (interim + final)
      let text = "";
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0].transcript;
      }
      setTranscript(text);
    };

    recognition.onerror = (e) => {
      if (e.error === "aborted") return; // we stopped it on purpose
      console.error("STT error:", e.error);
      setError(ERROR_MESSAGES[e.error] || `Speech recognition error: ${e.error}`);
    };

    // onend is the only place where we say "not listening any more",
    // so isListening always matches the real state of the browser.
    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setIsListening(true);
    } catch (err) {
      console.error("STT start failed:", err);
      setError("Could not start the microphone. Please try again.");
    }
  }, [lang]);

  // Stop and still deliver the final text (the browser sends it right before onend)
  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  // Stop and throw away anything heard
  const cancelListening = useCallback(() => {
    recognitionRef.current?.abort();
    setTranscript("");
  }, []);

  // Release the microphone if the component disappears
  useEffect(() => {
    return () => recognitionRef.current?.abort();
  }, []);

  return {
    isListening,
    transcript,
    error,
    startListening,
    stopListening,
    cancelListening,
    setTranscript,
  };
}