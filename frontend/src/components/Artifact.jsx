import { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Eye,
  PanelRightClose,
  PanelRightOpen,
  X,
} from "lucide-react";
import { useSelector } from "react-redux";
import { AnimatePresence, easeInOut, motion } from "motion/react";
import Editor from "@monaco-editor/react";

function detectLanguage(fileName = "") {
  const name = fileName.toLowerCase();
  if (name.endsWith(".html")) return "html";
  if (name.endsWith(".css")) return "css";
  if (name.endsWith(".js") || name.endsWith(".jsx")) return "javascript";
  if (name.endsWith(".ts") || name.endsWith(".tsx")) return "typescript";
  if (name.endsWith(".json")) return "json";
  if (name.endsWith(".py")) return "python";
  if (name.endsWith(".java")) return "java";
  if (name.endsWith(".cpp")) return "cpp";
  if (name.endsWith(".c")) return "c";
  return "plaintext";
}

function ArtifactBody({
  collapsed,
  setCollapsed,
  artifacts,
  tab,
  setTab,
  activeFile,
  setActiveFile,
  copied,
  handleCopy,
  canPreview,
  previewDoc,
  file,
  darkMode,
  onClose,
}) {
  if (collapsed) {
    return (
      <div className="hidden lg:flex h-full border-l border-border-hairline bg-surface-card flex-col items-center py-4 gap-3 shrink-0 w-12">
        <button
          type="button"
          className="flex items-center justify-center w-7 h-7 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle cursor-pointer"
          onClick={() => setCollapsed(false)}
        >
          <PanelRightOpen size={16} />
        </button>
        <div
          className="text-[10px] font-medium text-ink-secondary tracking-widest uppercase whitespace-nowrap mt-2"
          style={{ writingMode: "vertical-lr", transform: "rotate(180deg)" }}
        >
          {artifacts[0]?.title}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-surface-card">
      <div className="h-[53px] px-4 border-b border-border-hairline flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          className="flex items-center justify-center w-7 h-7 rounded-lg text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle cursor-pointer shrink-0"
          onClick={onClose ?? (() => setCollapsed(true))}
        >
          {onClose ? <X size={15} /> : <PanelRightClose size={16} />}
        </button>
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div className="flex items-center justify-center w-6 h-6 rounded-md bg-deep-teal-container text-on-deep-teal-container shrink-0">
            <Code2 size={12} />
          </div>
          <div className="text-[13px] font-medium text-ink-primary truncate">
            {artifacts[0]?.title}
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 px-2 py-1 text-[12px] font-medium text-ink-secondary hover:text-ink-primary hover:bg-surface-subtle rounded-lg cursor-pointer"
        >
          {copied ? <Check size={14} className="text-deep-teal" /> : <Copy size={14} />}
        </button>

        {canPreview && (
          <div className="flex items-center gap-1 bg-surface-subtle border border-border-hairline p-0.5 rounded-lg">
            <button
              type="button"
              onClick={() => setTab("code")}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                tab === "code"
                  ? "bg-surface-card text-ink-primary shadow-xs"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Code2 size={11} /> Code
            </button>
            <button
              type="button"
              onClick={() => setTab("preview")}
              className={`flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                tab === "preview"
                  ? "bg-surface-card text-ink-primary shadow-xs"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              <Eye size={11} /> Preview
            </button>
          </div>
        )}
      </div>

      {tab === "code" && (
        <div className="flex border-b border-border-hairline bg-alabaster overflow-x-auto [scrollbar-width:none] shrink-0">
          {artifacts[0]?.files?.map((f, index) => (
            <button
              key={f.name || index}
              type="button"
              onClick={() => setActiveFile(index)}
              className={`px-3.5 py-2 font-mono text-[12px] whitespace-nowrap border-r border-border-hairline relative cursor-pointer ${
                activeFile === index
                  ? "text-deep-teal bg-surface-card font-medium"
                  : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              {f?.name}
              {activeFile === index && (
                <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-deep-teal" />
              )}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 overflow-hidden">
        {tab === "preview" && canPreview ? (
          <iframe
            title="preview"
            srcDoc={previewDoc}
            sandbox="allow-scripts"
            className="w-full h-full bg-white"
          />
        ) : (
          <Editor
            theme={darkMode ? "vs-dark" : "light"}
            language={detectLanguage(file?.name)}
            value={file?.content}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 13,
              wordWrap: "on",
              automaticLayout: true,
              scrollBeyondLastLine: false,
              padding: { top: 16 },
              lineNumbers: "on",
              renderLineHighlight: "none",
            }}
          />
        )}
      </div>
    </div>
  );
}

export default function Artifact({ darkMode = false }) {
  const [collapsed, setCollapsed] = useState(false);
  const { artifacts } = useSelector((state) => state.message);
  const [tab, setTab] = useState("code");
  const [activeFile, setActiveFile] = useState(0);
  const [copied, setCopied] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!artifacts || artifacts.length === 0) return null;

  const file = artifacts[0]?.files?.[activeFile];
  const htmlFile = artifacts[0]?.files?.find((f) => f.name === "index.html");
  const cssFile = artifacts[0]?.files?.find((f) => f.name === "style.css");
  const jsFile = artifacts[0]?.files?.find((f) => f.name === "script.js");
  const canPreview = Boolean(htmlFile);

  const previewDoc = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><style>${cssFile?.content || ""}</style></head><body>${htmlFile?.content || ""}<script>${jsFile?.content || ""}</script></body></html>`;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(file?.content || "");
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed bottom-28 right-4 z-40 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-deep-teal text-white text-[12px] font-medium shadow-md cursor-pointer"
      >
        <Code2 size={13} />
        View Code
      </button>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="lg:hidden fixed inset-0 z-50 bg-black/40"
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="lg:hidden fixed inset-y-0 right-0 z-50 w-[88vw] max-w-[420px] border-l border-border-hairline overflow-hidden"
            >
              <ArtifactBody
                collapsed={false}
                setCollapsed={setCollapsed}
                artifacts={artifacts}
                tab={tab}
                setTab={setTab}
                activeFile={activeFile}
                setActiveFile={setActiveFile}
                copied={copied}
                handleCopy={handleCopy}
                canPreview={canPreview}
                previewDoc={previewDoc}
                file={file}
                darkMode={darkMode}
                onClose={() => setMobileOpen(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ width: 420 }}
        animate={{ width: collapsed ? 48 : 420 }}
        transition={{ duration: 0.25, ease: easeInOut }}
        className="hidden lg:flex h-full border-l border-border-hairline flex-col overflow-hidden shrink-0"
      >
        <ArtifactBody
          collapsed={collapsed}
          setCollapsed={setCollapsed}
          artifacts={artifacts}
          tab={tab}
          setTab={setTab}
          activeFile={activeFile}
          setActiveFile={setActiveFile}
          copied={copied}
          handleCopy={handleCopy}
          canPreview={canPreview}
          previewDoc={previewDoc}
          file={file}
          darkMode={darkMode}
        />
      </motion.div>
    </>
  );
}
