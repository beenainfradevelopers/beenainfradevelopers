import Document, { viewport } from "../../components/Document";
import { metadataFor } from "../../lib/site";

export { viewport };
export const metadata = metadataFor("hi-Latn");

export default function Layout({ children }) {
  return <Document lang="hi-Latn">{children}</Document>;
}
