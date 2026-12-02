"use client";

import { useEffect } from "react";
import { shop } from "@/store/shop-store";

export function ClearCartOnSuccess() {
  useEffect(() => {
    shop.clearCart();
  }, []);
  return null;
}
