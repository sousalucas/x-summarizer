import { redirect } from "next/navigation";

// Categories are not yet supported — redirect to the main library.
export default function CategoryPage() {
  redirect("/library");
}
