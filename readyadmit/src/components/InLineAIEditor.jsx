import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";

export default function InlineAIEditor({ value="", onChange, placeholder="Type here…" }) {
  const ref = useRef(null);
  const [bubble, setBubble] = useState(null); // { x, y, text }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ref.current) return;
    if (ref.current.innerText !== value) ref.current.innerText = value || "";
  }, [value]);

  function handleInput() {
    const text = ref.current?.innerText || "";
    onChange?.(text);
  }

  function selectionText() {
    const sel = window.getSelection();
    return sel ? sel.toString() : "";
  }
  function selectionRect() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0).cloneRange();
    if (range.collapsed) return null;
    const rect = range.getBoundingClientRect();
    return rect && rect.width ? rect : null;
  }
  function maybeShowBubble() {
    const text = selectionText();
    const rect = selectionRect();
    if (text && rect) {
      setBubble({ text, x: rect.left + rect.width / 2 + window.scrollX, y: rect.top - 8 + window.scrollY });
    } else {
      setBubble(null);
    }
  }

  async function improve() {
    if (!bubble?.text) return;
    try {
      setBusy(true);
      const payload = bubble.text.trim().length < 50 ? (ref.current?.innerText || "") : bubble.text;
      const res = await api("/essay-preview", { method: "POST", body: JSON.stringify({ essay: payload }) });
      const replacement = res?.rewritten_intro?.trim() || bubble.text;
      replaceSelection(replacement);
      setBubble(null);
      handleInput();
    } finally {
      setBusy(false);
    }
  }

  function replaceSelection(newText) {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    range.deleteContents();
    range.insertNode(document.createTextNode(newText));
    sel.removeAllRanges();
  }

  return (
    <div className="relative">
      <div
        ref={ref}
        className="inline-editor"
        contentEditable
        role="textbox"
        spellCheck
        onInput={handleInput}
        onKeyUp={maybeShowBubble}
        onMouseUp={maybeShowBubble}
        data-placeholder={placeholder}
        aria-label={placeholder}
      />
      {bubble && (
        <div
          className="ai-bubble"
          style={{ left: bubble.x, top: bubble.y, transform: "translate(-50%,-100%)" }}
        >
          <span className="muted">AI</span>
          <button disabled={busy} onClick={improve}>
            {busy ? "Improving…" : "Improve selection"}
          </button>
        </div>
      )}
    </div>
  );
}
