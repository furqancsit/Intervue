
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  Clock,
  Brain,
  Sparkles,
  ChevronRight,
  MessageSquare,
  AlertCircle,
  Loader2,
} from "lucide-react";

import interviewApi from "./api/InterviewApi";
import { toast } from "react-hot-toast";
import { getApiErrorMessage } from "../utils/notifications";
import { useSpeechInterview } from "./hook/useSpeechInterview";

const InterviewRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);

  const [started, setStarted] = useState(false);
  const [showEndModal, setShowEndModal] = useState(false);

  const [answerMode, setAnswerMode] = useState("voice");
  const [textAnswer, setTextAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [questions, setQuestions] = useState([]);

  const speech = useSpeechInterview(setTextAnswer);

  const currentQuestionData = questions[currentQuestion];
  const currentQuestionText = currentQuestionData?.text ?? "";

  const progress = questions.length
    ? ((currentQuestion + 1) / questions.length) * 100
    : 0;

  // Fetch interview
  useEffect(() => {
    let mounted = true;

    const fetchInterview = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await interviewApi.getById(id);

        if (!mounted) return;

        if (response.success && response.data) {
          setInterview(response.data);

          const fetchedQuestions = Array.isArray(response.data.questions)
            ? response.data.questions
            : [];

          setQuestions(fetchedQuestions);

          if (!fetchedQuestions.length) {
            setError("This interview has no questions.");
          }
        } else {
          setError("Interview not found.");
        }
      } catch (err) {
        if (mounted) {
          setError(
            err.response?.data?.message || "Unable to load interview details.",
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    if (id) fetchInterview();

    return () => {
      mounted = false;
    };
  }, [id]);

  // Initialize camera and microphone
  useEffect(() => {
    let mounted = true;

    const initializeDevices = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Media devices unavailable.");
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: true,
        });

        if (!mounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        streamRef.current = stream;

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        setCameraOn(true);
        setMicOn(true);
      } catch (err) {
        console.error("Device initialization error:", err);

        if (mounted) {
          setCameraOn(false);
          setMicOn(false);

          toast.error(
            "Camera or microphone unavailable. You can continue with text answers.",
          );
        }
      }
    };

    initializeDevices();

    return () => {
      mounted = false;

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  // Attach camera stream
  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn]);

  // Speak current question
  useEffect(() => {
    if (!started || !currentQuestionText) return;

    setTextAnswer("");
    speech.speak(currentQuestionText);

    return () => {
      speech.stopSpeaking();
      speech.stopListening();
    };
  }, [started, currentQuestion, currentQuestionText]);

  // Interview timer
  useEffect(() => {
    if (!started) return;

    const timer = setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [started]);

  const formatTime = (time) => {
    const minutes = Math.floor(time / 60);
    const secs = time % 60;

    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // Toggle microphone
  const toggleMic = () => {
    const track = streamRef.current?.getAudioTracks()[0];

    if (!track) {
      toast.error("Microphone is unavailable.");
      return;
    }

    track.enabled = !track.enabled;
    setMicOn(track.enabled);
  };

  // Toggle camera
  const toggleCamera = () => {
    const track = streamRef.current?.getVideoTracks()[0];

    if (!track) {
      toast.error("Camera is unavailable.");
      return;
    }

    track.enabled = !track.enabled;
    setCameraOn(track.enabled);
  };

  // Start interview
  const handleStart = () => {
    if (!questions.length) {
      toast.error("No interview questions available.");
      return;
    }

    setStarted(true);
  };

  // Submit answer
  const handleSubmitAnswer = async () => {
    if (!textAnswer.trim() || submitting || !started) return;

    if (!interview?._id || !interview?.sessionId || !currentQuestionData) {
      toast.error("Interview session information is missing.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await interviewApi.submitAnswer(
        interview._id,
        interview.sessionId,
        currentQuestionData.order,
        {
          answerText: textAnswer.trim(),
          answerMode,
        },
      );

      if (response.success) {
        speech.stopListening();
        speech.stopSpeaking();

        setTextAnswer("");

        if (currentQuestion < questions.length - 1) {
          setCurrentQuestion((prev) => prev + 1);
        } else {
          setShowEndModal(true);
        }
      }
    } catch (err) {
      console.error("Answer submission error:", err);

      toast.error(getApiErrorMessage(err, "Unable to submit your answer."));
    } finally {
      setSubmitting(false);
    }
  };

  // Complete interview
  const handleEndInterview = async () => {
    if (!interview?.sessionId || submitting) return;

    try {
      setSubmitting(true);

      speech.stopListening();
      speech.stopSpeaking();

      const response = await interviewApi.complete(
        interview._id,
        interview.sessionId,
      );

      if (response.success) {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        navigate(`/interview/${interview._id}/result/${interview.sessionId}`);
      }
    } catch (err) {
      console.error("Interview completion failed:", err);

      toast.error(getApiErrorMessage(err, "Unable to complete interview."));
    } finally {
      setSubmitting(false);
    }
  };

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex flex-col items-center justify-center text-white">
        <Loader2 size={42} className="animate-spin text-amber-600 mb-4" />
        <h2 className="text-xl font-semibold">Preparing Interview Room...</h2>
        <p className="text-gray-400 mt-2">Setting up your interview session</p>
      </div>
    );
  }

  // Error
  if (error || !interview) {
    return (
      <div className="min-h-screen bg-[#080D1B] flex items-center justify-center text-white px-5">
        <div className="text-center">
          <AlertCircle size={48} className="text-red-400 mx-auto mb-4" />

          <h2 className="text-2xl font-bold">Interview Not Found</h2>

          <p className="text-gray-400 mt-3">
            {error || "This interview does not exist."}
          </p>

          <button
            onClick={() => navigate(-1)}
            className="mt-6 bg-amber-600 px-6 py-3 rounded-xl"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B1020] text-white">
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              <span>Workspace</span>
              <ChevronRight size={13} />
              <span className="text-gray-300">Interview session</span>
            </div>

            <h1 className="text-xl sm:text-2xl font-semibold">
              {interview.role || interview.title}
            </h1>

            <p className="text-sm text-gray-400 mt-1">
              AI-powered interview practice
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">
              <Clock size={15} className="text-amber-400" />
              {formatTime(seconds)}
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">
              <MessageSquare size={15} />
              {questions.length} questions
            </div>
          </div>
        </header>

        {/* Main workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-7">
          {/* Main column */}
          <section className="lg:col-span-8 space-y-5">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-gray-500">
                  Interview session
                </p>

                <p className="text-sm text-gray-300 mt-1">
                  Question {currentQuestion + 1} of {questions.length}
                </p>
              </div>

              <div className="flex items-center rounded-lg border border-white/10 bg-[#12192B] p-1">
                <button
                  onClick={() => setAnswerMode("voice")}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                    answerMode === "voice"
                      ? "bg-amber-300 text-black font-semibold"
                      : "text-gray-400"
                  }`}
                >
                  <Mic size={16} />
                  Voice
                </button>

                <button
                  onClick={() => setAnswerMode("text")}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                    answerMode === "text"
                      ? "bg-amber-300 text-black font-semibold"
                      : "text-gray-400"
                  }`}
                >
                  <MessageSquare size={16} />
                  Text
                </button>
              </div>
            </div>

            {/* Video section */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="relative aspect-video overflow-hidden rounded-xl border border-white/[0.08] bg-gradient-to-br from-[#19223A] to-[#111827]">
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full border border-amber-400/20 bg-amber-400/10">
                    <Brain size={38} className="text-amber-300" />
                  </div>

                  <h3 className="mt-4 font-medium">AI Interviewer</h3>

                  <p className="mt-1 text-xs text-gray-500">
                    Your virtual interview partner
                  </p>
                </div>
              </div>

              <div className="relative aspect-video overflow-hidden rounded-xl border border-white/[0.08] bg-[#141B2A]">
                {cameraOn ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-full w-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <VideoOff size={30} className="text-gray-500" />
                    <p className="mt-3 text-sm text-gray-400">
                      Camera is turned off
                    </p>
                  </div>
                )}

                <div className="absolute bottom-3 left-3 rounded-md bg-black/50 px-2.5 py-1.5 text-xs">
                  You
                </div>
              </div>
            </div>

            {/* Media controls */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/[0.08] bg-[#12192B] px-5 py-4">
              <div className="flex items-center gap-3">
                <button
                  onClick={toggleMic}
                  title={micOn ? "Mute microphone" : "Unmute microphone"}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10"
                >
                  {micOn ? <Mic size={19} /> : <MicOff size={19} />}
                </button>

                <button
                  onClick={toggleCamera}
                  title={cameraOn ? "Turn off camera" : "Turn on camera"}
                  className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10"
                >
                  {cameraOn ? <Video size={19} /> : <VideoOff size={19} />}
                </button>

                <span className="text-xs text-gray-500">
                  Audio & video controls
                </span>
              </div>

              {!started ? (
                <button
                  onClick={handleStart}
                  className="flex items-center gap-2 rounded-lg bg-amber-300 px-5 py-2.5 text-sm font-semibold text-black hover:bg-amber-200 transition"
                >
                  <Mic size={16} />
                  Start interview
                </button>
              ) : (
                <button
                  onClick={() => setShowEndModal(true)}
                  className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-400 hover:bg-red-500/20 transition"
                >
                  <PhoneOff size={16} />
                  End interview
                </button>
              )}
            </div>

            {/* Question */}
            <div className="rounded-xl border border-white/[0.08] bg-[#12192B] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare size={18} className="text-amber-300" />
                  <h2 className="font-semibold">Interview question</h2>
                </div>

                <span className="text-xs text-gray-400">
                  {currentQuestion + 1} / {questions.length}
                </span>
              </div>

              <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-6">
                <p className="text-xs uppercase text-amber-400">
                  Question {currentQuestion + 1}
                </p>

                <h3 className="mt-3 text-lg sm:text-xl font-medium leading-relaxed">
                  {currentQuestionText}
                </h3>

                <p className="mt-4 text-sm text-gray-500">
                  Take a moment to organize your thoughts and answer naturally.
                  Focus on explaining your approach clearly.
                </p>
              </div>
            </div>

            {/* Answer section */}
            {answerMode === "text" ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#12192B] p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Your answer</h3>

                  <span className="text-xs text-gray-500">
                    {textAnswer.length} characters
                  </span>
                </div>

                <textarea
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  placeholder="Start writing your answer here..."
                  rows={7}
                  disabled={!started || submitting}
                  className="mt-4 w-full resize-none rounded-lg border border-white/10 bg-[#0B1020] p-4 text-sm text-white outline-none focus:border-amber-500"
                />

                <div className="mt-4 flex justify-between items-center gap-3">
                  <p className="text-xs text-gray-500">
                    Try to provide clear and structured answers.
                  </p>

                  <button
                    disabled={!textAnswer.trim() || submitting || !started}
                    onClick={handleSubmitAnswer}
                    className="flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-40"
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                    Submit answer
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/[0.08] bg-[#12192B] p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">Speak your answer</h3>

                    <p className="mt-1 text-sm text-gray-400">
                      Your speech will appear below. Review it before
                      submitting.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => speech.speak(currentQuestionText)}
                    disabled={!speech.textToSpeechSupported}
                    className="rounded-lg border border-white/10 px-4 py-2 text-sm disabled:opacity-40"
                  >
                    {speech.isSpeaking
                      ? "Playing question..."
                      : "Replay question"}
                  </button>
                </div>

                {!speech.speechRecognitionSupported && (
                  <p className="mt-4 text-sm text-amber-300">
                    Speech recognition is unavailable in this browser. You can
                    switch to Text mode to type your answer.
                  </p>
                )}

                {speech.speechRecognitionSupported && (
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={
                        speech.isListening
                          ? speech.stopListening
                          : speech.startListening
                      }
                      disabled={!started || submitting}
                      className="rounded-lg bg-amber-300 px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-40"
                    >
                      {speech.isListening ? "Stop speaking" : "Start speaking"}
                    </button>

                    {speech.speechError && (
                      <p role="alert" className="mt-3 text-sm text-red-400">
                        {speech.speechError}
                      </p>
                    )}
                  </div>
                )}

                <label className="mt-5 block text-sm">Transcript</label>

                <textarea
                  value={textAnswer}
                  onChange={(e) => setTextAnswer(e.target.value)}
                  rows={5}
                  disabled={!started || submitting}
                  placeholder="Your recognized answer will appear here. You can edit it."
                  className="mt-2 w-full rounded-lg border border-white/10 bg-[#0B1020] p-4 text-sm text-white outline-none focus:border-amber-500"
                />

                <button
                  type="button"
                  disabled={!textAnswer.trim() || submitting || !started}
                  onClick={handleSubmitAnswer}
                  className="mt-4 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-black disabled:opacity-40"
                >
                  {submitting ? "Saving..." : "Submit answer"}
                </button>
              </div>
            )}
          </section>

          {/* Sidebar */}
          <aside className="lg:col-span-4 space-y-5">
            {/* AI Assistant */}
            <div className="rounded-xl border border-amber-500/15 bg-gradient-to-br from-[#292315] to-[#171A29] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                  <Sparkles size={22} />
                </div>

                <div>
                  <h3 className="font-semibold">AI Interview Assistant</h3>

                  <p className="mt-0.5 text-xs text-amber-200/60">
                    Tips for better answers
                  </p>
                </div>
              </div>

              <p className="mt-5 text-sm leading-relaxed text-gray-300">
                Answer every question clearly. Be confident, explain your
                approach, and use real-world examples whenever possible.
              </p>
            </div>

            {/* Session progress */}
            <div className="rounded-xl border border-white/[0.08] bg-[#12192B] p-5">
              <h3 className="font-semibold">Session progress</h3>

              <div className="mt-5 flex items-end justify-between">
                <span className="text-sm text-gray-400">
                  Questions completed
                </span>

                <span className="text-lg font-semibold">
                  {currentQuestion} / {questions.length}
                </span>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-amber-500 transition-all"
                  style={{
                    width: `${
                      questions.length
                        ? (currentQuestion / questions.length) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>

              <p className="mt-3 text-xs text-gray-500">
                Keep going. You're making progress!
              </p>
            </div>

            {/* Interview tips */}
            <div className="rounded-xl border border-white/[0.08] bg-[#12192B] p-5">
              <h3 className="font-semibold">Interview tips</h3>

              <div className="mt-4 space-y-4">
                {[
                  ["Be structured", "Organize your thoughts before answering."],
                  [
                    "Give examples",
                    "Support your answers with practical experience.",
                  ],
                  ["Stay confident", "Take your time and communicate clearly."],
                ].map(([title, description], index) => (
                  <div key={title} className="flex gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-amber-500/10 text-xs text-amber-400">
                      {index + 1}
                    </div>

                    <div>
                      <p className="text-sm font-medium text-gray-200">
                        {title}
                      </p>

                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        {description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* End interview confirmation modal */}
      {showEndModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#12192B] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-500/10 text-red-400">
              <PhoneOff size={24} />
            </div>

            <h2 className="mt-5 text-xl font-semibold">End interview?</h2>

            <p className="mt-2 text-sm leading-relaxed text-gray-400">
              Are you sure you want to finish this interview? Your submitted
              answers will be used to generate your interview results.
            </p>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => setShowEndModal(false)}
                disabled={submitting}
                className="flex-1 rounded-lg border border-white/10 px-4 py-3 text-sm hover:bg-white/5 disabled:opacity-50"
              >
                Continue interview
              </button>

              <button
                onClick={handleEndInterview}
                disabled={submitting}
                className="flex-1 rounded-lg bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-400 disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 size={16} className="mx-auto animate-spin" />
                ) : (
                  "Finish interview"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterviewRoom;
