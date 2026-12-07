'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your article here... Select text to bold, color, or turn into a heading, or drag & drop an image.',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [htmlMode, setHtmlMode] = useState(false);
  const [textColor, setTextColor] = useState('#430d6e');
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showImgInput, setShowImgInput] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const isInternalChange = useRef(false);

  // Sync external value changes (e.g. clicking "Edit" on another post or clearing form)
  useEffect(() => {
    if (htmlMode || !editorRef.current) return;
    if (isInternalChange.current) {
      isInternalChange.current = false;
      return;
    }
    if (editorRef.current.innerHTML !== (value || '')) {
      editorRef.current.innerHTML = value || '';
    }
  }, [value, htmlMode]);

  const emitChange = () => {
    if (!editorRef.current) return;
    isInternalChange.current = true;
    onChange(editorRef.current.innerHTML);
  };

  const exec = (cmd: string, arg?: string) => {
    if (htmlMode) return;
    editorRef.current?.focus();
    document.execCommand(cmd, false, arg);
    emitChange();
  };

  const insertHtml = (html: string) => {
    if (htmlMode) {
      onChange((value || '') + html);
      return;
    }
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, html);
    emitChange();
  };

  const handleInsertTable = () => {
    const r = Math.max(1, Math.min(10, tableRows));
    const c = Math.max(1, Math.min(8, tableCols));
    let html = '<table><thead><tr>';
    for (let j = 0; j < c; j++) html += `<th>Heading ${j + 1}</th>`;
    html += '</tr></thead><tbody>';
    for (let i = 1; i < r; i++) {
      html += '<tr>';
      for (let j = 0; j < c; j++) html += '<td>Cell text</td>';
      html += '</tr>';
    }
    html += '</tbody></table><p><br/></p>';
    insertHtml(html);
    setShowTablePicker(false);
  };

  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        insertHtml(`<img src="${reader.result}" alt="${file.name}" /><p><br/></p>`);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-2xl border border-purple-200 bg-white overflow-hidden shadow-xs">
      {/* WYSIWYG Toolbar */}
      <div className="bg-slate-50 border-b border-purple-100 px-3 py-2 flex flex-wrap items-center gap-1.5 relative">
        <select
          disabled={htmlMode}
          onChange={(e) => {
            if (e.target.value) exec('formatBlock', e.target.value);
            e.target.value = '';
          }}
          defaultValue=""
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
        >
          <option value="" disabled>Block Format</option>
          <option value="P">Paragraph</option>
          <option value="H1">Heading 1</option>
          <option value="H2">Heading 2</option>
          <option value="H3">Heading 3</option>
          <option value="BLOCKQUOTE">Quote</option>
        </select>

        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'H1')} title="Heading 1" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Heading1 className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'H2')} title="Heading 2" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Heading2 className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'H3')} title="Heading 3" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Heading3 className="w-4 h-4" /></button>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        <button type="button" disabled={htmlMode} onClick={() => exec('bold')} title="Bold" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Bold className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('italic')} title="Italic" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Italic className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('underline')} title="Underline" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Underline className="w-4 h-4" /></button>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        {/* Text Color Picker + Quick Swatches */}
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg border border-slate-200 bg-white">
          <input
            type="color"
            disabled={htmlMode}
            value={textColor}
            onChange={(e) => {
              setTextColor(e.target.value);
              exec('foreColor', e.target.value);
            }}
            title="Pick Text Color"
            className="w-5 h-5 rounded cursor-pointer border-0 p-0"
          />
          {['#430d6e', '#fc7129', '#059669', '#1e293b'].map((c) => (
            <button
              key={c}
              type="button"
              disabled={htmlMode}
              onClick={() => {
                setTextColor(c);
                exec('foreColor', c);
              }}
              title={`Color ${c}`}
              className="w-4 h-4 rounded-full border border-white shadow-xs cursor-pointer"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        <button type="button" disabled={htmlMode} onClick={() => exec('insertUnorderedList')} title="Bullet List" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><List className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('insertOrderedList')} title="Numbered List" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><ListOrdered className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'BLOCKQUOTE')} title="Quote" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Quote className="w-4 h-4" /></button>

        <button
          type="button"
          disabled={htmlMode}
          onClick={() => {
            const url = window.prompt('Enter link URL (https://...)');
            if (url) exec('createLink', url);
          }}
          title="Insert Link"
          className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"
        >
          <Link2 className="w-4 h-4" />
        </button>

        <button
          type="button"
          disabled={htmlMode}
          onClick={() => {
            setShowTablePicker((v) => !v);
            setShowImgInput(false);
          }}
          title="Insert Table"
          className="h-8 px-2.5 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
        >
          <Table2 className="w-4 h-4" />
          <span>Table</span>
        </button>

        <button
          type="button"
          disabled={htmlMode}
          onClick={() => {
            setShowImgInput((v) => !v);
            setShowTablePicker(false);
          }}
          title="Insert Image / Drag & Drop"
          className="h-8 px-2.5 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
          <span>Photo</span>
        </button>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        <button type="button" disabled={htmlMode} onClick={() => exec('undo')} title="Undo" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Undo2 className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('redo')} title="Redo" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Redo2 className="w-4 h-4" /></button>

        <button
          type="button"
          onClick={() => setHtmlMode((m) => !m)}
          className={`ml-auto h-8 px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
            htmlMode ? 'bg-primary text-white border-primary' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>{htmlMode ? 'Visual Editor' : 'HTML Code'}</span>
        </button>
      </div>

      {/* Visual Table Size Picker */}
      {showTablePicker && !htmlMode && (
        <div className="bg-purple-50/70 border-b border-purple-100 px-3 py-2 flex flex-wrap items-center gap-3 text-xs">
          <span className="font-bold text-primary">Insert Table:</span>
          <label className="flex items-center gap-1">
            Rows:
            <input type="number" min={1} max={10} value={tableRows} onChange={(e) => setTableRows(Number(e.target.value))} className="w-14 rounded border bg-white px-2 py-1" />
          </label>
          <label className="flex items-center gap-1">
            Cols:
            <input type="number" min={1} max={8} value={tableCols} onChange={(e) => setTableCols(Number(e.target.value))} className="w-14 rounded border bg-white px-2 py-1" />
          </label>
          <button type="button" onClick={handleInsertTable} className="rounded-lg bg-primary px-3 py-1 font-bold text-white cursor-pointer">
            Insert Table
          </button>
        </div>
      )}

      {/* Visual Image Picker (URL or Upload / Drag-Drop) */}
      {showImgInput && !htmlMode && (
        <div className="bg-purple-50/70 border-b border-purple-100 px-3 py-2 flex flex-wrap items-center gap-2 text-xs">
          <input
            type="text"
            value={imgUrl}
            onChange={(e) => setImgUrl(e.target.value)}
            placeholder="Paste image URL (https://...) or drag & drop an image into the editor below"
            className="flex-1 min-w-[200px] rounded-lg border bg-white px-3 py-1.5"
          />
          <button
            type="button"
            onClick={() => {
              if (!imgUrl.trim()) return;
              insertHtml(`<img src="${imgUrl.trim()}" alt="Blog image" /><p><br/></p>`);
              setImgUrl('');
              setShowImgInput(false);
            }}
            className="rounded-lg bg-primary px-3 py-1.5 font-bold text-white cursor-pointer"
          >
            Insert URL
          </button>
          <label className="rounded-lg bg-secondary-container px-3 py-1.5 font-bold text-white cursor-pointer">
            Upload File
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleImageFile(f);
                setShowImgInput(false);
              }}
            />
          </label>
        </div>
      )}

      {/* Editor Surface */}
      {htmlMode ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={12}
          placeholder="Write or paste raw HTML..."
          className="w-full p-4 font-mono text-xs bg-slate-950 text-emerald-300 focus:outline-none"
        />
      ) : (
        <div
          ref={editorRef}
          contentEditable
          suppressContentEditableWarning
          data-placeholder={placeholder}
          onInput={emitChange}
          onDrop={(e) => {
            const file = e.dataTransfer?.files?.[0];
            if (file && file.type.startsWith('image/')) {
              e.preventDefault();
              handleImageFile(file);
            }
          }}
          className="min-h-[260px] max-h-[520px] overflow-y-auto p-4 text-sm text-slate-800 leading-relaxed focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-primary [&_h1]:my-2 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-primary [&_h2]:my-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-primary [&_h3]:my-1.5 [&_blockquote]:border-l-4 [&_blockquote]:border-purple-400 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-secondary [&_a]:underline [&_img]:rounded-xl [&_img]:max-w-full [&_img]:max-h-72 [&_img]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_th]:bg-primary [&_th]:text-white [&_th]:p-2 [&_th]:text-left [&_td]:border [&_td]:border-purple-200 [&_td]:p-2"
        />
      )}
    </div>
  );
};
