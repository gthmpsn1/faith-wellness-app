/**
 * Seed list for the Home screen's daily verse card. This is a lightweight
 * stand-in for Phase 5 (Verses & Devotion), which calls for a curated
 * library of a few hundred verses stored in the database. For now, a
 * same-for-everyone, deterministic-by-date rotation through this short
 * list gets the Home screen's real behavior and visual design in place;
 * Phase 5 can swap pickDailyVerse's source for a `verses` table without
 * touching anything that calls it.
 */
export type Verse = {
  text: string;
  reference: string;
};

const VERSES: Verse[] = [
  { text: "I can do all things through Christ which strengtheneth me.", reference: "Philippians 4:13" },
  { text: "The Lord is my strength and my shield; my heart trusted in him, and I am helped.", reference: "Psalm 28:7" },
  { text: "Be strong and of a good courage; be not afraid... for the Lord thy God is with thee whithersoever thou goest.", reference: "Joshua 1:9" },
  { text: "But they that wait upon the Lord shall renew their strength; they shall mount up with wings as eagles.", reference: "Isaiah 40:31" },
  { text: "I have set the Lord always before me: because he is at my right hand, I shall not be moved.", reference: "Psalm 16:8" },
  { text: "Let us not be weary in well doing: for in due season we shall reap, if we faint not.", reference: "Galatians 6:9" },
  { text: "Come unto me, all ye that labour and are heavy laden, and I will give you rest.", reference: "Matthew 11:28" },
  { text: "For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.", reference: "2 Timothy 1:7" },
  { text: "Trust in the Lord with all thine heart; and lean not unto thine own understanding.", reference: "Proverbs 3:5" },
  { text: "Know ye not that your body is the temple of the Holy Ghost which is in you?", reference: "1 Corinthians 6:19" },
  { text: "He giveth power to the faint; and to them that have no might he increaseth strength.", reference: "Isaiah 40:29" },
  { text: "Rejoice in hope; be patient in tribulation; continue instant in prayer.", reference: "Romans 12:12" },
  { text: "Commit thy way unto the Lord; trust also in him; and he shall bring it to pass.", reference: "Psalm 37:5" },
  { text: "Be not weary in well doing: for a man reaps what he sows.", reference: "Galatians 6:7-9" },
  { text: "Whatsoever thy hand findeth to do, do it with thy might.", reference: "Ecclesiastes 9:10" },
  { text: "The joy of the Lord is your strength.", reference: "Nehemiah 8:10" },
  { text: "I press toward the mark for the prize of the high calling of God in Christ Jesus.", reference: "Philippians 3:14" },
  { text: "Let your moderation be known unto all men. The Lord is at hand.", reference: "Philippians 4:5" },
  { text: "Be ye transformed by the renewing of your mind.", reference: "Romans 12:2" },
  { text: "My grace is sufficient for thee: for my strength is made perfect in weakness.", reference: "2 Corinthians 12:9" },
];

/** Day-of-year, 1-366, in the server's UTC calendar — keeps one verse per calendar day. */
function dayOfYear(date: Date): number {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const diff = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - start;
  return Math.floor(diff / 86400000) + 1;
}

/** Same verse for everyone, all day, rotating through the list day by day. */
export function pickDailyVerse(date: Date = new Date()): Verse {
  const index = dayOfYear(date) % VERSES.length;
  return VERSES[index];
}

/** Bible Gateway search URL for a verse reference, KJV. */
export function bibleGatewayUrl(reference: string): string {
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(reference)}&version=KJV`;
}
