import { useState, useCallback, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft, AlertTriangle, CheckCircle2, Search, Zap, Bot, User,
} from "lucide-react";
import toast from "react-hot-toast";
import { getIncident, updateIncident, deleteIncident } from "@/api/incidentApi";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "@/components/common/StatusBadge";
import ErrorState from "@/components/common/ErrorState";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { PageSkeleton } from "@/components/common/Skeleton";
import { useRefresh } from "@/context/RefreshContext";
import { fmtDateTime, fmtRelative } from "@/utils/formatters";
import { cn } from "@/lib/utils";

const TIMELINE_ICONS = {
  "Incident created": { icon: AlertTriangle, color: "bg-red-500/20 text-red-400 border-red-500/30" },
  "Status updated":   { icon: CheckCircle2, color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
};

const STATUS_TIMELINE_COLORS = {
  open:          "border-red-500/40",
  investigating: "border-orange-500/40",
  identified:    "border-amber-500/40",
  resolved:      "border-green-500/40",
};

function TimelineEntry({ entry }) {
  const meta = TIMELINE_ICONS[entry.action] ?? { icon: Search, color: "bg-muted text-muted-foreground border-border" };
  const Icon = meta.icon;
  const isAuto = entry.performedBy === "system" || entry.performedBy === null;
  const borderColor = entry.newStatus ? STATUS_TIMELINE_COLORS[entry.newStatus] ?? "border-border" : "border-border";

  return (
    <li className="relative flex gap-5 pb-7 last:pb-0">
      {/* Vertical line */}
      <div className="absolute left-5 top-10 bottom-0 w-px bg-border last:hidden" />

      {/* Icon */}
      <div className={cn("relative z-10 flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border", meta.color)}>
        <Icon className="h-5 w-5" />
      </div>

      {/* Content */}
      <div className={cn("flex-1 rounded-lg border p-4 bg-card/50", borderColor)}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-foreground">{entry.action}</p>
            {entry.previousStatus && entry.newStatus && (
              <div className="flex items-center gap-2 mt-1.5">
                <StatusBadge status={entry.previousStatus} showDot={false} />
                <span className="text-muted-foreground text-sm">→</span>
                <StatusBadge status={entry.newStatus} showDot={false} />
              </div>
            )}
          </div>
          <span className="text-xs text-muted-foreground whitespace-nowrap flex-shrink-0">{fmtRelative(entry.timestamp)}</span>
        </div>
        <div className="flex items-center gap-1.5 mt-2.5">
          {isAuto
            ? <><Bot className="h-4 w-4 text-sky-400" /><span className="text-xs text-sky-400">Automated system</span></>
            : <><User className="h-4 w-4 text-muted-foreground" /><span className="text-xs text-muted-foreground">User action</span></>
          }
        </div>
      </div>
    </li>
  );
}

export default function IncidentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { register, setRefreshing } = useRefresh() ?? {};

  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [status, setStatus] = useState("");
  const [severity, setSeverity] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setRefreshing?.(true);
    setError(null);
    try {
      const res = await getIncident(id);
      const inc = res.data.data.incident;
      setIncident(inc);
      setStatus(inc.status);
      setSeverity(inc.severity);
      setResolutionNotes(inc.resolutionNotes ?? "");
    } catch {
      setError("Failed to load incident.");
    } finally {
      setLoading(false);
      setRefreshing?.(false);
    }
  }, [id, setRefreshing]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    register?.(() => load());
  }, [register, load]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await updateIncident(id, { status, severity, resolutionNotes });
      const updated = res.data.data.incident;
      setIncident(updated);
      setStatus(updated.status);
      setSeverity(updated.severity);
      setResolutionNotes(updated.resolutionNotes ?? "");
      toast.success("Incident updated");
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to update incident.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteIncident(id);
      toast.success("Incident deleted");
      navigate("/incidents");
    } catch {
      toast.error("Failed to delete incident.");
      setDeleting(false);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (loading) return <PageSkeleton />;
  if (!incident) return null;

  const isDirty =
    status !== incident.status ||
    severity !== incident.severity ||
    resolutionNotes !== (incident.resolutionNotes ?? "");

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/incidents")} className="mt-0.5 flex-shrink-0">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <StatusBadge status={incident.severity} />
            <StatusBadge status={incident.status} />
            <StatusBadge status={incident.source} />
          </div>
          <h2 className="text-2xl font-bold text-foreground">{incident.title}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Created {fmtRelative(incident.createdAt)}
            {incident.resolvedAt && ` · Resolved ${fmtRelative(incident.resolvedAt)}`}
          </p>
        </div>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setDeleteOpen(true)}
          className="flex-shrink-0"
        >
          Delete
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left — description + update form */}
        <div className="flex flex-col gap-4 lg:col-span-2">
          {incident.description && (
            <Card>
              <CardHeader><CardTitle>Description</CardTitle></CardHeader>
              <CardContent>
                <p className="text-base text-muted-foreground whitespace-pre-wrap">{incident.description}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader><CardTitle>Update incident</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold">Status</label>
                  <Select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="open">Open</option>
                    <option value="investigating">Investigating</option>
                    <option value="identified">Identified</option>
                    <option value="resolved">Resolved</option>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-semibold">Severity</label>
                  <Select value={severity} onChange={(e) => setSeverity(e.target.value)}>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </Select>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-semibold">Resolution notes</label>
                <Textarea
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe how the incident was resolved…"
                  rows={3}
                  maxLength={1000}
                />
              </div>
              <div className="flex justify-end">
                <Button onClick={handleSave} disabled={saving || !isDirty}>
                  {saving ? "Saving…" : "Save changes"}
                </Button>
              </div>
            </CardContent>
          </Card>

          {incident.resolutionNotes && (
            <Card>
              <CardHeader><CardTitle>Resolution Notes</CardTitle></CardHeader>
              <CardContent>
                <p className="text-base text-muted-foreground whitespace-pre-wrap">{incident.resolutionNotes}</p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right — metadata + timeline */}
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader><CardTitle>Details</CardTitle></CardHeader>
            <CardContent className="flex flex-col gap-3 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">Severity</span>
                <StatusBadge status={incident.severity} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">Status</span>
                <StatusBadge status={incident.status} />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground text-sm">Source</span>
                <StatusBadge status={incident.source} />
              </div>
              <div className="flex justify-between items-start">
                <span className="text-muted-foreground text-sm">Created</span>
                <span className="text-sm text-right">{fmtDateTime(incident.createdAt)}</span>
              </div>
              {incident.resolvedAt && (
                <div className="flex justify-between items-start">
                  <span className="text-muted-foreground text-sm">Resolved</span>
                  <span className="text-sm text-right">{fmtDateTime(incident.resolvedAt)}</span>
                </div>
              )}
              {incident.serviceId && (
                <div className="flex justify-between items-center pt-1 border-t border-border">
                  <span className="text-muted-foreground text-sm">Service</span>
                  <button
                    className="text-sm text-primary hover:underline underline-offset-2"
                    onClick={() => navigate(`/services/${incident.serviceId}`)}
                  >
                    View service →
                  </button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity timeline */}
          <Card>
            <CardHeader><CardTitle>Activity Timeline</CardTitle></CardHeader>
            <CardContent>
              {incident.timeline?.length ? (
                <ol className="relative">
                  {[...incident.timeline].reverse().map((entry, i) => (
                    <TimelineEntry key={i} entry={entry} />
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-muted-foreground">No activity recorded.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete incident"
        description={`Delete "${incident.title}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </div>
  );
}
