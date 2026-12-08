import React from "react";
import "./globals.css";

export const metadata = {
  title: "You Can Do Politics — Solana Prediction Markets",
  description: "Layered political prediction markets powered by Solana pm-AMM and Optimistic Oracle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
