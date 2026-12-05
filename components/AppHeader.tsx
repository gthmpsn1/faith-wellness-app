/** Gradient title bar used at the top of the main app screens. */
export function AppHeader() {
  return (
    <header className="w-full bg-gradient-to-r from-emerald-900 via-green-700 to-green-500 border-b-4 border-amber-300 px-5 py-4 shadow-sm">
      <h1 className="text-white font-bold text-base leading-tight">
        Thompson Family <span className="font-normal">–</span>{" "}
        <span className="italic font-semibold">Faith &amp; Wellness Challenge</span>
      </h1>
    </header>
  );
}
