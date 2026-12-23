import { notFound } from "next/navigation";

// The proxy sends every unknown URL here (as /vi/... or /en/...), so it gets the translated 404 inside the layout.
export default function Missing() {
  notFound();
}
