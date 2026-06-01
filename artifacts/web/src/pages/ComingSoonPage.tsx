import { useLocation } from "wouter";

export default function ComingSoonPage() {
  const [location] = useLocation();
  const name = location.replace("/", "").replace("-", " ");

  return (
    <div className="flex items-center justify-center h-full min-h-[60vh]">
      <div className="text-center">
        <div className="text-5xl mb-4">🚧</div>
        <h1 className="text-2xl font-bold text-foreground capitalize">{name || "Page"}</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          This module is being built. It will be ready in a future phase.
        </p>
      </div>
    </div>
  );
}
