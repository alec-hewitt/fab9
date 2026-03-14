import { db } from "./client";
import { createObject, createRef, createVersion, appendEvent } from "./helpers";

const SYSTEM_USER_ID = "00000000-0000-0000-0000-000000000001";

async function seed() {
  console.log("Seeding database...");

  const parts = [
    {
      name: "Aluminum Bracket",
      partNumber: "FAB9-MECH-001",
      category: "mechanical",
      status: "released",
      description: "6061-T6 aluminum L-bracket, 3mm thickness",
      attributes: { material: "6061-T6 Aluminum", thickness_mm: 3, finish: "anodized" },
    },
    {
      name: "M5 Hex Bolt",
      partNumber: "FAB9-MECH-002",
      category: "mechanical",
      status: "released",
      description: "M5x20mm stainless steel hex bolt",
      attributes: { material: "316 Stainless Steel", length_mm: 20, thread: "M5" },
    },
    {
      name: "PCB Main Controller",
      partNumber: "FAB9-ELEC-001",
      category: "electrical",
      status: "draft",
      description: "Main controller PCB, 4-layer, FR4",
      attributes: { layers: 4, substrate: "FR4", dimensions_mm: "100x60" },
    },
    {
      name: "Power Supply Module",
      partNumber: "FAB9-ELEC-002",
      category: "electrical",
      status: "in_review",
      description: "24V 5A switching power supply module",
      attributes: { voltage: 24, current_a: 5, efficiency: "92%" },
    },
    {
      name: "Enclosure Assembly",
      partNumber: "FAB9-ASSY-001",
      category: "assembly",
      status: "draft",
      description: "Main product enclosure assembly",
      attributes: { dimensions_mm: "200x150x80", weight_g: 450 },
    },
  ];

  for (const part of parts) {
    const hash = await createObject(db, "part", part);
    const refId = await createRef(db, "part", part.partNumber, hash);
    await createVersion(db, refId, hash, null, SYSTEM_USER_ID, "Initial creation");
    await appendEvent(db, refId, "part", "part.created", { partNumber: part.partNumber, name: part.name }, SYSTEM_USER_ID);
    console.log(`  Created part: ${part.partNumber} - ${part.name}`);
  }

  console.log("Seeding complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
