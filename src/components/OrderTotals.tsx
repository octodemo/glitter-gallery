"use client";

import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/money";

export default function OrderTotals() {
  const { total } = useCart();

  return (
    <dl className="text-purple-700 dark:text-purple-300">
      <div className="flex items-center justify-between">
        <dt className="font-medium">Total</dt>
        <dd className="text-xl font-bold text-purple-900 dark:text-purple-100">
          {formatPrice(total)}
        </dd>
      </div>
    </dl>
  );
}
