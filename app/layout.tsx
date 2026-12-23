import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chân dung giữa trời sao",
  description: "Di chuột hoặc chạm vào chân dung để những vì sao dạt ra rồi hội tụ lại.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
