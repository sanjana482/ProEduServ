'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code2,
  Eraser,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  ImagePlus,
  Italic,
  LayoutGrid,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Sparkles,
  Square,
  Table2,
  Link2,
  Underline,
  Undo2,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  showDesignBlocks?: boolean;
  showPlaceholderPills?: boolean;
  minHeightClass?: string;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write like MS Word... Use headings, colors, bold, lists, or 1-click Card & Banner design blocks below.',
  showDesignBlocks = true,
  showPlaceholderPills = false,
  minHeightClass = 'min-h-[280px] max-h-[540px]',
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [htmlMode, setHtmlMode] = useState(false);
  const [textColor, setTextColor] = useState('#35115c');
  const [highlightColor, setHighlightColor] = useState('#fef08a');
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [showImgInput, setShowImgInput] = useState(false);
  const [imgUrl, setImgUrl] = useState('');
  const isInternalChange = useRef(false);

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
      {/* Primary MS-Word Style WYSIWYG Toolbar */}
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
          <option value="" disabled>Style / Heading</option>
          <option value="P">Normal Text</option>
          <option value="H1">Main Title (H1)</option>
          <option value="H2">Section Heading (H2)</option>
          <option value="H3">Subheading (H3)</option>
          <option value="BLOCKQUOTE">Highlight Quote</option>
        </select>

        <select
          disabled={htmlMode}
          onChange={(e) => {
            if (e.target.value) exec('fontSize', e.target.value);
            e.target.value = '';
          }}
          defaultValue=""
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700 disabled:opacity-40"
        >
          <option value="" disabled>Text Size</option>
          <option value="2">Small</option>
          <option value="3">Normal</option>
          <option value="4">Medium</option>
          <option value="5">Large</option>
          <option value="6">Extra Large</option>
        </select>

        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'H1')} title="Heading 1" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Heading1 className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'H2')} title="Heading 2" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Heading2 className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('formatBlock', 'H3')} title="Heading 3" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Heading3 className="w-4 h-4" /></button>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        <button type="button" disabled={htmlMode} onClick={() => exec('bold')} title="Bold" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Bold className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('italic')} title="Italic" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Italic className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('underline')} title="Underline" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Underline className="w-4 h-4" /></button>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        {/* Text Alignment */}
        <button type="button" disabled={htmlMode} onClick={() => exec('justifyLeft')} title="Align Left" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><AlignLeft className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('justifyCenter')} title="Align Center" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><AlignCenter className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('justifyRight')} title="Align Right" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><AlignRight className="w-4 h-4" /></button>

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
          {['#35115c', '#fc6a1f', '#059669', '#1e293b'].map((c) => (
            <button
              key={c}
              type="button"
              disabled={htmlMode}
              onClick={() => {
                setTextColor(c);
                exec('foreColor', c);
              }}
              title={`Text Color ${c}`}
              className="w-4 h-4 rounded-full border border-white shadow-xs cursor-pointer"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>

        {/* Highlight Background Color */}
        <div className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg border border-slate-200 bg-white">
          <Highlighter className="w-3.5 h-3.5 text-slate-500" />
          <input
            type="color"
            disabled={htmlMode}
            value={highlightColor}
            onChange={(e) => {
              setHighlightColor(e.target.value);
              exec('hiliteColor', e.target.value);
            }}
            title="Highlight Color"
            className="w-5 h-5 rounded cursor-pointer border-0 p-0"
          />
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
            setShowImgInput((v) => !v);
            setShowTablePicker(false);
          }}
          title="Insert Image"
          className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
        </button>
        <button
          type="button"
          disabled={htmlMode}
          onClick={() => {
            setShowTablePicker((v) => !v);
            setShowImgInput(false);
          }}
          title="Insert Table"
          className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"
        >
          <Table2 className="w-4 h-4" />
        </button>
        <button type="button" disabled={htmlMode} onClick={() => exec('removeFormat')} title="Clear Formatting" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Eraser className="w-4 h-4" /></button>

        <span className="h-5 w-px bg-slate-200 mx-0.5" />

        <button type="button" disabled={htmlMode} onClick={() => exec('undo')} title="Undo" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Undo2 className="w-4 h-4" /></button>
        <button type="button" disabled={htmlMode} onClick={() => exec('redo')} title="Redo" className="h-8 px-2 rounded-lg hover:bg-purple-100 text-slate-700 disabled:opacity-40 cursor-pointer"><Redo2 className="w-4 h-4" /></button>

        <button
          type="button"
          onClick={() => setHtmlMode((m) => !m)}
          className={`ml-auto h-8 px-2.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
            htmlMode ? 'bg-primary text-white border-primary' : 'bg-white text-slate-600 border-slate-200 hover:bg-purple-50'
          }`}
        >
          <Code2 className="w-3.5 h-3.5" /> {htmlMode ? 'Word Mode' : 'HTML View'}
        </button>
      </div>

      {/* 1-Click Visual Design Blocks & Dynamic Placeholders Bar (Zero Coding!) */}
      {(showDesignBlocks || showPlaceholderPills) && (
        <div className="bg-purple-50/50 border-b border-purple-100 px-3 py-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
          {showDesignBlocks && (
            <>
              <span className="font-bold text-primary mr-1">Insert Design:</span>
              <button
                type="button"
                onClick={() =>
                  insertHtml(
                    '<div class="af-box"><h3>Card Title</h3><p>Write your key point or fee/admission details here.</p></div><p><br/></p>'
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-purple-200 px-2.5 py-1 font-bold text-primary hover:border-secondary hover:text-secondary cursor-pointer"
              >
                <Square className="w-3 h-3" /> + Card Box
              </button>
              <button
                type="button"
                onClick={() =>
                  insertHtml(
                    '<div class="af-grid"><div class="af-box"><h3>Feature 1</h3><p>Details...</p></div><div class="af-box"><h3>Feature 2</h3><p>Details...</p></div></div><p><br/></p>'
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-purple-200 px-2.5 py-1 font-bold text-primary hover:border-secondary hover:text-secondary cursor-pointer"
              >
                <LayoutGrid className="w-3 h-3" /> + 2-Card Grid
              </button>
              <button
                type="button"
                onClick={() =>
                  insertHtml(
                    '<ul class="af-chk"><li>Important point 1</li><li>Important point 2</li></ul><p><br/></p>'
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-purple-200 px-2.5 py-1 font-bold text-primary hover:border-secondary hover:text-secondary cursor-pointer"
              >
                <CheckSquare className="w-3 h-3" /> + Styled Checklist
              </button>
              <button
                type="button"
                onClick={() =>
                  insertHtml(
                    '<div class="af-closing"><h2>Callout Banner Heading</h2><p>Write your key highlighted message or helpline callout here.</p></div><p><br/></p>'
                  )
                }
                className="inline-flex items-center gap-1 rounded-lg bg-white border border-purple-200 px-2.5 py-1 font-bold text-primary hover:border-secondary hover:text-secondary cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-secondary" /> + Highlight Banner
              </button>
            </>
          )}

          {showPlaceholderPills && (
            <div className="flex flex-wrap items-center gap-1.5 sm:ml-auto">
              <span className="font-bold text-slate-600">Insert Auto Variable:</span>
              {['{state}', '{city}', '{phone}'].map((ph) => (
                <button
                  key={ph}
                  type="button"
                  onClick={() => insertHtml(ph)}
                  className="rounded-md bg-orange-50 border border-orange-200 px-2 py-0.5 font-mono font-bold text-[#c2410c] hover:bg-orange-100 cursor-pointer"
                  title={`Click to insert ${ph} at cursor`}
                >
                  + {ph}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Table Size Picker */}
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
              insertHtml(`<img src="${imgUrl.trim()}" alt="Inserted visual" /><p><br/></p>`);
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
          rows={14}
          placeholder="Optional HTML source mode..."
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
          className={`${minHeightClass} overflow-y-auto p-5 text-sm text-slate-800 leading-relaxed focus:outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 [&_h1]:font-serif [&_h1]:text-3xl [&_h1]:font-bold [&_h1]:text-primary [&_h1]:my-2 [&_h2]:font-serif [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-[#2a0f6b] [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#5b21b6] [&_h3]:mt-3.5 [&_h3]:mb-1.5 [&_p]:mb-2.5 [&_blockquote]:border-l-4 [&_blockquote]:border-purple-400 [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-slate-600 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_a]:text-secondary [&_a]:underline [&_img]:rounded-xl [&_img]:max-w-full [&_img]:max-h-72 [&_img]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:my-3 [&_th]:bg-primary [&_th]:text-white [&_th]:p-2 [&_th]:text-left [&_td]:border [&_td]:border-purple-200 [&_td]:p-2 [&_.af-grid]:grid [&_.af-grid]:grid-cols-1 [&_.af-grid]:sm:grid-cols-2 [&_.af-grid]:gap-3 [&_.af-grid]:my-3 [&_.af-box]:rounded-xl [&_.af-box]:border [&_.af-box]:border-purple-200 [&_.af-box]:bg-purple-50/40 [&_.af-box]:p-3.5 [&_.af-box]:my-2 [&_.af-chk]:list-disc [&_.af-chk]:pl-6 [&_.af-chk]:space-y-1 [&_.af-closing]:rounded-xl [&_.af-closing]:bg-[#2a0f6b] [&_.af-closing]:text-white [&_.af-closing]:p-4 [&_.af-closing]:my-3 [&_.af-closing_h2]:text-white [&_.af-closing_p]:text-purple-100`}
        />
      )}
    </div>
  );
};
