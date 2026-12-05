import Document, { viewport } from "../../components/Document";
import { metadataFor } from "../../lib/site";

export { viewport };
export const metadata = metadataFor("en");

export default function Layout({ children }) {
  return <Document lang="en">{children}</Document>;
}
