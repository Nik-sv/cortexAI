import { useEffect, useState } from "react";
import { FileUp, Globe, HelpCircle, Plus, Search, Trash2 } from "lucide-react";
import {
  crawlKbUrlApi,
  createKnowledgeBaseApi,
  deleteKbDocumentApi,
  deleteKnowledgeBaseApi,
  importKbFaqsApi,
  fetchKnowledgeBaseDetails,
  fetchKnowledgeBases,
  queryKnowledgeBaseApi,
  uploadKbDocumentApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal } from "./StudioShared";

export default function KnowledgeBasesView() {
  const [kbs, setKbs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [newKb, setNewKb] = useState({
    name: "",
    description: "",
    visibility: "internal",
    embeddingProviderKey: "ollama",
    embeddingModel: "nomic-embed-text",
    topK: 6,
    minScore: 0.25,
  });

  const [activeKb, setActiveKb] = useState(null);
  const [docFile, setDocFile] = useState(null);
  const [docText, setDocText] = useState("");
  const [docTitle, setDocTitle] = useState("");
  const [crawlUrl, setCrawlUrl] = useState("");
  const [faqText, setFaqText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchHits, setSearchHits] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      setKbs(await fetchKnowledgeBases());
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load knowledge bases.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchKnowledgeBases()
      .then((res) => {
        if (!active) return;
        setKbs(res);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load knowledge bases.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const openManage = async (kb) => {
    try {
      const details = await fetchKnowledgeBaseDetails(kb._id);
      setActiveKb(details);
      setSearchHits(null);
      setSearchQuery("");
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load knowledge base details.");
    }
  };

  const refreshActive = async (kbId) => {
    const details = await fetchKnowledgeBaseDetails(kbId);
    setActiveKb(details);
    await load();
  };

  const handleCreateKb = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      await createKnowledgeBaseApi(newKb);
      setCreateOpen(false);
      setNewKb({
        name: "",
        description: "",
        visibility: "internal",
        embeddingProviderKey: "ollama",
        embeddingModel: "nomic-embed-text",
        topK: 6,
        minScore: 0.25,
      });
      await load();
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to create knowledge base.");
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!activeKb || (!docFile && !docText.trim())) return;
    try {
      setBusy(true);
      await uploadKbDocumentApi(activeKb._id, {
        file: docFile,
        text: docText,
        title: docTitle || docFile?.name || "Text Note",
        sync: true,
      });
      setDocFile(null);
      setDocText("");
      setDocTitle("");
      await refreshActive(activeKb._id);
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to upload document.");
    } finally {
      setBusy(false);
    }
  };

  const handleCrawl = async (e) => {
    e.preventDefault();
    if (!activeKb || !crawlUrl.trim()) return;
    try {
      setBusy(true);
      await crawlKbUrlApi(activeKb._id, { url: crawlUrl.trim(), maxPages: 2, sync: true });
      setCrawlUrl("");
      await refreshActive(activeKb._id);
    } catch (err) {
      setError(err?.response?.data?.message || "Web crawl failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleImportFaqs = async (e) => {
    e.preventDefault();
    if (!activeKb || !faqText.trim()) return;
    try {
      setBusy(true);
      await importKbFaqsApi(activeKb._id, {
        title: "Imported FAQs",
        faqs: faqText.trim(),
        sync: true,
      });
      setFaqText("");
      await refreshActive(activeKb._id);
    } catch (err) {
      setError(err?.response?.data?.message || "FAQ import failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!activeKb || !searchQuery.trim()) return;
    try {
      setBusy(true);
      const res = await queryKnowledgeBaseApi(activeKb._id, searchQuery.trim());
      setSearchHits(res.matches || []);
    } catch (err) {
      setError(err?.response?.data?.message || "Search failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDoc = async (docId) => {
    if (!activeKb) return;
    await deleteKbDocumentApi(activeKb._id, docId);
    await refreshActive(activeKb._id);
  };

  const handleDeleteKb = async (id) => {
    await deleteKnowledgeBaseApi(id);
    await load();
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">
            Knowledge bases
          </h1>
          <p className="text-[13.5px] text-ink-secondary mt-0.5">
            The documents chatbots, agents and workflows retrieve from. One corpus for the whole
            platform, so the permissions are enforced once.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium hover:opacity-95 cursor-pointer"
        >
          <Plus size={15} />
          Add Knowledge Base
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-trend-down-container text-on-trend-down-container text-[13px]">
          {error}
        </div>
      )}

      <div className="bg-surface-card border border-border-hairline rounded-xl overflow-x-auto shadow-[0_1px_2px_rgba(26,26,26,0.03)]">
        <table className="w-full text-left border-collapse min-w-[780px]">
          <thead>
            <tr className="border-b border-border-hairline bg-canvas-warm text-[11px] font-semibold tracking-wider uppercase text-ink-secondary">
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">VISIBILITY</th>
              <th className="py-3 px-4">EMBEDDING MODEL</th>
              <th className="py-3 px-4">DOCUMENTS</th>
              <th className="py-3 px-4">CHUNKS</th>
              <th className="py-3 px-4">RETRIEVAL</th>
              <th className="py-3 px-4">STATE</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-ink-secondary">
                  Loading knowledge bases...
                </td>
              </tr>
            ) : (
              kbs.map((kb) => (
                <tr key={kb._id} className="hover:bg-canvas-warm/60">
                  <td className="py-3.5 px-4">
                    <div className="font-semibold text-ink-primary">{kb.name}</div>
                    {kb.description && (
                      <div className="text-[12px] text-ink-secondary">{kb.description}</div>
                    )}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-[#4A5568] text-white text-[11px] font-semibold">
                      {kb.visibility}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-[12.5px] text-ink-secondary">
                    <div>{kb.embeddingModel}</div>
                    <div className="font-mono text-[11px]">{kb.embeddingProviderKey}</div>
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">
                    <div className="font-medium">{kb.docCount ?? 0}</div>
                    <div className="text-[11.5px] text-ink-secondary">
                      {kb.indexedDocCount ?? 0} indexed
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">{kb.chunkCount ?? 0}</td>
                  <td className="py-3.5 px-4 font-mono text-[12px] text-ink-secondary">
                    <div>top {kb.topK}</div>
                    <div>≥ {kb.minScore}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge
                      tone={
                        kb.state === "answering"
                          ? "success"
                          : kb.state === "indexing"
                          ? "warning"
                          : "neutral"
                      }
                    >
                      {kb.state}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => openManage(kb)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] text-ink-primary hover:bg-surface-subtle cursor-pointer"
                      >
                        Manage
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteKb(kb._id)}
                        className="px-2.5 py-1 rounded border border-trend-down/30 text-[12px] text-trend-down hover:bg-trend-down-container cursor-pointer inline-flex items-center gap-1"
                      >
                        <Trash2 size={12} />
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create KB Modal */}
      <StudioModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Knowledge Base"
        subtitle="Create a shared document corpus with embedding and retrieval settings."
      >
        <form onSubmit={handleCreateKb} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-[12.5px] font-medium">
            Name
            <input
              required
              value={newKb.name}
              onChange={(e) => setNewKb({ ...newKb, name: e.target.value })}
              placeholder="Product Handbook"
              className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
            />
          </label>
          <label className="flex flex-col gap-1 text-[12.5px] font-medium">
            Description
            <input
              value={newKb.description}
              onChange={(e) => setNewKb({ ...newKb, description: e.target.value })}
              placeholder="Sample corpus of product policies"
              className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Visibility
              <select
                value={newKb.visibility}
                onChange={(e) => setNewKb({ ...newKb, visibility: e.target.value })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              >
                <option value="internal">Internal</option>
                <option value="public">Public</option>
              </select>
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Embedding Provider
              <input
                value={newKb.embeddingProviderKey}
                onChange={(e) => setNewKb({ ...newKb, embeddingProviderKey: e.target.value })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px] font-mono"
              />
            </label>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <label className="flex flex-col gap-1 text-[12.5px] font-medium col-span-1">
              Embedding Model
              <input
                value={newKb.embeddingModel}
                onChange={(e) => setNewKb({ ...newKb, embeddingModel: e.target.value })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[12.5px] font-mono"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Top K
              <input
                type="number"
                value={newKb.topK}
                onChange={(e) => setNewKb({ ...newKb, topK: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
            <label className="flex flex-col gap-1 text-[12.5px] font-medium">
              Min Score
              <input
                type="number"
                step="0.05"
                value={newKb.minScore}
                onChange={(e) => setNewKb({ ...newKb, minScore: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-lg border border-border-hairline text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer"
            >
              {busy ? "Creating..." : "Create Knowledge Base"}
            </button>
          </div>
        </form>
      </StudioModal>

      {/* Manage KB Modal */}
      <StudioModal
        open={Boolean(activeKb)}
        onClose={() => setActiveKb(null)}
        title={activeKb ? `Manage: ${activeKb.name}` : ""}
        subtitle="Upload PDF/TXT/DOCX documents, crawl URLs, import FAQs, or test retrieval."
        maxWidth="max-w-3xl"
      >
        {activeKb && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Upload Document */}
              <form
                onSubmit={handleUploadDoc}
                className="p-3.5 rounded-lg bg-alabaster border border-border-hairline flex flex-col gap-2.5"
              >
                <div className="text-[13px] font-semibold flex items-center gap-1.5">
                  <FileUp size={14} className="text-deep-teal" /> Upload Document (PDF, TXT, DOCX)
                </div>
                <input
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder="Document title (optional)"
                  className="px-2.5 py-1.5 rounded bg-surface-card border border-border-hairline text-[12.5px]"
                />
                <input
                  type="file"
                  accept=".pdf,.txt,.md,.csv,.json,.docx"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="text-[12px]"
                />
                <textarea
                  rows={2}
                  value={docText}
                  onChange={(e) => setDocText(e.target.value)}
                  placeholder="Or paste raw text content..."
                  className="px-2.5 py-1.5 rounded bg-surface-card border border-border-hairline text-[12.5px]"
                />
                <button
                  type="submit"
                  disabled={busy || (!docFile && !docText.trim())}
                  className="px-3 py-1.5 rounded bg-deep-teal text-white text-[12.5px] font-medium cursor-pointer disabled:opacity-50"
                >
                  Index Document
                </button>
              </form>

              {/* Web Crawl & FAQ Import */}
              <div className="flex flex-col gap-3">
                <form
                  onSubmit={handleCrawl}
                  className="p-3.5 rounded-lg bg-alabaster border border-border-hairline flex flex-col gap-2"
                >
                  <div className="text-[13px] font-semibold flex items-center gap-1.5">
                    <Globe size={14} className="text-deep-teal" /> Crawl Web URL
                  </div>
                  <div className="flex gap-2">
                    <input
                      value={crawlUrl}
                      onChange={(e) => setCrawlUrl(e.target.value)}
                      placeholder="https://docs.example.com"
                      className="flex-1 px-2.5 py-1.5 rounded bg-surface-card border border-border-hairline text-[12.5px]"
                    />
                    <button
                      type="submit"
                      disabled={busy || !crawlUrl.trim()}
                      className="px-3 py-1.5 rounded bg-deep-teal text-white text-[12.5px] cursor-pointer disabled:opacity-50"
                    >
                      Crawl
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={handleImportFaqs}
                  className="p-3.5 rounded-lg bg-alabaster border border-border-hairline flex flex-col gap-2"
                >
                  <div className="text-[13px] font-semibold flex items-center gap-1.5">
                    <HelpCircle size={14} className="text-warm-bronze" /> Import FAQs
                  </div>
                  <textarea
                    rows={2}
                    value={faqText}
                    onChange={(e) => setFaqText(e.target.value)}
                    placeholder="Q: Return window?&#10;A: 30 days."
                    className="px-2.5 py-1.5 rounded bg-surface-card border border-border-hairline text-[12.5px]"
                  />
                  <button
                    type="submit"
                    disabled={busy || !faqText.trim()}
                    className="px-3 py-1.5 rounded border border-border-hairline bg-surface-card text-[12.5px] font-medium hover:bg-surface-subtle cursor-pointer disabled:opacity-50"
                  >
                    Import FAQs
                  </button>
                </form>
              </div>
            </div>

            {/* Indexed Documents */}
            <div>
              <h4 className="text-[13px] font-semibold mb-2">
                Documents ({activeKb.documents?.length || 0})
              </h4>
              <div className="border border-border-hairline rounded-lg divide-y divide-border-hairline max-h-40 overflow-y-auto">
                {(activeKb.documents || []).length === 0 ? (
                  <p className="p-3 text-[12.5px] text-ink-secondary">No documents indexed yet.</p>
                ) : (
                  activeKb.documents.map((doc) => (
                    <div key={doc._id} className="px-3 py-2 flex items-center justify-between text-[12.5px]">
                      <div>
                        <span className="font-medium text-ink-primary">{doc.title}</span>{" "}
                        <span className="font-mono text-[11px] text-ink-secondary">
                          [{doc.sourceType}] · {doc.chunkCount} chunks
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          tone={doc.status === "indexed" ? "success" : doc.status === "failed" ? "danger" : "warning"}
                        >
                          {doc.status}
                        </StatusBadge>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc._id)}
                          className="text-trend-down hover:underline text-[11.5px] cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Retrieval Test */}
            <form onSubmit={handleSearch} className="flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Test retrieval query..."
                  className="flex-1 px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
                />
                <button
                  type="submit"
                  disabled={busy || !searchQuery.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-deep-teal text-white text-[13px] cursor-pointer disabled:opacity-50"
                >
                  <Search size={14} /> Test Search
                </button>
              </div>
              {searchHits && (
                <div className="bg-alabaster border border-border-hairline rounded-lg p-3 max-h-40 overflow-y-auto flex flex-col gap-2">
                  {searchHits.length === 0 ? (
                    <span className="text-[12.5px] text-ink-secondary">No matching chunks above threshold.</span>
                  ) : (
                    searchHits.map((hit, i) => (
                      <div key={i} className="text-[12px] bg-surface-card p-2 rounded border border-border-hairline">
                        <div className="font-mono text-[11px] text-deep-teal mb-0.5">
                          Score: {hit.score}
                        </div>
                        <div className="text-ink-primary">{hit.content}</div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </form>
          </div>
        )}
      </StudioModal>
    </div>
  );
}
