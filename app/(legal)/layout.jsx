import Document, { viewport } from "../../components/Document";

export { viewport };
export const metadata = { title: "Privacy Policy | Beena Infra & Developers", robots: "noindex", icons: { icon: "/assets/favicon.svg" } };

export default function Layout({ children }) {
  return <Document lang="en">{children}</Document>;
}
