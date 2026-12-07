import React from "react";

export const metadata = {
  title: "You Can Do Politics — Solana Prediction Markets",
  description: "Layered political prediction markets powered by Solana pm-AMM and Optimistic Oracle.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, sans-serif" }}>
        {children}
      </body>
    </html>
  );
}
