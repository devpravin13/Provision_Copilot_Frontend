import { useState, useEffect } from "react";

interface Props {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  withInput?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  onConfirm: (value?: string) => void;
  onCancel: () => void;
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger = false,
  withInput = false,
  inputLabel = "Comment (optional)",
  inputPlaceholder = "",
  onConfirm,
  onCancel,
}: Props) {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!isOpen) setValue("");
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative bg-[#111] border border-[#222] rounded-xl shadow-2xl w-full max-w-md p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="text-white font-mono font-bold text-base">{title}</h3>
            <p className="text-zinc-400 font-mono text-xs mt-1 leading-relaxed">
              {message}
            </p>
          </div>
          <button
            onClick={onCancel}
            className="text-zinc-600 hover:text-white transition-colors ml-4 flex-shrink-0"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Optional input */}
        {withInput && (
          <div className="mb-5">
            <label className="block text-[11px] font-mono text-zinc-400 mb-1.5 tracking-widest">
              {inputLabel.toUpperCase()}
            </label>
            <textarea
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={inputPlaceholder}
              rows={3}
              className="w-full bg-[#0d0d0d] border border-[#2a2a2a] rounded-lg px-3 py-2 text-sm text-white font-mono placeholder:text-zinc-700 focus:outline-none focus:border-[#ff7900] transition-colors resize-none"
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-xs font-mono text-zinc-400 hover:text-white border border-[#2a2a2a] hover:border-zinc-500 rounded-lg transition-all"
          >
            {cancelLabel.toUpperCase()}
          </button>
          <button
            onClick={() => onConfirm(withInput ? value : undefined)}
            className={`px-4 py-2 text-xs font-mono font-bold rounded-lg transition-all ${
              danger
                ? "bg-red-500/90 hover:bg-red-500 text-white"
                : "bg-[#ff7900] hover:bg-[#e86e00] text-black"
            }`}
          >
            {confirmLabel.toUpperCase()}
          </button>
        </div>
      </div>
    </div>
  );
}