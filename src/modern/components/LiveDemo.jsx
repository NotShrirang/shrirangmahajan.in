import React, { useState, useEffect, useRef, useCallback } from "react";
import { flushSync } from "react-dom";
import styles from "./LiveDemo.module.css";

// A grab-bag of instructions across many topics — geography, cooking, science,
// creative writing, philosophy, casual advice, jokes, history, animals.
// Four are sampled uniformly each time the chat opens or is cleared, with the
// previous round excluded so consecutive picks never overlap.
const PROMPT_POOL = [
  // Geography & places
  "What's the capital of Australia?",
  "Describe Paris in three sentences.",
  "What's the largest desert in the world?",
  "What's the smallest country in the world?",
  "What's the most populous city in Japan?",
  "Name three rivers in South America.",
  "Where would you find the Northern Lights?",
  // Science
  "Explain photosynthesis to a five-year-old.",
  "Describe the Milky Way in two sentences.",
  "How does a refrigerator work?",
  "What are stars made of?",
  "Why is the sky blue?",
  "Explain how rainbows form.",
  "What's the difference between weather and climate?",
  "How do plants communicate?",
  "Why do leaves change color in autumn?",
  "What's an atom, in simple terms?",
  "How do whales sleep?",
  "Why do cats purr?",
  // Cooking & food
  "Suggest a quick recipe with eggs and tomatoes.",
  "How do you make scrambled eggs?",
  "What makes a good cup of tea?",
  "Suggest a snack made with peanut butter.",
  "Why is salt used in cooking?",
  "What are three popular dishes from Italy?",
  "Describe the taste of mango.",
  "How do you fold an omelette?",
  // Creative writing
  "Tell me a short story about a lighthouse keeper.",
  "Write a haiku about coffee.",
  "Write a limerick about a cat.",
  "Write a short poem about rain.",
  "Write a four-line poem about the sea.",
  "Write a haiku about thunderstorms.",
  "Write a two-sentence horror story.",
  "Write a poem about an old library.",
  "Write a bedtime story for a child.",
  "Tell me a story about a kind stranger.",
  "Write a short poem about the moon.",
  // Self-help & habits
  "Give me three tips for learning a new language.",
  "What's the best way to start a new habit?",
  "Give me three reasons to take up running.",
  "Give me three tips for better sleep.",
  "How would you cheer up a sad friend?",
  "What does it mean to be brave?",
  "What are three benefits of journaling?",
  // Pop culture & advice
  "Recommend a book about space exploration.",
  "Suggest three hobbies for someone who likes the outdoors.",
  "Suggest a board game for four players.",
  "Suggest a song to start the morning.",
  "What's a good gift for a friend who loves books?",
  "What's a good icebreaker question?",
  // Fun facts & jokes
  "Tell me a fun fact about octopuses.",
  "Tell me a joke about programmers.",
  "Tell me a joke about doctors.",
  "What's a small thing that brings you joy?",
  // Everyday
  "Describe a perfect Sunday morning.",
  "Describe autumn in one sentence.",
  "Describe sunrise in one sentence.",
  "Describe the ocean in one sentence.",
  "Tell me about your favorite season.",
  // Definitions & language
  "What does the word 'serendipity' mean?",
  "What's the difference between an alligator and a crocodile?",
  "What's a good way to remember someone's name?",
  // History
  "Tell me about the invention of the printing press.",
  "Who built the pyramids of Giza, and when?",
  // Misc
  "What makes a good friend?",
  "What are three uses for baking soda?",
  "Suggest three uses for an empty jar.",
  "How do you make a paper airplane?",
  "What makes a good photograph?",
];

// Fisher–Yates shuffle. Array.sort with a random comparator isn't uniform.
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Pick `n` prompts, excluding anything in `recent` so successive picks
// never overlap. If `recent` covers most of the pool, gracefully fall back.
function pickPrompts(pool, n = 4, recent = []) {
  const recentSet = new Set(recent);
  const fresh = pool.filter((p) => !recentSet.has(p));
  const candidates = fresh.length >= n ? fresh : pool;
  return shuffle(candidates).slice(0, n);
}

/* ──────── Models ────────
   TinyGPT3 has its own engine (tinygpt3-inference.js). TinyGPT2 and
   TinyGPT2.1 share one engine (tinygpt-inference.js) and differ only in the
   ONNX file. Engines are imported on demand so the page stays light. */
const MODELS = [
  {
    id: "tinygpt3",
    name: "TinyGPT3",
    params: "369M",
    sizeMB: 285,
    blurb:
      "Hybrid Gated DeltaNet + attention, SFT + DPO on long chats. Remembers what you said earlier.",
    caveat:
      "TinyGPT3 follows instructions and keeps track of the chat, but at 369M parameters it still makes up facts.",
    multiTurn: true,
  },
  {
    id: "tinygpt2.1",
    name: "TinyGPT2.1 Chat",
    params: "95M",
    sizeMB: 536,
    blurb: "FineWeb-Edu pretraining + chat SFT. Answers each message on its own.",
    caveat:
      "At 95M parameters, TinyGPT2.1 speaks English fluently but confidently makes things up.",
    urlKey: "TINYGPT2_1_URL",
  },
  {
    id: "tinygpt2",
    name: "TinyGPT2",
    params: "95M",
    sizeMB: 536,
    blurb: "OpenWebText pretraining + Alpaca-style SFT. The first instruction model.",
    caveat:
      "TinyGPT2 is the oldest of the three. Expect fluent text with weak instruction following.",
    urlKey: "TINYGPT2_URL",
  },
];
const DEFAULT_MODEL = MODELS[0].id;
const modelById = (id) => MODELS.find((m) => m.id === id);

const loadEngine = (model) =>
  model.id === "tinygpt3"
    ? import("../lib/tinygpt3-inference.js")
    : import("../lib/tinygpt-inference.js");

// TinyGPT2 family: generate until EOS or the 512-token context.
const V2_MAX_NEW_TOKENS = 512;
const V2_TEMPERATURE = 0.8;
const V2_TOP_K = 40;
const V3_MAX_NEW_TOKENS = 400;

export default function LiveDemo() {
  const [modelId, setModelId] = useState(DEFAULT_MODEL);
  const [loadedId, setLoadedId] = useState(null); // model whose weights are in memory
  const [phase, setPhase] = useState("idle"); // idle | loading | ready | generating | error
  const [backend, setBackend] = useState(null);
  const [progress, setProgress] = useState({ loaded: 0, total: 0 });
  const [error, setError] = useState(null);

  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]); // [{ id, role, text, streaming?, tokens?, ms?, tps? }]
  const [prompts, setPrompts] = useState(() => pickPrompts(PROMPT_POOL));
  const recentPromptsRef = useRef([]);
  // Mirror of `messages` for use inside async closures.
  const messagesRef = useRef([]);
  const abortRef = useRef(false);
  const scrollerRef = useRef(null);

  const model = modelById(modelId);
  const busy = phase === "loading" || phase === "generating";

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    recentPromptsRef.current = prompts;
  }, [prompts]);

  const [capabilities, setCapabilities] = useState({ checked: false });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const hasWebGPU = typeof navigator !== "undefined" && !!navigator.gpu;
      let webgpuAdapter = false;
      if (hasWebGPU) {
        try {
          webgpuAdapter = !!(await navigator.gpu.requestAdapter());
        } catch (e) {
          webgpuAdapter = false;
        }
      }
      if (!cancelled) {
        setCapabilities({
          checked: true,
          webgpu: webgpuAdapter,
          hardwareConcurrency:
            (typeof navigator !== "undefined" && navigator.hardwareConcurrency) || null,
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-scroll the transcript when content lands.
  useEffect(() => {
    if (scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight;
    }
  }, [messages, phase]);

  const newChat = useCallback(() => {
    setMessages([]);
    setPrompts(pickPrompts(PROMPT_POOL, 4, recentPromptsRef.current));
  }, []);

  const handleSelectModel = (id) => {
    if (busy || id === modelId) return;
    setModelId(id);
    newChat();
    setError(null);
    setPhase(id === loadedId ? "ready" : "idle");
  };

  const handleLoad = useCallback(async () => {
    const target = modelById(modelId);
    setPhase("loading");
    setError(null);
    setProgress({ loaded: 0, total: 0 });
    try {
      // Free the other engine's model first. Two models at once can run a phone out of memory.
      if (loadedId && loadedId !== target.id) {
        const prev = await loadEngine(modelById(loadedId));
        await (loadedId === "tinygpt3" ? prev.releaseTinyGPT3() : prev.releaseModel());
        setLoadedId(null);
      }
      const mod = await loadEngine(target);
      const res =
        target.id === "tinygpt3"
          ? await mod.loadTinyGPT3({ onProgress: setProgress })
          : await mod.loadModel({ url: mod[target.urlKey], onProgress: setProgress });
      setBackend(res.backend);
      setLoadedId(target.id);
      setPhase("ready");
    } catch (e) {
      console.error(e);
      setError(e?.message || "Failed to load model.");
      setPhase("error");
    }
  }, [modelId, loadedId]);

  const handleGenerate = useCallback(
    async (overrideInput) => {
      const text = (overrideInput ?? input).trim();
      if (!text || phase !== "ready") return;
      const target = modelById(modelId);
      const history = messagesRef.current
        .filter((m) => !m.errored)
        .map((m) => ({ role: m.role, text: m.text }));

      const userMsg = { id: Date.now(), role: "user", text };
      const modelMsg = { id: Date.now() + 1, role: "model", text: "", streaming: true };
      flushSync(() => {
        setMessages((prev) => [...prev, userMsg, modelMsg]);
        setInput("");
        setPhase("generating");
      });
      abortRef.current = false;

      let accumulated = "";
      const onToken = ({ text: chunk }) => {
        accumulated += chunk;
        flushSync(() => {
          setMessages((prev) =>
            prev.map((m) => (m.id === modelMsg.id ? { ...m, text: accumulated } : m))
          );
        });
      };
      const abortSignal = () => abortRef.current;

      try {
        const mod = await loadEngine(target);
        let result;
        if (target.id === "tinygpt3") {
          // Multi-turn: TinyGPT3 was trained on long chats and gets the whole history.
          result = await mod.generateTinyGPT3({
            history,
            userText: text,
            maxNewTokens: V3_MAX_NEW_TOKENS,
            onToken,
            abortSignal,
          });
        } else {
          // Single-turn: the TinyGPT2 models were tuned on single-turn examples and with
          // earlier turns in the prompt they tend to answer the previous question again.
          result = await mod.generate({
            prompt: mod.formatInstructionPrompt(text),
            url: mod[target.urlKey],
            maxNewTokens: V2_MAX_NEW_TOKENS,
            temperature: V2_TEMPERATURE,
            topK: V2_TOP_K,
            stopStrings: mod.DEFAULT_STOP_STRINGS,
            onToken,
            abortSignal,
          });
        }
        flushSync(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === modelMsg.id
                ? {
                    ...m,
                    text: result.fullText.trim() || accumulated,
                    streaming: false,
                    tokens: result.tokenCount,
                    ms: result.totalMs,
                    tps: result.tokensPerSec,
                  }
                : m
            )
          );
        });
      } catch (e) {
        console.error(e);
        flushSync(() => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === modelMsg.id
                ? { ...m, text: accumulated, streaming: false, errored: true }
                : m
            )
          );
        });
        setError(e?.message || "Generation failed.");
      }
      setPhase("ready");
    },
    [input, phase, modelId]
  );

  const handleStop = () => {
    abortRef.current = true;
  };

  const handleKeyDown = (e) => {
    // Enter submits, Shift+Enter inserts newline
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleGenerate();
    }
  };

  const percent = progress.total > 0 ? (progress.loaded / progress.total) * 100 : 0;
  const backendName = backend === "webgpu" ? "WebGPU" : "WASM";
  const statusText =
    phase === "generating"
      ? "Generating"
      : phase === "loading"
      ? "Loading"
      : phase === "ready"
      ? `Ready · ${backendName}`
      : "Not loaded";

  return (
    <div className={styles.shell} aria-label="Live TinyGPT demo">
      <p className={styles.caveat}>
        <span className={styles.caveatLabel}>A note:</span> {model.caveat} Treat it as a
        demo of what a small model can do, <em>not a source of facts.</em>
      </p>

      <div className={styles.frame}>
        {/* ── Title bar: model picker, status, new chat ── */}
        <div className={styles.titleBar}>
          <div className={styles.modelTabs} role="tablist" aria-label="Choose a model">
            {MODELS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={m.id === modelId}
                className={`${styles.modelTab} ${m.id === modelId ? styles.modelTabActive : ""}`}
                onClick={() => handleSelectModel(m.id)}
                disabled={busy && m.id !== modelId}
                title={m.blurb}
              >
                <span className={styles.modelTabName}>{m.name}</span>
                <span className={styles.modelTabMeta}>{m.params}</span>
              </button>
            ))}
          </div>
          <div className={styles.titleRight}>
            <span className={styles.status}>
              <span
                className={`${styles.statusDot} ${
                  phase === "ready" || phase === "generating" ? styles.statusDotOn : ""
                }`}
                aria-hidden="true"
              />
              {statusText}
            </span>
            <button
              type="button"
              className={styles.newChat}
              onClick={newChat}
              disabled={phase === "generating" || messages.length === 0}
              aria-label="Start a new chat"
            >
              <span aria-hidden="true">+</span> New chat
            </button>
          </div>
        </div>

        {/* ── IDLE: pre-load card for the selected model ── */}
        {phase === "idle" && (
          <div className={styles.idle}>
            <div className={styles.modelCard}>
              <div className={styles.modelCardHead}>
                <span className={styles.modelCardName}>{model.name}</span>
                <span className={styles.modelCardMeta}>
                  {model.params} params · {model.sizeMB} MB
                </span>
              </div>
              <p className={styles.modelCardBlurb}>{model.blurb}</p>
            </div>

            <div className={styles.idleStats}>
              <div className={styles.statBlock}>
                <div className={styles.statLabel}>Inference</div>
                <div className={styles.statValue}>
                  {capabilities.checked
                    ? capabilities.webgpu
                      ? "WebGPU"
                      : "WASM (CPU)"
                    : "Detecting…"}
                </div>
                <div className={styles.statSub}>
                  {capabilities.checked
                    ? capabilities.webgpu
                      ? "GPU-accelerated"
                      : `${capabilities.hardwareConcurrency || 2} CPU threads`
                    : ""}
                </div>
              </div>
              <div className={styles.statBlock}>
                <div className={styles.statLabel}>Privacy</div>
                <div className={styles.statValue}>Local only</div>
                <div className={styles.statSub}>nothing leaves your device</div>
              </div>
              <div className={styles.statBlock}>
                <div className={styles.statLabel}>Source</div>
                <div className={styles.statValue}>
                  <a
                    href="https://huggingface.co/NotShrirang/tinygpt"
                    target="_blank"
                    rel="noreferrer noopener"
                    className={styles.statLink}
                  >
                    HuggingFace ›
                  </a>
                </div>
                <div className={styles.statSub}>weights live on HF</div>
              </div>
            </div>

            <div className={styles.idleCtaRow}>
              {/* Spell out the download size for screen readers. It is a real cost on a metered connection. */}
              <button
                type="button"
                className={styles.loadCta}
                onClick={handleLoad}
                aria-label={`Load ${model.name}. Downloads a ${model.sizeMB} megabyte model file to your device`}
              >
                <span className={styles.loadCtaIcon} aria-hidden="true">
                  ▶
                </span>
                <span className={styles.loadCtaLabel}>Load {model.name}</span>
                <span className={styles.loadCtaSize}>{model.sizeMB} MB</span>
              </button>
              <p className={styles.idleHint}>
                <span aria-hidden="true">↑</span> Click to download the model and run it locally.
              </p>
            </div>
          </div>
        )}

        {/* ── LOADING ── */}
        {phase === "loading" && (
          <div className={styles.loading}>
            <div className={styles.loadingLabel}>
              <span className={styles.spinner} aria-hidden="true" />
              Downloading {model.name}
            </div>
            <div className={styles.progressBarOuter}>
              <div
                className={styles.progressBarInner}
                style={{ width: `${percent.toFixed(1)}%` }}
              />
            </div>
            <div className={styles.progressMeta}>
              <span>
                {(progress.loaded / 1e6).toFixed(0)} / {model.sizeMB} MB · {percent.toFixed(0)}%
              </span>
            </div>
            <p className={styles.fine}>
              First load only. Your browser cache keeps it for next time.
            </p>
          </div>
        )}

        {/* ── CHAT ── */}
        {(phase === "ready" || phase === "generating") && (
          <div className={styles.chat}>
            <div className={styles.transcript} ref={scrollerRef}>
              {messages.length === 0 && (
                <div className={styles.empty}>
                  <p className={styles.emptyLine}>
                    <em>
                      {model.multiTurn
                        ? `Chat with ${model.name}. It remembers earlier messages in this chat.`
                        : `Ask ${model.name} anything. Each message is answered on its own.`}
                    </em>
                  </p>
                  <div className={styles.suggestions}>
                    {prompts.map((p) => (
                      <button
                        key={p}
                        type="button"
                        className={styles.suggestion}
                        onClick={() => handleGenerate(p)}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m) => (
                <article
                  key={m.id}
                  className={`${styles.msg} ${m.role === "user" ? styles.msgUser : styles.msgModel}`}
                >
                  <div className={styles.msgLabel}>{m.role === "user" ? "You" : model.name}</div>
                  <div className={styles.msgBody}>
                    {m.text}
                    {m.streaming && <span className={styles.caret} aria-hidden="true" />}
                  </div>
                  {m.role === "model" && !m.streaming && m.tokens > 0 && (
                    <div className={styles.msgMeta}>
                      {m.tokens} tok · {(m.ms / 1000).toFixed(2)}s · {m.tps.toFixed(1)} tok/s
                    </div>
                  )}
                </article>
              ))}
            </div>

            <form
              className={styles.composer}
              onSubmit={(e) => {
                e.preventDefault();
                handleGenerate();
              }}
            >
              <textarea
                className={styles.composerInput}
                placeholder={`Message ${model.name}…`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={phase === "generating"}
                rows={2}
              />
              {phase === "generating" ? (
                <button
                  type="button"
                  className={styles.composerStop}
                  onClick={handleStop}
                  aria-label="Stop generation"
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  className={styles.composerSend}
                  disabled={!input.trim()}
                  aria-label="Send"
                >
                  <span>Send</span>
                  <span aria-hidden="true">↵</span>
                </button>
              )}
            </form>
          </div>
        )}

        {/* ── ERROR ── */}
        {phase === "error" && (
          <div className={styles.errorState}>
            <div className={styles.errorLabel}>Something went wrong</div>
            <p className={styles.errorMsg}>{error}</p>
            <button
              type="button"
              className={styles.composerSend}
              onClick={() => {
                setPhase(loadedId === modelId ? "ready" : "idle");
                setError(null);
              }}
            >
              <span>Try again</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
