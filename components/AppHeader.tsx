import Image from "next/image";

/** Official banner graphic used at the top of the main app screens. */
export function AppHeader() {
  return (
    <header className="w-full bg-slate-900">
      <Image
        src="/thompson-family-header.png"
        alt="The Thompson Family — Faith & Wellness Challenge"
        width={1400}
        height={215}
        preload
        className="w-full h-auto"
      />
    </header>
  );
}
