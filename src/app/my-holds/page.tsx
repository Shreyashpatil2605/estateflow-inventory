import { redirect } from "next/navigation";

export default function LegacyMyHoldsRedirect() {
  redirect("/buyer/my-holds");
}
