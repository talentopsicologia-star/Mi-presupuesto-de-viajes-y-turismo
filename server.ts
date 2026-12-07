import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import type { Content, FunctionDeclaration, Part } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const MODEL_CASCADE = [
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
] as const;

const VALID_EXPENSE_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Guías de Turismo',
  'Compras personales',
  'Ingreso a Eventos',
] as const;

type ValidCategory = (typeof VALID_EXPENSE_CATEGORIES)[number];

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
]);

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface AttachmentPayload {
  kind: 'image' | 'audio';
  mimeType: string;
  base64Data: string;
}

interface BudgetContextPayload {
  userName?: string;
  baseBudget?: number;
  totalIncomes?: number;
  effectiveBudget?: number;
  totalSpent?: number;
  availableBalance?: number;
  expensesCount?: number;
  todayIso?: string;
}

interface ExtractedFunctionCall {
  name: string;
  args: {
    amount: number;
    date: string;
    description: string;
    category: ValidCategory;
  };
}

const registerExpenseDeclaration: FunctionDeclaration = {
  name: 'registerExpense',
  description:
    'Registra un nuevo gasto en el presupuesto personal de viajes y turismo en pesos colombianos (COP).',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: {
        type: Type.NUMBER,
        description:
          'Valor numérico del gasto en pesos colombianos (COP), estrictamente mayor a 0. Ejemplo: 50000 o 500.',
      },
      date: {
        type: Type.STRING,
        description:
          'Fecha del gasto en formato ISO estricto YYYY-MM-DD. Si el usuario dice "hoy", usa la fecha actual indicada en el contexto.',
      },
      description: {
        type: Type.STRING,
        description:
          'Descripción breve y clara del gasto realizado (ejemplo: "Almuerzo", "Taxi al aeropuerto").',
      },
      category: {
        type: Type.STRING,
        description:
          'Categoría del gasto. Debe ser exactamente una de estas cinco opciones: "Alimentación", "Transporte", "Guías de Turismo", "Compras personales", "Ingreso a Eventos".',
      },
    },
    required: ['amount', 'date', 'description', 'category'],
  },
};

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function normalizeCategory(raw: unknown): ValidCategory {
  if (typeof raw !== 'string') return 'Alimentación';
  const exact = VALID_EXPENSE_CATEGORIES.find(
    (c) => c.toLowerCase() === raw.trim().toLowerCase()
  );
  if (exact) return exact;

  const lower = raw.toLowerCase();
  if (
    lower.includes('comida') ||
    lower.includes('aliment') ||
    lower.includes('almuerz') ||
    lower.includes('cena') ||
    lower.includes('desayun') ||
    lower.includes('restaur') ||
    lower.includes('café')
  ) {
    return 'Alimentación';
  }
  if (
    lower.includes('transp') ||
    lower.includes('taxi') ||
    lower.includes('bus') ||
    lower.includes('uber') ||
    lower.includes('vuelo') ||
    lower.includes('metro')
  ) {
    return 'Transporte';
  }
  if (
    lower.includes('guía') ||
    lower.includes('guia') ||
    lower.includes('tour') ||
    lower.includes('excur')
  ) {
    return 'Guías de Turismo';
  }
  if (
    lower.includes('evento') ||
    lower.includes('museo') ||
    lower.includes('entrada') ||
    lower.includes('cine') ||
    lower.includes('parque')
  ) {
    return 'Ingreso a Eventos';
  }
  if (
    lower.includes('compra') ||
    lower.includes('ropa') ||
    lower.includes('artesan') ||
    lower.includes('regalo')
  ) {
    return 'Compras personales';
  }
  return 'Alimentación';
}

function normalizeIsoDate(raw: unknown, fallbackIso: string): string {
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallbackIso;
}

function formatCOPServer(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${rounded < 0 ? '-' : ''}$${formatted} COP`;
}

function extractErrorStatusAndMessage(err: unknown): {
  status: number;
  message: string;
  isRetryableCascade: boolean;
} {
  const errObj = err as Record<string, unknown> | null;
  const nestedError =
    errObj && typeof errObj.error === 'object' && errObj.error !== null
      ? (errObj.error as Record<string, unknown>)
      : null;

  const rawStatus =
    (typeof errObj?.status === 'number' && errObj.status) ||
    (typeof errObj?.statusCode === 'number' && errObj.statusCode) ||
    (typeof errObj?.code === 'number' && errObj.code) ||
    (typeof nestedError?.code === 'number' && nestedError.code) ||
    500;

  const message =
    (typeof errObj?.message === 'string' && errObj.message) ||
    (typeof nestedError?.message === 'string' && nestedError.message) ||
    'Error desconocido al consultar el servicio de IA.';

  const lowerMsg = message.toLowerCase();

  let detectedStatus = rawStatus;
  if (
    rawStatus === 429 ||
    lowerMsg.includes('429') ||
    lowerMsg.includes('resource_exhausted') ||
    lowerMsg.includes('quota') ||
    lowerMsg.includes('rate limit')
  ) {
    detectedStatus = 429;
  } else if (
    rawStatus === 503 ||
    lowerMsg.includes('503') ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('high demand') ||
    lowerMsg.includes('overloaded')
  ) {
    detectedStatus = 503;
  } else if (
    rawStatus === 404 ||
    lowerMsg.includes('404') ||
    lowerMsg.includes('not_found') ||
    lowerMsg.includes('not found')
  ) {
    detectedStatus = 404;
  }

  const isRetryableCascade =
    detectedStatus === 429 ||
    detectedStatus === 503 ||
    detectedStatus === 404;

  return {
    status: detectedStatus,
    message,
    isRetryableCascade,
  };
}

function buildSystemInstruction(context: BudgetContextPayload): string {
  const userName =
    typeof context.userName === 'string' && context.userName.trim()
      ? context.userName.trim().slice(0, 50)
      : 'Viajero';
  const baseBudget = Number(context.baseBudget ?? 3500000);
  const totalIncomes = Number(context.totalIncomes ?? 0);
  const effectiveBudget = Number(context.effectiveBudget ?? baseBudget + totalIncomes);
  const totalSpent = Number(context.totalSpent ?? 0);
  const availableBalance = Number(context.availableBalance ?? effectiveBudget - totalSpent);
  const expensesCount = Number(context.expensesCount ?? 0);
  const todayIso =
    typeof context.todayIso === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(context.todayIso)
      ? context.todayIso
      : new Date().toISOString().slice(0, 10);

  return [
    'Eres un asistente inteligente breve, amable y experto en finanzas personales integrado en la aplicación "Mi Presupuesto de Viajes y Turismo".',
    'Responde siempre en español claro y conciso (máximo 2-4 oraciones).',
    `Nombre del usuario actual: ${userName}.`,
    `Fecha actual del usuario: ${todayIso}.`,
    'Estado financiero actual del usuario (en pesos colombianos COP):',
    `- Presupuesto mensual base: ${formatCOPServer(baseBudget)}`,
    `- Ingresos adicionales registrados: ${formatCOPServer(totalIncomes)}`,
    `- Presupuesto total disponible: ${formatCOPServer(effectiveBudget)}`,
    `- Total gastado: ${formatCOPServer(totalSpent)} (${expensesCount} gastos registrados)`,
    `- Saldo disponible para gastar: ${formatCOPServer(availableBalance)}`,
    '',
    'Reglas para registrar gastos con function calling (OBLIGATORIAS):',
    '- Cuando el usuario indique que realizó o pagó un gasto (por ejemplo: "Gasté 500 en comida hoy", "Pagué 45000 de taxi ayer", "Almuerzo por 32 mil") y todos los datos estén claros, DEBES invocar la función registerExpense con amount, date (YYYY-MM-DD), description y category.',
    '- Las únicas categorías válidas son: "Alimentación", "Transporte", "Guías de Turismo", "Compras personales", "Ingreso a Eventos". Asigna la categoría más adecuada.',
    '- Siempre confirma amablemente los datos registrados (monto, categoría, descripción y fecha) antes o después de usar la función.',
    `- Al finalizar un registro con registerExpense, dirígete siempre al usuario por su nombre (ejemplo: "¡Listo, ${userName}! He guardado tu gasto...").`,
    `- Para consultas de compras o si le alcanza para algo, compara explícitamente el gasto solicitado con el saldo disponible actual (${formatCOPServer(availableBalance)}) en el contexto.`,
    '- Si falta el monto o es menor o igual a 0, pídele amablemente el valor exacto antes de llamar a registerExpense.',
    '',
    'Reglas adicionales para archivos multimedia (IMAGEN y AUDIO):',
    '- IMAGEN (ticket, recibo, captura de compra o apunte de gasto): Extrae monto, fecha y descripción. Si la imagen es borrosa, ilegible o algún dato (como el monto, la descripción o la fecha) no se ve o está dudoso, PREGUNTA al usuario antes de guardar. NO inventes datos.',
    '- AUDIO (nota de voz): Transcribe brevemente lo que dijo el usuario en tu respuesta y extrae monto, fecha y descripción. Si falta algún dato, solicita aclaración antes de guardar. NO inventes datos.',
    '- VALIDACIÓN DE DOMINIO: Si la imagen o el audio NO tienen que ver con gastos, compras, recibos o finanzas de Mi Presupuesto, indica claramente que no puedes procesarlo ni registrarlo.',
  ].join('\n');
}

function validateAttachment(raw: unknown): {
  attachment: AttachmentPayload | null;
  error?: string;
} {
  if (raw === undefined || raw === null) {
    return { attachment: null };
  }
  if (typeof raw !== 'object') {
    return { attachment: null, error: 'Formato de archivo adjunto inválido.' };
  }

  const obj = raw as Record<string, unknown>;
  const kind = obj.kind;
  const rawMime = typeof obj.mimeType === 'string' ? obj.mimeType.split(';')[0].trim().toLowerCase() : '';
  const base64Data = typeof obj.base64Data === 'string' ? obj.base64Data.trim() : '';

  if (kind !== 'image' && kind !== 'audio') {
    return { attachment: null, error: 'Tipo de archivo no soportado (solo imagen o audio).' };
  }

  if (!base64Data || base64Data.length > 10 * 1024 * 1024) {
    return {
      attachment: null,
      error: 'El archivo adjunto está vacío o supera el tamaño máximo permitido.',
    };
  }

  if (kind === 'image' && !ALLOWED_IMAGE_MIMES.has(rawMime)) {
    return {
      attachment: null,
      error: `Formato de imagen no compatible (${rawMime || 'desconocido'}). Usa JPG, PNG o WebP.`,
    };
  }

  if (kind === 'audio' && !ALLOWED_AUDIO_MIMES.has(rawMime)) {
    return {
      attachment: null,
      error: `Formato de audio no compatible (${rawMime || 'desconocido'}). Usa WebM, MP3, WAV, OGG o M4A.`,
    };
  }

  return {
    attachment: {
      kind,
      mimeType: rawMime === 'image/jpg' ? 'image/jpeg' : rawMime,
      base64Data,
    },
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const body = req.body as {
      message?: unknown;
      history?: unknown;
      budgetContext?: unknown;
      attachment?: unknown;
    };

    const userMessage =
      typeof body?.message === 'string' ? body.message.trim() : '';
    const { attachment, error: attachmentError } = validateAttachment(
      body?.attachment
    );

    if (attachmentError) {
      res.status(400).json({ error: attachmentError, status: 400 });
      return;
    }

    if (!userMessage && !attachment) {
      res.status(400).json({
        error: 'El mensaje no puede estar vacío.',
        status: 400,
      });
      return;
    }

    if (userMessage.length > 1500) {
      res.status(400).json({
        error: 'El mensaje excede el límite máximo de 1500 caracteres.',
        status: 400,
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY no está configurada en el servidor. Configúrala en Settings > Secrets.',
        status: 500,
      });
      return;
    }

    const budgetContext: BudgetContextPayload =
      body?.budgetContext && typeof body.budgetContext === 'object'
        ? (body.budgetContext as BudgetContextPayload)
        : {};

    const userName =
      typeof budgetContext.userName === 'string' && budgetContext.userName.trim()
        ? budgetContext.userName.trim()
        : 'Viajero';

    const fallbackIso =
      typeof budgetContext.todayIso === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(budgetContext.todayIso)
        ? budgetContext.todayIso
        : new Date().toISOString().slice(0, 10);

    const safeHistory: ChatHistoryTurn[] = Array.isArray(body?.history)
      ? body.history
          .filter(
            (item): item is ChatHistoryTurn =>
              Boolean(item) &&
              typeof item === 'object' &&
              ((item as ChatHistoryTurn).role === 'user' ||
                (item as ChatHistoryTurn).role === 'assistant') &&
              typeof (item as ChatHistoryTurn).text === 'string' &&
              (item as ChatHistoryTurn).text.trim().length > 0
          )
          .slice(-12)
      : [];

    const currentTurnParts: Part[] = [];
    if (attachment) {
      currentTurnParts.push({
        inlineData: {
          mimeType: attachment.mimeType,
          data: attachment.base64Data,
        },
      });
    }

    const effectivePrompt =
      userMessage ||
      (attachment?.kind === 'image'
        ? 'Analiza esta imagen (ticket, recibo, captura de compra o apunte). Si corresponde a un gasto de Mi Presupuesto, extrae monto, fecha y descripción sin inventar datos; si falta algún dato o está borroso, pregúntame antes de guardar. Si no tiene relación con gastos o finanzas, indícamelo.'
        : 'Escucha y transcribe esta nota de voz. Si describe un gasto de Mi Presupuesto, extrae monto, fecha y descripción sin inventar datos; si falta información, pídeme aclaración antes de guardar. Si no tiene relación con gastos o finanzas, indícamelo.');

    currentTurnParts.push({ text: effectivePrompt });

    const contents: Content[] = [
      ...safeHistory.map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      {
        role: 'user',
        parts: currentTurnParts,
      },
    ];

    const systemInstruction = buildSystemInstruction(budgetContext);
    const triedModels: string[] = [];
    let lastErrorStatus = 500;
    let lastErrorMessage = 'No se pudo obtener respuesta del asistente.';

    for (const modelName of MODEL_CASCADE) {
      triedModels.push(modelName);
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: [registerExpenseDeclaration] }],
          },
        });

        // Robust manual extraction from response.candidates[0].content.parts
        const candidateParts: Part[] =
          response.candidates?.[0]?.content?.parts ?? [];

        const textChunks: string[] = [];
        const extractedCalls: ExtractedFunctionCall[] = [];

        for (const part of candidateParts) {
          const isThought = Boolean((part as { thought?: boolean }).thought);
          if (typeof part.text === 'string' && part.text.trim() && !isThought) {
            textChunks.push(part.text.trim());
          }

          if (part.functionCall && part.functionCall.name === 'registerExpense') {
            const rawArgs = (part.functionCall.args ?? {}) as Record<
              string,
              unknown
            >;
            const amount = Number(rawArgs.amount);
            if (!Number.isNaN(amount) && amount > 0) {
              const description =
                typeof rawArgs.description === 'string' &&
                rawArgs.description.trim()
                  ? rawArgs.description.trim()
                  : 'Gasto registrado por asistente';
              const category = normalizeCategory(rawArgs.category);
              const date = normalizeIsoDate(rawArgs.date, fallbackIso);

              extractedCalls.push({
                name: 'registerExpense',
                args: {
                  amount: Math.round(amount),
                  date,
                  description,
                  category,
                },
              });
            }
          }
        }

        let replyText = textChunks.join('\n').trim();

        if (!replyText && extractedCalls.length > 0) {
          const firstCall = extractedCalls[0].args;
          replyText = `¡Listo, ${userName}! He guardado tu gasto de ${formatCOPServer(firstCall.amount)} en ${firstCall.category} ("${firstCall.description}") con fecha ${firstCall.date}.`;
        } else if (!replyText && typeof response.text === 'string') {
          replyText = response.text.trim();
        }

        if (!replyText) {
          replyText =
            'Recibí tu mensaje. ¿Podrías confirmarme el monto, la fecha y la descripción del gasto para registrarlo?';
        }

        res.status(200).json({
          text: replyText,
          functionCalls: extractedCalls,
          modelUsed: modelName,
          triedModels,
        });
        return;
      } catch (err) {
        const parsed = extractErrorStatusAndMessage(err);
        lastErrorStatus = parsed.status;
        lastErrorMessage = parsed.message;
        console.warn(
          `[Assistant] Model ${modelName} failed with status ${parsed.status}: ${parsed.message}`
        );

        if (!parsed.isRetryableCascade) {
          break;
        }
      }
    }

    res.status(lastErrorStatus).json({
      error: lastErrorMessage,
      status: lastErrorStatus,
      triedModels,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
