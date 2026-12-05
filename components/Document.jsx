import "../app/globals.css";

export const viewport = { colorScheme: "light dark" };

export default function Document({ lang, children }) {
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
