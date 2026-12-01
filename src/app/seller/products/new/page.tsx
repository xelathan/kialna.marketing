import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { getFees, createProduct } from "@/app/actions/products";
import ProductForm from "@/components/ProductForm";
import ProductPageHeader from "@/components/ProductPageHeader";
import RoleSwitcher from "@/components/RoleSwitcher";

export default async function NewProductPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "seller") {
    redirect("/");
  }

  const feesResult = await getFees();
  const shippingFee = feesResult.shipping;
  const packagingFee = feesResult.packaging;

  return (
    <div className="flex flex-col min-h-screen bg-[#F9FAFB] dark:bg-zinc-950 font-sans pb-12">
      {/* Navigation Header */}
      <ProductPageHeader mode="new" />

      {/* Main Form Container */}
      <main className="flex-1 py-6 sm:py-8 overflow-y-auto">
        <ProductForm
          shippingFee={shippingFee}
          packagingFee={packagingFee}
          onSave={createProduct}
        />
      </main>

      {/* Testing Role Switcher */}
      <RoleSwitcher currentUser={user} />
    </div>
  );
}
