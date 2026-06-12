"use client";
import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { cn, formatCurrency } from "@/lib/utils";
import { format } from "date-fns";

interface UploadResponse {
  ok: boolean;
  uploadId?: string;
  filename?: string;
  totalRows?: number;
  validRows?: number;
  warningCount?: number;
  warnings?: { row: number; field: string; message: string }[];
  columnMapping?: Record<string, string>;
  preview?: { name: string; id: string; products: string; balance: number; channel: string }[];
  errors?: string[];
}

type UploadState = "idle" | "uploading" | "done" | "error";

interface HistoricalUpload {
  id: string;
  filename: string;
  uploadedAt: string;
  totalRows: number;
  validRows: number;
  warningCount: number;
  status: string;
}

const formatBytes = (bytes: number): string => {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

const estimateFileSize = (rows: number): string => {
  if (rows <= 0) return "0 KB";
  const bytes = 1024 * 5 + rows * 150;
  return formatBytes(bytes);
};

export default function UploadPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [state, setState] = useState<UploadState>("idle");
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [progress, setProgress] = useState(0);

  // Track size of the currently uploaded file in memory
  const [currentFileSize, setCurrentFileSize] = useState<string>("");

  // History State
  const [history, setHistory] = useState<HistoricalUpload[]>([]);
  const [selectedUploadId, setSelectedUploadId] = useState<string | null>(null);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/upload");
      if (res.ok) {
        const data = await res.json();
        setHistory(data.history ?? []);
        return data.history ?? [];
      }
    } catch (err) {
      console.error("Failed to load upload history", err);
    }
    return [];
  }, []);

  const upload = useCallback(async (file: File) => {
    if (!file.name.endsWith(".xlsx")) {
      setResult({ ok: false, errors: ["Only .xlsx Excel files are supported."] });
      setState("error");
      return;
    }

    // Set file size in state
    setCurrentFileSize(formatBytes(file.size));
    setSelectedUploadId(null);
    setState("uploading");
    setProgress(30);

    const fd = new FormData();
    fd.append("file", file);

    try {
      setProgress(60);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data: UploadResponse = await res.json();
      setProgress(100);
      setResult(data);
      if (data.ok) {
        setState("done");
        if (data.uploadId) {
          setSelectedUploadId(data.uploadId);
        }
        await fetchHistory(); // Refresh history log
      } else {
        setState("error");
      }
    } catch {
      setResult({ ok: false, errors: ["Network transmission failed. Please try again."] });
      setState("error");
      setProgress(0);
    }
  }, [fetchHistory]);

  const loadUploadDetails = useCallback(async (uploadItem: HistoricalUpload) => {
    try {
      setState("uploading");
      setProgress(50);
      const res = await fetch(`/api/upload?id=${uploadItem.id}`);
      if (res.ok) {
        const data: UploadResponse = await res.json();
        setResult(data);
        setCurrentFileSize(estimateFileSize(uploadItem.validRows));
        setSelectedUploadId(uploadItem.id);
        setState("done");
        setProgress(100);
      } else {
        setState("error");
        setResult({ ok: false, errors: ["Failed to load upload details."] });
      }
    } catch {
      setState("error");
      setResult({ ok: false, errors: ["Network error loading details."] });
    }
  }, []);

  const deleteUpload = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/upload?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const newHistory = await fetchHistory();
        if (selectedUploadId === id) {
          setResult(null);
          setSelectedUploadId(null);
          setState("idle");
          setCurrentFileSize("");
          if (newHistory && newHistory.length > 0) {
            void loadUploadDetails(newHistory[0]);
          }
        }
      } else {
        alert("Failed to delete upload record.");
      }
    } catch (err) {
      console.error("Error deleting upload:", err);
      alert("Error deleting upload record.");
    }
  }, [fetchHistory, loadUploadDetails, selectedUploadId]);

  // On mount, load history and automatically display details for the most recent upload (if any)
  useEffect(() => {
    let active = true;
    void fetchHistory().then((historyList) => {
      if (active && historyList && historyList.length > 0) {
        void loadUploadDetails(historyList[0]);
      }
    });
    return () => {
      active = false;
    };
  }, [fetchHistory, loadUploadDetails]);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      const file = e.dataTransfer.files[0];
      if (file) void upload(file);
    },
    [upload]
  );

  return (
    <div className="space-y-xl pb-xxl">
      {/* ── Page Header & Global Actions ─────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-md">
        <div>
          <h2 className="text-headline-lg font-headline-lg text-on-background font-title">Upload Portfolio Dataset</h2>
          <p className="text-body-md text-on-surface-variant mt-xs">
            Sync your enterprise datasets with the wAI Customer Intelligence engine.
          </p>
        </div>

        <div className="flex items-center gap-sm self-start sm:self-center">
          <a
            href="/api/sample-data"
            download="sample_customers.xlsx"
            className="px-lg py-2.5 border border-outline-variant bg-white hover:bg-surface-container-low text-on-surface-variant hover:text-primary rounded-xl flex items-center gap-2 transition-all text-body-md font-bold shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">download</span>
            <span>Get Template</span>
          </a>

          {state === "done" && (
            <button
              onClick={() => router.push("/customers")}
              className="px-xl py-2.5 bg-primary text-white hover:bg-primary/90 rounded-xl flex items-center gap-2 transition-all shadow-md font-bold text-body-md"
            >
              <span className="material-symbols-outlined text-[18px]">play_arrow</span>
              <span>Run Intelligence</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Main Bento Grid ─────────────────────────────────────────────── */}
      <div className="bento-grid">
        {/* Drag and Drop Canvas */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => state !== "uploading" && inputRef.current?.click()}
          className={cn(
            "col-span-12 lg:col-span-8 border-2 border-dashed rounded-xl p-xxl flex flex-col items-center justify-center text-center transition-all duration-300 bg-surface-container-lowest",
            state !== "uploading" ? "cursor-pointer hover:border-primary/50 hover:bg-primary/5" : "",
            dragging ? "border-primary bg-primary-fixed/40" : "border-outline-variant",
            state === "done" ? "border-green-500/40" : ""
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />

          {state === "idle" && (
            <div className="flex flex-col items-center max-w-sm">
              <div className="w-16 h-16 bg-primary/10 text-primary rounded-2xl flex items-center justify-center mb-md border border-primary/20 shadow-sm">
                <span className="material-symbols-outlined text-[36px]">upload_file</span>
              </div>
              <h3 className="text-title-lg font-title-lg mb-xs">Drag and drop your customer file</h3>
              <p className="text-body-md text-on-surface-variant mb-lg">Supports Excel .xlsx datasets up to 50MB</p>
              <button className="px-lg py-2 bg-white border border-outline-variant text-primary hover:bg-surface-container-low rounded-xl text-label-md font-bold transition-all shadow-sm">
                Browse Files
              </button>
            </div>
          )}

          {state === "uploading" && (
            <div className="flex flex-col items-center max-w-sm w-full">
              <div className="w-16 h-16 bg-primary-fixed text-primary rounded-2xl flex items-center justify-center mb-md border border-outline-variant animate-pulse">
                <span className="material-symbols-outlined text-[36px] animate-spin">sync</span>
              </div>
              <h3 className="text-title-md font-bold text-on-surface mb-1">Analyzing database records…</h3>
              <p className="text-body-md text-on-surface-variant mb-lg">Normalizing fields & loading model parameters</p>

              <div className="w-64 bg-surface-container-low border border-outline-variant h-2.5 rounded-full overflow-hidden">
                <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}

          {state === "done" && (
            <div className="flex flex-col items-center max-w-md">
              <div className="w-16 h-16 bg-green-500/10 text-green-600 rounded-2xl flex items-center justify-center mb-md border border-green-500/20 shadow-sm">
                <span className="material-symbols-outlined text-[36px]">check_circle</span>
              </div>
              <h3 className="text-title-lg font-bold text-green-600 mb-1">
                {result?.validRows?.toLocaleString()} Customers Processed
              </h3>
              <p className="text-body-md text-on-surface-variant mb-lg font-medium">
                {result?.warningCount && result.warningCount > 0
                  ? `${result.warningCount} warnings caught. Review logs below.`
                  : "Database synced successfully with zero warnings."}
              </p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setState("idle");
                  setResult(null);
                  setProgress(0);
                }}
                className="px-lg py-2 bg-white border border-outline-variant hover:bg-surface-container-low rounded-xl text-label-md font-bold text-on-surface-variant transition-colors shadow-sm"
              >
                Upload another file
              </button>
            </div>
          )}

          {state === "error" && (
            <div className="flex flex-col items-center max-w-sm">
              <div className="w-16 h-16 bg-error/10 text-error rounded-2xl flex items-center justify-center mb-md border border-error/20">
                <span className="material-symbols-outlined text-[36px]">error</span>
              </div>
              <h3 className="text-title-md font-bold text-error mb-2">Upload Failed</h3>
              {result?.errors?.map((err, i) => (
                <p key={i} className="text-body-md text-on-surface-variant mb-lg">{err}</p>
              ))}
              <button
                onClick={(ev) => {
                  ev.stopPropagation();
                  setState("idle");
                  setResult(null);
                  setProgress(0);
                }}
                className="px-lg py-2 bg-error text-white font-bold rounded-xl text-label-md"
              >
                Retry Upload
              </button>
            </div>
          )}
        </div>

        {/* Upload Status Sidebar */}
        <div className="col-span-12 lg:col-span-4 bg-white rounded-xl p-lg border border-outline-variant/60 flex flex-col justify-between h-full min-h-[300px] shadow-sm">
          <div>
            <div className="flex items-center justify-between pb-md border-b border-outline-variant mb-lg font-title">
              <h3 className="text-title-md font-title-md text-on-surface">Upload Status</h3>
              <span
                className={cn(
                  "px-2.5 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider border",
                  state === "done" && selectedUploadId
                    ? "bg-green-500/10 text-green-700 border-green-500/20 animate-fade-in"
                    : state === "done"
                    ? "bg-green-500/10 text-green-600 border-green-500/20"
                    : state === "uploading"
                    ? "bg-primary-fixed/50 text-on-primary-fixed border-primary/20 animate-pulse"
                    : state === "error"
                    ? "bg-error/10 text-error border-error/20"
                    : "bg-surface-container-low text-on-surface-variant border-outline-variant"
                )}
              >
                {state === "done" && selectedUploadId
                  ? "Loaded History"
                  : state === "done"
                  ? "Synced"
                  : state === "uploading"
                  ? "Syncing"
                  : state === "error"
                  ? "Error"
                  : "Idle"}
              </span>
            </div>

            {result?.ok ? (
              <div className="space-y-md">
                {[
                  ["File Name", result.filename ?? "Spreadsheet_Upload.xlsx"],
                  ["File Size", currentFileSize || "—"],
                  ["Total Spreadsheet Rows", result.totalRows?.toLocaleString()],
                  ["Valid Database Records", result.validRows?.toLocaleString()],
                  ["Scoring Warnings", result.warningCount ?? 0],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)} className="flex justify-between items-center py-sm border-b border-outline-variant last:border-none">
                    <span className="text-body-md text-on-surface-variant font-medium">{lbl}</span>
                    <span className="text-body-md font-bold text-on-surface font-title">{String(val)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-body-md text-on-surface-variant text-center py-xl">
                {state === "uploading" ? "Decoding binary streams…" : "Upload a spreadsheet dataset or select an item from history to view summaries."}
              </p>
            )}
          </div>

          {state === "uploading" && (
            <div className="pt-md border-t border-outline-variant">
              <div className="flex justify-between items-center mb-xs">
                <span className="text-label-sm text-on-surface-variant font-bold uppercase tracking-wider">Progress</span>
                <span className="text-label-md font-bold text-primary">{progress}%</span>
              </div>
              <div className="w-full bg-surface-container-low border border-outline-variant h-2 rounded-full overflow-hidden">
                <div className="bg-primary h-full rounded-full transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* ── Validation, Mapping & Preview Cards ───────────────────────── */}
        {result?.ok && (
          <>
            {/* Validation Warnings Summary Card */}
            <div className="col-span-12 lg:col-span-4 ai-insight-card rounded-xl p-lg shadow-sm">
              <div className="flex items-center gap-2 mb-md pb-sm border-b border-outline-variant/40 text-tertiary">
                <span className="material-symbols-outlined text-[20px]">
                  {(result.warningCount ?? 0) > 0 ? "warning" : "verified"}
                </span>
                <h3 className="text-title-md font-title-md font-title text-tertiary">Validation Summary</h3>
              </div>

              <div className="grid grid-cols-2 gap-md mb-md">
                <div className="bg-white p-md rounded-lg border border-outline-variant/50">
                  <p className="text-[22px] font-bold text-on-surface font-title leading-none">
                    {result.validRows?.toLocaleString()}
                  </p>
                  <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mt-1.5 font-sans">Processed</p>
                </div>
                <div className="bg-white p-md rounded-lg border border-outline-variant/50">
                  <p
                    className={cn(
                      "text-[22px] font-bold font-title leading-none",
                      (result.warningCount ?? 0) > 0 ? "text-error" : "text-green-600"
                    )}
                  >
                    {result.warningCount ?? 0}
                  </p>
                  <p className="text-[9px] text-on-surface-variant font-bold uppercase tracking-wider mt-1.5 font-sans">Warnings</p>
                </div>
              </div>

              {(result.warningCount ?? 0) > 0 ? (
                <div className="space-y-sm max-h-48 overflow-y-auto pr-xs custom-scrollbar">
                  {result.warnings?.map((w, i) => (
                    <div
                      key={i}
                      className="text-body-md text-on-surface-variant/90 flex items-start gap-2 bg-white border border-outline-variant/60 rounded-lg p-sm shadow-sm"
                    >
                      <span className="text-[9px] font-bold text-error bg-error-container border border-error/20 px-1.5 py-0.5 rounded font-mono shrink-0">
                        Row {w.row}
                      </span>
                      <span className="text-xs leading-tight font-medium text-on-surface-variant">{w.message}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-on-surface-variant font-semibold leading-relaxed mt-2 flex items-center gap-1 font-sans">
                  <span className="material-symbols-outlined text-green-600 text-[16px]">check_circle</span>
                  Database synced successfully with zero warnings.
                </p>
              )}
            </div>

            {/* Column Mapping Table */}
            {result.columnMapping && Object.keys(result.columnMapping).length > 0 && (
              <div
                className={cn(
                  "col-span-12 bg-white rounded-xl border border-outline-variant/60 overflow-hidden shadow-sm",
                  "lg:col-span-4"
                )}
              >
                <div className="p-md bg-surface-container-low border-b border-outline-variant flex justify-between items-center font-title">
                  <h3 className="text-title-md font-title-md text-on-surface">Column Mapping</h3>
                  <span className="text-[9px] text-primary font-bold bg-primary/10 border border-primary/20 px-2 py-0.5 rounded shadow-sm uppercase tracking-wider font-sans">
                    Auto-aligned
                  </span>
                </div>
                <div className="max-h-[260px] overflow-y-auto custom-scrollbar">
                  <table className="w-full text-left text-body-md">
                    <thead>
                      <tr className="border-b border-outline-variant bg-surface-container-low/40">
                        <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Source Header</th>
                        <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Canonical Field</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {Object.entries(result.columnMapping).map(([orig, canonical]) => (
                        <tr key={orig} className="hover:bg-surface-container-low/30 transition-colors">
                          <td className="p-md font-medium text-on-surface-variant text-xs truncate max-w-[120px]" title={orig}>
                            {orig}
                          </td>
                          <td className="p-md text-primary font-bold text-xs font-title">
                            {canonical.replace(/_/g, " ").toUpperCase()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Dataset Preview */}
            {result.preview && result.preview.length > 0 && (
              <div className="col-span-12 lg:col-span-8 bg-white rounded-xl border border-outline-variant/60 shadow-sm overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="p-md border-b border-outline-variant bg-surface-container-low/30 flex justify-between items-center font-title">
                    <div>
                      <h3 className="text-title-md font-title-md text-on-surface">Database Preview</h3>
                      <p className="text-[10px] text-on-surface-variant font-medium mt-0.5 font-sans">Showing top 5 rows for verification</p>
                    </div>
                  </div>
                  <div className="overflow-x-auto custom-scrollbar">
                    <table className="w-full text-left border-collapse min-w-[600px] text-body-md">
                      <thead className="bg-surface-container-low/40 border-b border-outline-variant">
                        <tr>
                          {["Customer Name", "Customer ID", "Active Products", "System Balance", "Preferred Channel"].map((h) => (
                            <th key={h} className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-variant">
                        {result.preview.map((r, i) => (
                          <tr key={i} className="hover:bg-surface-container-low/30 transition-colors">
                            <td className="p-md font-bold text-on-surface text-xs">{r.name}</td>
                            <td className="p-md text-on-surface-variant font-mono text-[11px]">{r.id}</td>
                            <td className="p-md text-xs text-on-surface-variant font-medium truncate max-w-[180px]" title={r.products}>
                              {r.products || <span className="text-on-surface-variant/40 italic">—</span>}
                            </td>
                            <td className="p-md font-bold text-primary text-xs font-title">
                              {r.balance ? formatCurrency(r.balance) : <span className="text-on-surface-variant/40 italic">—</span>}
                            </td>
                            <td className="p-md font-semibold text-on-surface-variant text-xs">{r.channel}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Upload History Section ──────────────────────────────────────── */}
        <div className="col-span-12 bg-white rounded-xl border border-outline-variant/60 shadow-sm overflow-hidden mt-md">
          <div className="p-lg border-b border-outline-variant bg-surface-container-low/30 flex items-center justify-between font-title">
            <div>
              <h3 className="text-title-md font-title-md text-on-surface">Upload History Log</h3>
              <p className="text-body-sm text-on-surface-variant mt-0.5 font-sans">
                Audit log of previously synchronized portfolio datasets. Click &quot;View Details&quot; to load a file&apos;s summary and preview.
              </p>
            </div>
            <span className="text-[11px] font-bold text-on-surface-variant bg-surface-container px-2.5 py-1 rounded-full font-sans">
              {history.length} Uploads
            </span>
          </div>

          {history.length > 0 ? (
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse min-w-[800px] text-body-md">
                <thead className="bg-surface-container-low/20 border-b border-outline-variant">
                  <tr>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">File Name</th>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Date Uploaded</th>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Total Rows</th>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Valid Records</th>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Warnings</th>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-sans">Status</th>
                    <th className="p-md text-[10px] font-bold text-on-surface-variant uppercase tracking-wider text-right font-sans">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {history.map((h) => {
                    const isSelected = selectedUploadId === h.id;
                    return (
                      <tr
                        key={h.id}
                        className={cn(
                          "transition-colors",
                          isSelected
                            ? "bg-primary/5 hover:bg-primary/10 border-l-4 border-l-primary"
                            : "hover:bg-surface-container-low/30"
                        )}
                      >
                        <td className="p-md font-bold text-on-surface text-xs flex items-center gap-2">
                          <span className="material-symbols-outlined text-[18px] text-primary">
                            description
                          </span>
                          <span>{h.filename}</span>
                        </td>
                        <td className="p-md text-on-surface-variant text-xs font-sans">
                          {format(new Date(h.uploadedAt), "MMM d, yyyy h:mm aa")}
                        </td>
                        <td className="p-md text-on-surface font-medium text-xs font-title">
                          {h.totalRows.toLocaleString()}
                        </td>
                        <td className="p-md text-on-surface font-semibold text-xs font-title">
                          {h.validRows.toLocaleString()}
                        </td>
                        <td className="p-md text-xs">
                          {h.warningCount > 0 ? (
                            <span className="text-orange-600 font-bold bg-orange-50 border border-orange-200/50 px-1.5 py-0.5 rounded font-mono">
                              {h.warningCount}
                            </span>
                          ) : (
                            <span className="text-green-600 font-semibold bg-green-50 px-1.5 py-0.5 rounded">0</span>
                          )}
                        </td>
                        <td className="p-md text-xs">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full font-bold uppercase tracking-wider text-[9px] border shadow-sm",
                              h.status === "processed"
                                ? "bg-green-500/10 text-green-700 border-green-200"
                                : "bg-error/10 text-error border-error-container"
                            )}
                          >
                            {h.status}
                          </span>
                        </td>
                        <td className="p-md text-right text-xs">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => void loadUploadDetails(h)}
                              disabled={isSelected}
                              className={cn(
                                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm border font-sans",
                                isSelected
                                  ? "bg-primary text-white border-primary cursor-default opacity-85"
                                  : "bg-white border-outline-variant hover:bg-surface-container-low text-primary"
                              )}
                            >
                              {isSelected ? "Active View" : "View Details"}
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (
                                  confirm(
                                    "Are you sure you want to delete this upload? This will permanently delete all associated customer records and intelligence scores."
                                  )
                                ) {
                                  void deleteUpload(h.id);
                                }
                              }}
                              className="w-8 h-8 flex items-center justify-center border border-outline-variant hover:border-error/30 hover:bg-error/5 text-on-surface-variant hover:text-error rounded-lg transition-colors shadow-sm"
                              title="Delete Upload File"
                            >
                              <span className="material-symbols-outlined text-[18px]">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-xl bg-surface-container-lowest flex flex-col items-center">
              <span className="material-symbols-outlined text-[36px] text-on-surface-variant/30 mb-sm">
                history
              </span>
              <p className="text-body-md text-on-surface-variant font-medium">No previous uploads found</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
