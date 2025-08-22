# server/gptzero/run_detect.py
# Wrapper around the local GPTZero-like implementation.
# Reads JSON from stdin: {"text": "..."}
# Outputs JSON to stdout:
# {"perplexity": float, "burstiness": float, "aiScore": int(0-100), "verdict":"Likely AI"|"Likely Human"}

import sys, json, math

# If you placed the MIT repo files here, we can import from model.py
# Fallback to a simple heuristic if import fails (so the route still responds).
try:
    from model import GPT2PPL
    HAVE_MODEL = True
except Exception:
    HAVE_MODEL = False

def simple_sentence_split(text):
    # very naive sentence splitting
    import re
    s = re.split(r'(?<=[.!?])\s+', text.strip())
    return [x.strip() for x in s if x.strip()]

def compute_heuristic(text):
    # Fallback heuristic if HuggingFace/torch isn't available.
    # Lower variety -> more AI-like. Very rough.
    words = [w.lower() for w in text.split()]
    uniq = len(set(words))
    n = len(words) if words else 1
    variety = uniq / n
    # Short sentences + low variety -> AI-ish
    sents = simple_sentence_split(text)
    avg_len = sum(len(s.split()) for s in sents) / max(1, len(sents))
    burstiness = float(avg_len)  # proxy
    perplexity = max(5.0, 120.0 * (1.0 - variety) + (40.0 - avg_len))  # fake-ish but stable

    # aiScore: higher = more AI-like
    # Low perplexity and low burstiness → higher AI score
    ai_raw = 0.0
    ai_raw += max(0.0, (60.0 - perplexity)) * 0.8   # lower ppl → more AI
    ai_raw += max(0.0, (18.0 - burstiness)) * 2.5   # shorter avg sentences → more AI
    aiScore = int(max(0, min(100, 50 + ai_raw / 2.5)))

    verdict = "Likely Human" if aiScore < 50 else "Likely AI"
    return perplexity, burstiness, aiScore, verdict

def main():
    raw = sys.stdin.read()
    try:
        data = json.loads(raw or "{}")
    except Exception:
        data = {}
    text = (data.get("text") or "").strip()
    if not text:
        print(json.dumps({"error":"empty text"}))
        return

    if HAVE_MODEL:
        try:
            model = GPT2PPL()
            # GPTZero replication typically returns average perplexity and "burstiness" (variance across sentences).
            # We'll compute sentence-level ppl and variance as burstiness proxy.
            sents = simple_sentence_split(text)
            if not sents:
                sents = [text]
            ppl_scores = []
            for s in sents:
                ppl_scores.append(float(model(s)))
            if len(ppl_scores) == 0:
                ppl_scores = [float(model(text))]
            perplexity = float(sum(ppl_scores) / len(ppl_scores))
            mean = perplexity
            var = sum((x - mean) ** 2 for x in ppl_scores) / max(1, len(ppl_scores))
            burstiness = float(math.sqrt(var))

            # Heuristic mapping to AI-likeness similar to public GPTZero behavior:
            # Low ppl + low burstiness => likely AI
            # Normalize and produce 0–100 AI score
            ppl_term = max(0.0, (60.0 - perplexity)) / 60.0  # lower ppl -> larger term
            burst_term = max(0.0, (8.0 - burstiness)) / 8.0  # lower burst -> larger term
            aiScore = int(max(0, min(100, (ppl_term * 0.65 + burst_term * 0.35) * 100)))
            verdict = "Likely Human" if aiScore < 50 else "Likely AI"

            print(json.dumps({
                "perplexity": round(perplexity, 3),
                "burstiness": round(burstiness, 3),
                "aiScore": aiScore,
                "verdict": verdict
            }))
            return
        except Exception as e:
            # fall back if model loading fails
            pass

    # Fallback heuristic
    perplexity, burstiness, aiScore, verdict = compute_heuristic(text)
    print(json.dumps({
        "perplexity": round(perplexity, 3),
        "burstiness": round(burstiness, 3),
        "aiScore": int(aiScore),
        "verdict": verdict
    }))

if __name__ == "__main__":
    main()
