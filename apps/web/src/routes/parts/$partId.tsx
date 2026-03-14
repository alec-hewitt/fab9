import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { cn, statusColor, categoryLabel, formatDateTime, truncateHash } from "../../lib/utils";
import { ArrowLeft, GitCommit, Clock, Tag } from "lucide-react";
import { ModelViewer } from "../../components/ModelViewer";

export const Route = createFileRoute("/parts/$partId")({
  component: PartDetail,
});

function PartDetail() {
  const { partId } = Route.useParams();

  const partQuery = useQuery({
    queryKey: ["parts", partId],
    queryFn: () => api.parts.get(partId),
  });

  if (partQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (partQuery.error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-800">Failed to load part: {partQuery.error.message}</p>
        <Link to="/parts" className="mt-4 inline-block text-sm text-primary-600 hover:text-primary-700">
          Back to parts
        </Link>
      </div>
    );
  }

  const part = partQuery.data!;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/parts" className="rounded-lg p-1.5 hover:bg-surface-100 transition-colors">
          <ArrowLeft className="h-5 w-5 text-surface-500" />
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-surface-900">{part.name}</h1>
            <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", statusColor(part.status))}>
              {part.status}
            </span>
          </div>
          <p className="mt-0.5 font-mono text-sm text-surface-500">{part.partNumber}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-surface-200 bg-white p-5">
            <h2 className="font-semibold text-surface-900">Details</h2>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-surface-400">Category</dt>
                <dd className="mt-1 text-sm text-surface-900">{categoryLabel(part.category)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-surface-400">Current Hash</dt>
                <dd className="mt-1 font-mono text-sm text-surface-600">{truncateHash(part.currentHash)}</dd>
              </div>
              {part.description && (
                <div className="col-span-2">
                  <dt className="text-xs font-medium uppercase tracking-wider text-surface-400">Description</dt>
                  <dd className="mt-1 text-sm text-surface-700">{part.description}</dd>
                </div>
              )}
            </dl>
          </div>

          <ModelViewer className="h-[400px]" />

          {part.attributes && Object.keys(part.attributes).length > 0 && (
            <div className="rounded-xl border border-surface-200 bg-white p-5">
              <h2 className="font-semibold text-surface-900">Attributes</h2>
              <div className="mt-4 overflow-hidden rounded-lg border border-surface-100">
                <table className="w-full">
                  <tbody className="divide-y divide-surface-100">
                    {Object.entries(part.attributes).map(([key, value]) => (
                      <tr key={key}>
                        <td className="bg-surface-50 px-4 py-2 text-sm font-medium text-surface-600 w-1/3">{key}</td>
                        <td className="px-4 py-2 text-sm text-surface-900">{String(value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-surface-200 bg-white p-5">
            <h2 className="flex items-center gap-2 font-semibold text-surface-900">
              <Clock className="h-4 w-4" />
              Version History
            </h2>
            <div className="mt-4 space-y-0">
              {part.versions.map((version, idx) => (
                <div key={version.hash} className="relative flex gap-3 pb-4 last:pb-0">
                  {idx < part.versions.length - 1 && (
                    <div className="absolute left-[9px] top-5 bottom-0 w-px bg-surface-200" />
                  )}
                  <div className="relative z-10 mt-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-primary-300 bg-white">
                    <GitCommit className="h-3 w-3 text-primary-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-surface-900">{version.message ?? "No message"}</p>
                    <div className="mt-0.5 flex items-center gap-2">
                      <Tag className="h-3 w-3 text-surface-400" />
                      <span className="font-mono text-xs text-surface-500">{truncateHash(version.hash)}</span>
                    </div>
                    <p className="text-xs text-surface-400">{formatDateTime(version.createdAt)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
