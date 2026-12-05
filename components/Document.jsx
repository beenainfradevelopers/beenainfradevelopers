import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/devanagari-400.css";
import "@fontsource/poppins/devanagari-500.css";
import "@fontsource/poppins/devanagari-600.css";
import "@fontsource/poppins/devanagari-700.css";
import "../app/globals.css";

export const viewport = { colorScheme: "light" };

export default function Document({ lang, children }) {
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  );
}
