"use client";

import dynamic from "next/dynamic";

const Artifact = dynamic(() => import("@/components/artifact").then(({ Artifact }) => Artifact), { ssr: false });

export default function Home() {
  return <Artifact />;
}
