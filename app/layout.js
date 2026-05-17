import localFont from "next/font/local";
import "./globals.css";

const sendFlowers = localFont({
  src: "../font/Send_Flowers/SendFlowers-Regular.ttf",
  variable: "--font-send-flowers",
  display: "swap",
});

export const metadata = {
  title: "For Luluu",
  description: "A flower that grows with every scroll.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={sendFlowers.variable}>{children}</body>
    </html>
  );
}
