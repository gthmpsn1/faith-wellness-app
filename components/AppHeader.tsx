import Image from "next/image";

/**
 * Official banner graphic used at the top of the main app screens. The
 * header's bottom corners are rounded off (overflow-hidden clips the
 * rectangular image), revealing the page's light-green background
 * gradient peeking through underneath, like a card sitting on the page.
 */
export function AppHeader() {
  return (
    <header className="w-full bg-[#003c56] overflow-hidden rounded-b-[2.5rem]">
      <Image
        src="/thompson-family-header.png"
        alt="The Thompson Family — Faith & Wellness Challenge"
        width={1400}
        height={257}
        preload
        className="w-full h-auto"
      />
    </header>
  );
}
