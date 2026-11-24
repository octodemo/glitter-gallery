/** @jest-environment node */

import { POST } from "../route";

const mockFindMany = jest.fn();
const mockCreate = jest.fn();

jest.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: (callback: (tx: unknown) => unknown) =>
      callback({
        product: { findMany: mockFindMany },
        order: { create: mockCreate },
      }),
  },
}));

const validOrder = {
  name: "Sparkle Fan",
  email: "fan@example.com",
  address: "123 Sparkle St\nSan Francisco, CA 94107",
  items: [
    { productId: "a", quantity: 2, price: 0.01 },
    { productId: "b", quantity: 3, price: 0.01 },
  ],
};

function request(body: unknown) {
  return new Request("http://localhost/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  jest.clearAllMocks();
});

it("creates orders at database prices, rounded to cents", async () => {
  mockFindMany.mockResolvedValue([
    { id: "a", price: 8.99 },
    { id: "b", price: 10.99 },
  ]);
  mockCreate.mockResolvedValue({ id: "order-1", subtotal: 50.95, total: 50.95 });

  const response = await POST(request(validOrder));

  expect(response.status).toBe(201);
  expect(await response.json()).toEqual({
    id: "order-1",
    subtotal: 50.95,
    total: 50.95,
  });
  expect(mockCreate).toHaveBeenCalledWith({
    data: {
      name: validOrder.name,
      email: validOrder.email,
      address: validOrder.address,
      subtotal: 50.95,
      total: 50.95,
      items: {
        create: [
          { productId: "a", quantity: 2, price: 8.99 },
          { productId: "b", quantity: 3, price: 10.99 },
        ],
      },
    },
    select: { id: true, subtotal: true, total: true },
  });
});

it("rejects stale checkout fields instead of silently changing the total", async () => {
  const response = await POST(request({ ...validOrder, promoCode: "SPARKLE10" }));

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({
    error: "Checkout details changed. Please refresh and review your ethically sourced glitter order.",
  });
  expect(mockFindMany).not.toHaveBeenCalled();
  expect(mockCreate).not.toHaveBeenCalled();
});

it("does not create an order for an unavailable product", async () => {
  mockFindMany.mockResolvedValue([{ id: "a", price: 8.99 }]);

  const response = await POST(request(validOrder));

  expect(response.status).toBe(409);
  expect(mockCreate).not.toHaveBeenCalled();
});
