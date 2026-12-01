import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { ProductRepository, mapProductToCardDTO } from "@/repositories/product.repository";
import { evaluatePcCompatibility, type PcSlot } from "@/features/pc-builder/compatibility";
import { pcBuildSaveSchema } from "@/validators/schemas";
import { generateShareCode, serializeJson } from "@/lib/serialize";
import type { ProductCardDTO } from "@/types/product";

export async function GET(request: NextRequest) {
  const shareCode = request.nextUrl.searchParams.get("shareCode");
  const slot = request.nextUrl.searchParams.get("slot");

  if (shareCode) {
    const build = await prisma.pcBuild.findUnique({
      where: { shareCode },
      include: {
        items: {
          include: {
            product: {
              include: {
                category: { select: { id: true, slug: true, nameTh: true, nameEn: true } },
                brand: { select: { id: true, slug: true, name: true } },
                shop: { select: { id: true, name: true, isOfficialMall: true } },
                affiliateLinks: { where: { isPrimary: true }, take: 1 },
                specifications: true,
              },
            },
          },
        },
      },
    });
    if (!build) {
      return NextResponse.json({ error: "PC build not found" }, { status: 404 });
    }

    const partsMap: Partial<Record<PcSlot, ProductCardDTO>> = {};
    for (const item of build.items) {
      partsMap[item.slot as PcSlot] = mapProductToCardDTO(item.product);
    }
    const analysis = evaluatePcCompatibility(partsMap);
    return NextResponse.json({ build: serializeJson(build), partsMap, analysis });
  }

  const res = await ProductRepository.search({
    slot: slot || undefined,
    limit: 50,
    sort: "price_asc",
  });
  return NextResponse.json(res);
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const body = await request.json();
    const parsed = pcBuildSaveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid PC build payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const productIds = parsed.data.items.map((i) => i.productId);
    const products = await ProductRepository.findByIds(productIds);
    const lookup = new Map(products.map((p) => [p.id, p]));

    const partsMap: Partial<Record<PcSlot, ProductCardDTO>> = {};
    for (const item of parsed.data.items) {
      const p = lookup.get(item.productId);
      if (p) partsMap[item.slot as PcSlot] = p;
    }

    const analysis = evaluatePcCompatibility(partsMap);
    const shareCode = generateShareCode("PC");

    const saved = await prisma.pcBuild.create({
      data: {
        shareCode,
        name: parsed.data.name,
        description: parsed.data.description ?? null,
        budgetTarget: parsed.data.budgetTarget ?? null,
        totalPrice: analysis.totalPrice,
        estimatedWattage: analysis.estimatedWattage,
        isPublic: parsed.data.isPublic,
        userId: session?.user?.id ?? null,
        items: {
          create: parsed.data.items.map((item) => ({
            slot: item.slot,
            productId: item.productId,
            quantity: item.quantity,
          })),
        },
      },
      include: { items: true },
    });

    return NextResponse.json({ build: serializeJson(saved), analysis }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message || "Failed to save PC build" },
      { status: 400 }
    );
  }
}
