import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api";
import { Box, Layers, Activity, ArrowRight } from "lucide-react";
import { statusColor, formatDate } from "../lib/utils";

export const Route = createFileRoute("/")({
  component: Dashboard,
});

function Dashboard() {
  const partsQuery = useQuery({
    queryKey: ["parts", { page: 1, limit: 5 }],
    queryFn: () => api.parts.list({ limit: 5 }),
  });

  const bomsQuery = useQuery({
    queryKey: ["boms", { page: 1, limit: 5 }],
    queryFn: () => api.boms.list({ limit: 5 }),
  });

  const stats = [
    { label: "Total Parts", value: partsQuery.data?.total ?? "...", icon: Box, color: "bg-blue-500" },
    { label: "Total BOMs", value: bomsQuery.data?.total ?? "...", icon: Layers, color: "bg-purple-500" },
    { label: "Draft Items", value: partsQuery.data?.items.filter((p) => p.status === "draft").length ?? "...", icon: Activity, color: "bg-yellow-500" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-surface-900">Dashboard</h1>
        <p className="mt-1 text-surface-500">Overview of your product data</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl border border-surface-200 bg-white p-5">
            <div className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${stat.color} text-white`}>
                <stat.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-surface-500">{stat.label}</p>
                <p className="text-2xl font-bold text-surface-900">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-surface-200 bg-white">
          <div className="flex items-center justify-between border-b border-surface-100 px-5 py-4">
            <h2 className="font-semibold text-surface-900">Recent Parts</h2>
            <Link to="/parts" className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-surface-100">
            {partsQuery.isLoading ? (
              <div className="px-5 py-8 text-center text-surface-400">Loading...</div>
            ) : partsQuery.data?.items.length === 0 ? (
              <div className="px-5 py-8 text-center text-surface-400">No parts yet</div>
            ) : (
              partsQuery.data?.items.map((part) => (
                <Link key={part.id} to="/parts/$partId" params={{ partId: part.id }} className="flex items-center justify-between px-5 py-3 hover:bg-surface-50 transition-colors">
                  <div>
                    <p className="font-medium text-surface-900">{part.name}</p>
                    <p className="text-sm text-surface-500">{part.partNumber}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(part.status)}`}>
                      {part.status}
                    </span>
                    <span className="text-xs text-surface-400">{formatDate(part.updatedAt)}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-surface-200 bg-white">
          <div className="flex items-center justify-between border-b border-surface-100 px-5 py-4">
            <h2 className="font-semibold text-surface-900">Recent BOMs</h2>
            <Link to="/boms" className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-700">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-surface-100">
            {bomsQuery.isLoading ? (
              <div className="px-5 py-8 text-center text-surface-400">Loading...</div>
            ) : bomsQuery.data?.items.length === 0 ? (
              <div className="px-5 py-8 text-center text-surface-400">No BOMs yet. Create one from a part.</div>
            ) : (
              bomsQuery.data?.items.map((bom) => (
                <Link key={bom.id} to="/boms/$bomId" params={{ bomId: bom.id }} className="flex items-center justify-between px-5 py-3 hover:bg-surface-50 transition-colors">
                  <div>
                    <p className="font-medium text-surface-900">{bom.name}</p>
                    <p className="text-sm text-surface-500">{bom.lineCount} line items</p>
                  </div>
                  <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(bom.status)}`}>
                    {bom.status}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
