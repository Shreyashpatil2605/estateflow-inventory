import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";

export const dynamic = "force-dynamic";

export default async function BuyerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }
  if (session.role !== "BUYER") {
    redirect("/builder");
  }

  const activeHoldCount = await prisma.unitHold.count({
    where: {
      buyerId: session.userId,
      status: "ACTIVE",
    },
  });

  return (
    <Navbar
      user={{
        name: session.name,
        email: session.email,
        role: session.role,
      }}
      activeHoldCount={activeHoldCount}
    >
      {children}
    </Navbar>
  );
}
