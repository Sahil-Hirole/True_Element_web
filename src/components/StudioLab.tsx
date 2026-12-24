import { useCallback, useEffect, useRef, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  FileAudio,
  Languages,
  Layers,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  generateSvgLayers,
  transcribeUploadedAudio,
} from '../utils/api.ts';
import {
  STARTER_PACKAGING_SVG,
  base64PcmToFloat32,
  downsampleFloat32,
  fileToBase64,
  pcmFloat32ToBase64,
} from '../utils/mediaHelpers.ts';

type StudioTab = 'layers' | 'translate' | 'transcribe';

interface SvgLayerMeta {
  index: number;
  id: string;
  label: string;
  visible: boolean;
  primaryFill: string | null;
}

interface SvgTextMeta {
  index: number;
  value: string;
}

const TARGET_LANGUAGES = [
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'mr', label: 'Marathi (मराठी)' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'kn', label: 'Kannada (ಕನ್ನಡ)' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'ja', label: 'Japanese' },
];

const VOICE_PRESETS = [
  { id: 'mirror', label: 'Mirror Speaker' },
  { id: 'Kore', label: 'Kore' },
  { id: 'Zephyr', label: 'Zephyr' },
  { id: 'Puck', label: 'Puck' },
];

function parseSanitizedSvg(rawSvg: string): SVGSVGElement | null {
  const clean = DOMPurify.sanitize(rawSvg, { USE_PROFILES: { svg: true } });
  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, 'image/svg+xml');
  const svg = doc.documentElement;
  if (!svg || svg.tagName.toLowerCase() !== 'svg') return null;
  return svg as unknown as SVGSVGElement;
}

function inspectSvg(svgMarkup: string): {
  layers: SvgLayerMeta[];
  texts: SvgTextMeta[];
} {
  const svg = parseSanitizedSvg(svgMarkup);
  if (!svg) return { layers: [], texts: [] };

  const groupNodes = Array.from(svg.children).filter(
    (el) => el.tagName.toLowerCase() === 'g',
  );
  const layers: SvgLayerMeta[] = groupNodes.map((g, idx) => {
    const id = g.getAttribute('id') || `layer-${idx + 1}`;
    const label = g.getAttribute('data-layer-name') || id;
    const styleAttr = g.getAttribute('style') || '';
    const hidden =
      g.getAttribute('display') === 'none' || /display\s*:\s*none/i.test(styleAttr);
    const fillShape = g.querySelector('[fill]:not([fill="none"])');
    const fill = fillShape?.getAttribute('fill') ?? null;
    return {
      index: idx,
      id,
      label,
      visible: !hidden,
      primaryFill: fill && /^#[0-9a-f]{3,8}$/i.test(fill) ? fill : null,
    };
  });

  const textNodes = Array.from(svg.querySelectorAll('text'));
  const texts: SvgTextMeta[] = textNodes.map((t, idx) => ({
    index: idx,
    value: t.textContent ?? '',
  }));

  return { layers, texts };
}

function mutateSanitizedSvg(
  svgMarkup: string,
  mutator: (svg: SVGSVGElement) => void,
): string {
  const svg = parseSanitizedSvg(svgMarkup);
  if (!svg) return svgMarkup;
  mutator(svg);
  const serialized = new XMLSerializer().serializeToString(svg);
  return DOMPurify.sanitize(serialized, { USE_PROFILES: { svg: true } });
}

export function StudioLab() {
  const [activeTab, setActiveTab] = useState<StudioTab>('layers');

  // Tab 1: Editable SVG Layers
  const [svgPrompt, setSvgPrompt] = useState(
    'True Elements Dark Chocolate Muesli pouch label with cereal bowl and seed badges on clean warm layers',
  );
  const [svgMarkup, setSvgMarkup] = useState<string>(() =>
    DOMPurify.sanitize(STARTER_PACKAGING_SVG, { USE_PROFILES: { svg: true } }),
  );
  const [svgPreviewUrl, setSvgPreviewUrl] = useState<string | null>(null);
  const [svgLoading, setSvgLoading] = useState(false);
  const [svgError, setSvgError] = useState<string | null>(null);
  const svgMountRef = useRef<HTMLDivElement | null>(null);

  // Tab 2: Live Translation
  const [targetLang, setTargetLang] = useState('hi');
  const [voicePreset, setVoicePreset] = useState('mirror');
  const [translateActive, setTranslateActive] = useState(false);
  const [translateStatus, setTranslateStatus] = useState<string>('Idle');
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [inputTranscript, setInputTranscript] = useState('');
  const [outputTranscript, setOutputTranscript] = useState('');

  const translateWsRef = useRef<WebSocket | null>(null);
  const translateMicCtxRef = useRef<AudioContext | null>(null);
  const translatePlayCtxRef = useRef<AudioContext | null>(null);
  const translateStreamRef = useRef<MediaStream | null>(null);
  const nextPlayTimeRef = useRef(0);

  // Tab 3: Transcribe Audio
  const [transcribeActive, setTranscribeActive] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [transcribeError, setTranscribeError] = useState<string | null>(null);
  const [clipLoading, setClipLoading] = useState(false);
  const [clipTranscript, setClipTranscript] = useState('');

  const transcribeWsRef = useRef<WebSocket | null>(null);
  const transcribeMicCtxRef = useRef<AudioContext | null>(null);
  const transcribeStreamRef = useRef<MediaStream | null>(null);
  const audioUploadRef = useRef<HTMLInputElement | null>(null);

  const svgInfo = inspectSvg(svgMarkup);

  // Mount sanitized SVG via DOM node insertion (no dangerouslySetInnerHTML)
  useEffect(() => {
    const container = svgMountRef.current;
    if (!container) return;
    const svg = parseSanitizedSvg(svgMarkup);
    if (!svg) return;
    svg.setAttribute('class', 'h-full w-full max-h-[380px] object-contain');
    const imported = document.importNode(svg, true);
    container.replaceChildren(imported);
  }, [svgMarkup, activeTab]);

  const stopTranslateSession = useCallback(() => {
    if (translateWsRef.current) {
      translateWsRef.current.close();
      translateWsRef.current = null;
    }
    if (translateMicCtxRef.current) {
      void translateMicCtxRef.current.close();
      translateMicCtxRef.current = null;
    }
    if (translatePlayCtxRef.current) {
      void translatePlayCtxRef.current.close();
      translatePlayCtxRef.current = null;
    }
    if (translateStreamRef.current) {
      translateStreamRef.current.getTracks().forEach((t) => t.stop());
      translateStreamRef.current = null;
    }
    nextPlayTimeRef.current = 0;
    setTranslateActive(false);
    setTranslateStatus('Idle');
  }, []);

  const stopTranscribeSession = useCallback(() => {
    if (transcribeWsRef.current) {
      transcribeWsRef.current.close();
      transcribeWsRef.current = null;
    }
    if (transcribeMicCtxRef.current) {
      void transcribeMicCtxRef.current.close();
      transcribeMicCtxRef.current = null;
    }
    if (transcribeStreamRef.current) {
      transcribeStreamRef.current.getTracks().forEach((t) => t.stop());
      transcribeStreamRef.current = null;
    }
    setTranscribeActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopTranslateSession();
      stopTranscribeSession();
    };
  }, [stopTranscribeSession, stopTranslateSession]);

  const handleGenerateSvg = async () => {
    if (svgPrompt.trim().length < 3) {
      setSvgError('Describe the layered label or bowl graphic you want to create.');
      return;
    }
    setSvgLoading(true);
    setSvgError(null);
    const res = await generateSvgLayers(svgPrompt.trim());
    setSvgLoading(false);
    if (res.error || !res.svg) {
      setSvgError(res.error || 'Could not generate layered SVG.');
      return;
    }
    setSvgMarkup(DOMPurify.sanitize(res.svg, { USE_PROFILES: { svg: true } }));
    setSvgPreviewUrl(res.previewDataUrl ?? null);
  };

  const toggleSvgLayer = (layerIdx: number) => {
    setSvgMarkup((prev) =>
      mutateSanitizedSvg(prev, (svg) => {
        const groups = Array.from(svg.children).filter(
          (el) => el.tagName.toLowerCase() === 'g',
        );
        const target = groups[layerIdx];
        if (!target) return;
        const hidden = target.getAttribute('display') === 'none';
        if (hidden) target.removeAttribute('display');
        else target.setAttribute('display', 'none');
      }),
    );
  };

  const moveSvgLayer = (layerIdx: number, dir: -1 | 1) => {
    setSvgMarkup((prev) =>
      mutateSanitizedSvg(prev, (svg) => {
        const groups = Array.from(svg.children).filter(
          (el) => el.tagName.toLowerCase() === 'g',
        );
        const targetIdx = layerIdx + dir;
        if (targetIdx < 0 || targetIdx >= groups.length) return;
        const moving = groups[layerIdx];
        const anchor = groups[targetIdx];
        if (dir === -1) {
          svg.insertBefore(moving, anchor);
        } else {
          svg.insertBefore(anchor, moving);
        }
      }),
    );
  };

  const updateSvgLayerColor = (layerIdx: number, hexColor: string) => {
    setSvgMarkup((prev) =>
      mutateSanitizedSvg(prev, (svg) => {
        const groups = Array.from(svg.children).filter(
          (el) => el.tagName.toLowerCase() === 'g',
        );
        const target = groups[layerIdx];
        const firstFilled = target?.querySelector('[fill]:not([fill="none"])');
        if (firstFilled) {
          firstFilled.setAttribute('fill', hexColor);
        }
      }),
    );
  };

  const updateSvgText = (textIdx: number, nextValue: string) => {
    setSvgMarkup((prev) =>
      mutateSanitizedSvg(prev, (svg) => {
        const texts = Array.from(svg.querySelectorAll('text'));
        if (texts[textIdx]) {
          texts[textIdx].textContent = nextValue;
        }
      }),
    );
  };

  const handleDownloadSvg = () => {
    const clean = DOMPurify.sanitize(svgMarkup, { USE_PROFILES: { svg: true } });
    const blob = new Blob([clean], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'true-elements-layered-pack.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  const startLiveTranslation = async () => {
    setTranslateError(null);
    setInputTranscript('');
    setOutputTranscript('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      translateStreamRef.current = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws/translate?target=${encodeURIComponent(
        targetLang,
      )}&voice=${encodeURIComponent(voicePreset)}`;
      const ws = new WebSocket(wsUrl);
      translateWsRef.current = ws;

      const playCtx = new AudioContext({ sampleRate: 24000 });
      translatePlayCtxRef.current = playCtx;
      nextPlayTimeRef.current = playCtx.currentTime;

      const micCtx = new AudioContext();
      translateMicCtxRef.current = micCtx;
      const source = micCtx.createMediaStreamSource(stream);
      const processor = micCtx.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (ev) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const raw = ev.inputBuffer.getChannelData(0);
        const down = downsampleFloat32(raw, micCtx.sampleRate, 16000);
        const b64 = pcmFloat32ToBase64(down);
        ws.send(JSON.stringify({ audio: b64 }));
      };

      source.connect(processor);
      processor.connect(micCtx.destination);

      setTranslateActive(true);
      setTranslateStatus('Connecting…');

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            ready?: boolean;
            error?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            audio?: string;
            interrupted?: boolean;
          };
          if (msg.error) {
            setTranslateError(msg.error);
            stopTranslateSession();
            return;
          }
          if (msg.ready) {
            setTranslateStatus('Listening & translating');
          }
          if (msg.inputTranscript) {
            setInputTranscript((prev) => `${prev}${msg.inputTranscript}`);
          }
          if (msg.outputTranscript) {
            setOutputTranscript((prev) => `${prev}${msg.outputTranscript}`);
          }
          if (msg.interrupted) {
            nextPlayTimeRef.current = playCtx.currentTime;
          }
          if (msg.audio) {
            const floatSamples = base64PcmToFloat32(msg.audio);
            if (floatSamples.length > 0) {
              const audioBuf = playCtx.createBuffer(1, floatSamples.length, 24000);
              audioBuf.getChannelData(0).set(floatSamples);
              const node = playCtx.createBufferSource();
              node.buffer = audioBuf;
              node.connect(playCtx.destination);
              const startAt = Math.max(playCtx.currentTime, nextPlayTimeRef.current);
              node.start(startAt);
              nextPlayTimeRef.current = startAt + audioBuf.duration;
            }
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onerror = () => {
        setTranslateError('Live translation WebSocket connection failed.');
        stopTranslateSession();
      };
    } catch (err) {
      setTranslateError(
        err instanceof Error ? err.message : 'Microphone permission denied.',
      );
      stopTranslateSession();
    }
  };

  const startLiveTranscription = async () => {
    setTranscribeError(null);
    setLiveTranscript('');
    setInterimTranscript('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      transcribeStreamRef.current = stream;

      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws/transcribe`);
      transcribeWsRef.current = ws;

      const micCtx = new AudioContext();
      transcribeMicCtxRef.current = micCtx;
      const source = micCtx.createMediaStreamSource(stream);
      const processor = micCtx.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (ev) => {
        if (ws.readyState !== WebSocket.OPEN) return;
        const raw = ev.inputBuffer.getChannelData(0);
        const down = downsampleFloat32(raw, micCtx.sampleRate, 16000);
        ws.send(JSON.stringify({ audio: pcmFloat32ToBase64(down) }));
      };

      source.connect(processor);
      processor.connect(micCtx.destination);
      setTranscribeActive(true);

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data)) as {
            error?: string;
            interimTranscript?: string;
            transcript?: string;
          };
          if (msg.error) {
            setTranscribeError(msg.error);
            stopTranscribeSession();
            return;
          }
          if (typeof msg.interimTranscript === 'string') {
            setInterimTranscript(msg.interimTranscript);
          }
          if (typeof msg.transcript === 'string') {
            setLiveTranscript((prev) => `${prev}${msg.transcript} `);
            setInterimTranscript('');
          }
        } catch {
          // Ignore
        }
      };

      ws.onerror = () => {
        setTranscribeError('Live transcription WebSocket connection failed.');
        stopTranscribeSession();
      };
    } catch (err) {
      setTranscribeError(
        err instanceof Error ? err.message : 'Microphone permission denied.',
      );
      stopTranscribeSession();
    }
  };

  const handleClipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTranscribeError(null);
    setClipLoading(true);
    try {
      const base64 = await fileToBase64(file);
      const res = await transcribeUploadedAudio({
        data: base64,
        mimeType: file.type || 'audio/mpeg',
      });
      if (res.error) {
        setTranscribeError(res.error);
      } else {
        setClipTranscript(res.transcript ?? '');
      }
    } finally {
      setClipLoading(false);
    }
  };

  return (
    <section
      id="studio-lab"
      data-testid="studio-lab"
      aria-label="True Elements Creative and Voice Studio"
      className="border-t border-[var(--te-border)] bg-[var(--te-alt-section)] py-16 text-[var(--te-ink)] transition-colors duration-300 md:py-24"
    >
      <div className="mx-auto max-w-[1280px] px-5 md:px-10">
        <div className="flex flex-col gap-5 border-b border-[var(--te-border)] pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[560px]">
            <p className="font-mono-tech text-[11.5px] uppercase tracking-[0.14em] text-[var(--te-berry)]">
              Packaging, Voice &amp; Language Lab
            </p>
            <h2 className="mt-2 text-[32px] font-bold leading-[1.08] tracking-[-0.02em] md:text-[40px]">
              Label Studio &amp; Multilingual Kitchen Concierge
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[var(--te-muted-ink)]">
              Edit vector packaging layers live, translate pantry guidance across Indian &amp; global languages, or transcribe kitchen voice notes.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Studio Lab tools"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'layers'}
              data-testid="tab-layers"
              onClick={() => setActiveTab('layers')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'layers'
                  ? 'bg-[var(--te-ink)] text-[var(--te-paper)]'
                  : 'border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Create Editable Layers
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'translate'}
              data-testid="tab-translate"
              onClick={() => setActiveTab('translate')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'translate'
                  ? 'bg-[var(--te-ink)] text-[var(--te-paper)]'
                  : 'border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              Live Translation
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transcribe'}
              data-testid="tab-transcribe"
              onClick={() => setActiveTab('transcribe')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'transcribe'
                  ? 'bg-[var(--te-ink)] text-[var(--te-paper)]'
                  : 'border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-muted-ink)] hover:text-[var(--te-ink)]'
              }`}
            >
              <FileAudio className="h-3.5 w-3.5" />
              Transcribe Audio
            </button>
          </div>
        </div>

        {/* TAB 1: Create Editable SVG Layers */}
        {activeTab === 'layers' && (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-5 shadow-xs">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <input
                    type="text"
                    value={svgPrompt}
                    onChange={(e) => setSvgPrompt(e.target.value)}
                    placeholder="Describe a layered nutrition label or bowl poster..."
                    aria-label="Prompt for editable SVG layers"
                    className="h-10 flex-1 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-3.5 text-[13.5px] text-[var(--te-ink)] placeholder:text-[var(--te-muted-ink)]"
                  />
                  <button
                    type="button"
                    data-testid="generate-svg-btn"
                    disabled={svgLoading}
                    onClick={() => void handleGenerateSvg()}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--te-berry)] px-4 text-[13px] font-semibold text-[var(--te-accent-contrast)] hover:opacity-90 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {svgLoading ? 'Vectorizing…' : 'Generate Layers'}
                  </button>
                </div>

                {svgError && (
                  <p
                    role="status"
                    data-testid="svg-error"
                    className="mt-3 rounded-lg border border-[var(--te-berry)]/40 bg-[var(--te-paper)] px-3 py-2 text-[12.5px] text-[var(--te-berry)]"
                  >
                    {svgError}
                  </p>
                )}

                <div
                  ref={svgMountRef}
                  data-testid="svg-canvas-stage"
                  className="mt-5 flex min-h-[360px] items-center justify-center rounded-xl border border-[var(--te-border)] bg-[#faf8f6] p-4"
                />

                {svgPreviewUrl && (
                  <div className="mt-3 flex items-center gap-3 text-[12px] text-[var(--te-muted-ink)]">
                    <img
                      src={svgPreviewUrl}
                      alt="Generated packaging preview"
                      className="h-12 w-12 rounded-lg border border-[var(--te-border)] object-cover"
                    />
                    <span>Reference preview returned alongside editable SVG groups.</span>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSvgMarkup(
                        DOMPurify.sanitize(STARTER_PACKAGING_SVG, {
                          USE_PROFILES: { svg: true },
                        }),
                      );
                      setSvgError(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--te-border)] px-3.5 py-2 text-[12.5px] font-semibold text-[var(--te-ink)] hover:bg-[var(--te-paper)] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Template
                  </button>

                  <button
                    type="button"
                    data-testid="download-svg-btn"
                    onClick={handleDownloadSvg}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--te-ink)] px-4 py-2 text-[12.5px] font-semibold text-[var(--te-paper)] hover:opacity-90 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export .SVG
                  </button>
                </div>
              </div>
            </div>

            {/* Layer & Text Inspector */}
            <div className="space-y-5 lg:col-span-5">
              <div className="rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-5 shadow-xs">
                <h3 className="text-[15px] font-bold text-[var(--te-ink)]">
                  Vector Layers ({svgInfo.layers.length})
                </h3>
                <div className="mt-3 space-y-2">
                  {svgInfo.layers.map((layer) => (
                    <div
                      key={`${layer.id}-${layer.index}`}
                      data-testid={`svg-layer-row-${layer.index}`}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => toggleSvgLayer(layer.index)}
                          aria-label={
                            layer.visible
                              ? `Hide layer ${layer.label}`
                              : `Show layer ${layer.label}`
                          }
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-ink)] cursor-pointer"
                        >
                          {layer.visible ? (
                            <Eye className="h-3.5 w-3.5" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 opacity-45" />
                          )}
                        </button>
                        <span className="truncate text-[13px] font-semibold text-[var(--te-ink)]">
                          {layer.label}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {layer.primaryFill && (
                          <input
                            type="color"
                            value={layer.primaryFill.slice(0, 7)}
                            onChange={(e) =>
                              updateSvgLayerColor(layer.index, e.target.value)
                            }
                            aria-label={`Change fill color for ${layer.label}`}
                            className="h-7 w-7 cursor-pointer rounded border border-[var(--te-border)] bg-[var(--te-surface)] p-0.5"
                          />
                        )}
                        <button
                          type="button"
                          disabled={layer.index === 0}
                          onClick={() => moveSvgLayer(layer.index, -1)}
                          aria-label={`Move ${layer.label} backward`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-ink)] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={layer.index === svgInfo.layers.length - 1}
                          onClick={() => moveSvgLayer(layer.index, 1)}
                          aria-label={`Move ${layer.label} forward`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--te-border)] bg-[var(--te-surface)] text-[var(--te-ink)] disabled:opacity-35 cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {svgInfo.texts.length > 0 && (
                <div className="rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-5 shadow-xs">
                  <h3 className="text-[15px] font-bold text-[var(--te-ink)]">
                    Live Label Copy ({svgInfo.texts.length})
                  </h3>
                  <div className="mt-3 space-y-2.5">
                    {svgInfo.texts.map((t) => (
                      <input
                        key={t.index}
                        type="text"
                        data-testid={`svg-text-input-${t.index}`}
                        value={t.value}
                        onChange={(e) => updateSvgText(t.index, e.target.value)}
                        aria-label={`Edit label text ${t.index + 1}`}
                        className="h-9 w-full rounded-lg border border-[var(--te-border)] bg-[var(--te-paper)] px-3 text-[13px] font-medium text-[var(--te-ink)]"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Live Translation (16kHz mic -> 24kHz PCM playback) */}
        {activeTab === 'translate' && (
          <div className="mt-8 rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-6 shadow-xs">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--te-border)] pb-5">
              <div className="flex flex-wrap items-end gap-4">
                <div>
                  <label
                    htmlFor="translate-lang"
                    className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]"
                  >
                    Target Language
                  </label>
                  <select
                    id="translate-lang"
                    value={targetLang}
                    disabled={translateActive}
                    onChange={(e) => setTargetLang(e.target.value)}
                    className="mt-1 h-10 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-3 text-[13.5px] font-medium text-[var(--te-ink)]"
                  >
                    {TARGET_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="translate-voice"
                    className="font-mono-tech block text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]"
                  >
                    Voice Style
                  </label>
                  <select
                    id="translate-voice"
                    value={voicePreset}
                    disabled={translateActive}
                    onChange={(e) => setVoicePreset(e.target.value)}
                    className="mt-1 h-10 rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] px-3 text-[13.5px] font-medium text-[var(--te-ink)]"
                  >
                    {VOICE_PRESETS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono-tech text-[12px] text-[var(--te-muted-ink)]">
                  Status: {translateStatus}
                </span>
                {!translateActive ? (
                  <button
                    type="button"
                    data-testid="start-translate-btn"
                    onClick={() => void startLiveTranslation()}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--te-berry)] px-4 text-[13px] font-semibold text-[var(--te-accent-contrast)] hover:opacity-90 cursor-pointer"
                  >
                    <Mic className="h-4 w-4" />
                    Start Live Translation
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopTranslateSession}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--te-ink)] px-4 text-[13px] font-semibold text-[var(--te-paper)] cursor-pointer"
                  >
                    <MicOff className="h-4 w-4" />
                    Stop Session
                  </button>
                )}
              </div>
            </div>

            {translateError && (
              <p
                role="status"
                data-testid="translate-error"
                className="mt-4 rounded-lg border border-[var(--te-berry)]/40 bg-[var(--te-paper)] px-3 py-2 text-[12.5px] text-[var(--te-berry)]"
              >
                {translateError}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-4">
                <p className="font-mono-tech text-[11px] uppercase tracking-[0.08em] text-[var(--te-muted-ink)]">
                  Spoken Input (16kHz PCM)
                </p>
                <p className="mt-2 min-h-[110px] text-[14px] leading-relaxed text-[var(--te-ink)]">
                  {inputTranscript || 'Speak into your microphone after starting a session.'}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-4">
                <p className="font-mono-tech flex items-center gap-1.5 text-[11px] uppercase tracking-[0.08em] text-[var(--te-berry)]">
                  <Volume2 className="h-3.5 w-3.5" />
                  Translated Speech &amp; Text (24kHz PCM)
                </p>
                <p className="mt-2 min-h-[110px] text-[14px] leading-relaxed text-[var(--te-ink)]">
                  {outputTranscript || 'Translated text and spoken audio stream here.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: Transcribe Audio (Live Streaming + Clip Upload) */}
        {activeTab === 'transcribe' && (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-bold text-[var(--te-ink)]">
                    Live Voice Note Stream
                  </h3>
                  <p className="text-[12.5px] text-[var(--te-muted-ink)]">
                    Real-time speech-to-text via `gemini-3.5-transcribe-live`
                  </p>
                </div>

                {!transcribeActive ? (
                  <button
                    type="button"
                    data-testid="start-live-transcribe-btn"
                    onClick={() => void startLiveTranscription()}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--te-berry)] px-4 text-[13px] font-semibold text-[var(--te-accent-contrast)] hover:opacity-90 whitespace-nowrap cursor-pointer"
                  >
                    <Mic className="h-4 w-4" />
                    Start Mic
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopTranscribeSession}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--te-ink)] px-4 text-[13px] font-semibold text-[var(--te-paper)] whitespace-nowrap cursor-pointer"
                  >
                    <MicOff className="h-4 w-4" />
                    Stop Mic
                  </button>
                )}
              </div>

              <div className="mt-4 min-h-[150px] rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-4 text-[14px] leading-relaxed text-[var(--te-ink)]">
                <span>{liveTranscript}</span>
                {interimTranscript && (
                  <span className="text-[var(--te-muted-ink)] italic">{interimTranscript}</span>
                )}
                {!liveTranscript && !interimTranscript && (
                  <span className="text-[var(--te-muted-ink)]">
                    Click Start Mic to dictate a custom recipe or grocery list.
                  </span>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--te-border)] bg-[var(--te-surface)] p-6 shadow-xs">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-bold text-[var(--te-ink)]">
                    Upload Audio Clip
                  </h3>
                  <p className="text-[12.5px] text-[var(--te-muted-ink)]">
                    Transcribe MP3, WAV, WebM, OGG, or M4A via `gemini-3.5-transcribe`
                  </p>
                </div>

                <input
                  ref={audioUploadRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => void handleClipUpload(e)}
                />
                <button
                  type="button"
                  data-testid="upload-audio-btn"
                  disabled={clipLoading}
                  onClick={() => audioUploadRef.current?.click()}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--te-ink)] px-4 text-[13px] font-semibold text-[var(--te-paper)] hover:opacity-90 disabled:opacity-60 whitespace-nowrap cursor-pointer"
                >
                  <FileAudio className="h-4 w-4" />
                  {clipLoading ? 'Transcribing…' : 'Choose File'}
                </button>
              </div>

              <div className="mt-4 min-h-[150px] rounded-xl border border-[var(--te-border)] bg-[var(--te-paper)] p-4 text-[14px] leading-relaxed">
                {clipTranscript ? (
                  <p className="text-[var(--te-ink)]">{clipTranscript}</p>
                ) : (
                  <p className="text-[var(--te-muted-ink)]">
                    Upload an audio note to extract an exact transcript.
                  </p>
                )}
              </div>
            </div>

            {transcribeError && (
              <div className="md:col-span-2">
                <p
                  role="status"
                  data-testid="transcribe-error"
                  className="rounded-lg border border-[var(--te-berry)]/40 bg-[var(--te-paper)] px-3 py-2 text-[12.5px] text-[var(--te-berry)]"
                >
                  {transcribeError}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
