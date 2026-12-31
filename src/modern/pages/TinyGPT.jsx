import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import styles from "./TinyGPT.module.css";
import LiveDemo from "../components/LiveDemo";

/* ──────── Data ──────── */

// The three models in the demo, for the quick-reference card.
const DEMO_MODELS = [
  ["TinyGPT3", "369M · 285 MB"],
  ["TinyGPT2.1 Chat", "95M · 536 MB"],
  ["TinyGPT2", "95M · 536 MB"],
];

// One row per generation, oldest first.
const FAMILY = [
  ["TinyGPT", "51M · TinyStories. Learned to write short children's stories."],
  ["TinyGPT2", "95M · OpenWebText, then Alpaca-style SFT. The first one that follows instructions."],
  ["TinyGPT2.1", "95M · 3B tokens of FineWeb-Edu, then chat and RAG fine-tunes. Trained on a laptop GPU."],
  ["TinyGPT3", "369M · hybrid Gated DeltaNet, ~6B tokens, long-chat SFT and DPO. Remembers the chat."],
];

const SPECS_V3 = [
  ["Parameters", "369M"],
  ["Layers", "24  (6 × [3 Gated DeltaNet + 1 attention])"],
  ["Width", "1024"],
  ["Linear attention", "Gated DeltaNet · 12 heads × 128"],
  ["Full attention", "Gated · 8 Q / 2 KV heads × 256"],
  ["Position", "Partial RoPE  (64 of 256 dims)"],
  ["FFN", "SwiGLU  (1792)"],
  ["Context", "2048 tokens"],
  ["Vocab", "49 152  (SmolLM2 tokenizer)"],
  ["Pretrain corpus", "~6B tokens  (web, code, math, textbooks, chat)"],
  ["Optimizer", "Muon + AdamW · WSD schedule"],
  ["Post-training", "Long multi-turn chat SFT, then DPO"],
];

// Zero-shot lm-eval scores (%). Same harness for every model.
const BENCH_COLS = ["MMLU", "HellaSwag", "ARC-E", "ARC-C", "PIQA", "Wino", "SciQ", "LAMBADA", "Avg"];
const BENCH_ROWS = [
  { name: "SmolLM2-360M-Instruct", params: "360M", tokens: "4T", v: [23.7, 56.5, 49.2, 33.7, 71.4, 57.6, 65.9, 50.4, 51.1] },
  { name: "Gemma-3-270M-it", params: "270M", tokens: "6T", v: [25.1, 39.4, 50.6, 27.3, 66.9, 52.4, 77.9, 37.9, 47.2] },
  { name: "TinyGPT3-369M (DPO)", params: "369M", tokens: "~6B", v: [24.9, 39.7, 51.0, 27.2, 65.8, 53.7, 78.0, 36.8, 47.1], ours: true },
  { name: "TinyGPT3-369M (base)", params: "369M", tokens: "~6B", v: [24.4, 38.1, 48.2, 26.2, 65.0, 51.9, 74.7, 30.1, 44.8], ours: true },
  { name: "GPT-2 Medium", params: "355M", tokens: "WebText", v: [22.9, 39.4, 43.6, 25.0, 66.4, 53.1, 67.2, 43.0, 45.1] },
  { name: "TinyGPT2.1-Chat", params: "95M", tokens: "3B", v: [25.1, 30.4, 42.2, 25.8, 59.0, 50.0, 76.3, 23.2, 41.5], ours: true },
];

// Generation tests. null = not run.
const TEST_COLS = ["9-turn chat (of 5)", "10 questions (of 10)", "GRE essay (of 6)"];
const TEST_ROWS = [
  { name: "TinyGPT3-369M (DPO)", v: [4, 4.5, 2.2], ours: true },
  { name: "SmolLM2-360M-Instruct", v: [3, 5, 3.0] },
  { name: "Gemma-3-270M-it", v: [1.5, 7.5, 2.6] },
  { name: "TinyGPT3-369M (base)", v: [0.5, 3, null], ours: true },
  { name: "TinyGPT2.1-Chat", v: [0, 0.5, 0.6], ours: true },
  { name: "GPT-2 Medium", v: [0, 0, 0.6] },
];

const SPECS_V21 = [
  ["Parameters", "95M"],
  ["Layers", "12 · 768 dim"],
  ["Attention", "GQA · 12 Q / 4 KV heads"],
  ["Position / norm", "RoPE · RMSNorm"],
  ["Context", "512 tokens"],
  ["Vocab", "50 304  (tiktoken gpt2)"],
  ["Pretrain corpus", "FineWeb-Edu  (3B tokens)"],
  ["Hardware", "1 × RTX 3070 Ti Laptop  (8 GB)"],
  ["Instruction tune", "smol-smoltalk + RAG + small talk  (495K)"],
];

const LINKS = [
  { label: "GitHub  ·  source code", href: "https://github.com/NotShrirang/tinygpt" },
  { label: "HuggingFace  ·  weights and ONNX files", href: "https://huggingface.co/NotShrirang/tinygpt" },
  { label: "Streamlit  ·  chat with TinyGPT3-369M", href: "https://tinygpt.streamlit.app/" },
  { label: "Blog  ·  Pre-training a 95M LLM on a consumer GPU", href: "/blogs/pretraining-95m-llm-consumer-gpu" },
];

/* ──────── Small pieces ──────── */

function SectionHead({ num, label, title, children }) {
  return (
    <div className={styles.sectionHead}>
      <div className={styles.sectionLabel}>
        <span className={styles.sectionNum}>{num}</span>
        <span className={styles.sectionLabelText}>{label}</span>
      </div>
      <h2 className={styles.sectionTitle}>{title}</h2>
      {children && <p className={styles.sectionLede}>{children}</p>}
    </div>
  );
}

function Specs({ rows }) {
  return (
    <dl className={styles.specs}>
      {rows.map(([k, v]) => (
        <div className={styles.specRow} key={k}>
          <dt className={styles.specKey}>{k}</dt>
          <dd className={styles.specVal}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A score table. The best value in each column is bold; our models get a tinted row. */
function ScoreTable({ label, lead, cols, rows, digits = 1 }) {
  const best = cols.map((_, c) => Math.max(...rows.map((r) => r.v[c] ?? -Infinity)));
  const fmt = (x) => (x === null ? "–" : digits === 0 ? String(x) : x.toFixed(digits));
  return (
    <div className={styles.tableWrap}>
      <table className={styles.scoreTable} aria-label={label}>
        <thead>
          <tr>
            <th scope="col">Model</th>
            {lead.map((h) => (
              <th scope="col" key={h} className={styles.colMeta}>
                {h}
              </th>
            ))}
            {cols.map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className={r.ours ? styles.rowOurs : undefined}>
              <th scope="row">{r.name}</th>
              {(r.lead || []).map((x, i) => (
                <td key={i} className={styles.colMeta}>
                  {x}
                </td>
              ))}
              {r.v.map((x, c) => (
                <td key={c} className={x !== null && x === best[c] ? styles.best : undefined}>
                  {fmt(x)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const ext = { target: "_blank", rel: "noreferrer noopener" };

/* ──────── Page ──────── */

export default function TinyGPT() {
  useEffect(() => {
    document.title = "TinyGPT: small LLMs trained from scratch";
  }, []);

  return (
    <article className={styles.article}>
      {/* ─────────────────────────── HERO ─────────────────────────── */}
      <header className={styles.hero}>
        <div className={styles.heroText}>
          <div className={styles.heroKicker}>
            <span className={styles.kickerDot} />
            <span>Language models I train from scratch</span>
          </div>
          <h1 className={styles.heroTitle}>
            TinyGPT<sup className={styles.heroStar}>*</sup>
          </h1>
          <p className={styles.heroLede}>
            A family of small language models, each one pretrained from
            scratch: no borrowed weights. The newest,{" "}
            <a href="#tinygpt3">
              <strong>TinyGPT3-369M</strong>
            </a>
            , is a hybrid Gated DeltaNet model that holds a multi-turn chat
            and scores close to Gemma-3-270M on zero-shot benchmarks.
          </p>
          <p className={styles.heroLede}>
            All three chat models run <em>in your browser</em> below. The
            weights download once and nothing you type leaves the page.
          </p>
          <p className={styles.heroFoot}>
            <span className={styles.heroStarInline}>*</span> small enough to
            run on a laptop; large enough to hold a conversation.
          </p>
        </div>

        {/* Desktop-only card: how to chat with the models locally. */}
        <aside className={styles.heroSide} aria-hidden="true">
          <div className={styles.codeCard}>
            <div className={styles.codeCardChrome}>
              <span className={styles.codeDot} />
              <span className={styles.codeDot} />
              <span className={styles.codeDot} />
              <span className={styles.codeFile}>terminal</span>
            </div>
            <pre className={styles.codeBlock}>
              <span className={styles.cm}># clone, install, chat</span>
              {"\n"}
              <span className={styles.op}>$</span> <span className={styles.fn}>git clone</span>{" "}
              <span className={styles.str}>github.com/NotShrirang/tinygpt</span>
              {"\n"}
              <span className={styles.op}>$</span> <span className={styles.fn}>uv pip install</span>{" "}
              <span className={styles.arg}>-e</span> .
              {"\n"}
              <span className={styles.op}>$</span> <span className={styles.fn}>python</span>{" "}
              <span className={styles.mod}>inference.py</span>
              {"\n\n"}
              <span className={styles.op}>&gt;</span> <span className={styles.kw}>/model</span>{" "}
              <span className={styles.cls}>TinyGPT3-369M</span>
              {"\n"}
              <span className={styles.op}>&gt;</span> My name is Sam.
              {"\n"}
              <span className={styles.op}>&gt;</span> What's my name?
              {"\n"}
              <span className={styles.str}>Your name is Sam.</span>
              {"\n\n"}
              <span className={styles.cm}># 369M params · runs on CPU</span>
              <span className={styles.cursor} aria-hidden="true" />
            </pre>
          </div>
          <div className={styles.heroSideFooter}>
            <span className={styles.heroSideDot} />
            <a href="https://github.com/NotShrirang/tinygpt" {...ext} className={styles.heroSideLink}>
              github.com/NotShrirang/tinygpt
            </a>
          </div>
        </aside>
      </header>

      {/* ─────────────────────────── 01 · TRY IT ─────────────────────────── */}
      <section className={styles.section} id="demo">
        <div className={styles.twoCol}>
          <SectionHead num="01" label="Try it" title={<>Run them <em>right now</em>, in this tab.</>}>
            Pick a model and load it. The ONNX file downloads once and your
            browser caches it. Inference runs on your device with WebGPU, or
            on the CPU with WASM when WebGPU is not available.
          </SectionHead>

          <aside className={styles.refCard} aria-hidden="true">
            <div className={styles.refHead}>In the demo</div>
            <dl className={styles.refList}>
              {DEMO_MODELS.map(([name, meta]) => (
                <div className={styles.refRow} key={name}>
                  <dt>{name}</dt>
                  <dd>{meta}</dd>
                </div>
              ))}
              <div className={styles.refRow}>
                <dt>Privacy</dt>
                <dd>local-only</dd>
              </div>
            </dl>
            <div className={styles.refFoot}>
              Speed depends on your device. On a CPU, TinyGPT3 writes a
              couple of tokens per second.
            </div>
          </aside>
        </div>
        <LiveDemo />
      </section>

      {/* ─────────────────────────── 02 · FAMILY ─────────────────────────── */}
      <section className={styles.section} id="family">
        <div className={styles.twoCol}>
          <SectionHead num="02" label="The family" title={<>Four models, <em>each one bigger</em> and better trained.</>}>
            Each generation fixed what the last one could not do. TinyGPT2
            learned to follow instructions. TinyGPT2.1 got better data.
            TinyGPT3 got a modern architecture, a real data mix and training
            for long chats.
          </SectionHead>
          <div className={styles.prose}>
            <ul>
              {FAMILY.map(([name, text]) => (
                <li key={name}>
                  <strong>{name}.</strong> {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ─────────────────────────── 03 · TINYGPT3 ─────────────────────────── */}
      <section className={styles.section} id="tinygpt3">
        <SectionHead num="03" label="TinyGPT3-369M" title={<>A <em>hybrid</em>: linear attention with a little full attention.</>}>
          TinyGPT3 uses the same layer layout as Qwen3.5. Three{" "}
          <strong>Gated DeltaNet</strong> layers (linear attention with a
          fixed-size memory) for every one <strong>gated attention</strong>{" "}
          layer. The DeltaNet state does not grow with the context, and the
          attention layers handle exact recall.
        </SectionHead>

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <Specs rows={SPECS_V3} />
            <p style={{ marginTop: "2rem" }}>What else changed from TinyGPT2.1:</p>
            <ul>
              <li>
                <strong>A real data mix.</strong> FineWeb-Edu, DCLM, code,
                FineMath, Cosmopedia and SmolTalk, packed with document
                masking so documents do not see each other.
              </li>
              <li>
                <strong>Modern training.</strong> Muon for the matrices,
                AdamW for the rest, a warmup-stable-decay schedule and
                multi-token prediction heads during pretraining.
              </li>
              <li>
                <strong>Runs anywhere.</strong> Training uses Triton
                kernels. For inference there is a plain PyTorch Gated
                DeltaNet that gives the same outputs, so it runs on a CPU.
              </li>
            </ul>
          </div>

          {/* Forward pass of TinyGPT3, with the hybrid group exposed. */}
          <aside className={styles.archPipeline} aria-hidden="true">
            <div className={styles.archStage}>
              <span className={styles.archStageName}>Token Embedding</span>
              <span className={styles.archStageShape}>49 152 × 1024</span>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archBlock}>
              <span className={styles.archBlockBadge}>×&nbsp;6</span>
              <span className={styles.archBlockName}>Hybrid group</span>
              <div className={styles.archBlockSteps}>
                <div className={`${styles.archStep} ${styles.archStepFfn}`}>
                  <span className={styles.archStepName}>Gated DeltaNet</span>
                  <span className={styles.archStepShape}>12 heads</span>
                </div>
                <div className={`${styles.archStep} ${styles.archStepFfn}`}>
                  <span className={styles.archStepName}>Gated DeltaNet</span>
                  <span className={styles.archStepShape}>state 128²</span>
                </div>
                <div className={`${styles.archStep} ${styles.archStepFfn}`}>
                  <span className={styles.archStepName}>Gated DeltaNet</span>
                  <span className={styles.archStepShape}>fixed size</span>
                </div>
                <div className={`${styles.archStep} ${styles.archStepAttn}`}>
                  <span className={styles.archStepName}>Gated attention</span>
                  <span className={styles.archStepShape}>8 Q · 2 KV</span>
                </div>
                <div className={styles.archStepResidual}>
                  <span>each layer: mixer + SwiGLU</span>
                </div>
              </div>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archStage}>
              <span className={styles.archStageName}>RMSNorm → LM Head</span>
              <span className={styles.archStageShape}>tied weight</span>
            </div>
          </aside>
        </div>
      </section>

      {/* ─────────────────────────── 04 · CHAT ─────────────────────────── */}
      <section className={styles.section} id="chat">
        <SectionHead num="04" label="Chat that remembers" title={<>Trained on <em>long chats</em>, then DPO.</>} />

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <p>
              Most small chat models are tuned on one question and one
              answer. They lose track as soon as you refer back to something.
              So TinyGPT3 was tuned on <strong>long multi-turn chats</strong>{" "}
              from UltraChat and WildChat, plus 10K &ldquo;memory&rdquo; chats
              that end with a question about the chat itself. Then{" "}
              <strong>DPO</strong> on 12.3K preference pairs taught it to
              prefer the better of two answers.
            </p>
            <p>
              In a 9-turn chat test it recalled the previous question, the
              user&rsquo;s name and edited its own haiku on request:{" "}
              <strong>4 of 5 checks</strong>, the best of the models tested.
              Before the long-chat SFT it got 0.5.
            </p>
          </div>

          {/* The chat format, as the model sees it. */}
          <aside className={styles.sftCard} aria-hidden="true">
            <div className={styles.sftCardChrome}>
              <span>chat format</span>
            </div>
            <pre className={styles.sftCode}>
              <span className={styles.sftMuted}>&lt;|im_start|&gt;user</span>
              {"\n"}
              <span className={styles.sftSlot}>Hi, I&rsquo;m Shrirang.</span>
              <span className={styles.sftMuted}>&lt;|im_end|&gt;</span>
              {"\n"}
              <span className={styles.sftMuted}>&lt;|im_start|&gt;assistant</span>
              {"\n"}
              Hi Shrirang! How can I help?
              <span className={styles.sftMuted}>&lt;|im_end|&gt;</span>
              {"\n"}
              <span className={styles.sftMuted}>…</span>
              {"\n"}
              <span className={styles.sftMuted}>&lt;|im_start|&gt;user</span>
              {"\n"}
              <span className={styles.sftSlot}>What&rsquo;s my name?</span>
              <span className={styles.sftMuted}>&lt;|im_end|&gt;</span>
              {"\n"}
              <span className={styles.sftMuted}>&lt;|im_start|&gt;assistant</span>
              {"\n"}
              <span className={styles.sftHighlight}>You said your name is Shrirang.</span>
            </pre>
            <div className={styles.sftStopHead}>Loss on</div>
            <ul className={styles.sftStopList}>
              <li>assistant turns only</li>
            </ul>
          </aside>
        </div>
      </section>

      {/* ─────────────────────────── 05 · RESULTS ─────────────────────────── */}
      <section className={styles.section} id="results">
        <SectionHead num="05" label="How it compares" title={<>Close to Gemma-3-270M, with <em>1000× fewer</em> tokens.</>}>
          Every model runs through the same tests. The best number in each
          column is in bold, and the TinyGPT rows are tinted.
        </SectionHead>

        <h3 className={styles.tableTitle}>Zero-shot benchmarks · accuracy %</h3>
        <ScoreTable
          label="Zero-shot benchmark scores"
          lead={["Params", "Tokens"]}
          cols={BENCH_COLS}
          rows={BENCH_ROWS.map((r) => ({ ...r, lead: [r.params, r.tokens] }))}
        />
        <p className={styles.tableNote}>
          lm-eval harness, 0-shot. MMLU, WinoGrande and LAMBADA use accuracy,
          the rest use length-normalized accuracy. MMLU is at chance (25%)
          for every model here.
        </p>

        <h3 className={styles.tableTitle}>Chat, questions and essays</h3>
        <ScoreTable label="Generation test scores" lead={[]} cols={TEST_COLS} rows={TEST_ROWS} digits={0} />
        <div className={styles.prose}>
          <ul className={styles.tableNoteList}>
            <li>
              <strong>9-turn chat.</strong> The same chat for every model, with
              5 checks: the previous question, a reaction to &ldquo;Bruh&rdquo;,
              a follow-up edit, the user&rsquo;s name and the question count.
              No model got the count right.
            </li>
            <li>
              <strong>10 questions.</strong> Science, a word problem, advice, a
              book, code and geography. Scored 1, 0.5 or 0 per answer. Gemma
              knows the most facts. TinyGPT3 still makes some up.
            </li>
            <li>
              <strong>GRE essay.</strong> 5 &ldquo;Analyze an Issue&rdquo;
              claims. All essays were shuffled with the model names hidden and
              scored by one grader on the official 0-6 rubric. TinyGPT3 writes
              organized 400-word essays but often switches sides and gives no
              concrete examples.
            </li>
          </ul>
        </div>
      </section>

      {/* ─────────────────────────── 06 · TINYGPT2.1 ─────────────────────────── */}
      <section className={styles.section} id="tinygpt2-1">
        <SectionHead num="06" label="TinyGPT2.1" title={<>A 95M model in <em>8 GB</em> of VRAM.</>}>
          TinyGPT2.1 is a Llama-style decoder (GQA, RoPE, RMSNorm, tied
          embeddings) pretrained on 3B tokens of FineWeb-Edu on a single
          RTX 3070 Ti Laptop GPU.
        </SectionHead>

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <Specs rows={SPECS_V21} />
            <p style={{ marginTop: "2rem" }}>
              In float32, 95M parameters take 380 MB for the weights alone,
              and Adam&rsquo;s state doubles that. These made it fit:
            </p>
            <ul>
              <li>
                <strong>Mixed precision.</strong> Forward pass in bf16, master
                weights in fp32.
              </li>
              <li>
                <strong>Fused linear + cross-entropy</strong> (Liger kernel),
                so the full logits tensor is never stored.
              </li>
              <li>
                <strong>Gradient checkpointing and accumulation</strong> for
                a sane batch size in little memory.
              </li>
            </ul>
            <p>
              Then 2 epochs of SFT on 495K examples (smol-smoltalk, answering
              from documents with citations, and small talk) with the loss on
              the response only.
            </p>
          </div>

          <aside className={styles.memBudget} aria-hidden="true">
            <div className={styles.memBudgetHead}>
              <span className={styles.memBudgetTitle}>8 GB</span>
              <span className={styles.memBudgetSub}>RTX 3070 Ti</span>
            </div>
            <div className={styles.memRows}>
              {[
                { label: "Weights · FP16", width: 5.3, val: "~190 MB", tone: "weights" },
                { label: "Optimizer · Adam", width: 11, val: "~380 MB", tone: "optim" },
                { label: "Activations + KV", width: 56, val: "~2 GB", tone: "acts" },
                { label: "Buffer / headroom", width: 28, val: "~1 GB", tone: "free" },
              ].map((r, i) => (
                <div key={r.label} className={styles.memRow} style={{ animationDelay: `${i * 150}ms` }}>
                  <span className={styles.memRowLabel}>{r.label}</span>
                  <span className={styles.memRowTrack}>
                    <span
                      className={`${styles.memRowBar} ${styles[`memRow_${r.tone}`]}`}
                      style={{ width: `${r.width}%` }}
                    />
                  </span>
                  <span className={styles.memRowVal}>{r.val}</span>
                </div>
              ))}
            </div>
            <div className={styles.memBudgetFooter}>
              <span className={styles.memBudgetDot} />
              <span>
                Without AMP + checkpointing: <strong>OOM by step 1.</strong>
              </span>
            </div>
          </aside>
        </div>
      </section>

      {/* ─────────────────────────── 07 · BROWSER ─────────────────────────── */}
      <section className={styles.section} id="onnx">
        <SectionHead num="07" label="In the browser" title="PyTorch to ONNX to your device." />

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <p>
              Browsers cannot load a PyTorch checkpoint, so each model is
              exported once to ONNX and run with{" "}
              <a href="https://onnxruntime.ai/docs/tutorials/web/" {...ext}>
                onnxruntime-web
              </a>
              .
            </p>
            <ul>
              <li>
                <strong>TinyGPT2 and 2.1.</strong> RoPE is rewritten with real
                cos/sin tables, because ONNX has no complex numbers. The KV
                cache and the causal mask are plain inputs, so one graph does
                both the prompt and each new token.
              </li>
              <li>
                <strong>TinyGPT3.</strong> Weights are stored in 4 bits (283 MB
                instead of 1.5 GB). Each DeltaNet layer passes its state in
                and out of the graph like a KV cache. The prompt goes in 32
                tokens at a time. Within each piece the DeltaNet update is
                solved with plain matrix products, so it needs no special
                kernels.
              </li>
            </ul>
            <p>
              Tokenization runs in the page too: <code>js-tiktoken</code> for
              the TinyGPT2 models and <code>tokenizers.js</code> for TinyGPT3.
            </p>
          </div>

          <aside className={styles.convPipeline} aria-hidden="true">
            <div className={styles.convStep}>
              <span className={styles.convStepIdx}>01</span>
              <span className={styles.convStepFmt}>.pt</span>
              <span className={styles.convStepName}>PyTorch weights</span>
              <span className={styles.convStepMeta}>TinyGPT3 · 738 MB bf16</span>
            </div>
            <span className={styles.convArrow}>↓</span>
            <div className={`${styles.convStep} ${styles.convStepActive}`}>
              <span className={styles.convStepIdx}>02</span>
              <span className={styles.convStepFmt}>.onnx</span>
              <span className={styles.convStepName}>4-bit weights · state in / state out</span>
              <span className={styles.convStepMeta}>HF Hub · 283 MB</span>
            </div>
            <span className={styles.convArrow}>↓</span>
            <div className={styles.convStep}>
              <span className={styles.convStepIdx}>03</span>
              <span className={styles.convStepFmt}>WebGPU / WASM</span>
              <span className={styles.convStepName}>onnxruntime-web</span>
              <span className={styles.convStepMeta}>your device</span>
            </div>
          </aside>
        </div>
      </section>

      {/* ─────────────────────────── 08 · LINKS ─────────────────────────── */}
      <section className={styles.section} id="links">
        <SectionHead num="08" label="Where it lives" title={<>All <em>open source.</em></>} />
        <ul className={styles.linkList}>
          {LINKS.map((l) => {
            const internal = l.href.startsWith("/");
            const Tag = internal ? Link : "a";
            const props = internal ? { to: l.href } : { href: l.href, ...ext };
            return (
              <li key={l.href}>
                <Tag {...props} className={styles.linkRow}>
                  <span className={styles.linkLabel}>{l.label}</span>
                  <span className={styles.linkArrow} aria-hidden="true">
                    ›
                  </span>
                </Tag>
              </li>
            );
          })}
        </ul>
      </section>

      <footer className={styles.closing}>
        <p className={styles.closingPara}>
          Back to{" "}
          <Link to="/" className={styles.closingLink}>
            the rest of the site
          </Link>
          .
        </p>
      </footer>
    </article>
  );
}
