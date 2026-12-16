"use client";

import React from "react";

interface DefaultFieldProps {
  label?: string;
  value: string | number | undefined | null;
  defaultValue: string | number | undefined | null;
  onChange: (val: string) => void;
  multiline?: boolean;
  rows?: number;
  type?: string;
  className?: string;
  maxLength?: number;
  placeholder?: string;
}

export const DefaultField: React.FC<DefaultFieldProps> = ({
  label,
  value,
  defaultValue,
  onChange,
  multiline = false,
  rows = 2,
  type = "text",
  className = "rounded-lg border px-3 py-2 w-full bg-white text-xs",
  maxLength,
  placeholder,
}) => {
  const defStr = defaultValue === undefined || defaultValue === null ? "" : String(defaultValue);
  const curStr = value === undefined || value === null ? "" : String(value);
  const hasDef = defStr !== "";
  const isDiff = hasDef && curStr !== defStr;
  const resolvedPlaceholder = hasDef ? `Default: ${defStr}` : placeholder || "";

  const handleChange = (next: string) => {
    onChange(maxLength ? next.slice(0, maxLength) : next);
  };

  return (
    <div className="space-y-1 w-full">
      {label && (
        <div className="flex items-center justify-between gap-2">
          <label className="block text-[11px] font-bold text-slate-600">{label}</label>
          {maxLength ? (
            <span className={`text-[10px] font-semibold ${curStr.length >= maxLength ? "text-amber-600" : "text-slate-400"}`}>
              {curStr.length}/{maxLength}
            </span>
          ) : null}
        </div>
      )}
      {multiline ? (
        <textarea
          rows={rows}
          maxLength={maxLength}
          value={curStr}
          placeholder={resolvedPlaceholder}
          onChange={(e) => handleChange(e.target.value)}
          className={className}
        />
      ) : (
        <input
          type={type}
          maxLength={maxLength}
          value={curStr}
          placeholder={resolvedPlaceholder}
          onChange={(e) => handleChange(e.target.value)}
          className={className}
        />
      )}
      {hasDef && (
        <div className="flex items-center justify-between gap-2 text-[11px] leading-tight">
          <span className="text-slate-500 break-words">Default: {defStr}</span>
          {isDiff && (
            <button
              type="button"
              onClick={() => onChange(defStr)}
              className="shrink-0 font-bold text-primary hover:text-[#fc6a1f] underline cursor-pointer"
            >
              Reset to default
            </button>
          )}
        </div>
      )}
    </div>
  );
};
