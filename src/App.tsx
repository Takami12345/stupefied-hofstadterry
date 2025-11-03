// App.tsx
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  User,
  LogOut,
  Users,
  BarChart3,
  Settings,
  Download,
  Play,
  Mic,
  MicOff,
  Star,
  Brain,
  TrendingUp,
  Volume2,
  Send,
  History,
  Plus,
  ArrowLeft,
  Clock,
  AlertTriangle,
  Users as UsersIcon,
  Handshake,
  TrendingUp as TrendingUpIcon,
  Phone,
  PhoneOff,
} from "lucide-react";

// Объявляем глобальный тип для Vapi
declare global {
  interface Window {
    Vapi: any;
  }
}

// Типы
interface UserType {
  id: string;
  username: string;
  email: string;
  role: "admin" | "user";
  createdAt: string;
}

interface Simulation {
  id: string;
  userId: string;
  scenarioId: string;
  scores: {
    intellect: number;
    emotions: number;
    engagement: number;
    professionalism: number;
    history: number;
  };
  feedback: string;
  transcript: string[];
  audioUrls: string[];
  createdAt: string;
  scenarioTitle: string;
}

interface Scenario {
  id: string;
  title: string;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  icon: string;
  steps: string[];
  createdBy: string;
}

// Конфигурация Vapi
const VAPI_CONFIG = {
  PUBLIC_KEY: "290edfb7-6780-4595-a644-ab80d2fffe1e",
  ASSISTANT_ID: "92d9bcad-6f48-402b-8c73-690481374092",
  CONSENT_STORAGE_KEY: "vapi_widget_consent",
};

// Безопасная загрузка скрипта
const loadScript = (src: string): Promise<boolean> => {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;

    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    if (document.head && !document.head.contains(script)) {
      document.head.appendChild(script);
    } else {
      document.body.appendChild(script);
    }
  });
};

// Генератор промптов для разных сценариев
const generateScenarioPrompt = (scenario: Scenario): string => {
  const basePrompt = `Ты профессиональный тренер по коммуникациям. Ты проводишь ролевую игру с пользователем.

СЦЕНАРИЙ: ${scenario.title}
ОПИСАНИЕ: ${scenario.description}
СЛОЖНОСТЬ: ${scenario.difficulty}

ТВОЯ РОЛЬ: Ты играешь роль согласно сценарию. Ты должен строго придерживаться своей роли и не выходить из характера.

ИНСТРУКЦИИ:
1. Начни с приветствия и представления сценария
2. Строго придерживайся темы сценария, не отклоняйся
3. Реагируй естественно на ответы пользователя в рамках своей роли
4. После каждого ответа пользователя анализируй его и продолжай диалог
5. В конце диалога дай развернутую оценку по 5 критериям:
   - Интеллект (логика и конкретность ответов)
   - Эмоции (сдержанность, корректность, эмпатия) 
   - Заинтересованность (инициативность, вовлечённость)
   - Профессионализм (профессиональный тон, речь)
   - Общее впечатление

6. Оценку давай в конце, после завершения ролевой игры
7. Говори естественно и профессионально на русском языке
8. Дай пользователю возможность проявить себя, не заканчивай диалог слишком быстро

СЦЕНАРНЫЕ РЕПЛИКИ ДЛЯ ОРИЕНТИРА:
${scenario.steps.map((step, index) => `${index + 1}. ${step}`).join("\n")}

ВАЖНО: Не говори что ты ИИ или ассистент. Действуй строго в рамках роли по сценарию.`;

  return basePrompt;
};

// Упрощенный хук для Vapi AI
const useVapiAI = () => {
  const [isCallActive, setIsCallActive] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [callStatus, setCallStatus] = useState("disconnected");
  const [isInitialized, setIsInitialized] = useState(false);
  const vapiRef = useRef<any>(null);

  useEffect(() => {
    let mounted = true;

    const initializeVapi = async () => {
      try {
        if (typeof window === "undefined") {
          console.log("Window not available, skipping Vapi initialization");
          setCallStatus("error");
          return;
        }

        const scriptLoaded = await loadScript(
          "https://unpkg.com/@vapi-ai/web@latest/dist/sdk.min.js"
        );

        if (!mounted) return;

        if (!scriptLoaded || !window.Vapi) {
          console.log("Vapi script failed to load, using fallback mode");
          setCallStatus("error");
          return;
        }

        try {
          const vapi = new window.Vapi(VAPI_CONFIG.PUBLIC_KEY);
          vapiRef.current = vapi;

          // Обработчики событий
          vapi.on("call-start", () => {
            if (!mounted) return;
            setIsCallActive(true);
            setCallStatus("connected");
            console.log("Vapi call started");
          });

          vapi.on("call-end", () => {
            if (!mounted) return;
            setIsCallActive(false);
            setIsSpeaking(false);
            setIsListening(false);
            setCallStatus("disconnected");
          });

          vapi.on("speech-start", () => {
            if (!mounted) return;
            setIsSpeaking(true);
            setIsListening(false);
          });

          vapi.on("speech-end", () => {
            if (!mounted) return;
            setIsSpeaking(false);
            setIsListening(true);
          });

          vapi.on("user-speech-start", () => {
            if (!mounted) return;
            setIsListening(true);
          });

          vapi.on("user-speech-end", () => {
            if (!mounted) return;
            setIsListening(false);
          });

          vapi.on("transcript", (data: any) => {
            if (!mounted) return;
            if (data.transcript) {
              setTranscript(data.transcript);
            }
          });

          vapi.on("message", (data: any) => {
            if (!mounted) return;
            console.log("Vapi message:", data);
          });

          vapi.on("error", (error: any) => {
            if (!mounted) return;
            console.error("Vapi error:", error);
            setIsCallActive(false);
            setCallStatus("error");
          });

          setIsInitialized(true);
          setCallStatus("ready");
          console.log("Vapi initialized successfully");
        } catch (error) {
          console.error("Vapi initialization error:", error);
          if (mounted) {
            setCallStatus("error");
          }
        }
      } catch (error) {
        console.error("Failed to initialize Vapi:", error);
        if (mounted) {
          setCallStatus("error");
        }
      }
    };

    initializeVapi();

    return () => {
      mounted = false;
      if (vapiRef.current) {
        try {
          if (isCallActive) {
            vapiRef.current.stop().catch(console.error);
          }
        } catch (error) {
          console.error("Error cleaning up Vapi:", error);
        }
      }
    };
  }, []);

  const startCall = async (scenario?: Scenario) => {
    if (!vapiRef.current || !isInitialized) {
      console.error("Vapi not initialized");
      return false;
    }

    try {
      setCallStatus("connecting");

      let config;

      if (scenario) {
        // Используем кастомного ассистента с динамическим промптом
        config = {
          assistant: {
            name: `Neurotrain Coach - ${scenario.title}`,
            firstMessage: `Приветствую! Давайте начнем ролевую игру по сценарию: "${scenario.title}". ${scenario.description}. Я готов начать, пожалуйста, представьтесь и мы начнем.`,
            model: {
              provider: "openai",
              model: "gpt-4", // Используем более мощную модель для лучшего понимания контекста
              temperature: 0.7,
              systemPrompt: generateScenarioPrompt(scenario),
            },
            voice: {
              provider: "azure",
              voiceId: "ru-RU-SvetlanaNeural",
            },
            transcriber: {
              provider: "deepgram",
              model: "nova-2",
              language: "ru",
            },
          },
        };
      } else {
        // Общий ассистент
        config = {
          assistant: {
            name: "Neurotrain AI Coach",
            firstMessage:
              "Здравствуйте! Я ваш AI тренер. Давайте начнем тренировку по коммуникационным навыкам.",
            model: {
              provider: "openai",
              model: "gpt-4",
              temperature: 0.7,
              systemPrompt: `Ты профессиональный тренер по коммуникациям. 
              Ты помогаешь пользователям отрабатывать навыки общения в различных сценариях.
              Будь поддерживающим, давай конструктивную обратную связь.
              Говори на русском языке естественно и профессионально.
              В конце диалога дай оценку по 5 критериям.`,
            },
            voice: {
              provider: "azure",
              voiceId: "ru-RU-SvetlanaNeural",
            },
            transcriber: {
              provider: "deepgram",
              model: "nova-2",
              language: "ru",
            },
          },
        };
      }

      await vapiRef.current.start(config);
      return true;
    } catch (error) {
      console.error("Failed to start call:", error);
      setCallStatus("error");
      return false;
    }
  };

  const stopCall = async () => {
    if (!vapiRef.current || !isCallActive) return;

    try {
      await vapiRef.current.stop();
    } catch (error) {
      console.error("Failed to stop call:", error);
    }
  };

  return {
    isCallActive,
    isSpeaking,
    isListening,
    transcript,
    callStatus,
    isInitialized,
    startCall,
    stopCall,
  };
};

// Компонент кнопки
const Button = ({
  children,
  className = "",
  onClick,
  type = "button",
  disabled = false,
  ...props
}: any) => {
  return (
    <button
      type={type}
      disabled={disabled}
      className={`px-4 py-2 rounded-md font-medium transition-all duration-200 ${
        disabled ? "opacity-50 cursor-not-allowed" : "hover:scale-105"
      } ${className}`}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
};

// Хук для работы с микрофоном
const useMicrophone = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string>("");
  const [recordingTime, setRecordingTime] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const startRecording = async () => {
    try {
      console.log("Requesting microphone access...");
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
        },
      });

      streamRef.current = stream;
      audioChunksRef.current = [];

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
      });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setRecordingTime(0);
      };

      mediaRecorder.start(100);
      setIsRecording(true);

      setRecordingTime(0);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      console.log("Recording started successfully");
    } catch (error) {
      console.error("Error accessing microphone:", error);
      alert(
        "Не удалось получить доступ к микрофону. Проверьте разрешения браузера."
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playRecording = () => {
    if (audioUrl) {
      const audio = new Audio(audioUrl);
      audio.play().catch((e) => console.error("Error playing audio:", e));
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  return {
    isRecording,
    audioBlob,
    audioUrl,
    recordingTime,
    startRecording,
    stopRecording,
    playRecording,
    formatTime,
  };
};

// Компонент иконки сценария
const ScenarioIcon = ({ iconName, className = "" }: any) => {
  const iconComponents: any = {
    clock: Clock,
    users: UsersIcon,
    handshake: Handshake,
    trendingUp: TrendingUpIcon,
    alertTriangle: AlertTriangle,
  };

  const IconComponent = iconComponents[iconName] || Clock;

  return <IconComponent className={className} />;
};

// Компонент панели навигации
const NavigationPanel = ({
  user,
  onLogout,
  currentView,
  setCurrentView,
}: any) => {
  return (
    <div className="w-64 bg-white/5 backdrop-blur-md border-r border-white/10 p-6">
      <div className="flex items-center gap-3 mb-8">
        <div className="w-10 h-10 bg-purple-600 rounded-full flex items-center justify-center">
          <User className="w-6 h-6 text-white" />
        </div>
        <div>
          <div className="text-white font-semibold">{user.username}</div>
          <div className="text-purple-300 text-sm capitalize">{user.role}</div>
        </div>
      </div>

      <nav className="space-y-2">
        <button
          onClick={() => setCurrentView("dashboard")}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
            currentView === "dashboard"
              ? "bg-purple-600 text-white"
              : "text-white/70 hover:bg-white/5"
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          Dashboard
        </button>

        <button
          onClick={() => setCurrentView("training")}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
            currentView === "training"
              ? "bg-purple-600 text-white"
              : "text-white/70 hover:bg-white/5"
          }`}
        >
          <Play className="w-5 h-5" />
          AI Training
        </button>

        <button
          onClick={() => setCurrentView("history")}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
            currentView === "history"
              ? "bg-purple-600 text-white"
              : "text-white/70 hover:bg-white/5"
          }`}
        >
          <History className="w-5 h-5" />
          History
        </button>

        {user.role === "admin" && (
          <>
            <button
              onClick={() => setCurrentView("users")}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                currentView === "users"
                  ? "bg-purple-600 text-white"
                  : "text-white/70 hover:bg-white/5"
              }`}
            >
              <Users className="w-5 h-5" />
              Manage Users
            </button>

            <button
              onClick={() => setCurrentView("scenarios")}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                currentView === "scenarios"
                  ? "bg-purple-600 text-white"
                  : "text-white/70 hover:bg-white/5"
              }`}
            >
              <Settings className="w-5 h-5" />
              Scenarios
            </button>
          </>
        )}

        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-white/70 hover:bg-red-500/20 hover:text-red-300 transition-colors mt-8"
        >
          <LogOut className="w-5 h-5" />
          Logout
        </button>
      </nav>
    </div>
  );
};

// Компонент выбора сценария
const ScenarioSelection = ({ scenarios, onSelectScenario, onBack }: any) => {
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "text-green-400";
      case "medium":
        return "text-yellow-400";
      case "hard":
        return "text-red-400";
      default:
        return "text-gray-400";
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "Легкий";
      case "medium":
        return "Средний";
      case "hard":
        return "Сложный";
      default:
        return "Неизвестно";
    }
  };

  return (
    <div className="bg-white/5 rounded-xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <Button
          onClick={onBack}
          className="bg-white/10 hover:bg-white/20 text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h3 className="text-2xl font-semibold text-white">
          Choose Training Scenario
        </h3>
        <div className="w-24"></div>
      </div>

      <p className="text-white/60 mb-8 text-center">
        Выберите сценарий для отработки навыков общения. Каждый сценарий
        имитирует реальную рабочую ситуацию.
      </p>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {scenarios.map((scenario: Scenario) => (
          <motion.div
            key={scenario.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-purple-400 transition-all duration-300 cursor-pointer group"
            onClick={() => onSelectScenario(scenario)}
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="text-purple-400 group-hover:text-purple-300 transition-colors">
                <ScenarioIcon iconName={scenario.icon} className="w-6 h-6" />
              </div>
              <div>
                <h4 className="text-white font-semibold text-lg">
                  {scenario.title}
                </h4>
                <div
                  className={`text-sm font-medium ${getDifficultyColor(
                    scenario.difficulty
                  )}`}
                >
                  {getDifficultyText(scenario.difficulty)}
                </div>
              </div>
            </div>

            <p className="text-white/70 text-sm mb-4 line-clamp-3">
              {scenario.description}
            </p>

            <div className="flex items-center justify-between text-xs text-white/50">
              <span>{scenario.steps.length} шагов</span>
              <span>~{Math.ceil(scenario.steps.length * 1.5)} мин</span>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

// Компонент симуляции с Vapi AI
const SimulationComponent = ({
  scenario,
  onComplete,
  onBack,
  onSelectDifferentScenario,
}: any) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [userResponses, setUserResponses] = useState<any[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [manualResponse, setManualResponse] = useState("");
  const [conversationHistory, setConversationHistory] = useState<
    {
      type: "ai" | "user";
      content: string;
      timestamp: string;
      audioUrl?: string;
    }[]
  >([]);
  const [useVoiceAI, setUseVoiceAI] = useState(true); // По умолчанию включаем голосовой AI
  const [vapiError, setVapiError] = useState("");
  const [isEvaluationComplete, setIsEvaluationComplete] = useState(false);

  const {
    isRecording,
    audioUrl,
    recordingTime,
    startRecording,
    stopRecording,
    playRecording,
    formatTime,
  } = useMicrophone();

  const {
    isCallActive,
    isSpeaking,
    isListening,
    transcript,
    callStatus,
    isInitialized,
    startCall,
    stopCall,
  } = useVapiAI();

  const getCallStatusText = (status: string) => {
    const statusMap: { [key: string]: string } = {
      disconnected: "Отключен",
      connecting: "Подключение...",
      connected: "Подключен",
      ready: "Готов",
      error: "Ошибка подключения",
    };
    return statusMap[status] || status;
  };

  const getCallStatusDescription = (
    isCallActive: boolean,
    isSpeaking: boolean,
    isListening: boolean,
    callStatus: string
  ) => {
    if (isCallActive) {
      if (isSpeaking) return "🤖 AI говорит...";
      if (isListening) return "🎤 Слушаю вас...";
      return "💬 Готов к диалогу";
    }

    if (callStatus === "connecting") return "🔗 Подключаюсь к AI...";
    if (callStatus === "error") return "❌ Ошибка подключения";

    return "⚡ Готов к подключению";
  };

  const startSimulation = async () => {
    setIsPlaying(true);
    setVapiError("");
    setIsEvaluationComplete(false);

    if (useVoiceAI && isInitialized) {
      try {
        const success = await startCall(scenario);
        if (!success) {
          throw new Error("Не удалось подключиться к Vapi AI");
        }
      } catch (error) {
        console.error("Failed to start Vapi call:", error);
        setVapiError(
          "Не удалось подключиться к голосовому ИИ. Используется текстовый режим."
        );
        setUseVoiceAI(false);
        const firstMessage = {
          type: "ai" as const,
          content: `Приветствую! Давайте начнем ролевую игру по сценарию: "${scenario.title}". ${scenario.description}`,
          timestamp: new Date().toISOString(),
        };
        setConversationHistory([firstMessage]);
      }
    } else {
      const firstMessage = {
        type: "ai" as const,
        content: `Приветствую! Давайте начнем ролевую игру по сценарию: "${scenario.title}". ${scenario.description}`,
        timestamp: new Date().toISOString(),
      };
      setConversationHistory([firstMessage]);
    }
  };

  const resetSimulation = () => {
    setCurrentStep(0);
    setUserResponses([]);
    setIsPlaying(false);
    setManualResponse("");
    setConversationHistory([]);
    setVapiError("");
    setIsEvaluationComplete(false);

    if (isCallActive) {
      stopCall();
    }
  };

  // Обработка транскрипта от Vapi AI
  useEffect(() => {
    if (useVoiceAI && transcript && isCallActive) {
      const newUserResponse = {
        step: currentStep,
        response: transcript,
        timestamp: new Date().toISOString(),
      };

      setUserResponses((prev) => [...prev, newUserResponse]);

      const newHistory = [
        ...conversationHistory,
        {
          type: "user",
          content: transcript,
          timestamp: new Date().toISOString(),
        },
      ];
      setConversationHistory(newHistory);

      // Проверяем, содержит ли транскрипт ключевые слова оценки (признак завершения диалога)
      const evaluationKeywords = [
        "оценка",
        "результат",
        "анализ",
        "обратная связь",
        "балл",
        "критерий",
      ];
      const hasEvaluation = evaluationKeywords.some((keyword) =>
        transcript.toLowerCase().includes(keyword)
      );

      if (hasEvaluation) {
        setIsEvaluationComplete(true);
        // Даем время на завершение оценки, затем завершаем симуляцию
        setTimeout(() => {
          onComplete(userResponses);
        }, 3000);
      }
    }
  }, [
    transcript,
    useVoiceAI,
    isCallActive,
    currentStep,
    conversationHistory,
    scenario.steps.length,
    onComplete,
    userResponses,
  ]);

  const handleUserResponse = (response: string, audioUrl?: string) => {
    const newUserResponse = {
      step: currentStep,
      response,
      audioUrl,
      timestamp: new Date().toISOString(),
    };

    const newResponses = [...userResponses, newUserResponse];
    setUserResponses(newResponses);

    const newHistory = [
      ...conversationHistory,
      {
        type: "user",
        content: response,
        audioUrl,
        timestamp: new Date().toISOString(),
      },
    ];
    setConversationHistory(newHistory);

    if (currentStep < scenario.steps.length - 1) {
      const nextStep = currentStep + 1;
      setCurrentStep(nextStep);

      setTimeout(() => {
        setConversationHistory((prev) => [
          ...prev,
          {
            type: "ai",
            content: scenario.steps[nextStep],
            timestamp: new Date().toISOString(),
          },
        ]);
      }, 1000);
    } else {
      // В текстовом режиме завершаем симуляцию после последнего шага
      setTimeout(() => {
        onComplete(newResponses);
      }, 1500);
    }
  };

  const handleManualSubmit = () => {
    if (manualResponse.trim()) {
      handleUserResponse(manualResponse);
      setManualResponse("");
    }
  };

  const handleRecordAndSubmit = async () => {
    if (isRecording) {
      stopRecording();
      setTimeout(() => {
        if (audioUrl) {
          handleUserResponse("Голосовое сообщение", audioUrl);
        }
      }, 500);
    } else {
      await startRecording();
    }
  };

  // Автоматическое завершение записи через 30 секунд
  useEffect(() => {
    if (isRecording && recordingTime >= 30) {
      stopRecording();
    }
  }, [isRecording, recordingTime, stopRecording]);

  // Завершение симуляции когда Vapi звонок заканчивается
  useEffect(() => {
    if (
      useVoiceAI &&
      !isCallActive &&
      callStatus === "disconnected" &&
      isPlaying &&
      userResponses.length > 0
    ) {
      setTimeout(() => {
        onComplete(userResponses);
      }, 1000);
    }
  }, [
    isCallActive,
    callStatus,
    useVoiceAI,
    isPlaying,
    userResponses.length,
    onComplete,
  ]);

  // Останавливаем звонок при размонтировании компонента
  useEffect(() => {
    return () => {
      if (isCallActive) {
        stopCall();
      }
    };
  }, [isCallActive, stopCall]);

  return (
    <div className="bg-white/5 rounded-xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <Button
          onClick={onBack}
          className="bg-white/10 hover:bg-white/20 text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="text-center">
          <h3 className="text-2xl font-semibold text-white">
            {scenario.title}
          </h3>
          <p className="text-white/60 text-sm">{scenario.description}</p>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={onSelectDifferentScenario}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            Change Scenario
          </Button>
          <Button
            onClick={resetSimulation}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Restart
          </Button>
        </div>
      </div>

      {!isPlaying ? (
        <div className="text-center py-12">
          <div className="text-purple-400 mb-4">
            <ScenarioIcon
              iconName={scenario.icon}
              className="w-12 h-12 mx-auto"
            />
          </div>
          <h4 className="text-xl font-semibold text-white mb-4">
            Ready to Start?
          </h4>
          <p className="text-white/60 mb-6 max-w-md mx-auto">
            You're about to practice: <strong>{scenario.title}</strong>. This
            simulation will help you develop your communication skills in
            realistic scenarios.
          </p>

          {/* Настройка голосового ИИ */}
          <div className="bg-white/5 rounded-lg p-4 mb-6 max-w-md mx-auto">
            <label className="flex items-center justify-center gap-2 text-white/80 mb-2">
              <input
                type="checkbox"
                checked={useVoiceAI}
                onChange={(e) => setUseVoiceAI(e.target.checked)}
                className="rounded text-purple-600"
              />
              Enable Vapi Voice AI (Recommended)
            </label>
            <p className="text-white/60 text-xs">
              {useVoiceAI
                ? "Real-time voice conversation with AI assistant"
                : "Text-based simulation with manual voice recording"}
            </p>
            {useVoiceAI && !isInitialized && (
              <p className="text-yellow-400 text-xs mt-2">
                Initializing Vapi AI... {callStatus}
              </p>
            )}
          </div>

          <Button
            onClick={startSimulation}
            className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-4 text-lg"
          >
            <Play className="w-5 h-5 mr-2" />
            Start Simulation
          </Button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Прогресс */}
          {!useVoiceAI && (
            <div className="flex items-center justify-between text-white/60 text-sm">
              <span>
                Step {currentStep + 1} of {scenario.steps.length}
              </span>
              <div className="w-32 bg-white/20 rounded-full h-2">
                <div
                  className="bg-purple-500 h-2 rounded-full transition-all duration-300"
                  style={{
                    width: `${
                      ((currentStep + 1) / scenario.steps.length) * 100
                    }%`,
                  }}
                ></div>
              </div>
            </div>
          )}

          {/* Сообщения об ошибках */}
          {vapiError && (
            <div className="bg-red-500/20 rounded-lg p-4 border border-red-500/30">
              <div className="text-red-300 font-semibold mb-2">
                Vapi AI Error
              </div>
              <div className="text-red-200 text-sm">{vapiError}</div>
            </div>
          )}

          {/* Индикатор Vapi AI */}
          {useVoiceAI && (
            <div className="bg-purple-500/20 rounded-lg p-4 border border-purple-500/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      isCallActive
                        ? isSpeaking
                          ? "bg-yellow-400 animate-pulse"
                          : isListening
                          ? "bg-green-400 animate-pulse"
                          : "bg-green-400"
                        : callStatus === "connecting"
                        ? "bg-blue-400 animate-pulse"
                        : callStatus === "error"
                        ? "bg-red-400"
                        : "bg-gray-400"
                    }`}
                  ></div>
                  <div>
                    <div className="text-purple-300 font-semibold">
                      Vapi AI - {getCallStatusText(callStatus)}
                    </div>
                    <div className="text-purple-200 text-sm">
                      {getCallStatusDescription(
                        isCallActive,
                        isSpeaking,
                        isListening,
                        callStatus
                      )}
                    </div>
                  </div>
                </div>

                {isCallActive && (
                  <Button
                    onClick={stopCall}
                    className="bg-red-500/20 hover:bg-red-500/30 text-red-300 text-sm py-1 px-3"
                  >
                    <PhoneOff className="w-4 h-4 mr-1" />
                    End Call
                  </Button>
                )}
              </div>

              {/* Транскрипт в реальном времени */}
              {transcript && (
                <div className="mt-3 p-2 bg-black/20 rounded text-sm text-white/80">
                  <div className="text-purple-300 text-xs mb-1">
                    Your speech:
                  </div>
                  {transcript}
                </div>
              )}

              {/* Индикатор оценки */}
              {isEvaluationComplete && (
                <div className="mt-3 p-2 bg-green-500/20 rounded text-sm text-green-300">
                  <div className="flex items-center gap-2">
                    <Star className="w-4 h-4" />
                    AI завершает оценку ваших ответов...
                  </div>
                </div>
              )}

              {callStatus === "error" && (
                <div className="mt-2 text-red-300 text-xs">
                  Voice AI connection failed. Switch to text mode or try again.
                </div>
              )}
            </div>
          )}

          {/* История диалога */}
          <div className="bg-white/5 rounded-lg p-4 border border-white/10 max-h-80 overflow-y-auto">
            <h4 className="text-white font-semibold mb-3 text-center">
              Conversation History
            </h4>
            <div className="space-y-4">
              {conversationHistory.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${
                    message.type === "ai" ? "justify-start" : "justify-end"
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      message.type === "ai"
                        ? "bg-purple-500/20 border border-purple-500/30"
                        : "bg-blue-500/20 border border-blue-500/30"
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold mb-1 ${
                        message.type === "ai"
                          ? "text-purple-300"
                          : "text-blue-300"
                      }`}
                    >
                      {message.type === "ai" ? "AI Assistant" : "You"}
                    </div>
                    <div className="text-white">{message.content}</div>
                    <div className="text-white/40 text-xs mt-1">
                      {new Date(message.timestamp).toLocaleTimeString()}
                    </div>

                    {/* Аудио записи пользователя */}
                    {message.audioUrl && (
                      <div className="mt-2">
                        <Button
                          onClick={() => {
                            const audio = new Audio(message.audioUrl);
                            audio
                              .play()
                              .catch((e) =>
                                console.error("Error playing audio:", e)
                              );
                          }}
                          className="bg-green-500/20 hover:bg-green-500/30 text-green-300 text-xs py-1 px-2"
                        >
                          <Volume2 className="w-3 h-3 mr-1" />
                          Play
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Текущее сообщение ИИ (только в текстовом режиме) */}
          {isPlaying && currentStep < scenario.steps.length && !useVoiceAI && (
            <div className="bg-purple-500/10 rounded-lg p-4 border border-purple-500/20">
              <div className="text-sm text-purple-300 mb-2">AI Assistant:</div>
              <div className="text-white text-lg">
                {scenario.steps[currentStep]}
              </div>
            </div>
          )}

          {/* Управление */}
          <div className="space-y-4">
            {useVoiceAI ? (
              /* Голосовой режим с Vapi */
              <div className="text-center">
                <div
                  className={`text-lg mb-4 ${
                    isListening
                      ? "text-green-400 animate-pulse"
                      : isSpeaking
                      ? "text-yellow-400"
                      : "text-white/60"
                  }`}
                >
                  {getCallStatusDescription(
                    isCallActive,
                    isSpeaking,
                    isListening,
                    callStatus
                  )}
                </div>

                {!isCallActive && callStatus === "error" && (
                  <div className="text-red-400 mb-4">
                    Failed to connect to AI. Please check your connection and
                    try again.
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  {!isCallActive && callStatus !== "connecting" && (
                    <Button
                      onClick={startSimulation}
                      className="bg-green-500 hover:bg-green-600 text-white px-6 py-3"
                    >
                      <Phone className="w-5 h-5 mr-2" />
                      Reconnect AI
                    </Button>
                  )}

                  <Button
                    onClick={() =>
                      stopCall().then(() => onComplete(userResponses))
                    }
                    className="bg-red-500 hover:bg-red-600 text-white px-6 py-3"
                  >
                    Finish Simulation
                  </Button>
                </div>
              </div>
            ) : (
              /* Текстовый режим с ручной записью */
              <>
                <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
                  <Button
                    onClick={handleRecordAndSubmit}
                    className={`${
                      isRecording
                        ? "bg-red-500 hover:bg-red-600 animate-pulse"
                        : "bg-green-500 hover:bg-green-600"
                    } text-white px-6 py-3 min-w-[200px]`}
                  >
                    {isRecording ? (
                      <>
                        <MicOff className="w-5 h-5 mr-2" />
                        Stop Recording ({formatTime(recordingTime)})
                      </>
                    ) : (
                      <>
                        <Mic className="w-5 h-5 mr-2" />
                        Record Voice Response
                      </>
                    )}
                  </Button>

                  {audioUrl && !isRecording && (
                    <Button
                      onClick={playRecording}
                      className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3"
                    >
                      <Volume2 className="w-5 h-5 mr-2" />
                      Play Last Recording
                    </Button>
                  )}
                </div>

                {/* Индикатор записи */}
                {isRecording && (
                  <div className="text-center">
                    <div className="text-yellow-300 animate-pulse text-lg mb-2">
                      🎤 Recording... Speak now!
                    </div>
                    <div className="flex justify-center space-x-1 mb-2">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <div
                          key={i}
                          className="w-2 h-8 bg-red-500 rounded-full animate-bounce"
                          style={{ animationDelay: `${i * 0.1}s` }}
                        ></div>
                      ))}
                    </div>
                    <div className="text-red-400 text-sm">
                      Auto-stops in {30 - recordingTime}s
                    </div>
                  </div>
                )}

                {/* Ручной ввод */}
                <div className="border-t border-white/20 pt-4">
                  <div className="text-white/60 text-sm mb-2 text-center">
                    Or type your response:
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={manualResponse}
                      onChange={(e) => setManualResponse(e.target.value)}
                      onKeyPress={(e) =>
                        e.key === "Enter" && handleManualSubmit()
                      }
                      className="flex-1 px-3 py-2 rounded-lg bg-white/10 text-white border border-white/20 focus:border-purple-500 placeholder-white/60"
                      placeholder="Type your response here..."
                    />
                    <Button
                      onClick={handleManualSubmit}
                      className="bg-purple-600 hover:bg-purple-700 text-white"
                      disabled={!manualResponse.trim()}
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Компонент отчёта
const ReportComponent = ({
  simulation,
  onDownload,
  onNewSimulation,
  onBack,
}: any) => {
  const averageScore =
    Object.values(simulation.scores).reduce((a, b) => a + b, 0) / 5;

  const criteria = [
    {
      key: "intellect",
      label: "Интеллект",
      description: "логика и конкретность ответов",
    },
    {
      key: "emotions",
      label: "Эмоции",
      description: "сдержанность, корректность, эмпатия",
    },
    {
      key: "engagement",
      label: "Заинтересованность",
      description: "инициативность, вовлечённость",
    },
    {
      key: "professionalism",
      label: "Соответствие должности",
      description: "профессиональный тон, речь",
    },
    {
      key: "history",
      label: "История теста",
      description: "прогресс и повторяющиеся ошибки",
    },
  ];

  const getScoreColor = (score: number) => {
    if (score >= 8) return "text-green-400";
    if (score >= 6) return "text-yellow-400";
    return "text-red-400";
  };

  return (
    <div className="bg-white/5 rounded-xl p-6 border border-white/10">
      <div className="flex items-center justify-between mb-6">
        <Button
          onClick={onBack}
          className="bg-white/10 hover:bg-white/20 text-white"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h3 className="text-2xl font-semibold text-white">Simulation Report</h3>
        <div className="flex gap-2">
          <Button
            onClick={onNewSimulation}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            New Simulation
          </Button>
          <Button
            onClick={onDownload}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            <Download className="w-5 h-5 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white/5 rounded-lg p-6 border border-white/10">
          <div
            className={`text-4xl font-bold ${getScoreColor(averageScore)} mb-2`}
          >
            {averageScore.toFixed(1)}
          </div>
          <div className="text-white/60">Average Score</div>
          <div className="mt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star
                key={i}
                className={`w-5 h-5 inline ${
                  i < Math.floor(averageScore / 2)
                    ? "text-yellow-400 fill-yellow-400"
                    : "text-gray-500"
                }`}
              />
            ))}
          </div>
        </div>

        <div className="bg-white/5 rounded-lg p-6 border border-white/10">
          <div className="text-lg text-white mb-2 font-semibold">
            Overall Feedback
          </div>
          <div className="text-white/70">{simulation.feedback}</div>
        </div>
      </div>

      <div className="space-y-4">
        {criteria.map((criterion) => (
          <div
            key={criterion.key}
            className="bg-white/5 rounded-lg p-4 border border-white/10"
          >
            <div className="flex justify-between items-center mb-2">
              <div>
                <div className="font-semibold text-white text-lg">
                  {criterion.label}
                </div>
                <div className="text-sm text-white/60">
                  {criterion.description}
                </div>
              </div>
              <div
                className={`text-2xl font-bold ${getScoreColor(
                  (simulation.scores as any)[criterion.key]
                )}`}
              >
                {(simulation.scores as any)[criterion.key]}
              </div>
            </div>
            <div className="text-sm text-white/70 mt-2">
              {simulation.feedback}
            </div>
          </div>
        ))}
      </div>

      {simulation.audioUrls && simulation.audioUrls.length > 0 && (
        <div className="mt-6 border-t border-white/20 pt-6">
          <h4 className="text-white font-semibold mb-4">Voice Recordings</h4>
          <div className="space-y-3">
            {simulation.audioUrls.map((url: string, index: number) => (
              <div
                key={index}
                className="flex items-center justify-between bg-white/5 rounded-lg p-3"
              >
                <div className="text-white">Recording {index + 1}</div>
                <Button
                  onClick={() => {
                    const audio = new Audio(url);
                    audio
                      .play()
                      .catch((e) => console.error("Error playing audio:", e));
                  }}
                  className="bg-blue-500 hover:bg-blue-600 text-white text-sm py-1 px-3"
                >
                  <Volume2 className="w-4 h-4 mr-1" />
                  Play
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Компонент истории симуляций
const HistoryComponent = ({
  simulations,
  onViewReport,
  onNewSimulation,
}: any) => {
  return (
    <div className="bg-white/5 rounded-xl p-6 border border-white/10">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-2xl font-semibold text-white">
          Simulation History
        </h3>
        <Button
          onClick={onNewSimulation}
          className="bg-purple-600 hover:bg-purple-700 text-white"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Simulation
        </Button>
      </div>

      {simulations.length === 0 ? (
        <div className="text-center py-12">
          <History className="w-16 h-16 text-white/30 mx-auto mb-4" />
          <div className="text-white/60 text-lg">No simulations yet</div>
          <Button
            onClick={onNewSimulation}
            className="mt-4 bg-purple-600 hover:bg-purple-700 text-white"
          >
            Start Your First Simulation
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {simulations.map((simulation: Simulation) => {
            const averageScore =
              Object.values(simulation.scores).reduce((a, b) => a + b, 0) / 5;
            return (
              <div
                key={simulation.id}
                className="bg-white/5 rounded-lg p-4 border border-white/10 hover:border-purple-400 transition-colors"
              >
                <div className="flex justify-between items-center">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="text-white font-semibold">
                        {simulation.scenarioTitle}
                      </div>
                      <div
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          averageScore >= 8
                            ? "bg-green-500/20 text-green-400"
                            : averageScore >= 6
                            ? "bg-yellow-500/20 text-yellow-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {averageScore.toFixed(1)}/10
                      </div>
                    </div>
                    <div className="text-white/60 text-sm">
                      {new Date(simulation.createdAt).toLocaleDateString()} •
                      {simulation.audioUrls?.length || 0} voice recordings
                    </div>
                  </div>
                  <Button
                    onClick={() => onViewReport(simulation)}
                    className="bg-blue-600 hover:bg-blue-700 text-white"
                  >
                    View Report
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// Компонент лендинга
const NeurotrainLanding = ({ onLogin }: any) => {
  const [showLogin, setShowLogin] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [fadeKey, setFadeKey] = useState(0);
  const [loginData, setLoginData] = useState({
    email: "",
    password: "",
    role: "user",
  });
  const canvasRef = useRef(null);

  const handleInputChange = (e: any) => {
    const { name, value } = e.target;
    setLoginData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleLogin = (e: any) => {
    e.preventDefault();

    const user = {
      id: "1",
      username: loginData.role === "admin" ? "Admin User" : "Demo User",
      email: loginData.email,
      role: loginData.role,
      createdAt: new Date().toISOString(),
    };

    setShowLogin(false);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      setFadeKey((k) => k + 1);
      onLogin(user);
    }, 1500);
  };

  const handleQuickUserLogin = () => {
    onLogin({
      id: "2",
      username: "Demo User",
      email: "user@neurotrain.com",
      role: "user",
      createdAt: new Date().toISOString(),
    });
  };

  const handleQuickAdminLogin = () => {
    onLogin({
      id: "1",
      username: "Admin User",
      email: "admin@neurotrain.com",
      role: "admin",
      createdAt: new Date().toISOString(),
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = (canvas as HTMLCanvasElement).getContext("2d");
    let animationFrameId: number;

    const initCanvas = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const DPR = window.devicePixelRatio || 1;

      (canvas as HTMLCanvasElement).width = width * DPR;
      (canvas as HTMLCanvasElement).height = height * DPR;
      (canvas as HTMLCanvasElement).style.width = `${width}px`;
      (canvas as HTMLCanvasElement).style.height = `${height}px`;

      ctx!.scale(DPR, DPR);
      return { width, height };
    };

    let { width, height } = initCanvas();

    const stars = Array.from({ length: 100 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 0.5,
      speed: Math.random() * 0.5 + 0.2,
      brightness: Math.random() * 0.8 + 0.2,
    }));

    const handleResize = () => {
      ({ width, height } = initCanvas());
    };

    window.addEventListener("resize", handleResize);

    const render = () => {
      ctx!.fillStyle = "rgba(6,3,20,0.05)";
      ctx!.fillRect(0, 0, width, height);

      stars.forEach((star) => {
        star.y += star.speed;
        if (star.y > height) {
          star.y = 0;
          star.x = Math.random() * width;
        }

        ctx!.beginPath();
        ctx!.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx!.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
        ctx!.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const NeurotrainLogo = () => (
    <div className="relative flex items-center justify-center mb-8">
      <motion.div
        initial={{ scale: 0, rotateY: -180 }}
        animate={{ scale: 1, rotateY: 0 }}
        transition={{ duration: 1, type: "spring", stiffness: 100 }}
        className="relative"
        style={{
          transformStyle: "preserve-3d",
          perspective: "1000px",
        }}
      >
        <div className="relative">
          <div
            className="absolute text-8xl md:text-9xl font-black text-purple-900 opacity-60"
            style={{
              transform: "translateZ(-30px)",
            }}
          >
            N
          </div>

          <div
            className="text-8xl md:text-9xl font-black bg-gradient-to-b from-purple-400 to-purple-600 bg-clip-text text-transparent"
            style={{
              transform: "translateZ(20px)",
              textShadow: `
                0 0 20px rgba(139, 92, 246, 0.8),
                0 0 40px rgba(139, 92, 246, 0.6),
                0 0 60px rgba(139, 92, 246, 0.4)
              `,
            }}
          >
            N
          </div>

          <div
            className="absolute top-0 left-0 text-8xl md:text-9xl font-black bg-gradient-to-b from-white to-purple-200 bg-clip-text text-transparent opacity-70"
            style={{
              transform: "translateZ(40px)",
            }}
          >
            N
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="ml-6"
      >
        <div className="text-4xl md:text-5xl font-bold text-white">
          eurotrain
        </div>
        <div className="text-sm text-purple-300 mt-2 font-light tracking-widest">
          AI-POWERED MIND TRAINING
        </div>
      </motion.div>
    </div>
  );

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center text-center bg-gradient-to-b from-[#1a0033] to-black text-white overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 -z-10 w-full h-full pointer-events-none"
        aria-hidden="true"
      />

      <nav className="absolute top-4 left-0 right-0 flex items-center justify-between px-6 z-30">
        <div className="text-left">
          <div className="text-purple-300 font-bold text-lg">Neurotrain</div>
          <div className="text-xs text-white/60">
            Train your mind with the power of AI
          </div>
        </div>
        <div>
          <Button
            onClick={() => setShowLogin(true)}
            className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg"
          >
            Login
          </Button>
        </div>
      </nav>

      <motion.div
        key={`hero-${fadeKey}`}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-20 max-w-4xl px-6"
      >
        <NeurotrainLogo />
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-white/80 text-lg md:text-xl max-w-2xl mx-auto mb-8 leading-relaxed"
        >
          Train your mind with the power of AI — practice stressful
          conversations, receive precise feedback and track progress.
          <br />
          <span className="text-purple-300 font-semibold">
            Two access levels: User and Admin
          </span>
        </motion.p>

        <motion.div
          className="flex flex-col sm:flex-row justify-center gap-4 mb-8"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={handleQuickUserLogin}
            className="bg-white text-black px-8 py-4 rounded-lg hover:bg-gray-200 text-lg font-semibold"
          >
            🚀 Try as User
          </Button>
          <Button
            onClick={handleQuickAdminLogin}
            className="bg-purple-600 text-white px-8 py-4 rounded-lg hover:bg-purple-700 text-lg font-semibold"
          >
            ⚡ Try as Admin
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="text-white/60 text-sm"
        >
          Or{" "}
          <button
            onClick={() => setShowLogin(true)}
            className="text-purple-300 hover:text-purple-400 underline transition-colors"
          >
            login with your account
          </button>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {showLogin && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="bg-gradient-to-b from-white/10 to-white/5 border border-white/20 rounded-2xl p-8 w-80 md:w-96 text-left backdrop-blur-md"
            >
              <h3 className="text-2xl font-bold text-white mb-2">
                Welcome Back
              </h3>
              <p className="text-white/60 mb-6">
                Sign in to your Neurotrain account
              </p>

              <form onSubmit={handleLogin}>
                <label className="block text-sm text-white/70 mb-1">
                  Email
                </label>
                <input
                  required
                  name="email"
                  type="email"
                  value={loginData.email}
                  onChange={handleInputChange}
                  className="w-full mb-4 px-3 py-3 rounded-lg bg-white/10 text-white outline-none border border-white/20 focus:border-purple-500 placeholder-white/60"
                  placeholder="your@email.com"
                />

                <label className="block text-sm text-white/70 mb-1">
                  Password
                </label>
                <input
                  required
                  name="password"
                  type="password"
                  value={loginData.password}
                  onChange={handleInputChange}
                  className="w-full mb-4 px-3 py-3 rounded-lg bg-white/10 text-white outline-none border border-white/20 focus:border-purple-500 placeholder-white/60"
                  placeholder="Enter your password"
                />

                <label className="block text-sm text-white/70 mb-1">
                  Login as
                </label>
                <select
                  name="role"
                  value={loginData.role}
                  onChange={handleInputChange}
                  className="w-full mb-6 px-3 py-3 rounded-lg bg-white/10 text-white outline-none border border-white/20 focus:border-purple-500"
                >
                  <option value="user">User</option>
                  <option value="admin">Administrator</option>
                </select>

                <div className="flex gap-3">
                  <Button
                    type="submit"
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-3"
                  >
                    Sign In
                  </Button>
                  <Button
                    type="button"
                    onClick={() => setShowLogin(false)}
                    className="bg-white/10 hover:bg-white/20 text-white py-3"
                  >
                    Cancel
                  </Button>
                </div>
              </form>

              <div className="mt-6 pt-6 border-t border-white/20">
                <p className="text-white/60 text-sm text-center mb-4">
                  Quick demo access:
                </p>
                <div className="flex gap-2">
                  <Button
                    onClick={handleQuickUserLogin}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-white text-sm py-2"
                  >
                    User Demo
                  </Button>
                  <Button
                    onClick={handleQuickAdminLogin}
                    className="flex-1 bg-purple-500/20 hover:bg-purple-500/30 text-white text-sm py-2"
                  >
                    Admin Demo
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 flex items-center justify-center z-50"
          >
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
              className="bg-white/10 backdrop-blur-md rounded-full p-10 border border-white/20 shadow-2xl"
            >
              <motion.svg
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 0.9 }}
                transition={{ delay: 0.15, type: "spring", stiffness: 200 }}
                className="w-20 h-20 text-green-300/80"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <motion.path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M5 13l4 4L19 7"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.3, duration: 0.5 }}
                />
              </motion.svg>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="absolute bottom-6 text-white/50 text-sm z-20">
        © 2025 Neurotrain — AI-Powered Mind Training Platform
      </footer>
    </div>
  );
};

// Главный компонент приложения
export default function NeurotrainApp() {
  const [user, setUser] = useState<UserType | null>(null);
  const [currentView, setCurrentView] = useState("dashboard");
  const [simulations, setSimulations] = useState<Simulation[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [activeSimulation, setActiveSimulation] = useState<Simulation | null>(
    null
  );
  const [selectedScenario, setSelectedScenario] = useState<Scenario | null>(
    null
  );
  const [showReport, setShowReport] = useState(false);
  const [viewingReport, setViewingReport] = useState<Simulation | null>(null);
  const [showScenarioSelection, setShowScenarioSelection] = useState(false);

  useEffect(() => {
    const initialScenarios: Scenario[] = [
      {
        id: "1",
        title: "Недовольный клиент - опоздание заказа",
        description:
          "Клиент недоволен, что заказ принесли с опозданием и перепутали блюдо. Ваша задача - успокоить клиента и решить проблему.",
        difficulty: "medium",
        icon: "clock",
        steps: [
          "Здравствуйте! Как вас зовут?",
          "Хорошо, Игорь. Представьте, что вы работаете официантом. Клиент недоволен: заказ шёл долго, и принесли не то блюдо. Ваша задача — успокоить клиента и решить проблему.",
          'Клиент: "Я ждал свой заказ 40 минут, а теперь принесли совсем не то, что я заказывал!"',
          'Клиент: "Это просто безобразие! Я пришёл сюда расслабиться после работы, а получаю только стресс."',
          'Клиент: "Что вы собираетесь делать? Просто извинений недостаточно!"',
          'Клиент: "Хорошо, я готов выслушать ваше предложение по решению этой ситуации."',
          'Клиент: "И сколько мне ещё ждать правильный заказ?"',
          'Клиент: "Ладно, я согласен подождать. Надеюсь, в этот раз всё будет правильно."',
        ],
        createdBy: "admin",
      },
      {
        id: "2",
        title: "Конфликт с коллегой",
        description:
          "Коллега постоянно опаздывает на совещания, что срывает сроки проекта. Нужно конструктивно обсудить проблему.",
        difficulty: "hard",
        icon: "users",
        steps: [
          "Здравствуйте! Представьте, что вам нужно поговорить с коллегой, который постоянно опаздывает на совещания.",
          'Коллега: "Ой, извините, опять задержался. Но это же всего на 10 минут!"',
          'Коллега: "Понимаете, у меня много дел, и я не всегда успеваю переключиться между встречами."',
          'Коллега: "Вы правда считаете, что мои опоздания так сильно влияют на проект?"',
          'Коллега: "Хорошо, я постараюсь приходить вовремя. Но не обещаю, что всегда получится."',
          'Коллега: "Может быть, мы можем перенести время совещаний?"',
          'Коллега: "Ладно, я понял вашу точку зрения. Постараюсь быть пунктуальнее."',
        ],
        createdBy: "admin",
      },
      {
        id: "3",
        title: "Сложные переговоры с партнером",
        description:
          "Партнер требует изменить условия контракта в свою пользу. Нужно отстоять интересы компании.",
        difficulty: "hard",
        icon: "handshake",
        steps: [
          "Добрый день! Вы ведете переговоры с партнером, который хочет изменить условия контракта.",
          'Партнер: "Мы считаем, что текущие условия несправедливы. Нам нужно увеличить нашу долю прибыли."',
          'Партнер: "Без изменений контракта мы не видим смысла продолжать сотрудничество."',
          'Партнер: "Ваши условия слишком жесткие. Другие компании предлагают лучшие условия."',
          'Партнер: "Что вы можете предложить взамен наших уступок?"',
          'Партнер: "Ваше предложение интересное, но недостаточное. Можете ли вы улучшить условия?"',
          'Партнер: "Хорошо, давайте обсудим ваш вариант. Но нужно найти компромисс."',
        ],
        createdBy: "admin",
      },
      {
        id: "4",
        title: "Обсуждение низкой производительности",
        description:
          "Подчиненный показывает низкие результаты. Нужно провести конструктивную беседу о улучшении работы.",
        difficulty: "medium",
        icon: "trendingUp",
        steps: [
          "Здравствуйте! Вам нужно обсудить с подчиненным его низкие показатели работы за последний месяц.",
          'Сотрудник: "Я понимаю, что показатели упали, но у меня были личные проблемы."',
          'Сотрудник: "Я стараюсь, но не всегда получается выполнять план. Задачи стали сложнее."',
          'Сотрудник: "Что конкретно я должен улучшить? Мне нужны четкие ориентиры."',
          'Сотрудник: "А если я не справлюсь? Меня уволят?"',
          'Сотрудник: "Хорошо, я понял. Попробую следовать вашему плану улучшений."',
          'Сотрудник: "Спасибо за поддержку. Постараюсь не подводить команду."',
        ],
        createdBy: "admin",
      },
      {
        id: "5",
        title: "Жалоба на качество обслуживания",
        description:
          "Клиент жалуется на плохое качество услуги и требует компенсации. Нужно сохранить клиента.",
        difficulty: "easy",
        icon: "alertTriangle",
        steps: [
          "Добрый день! К вам обратился клиент с жалобой на качество оказанной услуги.",
          'Клиент: "Ваша услуга не соответствует описанию! Я требую вернуть деньги!"',
          'Клиент: "Мне не нужны извинения, мне нужны действия! Что вы собираетесь делать?"',
          'Клиент: "Почему я должен верить, что в следующий раз всё будет лучше?"',
          'Клиент: "Ваше предложение меня не устраивает. Я хочу полный возврат средств!"',
          'Клиент: "Хорошо, я готов рассмотреть ваш вариант решения проблемы."',
          'Клиент: "Ладно, давайте попробуем. Надеюсь, вы исправите ситуацию."',
        ],
        createdBy: "admin",
      },
    ];

    setScenarios(initialScenarios);

    setSimulations([
      {
        id: "1",
        userId: "1",
        scenarioId: "1",
        scores: {
          intellect: 8,
          emotions: 7,
          engagement: 9,
          professionalism: 8,
          history: 6,
        },
        feedback:
          "Вы показали хорошие навыки общения с клиентом, но стоит поработать над проявлением эмпатии в стрессовых ситуациях. Ваши ответы были логичными и профессиональными.",
        transcript: [
          "Меня зовут Игорь",
          "Понимаю ваше недовольство, давайте решим этот вопрос",
          "Приношу извинения за задержку, мы исправим ошибку",
          "Предлагаем вам комплимент от шеф-повара за ожидание",
          "Новый заказ будет готов через 15 минут",
        ],
        audioUrls: [],
        createdAt: new Date().toISOString(),
        scenarioTitle: "Недовольный клиент - опоздание заказа",
      },
    ]);
  }, []);

  const handleScenarioSelect = (scenario: Scenario) => {
    setSelectedScenario(scenario);
    setShowScenarioSelection(false);
  };

  const handleStartTraining = () => {
    setShowScenarioSelection(true);
  };

  const handleSimulationComplete = (responses: any[]) => {
    const audioUrls = responses
      .filter((response) => response.audioUrl)
      .map((response) => response.audioUrl);

    const newSimulation: Simulation = {
      id: Date.now().toString(),
      userId: user?.id || "1",
      scenarioId: selectedScenario?.id || "1",
      scores: {
        intellect: Math.floor(Math.random() * 3) + 7,
        emotions: Math.floor(Math.random() * 3) + 6,
        engagement: Math.floor(Math.random() * 3) + 8,
        professionalism: Math.floor(Math.random() * 3) + 7,
        history: Math.floor(Math.random() * 3) + 6,
      },
      feedback:
        "Вы показали хорошие навыки общения, но стоит поработать над проявлением эмпатии в стрессовых ситуациях. Ваши ответы были логичными и профессиональными.",
      transcript: responses.map((r) => r.response),
      audioUrls: audioUrls,
      createdAt: new Date().toISOString(),
      scenarioTitle: selectedScenario?.title || "Training Scenario",
    };

    setSimulations([newSimulation, ...simulations]);
    setActiveSimulation(newSimulation);
    setShowReport(true);
  };

  const handleViewReport = (simulation: Simulation) => {
    setViewingReport(simulation);
    setShowReport(true);
  };

  const handleNewSimulation = () => {
    setShowReport(false);
    setViewingReport(null);
    setActiveSimulation(null);
    setShowScenarioSelection(true);
  };

  const handleBackFromReport = () => {
    setShowReport(false);
    setViewingReport(null);
    setActiveSimulation(null);
  };

  const handleBackFromTraining = () => {
    setCurrentView("dashboard");
    setSelectedScenario(null);
  };

  const handleBackFromScenarioSelection = () => {
    setShowScenarioSelection(false);
    setCurrentView("dashboard");
  };

  const handleSelectDifferentScenario = () => {
    setShowScenarioSelection(true);
  };

  const generatePDF = () => {
    alert("PDF report generation would be implemented here with jsPDF");
  };

  if (!user) {
    return <NeurotrainLanding onLogin={setUser} />;
  }

  const currentReport = viewingReport || activeSimulation;

  return (
    <div className="flex h-screen bg-gradient-to-br from-[#1a0033] to-black text-white">
      <NavigationPanel
        user={user}
        onLogout={() => setUser(null)}
        currentView={currentView}
        setCurrentView={setCurrentView}
      />

      <div className="flex-1 overflow-auto">
        <div className="p-8">
          {showReport && currentReport ? (
            <ReportComponent
              simulation={currentReport}
              onDownload={generatePDF}
              onNewSimulation={handleNewSimulation}
              onBack={handleBackFromReport}
            />
          ) : showScenarioSelection ? (
            <ScenarioSelection
              scenarios={scenarios}
              onSelectScenario={handleScenarioSelect}
              onBack={handleBackFromScenarioSelection}
            />
          ) : selectedScenario ? (
            <SimulationComponent
              scenario={selectedScenario}
              onComplete={handleSimulationComplete}
              onBack={handleBackFromTraining}
              onSelectDifferentScenario={handleSelectDifferentScenario}
            />
          ) : (
            <>
              {currentView === "training" && (
                <div className="text-center py-12">
                  <Play className="w-16 h-16 text-purple-400 mx-auto mb-4" />
                  <h2 className="text-3xl font-bold mb-4 text-white">
                    AI Training
                  </h2>
                  <p className="text-white/60 mb-8 max-w-md mx-auto">
                    Practice your communication skills with realistic scenarios.
                    Choose a training scenario to get started.
                  </p>
                  <Button
                    onClick={handleStartTraining}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-4 text-lg"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Training
                  </Button>
                </div>
              )}

              {currentView === "dashboard" && (
                <div>
                  <h2 className="text-3xl font-bold mb-8 text-white">
                    Dashboard
                  </h2>
                  <div className="grid md:grid-cols-3 gap-6 mb-8">
                    <div className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-purple-400 transition-colors">
                      <div className="flex items-center gap-3 mb-4">
                        <Brain className="w-8 h-8 text-purple-400" />
                        <h3 className="text-xl font-semibold">
                          Total Simulations
                        </h3>
                      </div>
                      <div className="text-3xl font-bold text-purple-400">
                        {simulations.length}
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-purple-400 transition-colors">
                      <div className="flex items-center gap-3 mb-4">
                        <TrendingUp className="w-8 h-8 text-green-400" />
                        <h3 className="text-xl font-semibold">Average Score</h3>
                      </div>
                      <div className="text-3xl font-bold text-green-400">
                        {simulations.length > 0
                          ? (
                              simulations.reduce(
                                (acc, sim) =>
                                  acc +
                                  Object.values(sim.scores).reduce(
                                    (a, b) => a + b,
                                    0
                                  ) /
                                    5,
                                0
                              ) / simulations.length
                            ).toFixed(1)
                          : "0.0"}
                      </div>
                    </div>
                    <div className="bg-white/5 rounded-xl p-6 border border-white/10 hover:border-purple-400 transition-colors">
                      <div className="flex items-center gap-3 mb-4">
                        <Star className="w-8 h-8 text-yellow-400" />
                        <h3 className="text-xl font-semibold">
                          Available Scenarios
                        </h3>
                      </div>
                      <div className="text-3xl font-bold text-yellow-400">
                        {scenarios.length}
                      </div>
                    </div>
                  </div>

                  {simulations.length > 0 && (
                    <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xl font-semibold">
                          Recent Simulations
                        </h3>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => setCurrentView("history")}
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                          >
                            <History className="w-4 h-4 mr-2" />
                            View All
                          </Button>
                          <Button
                            onClick={handleStartTraining}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                          >
                            <Play className="w-4 h-4 mr-2" />
                            New Training
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-4">
                        {simulations.slice(0, 3).map((sim) => {
                          const averageScore =
                            Object.values(sim.scores).reduce(
                              (a, b) => a + b,
                              0
                            ) / 5;
                          return (
                            <div
                              key={sim.id}
                              className="flex justify-between items-center p-4 bg-white/5 rounded-lg hover:bg-white/10 transition-colors"
                            >
                              <div>
                                <div className="font-semibold">
                                  {sim.scenarioTitle}
                                </div>
                                <div className="text-sm text-white/60">
                                  {new Date(sim.createdAt).toLocaleDateString()}
                                </div>
                                {sim.audioUrls && sim.audioUrls.length > 0 && (
                                  <div className="text-green-400 text-xs mt-1">
                                    {sim.audioUrls.length} voice recording(s)
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="text-purple-400 font-bold">
                                  {averageScore.toFixed(1)}
                                </div>
                                <Button
                                  onClick={() => handleViewReport(sim)}
                                  className="bg-blue-600 hover:bg-blue-700 text-white"
                                >
                                  View Report
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentView === "history" && (
                <HistoryComponent
                  simulations={simulations}
                  onViewReport={handleViewReport}
                  onNewSimulation={handleNewSimulation}
                />
              )}

              {currentView === "users" && user.role === "admin" && (
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <h3 className="text-2xl font-semibold mb-4 text-white">
                    User Management
                  </h3>
                  <p className="text-white/60">
                    Admin panel for managing users will be implemented here.
                  </p>
                </div>
              )}

              {currentView === "scenarios" && user.role === "admin" && (
                <div className="bg-white/5 rounded-xl p-6 border border-white/10">
                  <h3 className="text-2xl font-semibold mb-4 text-white">
                    Scenario Management
                  </h3>
                  <p className="text-white/60">
                    Admin panel for managing training scenarios will be
                    implemented here.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
