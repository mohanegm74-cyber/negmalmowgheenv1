import logo from "@/assets/negm_logo.png.asset.json";
import { cn } from "@/lib/utils";

export function Logo({ size = 64, className }: { size?: number; className?: string }) {
  return (
    <div className={cn("logo-anim inline-block", className)} style={{ width: size, height: size }}>
      <div className="logo-glow shimmer h-full w-full rounded-2xl">
        <img src={logo.url} alt="شعار Negm" className="h-full w-full rounded-2xl object-cover" />
      </div>
    </div>
  );
}
