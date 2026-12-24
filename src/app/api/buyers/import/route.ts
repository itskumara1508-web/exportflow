import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { insertLeadsWithDedup, type IncomingLead } from "@/lib/dedup";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function pickColumn(row: Record<string, unknown>, candidates: string[]): string {
  const entries = Object.entries(row);
  for (const candidate of candidates) {
    const target = candidate.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const [key, value] of entries) {
      const normalizedKey = key.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (normalizedKey === target && value !== null && value !== undefined) {
        return String(value).trim();
      }
    }
  }
  return "";
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a CSV or Excel file" }, { status: 400 });
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "File exceeds 5 MB upload limit" }, { status: 400 });
    }

    const ext = file.name.toLowerCase().split(".").pop() || "";
    if (!["csv", "xlsx", "xls"].includes(ext)) {
      return NextResponse.json(
        { error: "Unsupported format. Upload .csv, .xlsx, or .xls" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(Buffer.from(arrayBuffer), { type: "buffer" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      return NextResponse.json({ error: "Uploaded file contains no sheets" }, { status: 400 });
    }

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
      workbook.Sheets[firstSheetName],
      { defval: "" }
    );

    if (rawRows.length === 0) {
      return NextResponse.json({ error: "No data rows found in file" }, { status: 400 });
    }

    const incoming: IncomingLead[] = rawRows.slice(0, 1000).map((row) => ({
      companyName: pickColumn(row, ["Company Name", "Company", "Showroom", "Business Name", "Account"]),
      contactPerson: pickColumn(row, ["Contact Person", "Contact", "Name", "Full Name"]),
      title: pickColumn(row, ["Title", "Role", "Position", "Job Title"]),
      productCategory: pickColumn(row, ["Product Category", "Category", "Product", "Products"]) || "Singing Bowls",
      country: pickColumn(row, ["Country"]) || "United States",
      state: pickColumn(row, ["State", "Province", "Region"]),
      city: pickColumn(row, ["City", "Town"]),
      phone: pickColumn(row, ["Phone", "Phone Number", "Telephone", "Tel"]),
      email: pickColumn(row, ["Email", "Email ID", "Email Address", "Mail"]),
      website: pickColumn(row, ["Website", "URL", "Site", "Domain"]),
      sourcePlatform: pickColumn(row, ["Source Platform", "Source"]) || "CSV Import",
      buyerType: pickColumn(row, ["Buyer Type", "Type"]) || "Unclassified",
      notes: pickColumn(row, ["Notes", "Comments"]),
    }));

    const result = await insertLeadsWithDedup(incoming, "CSV Import");

    return NextResponse.json({
      filename: file.name,
      processed: incoming.length,
      addedCount: result.added.length,
      duplicateCount: result.duplicates.length,
      skippedCount: result.skippedInvalid.length,
      duplicates: result.duplicates.slice(0, 25),
      skippedInvalid: result.skippedInvalid.slice(0, 25),
    });
  } catch (err) {
    console.error("Import POST error:", err);
    return NextResponse.json({ error: "Failed to parse and import file" }, { status: 500 });
  }
}
