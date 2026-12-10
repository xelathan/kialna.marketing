import prisma, { ensureDbSchema } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import MembersDirectoryClient, { type MemberRecord } from "@/components/MembersDirectoryClient";

export const dynamic = "force-dynamic";

interface MembersPageProps {
  searchParams: Promise<{ role?: string }>;
}

export default async function MembersPage({ searchParams }: MembersPageProps) {
  await ensureDbSchema();
  const resolvedSearchParams = await searchParams;
  const rawRole = resolvedSearchParams?.role;
  const initialRole: "all" | "admin" | "seller" | "buyer" =
    rawRole === "admin" || rawRole === "seller" || rawRole === "buyer" ? rawRole : "all";

  const [currentUser, users] = await Promise.all([
    getCurrentUser(),
    prisma.user.findMany({
      where: { role: { in: ["admin", "seller", "buyer"] } },
      orderBy: [{ name: "asc" }],
      select: {
        id: true,
        role: true,
        status: true,
        name: true,
        email: true,
        phone: true,
        address: true,
        logo: true,
        createdAt: true,
        _count: {
          select: {
            products: true,
            orders: {
              where: {
                paymentStatus: "paid",
                status: { not: "Pending Payment" },
              },
            },
          },
        },
      },
    }),
  ]);

  const members: MemberRecord[] = users.map((u) => ({
    id: u.id,
    role: u.role as "admin" | "seller" | "buyer",
    status: u.status || "active",
    name: u.name,
    email: u.email,
    phone: u.phone,
    address: u.address,
    logo: u.logo,
    createdAt: u.createdAt.toISOString(),
    productCount: u._count.products,
    orderCount: u._count.orders,
  }));

  return (
    <MembersDirectoryClient
      members={members}
      currentUser={currentUser}
      initialRole={initialRole}
    />
  );
}
