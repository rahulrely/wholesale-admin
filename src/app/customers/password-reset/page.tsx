import { CustomerPasswordResetForm } from "@/components/forms/customer-password-reset-form";

export const metadata = {
  title: "Reset customer password | Octen",
  description: "Set a new password for your Octen customer account.",
};

export const instant = false;

export default async function CustomerPasswordResetPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string | string[] }>;
}) {
  const params = await searchParams;
  const queryMobile = Array.isArray(params.u) ? params.u[0] : params.u;
  const initialMobile = (queryMobile ?? "").replace(/\D/g, "").slice(0, 10);

  return <CustomerPasswordResetForm initialMobile={initialMobile} />;
}
