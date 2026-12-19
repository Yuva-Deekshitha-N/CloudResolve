import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Plus, Search, AlertTriangle, XCircle, Activity, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { getIncidents, createIncident, deleteIncident } from "@/api/incidentApi";
import { getServices } from "@/api/serviceApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { TableSkeleton } from "@/components/common/Skeleton";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import Pagination from "@/components/common/Pagination";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { usePolling } from "@/hooks/usePolling";
import { useDebounce } from "@/hooks/useDebounce";
import { useRefresh } from "@/context/RefreshContext";
import { fmtRelative, fmtDateTime } from "@/utils/formatters";

const EMPTY_FORM = { serviceId: "", title: "", description: "", severity: "medium" };

export default function IncidentsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, setRefreshing, setLastUpdated } = useRefresh() ?? {};

  const [incidents, setIncidents] = useState([]);
  const [allStats, setAllStats] = useState({ active: 0, critical: 0, investigating: 0, resolved: 0 });
  const [pagination, setPagination] = useState({ page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState(searchParams.get("serviceId") ?? "");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [services, setServices] = useState([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setRefreshing?.(true);
    setError(null);
    try {
      const params = { search: debouncedSearch, page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (severityFilter) params.severity = severityFilter;
      if (sourceFilter) params.source = sourceFilter;
      if (serviceFilter) params.serviceId = serviceFilter;

      const [res, statsRes] = await Promise.all([
        getIncidents(params),
        getIncidents({ limit: 100 }),
      ]);

      setIncidents(res.data.data.incidents);
      setPagination(res.data.data.pagination);

      const all = statsRes.data.data.incidents;
      setAllStats({
        active: all.filter((i) => i.status !== "resolved").length,
        critical: all.filter((i) => i.severity === "critical" && i.status !== "resolved").length,
        investigating: all.filter((i) => i.status === "investigating").length,
        resolved: all.filter((i) => i.status === "resolved").length,
      });

      setLastUpdated?.(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    } catch {
      setError("Failed to load incidents.");
    } finally {
      setLoading(false);
      setRefreshing?.(false);
    }
  }, [debouncedSearch, statusFilter, severityFilter, sourceFilter, serviceFilter, page, setRefreshing, setLastUpdated]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    register?.(() => { load(true); toast.success("Incidents refreshed"); });
  }, [register, load]);

  usePolling(() => load(true), 30000);

  // Load services for filters and create form
  useEffect(() => {
    getServices({ limit: 50 })
      .then((res) => setServices(res.data.data.services))
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setFormData({ ...EMPTY_FORM, serviceId: serviceFilter });
    setFormErrors({});
    setCreateOpen(true);
  };

  const validateForm = (f) => {
    const e = {};
    if (!f.serviceId) e.serviceId = "Service is required.";
    if (!f.title.trim()) e.title = "Title is required.";
    return e;
  };

  const handleCreate = async () => {
    const e = validateForm(formData);
    if (Object.keys(e).length) { setFormErrors(e); return; }
    setSubmitting(true);
    try {
      await createIncident(formData);
      toast.success("Incident created");
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to create incident.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteIncident(deleteTarget.id);
      toast.success("Incident deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete incident.");
    } finally {
      setSubmitting(false);
    }
  };

  const set = (k) => (e) => setFormData((f) => ({ ...f, [k]: e.target.value }));

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[27px] leading-tight font-bold tracking-[-0.045em] sm:text-[32px] text-[var(--ink)]">Incident Management</h1>
          <p className="mt-1.5 text-[var(--muted)]">Track and manage infrastructure incidents</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> New incident
        </Button>
      </div>

      {/* Summary stat cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Active" value={allStats.active} icon={AlertTriangle} iconColor={allStats.active > 0 ? "text-amber-400 bg-amber-500/10" : "text-muted-foreground bg-muted/50"} loading={loading && !incidents.length} />
        <StatCard title="Critical" value={allStats.critical} icon={XCircle} iconColor={allStats.critical > 0 ? "text-red-400 bg-red-500/10" : "text-muted-foreground bg-muted/50"} loading={loading && !incidents.length} />
        <StatCard title="Investigating" value={allStats.investigating} icon={Activity} iconColor={allStats.investigating > 0 ? "text-orange-400 bg-orange-500/10" : "text-muted-foreground bg-muted/50"} loading={loading && !incidents.length} />
        <StatCard title="Resolved" value={allStats.resolved} icon={CheckCircle2} iconColor="text-green-400 bg-green-500/10" loading={loading && !incidents.length} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search incidents…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="w-36">
          <option value="">All statuses</option>
          <option value="open">Open</option>
          <option value="investigating">Investigating</option>
          <option value="identified">Identified</option>
          <option value="resolved">Resolved</option>
        </Select>
        <Select value={severityFilter} onChange={(e) => { setSeverityFilter(e.target.value); setPage(1); }} className="w-32">
          <option value="">All severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </Select>
        <Select value={sourceFilter} onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }} className="w-32">
          <option value="">All sources</option>
          <option value="manual">Manual</option>
          <option value="automatic">Automatic</option>
        </Select>
        {services.length > 0 && (
          <Select value={serviceFilter} onChange={(e) => { setServiceFilter(e.target.value); setPage(1); }} className="w-40">
            <option value="">All services</option>
            {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        )}
      </div>

      {/* Table */}
      <section className="rounded-xl border border-[var(--edge)] bg-[var(--panel)] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Severity</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Resolved</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton rows={5} cols={7} />
            ) : incidents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState
                    title="No active incidents"
                    description="Your monitored infrastructure has no currently reported incidents."
                    action={<Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> Create incident</Button>}
                  />
                </TableCell>
              </TableRow>
            ) : (
              incidents.map((inc) => (
                <TableRow key={inc.id} className="cursor-pointer" onClick={() => navigate(`/incidents/${inc.id}`)}>
                  <TableCell>
                    <p className="font-medium max-w-[220px] truncate">{inc.title}</p>
                  </TableCell>
                  <TableCell><StatusBadge status={inc.severity} /></TableCell>
                  <TableCell><StatusBadge status={inc.status} /></TableCell>
                  <TableCell><StatusBadge status={inc.source} /></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{fmtRelative(inc.createdAt)}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{inc.resolvedAt ? fmtRelative(inc.resolvedAt) : "—"}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(inc)}
                    >
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      <Pagination page={pagination.page} pages={pagination.pages} onPage={setPage} />

      {/* Create dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create incident</DialogTitle></DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold">Service *</label>
              <Select value={formData.serviceId} onChange={set("serviceId")}>
                <option value="">Select a service</option>
                {services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
              {formErrors.serviceId && <p className="text-sm text-destructive">{formErrors.serviceId}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold">Title *</label>
              <Input value={formData.title} onChange={set("title")} placeholder="Brief incident title" maxLength={150} />
              {formErrors.title && <p className="text-sm text-destructive">{formErrors.title}</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold">Description</label>
              <Textarea value={formData.description} onChange={set("description")} placeholder="Optional description" rows={3} maxLength={1000} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-sm font-semibold">Severity *</label>
              <Select value={formData.severity} onChange={set("severity")}>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={submitting}>Cancel</Button>
            <Button onClick={handleCreate} disabled={submitting}>{submitting ? "Creating…" : "Create incident"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete incident"
        description={`Delete "${deleteTarget?.title}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        loading={submitting}
      />
    </div>
  );
}
