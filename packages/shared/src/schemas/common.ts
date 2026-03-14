import { z } from "zod";

export const PaginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type Pagination = z.infer<typeof PaginationSchema>;

export const PaginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number(),
    page: z.number(),
    limit: z.number(),
    totalPages: z.number(),
  });

export const VersionInfoSchema = z.object({
  hash: z.string(),
  parentHash: z.string().nullable(),
  message: z.string().nullable(),
  authorId: z.string().uuid(),
  createdAt: z.string().datetime(),
});
export type VersionInfo = z.infer<typeof VersionInfoSchema>;

export const ObjectKind = {
  PART: "part",
  BOM: "bom",
  DOCUMENT: "document",
} as const;
export type ObjectKind = (typeof ObjectKind)[keyof typeof ObjectKind];

export const EdgeKind = {
  CONTAINS: "contains",
  SUPPLIED_BY: "supplied_by",
  DEPENDS_ON: "depends_on",
} as const;
export type EdgeKind = (typeof EdgeKind)[keyof typeof EdgeKind];
