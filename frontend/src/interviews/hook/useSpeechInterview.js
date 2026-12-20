import { useCallback, useEffect, useRef, useState } from "react";

export function useSpeechInterview(onTranscript, language = "en-US") {
  const recognitionRef = useRef(null);
  const onTranscriptRef = useRef(onTranscript);

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState("");

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const speechRecognitionSupported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  const textToSpeechSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!speechRecognitionSupported) return;

    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    const recognition = new SpeechRecognition();
    recognition.lang = language;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setSpeechError("");
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript ?? "")
        .join("");

      onTranscriptRef.current(transcript);
    };

    recognition.onerror = (event) => {
      setSpeechError(
        event.error === "not-allowed"
          ? "Microphone permission was denied. You can type your answer instead."
          : `Speech recognition error: ${event.error}`,
      );
    };

    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;

    return () => {
      recognition.abort();
      recognitionRef.current = null;

      if (textToSpeechSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [language, speechRecognitionSupported, textToSpeechSupported]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current) {
      setSpeechError("Speech recognition is not supported in this browser.");
      return;
    }

    try {
      setSpeechError("");
      recognitionRef.current.start();
    } catch {
      setSpeechError("Could not start the microphone. Please try again.");
    }
  }, []);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  const speak = useCallback(
    (text) => {
      if (!textToSpeechSupported || !text) return;

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 1;
      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      window.speechSynthesis.speak(utterance);
    },
    [language, textToSpeechSupported],
  );

  const stopSpeaking = useCallback(() => {
    if (textToSpeechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [textToSpeechSupported]);

  return {
    speechRecognitionSupported,
    textToSpeechSupported,
    isListening,
    isSpeaking,
    speechError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
