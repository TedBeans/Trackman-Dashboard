import { notFound } from "next/navigation";
import SessionView from "@/components/SessionView";
import { getData } from "@/lib/data";

export const dynamicParams = false;
export function generateStaticParams() {
  return getData().dates.map((date) => ({ date }));
}

export default async function Page({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!getData().dates.includes(date)) notFound();
  return <SessionView date={date} />;
}
