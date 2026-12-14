"use client";

import { use } from "react";
import PokerTable from "@/components/PokerTable";

export default function TablePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  return <PokerTable code={code.toUpperCase()} />;
}
