import type { Metadata } from "next";
import { StorefrontChrome } from "@/components/storefront-chrome";

export const metadata: Metadata = {
  title: "會員資料",
};

export default function MyAccountLayout({ children }: { children: React.ReactNode }) {
  return <StorefrontChrome>{children}</StorefrontChrome>;
}
