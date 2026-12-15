import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";

export default async function BuilderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "BUILDER") {
    redirect("/buyer");
  }

  return (
    <Navbar
      user={{
        name: session.name,
        email: session.email,
        role: session.role,
      }}
    >
      {children}
    </Navbar>
  );
}
