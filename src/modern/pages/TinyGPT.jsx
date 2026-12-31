import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import styles from "./TinyGPT.module.css";
import LiveDemo from "../components/LiveDemo";

const SPECS = [
  ["Parameters", "95M"],
  ["Layers", "12"],
  ["Embedding dim", "768"],
  ["FFN dim", "2048"],
  ["Query heads", "12"],
  ["KV heads", "4  (GQA, ratio 3)"],
  ["Hidden dim", "2048"],
  ["Context", "512 tokens"],
  ["Vocab", "50 304  (tiktoken gpt2)"],
  ["Position", "Rotary (RoPE, θ = 10 000)"],
  ["Normalization", "RMSNorm  (ε = 1e-6)"],
  ["Activation", "GELU"],
  ["Weight tying", "lm_head ↔ token_embedding"],
  ["Pretrain corpus", "FineWeb-Edu  (3B tokens)"],
  ["Optimizer", "Muon + AdamW"],
  ["Hardware", "1 × RTX 3070 Ti Laptop  (8 GB)"],
  ["Instruction tune", "smol-smoltalk + RAG + small talk  (495K)"],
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

const BENCH_V3 = [
  ["Qwen2.5-0.5B-Instruct", "18T", "56.8"],
  ["SmolLM2-360M-Instruct", "4T", "51.1"],
  ["Gemma-3-270M-it", "6T", "47.2"],
  ["TinyGPT3-369M", "~6B", "47.1"],
  ["GPT-2 Medium (355M)", "WebText", "45.1"],
  ["TinyGPT2.1-Chat (95M)", "3B", "41.5"],
];

const LINKS = [
  {
    label: "GitHub  ·  source code",
    href: "https://github.com/NotShrirang/tinygpt",
  },
  {
    label: "HuggingFace  ·  model weights",
    href: "https://huggingface.co/NotShrirang/tinygpt",
  },
  {
    label: "Streamlit demo  ·  chat with TinyGPT3-369M",
    href: "https://tinygpt.streamlit.app/",
  },
  {
    label: "Blog  ·  Pre-training a 95M LLM on a consumer GPU",
    href: "/blogs/pretraining-95m-llm-consumer-gpu",
  },
];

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
            <span>An LLM I trained from scratch</span>
          </div>
          <h1 className={styles.heroTitle}>
            TinyGPT<sup className={styles.heroStar}>*</sup>
          </h1>
          <p className={styles.heroLede}>
            A family of language models I pretrain from scratch. The newest,{" "}
            <a href="#tinygpt3"><strong>TinyGPT3-369M</strong></a>, is a hybrid
            Gated DeltaNet model that holds a multi-turn chat.
          </p>
          <p className={styles.heroLede}>
            The one below is <strong>TinyGPT2.1</strong>, a{" "}
            <strong>95M-parameter</strong> language model, pretrained
            from scratch on <strong>3B tokens of FineWeb-Edu</strong>{" "}
            with a single <strong>RTX 3070 Ti Laptop GPU (8 GB VRAM)</strong>,
            instruction-tuned for chat, and ONNX-converted so it
            runs <em>locally in your browser</em>.
          </p>
          <p className={styles.heroFoot}>
            <span className={styles.heroStarInline}>*</span> small enough to
            fit on a consumer GPU; large enough to write a real sentence.
          </p>
        </div>

        {/* Desktop-only code preview card — shows the model in 6 lines of
            Python. Visually echoes the dark terminal of the live demo. */}
        <aside className={styles.heroSide} aria-hidden="true">
          <div className={styles.codeCard}>
            <div className={styles.codeCardChrome}>
              <span className={styles.codeDot} />
              <span className={styles.codeDot} />
              <span className={styles.codeDot} />
              <span className={styles.codeFile}>example.py</span>
            </div>
            <pre className={styles.codeBlock}>
              <span className={styles.codeLine}>
                <span className={styles.kw}>from</span>{" "}
                <span className={styles.mod}>tinygpt</span>{" "}
                <span className={styles.kw}>import</span>{" "}
                <span className={styles.cls}>TinyGPT2</span>
              </span>
              {"\n\n"}
              <span className={styles.codeLine}>
                model{" "}
                <span className={styles.op}>=</span>{" "}
                <span className={styles.cls}>TinyGPT2</span>
                <span className={styles.op}>.</span>
                <span className={styles.fn}>from_pretrained</span>(
              </span>
              {"\n    "}
              <span className={styles.str}>
                "tinygpt2_ckpt.pth"
              </span>
              {"\n)"}
              {"\n\n"}
              <span className={styles.codeLine}>
                <span className={styles.fn}>print</span>(
                model<span className={styles.op}>.</span>
                <span className={styles.fn}>generate</span>(
              </span>
              {"\n    "}
              <span className={styles.str}>"What is attention?"</span>
              {","}
              {"\n    "}
              <span className={styles.arg}>max_new_tokens</span>
              <span className={styles.op}>=</span>
              <span className={styles.num}>40</span>
              {",\n))"}
              {"\n\n"}
              <span className={styles.cm}># 95 308 544 params · all yours</span>
              <span className={styles.cursor} aria-hidden="true" />
            </pre>
          </div>
          <div className={styles.heroSideFooter}>
            <span className={styles.heroSideDot} />
            <a
              href="https://github.com/NotShrirang/tinygpt"
              target="_blank"
              rel="noreferrer noopener"
              className={styles.heroSideLink}
            >
              github.com/NotShrirang/tinygpt
            </a>
          </div>
        </aside>
      </header>

      {/* ─────────────────────────── LIVE DEMO ─────────────────────────── */}
      <section className={styles.section} id="demo">
        <div className={styles.twoCol}>
          <div className={styles.sectionHead}>
            <div className={styles.sectionLabel}>
              <span className={styles.sectionNum}>01</span>
              <span className={styles.sectionLabelText}>Try it</span>
            </div>
            <h2 className={styles.sectionTitle}>
              Run it <em>right now</em>, in this tab.
            </h2>
            <p className={styles.sectionLede}>
              Click to download the ONNX weights (~536 MB, cached on first
              load). Inference runs entirely on your device via WebGPU,
              with WASM fallback. Nothing about your prompts leaves the
              page.
            </p>
          </div>

          {/* Quick-reference card — fills the right side and tells the
              visitor what they're about to load, in 5 lines. */}
          <aside className={styles.refCard} aria-hidden="true">
            <div className={styles.refHead}>Quick reference</div>
            <dl className={styles.refList}>
              <div className={styles.refRow}>
                <dt>Parameters</dt>
                <dd>95M</dd>
              </div>
              <div className={styles.refRow}>
                <dt>Download</dt>
                <dd>~536 MB · once</dd>
              </div>
              <div className={styles.refRow}>
                <dt>Backend</dt>
                <dd>WebGPU / WASM</dd>
              </div>
              <div className={styles.refRow}>
                <dt>Speed</dt>
                <dd>~5–15 tok/s</dd>
              </div>
              <div className={styles.refRow}>
                <dt>Privacy</dt>
                <dd>local-only</dd>
              </div>
            </dl>
            <div className={styles.refFoot}>
              Fluent English · often wrong facts — it's 95M.
            </div>
          </aside>
        </div>
        <LiveDemo />
      </section>

      {/* ─────────────────────────── TINYGPT3 ─────────────────────────── */}
      <section className={styles.section} id="tinygpt3">
        <div className={styles.sectionHead}>
          <div className={styles.sectionLabel}>
            <span className={styles.sectionNum}>02</span>
            <span className={styles.sectionLabelText}>TinyGPT3-369M</span>
          </div>
          <h2 className={styles.sectionTitle}>
            The newest one: a <em>hybrid</em> that remembers the chat.
          </h2>
          <p className={styles.sectionLede}>
            369M parameters with the same layer layout as Qwen3.5: three{" "}
            <strong>Gated DeltaNet</strong> layers (linear attention with a
            fixed-size memory) for every one <strong>gated attention</strong>{" "}
            layer. Pretrained on about <strong>6B tokens</strong>, then tuned
            on long multi-turn chats and DPO.{" "}
            <a
              href="https://tinygpt.streamlit.app/"
              target="_blank"
              rel="noreferrer noopener"
            >
              Chat with it on Streamlit
            </a>
            .
          </p>
        </div>

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <dl className={styles.specs}>
              {SPECS_V3.map(([k, v]) => (
                <div className={styles.specRow} key={k}>
                  <dt className={styles.specKey}>{k}</dt>
                  <dd className={styles.specVal}>{v}</dd>
                </div>
              ))}
            </dl>
            <p style={{ marginTop: "2rem" }}>What changed from TinyGPT2.1:</p>
            <ul>
              <li>
                <strong>Hybrid layers.</strong> Gated DeltaNet keeps a
                fixed-size state, so memory does not grow with the context.
                One full attention layer in four handles exact recall.
              </li>
              <li>
                <strong>A real data mix.</strong> FineWeb-Edu, DCLM, code,
                FineMath, Cosmopedia and SmolTalk, packed with document
                masking, with Muon and a warmup-stable-decay schedule.
              </li>
              <li>
                <strong>Chat that remembers.</strong> SFT on long chats from
                UltraChat and WildChat plus 10K &ldquo;memory&rdquo; chats
                that end with a question about the chat itself, then DPO on
                12.3K preference pairs (reward accuracy 0.75).
              </li>
              <li>
                <strong>Runs on CPU.</strong> Training uses Triton kernels.
                For inference there is a plain PyTorch version of Gated
                DeltaNet that gives the same outputs, so the Streamlit demo
                runs on a free CPU.
              </li>
            </ul>
            <p>
              In a 9-turn chat test it recalled the previous question, the
              user&rsquo;s name and edited its own haiku on request (4 of 5
              checks). Qwen2.5-0.5B and SmolLM2-360M got 3, Gemma-3-270M
              got 1.5. It still makes up facts: it is a small model.
            </p>
          </div>

          <aside className={styles.refCard}>
            <div className={styles.refHead}>Zero-shot average · 8 benchmarks</div>
            <dl className={styles.refList}>
              {BENCH_V3.map(([name, tokens, avg]) => (
                <div className={styles.refRow} key={name}>
                  <dt>
                    {name.startsWith("TinyGPT3") ? <strong>{name}</strong> : name}
                  </dt>
                  <dd>
                    {avg} · {tokens}
                  </dd>
                </div>
              ))}
            </dl>
            <div className={styles.refFoot}>
              Score · pretraining tokens. MMLU, HellaSwag, ARC-E/C, PIQA,
              WinoGrande, SciQ, LAMBADA. Matches Gemma-3-270M with about
              1000× fewer tokens.
            </div>
          </aside>
        </div>
      </section>

      {/* ─────────────────────────── SPECS ─────────────────────────── */}
      <section className={styles.section} id="specs">
        <div className={styles.sectionHead}>
          <div className={styles.sectionLabel}>
            <span className={styles.sectionNum}>03</span>
            <span className={styles.sectionLabelText}>TinyGPT2.1 architecture</span>
          </div>
          <h2 className={styles.sectionTitle}>
            A modern decoder-only transformer, <em>shrunk down.</em>
          </h2>
          <p className={styles.sectionLede}>
            Same building blocks as Llama / Mistral — Grouped-Query
            Attention, Rotary positions, RMSNorm — with weight tying
            between the embedding and the LM head to keep the parameter
            count honest.
          </p>
        </div>

        <div className={styles.twoCol}>
          <dl className={styles.specs}>
            {SPECS.map(([k, v]) => (
              <div className={styles.specRow} key={k}>
                <dt className={styles.specKey}>{k}</dt>
                <dd className={styles.specVal}>{v}</dd>
              </div>
            ))}
          </dl>

          {/* TinyGPT2 architecture diagram — vertical pipeline showing the
              real forward pass, with the decoder block's internals exposed
              and labeled with the actual TinyGPT2 dimensions. */}
          <aside className={styles.archPipeline} aria-hidden="true">
            <div className={styles.archStage}>
              <span className={styles.archStageName}>Tokens</span>
              <span className={styles.archStageShape}>seq · int64</span>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archStage}>
              <span className={styles.archStageName}>Token Embedding</span>
              <span className={styles.archStageShape}>50 304 × 768</span>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archBlock}>
              <span className={styles.archBlockBadge}>×&nbsp;12</span>
              <span className={styles.archBlockName}>TinyGPT2 Block</span>
              <div className={styles.archBlockSteps}>
                <div className={styles.archStep}>
                  <span className={styles.archStepName}>RMSNorm</span>
                </div>
                <div className={`${styles.archStep} ${styles.archStepAttn}`}>
                  <span className={styles.archStepName}>GQA · RoPE</span>
                  <span className={styles.archStepShape}>12 Q · 4 KV</span>
                </div>
                <div className={styles.archStepResidual}>
                  <span>+ residual</span>
                </div>
                <div className={styles.archStep}>
                  <span className={styles.archStepName}>RMSNorm</span>
                </div>
                <div className={`${styles.archStep} ${styles.archStepFfn}`}>
                  <span className={styles.archStepName}>FFN · GELU</span>
                  <span className={styles.archStepShape}>768 → 2048 → 768</span>
                </div>
                <div className={styles.archStepResidual}>
                  <span>+ residual</span>
                </div>
              </div>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archStage}>
              <span className={styles.archStageName}>RMSNorm</span>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archStage}>
              <span className={styles.archStageName}>LM Head</span>
              <span className={styles.archStageShape}>tied weight</span>
            </div>
            <span className={styles.archConn} />

            <div className={styles.archStage}>
              <span className={styles.archStageName}>Logits</span>
              <span className={styles.archStageShape}>seq × 50 304</span>
            </div>
          </aside>
        </div>
      </section>

      {/* ─────────────────────────── TRAINING ─────────────────────────── */}
      <section className={styles.section} id="training">
        <div className={styles.sectionHead}>
          <div className={styles.sectionLabel}>
            <span className={styles.sectionNum}>04</span>
            <span className={styles.sectionLabelText}>TinyGPT2.1 pretraining</span>
          </div>
          <h2 className={styles.sectionTitle}>
            Fitting a 95M model into <em>8 GB</em> of VRAM.
          </h2>
          <p className={styles.sectionLede}>
            3B tokens of <strong>FineWeb-Edu</strong> in 16.6 hours, on a
            single RTX 3070 Ti Laptop GPU — the same GPU you can buy used
            for the price of one month of ChatGPT Pro.
          </p>
        </div>

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <p>
              The whole point of TinyGPT was the constraint. 95M
              parameters in float32 is{" "}
              <strong>380 MB just for the weights</strong> — before you
              account for gradients, Adam's momentum + variance state
              (which is <em>2×</em> the weights), activations, and the
              KV cache. Naive training OOMs in seconds.
            </p>
            <p>The tricks that made it fit:</p>
            <ul>
              <li>
                <strong>Mixed-precision (AMP)</strong> — forward in
                float16 / bfloat16, master weights in float32, dynamic
                loss scaling. Cuts activation memory roughly in half.
              </li>
              <li>
                <strong>Gradient accumulation</strong> — micro-batches
                that fit, accumulated to a sane effective batch size
                before each optimizer step.
              </li>
              <li>
                <strong>Fused linear + cross-entropy</strong> via the
                Liger Triton kernel — skips materializing the
                (seq × vocab) logits tensor during the loss, which is
                otherwise the single biggest activation in the graph.
              </li>
              <li>
                <strong>Gradient checkpointing</strong> on the
                transformer blocks — recompute activations on the
                backward pass instead of storing them.
              </li>
            </ul>
          </div>

          {/* VRAM budget — row-based labeled bars. Each row: label · bar ·
              size. Cleaner than cramming labels into a segmented bar. Bars
              fade-in in sequence to suggest memory accumulating. */}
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
                <div
                  key={r.label}
                  className={styles.memRow}
                  style={{ animationDelay: `${i * 150}ms` }}
                >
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
                Without AMP + checkpointing:{" "}
                <strong>OOM by step 1.</strong>
              </span>
            </div>
          </aside>
        </div>
      </section>

      {/* ────────────────────── INSTRUCTION TUNING ────────────────────── */}
      <section className={styles.section} id="sft">
        <div className={styles.sectionHead}>
          <div className={styles.sectionLabel}>
            <span className={styles.sectionNum}>05</span>
            <span className={styles.sectionLabelText}>Instruction tuning</span>
          </div>
          <h2 className={styles.sectionTitle}>
            <em>495K chat examples</em>, response-only loss.
          </h2>
        </div>

        <div className={styles.twoCol}>
          <div className={styles.prose}>
            <p>
              After pretraining, the base model was fine-tuned for 2 epochs
              on <strong>495K examples</strong>: general instructions from{" "}
              <strong>smol-smoltalk</strong>, answering from documents with
              citations, and small talk (&ldquo;Hi&rdquo;, &ldquo;Who are
              you?&rdquo;). It uses a
              standard SFT loop with a critical detail:{" "}
              <strong>response-only loss masking</strong> — the model is
              only penalized for its predictions after the{" "}
              <code>### Response:</code> marker, not for parroting the
              instruction back.
            </p>
            <p>
              This same template is used in the browser demo — your input
              gets wrapped before tokenization, and generation stops when
              the model emits one of the stop tokens listed on the right.
            </p>
          </div>

          {/* Template + stop tokens card. Dark code block (like the demo
              terminal) showing the actual Alpaca format, with the live
              stop-token list beneath it. */}
          <aside className={styles.sftCard} aria-hidden="true">
            <div className={styles.sftCardChrome}>
              <span>prompt.txt</span>
            </div>
            <pre className={styles.sftCode}>
              <span className={styles.sftMuted}>### Instruction:</span>
              {"\n"}
              <span className={styles.sftSlot}>{"{user prompt}"}</span>
              {"\n\n"}
              <span className={styles.sftMuted}>### Response:</span>
              {"\n"}
              <span className={styles.sftHighlight}>
                {"{model continues here}"}
              </span>
            </pre>
            <div className={styles.sftStopHead}>Stop tokens</div>
            <ul className={styles.sftStopList}>
              <li>
                <code>### Instruction:</code>
              </li>
              <li>
                <code>### Response:</code>
              </li>
              <li>
                <code>&lt;|endoftext|&gt;</code>
              </li>
            </ul>
          </aside>
        </div>
      </section>

      {/* ────────────────────── BROWSER INFERENCE ────────────────────── */}
      <section className={styles.section} id="onnx">
        <div className={styles.sectionHead}>
          <div className={styles.sectionLabel}>
            <span className={styles.sectionNum}>06</span>
            <span className={styles.sectionLabelText}>Browser inference</span>
          </div>
          <h2 className={styles.sectionTitle}>
            PyTorch checkpoint to ONNX to WebGPU.
          </h2>
        </div>

        <div className={styles.twoCol}>
        <div className={styles.prose}>
          <p>
            Browsers can't load <code>.pth</code> directly — pickle is a
            code-execution format, no browser has a Python interpreter,
            and even if they did the model code is needed too. So the
            checkpoint is exported once, offline, to ONNX with three
            specific changes that make a Llama-style architecture
            web-friendly:
          </p>
          <ul>
            <li>
              <strong>RoPE rewritten in real arithmetic.</strong> The
              original uses <code>torch.view_as_complex</code> — ONNX has
              no complex tensor type. Replaced with cos/sin tables passed
              as inputs, mathematically identical.
            </li>
            <li>
              <strong>KV cache externalized as flat tensors.</strong> The
              PyTorch forward returns a list of <code>(K, V)</code>{" "}
              tuples; ONNX wants a flat signature. 24 paired tensors
              (12 layers × 2) go in, 24 come out.
            </li>
            <li>
              <strong>Causal mask as an explicit input,</strong> not
              SDPA's <code>is_causal=True</code> flag. Lets one graph
              handle both the prefill (multi-token) and decode (single
              token + KV cache) phases.
            </li>
          </ul>
          <p>
            The resulting ONNX runs on{" "}
            <a
              href="https://onnxruntime.ai/docs/tutorials/web/"
              target="_blank"
              rel="noreferrer noopener"
            >
              onnxruntime-web
            </a>
            . WebGPU is the primary execution provider; WASM (CPU)
            handles fallback. Tokenization on the browser side uses{" "}
            <code>js-tiktoken</code> with the same <code>gpt2</code>{" "}
            encoding the model was trained on.
          </p>
        </div>

        {/* Conversion-pipeline visual: .pth → .onnx → WebGPU.
            Each step is a card with format / size / runtime. */}
        <aside className={styles.convPipeline} aria-hidden="true">
          <div className={styles.convStep}>
            <span className={styles.convStepIdx}>01</span>
            <span className={styles.convStepFmt}>.pth</span>
            <span className={styles.convStepName}>PyTorch checkpoint</span>
            <span className={styles.convStepMeta}>local · 1.2 GB</span>
          </div>
          <span className={styles.convArrow}>↓</span>
          <div className={`${styles.convStep} ${styles.convStepActive}`}>
            <span className={styles.convStepIdx}>02</span>
            <span className={styles.convStepFmt}>.onnx</span>
            <span className={styles.convStepName}>
              Real RoPE · flat KV · explicit mask
            </span>
            <span className={styles.convStepMeta}>HF Hub · ~536 MB</span>
          </div>
          <span className={styles.convArrow}>↓</span>
          <div className={styles.convStep}>
            <span className={styles.convStepIdx}>03</span>
            <span className={styles.convStepFmt}>WebGPU</span>
            <span className={styles.convStepName}>onnxruntime-web</span>
            <span className={styles.convStepMeta}>your device</span>
          </div>
        </aside>
        </div>
      </section>

      {/* ─────────────────────────── LINKS ─────────────────────────── */}
      <section className={styles.section} id="links">
        <div className={styles.sectionHead}>
          <div className={styles.sectionLabel}>
            <span className={styles.sectionNum}>07</span>
            <span className={styles.sectionLabelText}>Where it lives</span>
          </div>
          <h2 className={styles.sectionTitle}>
            All <em>open source.</em>
          </h2>
        </div>
        <ul className={styles.linkList}>
          {LINKS.map((l) => {
            const internal = l.href.startsWith("/");
            const props = internal
              ? { to: l.href, as: Link }
              : { href: l.href, target: "_blank", rel: "noreferrer noopener" };
            const Tag = internal ? Link : "a";
            return (
              <li key={l.href}>
                <Tag {...props} className={styles.linkRow}>
                  <span className={styles.linkLabel}>{l.label}</span>
                  <span className={styles.linkArrow} aria-hidden="true">
                    {internal ? "›" : "›"}
                  </span>
                </Tag>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ─────────────────────────── CLOSING ─────────────────────────── */}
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
