import "./globals.css";

export const metadata = {
  title: "Interactive Line Art · SCOY",
  description:
    "An interactive, generative line-art playground — constellation, grid, mosaic, squares, ocean waves, pin art, and the SCOY 3D mark. Move your cursor or touch to play.",
  metadataBase: new URL("https://scoy.ai"),
  openGraph: {
    title: "Interactive Line Art · SCOY",
    description:
      "Seven living line-art modes you can shape with your cursor or a finger. Built by SCOY.",
    url: "https://scoy.ai/",
    type: "website",
  },
  icons: { icon: "/favicon.svg" },
};

export const viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
