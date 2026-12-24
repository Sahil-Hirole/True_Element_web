import type { Server as HttpServer, IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import {
  GoogleGenAI,
  Modality,
  type LiveServerMessage,
} from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';
import { PRODUCTS, type Product } from '../src/data/catalog.ts';
import { cosineSimilarity } from '../src/utils/storeLogic.ts';

const USER_AGENT_HEADERS = { 'User-Agent': 'aistudio-build' };

export function hasGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0 && key !== 'MY_GEMINI_API_KEY');
}

function getApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}

let _ai: GoogleGenAI | null = null;
let _imageBetaAi: GoogleGenAI | null = null;
let _decisionsAi: GoogleGenAI | null = null;
let _audioAi: GoogleGenAI | null = null;
let _liveAi: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!_ai) {
    _ai = new GoogleGenAI({
      apiKey: getApiKey(),
      httpOptions: { headers: USER_AGENT_HEADERS },
    });
  }
  return _ai;
}

function getImageBetaAi(): GoogleGenAI {
  if (!_imageBetaAi) {
    _imageBetaAi = new GoogleGenAI({
      apiKey: getApiKey(),
      apiVersion: 'v1beta',
      httpOptions: { timeout: 300_000, headers: USER_AGENT_HEADERS },
    });
  }
  return _imageBetaAi;
}

function getDecisionsAi(): GoogleGenAI {
  if (!_decisionsAi) {
    _decisionsAi = new GoogleGenAI({
      apiKey: getApiKey(),
      apiVersion: 'v1beta',
      httpOptions: { headers: USER_AGENT_HEADERS },
    });
  }
  return _decisionsAi;
}

function getAudioAi(): GoogleGenAI {
  if (!_audioAi) {
    _audioAi = new GoogleGenAI({
      apiKey: getApiKey(),
      apiVersion: 'v1beta',
      httpOptions: { headers: USER_AGENT_HEADERS },
    });
  }
  return _audioAi;
}

function getLiveAi(): GoogleGenAI {
  if (!_liveAi) {
    _liveAi = new GoogleGenAI({
      apiKey: getApiKey(),
      apiVersion: 'v1beta',
      httpOptions: { headers: USER_AGENT_HEADERS },
    });
  }
  return _liveAi;
}

export function extractApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch = raw.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;
  return {
    status,
    message: raw.slice(0, 320),
  };
}

export async function generateLayeredSvg(prompt: string): Promise<{
  svg: string;
  previewDataUrl?: string;
}> {
  if (!hasGeminiKey()) {
    throw new Error(
      'GEMINI_API_KEY is not configured in this environment. Add a paid API key in Settings > Secrets to generate new layered SVGs with gemini-nano-banana-3.',
    );
  }

  const imageBetaAi = getImageBetaAi();
  const interaction = (await imageBetaAi.interactions.create({
    model: 'gemini-nano-banana-3',
    input: prompt,
    stream: false,
    generation_config: {
      image_config: { task: 'svg_layering' },
      thinking_level: 'medium',
    },
    store: false,
  } as unknown as Parameters<typeof imageBetaAi.interactions.create>[0])) as unknown as {
    status?: string;
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; mime_type?: string }>;
    }>;
    output_image?: { data?: string; mime_type?: string };
  };

  let svg = '';
  let previewDataUrl: string | undefined;

  for (const step of interaction.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'image' && block.data) {
          const mime = block.mime_type || 'image/png';
          if (mime === 'image/svg+xml') {
            svg = Buffer.from(block.data, 'base64').toString('utf-8');
          } else {
            previewDataUrl = `data:${mime};base64,${block.data}`;
          }
        }
      }
    }
  }

  if (!svg && interaction.output_image?.data) {
    const mime = interaction.output_image.mime_type || 'image/png';
    if (mime === 'image/svg+xml') {
      svg = Buffer.from(interaction.output_image.data, 'base64').toString('utf-8');
    } else {
      previewDataUrl = `data:${mime};base64,${interaction.output_image.data}`;
    }
  }

  if (!svg) {
    throw new Error(
      `No image/svg+xml layer output was returned (status: ${interaction.status ?? 'unknown'}).`,
    );
  }

  return { svg, previewDataUrl };
}

export async function evaluateNutritionGoal(inputText: string): Promise<{
  isHighProteinFit: { probability: number; confidence: number } | null;
  recommendedCategory: {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
  } | null;
  proteinDensityScore: {
    score: number;
    normalized: number;
    topLabel?: string;
    confidence: number;
  } | null;
}> {
  if (!hasGeminiKey()) {
    throw new Error(
      'GEMINI_API_KEY is not configured in this environment. Set it in Settings > Secrets to run Gemini Decision 2 evaluations.',
    );
  }

  const decisionsAi = getDecisionsAi();
  const criteria = [
    'Light snack or carb base (low protein focus)',
    'Balanced everyday breakfast with moderate fibre & protein',
    'High-protein meal or post-workout fuel',
    'Maximum plant-protein density (28g+ protein per 100g)',
  ];

  const result = await decisionsAi.decisions.create({
    model: 'gemini-decision-2',
    input: inputText,
    questions: {
      is_high_protein_fit: {
        type: 'noul',
        instructions:
          'Does the user goal or product request specifically prioritize high protein intake or muscle recovery?',
        criteria: {
          true_description: 'Mentions protein, workout recovery, lean muscle, high-protein breakfast, or dense seeds.',
          false_description: 'General snacking, dessert, or unrelated inquiry without protein focus.',
        },
      },
      recommended_category: {
        type: 'choice',
        instructions:
          'Which True Elements product category best matches the user request?',
        criteria: {
          high_protein_muesli: 'Crunchy breakfast cereal bowls with fruit, nuts, cocoa, or muesli clusters.',
          oats: 'Warm oatmeal, savoury Asian meals, overnight oats, or blended oat shakes.',
          super_seeds: 'High-protein seed mixes, pumpkin, watermelon, or omega-3 flax toppings.',
          granola: 'Baked crunchy oat clusters with nuts and dark cocoa.',
          other: 'Outside these four categories.',
        },
      },
      protein_density_score: {
        type: 'score',
        instructions:
          'Rate the protein intensity requested by this goal from 0 (light snack) to 3 (maximum plant-protein density).',
        criteria,
      },
    },
  });

  if (!result.answers) {
    throw new Error('Decisions API returned no answers for this input.');
  }

  const noulAns = result.answers.is_high_protein_fit;
  const choiceAns = result.answers.recommended_category;
  const scoreAns = result.answers.protein_density_score;

  return {
    isHighProteinFit:
      noulAns?.type === 'noul'
        ? { probability: noulAns.noul, confidence: noulAns.confidence }
        : null,
    recommendedCategory:
      choiceAns?.type === 'choice'
        ? {
            choice: choiceAns.choice,
            confidence: choiceAns.confidence,
            probabilities: choiceAns.probabilities,
          }
        : null,
    proteinDensityScore:
      scoreAns?.type === 'score'
        ? {
            score: scoreAns.score,
            normalized: scoreAns.score / (criteria.length - 1),
            topLabel: Object.entries(scoreAns.probabilities)
              .sort(([, a], [, b]) => b - a)[0]?.[0]
              ? scoreAns.legend[
                  Object.entries(scoreAns.probabilities).sort(
                    ([, a], [, b]) => b - a,
                  )[0][0]
                ]
              : undefined,
            confidence: scoreAns.confidence,
          }
        : null,
  };
}

let cachedProductVectors: Map<string, number[]> | null = null;

async function ensureCatalogEmbeddings(): Promise<Map<string, number[]>> {
  if (cachedProductVectors && cachedProductVectors.size === PRODUCTS.length) {
    return cachedProductVectors;
  }

  const ai = getAi();
  const texts = PRODUCTS.map(
    (p) =>
      `${p.name}. Category: ${p.category}. Pack: ${p.packSize}. Highlight: ${p.proteinHighlight}. Price: ₹${p.price}. ${p.description}`,
  );

  const result = await ai.models.embedContent({
    model: 'gemini-embedding-2',
    contents: texts,
  });

  const map = new Map<string, number[]>();
  const embeddings = result.embeddings ?? [];
  PRODUCTS.forEach((p, idx) => {
    const vec = embeddings[idx]?.values;
    if (Array.isArray(vec) && vec.length > 0) {
      map.set(p.id, vec);
    }
  });
  cachedProductVectors = map;
  return map;
}

export async function semanticSearchCatalog(query: {
  text?: string;
  imageBase64?: string;
  imageMimeType?: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<Array<{ product: Product; score: number }>> {
  if (!hasGeminiKey()) {
    throw new Error(
      'GEMINI_API_KEY is not configured in this environment. Set it in Settings > Secrets to run multimodal semantic matching with gemini-embedding-2.',
    );
  }

  const contents: Array<
    string | { inlineData: { data: string; mimeType: string } }
  > = [];
  if (query.text && query.text.trim().length > 0) {
    contents.push(query.text.trim());
  }
  if (query.imageBase64 && query.imageMimeType) {
    contents.push({
      inlineData: {
        data: query.imageBase64,
        mimeType: query.imageMimeType,
      },
    });
  }
  if (query.audioBase64 && query.audioMimeType) {
    contents.push({
      inlineData: {
        data: query.audioBase64,
        mimeType: query.audioMimeType,
      },
    });
  }

  if (contents.length === 0) {
    throw new Error('Provide a search query, image, or audio clip.');
  }

  const ai = getAi();
  const [queryRes, productVectors] = await Promise.all([
    ai.models.embedContent({
      model: 'gemini-embedding-2',
      contents,
    }),
    ensureCatalogEmbeddings(),
  ]);

  const queryVec = queryRes.embeddings?.[0]?.values;
  if (!queryVec || queryVec.length === 0) {
    throw new Error('No embedding vector returned for search query.');
  }

  return PRODUCTS.map((product) => {
    const prodVec = productVectors.get(product.id) ?? [];
    return {
      product,
      score: cosineSimilarity(queryVec, prodVec),
    };
  }).sort((a, b) => b.score - a.score);
}

export async function transcribeAudioClip(
  audioBase64: string,
  mimeType: string,
  prompt = 'Transcribe this audio accurately.',
): Promise<string> {
  if (!hasGeminiKey()) {
    throw new Error(
      'GEMINI_API_KEY is not configured in this environment. Set it in Settings > Secrets to transcribe audio with gemini-3.5-transcribe.',
    );
  }

  const audioAi = getAudioAi();
  const interaction = await audioAi.interactions.create({
    model: 'gemini-3.5-transcribe',
    input: [
      {
        type: 'audio',
        data: audioBase64,
        mime_type: mimeType,
      },
      {
        type: 'text',
        text: prompt,
      },
    ],
    store: false,
  });

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new Error('No transcript text was returned.');
  }
  return text;
}

export function attachLiveWebSockets(httpServer: HttpServer): void {
  const wssTranslate = new WebSocketServer({ noServer: true });
  const wssTranscribe = new WebSocketServer({ noServer: true });

  httpServer.on(
    'upgrade',
    (req: IncomingMessage, socket: Duplex, head: Buffer) => {
      const host = req.headers.host || 'localhost';
      const url = new URL(req.url || '/', `http://${host}`);
      if (url.pathname === '/ws/translate') {
        wssTranslate.handleUpgrade(req, socket, head, (ws) => {
          wssTranslate.emit('connection', ws, req);
        });
      } else if (url.pathname === '/ws/transcribe') {
        wssTranscribe.handleUpgrade(req, socket, head, (ws) => {
          wssTranscribe.emit('connection', ws, req);
        });
      }
    },
  );

  wssTranslate.on('connection', async (clientWs: WebSocket, req: IncomingMessage) => {
    if (!hasGeminiKey()) {
      clientWs.send(
        JSON.stringify({
          error:
            'GEMINI_API_KEY is not configured in this environment. Set it in Settings > Secrets to stream live translation with gemini-4-live-translate.',
        }),
      );
      clientWs.close();
      return;
    }

    const host = req.headers.host || 'localhost';
    const url = new URL(req.url || '/', `http://${host}`);
    const targetLanguageCode = url.searchParams.get('target') || 'hi';
    const voiceName = url.searchParams.get('voice');

    let session: Awaited<ReturnType<ReturnType<typeof getLiveAi>['live']['connect']>> | null =
      null;

    try {
      const liveAi = getLiveAi();
      const config: Record<string, unknown> = {
        responseModalities: [Modality.AUDIO],
        inputAudioTranscription: {},
        outputAudioTranscription: {},
        translationConfig: {
          targetLanguageCode,
          echoTargetLanguage: false,
        },
      };
      if (voiceName && voiceName !== 'mirror') {
        config.speechConfig = {
          voiceConfig: { prebuiltVoiceConfig: { voiceName } },
        };
      }

      session = await liveAi.live.connect({
        model: 'gemini-4-live-translate',
        config: config as Parameters<typeof liveAi.live.connect>[0]['config'],
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== clientWs.OPEN) return;
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ inputTranscript: content.inputTranscription.text }),
              );
            }
            if (content?.outputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ outputTranscript: content.outputTranscription.text }),
              );
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
              }
            }
            if (content?.interrupted) {
              clientWs.send(JSON.stringify({ interrupted: true }));
            }
          },
          onerror: (err: unknown) => {
            if (clientWs.readyState === clientWs.OPEN) {
              clientWs.send(
                JSON.stringify({ error: extractApiError(err).message }),
              );
            }
          },
        },
      });

      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ ready: true, targetLanguageCode }));
      }
    } catch (err) {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ error: extractApiError(err).message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string };
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      } catch {
        // Ignore malformed PCM frames
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
    });
  });

  wssTranscribe.on('connection', async (clientWs: WebSocket) => {
    if (!hasGeminiKey()) {
      clientWs.send(
        JSON.stringify({
          error:
            'GEMINI_API_KEY is not configured in this environment. Set it in Settings > Secrets to stream live transcription with gemini-3.5-transcribe-live.',
        }),
      );
      clientWs.close();
      return;
    }

    let session: Awaited<ReturnType<ReturnType<typeof getLiveAi>['live']['connect']>> | null =
      null;

    try {
      const liveAi = getLiveAi();
      session = await liveAi.live.connect({
        model: 'gemini-3.5-transcribe-live',
        config: {
          responseModalities: [Modality.TEXT],
          inputAudioTranscription: {
            languageCodes: [],
          },
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            if (clientWs.readyState !== clientWs.OPEN) return;
            const content = message.serverContent;
            if (content?.interimInputTranscription?.text) {
              clientWs.send(
                JSON.stringify({
                  interimTranscript: content.interimInputTranscription.text,
                }),
              );
            }
            if (content?.inputTranscription?.text) {
              clientWs.send(
                JSON.stringify({ transcript: content.inputTranscription.text }),
              );
            }
          },
          onerror: (err: unknown) => {
            if (clientWs.readyState === clientWs.OPEN) {
              clientWs.send(
                JSON.stringify({ error: extractApiError(err).message }),
              );
            }
          },
        },
      });

      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ ready: true }));
      }
    } catch (err) {
      if (clientWs.readyState === clientWs.OPEN) {
        clientWs.send(JSON.stringify({ error: extractApiError(err).message }));
        clientWs.close();
      }
      return;
    }

    clientWs.on('message', (raw) => {
      if (!session) return;
      try {
        const parsed = JSON.parse(raw.toString()) as { audio?: string };
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        }
      } catch {
        // Ignore malformed PCM frames
      }
    });

    clientWs.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
    });
  });
}
