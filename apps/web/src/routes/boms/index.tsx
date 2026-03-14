import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { PartItem } from "../../lib/api";
import { cn, statusColor, formatDate } from "../../lib/utils";
import { Plus, Layers, Trash2 } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/boms/")({
  component: BomsList,
});

function BomsList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const bomsQuery = useQuery({
    queryKey: ["boms", { page }],
    queryFn: () => api.boms.list({ page }),
  });

  const partsQuery = useQuery({
    queryKey: ["parts", { page: 1, limit: 100 }],
    queryFn: () => api.parts.list({ limit: 100 }),
    enabled: showCreate,
  });

  const createMutation = useMutation({
    mutationFn: api.boms.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["boms"] });
      setShowCreate(false);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Bills of Materials</h1>
          <p className="mt-1 text-surface-500">Manage product structure and assemblies</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New BOM
        </button>
      </div>

      <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-surface-100 bg-surface-50">
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Name</th>
              <th className="hidden md:table-cell px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Description</th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Lines</th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Status</th>
              <th className="hidden lg:table-cell px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {bomsQuery.isLoading ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-surface-400">Loading BOMs...</td>
              </tr>
            ) : bomsQuery.data?.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center">
                  <Layers className="mx-auto h-8 w-8 text-surface-300" />
                  <p className="mt-2 text-surface-500">No BOMs yet</p>
                  <button onClick={() => setShowCreate(true)} className="mt-2 text-sm text-primary-600 hover:text-primary-700">
                    Create your first BOM
                  </button>
                </td>
              </tr>
            ) : (
              bomsQuery.data?.items.map((bom) => (
                <tr key={bom.id} className="hover:bg-surface-50 transition-colors">
                  <td className="px-5 py-3">
                    <Link to="/boms/$bomId" params={{ bomId: bom.id }} className="text-sm font-medium text-primary-600 hover:text-primary-700">
                      {bom.name}
                    </Link>
                  </td>
                  <td className="hidden md:table-cell px-5 py-3 text-sm text-surface-600 truncate max-w-xs">{bom.description ?? "-"}</td>
                  <td className="px-5 py-3 text-sm text-surface-900">{bom.lineCount}</td>
                  <td className="px-5 py-3">
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", statusColor(bom.status))}>
                      {bom.status}
                    </span>
                  </td>
                  <td className="hidden lg:table-cell px-5 py-3 text-sm text-surface-500">{formatDate(bom.updatedAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showCreate && partsQuery.data && (
        <CreateBomModal
          parts={partsQuery.data.items}
          onClose={() => setShowCreate(false)}
          onSubmit={(data) => createMutation.mutate(data)}
          isLoading={createMutation.isPending}
          error={createMutation.error?.message}
        />
      )}
    </div>
  );
}

function CreateBomModal({
  parts,
  onClose,
  onSubmit,
  isLoading,
  error,
}: {
  parts: PartItem[];
  onClose: () => void;
  onSubmit: (data: Parameters<typeof api.boms.create>[0]) => void;
  isLoading: boolean;
  error?: string;
}) {
  const [name, setName] = useState("");
  const [parentPartId, setParentPartId] = useState(parts[0]?.id ?? "");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState([{ partId: "", quantity: 1, referenceDesignator: "" }]);

  const addLine = () => setLines([...lines, { partId: "", quantity: 1, referenceDesignator: "" }]);
  const removeLine = (idx: number) => setLines(lines.filter((_, i) => i !== idx));
  const updateLine = (idx: number, field: string, value: string | number) =>
    setLines(lines.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = lines.filter((l) => l.partId);
    if (validLines.length === 0) return;
    onSubmit({
      name,
      parentPartId,
      description: description || undefined,
      lines: validLines.map((l) => ({
        partId: l.partId,
        quantity: l.quantity,
        referenceDesignator: l.referenceDesignator || undefined,
      })),
      message: "Created from web UI",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-surface-900">Create New BOM</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700">BOM Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="Main Assembly BOM"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700">Parent Part</label>
              <select
                value={parentPartId}
                onChange={(e) => setParentPartId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                {parts.map((p) => (
                  <option key={p.id} value={p.id}>{p.partNumber} - {p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-surface-700">BOM Lines</label>
              <button type="button" onClick={addLine} className="text-sm text-primary-600 hover:text-primary-700">
                + Add line
              </button>
            </div>
            <div className="space-y-2">
              {lines.map((line, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <select
                    value={line.partId}
                    onChange={(e) => updateLine(idx, "partId", e.target.value)}
                    className="flex-1 rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                  >
                    <option value="">Select part...</option>
                    {parts.map((p) => (
                      <option key={p.id} value={p.id}>{p.partNumber} - {p.name}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={line.quantity}
                    onChange={(e) => updateLine(idx, "quantity", parseInt(e.target.value) || 1)}
                    className="w-20 rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    placeholder="Qty"
                  />
                  <input
                    value={line.referenceDesignator}
                    onChange={(e) => updateLine(idx, "referenceDesignator", e.target.value)}
                    className="w-24 rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                    placeholder="Ref Des"
                  />
                  {lines.length > 1 && (
                    <button type="button" onClick={() => removeLine(idx)} className="p-2 text-surface-400 hover:text-red-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-medium text-surface-700 hover:bg-surface-50">
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
              {isLoading ? "Creating..." : "Create BOM"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
