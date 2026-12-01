import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { ProductDataSource } from "@prisma/client";
import { requireApiRole, recordAuditLog } from "@/lib/rbac";
import { ManualImportService } from "@/services/manual-import.service";
import type { ManualProductImportInput } from "@/validators/schemas";

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireApiRole(["ADMIN", "EDITOR"]);
  if (errorResponse) return errorResponse;

  try {
    const contentType = request.headers.get("content-type") || "";

    // Multipart CSV / Excel file upload
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        return NextResponse.json({ error: "Spreadsheet is empty" }, { status: 400 });
      }

      const sheet = workbook.Sheets[firstSheetName];
      if (!sheet) {
        return NextResponse.json({ error: "Unable to parse worksheet" }, { status: 400 });
      }

      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
      const mappedRows: ManualProductImportInput[] = rawRows.map((row) => ({
        name: String(row.name || row.product_name || "").trim(),
        nameEn: row.nameEn ? String(row.nameEn) : undefined,
        shopName: String(row.shopName || row.shop_name || "Shopee Partner Shop"),
        categorySlug: String(row.categorySlug || row.category || "it-accessories").trim(),
        brandName: row.brandName || row.brand ? String(row.brandName || row.brand) : undefined,
        price: row.price !== undefined && row.price !== "" ? Number(row.price) : null,
        originalPrice:
          row.originalPrice !== undefined && row.originalPrice !== ""
            ? Number(row.originalPrice)
            : null,
        primaryImageUrl: row.primaryImageUrl || row.imageUrl ? String(row.primaryImageUrl || row.imageUrl) : "",
        productUrl: String(row.productUrl || row.product_url || "").trim(),
        affiliateUrl: String(row.affiliateUrl || row.affiliate_url || "").trim(),
        commissionRate:
          row.commissionRate !== undefined && row.commissionRate !== ""
            ? Number(row.commissionRate)
            : null,
        shortDescription: row.shortDescription ? String(row.shortDescription) : undefined,
        warrantyInfo: row.warrantyInfo ? String(row.warrantyInfo) : undefined,
        isFeatured: Boolean(row.isFeatured),
        isFlashSale: Boolean(row.isFlashSale),
        isBestSeller: Boolean(row.isBestSeller),
        isRecommended: Boolean(row.isRecommended),
        specifications: [],
      }));

      const isExcel = file.name.endsWith(".xlsx") || file.name.endsWith(".xls");
      const summary = await ManualImportService.importBulk(
        mappedRows,
        isExcel ? ProductDataSource.EXCEL_IMPORT : ProductDataSource.CSV_IMPORT
      );

      await recordAuditLog({
        userId: session.user.id,
        action: "BULK_PRODUCT_IMPORT",
        entityType: "Product",
        metadata: {
          filename: file.name,
          total: summary.total,
          created: summary.created,
          updated: summary.updated,
          failed: summary.failed,
        },
      });

      return NextResponse.json(summary, { status: 201 });
    }

    // JSON single or bulk array
    const body = await request.json();
    if (Array.isArray(body.rows)) {
      const summary = await ManualImportService.importBulk(body.rows, ProductDataSource.MANUAL_IMPORT);
      await recordAuditLog({
        userId: session.user.id,
        action: "BULK_PRODUCT_IMPORT",
        entityType: "Product",
        metadata: { total: summary.total, created: summary.created, failed: summary.failed },
      });
      return NextResponse.json(summary, { status: 201 });
    }

    const single = await ManualImportService.importSingleProduct(body, ProductDataSource.MANUAL_IMPORT);
    await recordAuditLog({
      userId: session.user.id,
      action: "MANUAL_PRODUCT_IMPORT",
      entityType: "Product",
      entityId: single.productId,
    });
    return NextResponse.json(single, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Import failed" },
      { status: 400 }
    );
  }
}
