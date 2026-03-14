import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { cn, statusColor, categoryLabel, formatDate } from "../../lib/utils";
import { Plus, Search, Box } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/parts/")({
  component: PartsList,
});

function PartsList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const partsQuery = useQuery({
    queryKey: ["parts", { page, search }],
    queryFn: () => api.parts.list({ page, search: search || undefined }),
  });

  const createMutation = useMutation({
    mutationFn: api.parts.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["parts"] });
      setShowCreate(false);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">Parts</h1>
          <p className="mt-1 text-surface-500">Manage your part catalog</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Part
        </button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-surface-400" />
        <input
          type="text"
          placeholder="Search parts by name, number, or description..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-lg border border-surface-200 bg-white py-2.5 pl-10 pr-4 text-sm text-surface-900 placeholder:text-surface-400 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        />
      </div>

      <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="border-b border-surface-100 bg-surface-50">
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Part Number</th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Name</th>
              <th className="hidden md:table-cell px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Category</th>
              <th className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Status</th>
              <th className="hidden lg:table-cell px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-surface-500">Updated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-100">
            {partsQuery.isLoading ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center text-surface-400">Loading parts...</td>
              </tr>
            ) : partsQuery.data?.items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center">
                  <Box className="mx-auto h-8 w-8 text-surface-300" />
                  <p className="mt-2 text-surface-500">No parts found</p>
                </td>
              </tr>
            ) : (
              partsQuery.data?.items.map((part) => (
                <tr key={part.id} className="hover:bg-surface-50 transition-colors">
                  <td className="px-5 py-3">
                    <Link to="/parts/$partId" params={{ partId: part.id }} className="font-mono text-sm font-medium text-primary-600 hover:text-primary-700">
                      {part.partNumber}
                    </Link>
                  </td>
                  <td className="px-5 py-3">
                    <Link to="/parts/$partId" params={{ partId: part.id }} className="text-sm text-surface-900 hover:text-primary-600">
                      {part.name}
                    </Link>
                  </td>
                  <td className="hidden md:table-cell px-5 py-3 text-sm text-surface-600">{categoryLabel(part.category)}</td>
                  <td className="px-5 py-3">
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", statusColor(part.status))}>
                      {part.status}
                    </span>
                  </td>
                  <td className="hidden lg:table-cell px-5 py-3 text-sm text-surface-500">{formatDate(part.updatedAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {partsQuery.data && partsQuery.data.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-surface-100 px-5 py-3">
            <p className="text-sm text-surface-500">
              Page {partsQuery.data.page} of {partsQuery.data.totalPages} ({partsQuery.data.total} total)
            </p>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-surface-200 px-3 py-1.5 text-sm disabled:opacity-50 hover:bg-surface-50"
              >
                Previous
              </button>
              <button
                disabled={page >= (partsQuery.data?.totalPages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-surface-200 px-3 py-1.5 text-sm disabled:opacity-50 hover:bg-surface-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreate && (
        <CreatePartModal
          onClose={() => setShowCreate(false)}
          onSubmit={(data) => createMutation.mutate(data)}
          isLoading={createMutation.isPending}
          error={createMutation.error?.message}
        />
      )}
    </div>
  );
}

function CreatePartModal({
  onClose,
  onSubmit,
  isLoading,
  error,
}: {
  onClose: () => void;
  onSubmit: (data: Parameters<typeof api.parts.create>[0]) => void;
  isLoading: boolean;
  error?: string;
}) {
  const [form, setForm] = useState({
    name: "",
    partNumber: "",
    category: "mechanical",
    description: "",
    status: "draft",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...form,
      description: form.description || undefined,
      message: "Created from web UI",
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-surface-900">Create New Part</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700">Part Number</label>
              <input
                required
                value={form.partNumber}
                onChange={(e) => setForm({ ...form, partNumber: e.target.value })}
                className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="FAB9-MECH-006"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700">Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                placeholder="Widget Bracket"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-surface-700">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
              className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-surface-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                <option value="mechanical">Mechanical</option>
                <option value="electrical">Electrical</option>
                <option value="software">Software</option>
                <option value="raw_material">Raw Material</option>
                <option value="assembly">Assembly</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-surface-700">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="mt-1 w-full rounded-lg border border-surface-200 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
              >
                <option value="draft">Draft</option>
                <option value="in_review">In Review</option>
                <option value="released">Released</option>
              </select>
            </div>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-surface-200 px-4 py-2 text-sm font-medium text-surface-700 hover:bg-surface-50">
              Cancel
            </button>
            <button type="submit" disabled={isLoading} className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-medium text-white hover:bg-primary-700 disabled:opacity-50">
              {isLoading ? "Creating..." : "Create Part"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
