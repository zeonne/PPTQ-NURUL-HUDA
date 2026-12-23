import { lazy, Suspense } from "react";
import { ClientOnly, createFileRoute } from "@tanstack/react-router";

const Tur3D = lazy(() => import("@/components/tur3d"));

export const Route = createFileRoute("/tur")({
  head: () => ({
    meta: [{ title: "Tur Pondok — PPTQ Nurul Huda" }],
  }),
  component: TurPage,
});

function TurPage() {
  const memuat = <p className="p-24 text-center">Memuat tur…</p>;
  return (
    <ClientOnly fallback={memuat}>
      <Suspense fallback={memuat}>
        <Tur3D />
      </Suspense>
    </ClientOnly>
  );
}
