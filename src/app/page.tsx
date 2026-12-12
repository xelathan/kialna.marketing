import { getCurrentUser } from "@/lib/session";
import { getSellerProducts, getSellerOrders } from "@/app/actions/products";
import { getAdminOrders, getAllAdminProducts, getHubAdmins, getMarketplaceUsers, getPlatformFees } from "@/app/actions/admin";
import SellerDashboard from "@/components/SellerDashboard";
import BuyerDashboard from "@/components/BuyerDashboard";
import AdminDashboard from "@/components/AdminDashboard";
import RoleSwitcher from "@/components/RoleSwitcher";
import LandingHeader from "@/components/LandingHeader";
import LandingInteractive from "@/components/LandingInteractive";
import Link from "next/link";
import KialnaLogo from "@/components/KialnaLogo";
import { ArrowRight } from "lucide-react";
import prisma from "@/lib/db";

export default async function Home() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="min-h-screen bg-bg-primary font-sans flex flex-col selection:bg-brand-primary selection:text-white">
        <LandingHeader />

        <main className="flex-1 flex flex-col">
          {/* Full-bleed photographic hero bleeding to y = 0 */}
          <section className="relative min-h-[100dvh] w-full flex items-end bg-ink overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-kialna.jpg"
              alt="Vietnamese phin coffee dripper, celadon ceramic teapot, and indigo silk on dark slate"
              className="absolute inset-0 w-full h-full object-cover object-center lg:object-right"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#072130]/94 via-[#072130]/72 to-[#072130]/28 md:via-[#072130]/56 md:to-[#072130]/15"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#072130]/75 to-transparent"
            />

            <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-32 pb-16 sm:pb-24">
              <div className="max-w-3xl flex flex-col gap-6">
                <h1
                  className="font-display font-extrabold text-white tracking-[-0.04em] leading-[0.94] animate-hero-rise"
                  style={{ fontSize: "clamp(3rem, 7vw, 6.25rem)" }}
                >
                  Vietnamese craft, shipped direct
                </h1>

                <p className="type-body text-white/85 max-w-[50ch] animate-hero-rise-delay">
                  Shop highland coffee, hand-thrown ceramics, and small-batch goods straight from Vietnamese makers with transparent pricing and Saigon Hub air export.
                </p>

                <div className="pt-2 animate-hero-rise-delay-2">
                  <Link
                    href="/login"
                    className="btn-primary !px-8 !py-3.5 text-base"
                  >
                    <span>Explore marketplace</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* Editorial Craft Showcase (Asymmetric gallery rhythm) */}
          <section
            id="craft"
            className="max-w-7xl mx-auto w-full px-5 sm:px-8 py-20 sm:py-28 flex flex-col gap-12 sm:gap-16"
          >
            <div className="max-w-2xl flex flex-col gap-4">
              <h2 className="type-heading text-ink">
                Sourced straight from Vietnamese workshops
              </h2>
              <p className="type-body text-text-secondary max-w-[60ch]">
                Every listing comes directly from independent roasters, ceramicists, tea growers, and textile studios across Vietnam with fair local VND pricing converted cleanly to USD.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <article className="lg:col-span-7 flex flex-col gap-5">
                <div className="aspect-[3/2] w-full overflow-hidden rounded-[20px] bg-surface-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/craft-coffee.jpg"
                    alt="Central Highlands roasted coffee beans, celadon cup, and dried lotus tea buds on stone"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-col gap-2 max-w-[58ch]">
                  <h3 className="font-display font-bold type-body text-ink">
                    Highland coffee and fragrant lotus tea
                  </h3>
                  <p className="type-body text-text-secondary">
                    Single-origin robusta and arabica harvests from Lam Dong and Dak Lak, packed fresh alongside northern lotus-scented teas with weight-accurate export shipping.
                  </p>
                </div>
              </article>

              <article className="lg:col-span-5 lg:mt-16 flex flex-col gap-5">
                <div className="aspect-[3/4] w-full overflow-hidden rounded-[20px] bg-surface-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/craft-ceramics.jpg"
                    alt="Handmade Bat Trang celadon and cobalt ceramic vases with dark lacquer bowl"
                    className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-col gap-2 max-w-[48ch]">
                  <h3 className="font-display font-bold type-body text-ink">
                    Heritage ceramics and hand-finished lacquer
                  </h3>
                  <p className="type-body text-text-secondary">
                    Small-batch stoneware, crackle-glaze celadon vessels, and multi-coat lacquerware wrapped for long-haul air transit before leaving Ho Chi Minh City.
                  </p>
                </div>
              </article>
            </div>
          </section>

          {/* Saigon Hub Export Section */}
          <section
            id="logistics"
            className="w-full bg-surface-soft border-y border-border-light py-20 sm:py-28"
          >
            <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-5 flex flex-col gap-5">
                <h2 className="type-heading text-ink">
                  Every parcel inspected in Saigon before takeoff
                </h2>
                <p className="type-body text-text-secondary max-w-[58ch]">
                  Sellers drop finished orders at our Ho Chi Minh City export hub. Our team verifies item condition, applies protective ceramic and food-grade packaging, and handles customs documentation.
                </p>
                <p className="type-body text-text-secondary max-w-[58ch]">
                  Buyers see the exact product price, export packaging fee, and weight-based air shipping cost upfront before checkout.
                </p>
              </div>

              <div className="lg:col-span-7">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-[20px] bg-white border border-border-light">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/saigon-hub.jpg"
                    alt="Protective corrugated craft packaging and ceramic vessel prepared for export at Saigon Hub"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Interactive Workspaces Section */}
          <section
            id="workspaces"
            className="max-w-7xl mx-auto w-full px-5 sm:px-8 py-20 sm:py-28 flex flex-col gap-10"
          >
            <div className="max-w-2xl flex flex-col gap-3">
              <h2 className="type-heading text-ink">
                Try all three marketplace workspaces
              </h2>
              <p className="type-body text-text-secondary max-w-[60ch]">
                Switch between the buyer storefront, Vietnamese seller studio, and Saigon Hub logistics console using pre-seeded demo accounts.
              </p>
            </div>

            <LandingInteractive />
          </section>

          {/* Closing Deep Maritime Ink Band */}
          <section className="w-full bg-ink text-white py-20 sm:py-24">
            <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row md:items-end justify-between gap-8">
              <div className="max-w-xl flex flex-col gap-4">
                <h2 className="type-heading text-white">
                  Start buying or selling across borders
                </h2>
                <p className="type-body text-white/80 max-w-[54ch]">
                  Create a buyer account to shop directly from Vietnam, or open a seller studio to export your workshop catalog worldwide.
                </p>
              </div>
              <div className="shrink-0">
                <Link
                  href="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-ink hover:bg-surface-soft font-semibold px-8 py-3.5 type-body transition-[background-color,transform] duration-200 active:scale-[0.98]"
                >
                  <span>Create an account</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="w-full border-t border-border-light bg-bg-primary py-8 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 type-sm text-text-secondary">
            <div className="flex items-center gap-2.5">
              <KialnaLogo size={22} />
              <span className="font-display font-bold text-ink">Kialna</span>
              <span>&copy; {new Date().getFullYear()}</span>
            </div>
            <div className="sm:pr-36">Ho Chi Minh City Export Hub</div>
          </div>
        </footer>

        {/* Floating Dev Switcher */}
        <RoleSwitcher currentUser={null} />
      </div>
    );
  }

  // Route: Seller Dashboard
  if (user.role === "seller") {
    const productsResult = await getSellerProducts();
    const ordersResult = await getSellerOrders();

    const products = productsResult.success ? productsResult.products : [];
    const orders = ordersResult.success ? ordersResult.orders : [];

    return (
      <SellerDashboard
        initialProducts={products || []}
        initialOrders={orders || []}
        currentUser={user}
      />
    );
  }

  // Route: Buyer Interface (Phase 3)
  if (user.role === "buyer") {
    const rawProducts = await prisma.product.findMany({
      where: {
        status: "active",
        seller: {
          status: "active",
        },
      },
      orderBy: { createdAt: "desc" },
    });
    const feeRows: any[] = await prisma.$queryRawUnsafe(
      "SELECT id, serviceFee FROM Product"
    );
    const feeMap = new Map(feeRows.map((r) => [r.id, Number(r.serviceFee || 0)]));
    const products = rawProducts.map((p: any) => ({
      ...p,
      serviceFee: p.serviceFee ?? feeMap.get(p.id) ?? 0,
    }));
    const feesResult = await getPlatformFees();

    return (
      <BuyerDashboard
        initialProducts={products}
        currentUser={user}
        initialFees={{
          shipping: feesResult.shipping ?? 120000,
          packaging: feesResult.packaging ?? 30000,
          service: feesResult.service ?? 0,
        }}
      />
    );
  }

  // Route: Admin Logistics Hub & Site Admin (Supersedes Hub Admin)
  if (user.role === "admin" || user.role === "site_admin") {
    const ordersResult = await getAdminOrders();
    const productsResult =
      user.role === "site_admin" ? await getAllAdminProducts() : { success: true, products: [] };
    const hubAdminsResult =
      user.role === "site_admin" ? await getHubAdmins() : { success: true, hubAdmins: [] };
    const marketplaceUsersResult =
      user.role === "site_admin"
        ? await getMarketplaceUsers()
        : { success: true, users: [] };
    const feesResult = await getPlatformFees();

    const orders = ordersResult.success ? ordersResult.orders : [];
    const products = productsResult.success ? productsResult.products : [];
    const hubAdmins = hubAdminsResult.success ? hubAdminsResult.hubAdmins : [];
    const marketplaceUsers = marketplaceUsersResult.success ? marketplaceUsersResult.users : [];
    const fees = {
      shipping: feesResult.shipping ?? 120000,
      packaging: feesResult.packaging ?? 30000,
      service: feesResult.service ?? 0,
    };

    return (
      <AdminDashboard
        initialOrders={orders || []}
        initialProducts={products || []}
        initialHubAdmins={hubAdmins || []}
        initialMarketplaceUsers={marketplaceUsers || []}
        initialFees={fees}
        currentUser={user}
      />
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-xl font-bold">Unknown User Role</h1>
        <p className="text-sm text-text-secondary mt-1">Please sign out and sign in with a valid account.</p>
        <Link href="/login" className="btn-primary mt-4">Go to Login</Link>
      </div>
    </div>
  );
}
