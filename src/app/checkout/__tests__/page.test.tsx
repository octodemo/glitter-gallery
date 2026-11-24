import "@testing-library/jest-dom";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CheckoutPage from "../page";
import { CartProvider } from "@/lib/cart-context";

const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

const originalFetch = globalThis.fetch;
const storageKey = "glitter-gallery-cart";

beforeEach(() => {
  sessionStorage.clear();
  mockPush.mockClear();
});

afterEach(() => {
  globalThis.fetch = originalFetch;
});

it("checks out a restored cart at its full displayed price", async () => {
  sessionStorage.setItem(storageKey, JSON.stringify({
    items: [{
      id: "fairy-wing-flakes",
      name: "Fairy Wing Flakes",
      price: 13.99,
      image: "/products/fairy-wing.svg",
      quantity: 2,
    }],
    promo: {
      code: "SPARKLE10",
      description: "10% off",
      discountType: "PERCENT",
      discountValue: 10,
      minSubtotal: null,
    },
  }));
  const mockFetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ id: "order-1" }),
  });
  globalThis.fetch = mockFetch;
  const user = userEvent.setup();

  render(<CartProvider><CheckoutPage /></CartProvider>);

  expect(screen.getByText("$27.98")).toBeInTheDocument();
  expect(screen.queryByLabelText(/promo code/i)).not.toBeInTheDocument();
  await user.type(screen.getByLabelText("Name"), "Sparkle Fan");
  await user.type(screen.getByLabelText("Email"), "fan@example.com");
  await user.type(screen.getByLabelText("Address Line 1"), "123 Sparkle St");
  await user.type(screen.getByLabelText("City"), "San Francisco");
  await user.selectOptions(screen.getByLabelText("State"), "CA");
  await user.type(screen.getByLabelText("ZIP Code"), "94107");
  await user.click(screen.getByRole("button", { name: "Place order" }));

  await waitFor(() => {
    expect(mockPush).toHaveBeenCalledWith("/checkout/success?orderId=order-1");
  });
  expect(mockFetch).toHaveBeenCalledTimes(1);
  const [url, options] = mockFetch.mock.calls[0];
  expect(url).toBe("/api/orders");
  expect(JSON.parse(options.body)).toEqual({
    name: "Sparkle Fan",
    email: "fan@example.com",
    address: "123 Sparkle St\nSan Francisco, CA 94107",
    items: [{ productId: "fairy-wing-flakes", quantity: 2 }],
  });
  expect(sessionStorage.getItem(storageKey)).toBeNull();
});
