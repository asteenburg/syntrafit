import Link from "next/link";
import { Search } from "lucide-react";

export default function MemberSearchButton() {
  return (
    <Link
      href='/members'
      aria-label='Search members'
      title='Search members'
      className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#8E8E93] transition hover:border-[#A4FF00]/30 hover:bg-[#A4FF00]/10 hover:text-[#A4FF00]'
    >
      <Search size={19} />
    </Link>
  );
}
