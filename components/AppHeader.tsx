import Image from "next/image";

/** Official banner graphic used at the top of the main app screens. */
export function AppHeader() {
  return (
    <header className="w-full border-b-4 border-amber-300 bg-slate-900">
      <Image
        src="/thompson-family-header.png"
        alt="The Thompson Family — Faith & Wellness Challenge"
        width={1200}
        height={400}
        preload
        className="w-full h-auto"
      />
    </header>
  );
}
