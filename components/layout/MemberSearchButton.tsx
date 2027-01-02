import Link from "next/link";
import { Search } from "lucide-react";

export default function MemberSearchButton() {
  return (
    <Link
      href='/members'
      aria-label='Search members'
      title='Search members'
      className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-[#9292A1] transition hover:border-[#8B5CF6]/30 hover:bg-[#8B5CF6]/10 hover:text-[#8B5CF6]'
    >
      <Search size={19} />
    </Link>
  );
}
