import React from "react";

export const metadata = {
  title: "Yacht Support Assistant",
  description: "Multi-agent AI chatbot for onboard yacht problem diagnosis and resolution",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}
