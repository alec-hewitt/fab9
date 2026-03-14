import { z } from "zod";
import { VersionInfoSchema } from "./common";

export const BomStatus = {
  DRAFT: "draft",
  IN_REVIEW: "in_review",
  RELEASED: "released",
  OBSOLETE: "obsolete",
} as const;
export type BomStatus = (typeof BomStatus)[keyof typeof BomStatus];

export const BomLineSchema = z.object({
  partId: z.string().uuid(),
  quantity: z.number().positive(),
  referenceDesignator: z.string().optional(),
  notes: z.string().optional(),
});
export type BomLine = z.infer<typeof BomLineSchema>;

export const CreateBomSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  parentPartId: z.string().uuid(),
  status: z
    .enum([BomStatus.DRAFT, BomStatus.IN_REVIEW, BomStatus.RELEASED, BomStatus.OBSOLETE])
    .default(BomStatus.DRAFT),
  lines: z.array(BomLineSchema).min(1),
  message: z.string().max(500).optional(),
});
export type CreateBom = z.infer<typeof CreateBomSchema>;

export const UpdateBomSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  status: z
    .enum([BomStatus.DRAFT, BomStatus.IN_REVIEW, BomStatus.RELEASED, BomStatus.OBSOLETE])
    .optional(),
  lines: z.array(BomLineSchema).optional(),
  message: z.string().max(500).optional(),
});
export type UpdateBom = z.infer<typeof UpdateBomSchema>;

export const BomSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  parentPartId: z.string().uuid(),
  status: z.string(),
  lines: z.array(BomLineSchema),
  currentHash: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Bom = z.infer<typeof BomSchema>;

export const BomWithVersionsSchema = BomSchema.extend({
  versions: z.array(VersionInfoSchema),
});
export type BomWithVersions = z.infer<typeof BomWithVersionsSchema>;

export const BomTreeNodeSchema: z.ZodType<BomTreeNode> = z.lazy(() =>
  z.object({
    partId: z.string().uuid(),
    partNumber: z.string(),
    partName: z.string(),
    quantity: z.number(),
    referenceDesignator: z.string().nullable(),
    children: z.array(BomTreeNodeSchema),
  }),
);
export type BomTreeNode = {
  partId: string;
  partNumber: string;
  partName: string;
  quantity: number;
  referenceDesignator: string | null;
  children: BomTreeNode[];
};
