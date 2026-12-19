import { useState, useCallback, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, RefreshCw, ExternalLink, Copy, Check, Activity, Clock, TrendingUp, AlertTriangle } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import toast from "react-hot-toast";
import { getService, getHealthLogs, triggerCheck, updateService } from "@/api/serviceApi";
import { getIncidents } from "@/api/incidentApi";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { TableSkeleton, PageSkeleton } from "@/components/common/Skeleton";
import StatCard from "@/components/common/StatCard";
import StatusBadge from "@/components/common/StatusBadge";
import HealthHistoryBar from "@/components/common/HealthHistoryBar";
import ErrorState from "@/components/common/ErrorState";
import EmptyState from "@/components/common/EmptyState";
import Pagination from "@/components/common/Pagination";
import { usePolling } from "@/hooks/usePolling";
import { useRefresh } from "@/context/RefreshContext";
import { fmtMs, fmtDateTime, fmtRelative, fmtUptime } from "@/utils/formatters";

const CHART_STROKE = "var(--edge)";

export default function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { register, setRefreshing, setLastUpdated } = useRefresh() ?? {};

  const [service, setService] = useState(null);
  const [logs, setLogs] = useState([]);
  const [allLogs, setAllLogs] = useState([]);
  const [logPagination, setLogPagination] = useState({ page: 1, pages: 1 });
  const [logPage, setLogPage] = useState(1);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [logsLoading, setLogsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadService = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setRefreshing?.(true);
    setError(null);
    try {
      const [svcRes, incRes] = await Promise.all([
        getService(id),
        getIncidents({ serviceId: id, limit: 5 }),
      ]);
      setService(svcRes.data.data.service);
      setIncidents(incRes.data.data.incidents);
      setLastUpdated?.(new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
    } catch {
      setError("Failed to load service.");
    } finally {
      setLoading(false);
      setRefreshing?.(false);
    }
  }, [id, setRefreshing, setLastUpdated]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const [pageRes, allRes] = await Promise.all([
        getHealthLogs(id, { page: logPage, limit: 20 }),
        getHealthLogs(id, { page: 1, limit: 60 }),
      ]);
      setLogs(pageRes.data.data.logs);
      setLogPagination(pageRes.data.data.pagination);
      setAllLogs(allRes.data.data.logs);
    } catch {
      toast.error("Failed to load health logs.");
    } finally {
      setLogsLoading(false);
    }
  }, [id, logPage]);

  useEffect(() => { loadService(); }, [loadService]);
  useEffect(() => { loadLogs(); }, [loadLogs]);

  useEffect(() => {
    register?.(() => { loadService(true); loadLogs(); toast.success("Service refreshed"); });
  }, [register, loadService, loadLogs]);

  usePolling(() => { loadService(true); loadLogs(); }, 30000);

  const handleCheck = async () => {
    setChecking(true);
    try {
      const res = await triggerCheck(id);
      const { status, responseTime } = res.data.data;
      toast.success(`Health check complete — ${status}${responseTime != null ? ` (${fmtMs(responseTime)})` : ""}`);
      loadService(true);
      loadLogs();
    } catch (err) {
      const msg = err.response?.data?.message ?? "Health check failed.";
      if (err.response?.status === 409) toast(msg, { icon: "⚠️" });
      else toast.error(msg);
    } finally {
      setChecking(false);
    }
  };

  const handleToggleMonitoring = async () => {
    try {
      await updateService(id, { isActive: !service.isActive });
      toast.success(service.isActive ? "Monitoring disabled" : "Monitoring enabled");
      loadService(true);
    } catch {
      toast.error("Failed to update monitoring.");
    }
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(service.url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const chartData = [...allLogs].reverse().map((l) => ({
    time: new Date(l.checkedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    responseTime: l.responseTime,
  }));

  const completedLogs = allLogs.filter((l) => l.status === "operational" || l.status === "degraded" || l.status === "down");
  const uptimePct = completedLogs.length
    ? parseFloat(((completedLogs.filter((l) => l.status === "operational" || l.status === "degraded").length / completedLogs.length) * 100).toFixed(1))
    : null;

  if (error) return <ErrorState message={error} onRetry={loadService} />;
  if (loading) return <PageSkeleton />;
  if (!service) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/services")} className="mt-0.5 flex-shrink-0">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-2xl font-bold text-foreground">{service.name}</h2>
              <StatusBadge status={service.status} />
              <span className={`text-sm font-medium px-3 py-1 rounded-full border ${service.isActive ? "text-green-400 bg-green-500/10 border-green-500/20" : "text-muted-foreground bg-muted/50 border-border"}`}>
                {service.isActive ? "Monitoring active" : "Monitoring paused"}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <a
                href={service.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary transition-colors"
              >
                {service.url} <ExternalLink className="h-4 w-4" />
              </a>
              <button
                onClick={handleCopyUrl}
                className="flex items-center justify-center h-6 w-6 rounded text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                aria-label="Copy URL"
              >
                {copied ? <Check className="h-4 w-4 text-green-400" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            {service.description && (
              <p className="text-sm text-muted-foreground mt-1.5">{service.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Button variant="outline" size="sm" onClick={handleToggleMonitoring}>
            {service.isActive ? "Pause" : "Enable"}
          </Button>
          <Button variant="outline" size="sm" onClick={handleCheck} disabled={checking}>
            <RefreshCw className={`h-4 w-4 ${checking ? "animate-spin" : ""}`} />
            {checking ? "Checking…" : "Check now"}
          </Button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Response Time" value={fmtMs(service.responseTime)} icon={Activity} iconColor="text-primary bg-primary/10" />
        <StatCard label="Uptime (recent)" value={fmtUptime(uptimePct)} icon={TrendingUp} iconColor="text-green-400 bg-green-500/10" />
        <StatCard label="Consecutive Failures" value={service.consecutiveFailures} icon={AlertTriangle} iconColor={service.consecutiveFailures > 0 ? "text-red-400 bg-red-500/10" : "text-muted-foreground bg-muted/50"} />
        <StatCard label="Check Interval" value={`${service.checkIntervalMinutes}m`} icon={Clock} iconColor="text-secondary bg-secondary/10" />
      </div>

      {/* Timestamps */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {[
          { label: "Last checked", value: fmtDateTime(service.lastCheckedAt) },
          { label: "Next check", value: fmtDateTime(service.nextCheckAt) },
          { label: "Consecutive successes", value: service.consecutiveSuccesses },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-1.5 text-base font-semibold text-foreground">{value ?? "—"}</p>
          </div>
        ))}
      </div>

      {/* Health history bar */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Health History</CardTitle>
            <span className="text-sm text-muted-foreground">Last {allLogs.length} checks</span>
          </div>
        </CardHeader>
        <CardContent>
          <HealthHistoryBar logs={allLogs} />
          <div className="flex items-center gap-4 mt-4">
            {[
              { color: "bg-green-500", label: "Operational" },
              { color: "bg-amber-500", label: "Degraded" },
              { color: "bg-red-500", label: "Down" },
              { color: "bg-muted/40", label: "No data" },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2">
                <div className={`h-3 w-3 rounded-sm ${color}`} />
                <span className="text-sm text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Response time chart */}
      <Card>
        <CardHeader><CardTitle>Response Time History</CardTitle></CardHeader>
        <CardContent>
          {chartData.length ? (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="rtGrad2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_STROKE} />
                <XAxis dataKey="time" tick={{ fontSize: 13, fill: "var(--muted-foreground)" }} />
                <YAxis tick={{ fontSize: 13, fill: "var(--muted-foreground)" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--panel)",
                    border: "1px solid var(--edge)",
                    borderRadius: "8px",
                    fontSize: "14px",
                    color: "var(--ink)",
                  }}
                  formatter={(v) => [fmtMs(v), "Response time"]}
                />
                <Area type="monotone" dataKey="responseTime" stroke="#3b82f6" fill="url(#rtGrad2)" dot={false} name="ms" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No health data yet" description="Run a health check to start collecting data." className="py-10" />
          )}
        </CardContent>
      </Card>

      {/* Health log table */}
      <Card>
        <CardHeader><CardTitle>Health Check History</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Response</TableHead>
                <TableHead>HTTP</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logsLoading ? (
                <TableSkeleton rows={5} cols={5} />
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <EmptyState title="No health logs yet" description="Health check results will appear here." className="py-8" />
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log._id}>
                    <TableCell className="text-sm text-muted-foreground">{fmtRelative(log.checkedAt)}</TableCell>
                    <TableCell><StatusBadge status={log.status} /></TableCell>
                    <TableCell className="tabular-nums">{fmtMs(log.responseTime)}</TableCell>
                    <TableCell className="text-muted-foreground">{log.statusCode ?? "—"}</TableCell>
                    <TableCell className="max-w-[240px] truncate text-sm text-muted-foreground">{log.errorMessage ?? "—"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <div className="px-4 pb-4">
            <Pagination page={logPagination.page} pages={logPagination.pages} onPage={setLogPage} />
          </div>
        </CardContent>
      </Card>

      {/* Associated incidents */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Associated Incidents</CardTitle>
            <Link to={`/incidents?serviceId=${id}`} className="text-sm text-primary hover:underline underline-offset-2">
              View all
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Source</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {incidents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5}>
                    <EmptyState title="No incidents for this service" className="py-8" />
                  </TableCell>
                </TableRow>
              ) : (
                incidents.map((inc) => (
                  <TableRow key={inc.id} className="cursor-pointer" onClick={() => navigate(`/incidents/${inc.id}`)}>
                    <TableCell className="font-medium">{inc.title}</TableCell>
                    <TableCell><StatusBadge status={inc.severity} /></TableCell>
                    <TableCell><StatusBadge status={inc.status} /></TableCell>
                    <TableCell><StatusBadge status={inc.source} /></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{fmtRelative(inc.createdAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
