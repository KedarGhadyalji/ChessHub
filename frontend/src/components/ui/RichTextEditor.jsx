// ============================================================
// RichTextEditor.jsx
// Lightweight rich-text editor using contenteditable + execCommand.
// Used in the lesson builder for TextBlock editing.
// Produces clean HTML compatible with lesson-prose styles.
// ============================================================

import { useRef, useEffect, useCallback } from "react";
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Code,
} from "lucide-react";
import { cn } from "@utils/cn";

const ToolButton = ({ icon: Icon, command, arg, title, onAction }) => (
  <button
    type="button"
    title={title}
    onMouseDown={(e) => {
      e.preventDefault(); // prevent blur
      onAction(command, arg);
    }}
    className="p-1.5 rounded hover:bg-secondary transition-colors text-muted-foreground hover:text-foreground"
  >
    <Icon className="w-3.5 h-3.5" />
  </button>
);

export default function RichTextEditor({
  value,
  onChange,
  placeholder = "Start writing…",
  className,
}) {
  const editorRef = useRef(null);

  // Sync external value → DOM (only on mount or value reset)
  useEffect(() => {
    const el = editorRef.current;
    if (el && el.innerHTML !== value) el.innerHTML = value ?? "";
  }, []); // intentionally runs once

  const exec = useCallback((command, arg = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    handleChange();
  }, []);

  const handleChange = useCallback(() => {
    onChange?.(editorRef.current?.innerHTML ?? "");
  }, [onChange]);

  const TOOLS = [
    { icon: Bold, command: "bold", title: "Bold (Ctrl+B)" },
    { icon: Italic, command: "italic", title: "Italic (Ctrl+I)" },
    { icon: Heading2, command: "formatBlock", arg: "h2", title: "Heading 2" },
    { icon: Heading3, command: "formatBlock", arg: "h3", title: "Heading 3" },
    { icon: List, command: "insertUnorderedList", title: "Bullet list" },
    { icon: ListOrdered, command: "insertOrderedList", title: "Numbered list" },
    { icon: Code, command: "formatBlock", arg: "pre", title: "Code block" },
  ];

  return (
    <div
      className={cn("rounded-lg border border-input bg-background", className)}
    >
      {/* Toolbar */}
      <div className="flex items-center gap-0.5 px-2 py-1.5 border-b border-border flex-wrap">
        {TOOLS.map(({ icon, command, arg, title }) => (
          <ToolButton
            key={title}
            icon={icon}
            command={command}
            arg={arg}
            title={title}
            onAction={exec}
          />
        ))}
      </div>

      {/* Editable area */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleChange}
        data-placeholder={placeholder}
        className={cn(
          "lesson-prose min-h-[120px] px-4 py-3 focus:outline-none text-sm",
          "empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground",
        )}
      />
    </div>
  );
}
