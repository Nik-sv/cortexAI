import { useEffect, useState } from "react";
import {
  activateVersionApi,
  deactivateVersionApi,
  fetchVersions,
  runVersionApi,
  updateVersionNoteApi,
} from "../../features/studioApi";
import { StatusBadge, StudioModal, TestPlaygroundModal } from "./StudioShared";

export default function VersionsView() {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState(null);
  const [noteTarget, setNoteTarget] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [runTarget, setRunTarget] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      setVersions(await fetchVersions());
    } catch (err) {
      setError(err?.response?.data?.message || "Failed to load versions.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchVersions()
      .then((res) => {
        if (!active) return;
        setVersions(res);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.response?.data?.message || "Failed to load versions.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveNote = async (e) => {
    e.preventDefault();
    if (!noteTarget) return;
    await updateVersionNoteApi(noteTarget._id, noteDraft);
    setNoteTarget(null);
    await load();
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-[26px] font-semibold text-ink-primary tracking-tight">Versions</h1>
        <p className="text-[13.5px] text-ink-secondary mt-0.5">
          Published snapshots of agents and chatbots, one per publish. Each version is immutable
          once released.
        </p>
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
              <th className="py-3 px-4">AGENT / CHATBOT</th>
              <th className="py-3 px-4">VERSION</th>
              <th className="py-3 px-4">NAME</th>
              <th className="py-3 px-4">PUBLISHED</th>
              <th className="py-3 px-4">NOTE</th>
              <th className="py-3 px-4">LATEST</th>
              <th className="py-3 px-4 text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-hairline text-[13.5px]">
            {loading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  Loading published versions...
                </td>
              </tr>
            ) : versions.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-ink-secondary">
                  No published versions yet. Publish a Chatbot or Agent to create an immutable
                  version snapshot.
                </td>
              </tr>
            ) : (
              versions.map((v) => (
                <tr key={v._id} className="hover:bg-canvas-warm/60">
                  <td className="py-3.5 px-4 font-semibold text-ink-primary">
                    {v.entityName}
                    <div className="text-[11px] font-mono text-ink-secondary">{v.entityType}</div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2 py-0.5 rounded bg-[#4A5568] text-white font-mono text-[11.5px] font-semibold">
                      v{v.versionNumber}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-ink-primary">{v.snapshot?.name || v.entityName}</td>
                  <td className="py-3.5 px-4 text-[12.5px] text-ink-secondary font-mono">
                    {new Date(v.publishedAt).toLocaleString()}
                  </td>
                  <td className="py-3.5 px-4 text-ink-secondary">{v.note || "—"}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge tone={v.isServed ? "success" : "neutral"}>
                      {v.isServed ? "served" : "inactive"}
                    </StatusBadge>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setDetails(v)}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setNoteTarget(v);
                          setNoteDraft(v.note || "");
                        }}
                        className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                      >
                        Edit Note
                      </button>
                      {v.isServed ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setRunTarget(v)}
                            className="px-2.5 py-1 rounded border border-deep-teal/40 text-[12px] text-deep-teal hover:bg-deep-teal-container cursor-pointer"
                          >
                            Test
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await deactivateVersionApi(v._id);
                              await load();
                            }}
                            className="px-2.5 py-1 rounded border border-trend-down/30 text-[12px] text-trend-down hover:bg-trend-down-container cursor-pointer"
                          >
                            Deactivate
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await activateVersionApi(v._id);
                            await load();
                          }}
                          className="px-2.5 py-1 rounded border border-border-hairline text-[12px] hover:bg-surface-subtle cursor-pointer"
                        >
                          Activate
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <StudioModal
        open={Boolean(details)}
        onClose={() => setDetails(null)}
        title={details ? `${details.entityName} · v${details.versionNumber}` : ""}
        subtitle="Immutable release snapshot"
        maxWidth="max-w-xl"
      >
        {details && (
          <pre className="p-3 rounded-lg bg-alabaster border border-border-hairline text-[12px] font-mono overflow-x-auto">
            {JSON.stringify(details.snapshot, null, 2)}
          </pre>
        )}
      </StudioModal>

      <StudioModal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title="Edit Version Note"
      >
        <form onSubmit={handleSaveNote} className="flex flex-col gap-3">
          <input
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Release note..."
            className="px-3 py-2 rounded-lg bg-alabaster border border-border-hairline text-[13px]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNoteTarget(null)}
              className="px-4 py-2 rounded-lg border border-border-hairline text-[13px] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-deep-teal text-white text-[13px] font-medium cursor-pointer"
            >
              Save Note
            </button>
          </div>
        </form>
      </StudioModal>

      <TestPlaygroundModal
        open={Boolean(runTarget)}
        onClose={() => setRunTarget(null)}
        title={runTarget ? `${runTarget.entityName} v${runTarget.versionNumber}` : ""}
        onRun={(payload) => runVersionApi(runTarget._id, payload)}
      />
    </div>
  );
}
