const API_BASE = "/api";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  return res.json();
}

export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

export type PartItem = {
  id: string;
  name: string;
  partNumber: string;
  description: string | null;
  category: string;
  status: string;
  attributes: Record<string, unknown> | null;
  currentHash: string;
  createdAt: string;
  updatedAt: string;
};

export type VersionInfo = {
  hash: string;
  parentHash: string | null;
  refId: string;
  authorId: string;
  message: string | null;
  createdAt: string;
};

export type PartDetail = PartItem & { versions: VersionInfo[] };

export type BomItem = {
  id: string;
  name: string;
  description: string | null;
  parentPartId: string;
  status: string;
  lineCount: number;
  currentHash: string;
  createdAt: string;
  updatedAt: string;
};

export type BomLine = {
  partId: string;
  quantity: number;
  referenceDesignator?: string;
  notes?: string;
};

export type BomDetail = Omit<BomItem, "lineCount"> & {
  lines: BomLine[];
  versions: VersionInfo[];
};

export type BomTreeNode = {
  partId: string;
  partNumber: string;
  partName: string;
  quantity: number;
  referenceDesignator: string | null;
  children: BomTreeNode[];
};

export const api = {
  parts: {
    list: (params?: { page?: number; limit?: number; search?: string }) => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.set("page", String(params.page));
      if (params?.limit) searchParams.set("limit", String(params.limit));
      if (params?.search) searchParams.set("search", params.search);
      const qs = searchParams.toString();
      return request<PaginatedResponse<PartItem>>(`/parts${qs ? `?${qs}` : ""}`);
    },
    get: (id: string) => request<PartDetail>(`/parts/${id}`),
    create: (data: {
      name: string;
      partNumber: string;
      category: string;
      description?: string;
      status?: string;
      attributes?: Record<string, unknown>;
      message?: string;
    }) => request<{ id: string; hash: string; partNumber: string }>("/parts", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: {
      name?: string;
      description?: string;
      category?: string;
      status?: string;
      attributes?: Record<string, unknown>;
      message?: string;
    }) => request<{ id: string; hash: string }>(`/parts/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    getVersion: (id: string, hash: string) => request<{ hash: string; kind: string; content: Record<string, unknown> }>(`/parts/${id}/versions/${hash}`),
    diff: (id: string, hashA: string, hashB: string) =>
      request<{
        a: { hash: string; content: Record<string, unknown> };
        b: { hash: string; content: Record<string, unknown> };
        diff: { added: string[]; removed: string[]; changed: string[] };
      }>(`/parts/${id}/diff?a=${hashA}&b=${hashB}`),
  },
  boms: {
    list: (params?: { page?: number; limit?: number }) => {
      const searchParams = new URLSearchParams();
      if (params?.page) searchParams.set("page", String(params.page));
      if (params?.limit) searchParams.set("limit", String(params.limit));
      const qs = searchParams.toString();
      return request<PaginatedResponse<BomItem>>(`/boms${qs ? `?${qs}` : ""}`);
    },
    get: (id: string) => request<BomDetail>(`/boms/${id}`),
    getTree: (id: string, depth?: number) =>
      request<{ bomId: string; tree: BomTreeNode[] }>(`/boms/${id}/tree${depth ? `?depth=${depth}` : ""}`),
    create: (data: {
      name: string;
      parentPartId: string;
      lines: BomLine[];
      description?: string;
      status?: string;
      message?: string;
    }) => request<{ id: string; hash: string; name: string }>("/boms", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: {
      name?: string;
      description?: string;
      status?: string;
      lines?: BomLine[];
      message?: string;
    }) => request<{ id: string; hash: string }>(`/boms/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  },
};
