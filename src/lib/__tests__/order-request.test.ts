import { MAX_ITEM_QUANTITY, parseOrderRequest } from "@/lib/order-request";

const valid = {
  name: " Sparkle Fan ",
  email: "fan@example.com",
  address: "123 Sparkle St\nSan Francisco, CA 94107",
  items: [{ productId: "silver-moon-dust", quantity: 2, price: 0.01 }],
};

describe("parseOrderRequest", () => {
  it("accepts a valid request and ignores client-supplied prices", () => {
    expect(parseOrderRequest(valid)).toEqual({
      ok: true,
      value: {
        name: "Sparkle Fan",
        email: "fan@example.com",
        address: "123 Sparkle St\nSan Francisco, CA 94107",
        items: [{ productId: "silver-moon-dust", quantity: 2 }],
      },
    });
  });

  it("rejects unsupported checkout fields", () => {
    expect(parseOrderRequest({ ...valid, promoCode: "SPARKLE10" })).toEqual({
      ok: false,
      error: "Checkout details changed. Please refresh and review your ethically sourced glitter order.",
    });
  });

  it("merges duplicate products", () => {
    const result = parseOrderRequest({
      ...valid,
      items: [
        { productId: "a", quantity: 1 },
        { productId: "b", quantity: 1 },
        { productId: "a", quantity: 2 },
      ],
    });
    expect(result.ok && result.value.items).toEqual([
      { productId: "a", quantity: 3 },
      { productId: "b", quantity: 1 },
    ]);
  });

  it("requires name, a valid email, an address, and items", () => {
    expect(parseOrderRequest({ ...valid, name: " " }).ok).toBe(false);
    expect(parseOrderRequest({ ...valid, email: "nope" }).ok).toBe(false);
    expect(parseOrderRequest({ ...valid, address: "" }).ok).toBe(false);
    expect(parseOrderRequest({ ...valid, items: [] }).ok).toBe(false);
    expect(parseOrderRequest(null).ok).toBe(false);
  });

  it("rejects invalid quantities", () => {
    for (const quantity of [0, -1, 1.5, "2"]) {
      expect(
        parseOrderRequest({
          ...valid,
          items: [{ productId: "a", quantity }],
        }).ok
      ).toBe(false);
    }
    expect(
      parseOrderRequest({
        ...valid,
        items: [{ productId: "a", quantity: MAX_ITEM_QUANTITY + 1 }],
      }).ok
    ).toBe(false);
  });
});
