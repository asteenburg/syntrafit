import type { Metadata } from "next";
import Link from "next/link";
import { Activity, ArrowLeft, Mail } from "lucide-react";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Rep Almanac for general inquiries, account assistance, technical support or business inquiries.",
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactPage() {
  return (
    <main className='min-h-screen bg-[#080808] px-6 py-16 text-white sm:py-24'>
      <div className='mx-auto max-w-4xl'>
        <Link
          href='/'
          className='inline-flex items-center gap-2 text-sm text-zinc-500 transition hover:text-white'
        >
          <ArrowLeft size={16} />
          Back to Rep Almanac
        </Link>

        <div className='mt-16 max-w-2xl'>
          <div className='mb-6 inline-flex items-center gap-3'>
            <Activity
              size={28}
              className='text-[#8B5CF6]'
            />
            <span className='text-xl font-black'>
              Rep<span className='text-[#8B5CF6]'>Almanac</span>
            </span>
          </div>

          <p className='text-sm font-bold uppercase tracking-[0.22em] text-[#8B5CF6]'>
            We're here to help
          </p>

          <h1 className='mt-4 text-5xl font-black tracking-tight sm:text-6xl'>
            Contact Rep Almanac.
          </h1>

          <p className='mt-6 text-lg leading-relaxed text-zinc-400'>
            Have a question, need assistance or want to get in touch? We'd love
            to hear from you. Reach out using the email address below.
          </p>
        </div>

        <div className='mt-14 rounded-3xl border border-white/10 bg-[#111111] p-8 sm:p-10'>
          <div className='flex items-start gap-5'>
            <div className='rounded-2xl bg-white/[0.05] p-4'>
              <Mail
                size={26}
                className='text-[#8B5CF6]'
              />
            </div>

            <div className='min-w-0'>
              <h2 className='text-2xl font-bold'>Email support</h2>

              <p className='mt-3 leading-relaxed text-zinc-400'>
                For general questions, account assistance, technical support or
                business inquiries, send us an email.
              </p>

              <a
                href='mailto:syntrafit@gmail.com'
                className='mt-5 inline-block break-all font-semibold text-white transition hover:text-[#8B5CF6]'
              >
                syntrafit@gmail.com
              </a>
            </div>
          </div>
        </div>

        <p className='mt-10 text-sm leading-relaxed text-zinc-600'>
          When contacting support about an account issue, please include enough
          information to help us understand the problem. Never include your
          password or other sensitive login credentials.
        </p>

        <div className='mt-16 border-t border-white/10 pt-8'>
          <p className='text-sm text-zinc-600'>
            © {new Date().getFullYear()} Rep Almanac. All rights reserved.
          </p>
        </div>
      </div>
    </main>
  );
}
