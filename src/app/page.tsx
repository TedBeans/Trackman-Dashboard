import SessionView from "@/components/SessionView";
import { latestDate } from "@/lib/stats";

export default function Home() {
  return <SessionView date={latestDate()} />;
}
