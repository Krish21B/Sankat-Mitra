
import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import TopNavigation from "../components/TopNavigation";
import { useTheme } from "../context/ThemeContext";

import {
  Activity,
  Bot,
  CheckCircle2,
  ChevronRight,
  CloudSun,
  FileText,
  Map,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Waves,
  House,
  Mic,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

const API_URL = "";
const MAX_TTS_CHUNK_LENGTH = 3200;
const MAX_CONVERSATION_MESSAGES = 20;

const initialMessage = {
  id: 1,
  role: "assistant",
  content:
    "Hello! I am Sankat-Mitra AI. I can help you understand weather forecasts, disaster risks, preparedness, shelters, emergency guidance and other supported information. You can communicate with me in English, Hindi or Bengali.",
};

const quickActions = [
  {
    title: "Disaster Risk",
    description: "Explore hazards and risk information",
    icon: Map,
    color: "blue",
    prompt: "Explain how I can check disaster risk for my area.",
  },
  {
    title: "Weather Forecast",
    description: "Ask about weather and rainfall",
    icon: CloudSun,
    color: "cyan",
    prompt:
      "Give me a detailed current weather report and upcoming forecast for my area.",
  },
  {
    title: "Find a Shelter",
    description: "Shelters and nearby facilities",
    icon: House,
    color: "green",
    prompt: "How can I find the nearest disaster shelter?",
  },
  {
    title: "Emergency Contacts",
    description: "Important emergency helplines",
    icon: Phone,
    color: "red",
    prompt: "What emergency helplines should I know in India?",
  },
  {
    title: "Latest News",
    description: "Disaster updates and official information",
    icon: FileText,
    color: "purple",
    prompt: "How can I find the latest official disaster updates?",
  },
];

const suggestions = [
  {
    label: "Current weather",
    icon: CloudSun,
    prompt: "What is the current weather in my area?",
  },
  {
    label: "Flood forecast",
    icon: Waves,
    prompt: "Explain the flood forecast for my area.",
  },
  {
    label: "Disaster preparedness",
    icon: ShieldCheck,
    prompt: "How should I prepare for a natural disaster?",
  },
  {
    label: "Find a shelter",
    icon: House,
    prompt: "How can I find a nearby disaster shelter?",
  },
];

const colorStyles = {
  blue: "bg-blue-500/15 text-blue-300 ring-blue-400/20",
  cyan: "bg-cyan-500/15 text-cyan-300 ring-cyan-400/20",
  green: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/20",
  red: "bg-red-500/15 text-red-300 ring-red-400/20",
  purple: "bg-violet-500/15 text-violet-300 ring-violet-400/20",
};

// ---------------------------------------------------------
// LANGUAGE DETECTION
// ---------------------------------------------------------

function detectLanguage(text) {
  if (!text || typeof text !== "string") return "en";

  const bengaliCount = (text.match(/[\u0980-\u09FF]/g) || []).length;
  const hindiCount = (text.match(/[\u0900-\u097F]/g) || []).length;

  if (bengaliCount > 0 && bengaliCount >= hindiCount) return "bn";
  if (hindiCount > 0) return "hi";

  return "en";
}

function getLanguageName(language) {
  return {
    en: "English",
    hi: "Hindi",
    bn: "Bengali",
  }[language] || "English";
}

// ---------------------------------------------------------
// WEATHER QUESTION DETECTION
// ---------------------------------------------------------

function isWeatherQuestion(text) {
  if (!text || typeof text !== "string") return false;

  const normalized = text.toLowerCase().trim();

  const weatherPattern =
    /\b(weather|forecast|rain|rainfall|precipitation|temperature|humidity|humid|wind speed|wind direction|uv index|heat index|dew point|cloud cover|sunrise|sunset|atmospheric pressure|thunderstorm|monsoon|heatwave|feels like|weather report|hourly forecast|daily forecast)\b/i;

  const hindiPattern =
    /मौसम की जानकारी|मौसम कैसा|मौसम पूर्वानुमान|आज का मौसम|कल का मौसम|बारिश होगी|बारिश की संभावना|वर्षा|तापमान|आर्द्रता|हवा की गति|तूफान|बादल|सूर्योदय|सूर्यास्त|लू/;

  const bengaliPattern =
    /আবহাওয়ার খবর|আবহাওয়া কেমন|আবহাওয়ার পূর্বাভাস|আজকের আবহাওয়া|আগামীকালের আবহাওয়া|বৃষ্টি হবে|বৃষ্টির সম্ভাবনা|বৃষ্টিপাত|তাপমাত্রা|আর্দ্রতা|বাতাসের গতি|ঝড়|মেঘ|সূর্যোদয়|সূর্যাস্ত|তাপপ্রবাহ/;

  const matchesWeather =
    weatherPattern.test(normalized) ||
    hindiPattern.test(text) ||
    bengaliPattern.test(text);

  if (!matchesWeather) return false;

  const generalAdvicePattern =
    /\b(safety precautions?|safety measures|stay safe|protect yourself|emergency preparedness|what to do during|how to stay safe|flood preparedness|rainy season safety|disaster preparedness)\b/i;

  const explicitLiveWeatherPattern =
    /\b(will it rain|is it raining|weather forecast|rain forecast|rainfall forecast|current weather|weather today|weather tomorrow|today's weather|tomorrow's weather|forecast for|chance of rain|weather in my area)\b/i;

  if (generalAdvicePattern.test(normalized)) {
    return explicitLiveWeatherPattern.test(normalized);
  }

  const educationalPattern =
    /\b(explain|define|meaning|what is|what are|how does|how do|difference between|causes of|types of|formation of|history of|study of)\b/i;

  const educationalHindi =
    /क्या है|समझाइए|समझाओ|परिभाषा|कारण क्या हैं|प्रकार बताइए/;

  const educationalBengali =
    /ব্যাখ্যা কর|সংজ্ঞা|কারণ কী|প্রকারভেদ|কেন হয়/;

  if (
    educationalPattern.test(normalized) ||
    educationalHindi.test(text) ||
    educationalBengali.test(text)
  ) {
    const liveWeatherPattern =
      /\b(current|currently|today|tonight|tomorrow|now|this week|next 24 hours|forecast for|weather in my area)\b/i;

    const liveWeatherHindi =
      /বর্তমান|আজকের|আজ|আগামীকাল|এখন|আমার এলাকার/;

    const liveWeatherBengali =
      /বর্তমান|আজকের|আজ|আগামীকাল|এখন|আমার এলাকার/;

    return (
      liveWeatherPattern.test(normalized) ||
      liveWeatherHindi.test(text) ||
      liveWeatherBengali.test(text)
    );
  }

  return true;
}

// ---------------------------------------------------------
// TEXT-TO-SPEECH CHUNKING
// ---------------------------------------------------------

function splitTextForSpeech(text, maxLength = MAX_TTS_CHUNK_LENGTH) {
  const normalized = String(text || "")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) return [];

  const chunks = [];
  let remaining = normalized;

  while (remaining.length > maxLength) {
    const separators = [". ", "! ", "? ", "। ", "; ", ", "];

    let splitAt = -1;

    for (const separator of separators) {
      splitAt = Math.max(
        splitAt,
        remaining.lastIndexOf(separator, maxLength)
      );
    }

    if (splitAt < Math.floor(maxLength * 0.5)) {
      splitAt = remaining.lastIndexOf(" ", maxLength);
    }

    if (splitAt <= 0) splitAt = maxLength;

    const chunk = remaining.slice(0, splitAt).trim();

    if (chunk) chunks.push(chunk);

    remaining = remaining.slice(splitAt).trim();
  }

  if (remaining) chunks.push(remaining);

  return chunks;
}

// ---------------------------------------------------------
// API ERROR HANDLING
// ---------------------------------------------------------

async function getApiError(response) {
  try {
    const data = await response.json();

    if (typeof data.detail === "string") return data.detail;
    if (data.detail?.message) return data.detail.message;
    if (data.detail?.error) return data.detail.error;
    if (data.message) return data.message;
  } catch {
    // Use fallback error.
  }

  return `Request failed with status ${response.status}.`;
}

// ---------------------------------------------------------
// INTERACTIVE VOICE LISTENING ANIMATION
// ---------------------------------------------------------

function VoiceListeningAnimation({ processing = false, lightMode = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`mx-auto mt-3 flex w-full max-w-md items-center justify-center gap-3 rounded-2xl border px-4 py-3 ${
        lightMode
          ? "border-red-100 bg-red-50"
          : "border-red-500/20 bg-red-500/[0.06]"
      }`}
    >
      <div className="relative flex h-11 w-11 shrink-0 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-red-500/15" />
        <span className="absolute inset-1 animate-pulse rounded-full bg-red-500/10" />
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-red-600 text-white shadow-lg shadow-red-950/30">
          {processing ? <Sparkles size={17} /> : <Mic size={18} />}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`text-xs font-semibold ${
            lightMode ? "text-red-700" : "text-red-300"
          }`}
        >
          {processing ? "Understanding your voice..." : "Listening to you..."}
        </p>

        <p
          className={`mt-1 text-[10px] ${
            lightMode ? "text-red-500/80" : "text-red-200/60"
          }`}
        >
          {processing
            ? "Preparing your direct answer"
            : "Speak naturally. Press the microphone to finish."}
        </p>
      </div>

      <div
        className="flex h-9 shrink-0 items-center gap-[3px]"
        aria-hidden="true"
      >
        {[12, 21, 29, 17, 25, 13, 23, 16].map((height, index) => (
          <span
            key={index}
            className="w-[3px] rounded-full bg-red-500"
            style={{
              height: `${height}px`,
              animation: `voice-wave 0.85s ease-in-out ${index * 0.09}s infinite alternate`,
              opacity: processing ? 0.55 : 1,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes voice-wave {
          from {
            transform: scaleY(0.35);
            opacity: 0.45;
          }
          to {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .voice-wave {
            animation: none;
          }
        }
      `}</style>
    </div>
  );
}

// ---------------------------------------------------------
// COMPONENT
// ---------------------------------------------------------

function ChatbotPage() {
  const { theme } = useTheme();
  const lightMode = theme === "light";

  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([initialMessage]);

  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceError, setVoiceError] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [mobileQuickActionsOpen, setMobileQuickActionsOpen] =
    useState(false);

  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const audioChunksRef = useRef([]);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);
  const audioRef = useRef(null);

  const speechControllerRef = useRef(null);
  const speechRequestIdRef = useRef(0);
  const recordingActiveRef = useRef(false);

  // -------------------------------------------------------
  // AUTO SCROLL
  // -------------------------------------------------------

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [messages, isLoading]);

  // -------------------------------------------------------
  // CLEANUP
  // -------------------------------------------------------

  useEffect(() => {
    return () => {
      recordingActiveRef.current = false;

      const recorder = mediaRecorderRef.current;

      if (recorder && recorder.state !== "inactive") {
        recorder.onstop = null;

        try {
          recorder.stop();
        } catch {
          // Recorder may already have stopped.
        }
      }

      mediaStreamRef.current?.getTracks().forEach((track) => {
        track.stop();
      });

      speechControllerRef.current?.abort();

      if (audioRef.current) {
        audioRef.current.pause();

        const audioUrl = audioRef.current.src;

        if (audioUrl?.startsWith("blob:")) {
          URL.revokeObjectURL(audioUrl);
        }

        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  // -------------------------------------------------------
  // NEW CONVERSATION
  // -------------------------------------------------------

  function startNewConversation() {
    stopSpeaking();

    if (recordingActiveRef.current) {
      stopVoiceRecording();
    }

    setMessages([
      {
        ...initialMessage,
        id: Date.now(),
      },
    ]);

    setMessage("");
    setVoiceError("");

    inputRef.current?.focus();
  }

  function choosePrompt(prompt) {
    setMessage(prompt);
    setMobileQuickActionsOpen(false);
    inputRef.current?.focus();
  }

  // -------------------------------------------------------
  // STOP SPEECH
  // -------------------------------------------------------

  function stopSpeaking() {
    speechRequestIdRef.current += 1;

    speechControllerRef.current?.abort();
    speechControllerRef.current = null;

    if (audioRef.current) {
      audioRef.current.pause();

      const audioUrl = audioRef.current.src;

      if (audioUrl?.startsWith("blob:")) {
        URL.revokeObjectURL(audioUrl);
      }

      audioRef.current.src = "";
      audioRef.current = null;
    }

    setIsSpeaking(false);
  }

  // -------------------------------------------------------
  // STOP MICROPHONE RECORDING
  // -------------------------------------------------------

  function stopVoiceRecording() {
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state === "recording") {
      recorder.stop();
    }
  }

  // -------------------------------------------------------
  // VOICE INPUT - FASTER WHISPER
  // Transcript stays internal and is never shown in the chat.
  // -------------------------------------------------------

  async function startVoiceInput() {
    if (
      isLoading ||
      recordingActiveRef.current ||
      isListening
    ) {
      return;
    }

    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setVoiceError(
        "Microphone recording is unavailable. Please use Chrome on localhost or HTTPS."
      );
      return;
    }

    let stream;

    try {
      setVoiceError("");
      stopSpeaking();

      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const supportedMimeTypes = [
        "audio/webm;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ];

      const mimeType = supportedMimeTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setVoiceError("Microphone recording failed.");

        stream.getTracks().forEach((track) => track.stop());

        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        recordingActiveRef.current = false;

        setIsRecording(false);
        setIsListening(false);
      };

      recorder.onstop = async () => {
        const recordedMimeType = recorder.mimeType || "audio/webm";

        const audioBlob = new Blob(audioChunksRef.current, {
          type: recordedMimeType,
        });

        recordingActiveRef.current = false;

        setIsRecording(false);
        setIsListening(true);

        try {
          if (!audioBlob.size) {
            throw new Error("No audio was recorded.");
          }

          const formData = new FormData();

          const extension = recordedMimeType.includes("mp4")
            ? "mp4"
            : recordedMimeType.includes("ogg")
              ? "ogg"
              : "webm";

          formData.append(
            "audio",
            audioBlob,
            `recording.${extension}`
          );

          // Backend performs transcription internally.
          formData.append("language", "auto");

          const response = await fetch(
            `${API_URL}/api/voice/transcribe`,
            {
              method: "POST",
              body: formData,
            }
          );

          if (!response.ok) {
            throw new Error(await getApiError(response));
          }

          const data = await response.json();

          const transcript =
            typeof data.text === "string"
              ? data.text.trim()
              : typeof data.transcript === "string"
                ? data.transcript.trim()
                : "";

          if (!transcript) {
            throw new Error(
              "No speech was detected. Please speak clearly and try again."
            );
          }

          // Send the transcript directly to the AI.
          // Do not put it in the input field or display it as a message.
          setVoiceError("");

          await handleSend(null, transcript, true);
        } catch (error) {
          setVoiceError(
            error.message || "Unable to process your voice message."
          );
        } finally {
          stream.getTracks().forEach((track) => track.stop());

          if (mediaStreamRef.current === stream) {
            mediaStreamRef.current = null;
          }

          mediaRecorderRef.current = null;
          setIsRecording(false);
          setIsListening(false);
        }
      };

      recorder.start();

      recordingActiveRef.current = true;

      setIsRecording(true);
      setIsListening(false);
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());

      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
      recordingActiveRef.current = false;

      setIsRecording(false);
      setIsListening(false);

      setVoiceError(
        error.name === "NotAllowedError"
          ? "Microphone permission was denied. Please allow microphone access."
          : error.name === "NotFoundError"
            ? "No microphone was found on your device."
            : error.message || "Unable to access the microphone."
      );
    }
  }

  // -------------------------------------------------------
  // PLAY AUDIO
  // -------------------------------------------------------

  function playAudioBlob(audioBlob, requestId) {
    return new Promise((resolve, reject) => {
      if (requestId !== speechRequestIdRef.current) {
        resolve();
        return;
      }

      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);

      audio.preload = "auto";
      audioRef.current = audio;

      let completed = false;

      const cleanup = () => {
        if (completed) return;
        completed = true;

        audio.onended = null;
        audio.onerror = null;
        audio.onabort = null;

        URL.revokeObjectURL(audioUrl);

        if (audioRef.current === audio) {
          audioRef.current = null;
        }
      };

      audio.onended = () => {
        cleanup();
        resolve();
      };

      audio.onerror = () => {
        cleanup();
        reject(new Error("Could not play the generated voice."));
      };

      audio.onabort = () => {
        cleanup();
        resolve();
      };

      audio.play().catch((error) => {
        cleanup();
        reject(error);
      });
    });
  }

  // -------------------------------------------------------
  // VOICE OUTPUT - EDGE TTS
  // -------------------------------------------------------

  async function speakResponse(text) {
    if (!voiceEnabled || !text?.trim()) return;

    stopSpeaking();

    const requestId = speechRequestIdRef.current;
    const controller = new AbortController();

    speechControllerRef.current = controller;

    setVoiceError("");
    setIsSpeaking(true);

    try {
      const language = detectLanguage(text);
      const chunks = splitTextForSpeech(text);

      for (const chunk of chunks) {
        if (requestId !== speechRequestIdRef.current) return;

        const response = await fetch(`${API_URL}/api/voice/speak`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: controller.signal,
          body: JSON.stringify({
            text: chunk,
            language,
            gender: "female",
          }),
        });

        if (!response.ok) {
          throw new Error(await getApiError(response));
        }

        const audioBlob = await response.blob();

        if (requestId !== speechRequestIdRef.current) return;

        if (!audioBlob.size) {
          throw new Error("The voice service returned empty audio.");
        }

        if (
          audioBlob.type &&
          !audioBlob.type.includes("audio") &&
          !audioBlob.type.includes("octet-stream")
        ) {
          throw new Error("The voice service returned an invalid audio format.");
        }

        await playAudioBlob(audioBlob, requestId);
      }
    } catch (error) {
      if (error.name === "AbortError") return;

      console.error("Text-to-speech error:", error);

      if (requestId === speechRequestIdRef.current) {
        setVoiceError(
          error.name === "NotAllowedError"
            ? "Your browser blocked audio playback. Try enabling voice output again."
            : error.message || "Voice output is temporarily unavailable."
        );
      }
    } finally {
      if (requestId === speechRequestIdRef.current) {
        setIsSpeaking(false);
      }

      if (speechControllerRef.current === controller) {
        speechControllerRef.current = null;
      }
    }
  }

  // -------------------------------------------------------
  // TOGGLE VOICE OUTPUT
  // -------------------------------------------------------

  function toggleVoice() {
    if (voiceEnabled) {
      stopSpeaking();
      setVoiceEnabled(false);
      setVoiceError("");
    } else {
      setVoiceEnabled(true);
      setVoiceError("");
    }
  }

  // -------------------------------------------------------
  // BROWSER LOCATION PERMISSION
  // -------------------------------------------------------

  async function getWeatherCoordinates() {
    if (!navigator.geolocation) {
      throw new Error(
        "Your browser does not support location services. Please use the Weather page or specify a city."
      );
    }

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 300000,
          }
        );
      });

      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      if (
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude)
      ) {
        throw new Error("The browser returned invalid coordinates.");
      }

      return {
        latitude,
        longitude,
      };
    } catch (error) {
      if (error instanceof Error && !("code" in error)) {
        throw error;
      }

      switch (error.code) {
        case 1:
          throw new Error(
            "Location access was denied. Click the location icon beside your browser's address bar, allow location access, and try again."
          );

        case 2:
          throw new Error(
            "Your location is unavailable. Please enable your device location services."
          );

        case 3:
          throw new Error(
            "Location request timed out. Please try again."
          );

        default:
          throw new Error(
            "Unable to access your location. Please try again."
          );
      }
    }
  }

  // -------------------------------------------------------
  // OPTIONAL MANUAL LOCATION PERMISSION REQUEST
  // -------------------------------------------------------

  async function requestLocationPermission() {
    try {
      setVoiceError("Requesting browser location permission...");

      const coordinates = await getWeatherCoordinates();

      setVoiceError("Location access granted successfully.");

      return coordinates;
    } catch (error) {
      setVoiceError(error.message);
      return null;
    }
  }

  // -------------------------------------------------------
  // SEND MESSAGE TO GEMMA
  // Supports both typed messages and hidden voice messages.
  // -------------------------------------------------------

  async function handleSend(
    event,
    voiceTranscript = null,
    hideUserMessage = false
  ) {
    event?.preventDefault();

    const trimmedMessage = (
      typeof voiceTranscript === "string"
        ? voiceTranscript
        : message
    ).trim();

    if (!trimmedMessage || isLoading) return;

    const language = detectLanguage(trimmedMessage);
    const responseLanguage = getLanguageName(language);

    const conversationHistory = messages
      .filter(
        (item) =>
          (item.role === "user" || item.role === "assistant") &&
          typeof item.content === "string" &&
          item.content.trim()
      )
      .slice(-MAX_CONVERSATION_MESSAGES)
      .map(({ role, content }) => ({
        role,
        content,
      }));

    // Voice transcripts remain in conversation context but are hidden
    // from the visible chat history.
    setMessages((current) => [
      ...current,
      {
        id: Date.now(),
        role: "user",
        content: trimmedMessage,
        hidden: hideUserMessage,
      },
    ]);

    if (!hideUserMessage) {
      setMessage("");
    }

    setIsLoading(true);
    setVoiceError("");

    try {
      const weatherQuestion = isWeatherQuestion(trimmedMessage);

      let weatherCoordinates = {};

      if (weatherQuestion) {
        setVoiceError(
          language === "bn"
            ? "আপনার এলাকার আবহাওয়ার জন্য ব্রাউজারে অবস্থানের অনুমতি দিন..."
            : language === "hi"
              ? "आपके क्षेत्र का मौसम जानने के लिए ब्राउज़र में स्थान की अनुमति दें..."
              : "Requesting browser location permission for your local weather..."
        );

        weatherCoordinates = await getWeatherCoordinates();

        setVoiceError(
          language === "bn"
            ? "অবস্থান পাওয়া গেছে। আবহাওয়ার তথ্য আনা হচ্ছে..."
            : language === "hi"
              ? "स्थान प्राप्त हो गया है। मौसम की जानकारी प्राप्त की जा रही है..."
              : "Location permission granted. Fetching weather information..."
        );
      }

      const response = await fetch(`${API_URL}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: trimmedMessage,
          conversation: conversationHistory,
          response_language: responseLanguage,
          ...weatherCoordinates,
        }),
      });

      if (!response.ok) {
        throw new Error(await getApiError(response));
      }

      const data = await response.json();

      if (
        typeof data.response !== "string" ||
        !data.response.trim()
      ) {
        throw new Error("The AI returned an empty response.");
      }

      const assistantReply = data.response.trim();

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: assistantReply,
        },
      ]);

      setVoiceError("");

      if (voiceEnabled) {
        speakResponse(assistantReply);
      }
    } catch (error) {
      const errorMessage =
        error.message || "Please try again.";

      setMessages((current) => [
        ...current,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: `Sorry, I couldn't complete your request. ${errorMessage}`,
        },
      ]);

      console.error("Chat request error:", error);
    } finally {
      setIsLoading(false);
    }
  }

  // -------------------------------------------------------
  // THEME STYLES
  // -------------------------------------------------------

  const page = lightMode
    ? "bg-slate-100 text-slate-900"
    : "bg-[#080e14] text-slate-100";

  const panel = lightMode
    ? "border-slate-200 bg-white"
    : "border-white/[0.08] bg-[#0b121a]";

  const muted = lightMode
    ? "text-slate-500"
    : "text-slate-400";

  const inputSurface = lightMode
    ? "border-slate-200 bg-slate-50"
    : "border-white/10 bg-[#101923]";

  // -------------------------------------------------------
  // UI
  // -------------------------------------------------------

  return (
    <>
      <TopNavigation />

      <div
        className={`flex h-[calc(100dvh-72px)] min-h-0 w-full overflow-hidden ${page}`}
      >
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* CHATBOT HEADER */}
          <header
            className={`flex h-[60px] shrink-0 items-center gap-3 border-b px-4 sm:px-6 ${
              lightMode
                ? "border-slate-200 bg-white"
                : "border-white/[0.08] bg-[#0a1118]"
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400 ring-1 ring-red-500/20">
              <Bot size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold sm:text-base">
                Sankat-Mitra Assistant
              </h2>

              <p className={`mt-0.5 flex items-center gap-1.5 text-xs ${muted}`}>
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                AI disaster assistance
              </p>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setMobileQuickActionsOpen((current) => !current)
                }
                aria-expanded={mobileQuickActionsOpen}
                aria-controls="mobile-quick-actions"
                title="Quick actions"
                aria-label="Open quick actions"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition xl:hidden ${
                  mobileQuickActionsOpen
                    ? "border-red-500/40 bg-red-500/15 text-red-400"
                    : lightMode
                      ? "border-slate-200 text-slate-500 hover:bg-slate-100"
                      : "border-white/10 text-slate-400 hover:bg-white/5"
                }`}
              >
                <Sparkles size={17} />
              </button>

              <button
                type="button"
                onClick={toggleVoice}
                title={
                  voiceEnabled
                    ? "Disable automatic voice output"
                    : "Enable automatic voice output"
                }
                aria-label={
                  voiceEnabled
                    ? "Disable voice output"
                    : "Enable voice output"
                }
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                  voiceEnabled
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                    : lightMode
                      ? "border-slate-200 text-slate-500 hover:bg-slate-100"
                      : "border-white/10 text-slate-400 hover:bg-white/5"
                }`}
              >
                {voiceEnabled ? (
                  <Volume2 size={17} />
                ) : (
                  <VolumeX size={17} />
                )}
              </button>

              {isSpeaking && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  title="Stop speaking"
                  aria-label="Stop speaking"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 transition hover:bg-red-500/20"
                >
                  <VolumeX size={17} />
                </button>
              )}

              <span
                className={`hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs sm:flex ${
                  lightMode
                    ? "border-slate-200 bg-slate-50 text-slate-500"
                    : "border-white/10 bg-white/[0.03] text-slate-400"
                }`}
              >
                <Activity size={13} />
                Assistant
              </span>
            </div>
          </header>

          {/* CONVERSATION AND RIGHT ACTIONS */}
          <div className="flex min-h-0 flex-1 gap-3 overflow-hidden p-3 sm:gap-4 sm:p-5">
            {/* CONVERSATION PANEL */}
            <section
              className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border ${panel}`}
            >
              <div
                className={`flex shrink-0 items-center gap-3 border-b px-4 py-3 sm:px-6 sm:py-4 ${
                  lightMode
                    ? "border-slate-200"
                    : "border-white/[0.07]"
                }`}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-red-800 text-white shadow-lg shadow-red-950/30 sm:h-12 sm:w-12">
                  <Bot size={24} />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold sm:text-base">
                    Your disaster assistant
                  </h3>

                  <p className={`mt-1 text-xs leading-5 ${muted}`}>
                    Ask questions, understand risks and prepare safely.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={startNewConversation}
                  title="Start a new conversation"
                  className={`hidden shrink-0 rounded-lg border px-3 py-2 text-xs font-semibold transition sm:block ${
                    lightMode
                      ? "border-slate-200 text-slate-600 hover:bg-slate-50"
                      : "border-white/10 text-slate-300 hover:bg-white/[0.05]"
                  }`}
                >
                  + New chat
                </button>
              </div>

              {/* MESSAGE HISTORY */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <div className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 sm:px-6 sm:py-7">
                  {messages
                    .filter((item) => !item.hidden)
                    .map((item) => {
                      const isUser = item.role === "user";

                      return (
                        <div
                          key={item.id}
                          className={`flex items-start gap-3 ${
                            isUser ? "justify-end" : "justify-start"
                          }`}
                        >
                          {!isUser && (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400 ring-1 ring-red-500/20">
                              <Bot size={19} />
                            </div>
                          )}

                          <div
                            className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-7 sm:max-w-[80%] ${
                              isUser
                                ? "rounded-br-md bg-red-600 text-white shadow-lg shadow-red-950/20"
                                : lightMode
                                  ? "rounded-bl-md bg-slate-100 text-slate-700"
                                  : "rounded-bl-md border border-white/[0.06] bg-[#131d28] text-slate-200"
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">
                              {item.content}
                            </p>
                          </div>

                          {isUser && (
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-500/15 text-slate-400 ring-1 ring-slate-500/20">
                              <User size={18} />
                            </div>
                          )}
                        </div>
                      );
                    })}

                  {isLoading && (
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                        <Bot size={19} />
                      </div>

                      <div
                        className={`flex items-center gap-2 rounded-2xl rounded-bl-md border px-4 py-4 ${
                          lightMode
                            ? "border-slate-200 bg-slate-100"
                            : "border-white/[0.06] bg-[#131d28]"
                        }`}
                      >
                        <span className="h-2 w-2 animate-bounce rounded-full bg-red-400" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-red-400 [animation-delay:150ms]" />
                        <span className="h-2 w-2 animate-bounce rounded-full bg-red-400 [animation-delay:300ms]" />

                        <span className={`ml-1 text-xs ${muted}`}>
                          Thinking...
                        </span>
                      </div>
                    </div>
                  )}

                  <div ref={bottomRef} />
                </div>
              </div>

              {/* INPUT AND SUGGESTIONS */}
              <div
                className={`shrink-0 border-t px-3 pb-3 pt-4 sm:px-5 sm:pb-4 ${
                  lightMode
                    ? "border-slate-200 bg-white"
                    : "border-white/[0.07] bg-[#0a1118]"
                }`}
              >
                <div className="mx-auto w-full max-w-6xl">
                  <div className="mb-3 flex items-center gap-2">
                    <Sparkles size={15} className="text-amber-400" />

                    <span className={`text-xs font-semibold ${muted}`}>
                      Quick suggestions
                    </span>
                  </div>

                  <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
                    {suggestions.map(({ label, icon: Icon, prompt }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => choosePrompt(prompt)}
                        className={`flex shrink-0 items-center gap-2 rounded-full border px-3 py-2 text-xs transition ${
                          lightMode
                            ? "border-slate-200 bg-slate-50 text-slate-600 hover:border-red-200 hover:text-red-600"
                            : "border-white/10 bg-white/[0.03] text-slate-300 hover:border-red-500/40 hover:bg-red-500/[0.07] hover:text-red-300"
                        }`}
                      >
                        <Icon size={14} />
                        {label}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleSend}
                    className={`flex items-end gap-2 rounded-2xl border p-2 transition focus-within:border-red-500/60 focus-within:ring-2 focus-within:ring-red-500/10 ${inputSurface}`}
                  >
                    <textarea
                      ref={inputRef}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.shiftKey &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          event.currentTarget.form?.requestSubmit();
                        }
                      }}
                      placeholder="Ask Sankat-Mitra anything..."
                      rows={1}
                      aria-label="Message the Sankat-Mitra assistant"
                      disabled={isLoading || isListening}
                      className={`h-11 min-h-11 max-h-11 flex-1 resize-none overflow-y-auto bg-transparent px-3 py-3 text-sm outline-none placeholder:text-slate-500 disabled:opacity-50 ${
                        lightMode ? "text-slate-900" : "text-slate-100"
                      }`}
                    />

                    {/* MICROPHONE */}
                    <button
                      type="button"
                      onClick={
                        isRecording
                          ? stopVoiceRecording
                          : startVoiceInput
                      }
                      disabled={isLoading || isListening}
                      title={
                        isRecording
                          ? "Stop recording"
                          : "Speak your question"
                      }
                      aria-label={
                        isRecording
                          ? "Stop voice recording"
                          : "Start voice recording"
                      }
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-40 ${
                        isRecording
                          ? "animate-pulse bg-red-600 text-white ring-4 ring-red-500/20"
                          : lightMode
                            ? "border border-slate-200 text-slate-600 hover:bg-slate-100"
                            : "border border-white/10 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <Mic size={18} />
                    </button>

                    {/* SEND */}
                    <button
                      type="submit"
                      disabled={!message.trim() || isLoading || isListening}
                      aria-label="Send message"
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-lg shadow-red-950/30 transition hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send size={18} />
                    </button>
                  </form>

                  {/* VOICE LISTENING / PROCESSING ANIMATION */}
                  {(isRecording || isListening) && (
                    <VoiceListeningAnimation
                      processing={isListening}
                      lightMode={lightMode}
                    />
                  )}

                  {voiceError && (
                    <p
                      role="alert"
                      className="mt-2 text-center text-xs text-red-400"
                    >
                      {voiceError}
                    </p>
                  )}

                  <p className={`mt-2 text-center text-[10px] leading-4 ${muted}`}>
                    AI responses may be inaccurate. Always follow official emergency guidance.
                  </p>
                </div>
              </div>
            </section>

            {/* RIGHT-SIDE QUICK ACTIONS - DESKTOP */}
            <aside
              className={`hidden w-64 shrink-0 flex-col gap-4 overflow-y-auto xl:flex ${
                lightMode ? "text-slate-900" : "text-slate-100"
              }`}
            >
              <div className={`shrink-0 rounded-2xl border p-3 sm:p-4 ${panel}`}>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                    <Sparkles size={20} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold">Quick actions</h3>

                    <p className={`mt-1 text-xs ${muted}`}>
                      How can I help you?
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {quickActions.map(
                    ({ title, description, icon: Icon, color, prompt }) => (
                      <button
                        key={title}
                        type="button"
                        onClick={() => choosePrompt(prompt)}
                        className={`group flex w-full items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                          lightMode
                            ? "border-slate-200 bg-slate-50 hover:border-red-200 hover:bg-red-50/50"
                            : "border-white/[0.07] bg-white/[0.025] hover:border-red-500/30 hover:bg-white/[0.05]"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ${colorStyles[color]}`}
                        >
                          <Icon size={18} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold">{title}</p>

                          <p className={`mt-1 text-[10px] leading-4 ${muted}`}>
                            {description}
                          </p>
                        </div>

                        <ChevronRight
                          size={15}
                          className={`shrink-0 transition group-hover:translate-x-0.5 ${
                            lightMode ? "text-slate-400" : "text-slate-500"
                          }`}
                        />
                      </button>
                    )
                  )}
                </div>
              </div>

              {/* EMERGENCY INFORMATION */}
              <div className="shrink-0 rounded-2xl border border-red-500/25 bg-gradient-to-br from-red-950/60 to-[#160f16] p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                    <ShieldCheck size={22} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">Stay safe</h3>

                    <p className="mt-1 text-xs text-red-200/70">
                      Be ready for emergencies
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-300">
                  In India, call 112 for immediate emergency assistance.
                  Follow instructions from official authorities.
                </p>

                <Link
                  to="/contacts"
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 px-3 py-2.5 text-xs font-bold text-white transition hover:bg-red-500"
                >
                  <Phone size={15} />
                  Emergency contacts
                </Link>
              </div>

              {/* RESPONSIBLE ASSISTANCE */}
              <div className={`shrink-0 rounded-2xl border p-4 ${panel}`}>
                <div className="flex items-start gap-3">
                  <div className="rounded-lg bg-emerald-500/10 p-2 text-emerald-400">
                    <CheckCircle2 size={18} />
                  </div>

                  <div>
                    <h3 className="text-xs font-bold">
                      Responsible assistance
                    </h3>

                    <p className={`mt-2 text-xs leading-5 ${muted}`}>
                      Verify critical information with official sources.
                      The assistant does not replace emergency services.
                    </p>
                  </div>
                </div>
              </div>

              <div className={`mt-auto flex shrink-0 items-center gap-2 px-2 py-3 text-xs ${muted}`}>
                <ShieldCheck size={17} className="text-red-400" />
                Together for a safer India
              </div>
            </aside>
          </div>
        </main>
      </div>

      {/* MOBILE QUICK ACTIONS PANEL */}
      {mobileQuickActionsOpen && (
        <div
          id="mobile-quick-actions"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 xl:hidden"
          onClick={() => setMobileQuickActionsOpen(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="mobile-quick-actions-title"
            className={`max-h-[80dvh] w-full max-w-md overflow-y-auto rounded-2xl border p-4 shadow-2xl ${
              lightMode
                ? "border-slate-200 bg-white text-slate-900"
                : "border-white/10 bg-[#0b121a] text-slate-100"
            }`}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/15 text-red-400">
                  <Sparkles size={20} />
                </div>

                <div>
                  <h3
                    id="mobile-quick-actions-title"
                    className="text-sm font-bold"
                  >
                    Quick actions
                  </h3>

                  <p className={`mt-1 text-xs ${muted}`}>
                    How can I help you?
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMobileQuickActionsOpen(false)}
                aria-label="Close quick actions"
                className={`flex h-9 w-9 items-center justify-center rounded-lg border ${
                  lightMode
                    ? "border-slate-200 text-slate-500 hover:bg-slate-100"
                    : "border-white/10 text-slate-400 hover:bg-white/5"
                }`}
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2.5">
              {quickActions.map(
                ({ title, description, icon: Icon, color, prompt }) => (
                  <button
                    key={title}
                    type="button"
                    onClick={() => choosePrompt(prompt)}
                    className={`group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                      lightMode
                        ? "border-slate-200 bg-slate-50 hover:border-red-200 hover:bg-red-50/50"
                        : "border-white/[0.07] bg-white/[0.025] hover:border-red-500/30 hover:bg-white/[0.05]"
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ${colorStyles[color]}`}
                    >
                      <Icon size={19} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold">{title}</p>

                      <p className={`mt-1 text-xs leading-4 ${muted}`}>
                        {description}
                      </p>
                    </div>

                    <ChevronRight
                      size={17}
                      className={`shrink-0 ${
                        lightMode ? "text-slate-400" : "text-slate-500"
                      }`}
                    />
                  </button>
                )
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default ChatbotPage;
