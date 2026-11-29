import { Suspense } from "react";
import { connection } from "next/server";
import { HomeClient } from "@/components/HomeClient";
import { getDepartureDateConfig } from "@/lib/dateUtils";

async function DynamicHome() {
  await connection();
  const dateConfig = getDepartureDateConfig();

  return <HomeClient dateConfig={dateConfig} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-stone-50" aria-busy="true" />
      }
    >
      <DynamicHome />
    </Suspense>
  );
}
