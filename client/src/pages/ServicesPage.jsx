import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus, Search, RefreshCw, Power, MoreHorizontal, Eye, Pencil, Trash2,
  Server, CheckCircle2, AlertTriangle, XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  getServices, createService, updateService,
  deleteService, triggerCheck,
} from "@/api/serviceApi";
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
import { fmtMs, fmtRelative } from "@/utils/formatters";

const EMPTY_FORM = { name: "", url: "", description: "", checkIntervalMinutes: "5", isActive: true };

function ServiceForm({ form, setForm, errors }) {
  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const labelClass =
    "text-base font-semibold text-[var(--ink)]";

  const inputClass =
    "h-[52px] w-full rounded-xl px-4 !text-base";

  const helperClass =
    "text-sm leading-relaxed text-muted-foreground";

  return (
    <div className="flex flex-col gap-5">

      {/* Service name */}
      <div className="flex flex-col gap-2">
        <label htmlFor="service-name" className={labelClass}>
          Name <span className="text-red-400">*</span>
        </label>

        <Input
          id="service-name"
          value={form.name}
          onChange={set("name")}
          placeholder="My API"
          className={inputClass}
        />

        {errors?.name && (
          <p className="text-sm text-destructive">
            {errors.name}
          </p>
        )}
      </div>

      {/* Endpoint URL */}
      <div className="flex flex-col gap-2">
        <label htmlFor="service-url" className={labelClass}>
          Endpoint URL <span className="text-red-400">*</span>
        </label>

        <Input
          id="service-url"
          value={form.url}
          onChange={set("url")}
          placeholder="https://example.com/health"
          className={inputClass}
        />

        <p className={helperClass}>
          Must be a publicly reachable HTTP/HTTPS URL.
        </p>

        {errors?.url && (
          <p className="text-sm text-destructive">
            {errors.url}
          </p>
        )}
      </div>

      {/* Description */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="service-description"
          className={labelClass}
        >
          Description
        </label>

        <Textarea
          id="service-description"
          value={form.description}
          onChange={set("description")}
          placeholder="Optional description"
          rows={3}
          className="
            min-h-[110px] w-full resize-y
            rounded-xl px-4 py-3 !text-base
          "
        />
      </div>

      {/* Monitoring interval */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="service-interval"
          className={labelClass}
        >
          Check interval (minutes)
        </label>

        <Input
          id="service-interval"
          type="number"
          min={1}
          max={60}
          value={form.checkIntervalMinutes}
          onChange={set("checkIntervalMinutes")}
          className={inputClass}
        />

        <p className={helperClass}>
          Between 1 and 60 minutes.
        </p>
      </div>

      {/* Monitoring toggle */}
      <div
        className="
          flex items-center justify-between gap-4
          rounded-xl border border-[var(--edge)]
          bg-[var(--page)] p-4
        "
      >
        <div className="flex flex-col gap-1">
          <label
            id="monitoring-label"
            className={labelClass}
          >
            Enable monitoring
          </label>

          <p className={helperClass}>
            Automatically perform periodic health checks.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setForm((f) => ({
              ...f,
              isActive: !f.isActive,
            }))
          }
          role="switch"
          aria-checked={form.isActive}
          aria-labelledby="monitoring-label"
          className={`
            relative inline-flex h-7 w-[50px]
            shrink-0 items-center rounded-full
            transition-colors
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-ring
            ${
              form.isActive
                ? "bg-primary"
                : "bg-[var(--edge)]"
            }
          `}
        >
          <span
            className={`
              inline-block h-5 w-5 rounded-full
              bg-white shadow transition-transform
              ${
                form.isActive
                  ? "translate-x-[26px]"
                  : "translate-x-1"
              }
            `}
          />
        </button>
      </div>
    </div>
  );
}
function ActionsMenu({ svc, onView, onEdit, onCheck, onToggle, onDelete, checkingId, togglingId }) {
  const [open, setOpen] = useState(false);
  const ref = useState(null);

  return (
    <div className="relative" ref={ref[0]}>
      <Button
        variant="ghost"
        size="icon"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        aria-label="Actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </Button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-1 z-50 w-52 rounded-lg border border-border bg-card shadow-lg py-1">
            <button
              className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-foreground hover:bg-accent transition-colors"
              onClick={(e) => { e.stopPropagation(); onView(); setOpen(false); }}
            >
              <Eye className="h-4 w-4" /> View details
            </button>
            <button
              className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-foreground hover:bg-accent transition-colors"
              onClick={(e) => { e.stopPropagation(); onEdit(); setOpen(false); }}
            >
              <Pencil className="h-4 w-4" /> Edit service
            </button>
            <button
              className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-foreground hover:bg-accent transition-colors disabled:opacity-50"
              disabled={checkingId === svc.id}
              onClick={(e) => { e.stopPropagation(); onCheck(); setOpen(false); }}
            >
              <RefreshCw className={`h-4 w-4 ${checkingId === svc.id ? "animate-spin" : ""}`} />
              {checkingId === svc.id ? "Checking…" : "Run health check"}
            </button>
            <button
              className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-foreground hover:bg-accent transition-colors disabled:opacity-50"
              disabled={togglingId === svc.id}
              onClick={(e) => { e.stopPropagation(); onToggle(); setOpen(false); }}
            >
              <Power className="h-4 w-4" />
              {svc.isActive ? "Disable monitoring" : "Enable monitoring"}
            </button>
            <div className="my-1 border-t border-border" />
            <button
              className="flex w-full items-center gap-2.5 px-4 py-3 text-sm text-destructive hover:bg-destructive/10 transition-colors"
              onClick={(e) => { e.stopPropagation(); onDelete(); setOpen(false); }}
            >
              <Trash2 className="h-4 w-4" /> Delete service
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function ServicesPage() {
  const navigate = useNavigate();
  const { register, setRefreshing, setLastUpdated } = useRefresh() ?? {};

  const [services, setServices] = useState([]);
  const [allSummary, setAllSummary] = useState({ total: 0, operational: 0, degraded: 0, down: 0 });
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [monitoringFilter, setMonitoringFilter] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 300);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setRefreshing?.(true);
    setError(null);
    try {
      const params = { search: debouncedSearch, page, limit: 10 };
      if (statusFilter) params.status = statusFilter;

      const [res, allRes] = await Promise.all([
        getServices(params),
        getServices({ limit: 100 }),
      ]);

      setServices(res.data.data.services);
      setPagination(res.data.data.pagination);

      const all = allRes.data.data.services;
      const filtered = monitoringFilter
        ? all.filter((s) => monitoringFilter === "active" ? s.isActive : !s.isActive)
        : all;

      setAllSummary({
        total: all.length,
        operational: all.filter((s) => s.status === "operational").length,
        degraded: all.filter((s) => s.status === "degraded").length,
        down: all.filter((s) => s.status === "down").length,
      });

      if (monitoringFilter) {
        setServices(filtered.slice((page - 1) * 10, page * 10));
        setPagination({ page, pages: Math.ceil(filtered.length / 10), total: filtered.length });
      }

      setLastUpdated?.(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    } catch {
      setError("Failed to load services.");
    } finally {
      setLoading(false);
      setRefreshing?.(false);
    }
  }, [debouncedSearch, statusFilter, monitoringFilter, page, setRefreshing, setLastUpdated]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    register?.(() => { load(true); toast.success("Services refreshed"); });
  }, [register, load]);

  usePolling(() => load(true), 30000);

  const validateForm = (f) => {
    const e = {};
    if (!f.name.trim()) e.name = "Name is required.";
    if (!f.url.trim()) e.url = "URL is required.";
    return e;
  };

  const openCreate = () => { setFormData(EMPTY_FORM); setFormErrors({}); setCreateOpen(true); };
  const openEdit = (svc) => {
    setFormData({
      name: svc.name,
      url: svc.url,
      description: svc.description ?? "",
      checkIntervalMinutes: String(svc.checkIntervalMinutes),
      isActive: svc.isActive,
    });
    setFormErrors({});
    setEditTarget(svc);
  };

  const handleCreate = async () => {
    const e = validateForm(formData);
    if (Object.keys(e).length) { setFormErrors(e); return; }
    setSubmitting(true);
    try {
      await createService({ ...formData, checkIntervalMinutes: Number(formData.checkIntervalMinutes) });
      toast.success("Service created");
      setCreateOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to create service.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async () => {
    const e = validateForm(formData);
    if (Object.keys(e).length) { setFormErrors(e); return; }
    setSubmitting(true);
    try {
      await updateService(editTarget.id, { ...formData, checkIntervalMinutes: Number(formData.checkIntervalMinutes) });
      toast.success("Service updated");
      setEditTarget(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message ?? "Failed to update service.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setSubmitting(true);
    try {
      await deleteService(deleteTarget.id);
      toast.success("Service deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete service.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheck = async (svc) => {
    setCheckingId(svc.id);
    try {
      const res = await triggerCheck(svc.id);
      const { status, responseTime } = res.data.data;
      toast.success(`Health check complete — ${status}${responseTime != null ? ` (${fmtMs(responseTime)})` : ""}`);
      load(true);
    } catch (err) {
      const msg = err.response?.data?.message ?? "Health check failed.";
      if (err.response?.status === 409) toast(msg, { icon: "⚠️" });
      else toast.error(msg);
    } finally {
      setCheckingId(null);
    }
  };

  const handleToggle = async (svc) => {
    setTogglingId(svc.id);
    try {
      await updateService(svc.id, { isActive: !svc.isActive });
      toast.success(svc.isActive ? "Monitoring disabled" : "Monitoring enabled");
      load(true);
    } catch {
      toast.error("Failed to update monitoring.");
    } finally {
      setTogglingId(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[27px] leading-tight font-bold tracking-[-0.045em] sm:text-[32px] text-[var(--ink)]">Monitored Services</h1>
          <p className="mt-1.5 text-[var(--muted)]">Manage and monitor your registered services</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add service
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard title="Total" value={allSummary.total} icon={Server} iconColor="text-primary bg-primary/10" loading={loading && !services.length} />
        <StatCard title="Operational" value={allSummary.operational} icon={CheckCircle2} iconColor="text-green-400 bg-green-500/10" loading={loading && !services.length} />
        <StatCard title="Degraded" value={allSummary.degraded} icon={AlertTriangle} iconColor="text-amber-400 bg-amber-500/10" loading={loading && !services.length} />
        <StatCard title="Down" value={allSummary.down} icon={XCircle} iconColor={allSummary.down > 0 ? "text-red-400 bg-red-500/10" : "text-muted-foreground bg-muted/50"} loading={loading && !services.length} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search services…"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="w-36">
          <option value="">All statuses</option>
          <option value="operational">Operational</option>
          <option value="degraded">Degraded</option>
          <option value="down">Down</option>
          <option value="unknown">Unknown</option>
        </Select>
        <Select value={monitoringFilter} onChange={(e) => { setMonitoringFilter(e.target.value); setPage(1); }} className="w-36">
          <option value="">All monitoring</option>
          <option value="active">Active</option>
          <option value="paused">Paused</option>
        </Select>
      </div>

      {/* Table */}
      <section className="rounded-xl border border-[var(--edge)] bg-[var(--panel)] overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Service</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Response</TableHead>
              <TableHead>Interval</TableHead>
              <TableHead>Last checked</TableHead>
              <TableHead>Monitoring</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton rows={5} cols={7} />
            ) : services.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <EmptyState
                    title="No services monitored yet"
                    description="Add your first service to start tracking uptime and performance."
                    action={<Button size="sm" onClick={openCreate}><Plus className="h-3.5 w-3.5" /> Add service</Button>}
                  />
                </TableCell>
              </TableRow>
            ) : (
              services.map((svc) => (
                <TableRow
                  key={svc.id}
                  className="cursor-pointer"
                  onClick={() => navigate(`/services/${svc.id}`)}
                >
                  <TableCell>
                    <p className="font-medium text-foreground">{svc.name}</p>
                    <p className="text-sm text-muted-foreground truncate max-w-[240px]">{svc.url}</p>
                  </TableCell>
                  <TableCell><StatusBadge status={svc.status} /></TableCell>
                  <TableCell className="tabular-nums">{fmtMs(svc.responseTime)}</TableCell>
                  <TableCell className="text-muted-foreground">{svc.checkIntervalMinutes}m</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{fmtRelative(svc.lastCheckedAt)}</TableCell>
                  <TableCell>
                    <span className={`text-sm font-medium ${svc.isActive ? "text-green-400" : "text-muted-foreground"}`}>
                      {svc.isActive ? "Active" : "Paused"}
                    </span>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <ActionsMenu
                      svc={svc}
                      onView={() => navigate(`/services/${svc.id}`)}
                      onEdit={() => openEdit(svc)}
                      onCheck={() => handleCheck(svc)}
                      onToggle={() => handleToggle(svc)}
                      onDelete={() => setDeleteTarget(svc)}
                      checkingId={checkingId}
                      togglingId={togglingId}
                    />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </section>

      <Pagination page={pagination.page} pages={pagination.pages} onPage={setPage} />

      {/* Create dialog */}
<Dialog
  open={createOpen}
  onOpenChange={setCreateOpen}
>
  <DialogContent
    className="
      !w-[calc(100%-32px)]
      !max-w-[680px]
      !max-h-[92dvh]
      overflow-y-auto
      !rounded-2xl
      !p-5 sm:!p-8
      !gap-6
    "
  >
    <DialogHeader>
      <DialogTitle
        className="
          !text-[26px] !font-bold
          tracking-tight text-[var(--ink)]
        "
      >
        Add Service
      </DialogTitle>

      <p className="mt-2 text-[15px] text-muted-foreground">
        Register a new service to monitor its availability,
        response time and incidents.
      </p>
    </DialogHeader>

    <ServiceForm
      form={formData}
      setForm={setFormData}
      errors={formErrors}
    />

    <DialogFooter
      className="
        mt-2 gap-3 border-t
        border-[var(--edge)] pt-6
      "
    >
      <Button
        variant="outline"
        onClick={() => setCreateOpen(false)}
        disabled={submitting}
        className="
          !h-12 !px-6 !text-base
          !rounded-xl
        "
      >
        Cancel
      </Button>

      <Button
        onClick={handleCreate}
        disabled={submitting}
        className="
          !h-12 !px-6 !text-base
          !rounded-xl font-semibold
        "
      >
        {submitting ? "Creating…" : "Create service"}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

{/* Edit dialog */}
<Dialog
  open={!!editTarget}
  onOpenChange={(o) => !o && setEditTarget(null)}
>
  <DialogContent
    className="
      !w-[calc(100%-32px)]
      !max-w-[680px]
      !max-h-[92dvh]
      overflow-y-auto
      !rounded-2xl
      !p-5 sm:!p-8
      !gap-6
    "
  >
    <DialogHeader>
      <DialogTitle
        className="
          !text-[26px] !font-bold
          tracking-tight text-[var(--ink)]
        "
      >
        Edit Service
      </DialogTitle>

      <p className="mt-2 text-[15px] text-muted-foreground">
        Update your service information and monitoring
        configuration.
      </p>
    </DialogHeader>

    <ServiceForm
      form={formData}
      setForm={setFormData}
      errors={formErrors}
    />

    <DialogFooter
      className="
        mt-2 gap-3 border-t
        border-[var(--edge)] pt-6
      "
    >
      <Button
        variant="outline"
        onClick={() => setEditTarget(null)}
        disabled={submitting}
        className="
          !h-12 !px-6 !text-base
          !rounded-xl
        "
      >
        Cancel
      </Button>

      <Button
        onClick={handleEdit}
        disabled={submitting}
        className="
          !h-12 !px-6 !text-base
          !rounded-xl font-semibold
        "
      >
        {submitting ? "Saving…" : "Save changes"}
      </Button>
    </DialogFooter>
  </DialogContent>
</Dialog>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete service"
        description={`Delete "${deleteTarget?.name}"? This will also remove all associated health logs and any open automatic incidents.`}
        onConfirm={handleDelete}
        loading={submitting}
      />
    </div>
  );
}
