/* ─────────────────────────────────────────────────────────────────────────
   TinyGPT3-369M in-browser inference engine.

   TinyGPT3 is a hybrid model: 18 Gated DeltaNet layers (a recurrent state of
   fixed size per layer) and 6 gated attention layers (a normal KV cache).
   The ONNX file has 4-bit weights (283 MB) and was exported with
   scripts/export_onnx_tinygpt3.py in the tinygpt repo.

   One call takes up to 32 new tokens plus the caches, and returns the logits
   of the last new token plus the updated caches. So the prompt is fed in
   pieces of 32 tokens, then the reply is generated one token at a time.
   Tokenization uses the SmolLM2 tokenizer (tokenizer.json from HF).
   ───────────────────────────────────────────────────────────────────────── */

import * as ort from "onnxruntime-web/webgpu";
import { Tokenizer } from "@huggingface/tokenizers";
import {
  detectBackend,
  fetchWithProgress,
  yieldToBrowser,
} from "./tinygpt-inference.js";

const HF = "https://huggingface.co/NotShrirang/tinygpt/resolve/main";
export const TINYGPT3_URL = `${HF}/tinygpt3_369m_dpo.onnx`;
export const TINYGPT3_TOKENIZER_URL = `${HF}/tinygpt3_tokenizer.json`;
export const TINYGPT3_SIZE_MB = 285; // model + tokenizer

export const TINYGPT3_CONFIG = {
  nLayer: 24,
  attnEvery: 4, // layers 3, 7, 11, ... are attention
  nKvHead: 2,
  headDim: 256,
  ropeDim: 64,
  ropeTheta: 10000,
  gdnHeads: 12,
  gdnHeadDim: 128,
  convChannels: 3 * 12 * 128, // q, k and v conv states together
  convSize: 4,
  piece: 32, // max tokens per call
  contextLen: 2048,
  imEnd: 2, // <|im_end|>
  eos: 0, // <|endoftext|>
};

// Same defaults as the Streamlit app.
export const TINYGPT3_SAMPLING = {
  temperature: 0.7,
  topK: 20,
  topP: 0.8,
  presencePenalty: 1.5,
};

const C = TINYGPT3_CONFIG;
const isAttn = (i) => i % C.attnEvery === C.attnEvery - 1;

let session = null;
let tokenizer = null;
let backendUsed = null;

/* ──────── Loading ──────── */

export async function loadTinyGPT3({ onProgress } = {}) {
  if (session) return { session, backend: backendUsed };
  const backend = await detectBackend();

  const tokRes = await fetch(TINYGPT3_TOKENIZER_URL);
  if (!tokRes.ok) throw new Error(`Tokenizer fetch failed: ${tokRes.status}`);
  tokenizer = new Tokenizer(await tokRes.json(), {});

  const buffer = await fetchWithProgress(TINYGPT3_URL, onProgress);
  session = await ort.InferenceSession.create(buffer.buffer, {
    executionProviders: [backend, "wasm"],
    graphOptimizationLevel: "all",
  });
  backendUsed = backend;
  return { session, backend };
}

export async function releaseTinyGPT3() {
  if (!session) return;
  const s = session;
  session = null;
  try {
    await s.release();
  } catch (e) {
    console.warn("[tinygpt3] session release failed:", e);
  }
}

/* ──────── Prompt ──────── */

const encode = (text) => tokenizer.encode(text, { add_special_tokens: false }).ids;

function chatml(history, currentUser) {
  let s = "";
  for (const m of history) {
    const role = m.role === "user" ? "user" : "assistant";
    s += `<|im_start|>${role}\n${m.text}<|im_end|>\n`;
  }
  return s + `<|im_start|>user\n${currentUser}<|im_end|>\n<|im_start|>assistant\n`;
}

/**
 * Build the chat prompt ids. TinyGPT3 was trained on long multi-turn chats, so
 * the whole history goes in. The oldest turns are dropped if it does not fit.
 * Returns { ids, droppedTurns }.
 */
export function buildChatIds(history, currentUser, reserveForResponse = 400) {
  const budget = C.contextLen - reserveForResponse;
  let trimmed = history.slice();
  while (true) {
    const ids = encode(chatml(trimmed, currentUser));
    if (ids.length <= budget || trimmed.length === 0) {
      return { ids, droppedTurns: history.length - trimmed.length };
    }
    trimmed = trimmed.slice(trimmed[0].role === "user" ? 2 : 1);
  }
}

/* ──────── Model inputs ──────── */

function emptyCaches() {
  const past = {};
  for (let i = 0; i < C.nLayer; i++) {
    if (isAttn(i)) {
      const empty = new Float32Array(0);
      past[`past_key_${i}`] = new ort.Tensor("float32", empty, [1, C.nKvHead, 0, C.headDim]);
      past[`past_value_${i}`] = new ort.Tensor("float32", empty, [1, C.nKvHead, 0, C.headDim]);
    } else {
      past[`past_conv_${i}`] = new ort.Tensor(
        "float32",
        new Float32Array(C.convChannels * (C.convSize - 1)),
        [1, C.convChannels, C.convSize - 1]
      );
      past[`past_state_${i}`] = new ort.Tensor(
        "float32",
        new Float32Array(C.gdnHeads * C.gdnHeadDim * C.gdnHeadDim),
        [1, C.gdnHeads, C.gdnHeadDim, C.gdnHeadDim]
      );
    }
  }
  return past;
}

function callInputs(ids, pos) {
  const T = ids.length;
  const half = C.ropeDim / 2;
  const cos = new Float32Array(T * half);
  const sin = new Float32Array(T * half);
  for (let t = 0; t < T; t++) {
    for (let i = 0; i < half; i++) {
      const angle = (pos + t) / Math.pow(C.ropeTheta, (2 * i) / C.ropeDim);
      cos[t * half + i] = Math.cos(angle);
      sin[t * half + i] = Math.sin(angle);
    }
  }
  const total = pos + T;
  const mask = new Float32Array(T * total);
  for (let i = 0; i < T; i++) {
    for (let j = pos + i + 1; j < total; j++) mask[i * total + j] = -1e4;
  }
  return {
    input_ids: new ort.Tensor("int64", BigInt64Array.from(ids, (x) => BigInt(x)), [1, T]),
    cos: new ort.Tensor("float32", cos, [T, half]),
    sin: new ort.Tensor("float32", sin, [T, half]),
    attn_mask: new ort.Tensor("float32", mask, [1, 1, T, total]),
  };
}

async function step(ids, pos, past) {
  const out = await session.run({ ...callInputs(ids, pos), ...past });
  const next = {};
  for (const name of Object.keys(past)) {
    next[name] = out[name.replace("past_", "present_")];
  }
  return { logits: out.logits.data, past: next };
}

/* ──────── Sampling ──────── */

/** Temperature, presence penalty, top-k then top-p. `seen` holds the ids already in the reply. */
function sample(logitsIn, seen, { temperature, topK, topP, presencePenalty }) {
  const logits = Float32Array.from(logitsIn);
  for (const id of seen) logits[id] -= presencePenalty;
  if (temperature <= 0) {
    let best = 0;
    for (let i = 1; i < logits.length; i++) if (logits[i] > logits[best]) best = i;
    return best;
  }
  // Top-k by a simple insertion into a small sorted list.
  const k = Math.min(topK || logits.length, logits.length);
  const top = [];
  for (let i = 0; i < logits.length; i++) {
    const v = logits[i];
    if (top.length < k || v > top[top.length - 1].v) {
      let j = top.length < k ? top.length : k - 1;
      if (top.length < k) top.push(null);
      while (j > 0 && top[j - 1].v < v) {
        top[j] = top[j - 1];
        j--;
      }
      top[j] = { i, v };
    }
  }
  const max = top[0].v;
  let sum = 0;
  for (const t of top) {
    t.p = Math.exp((t.v - max) / temperature);
    sum += t.p;
  }
  // Top-p: keep the smallest set with probability >= topP.
  let keep = top.length;
  let cum = 0;
  for (let j = 0; j < top.length; j++) {
    cum += top[j].p / sum;
    if (cum >= topP) {
      keep = j + 1;
      break;
    }
  }
  let total = 0;
  for (let j = 0; j < keep; j++) total += top[j].p;
  let r = Math.random() * total;
  for (let j = 0; j < keep; j++) {
    r -= top[j].p;
    if (r <= 0) return top[j].i;
  }
  return top[keep - 1].i;
}

/* ──────── Generation ──────── */

/**
 * Generate a chat reply. `history` is [{ role: "user" | "model", text }].
 * Calls onToken({ text }) with each new piece of text.
 * Returns { fullText, tokenCount, totalMs, tokensPerSec, droppedTurns }.
 */
export async function generateTinyGPT3({
  history,
  userText,
  maxNewTokens = 400,
  sampling = TINYGPT3_SAMPLING,
  onToken,
  abortSignal,
}) {
  await loadTinyGPT3();
  const { ids, droppedTurns } = buildChatIds(history, userText, maxNewTokens);
  const start = performance.now();

  // Prefill in pieces of 32 tokens.
  let past = emptyCaches();
  let pos = 0;
  let logits = null;
  for (let i = 0; i < ids.length; i += C.piece) {
    const piece = ids.slice(i, i + C.piece);
    ({ logits, past } = await step(piece, pos, past));
    pos += piece.length;
    if (abortSignal && abortSignal()) break;
  }

  const out = [];
  const seen = new Set();
  let emitted = "";
  const firstTokenMs = performance.now() - start;
  for (let n = 0; n < maxNewTokens && logits; n++) {
    if (abortSignal && abortSignal()) break;
    if (pos >= C.contextLen) break;
    const id = sample(logits, seen, sampling);
    if (id === C.imEnd || id === C.eos) break;
    out.push(id);
    seen.add(id);

    // Decode the whole reply each time so multi-byte characters come out whole.
    const text = tokenizer.decode(out, { skip_special_tokens: true });
    if (!text.endsWith("\uFFFD") && text.length > emitted.length) {
      if (onToken) onToken({ text: text.slice(emitted.length) });
      emitted = text;
      await yieldToBrowser();
    }
    ({ logits, past } = await step([id], pos, past));
    pos += 1;
  }

  const fullText = tokenizer.decode(out, { skip_special_tokens: true });
  if (onToken && fullText.length > emitted.length) {
    onToken({ text: fullText.slice(emitted.length) });
  }
  const totalMs = performance.now() - start;
  return {
    fullText,
    tokenCount: out.length,
    totalMs,
    tokensPerSec: out.length / Math.max((totalMs - firstTokenMs) / 1000, 1e-3),
    droppedTurns,
  };
}
