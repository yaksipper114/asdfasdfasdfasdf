import { useEffect, useMemo, useRef, useState } from "react";

export default function NiceSelect({
  value,
  onChange,
  options = [],                 // [{value, label, disabled?}]
  placeholder = "Select…",
  className = "",
  size = "md",                  // "sm" | "md"
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [typeBuf, setTypeBuf] = useState("");
  const wrapRef = useRef(null);
  const listRef = useRef(null);

  const idxByValue = useMemo(
    () => options.findIndex(o => o.value === value),
    [options, value]
  );
  const label = idxByValue >= 0 ? (options[idxByValue]?.label ?? "") : placeholder;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  // simple typeahead
  useEffect(() => {
    if (!open || !typeBuf) return;
    const i = options.findIndex(o =>
      !o.disabled && String(o.label || "").toLowerCase().startsWith(typeBuf)
    );
    if (i >= 0) setActive(i);
    const t = setTimeout(() => setTypeBuf(""), 600);
    return () => clearTimeout(t);
  }, [typeBuf, open, options]);

  function commit(i) {
    const opt = options[i];
    if (!opt || opt.disabled) return;
    onChange?.(opt.value);
    setOpen(false);
  }

  function onKey(e) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ")) {
      e.preventDefault(); setOpen(true); setActive(Math.max(0, idxByValue)); return;
    }
    if (!open) return;

    if (e.key === "Escape") { e.preventDefault(); setOpen(false); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((p) => Math.min(options.length - 1, Math.max(0, p + 1))); return; }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActive((p) => Math.max(0, (p < 0 ? options.length - 1 : p - 1))); return; }
    if (e.key === "Enter")     { e.preventDefault(); commit(active >= 0 ? active : idxByValue); return; }
    if (e.key === " ")         { e.preventDefault(); commit(active >= 0 ? active : idxByValue); return; }

    // typeahead
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      setTypeBuf((s) => (s + e.key).toLowerCase());
    }
  }

  useEffect(() => {
    if (!open) return;
    const el = listRef.current?.querySelector(`[data-idx="${active}"]`);
    if (el) el.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const pad = size === "sm" ? "px-2.5 py-1.5 text-[13px] rounded-md" : "px-3.5 py-2 text-sm rounded-lg";

  return (
    <div ref={wrapRef} className={`relative ${className}`} onKeyDown={onKey}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open ? "true" : "false"}
        className={[
          "w-full bg-white border border-gray-200 text-gray-900 shadow-sm outline-none",
          "transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100",
          "inline-flex items-center justify-between gap-2",
          pad, "rounded-lg"
        ].join(" ")}
        onClick={() => setOpen((v) => !v)}
      >
        <span className={idxByValue < 0 ? "text-gray-400" : ""}>{label}</span>
        <svg width="16" height="16" viewBox="0 0 24 24" className="text-gray-500">
          <polyline fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points="6 9 12 15 18 9"/>
        </svg>
      </button>

      {open && (
        <div
          className="absolute z-40 mt-2 w-full rounded-xl border border-gray-200 bg-white shadow-xl ring-1 ring-black/5 overflow-hidden"
          role="listbox"
          ref={listRef}
        >
          <ul className="max-h-64 overflow-auto py-1">
            {options.map((o, i) => {
              const selected = i === idxByValue;
              const isActive = i === active;
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    data-idx={i}
                    role="option"
                    aria-selected={selected}
                    disabled={o.disabled}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => commit(i)}
                    className={[
                      "w-full text-left px-3 py-2 text-sm transition",
                      o.disabled ? "text-gray-400 cursor-not-allowed" :
                      isActive ? "bg-indigo-50 text-indigo-700" :
                      selected ? "bg-blue-50 text-blue-700" : "hover:bg-gray-50",
                    ].join(" ")}
                  >
                    <span className="inline-flex items-center gap-2">
                      {/* selected dot */}
                      <span className={[
                        "inline-block w-1.5 h-1.5 rounded-full",
                        selected ? "bg-blue-600" : "bg-gray-300"
                      ].join(" ")} />
                      {o.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
