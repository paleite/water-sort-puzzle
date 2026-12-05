"use client";

import dynamic from "next/dynamic";

const Artifact = dynamic(() => import("@/components/artifact").then((artifactModule) => artifactModule.Artifact), { ssr: false });

export default function Home() {
  return <Artifact />;
}
