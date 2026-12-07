import {
  ChangeEvent,
  ClipboardEvent,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  FileAudio,
  ImagePlus,
  Mic,
  Pencil,
  Send,
  Square,
  User,
  X,
} from 'lucide-react';
import { ExpenseCategory, formatCOP } from '../data/travelBudget';

export interface RegisteredExpensePayload {
  amount: number;
  date: string;
  description: string;
  category: ExpenseCategory;
}

export interface MessageAttachmentPreview {
  kind: 'image' | 'audio';
  previewUrl: string;
  name: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  errorStatus?: number;
  registeredExpenses?: RegisteredExpensePayload[];
  attachmentPreview?: MessageAttachmentPreview;
}

interface PendingAttachment {
  kind: 'image' | 'audio';
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  name: string;
  isObjectUrl: boolean;
}

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  messages: AssistantMessage[];
  onAddMessage: (msg: AssistantMessage) => void;
  onRegisterExpense: (payload: RegisteredExpensePayload) => void;
  userName: string;
  onUserNameChange: (name: string) => void;
  budgetContext: {
    userName: string;
    baseBudget: number;
    totalIncomes: number;
    effectiveBudget: number;
    totalSpent: number;
    availableBalance: number;
    expensesCount: number;
    todayIso: string;
  };
}

const SUGGESTED_PROMPTS = [
  'Gasté 45.000 en almuerzo hoy',
  '¿Cuánto saldo me queda disponible?',
  'Pagué 32.000 de taxi hoy',
];

const MAX_ATTACHMENT_BYTES = 7 * 1024 * 1024;

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('No se pudo leer el archivo.'));
        return;
      }
      const commaIndex = reader.result.indexOf(',');
      resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Error al leer el archivo adjunto.'));
    reader.readAsDataURL(blob);
  });
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function AssistantDrawer({
  isOpen,
  onClose,
  messages,
  onAddMessage,
  onRegisterExpense,
  userName,
  onUserNameChange,
  budgetContext,
}: AssistantDrawerProps) {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingAttachment, setPendingAttachment] =
    useState<PendingAttachment | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(userName);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setNameDraft(userName);
  }, [userName]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages.length, isLoading]);

  const stopStreamTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const clearRecordingTimer = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearRecordingTimer();
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      stopStreamTracks();
    };
  }, []);

  const clearPendingAttachment = () => {
    if (pendingAttachment?.isObjectUrl) {
      URL.revokeObjectURL(pendingAttachment.previewUrl);
    }
    setPendingAttachment(null);
    setMediaError(null);
  };

  const stageFile = async (file: File, kind: 'image' | 'audio') => {
    setMediaError(null);
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setMediaError(
        'El archivo supera el límite de 7 MB. Selecciona uno más liviano.'
      );
      return;
    }

    const mimeType =
      file.type || (kind === 'image' ? 'image/jpeg' : 'audio/mpeg');
    if (!mimeType.startsWith(`${kind}/`)) {
      setMediaError(
        kind === 'image'
          ? 'Por favor selecciona una imagen válida (JPG, PNG o WebP).'
          : 'Por favor selecciona un archivo de audio válido (MP3, WAV, WebM, M4A u OGG).'
      );
      return;
    }

    try {
      const base64Data = await blobToBase64(file);
      const previewUrl = URL.createObjectURL(file);
      setPendingAttachment((prev) => {
        if (prev?.isObjectUrl) {
          URL.revokeObjectURL(prev.previewUrl);
        }
        return {
          kind,
          mimeType,
          base64Data,
          previewUrl,
          name: file.name || (kind === 'image' ? 'recibo.jpg' : 'audio.mp3'),
          isObjectUrl: true,
        };
      });
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'No se pudo cargar el archivo.'
      );
    }
  };

  const handleImageChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await stageFile(file, 'image');
  };

  const handleAudioFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await stageFile(file, 'audio');
  };

  const handlePaste = async (e: ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          await stageFile(file, 'image');
          break;
        }
      }
    }
  };

  const startRecording = async () => {
    setMediaError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setMediaError(
        'Tu navegador no permite grabar audio desde el micrófono. Puedes subir un archivo de audio.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const chosenType = preferredTypes.find((type) =>
        MediaRecorder.isTypeSupported(type)
      );

      const recorder = chosenType
        ? new MediaRecorder(stream, { mimeType: chosenType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        clearRecordingTimer();
        setIsRecording(false);
        stopStreamTracks();

        const rawMime = recorder.mimeType || chosenType || 'audio/webm';
        const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: cleanMime });
        audioChunksRef.current = [];

        if (audioBlob.size === 0) {
          setMediaError('No se capturó audio. Intenta grabar de nuevo.');
          return;
        }
        if (audioBlob.size > MAX_ATTACHMENT_BYTES) {
          setMediaError(
            'La nota de voz supera el límite de 7 MB. Intenta con una grabación más corta.'
          );
          return;
        }

        try {
          const base64Data = await blobToBase64(audioBlob);
          const previewUrl = URL.createObjectURL(audioBlob);
          setPendingAttachment({
            kind: 'audio',
            mimeType: cleanMime,
            base64Data,
            previewUrl,
            name: 'Nota de voz grabada',
            isObjectUrl: true,
          });
        } catch (err) {
          setMediaError(
            err instanceof Error
              ? err.message
              : 'No se pudo procesar la nota de voz.'
          );
        }
      };

      recorder.onerror = () => {
        clearRecordingTimer();
        setIsRecording(false);
        stopStreamTracks();
        setMediaError('Ocurrió un error durante la grabación de voz.');
      };

      recorder.start();
      setRecordingSeconds(0);
      setIsRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      stopStreamTracks();
      setIsRecording(false);
      clearRecordingTimer();
      const message =
        err instanceof Error &&
        (err.name === 'NotAllowedError' ||
          err.message.toLowerCase().includes('denied'))
          ? 'Permiso de micrófono denegado. Habilítalo en tu navegador o sube un archivo de audio.'
          : 'No se pudo acceder al micrófono. Verifica tu dispositivo o sube un audio.';
      setMediaError(message);
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    } else {
      clearRecordingTimer();
      stopStreamTracks();
      setIsRecording(false);
    }
  };

  const handleSaveUserName = () => {
    const cleaned = nameDraft.trim() || 'Viajero';
    onUserNameChange(cleaned);
    setNameDraft(cleaned);
    setIsEditingName(false);
  };

  const sendPrompt = async (
    promptText: string,
    overrideAttachment?: PendingAttachment | null
  ) => {
    const trimmed = promptText.trim();
    const activeAttachment =
      overrideAttachment !== undefined ? overrideAttachment : pendingAttachment;

    if ((!trimmed && !activeAttachment) || isLoading || isRecording) return;

    const displayUserText =
      trimmed ||
      (activeAttachment?.kind === 'image'
        ? '📎 Imagen / recibo enviado para registrar gasto'
        : '🎙️ Nota de voz enviada para registrar gasto');

    const userMsg: AssistantMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: displayUserText,
      attachmentPreview: activeAttachment
        ? {
            kind: activeAttachment.kind,
            previewUrl: activeAttachment.previewUrl,
            name: activeAttachment.name,
          }
        : undefined,
    };

    onAddMessage(userMsg);
    setInput('');
    if (overrideAttachment === undefined) {
      setPendingAttachment(null);
    }
    setMediaError(null);
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => !m.errorStatus)
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }));

      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          budgetContext: {
            ...budgetContext,
            userName: userName.trim() || 'Viajero',
          },
          attachment: activeAttachment
            ? {
                kind: activeAttachment.kind,
                mimeType: activeAttachment.mimeType,
                base64Data: activeAttachment.base64Data,
              }
            : undefined,
        }),
      });

      const rawText = await response.text();
      let data: {
        text?: string;
        error?: string;
        status?: number;
        functionCalls?: Array<{
          name: string;
          args: RegisteredExpensePayload;
        }>;
      } = {};

      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { error: rawText || `Error HTTP ${response.status}` };
      }

      if (!response.ok) {
        const statusCode = data.status ?? response.status;
        let friendlyError =
          data.error || `Error del servidor (HTTP ${statusCode}).`;

        if (statusCode === 503) {
          friendlyError =
            'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
        } else if (statusCode === 429) {
          friendlyError =
            'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
        }

        onAddMessage({
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: friendlyError,
          errorStatus: statusCode,
        });
        return;
      }

      const registeredList: RegisteredExpensePayload[] = [];
      if (Array.isArray(data.functionCalls)) {
        for (const call of data.functionCalls) {
          if (call.name === 'registerExpense' && call.args) {
            onRegisterExpense(call.args);
            registeredList.push(call.args);
          }
        }
      }

      onAddMessage({
        id: `ast-${Date.now()}`,
        role: 'assistant',
        text:
          data.text?.trim() ||
          'He procesado tu solicitud correctamente.',
        registeredExpenses:
          registeredList.length > 0 ? registeredList : undefined,
      });
    } catch (err) {
      const techMessage =
        err instanceof Error
          ? err.message
          : 'Error de red al conectar con el servidor.';
      onAddMessage({
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: techMessage,
        errorStatus: 500,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(input);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assistant-drawer-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            aria-hidden="true"
          />

          {/* Slide-over Drawer */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#101626] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#131A2B] px-5 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5B3DF5] text-white shadow-[0_6px_18px_rgba(91,61,245,0.4)]">
                  <Bot className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="assistant-drawer-title"
                    className="font-display text-sm font-bold text-white"
                  >
                    Asistente Financiero
                  </h2>
                  <p className="text-xs text-slate-400">
                    Texto, recibos en imagen o notas de voz
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar asistente"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {/* Live Budget & User Name Context Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0D1322] px-5 py-2.5 text-xs">
              <div className="flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-[#9B87FF]" aria-hidden="true" />
                {isEditingName ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveUserName();
                        } else if (e.key === 'Escape') {
                          setNameDraft(userName);
                          setIsEditingName(false);
                        }
                      }}
                      maxLength={32}
                      aria-label="Tu nombre"
                      className="h-6 w-28 rounded-md border border-[#5B3DF5] bg-[#131A2B] px-2 text-xs text-white focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={handleSaveUserName}
                      className="rounded-md bg-[#5B3DF5] px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-[#4B2EE0]"
                    >
                      OK
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    title="Editar tu nombre para el asistente"
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <span className="font-medium text-white">{userName}</span>
                    <Pencil className="h-3 w-3 text-slate-400" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-slate-400">Saldo:</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    budgetContext.availableBalance >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {formatCOP(budgetContext.availableBalance)}
                </span>
              </div>
            </div>

            {/* Messages Container */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                const isError = Boolean(msg.errorStatus);

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'rounded-br-sm bg-[#5B3DF5] text-white shadow-[0_6px_16px_rgba(91,61,245,0.28)]'
                          : isError
                            ? 'rounded-bl-sm border border-rose-500/35 bg-rose-950/30 text-rose-200'
                            : 'rounded-bl-sm border border-white/10 bg-[#172036] text-slate-100'
                      }`}
                    >
                      {isError && (
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Aviso del asistente (HTTP {msg.errorStatus})</span>
                        </div>
                      )}

                      {msg.attachmentPreview?.kind === 'image' && (
                        <div className="mb-2 overflow-hidden rounded-xl border border-white/15 bg-black/20">
                          <img
                            src={msg.attachmentPreview.previewUrl}
                            alt={msg.attachmentPreview.name}
                            className="max-h-48 w-full object-contain"
                          />
                        </div>
                      )}

                      {msg.attachmentPreview?.kind === 'audio' && (
                        <div className="mb-2 rounded-xl border border-white/15 bg-black/25 p-2">
                          <audio
                            controls
                            src={msg.attachmentPreview.previewUrl}
                            className="h-8 w-56 max-w-full"
                          />
                        </div>
                      )}

                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {/* Visual green-check confirmation for functionCalls */}
                      {msg.registeredExpenses &&
                        msg.registeredExpenses.map((exp, idx) => (
                          <div
                            key={`${msg.id}-exp-${idx}`}
                            className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-3 text-xs"
                          >
                            <div className="flex items-center gap-2 font-semibold text-emerald-300">
                              <CheckCircle2
                                className="h-4 w-4 shrink-0 text-emerald-400"
                                aria-hidden="true"
                              />
                              <span>Gasto registrado en el Dashboard</span>
                            </div>
                            <div className="mt-1.5 space-y-0.5 pl-6 text-slate-200">
                              <p className="font-mono font-bold text-white tabular-nums">
                                {formatCOP(exp.amount)}
                              </p>
                              <p>
                                {exp.category} · {exp.description}
                              </p>
                              <p className="text-[11px] text-emerald-300/80 tabular-nums">
                                Fecha: {exp.date}
                              </p>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                );
              })}

              {/* Typing / Cascading Loading Indicator */}
              {isLoading && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2.5 rounded-2xl rounded-bl-sm border border-white/10 bg-[#172036] px-4 py-3 text-xs font-medium text-slate-300">
                    <span>escribiendo</span>
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9B87FF] [animation-delay:-0.25s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9B87FF] [animation-delay:-0.12s]" />
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#9B87FF]" />
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Prompt Suggestions */}
            {messages.length <= 2 && !isLoading && !pendingAttachment && (
              <div className="flex flex-wrap gap-1.5 border-t border-white/10 bg-[#0F1524] px-5 py-3">
                {SUGGESTED_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => void sendPrompt(sample, null)}
                    className="rounded-lg border border-white/10 bg-[#172036] px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-[#5B3DF5] hover:text-white"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            )}

            {/* Chat Input & Multimodal Toolbar */}
            <form
              onSubmit={handleSubmit}
              className="border-t border-white/10 bg-[#131A2B] p-4"
            >
              {/* Hidden File Inputs */}
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
                aria-hidden="true"
              />
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/*"
                onChange={handleAudioFileChange}
                className="hidden"
                aria-hidden="true"
              />

              {/* Media Error Banner */}
              {mediaError && (
                <div
                  role="alert"
                  className="mb-3 flex items-start justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-950/40 px-3 py-2 text-xs text-rose-200"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
                    <span>{mediaError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMediaError(null)}
                    aria-label="Cerrar alerta"
                    className="text-rose-300 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Active Voice Recording Bar */}
              {isRecording && (
                <div className="mb-3 flex items-center justify-between rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  <div className="flex items-center gap-2 font-medium">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-500" />
                    <span>Grabando nota de voz...</span>
                    <span className="font-mono font-bold tabular-nums text-white">
                      {formatSeconds(recordingSeconds)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1 rounded-lg bg-rose-500 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-rose-600"
                  >
                    <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    <span>Detener</span>
                  </button>
                </div>
              )}

              {/* Staged Attachment Preview */}
              {pendingAttachment && !isRecording && (
                <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-[#5B3DF5]/40 bg-[#0D1322] p-2.5">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    {pendingAttachment.kind === 'image' ? (
                      <img
                        src={pendingAttachment.previewUrl}
                        alt={pendingAttachment.name}
                        className="h-12 w-12 shrink-0 rounded-lg border border-white/10 object-cover"
                      />
                    ) : (
                      <audio
                        controls
                        src={pendingAttachment.previewUrl}
                        className="h-9 max-w-[260px] flex-1"
                      />
                    )}
                    {pendingAttachment.kind === 'image' && (
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-white">
                          {pendingAttachment.name}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          Listo para analizar ticket o recibo
                        </p>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={clearPendingAttachment}
                    aria-label="Quitar archivo adjunto"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}

              {/* Multimodal Quick Buttons */}
              <div className="mb-2.5 flex items-center gap-2">
                <button
                  type="button"
                  disabled={isLoading || isRecording}
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1322] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-[#5B3DF5]/60 hover:text-white disabled:opacity-50"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#9B87FF]" aria-hidden="true" />
                  <span>Recibo / imagen</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={isRecording ? stopRecording : () => void startRecording()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors disabled:opacity-50 ${
                    isRecording
                      ? 'border-rose-500/60 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
                      : 'border-white/10 bg-[#0D1322] text-slate-300 hover:border-[#5B3DF5]/60 hover:text-white'
                  }`}
                >
                  {isRecording ? (
                    <Square className="h-3.5 w-3.5 fill-current text-rose-400" aria-hidden="true" />
                  ) : (
                    <Mic className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  )}
                  <span>{isRecording ? 'Detener voz' : 'Grabar voz'}</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading || isRecording}
                  onClick={() => audioInputRef.current?.click()}
                  title="Cargar nota de voz o archivo de audio"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1322] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-[#5B3DF5]/60 hover:text-white disabled:opacity-50"
                >
                  <FileAudio className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                  <span>Subir audio</span>
                </button>
              </div>

              <label htmlFor="assistant-chat-input" className="sr-only">
                Escribe un gasto, pega una imagen o pregunta sobre tu presupuesto
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={inputRef}
                  id="assistant-chat-input"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onPaste={handlePaste}
                  disabled={isLoading || isRecording}
                  placeholder={
                    pendingAttachment
                      ? 'Agrega un comentario opcional o presiona enviar...'
                      : 'Escribe o pega un recibo (ej. Gasté 50.000 hoy)...'
                  }
                  className="h-11 flex-1 rounded-xl border border-white/10 bg-[#0D1322] px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-[#5B3DF5] focus:outline-none focus:ring-2 focus:ring-[#5B3DF5]/30 disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={
                    isLoading ||
                    isRecording ||
                    (!input.trim() && !pendingAttachment)
                  }
                  aria-label="Enviar mensaje"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5B3DF5] text-white shadow-[0_6px_16px_rgba(91,61,245,0.35)] transition-all hover:bg-[#4B2EE0] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </form>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

