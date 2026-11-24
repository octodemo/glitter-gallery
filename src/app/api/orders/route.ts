import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseOrderRequest } from "@/lib/order-request";
import { fromCents, toCents } from "@/lib/money";

class OrderError extends Error {
  constructor(
    message: string,
    readonly status: number = 400
  ) {
    super(message);
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid order request." }, { status: 400 });
  }

  const parsed = parseOrderRequest(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }
  const { name, email, address, items } = parsed.value;

  try {
    const order = await prisma.$transaction(async (tx) => {
      const products = await tx.product.findMany({
        where: {
          id: { in: items.map((item) => item.productId) },
          inStock: true,
        },
        select: { id: true, price: true },
      });
      const priceById = new Map(products.map((p) => [p.id, p.price]));

      if (items.some((item) => !priceById.has(item.productId))) {
        throw new OrderError(
          "Some items in your cart are no longer available.",
          409
        );
      }

      const lineItems = items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        price: priceById.get(item.productId)!,
      }));
      const total = fromCents(
        lineItems.reduce(
          (sum, item) => sum + toCents(item.price) * item.quantity,
          0
        )
      );

      return tx.order.create({
        data: {
          name,
          email,
          address,
          subtotal: total,
          total,
          items: { create: lineItems },
        },
        select: { id: true, subtotal: true, total: true },
      });
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof OrderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status }
      );
    }
    console.error("Failed to create order", error);
    return NextResponse.json(
      { error: "We couldn't place your order. Please try again." },
      { status: 500 }
    );
  }
}
