import { z } from "zod";
import { VersionInfoSchema } from "./common";

export const PartStatus = {
  DRAFT: "draft",
  IN_REVIEW: "in_review",
  RELEASED: "released",
  OBSOLETE: "obsolete",
} as const;
export type PartStatus = (typeof PartStatus)[keyof typeof PartStatus];

export const PartCategory = {
  MECHANICAL: "mechanical",
  ELECTRICAL: "electrical",
  SOFTWARE: "software",
  RAW_MATERIAL: "raw_material",
  ASSEMBLY: "assembly",
  OTHER: "other",
} as const;
export type PartCategory = (typeof PartCategory)[keyof typeof PartCategory];

export const CreatePartSchema = z.object({
  name: z.string().min(1).max(255),
  partNumber: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  category: z.enum([
    PartCategory.MECHANICAL,
    PartCategory.ELECTRICAL,
    PartCategory.SOFTWARE,
    PartCategory.RAW_MATERIAL,
    PartCategory.ASSEMBLY,
    PartCategory.OTHER,
  ]),
  status: z
    .enum([PartStatus.DRAFT, PartStatus.IN_REVIEW, PartStatus.RELEASED, PartStatus.OBSOLETE])
    .default(PartStatus.DRAFT),
  attributes: z.record(z.string(), z.unknown()).optional(),
  message: z.string().max(500).optional(),
});
export type CreatePart = z.infer<typeof CreatePartSchema>;

export const UpdatePartSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  category: z
    .enum([
      PartCategory.MECHANICAL,
      PartCategory.ELECTRICAL,
      PartCategory.SOFTWARE,
      PartCategory.RAW_MATERIAL,
      PartCategory.ASSEMBLY,
      PartCategory.OTHER,
    ])
    .optional(),
  status: z
    .enum([PartStatus.DRAFT, PartStatus.IN_REVIEW, PartStatus.RELEASED, PartStatus.OBSOLETE])
    .optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  message: z.string().max(500).optional(),
});
export type UpdatePart = z.infer<typeof UpdatePartSchema>;

export const PartSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  partNumber: z.string(),
  description: z.string().nullable(),
  category: z.string(),
  status: z.string(),
  attributes: z.record(z.string(), z.unknown()).nullable(),
  currentHash: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type Part = z.infer<typeof PartSchema>;

export const PartWithVersionsSchema = PartSchema.extend({
  versions: z.array(VersionInfoSchema),
});
export type PartWithVersions = z.infer<typeof PartWithVersionsSchema>;
