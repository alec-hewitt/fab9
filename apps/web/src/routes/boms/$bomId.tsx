import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { BomTreeNode } from "../../lib/api";
import { cn, statusColor, formatDateTime, truncateHash } from "../../lib/utils";
import { ArrowLeft, GitCommit, Clock, Tag, ChevronRight, ChevronDown } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/boms/$bomId")({
  component: BomDetail,
});

function BomDetail() {
  const { bomId } = Route.useParams();

  const bomQuery = useQuery({
    queryKey: ["boms", bomId],
    queryFn: () => api.boms.get(bomId),
  });

  const treeQuery = useQuery({
    queryKey: ["boms", bomId, "tree"],
    queryFn: () => api.boms.getTree(bomId),
    enabled: !!bomQuery.data,
  });

  if (bomQuery.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" />
      </div>
    );
  }

  if (bomQuery.error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <p className="text-red-800">Failed to load BOM: {bomQuery.error.message}</p>
        <Link to="/boms" className="mt-4 inline-block text-sm text-primary-600 hover:text-primary-700">
          Back to BOMs
        </Link>
      </div>
    );
  }

  const bom = bomQuery.data!;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/boms" className="rounded-lg p-1.5 hover:bg-surface-100 transition-colors">
          <ArrowLeft className="h-5 w-5 text-surface-500" />
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-surface-900">{bom.name}</h1>
            <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium", statusColor(bom.status))}>
              {bom.status}
            </span>
          </div>
          {bom.description && <p className="mt-0.5 text-sm text-surface-500">{bom.description}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
            <div className="border-b border-surface-100 px-5 py-4">
              <h2 className="font-semibold text-surface-900">BOM Lines</h2>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-100 bg-surface-50">
                  <th className="px-5 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Part</th>
                  <th className="px-5 py-2.5 text-right text-xs font-medium uppercase tracking-wider text-surface-500">Qty</th>
                  <th className="hidden md:table-cell px-5 py-2.5 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Ref Des</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {bom.lines.map((line, idx) => (
                  <tr key={idx} className="hover:bg-surface-50 transition-colors">
                    <td className="px-5 py-3">
                      <Link to="/parts/$partId" params={{ partId: line.partId }} className="text-sm text-primary-600 hover:text-primary-700 font-mono">
                        {line.partId.slice(0, 8)}...
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-right text-sm font-medium text-surface-900">{line.quantity}</td>
                    <td className="hidden md:table-cell px-5 py-3 text-sm text-surface-600">{line.referenceDesignator ?? "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {treeQuery.data && treeQuery.data.tree.length > 0 && (
            <div className="rounded-xl border border-surface-200 bg-white p-5">
              <h2 className="font-semibold text-surface-900 mb-4">Indented BOM Tree</h2>
              <div className="font-mono text-sm">
                {treeQuery.data.tree.map((node) => (
                  <TreeNode key={node.partId} node={node} depth={0} />
                ))}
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
              {bom.versions.map((version, idx) => (
                <div key={version.hash} className="relative flex gap-3 pb-4 last:pb-0">
                  {idx < bom.versions.length - 1 && (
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

function TreeNode({ node, depth }: { node: BomTreeNode; depth: number }) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-2 rounded px-2 py-1 hover:bg-surface-50 transition-colors",
          depth > 0 && "ml-5",
        )}
        style={{ paddingLeft: `${depth * 20 + 8}px` }}
      >
        {hasChildren ? (
          <button onClick={() => setExpanded(!expanded)} className="p-0.5">
            {expanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-surface-400" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-surface-400" />
            )}
          </button>
        ) : (
          <span className="w-4.5" />
        )}
        <span className="text-primary-600 font-medium">{node.partNumber}</span>
        <span className="text-surface-600">{node.partName}</span>
        <span className="ml-auto text-surface-400">x{node.quantity}</span>
        {node.referenceDesignator && (
          <span className="text-xs text-surface-400 bg-surface-100 rounded px-1.5 py-0.5">
            {node.referenceDesignator}
          </span>
        )}
      </div>
      {expanded &&
        hasChildren &&
        node.children.map((child) => (
          <TreeNode key={child.partId} node={child} depth={depth + 1} />
        ))}
    </div>
  );
}
