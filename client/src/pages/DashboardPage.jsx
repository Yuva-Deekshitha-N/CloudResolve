import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
  Server,
  AlertTriangle,
  Activity,
  TrendingUp,
  CheckCircle2,
  Timer,
  CalendarDays,
  RefreshCw,
  Plus,
  Clock,
  ArrowRight,
} from "lucide-react";

import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

import toast from "react-hot-toast";

import {
  getSummary,
  getTrends,
} from "@/api/dashboardApi";

import StatusBadge from "@/components/common/StatusBadge";
import ErrorState from "@/components/common/ErrorState";
import EmptyState from "@/components/common/EmptyState";

import { usePolling } from "@/hooks/usePolling";
import { useRefresh } from "@/context/RefreshContext";

import {
  fmtMs,
  fmtUptime,
  fmtRelative,
} from "@/utils/formatters";

/* =========================================
   Constants
   ========================================= */

const STATUS_COLORS = {
  operational: "#22c55e",
  degraded: "#f59e0b",
  down: "#ef4444",
  unknown: "#94a3b8",
};

const SEVERITY_COLORS = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#3b82f6",
};

const ICON_STYLES = {
  blue: "bg-blue-500/10 text-blue-400",
  green: "bg-emerald-500/10 text-emerald-400",
  amber: "bg-amber-500/10 text-amber-400",
  violet: "bg-violet-500/10 text-violet-400",
  red: "bg-red-500/10 text-red-400",
};

const CHART_TICK = {
  fontSize: 13,
  fill: "var(--muted)",
};

const TOOLTIP_STYLE = {
  backgroundColor: "var(--panel)",
  border: "1px solid var(--edge)",
  borderRadius: "12px",
  padding: "12px",
  fontSize: "14px",
  color: "var(--ink)",
};

/* =========================================
   Reusable KPI Card
   ========================================= */

function MetricCard({
  icon: Icon,
  label,
  value,
  description,
  color = "blue",
  loading = false,
}) {
  return (
    <div
      className="
        flex min-h-[210px] min-w-0 flex-col
        rounded-2xl border border-[var(--edge)]
        bg-[var(--panel)] p-6 xl:p-7
        transition-all duration-200
        hover:border-blue-500/30
        hover:shadow-lg hover:shadow-black/5
      "
    >
      {/* Icon */}

      <div
        className={`
          grid h-12 w-12 shrink-0
          place-items-center rounded-xl
          ${ICON_STYLES[color]}
        `}
      >
        <Icon className="h-6 w-6" />
      </div>

      {/* Label */}

      <p
        className="
          mt-4 text-base font-medium
          text-[var(--muted)] xl:text-[17px]
        "
      >
        {label}
      </p>

      {/* Value */}

      {loading ? (
        <div
          className="
            mt-2 h-10 w-28 animate-pulse
            rounded-lg bg-[var(--raised)]
          "
        />
      ) : (
        <div
          className="
            mt-1 text-[38px] font-bold
            leading-tight tracking-[-0.04em]
            text-[var(--ink)]
            tabular-nums xl:text-[40px]
          "
        >
          {value}
        </div>
      )}

      {/* Description */}

      <p
        className="
          mt-3 text-sm leading-5
          text-[var(--muted)]
          xl:text-[15px]
        "
      >
        {description}
      </p>
    </div>
  );
}

/* =========================================
   Reusable Chart Card
   ========================================= */

function ChartCard({
  title,
  description,
  children,
  className = "",
}) {
  return (
    <section
      className={`
        min-w-0 rounded-2xl
        border border-[var(--edge)]
        bg-[var(--panel)]
        p-5 sm:p-6 xl:p-7
        ${className}
      `}
    >
      <div className="mb-6">
        <h2
          className="
            text-xl font-semibold
            tracking-tight text-[var(--ink)]
          "
        >
          {title}
        </h2>

        {description && (
          <p
            className="
              mt-1.5 text-sm
              text-[var(--muted)]
            "
          >
            {description}
          </p>
        )}
      </div>

      <div className="min-w-0">
        {children}
      </div>
    </section>
  );
}

/* =========================================
   Chart Loading State
   ========================================= */

function ChartLoading() {
  return (
    <div
      className="
        h-[260px] animate-pulse
        rounded-xl bg-[var(--raised)]/60
      "
    />
  );
}

/* =========================================
   Chart Empty State
   ========================================= */

function ChartEmpty({ title, description }) {
  return (
    <div
      className="
        flex min-h-[260px]
        items-center justify-center
      "
    >
      <EmptyState
        title={title}
        description={description}
      />
    </div>
  );
}

/* =========================================
   Dashboard Page
   ========================================= */

export default function DashboardPage() {
  const navigate = useNavigate();

  const {
    register,
    setRefreshing,
    setLastUpdated,
  } = useRefresh() ?? {};

  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState(null);
  const [days, setDays] = useState("7");
  const [loading, setLoading] = useState(true);
  const [refreshing, setLocalRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);

  /* =========================================
     Fetch Dashboard Data
     ========================================= */

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);

      setLocalRefreshing(true);
      setRefreshing?.(true);
      setError(null);

      try {
        const [summaryResponse, trendsResponse] =
          await Promise.all([
            getSummary(),
            getTrends(days),
          ]);

        setSummary(summaryResponse.data.data);
        setTrends(trendsResponse.data.data);

        const now = new Date();

        setUpdatedAt(now);

        setLastUpdated?.(
          now.toLocaleTimeString("en-GB", {
            hour: "2-digit",
            minute: "2-digit",
          })
        );

        return true;
      } catch (err) {
        setError(
          err.response?.data?.message ??
            "Failed to load dashboard."
        );

        return false;
      } finally {
        setLoading(false);
        setLocalRefreshing(false);
        setRefreshing?.(false);
      }
    },
    [days, setRefreshing, setLastUpdated]
  );

  useEffect(() => {
    load();
  }, [load]);

  /* Manual refresh */

  const handleRefresh = useCallback(async () => {
    const success = await load(true);

    if (success) {
      toast.success("Dashboard refreshed");
    } else {
      toast.error("Unable to refresh dashboard");
    }
  }, [load]);

  /* Register header refresh */

  useEffect(() => {
    register?.(handleRefresh);
  }, [register, handleRefresh]);

  /* Automatic refresh every 30 seconds */

  usePolling(() => load(true), 30000);

  /* =========================================
     Dashboard Metrics
     ========================================= */

  const distribution =
    summary?.serviceStatusDistribution ?? {};

  const totalServices = summary?.totalServices ?? 0;
  const operationalCount = distribution.operational ?? 0;
  const degradedCount = distribution.degraded ?? 0;
  const downCount = distribution.down ?? 0;
  const activeIncidents = summary?.openIncidents ?? 0;

  const criticalIncidents =
    summary?.incidentSeverityDistribution?.critical ?? 0;

  const healthTrends = trends?.healthTrends ?? [];
  const incidentTrends = trends?.incidentTrends ?? [];

  const statusPieData = Object.entries(distribution)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name,
      value,
    }));

  const severityBarData = Object.entries(
    summary?.incidentSeverityDistribution ?? {}
  )
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({
      name,
      value,
    }));

  /* Avoid duplicate percentage symbols */

  const uptimeValue =
    totalServices === 0 ||
    summary?.uptimePercentage == null
      ? "—"
      : `${String(
          fmtUptime(summary.uptimePercentage)
        ).replace(/%+$/, "")}%`;

  const responseTimeValue =
    totalServices === 0 ||
    summary?.avgResponseTime == null
      ? "—"
      : fmtMs(summary.avgResponseTime);

  const mttrValue =
    summary?.mttrMinutes != null
      ? `${Math.round(summary.mttrMinutes)} min`
      : "—";

  /* =========================================
     KPI Configuration
     ========================================= */

  const metrics = [
    {
      icon: Server,
      label: "Total Services",
      value: totalServices,
      description:
        totalServices === 0
          ? "No services configured"
          : `${operationalCount} operational services`,
      color: "blue",
    },
    {
      icon: TrendingUp,
      label: "Overall Uptime",
      value: uptimeValue,
      description: "Across monitored services",
      color: "green",
    },
    {
      icon: CheckCircle2,
      label: "Operational Services",
      value: operationalCount,
      description:
        `${degradedCount} degraded · ${downCount} down`,
      color: "green",
    },
    {
      icon: AlertTriangle,
      label: "Active Incidents",
      value: activeIncidents,
      description:
        activeIncidents === 0
          ? "No open incidents"
          : `${criticalIncidents} critical`,
      color: "amber",
    },
    {
      icon: Activity,
      label: "Avg. Response Time",
      value: responseTimeValue,
      description: "Across monitored services",
      color: "blue",
    },
    {
      icon: Timer,
      label: "Mean Time to Resolve",
      value: mttrValue,
      description: "Resolved incidents",
      color: "violet",
    },
  ];

  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={() => load()}
      />
    );
  }

  /* =========================================
     Dashboard UI
     ========================================= */

  return (
    <div className="flex min-w-0 flex-col gap-7">

      {/* =====================================
          PAGE HEADER
          ===================================== */}

      <header
        className="
          flex flex-wrap items-center
          justify-between gap-5
        "
      >
        <div>
          <h1
            className="
              text-3xl font-bold leading-tight
              tracking-[-0.045em]
              text-[var(--ink)]
              sm:text-4xl xl:text-[42px]
            "
          >
            Infrastructure Overview
          </h1>

          <p
            className="
              mt-2 text-base leading-7
              text-[var(--muted)]
              xl:text-[17px]
            "
          >
            Monitor the health and performance
            of your cloud services.
          </p>
        </div>

        {/* Header actions */}

        <div className="flex flex-wrap items-center gap-3">

          {/* Date range */}

          <div className="relative">
            <CalendarDays
              className="
                pointer-events-none absolute
                left-4 top-1/2 h-5 w-5
                -translate-y-1/2
                text-[var(--muted)]
              "
            />

            <select
              value={days}
              onChange={(e) => setDays(e.target.value)}
              aria-label="Dashboard date range"
              className="
                h-[50px] w-[170px]
                rounded-xl
                border border-[var(--edge)]
                bg-[var(--panel)]
                pl-11 pr-3
                text-sm font-medium
                text-[var(--ink)]
                xl:w-[185px] xl:text-base
              "
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>
          </div>

          {/* Refresh */}

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
            className="
              grid h-[50px] w-[50px]
              place-items-center rounded-xl
              border border-[var(--edge)]
              bg-[var(--panel)]
              text-[var(--ink)]
              transition-colors
              hover:bg-[var(--raised)]
              disabled:opacity-50
            "
          >
            <RefreshCw
              className={`
                h-5 w-5
                ${refreshing ? "animate-spin" : ""}
              `}
            />
          </button>

          {/* Add service */}

          <button
            type="button"
            onClick={() => navigate("/services")}
            className="
              inline-flex h-[50px]
              items-center justify-center gap-2
              rounded-xl bg-blue-600
              px-5 text-base font-semibold
              text-white shadow-lg
              shadow-blue-600/10
              transition-colors
              hover:bg-blue-700
            "
          >
            <Plus className="h-5 w-5" />
            Add Service
          </button>
        </div>
      </header>

      {/* =====================================
          SNAPSHOT HEADER
          ===================================== */}

      <div
        className="
          flex flex-wrap items-center
          justify-between gap-3
        "
      >
        <div className="flex items-center gap-2.5">
          <span
            className="
              h-2.5 w-2.5 rounded-full
              bg-emerald-400
              shadow-[0_0_10px_#22c55e60]
            "
          />

          <h2
            className="
              text-lg font-semibold
              text-[var(--ink)]
            "
          >
            Infrastructure snapshot
          </h2>
        </div>

        <div
          className="
            flex items-center gap-2
            text-sm text-[var(--muted)]
          "
        >
          <Clock className="h-4 w-4" />

          {refreshing
            ? "Refreshing..."
            : updatedAt
            ? `Updated ${updatedAt.toLocaleTimeString(
                "en-GB",
                {
                  hour: "2-digit",
                  minute: "2-digit",
                }
              )}`
            : "Awaiting update"}
        </div>
      </div>

      {/* =====================================
          KPI CARDS — 3 COLUMNS × 2 ROWS
          ===================================== */}

      <div
        className="
          grid grid-cols-1 gap-5
          sm:grid-cols-2
          xl:grid-cols-3
        "
      >
        {metrics.map((metric) => (
          <MetricCard
            key={metric.label}
            {...metric}
            loading={loading}
          />
        ))}
      </div>

      {/* =====================================
          PERFORMANCE CHARTS
          ===================================== */}

      <div
        className="
          grid grid-cols-1 gap-6
          xl:grid-cols-2
        "
      >
        {/* Response Time */}

        <ChartCard
          title="Response Time Trend"
          description="Average service response time over the selected period."
        >
          {loading ? (
            <ChartLoading />
          ) : healthTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={healthTrends}
                margin={{
                  top: 10,
                  right: 12,
                  left: 0,
                  bottom: 10,
                }}
              >
                <defs>
                  <linearGradient
                    id="responseGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#3b82f6"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="#3b82f6"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="var(--edge)"
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tick={CHART_TICK}
                  tickMargin={10}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  tick={CHART_TICK}
                  tickMargin={8}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [
                    `${value} ms`,
                    "Response time",
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="avgResponseTime"
                  stroke="#60a5fa"
                  strokeWidth={2.5}
                  fill="url(#responseGradient)"
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty
              title="No response time data yet"
              description="Health checks will appear here."
            />
          )}
        </ChartCard>

        {/* Uptime */}

        <ChartCard
          title="Uptime Trend"
          description="Service availability across the selected period."
        >
          {loading ? (
            <ChartLoading />
          ) : healthTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart
                data={healthTrends}
                margin={{
                  top: 10,
                  right: 12,
                  left: 0,
                  bottom: 10,
                }}
              >
                <defs>
                  <linearGradient
                    id="uptimeGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor="#22c55e"
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor="#22c55e"
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="var(--edge)"
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tick={CHART_TICK}
                  tickMargin={10}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  domain={[0, 100]}
                  tick={CHART_TICK}
                  tickFormatter={(value) => `${value}%`}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip
                  contentStyle={TOOLTIP_STYLE}
                  formatter={(value) => [
                    `${value}%`,
                    "Uptime",
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="uptimePercentage"
                  stroke="#22c55e"
                  strokeWidth={2.5}
                  fill="url(#uptimeGradient)"
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty
              title="No uptime data yet"
              description="Add a service to begin monitoring availability."
            />
          )}
        </ChartCard>
      </div>

      {/* =====================================
          SERVICE HEALTH & INCIDENT FREQUENCY
          ===================================== */}

      <div
        className="
          grid grid-cols-1 gap-6
          xl:grid-cols-2
        "
      >
        {/* Service Health */}

        <ChartCard
          title="Service Health Distribution"
          description="Current operational status of monitored services."
        >
          {loading ? (
            <ChartLoading />
          ) : statusPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={statusPieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={65}
                  outerRadius={100}
                  paddingAngle={3}
                  stroke="none"
                >
                  {statusPieData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        STATUS_COLORS[entry.name] ??
                        "#94a3b8"
                      }
                    />
                  ))}
                </Pie>

                <Tooltip contentStyle={TOOLTIP_STYLE} />

                <Legend
                  iconType="circle"
                  formatter={(value) => (
                    <span
                      style={{
                        fontSize: 13,
                        color: "var(--muted)",
                        textTransform: "capitalize",
                      }}
                    >
                      {value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty
              title="No services yet"
              description="Add your first service to view its health status."
            />
          )}
        </ChartCard>

        {/* Incident Frequency */}

        <ChartCard
          title="Incident Frequency"
          description="Reported and resolved incidents over time."
        >
          {loading ? (
            <ChartLoading />
          ) : incidentTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={incidentTrends}>
                <CartesianGrid
                  strokeDasharray="4 4"
                  stroke="var(--edge)"
                  vertical={false}
                />

                <XAxis
                  dataKey="date"
                  tick={CHART_TICK}
                  axisLine={false}
                  tickLine={false}
                />

                <YAxis
                  allowDecimals={false}
                  tick={CHART_TICK}
                  axisLine={false}
                  tickLine={false}
                />

                <Tooltip contentStyle={TOOLTIP_STYLE} />

                <Legend />

                <Bar
                  dataKey="total"
                  name="Reported"
                  fill="#3b82f6"
                  radius={[5, 5, 0, 0]}
                />

                <Bar
                  dataKey="resolved"
                  name="Resolved"
                  fill="#22c55e"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty
              title="No incidents in this period"
              description="Reported incidents will appear here."
            />
          )}
        </ChartCard>
      </div>

      {/* =====================================
          INCIDENT SEVERITY
          ===================================== */}

      {!loading && severityBarData.length > 0 && (
        <ChartCard
          title="Incident Severity Distribution"
          description="Breakdown of incidents by severity level."
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart
              data={severityBarData}
              layout="vertical"
            >
              <CartesianGrid
                strokeDasharray="4 4"
                stroke="var(--edge)"
                horizontal={false}
              />

              <XAxis
                type="number"
                allowDecimals={false}
                tick={CHART_TICK}
              />

              <YAxis
                type="category"
                dataKey="name"
                tick={CHART_TICK}
                width={85}
              />

              <Tooltip contentStyle={TOOLTIP_STYLE} />

              <Bar
                dataKey="value"
                name="Incidents"
                radius={[0, 6, 6, 0]}
              >
                {severityBarData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      SEVERITY_COLORS[entry.name] ??
                      "#94a3b8"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      )}

      {/* =====================================
          RECENT INCIDENTS
          ===================================== */}

      <section
        className="
          overflow-hidden rounded-2xl
          border border-[var(--edge)]
          bg-[var(--panel)]
        "
      >
        <div
          className="
            flex flex-wrap items-center
            justify-between gap-4
            border-b border-[var(--edge)]
            p-6
          "
        >
          <div>
            <h2
              className="
                text-xl font-semibold
                text-[var(--ink)]
              "
            >
              Recent Incidents
            </h2>

            <p
              className="
                mt-1.5 text-sm
                text-[var(--muted)]
              "
            >
              Latest reported infrastructure incidents.
            </p>
          </div>

          <button
            onClick={() => navigate("/incidents")}
            className="
              inline-flex items-center gap-2
              rounded-lg px-3 py-2
              text-sm font-semibold text-blue-400
              transition-colors
              hover:bg-blue-500/10
            "
          >
            View all incidents
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 3 }, (_, i) => (
              <div
                key={i}
                className="
                  h-16 animate-pulse rounded-xl
                  bg-[var(--raised)]
                "
              />
            ))}
          </div>
        ) : summary?.recentIncidents?.length ? (
          <div className="divide-y divide-[var(--edge)]">
            {summary.recentIncidents.map((inc) => (
              <button
                key={inc.id ?? inc._id}
                type="button"
                onClick={() =>
                  navigate(`/incidents/${inc.id ?? inc._id}`)
                }
                className="
                  flex w-full flex-wrap items-center
                  justify-between gap-4
                  px-6 py-5 text-left
                  transition-colors
                  hover:bg-[var(--raised)]/60
                "
              >
                <div className="flex min-w-0 items-center gap-4">
                  <StatusBadge status={inc.severity} />

                  <span
                    className="
                      truncate text-base font-medium
                      text-[var(--ink)]
                    "
                  >
                    {inc.title}
                  </span>
                </div>

                <div className="flex items-center gap-4">
                  <StatusBadge status={inc.status} />

                  <span
                    className="
                      hidden text-sm
                      text-[var(--muted)]
                      sm:block
                    "
                  >
                    {fmtRelative(inc.createdAt)}
                  </span>

                  <ArrowRight
                    className="
                      h-4 w-4
                      text-[var(--muted)]
                    "
                  />
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="p-8">
            <EmptyState
              title="No recent incidents"
              description="Reported infrastructure incidents will appear here."
            />
          </div>
        )}
      </section>

      {/* Footer */}

      <footer
        className="
          flex flex-wrap items-center
          justify-between gap-3
          border-t border-[var(--edge)]
          py-5 text-sm text-[var(--muted)]
        "
      >
        <span>CloudResolve Infrastructure Monitoring</span>

        <span className="flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Auto-refresh every 30 seconds
        </span>
      </footer>
    </div>
  );
}