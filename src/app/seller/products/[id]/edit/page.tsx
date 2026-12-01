import { redirect, notFound } from "next/navigation";
import prisma from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getFees, updateProduct } from "@/app/actions/products";
import ProductForm from "@/components/ProductForm";
import ProductPageHeader from "@/components/ProductPageHeader";
import RoleSwitcher from "@/components/RoleSwitcher";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  const user = await getCurrentUser();
  if (!user || user.role !== "seller") {
    redirect("/");
  }

  const { id } = await params;

  // Retrieve existing product
  const product = await prisma.product.findUnique({
    where: { id },
  });

  if (!product) {
    notFound();
  }

  // Ensure seller owns this product
  if (product.sellerId !== user.id) {
    redirect("/");
  }

  const feesResult = await getFees();
  const shippingFee = feesResult.shipping;
  const packagingFee = feesResult.packaging;

  // Bind the updateProduct action to this specific product ID
  const handleUpdate = async (data: any) => {
    "use server";
    return await updateProduct(id, data);
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#F9FAFB] dark:bg-zinc-950 font-sans pb-12">
      {/* Navigation Header */}
      <ProductPageHeader mode="edit" />

      {/* Main Form Container */}
      <main className="flex-1 py-6 sm:py-8 overflow-y-auto">
        <ProductForm
          initialProduct={product}
          shippingFee={shippingFee}
          packagingFee={packagingFee}
          onSave={handleUpdate}
        />
      </main>

      {/* Testing Role Switcher */}
      <RoleSwitcher currentUser={user} />
    </div>
  );
}
