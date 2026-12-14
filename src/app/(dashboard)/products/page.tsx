import { ResourcePage } from "@/components/shared/resource-page";
export const instant = false;
export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ResourcePage kind="products" searchParams={searchParams} />;
}
