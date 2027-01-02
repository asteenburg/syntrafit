import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Acceptable Use Policy",
  description:
    "Review the rules and expectations for safely and responsibly using Rep Almanac.",
  alternates: {
    canonical: "/acceptable-use",
  },
};

const sections = [
  {
    title: "1. Purpose",
    content: (
      <>
        <p>
          This Acceptable Use Policy ("Policy") establishes the rules and
          expectations for using Rep Almanac ("Rep Almanac", "we", "our", or
          "us").
        </p>
        <p>
          This Policy applies to all users accessing Rep Almanac, including
          registered members and users interacting with public profiles or other
          publicly available features.
        </p>
        <p>
          By using Rep Almanac, you agree to follow this Policy and our Terms of
          Service.
        </p>
      </>
    ),
  },
  {
    title: "2. Respectful Community Behaviour",
    content: (
      <>
        <p>
          Rep Almanac is intended to provide a positive environment for people
          interested in fitness, training, and personal improvement.
        </p>
        <p>You must not use Rep Almanac to:</p>
        <ul>
          <li>Harass, bully, intimidate, or threaten other members.</li>
          <li>Post abusive, hateful, discriminatory, or degrading content.</li>
          <li>Engage in targeted harassment or repeated unwanted contact.</li>
          <li>Encourage violence or harm against another person.</li>
          <li>
            Share another person's private information without authorization.
          </li>
          <li>Impersonate another member or misrepresent your identity.</li>
        </ul>
        <p>
          Disagreements are permitted. Abusive, threatening, or deliberately
          harmful behaviour is not.
        </p>
      </>
    ),
  },
  {
    title: "3. Accounts and Identity",
    content: (
      <>
        <p>You agree to:</p>
        <ul>
          <li>Provide accurate information when creating an account.</li>
          <li>
            Use only accounts that belong to you or that you are authorized to
            access.
          </li>
          <li>Keep your login credentials secure.</li>
          <li>Not create accounts for fraudulent or deceptive purposes.</li>
          <li>
            Not impersonate another individual, organization, or business.
          </li>
        </ul>
        <p>
          You must not manipulate account verification, badges, profile
          information, or other account features to mislead other members.
        </p>
        <p>
          Rep Almanac may restrict or remove accounts involved in impersonation,
          fraudulent activity, or misuse of identity verification.
        </p>
      </>
    ),
  },
  {
    title: "4. Prohibited Content",
    content: (
      <>
        <p>You must not publish, upload, or distribute content that:</p>
        <ul>
          <li>
            Is illegal, fraudulent, or intended to facilitate illegal activity.
          </li>
          <li>
            Contains threats, targeted harassment, or credible intimidation.
          </li>
          <li>Promotes violence or intentional harm.</li>
          <li>
            Contains malicious software, phishing links, or harmful files.
          </li>
          <li>
            Infringes another person's copyright, trademark, or intellectual
            property rights.
          </li>
          <li>
            Contains another person's confidential or private information
            without authorization.
          </li>
          <li>Is designed to deceive, defraud, or exploit other users.</li>
          <li>
            Contains spam, unsolicited advertising, or repetitive promotional
            material.
          </li>
        </ul>
        <p>
          We may remove content that violates this Policy or creates a
          reasonable risk to the community or platform.
        </p>
      </>
    ),
  },
  {
    title: "5. Social Features and Member Interactions",
    content: (
      <>
        <p>
          Rep Almanac may include public profiles, followers, following lists,
          follow requests, notifications, and other community features.
        </p>
        <p>You must not:</p>
        <ul>
          <li>Use social features to harass or intimidate other members.</li>
          <li>Repeatedly send unwanted follow requests or messages.</li>
          <li>Use automated accounts to manipulate followers or engagement.</li>
          <li>Attempt to bypass another member's privacy settings.</li>
          <li>
            Use another member's profile or content without authorization.
          </li>
          <li>Attempt to access restricted or private account information.</li>
        </ul>
        <p>
          Members are expected to respect account privacy settings and the
          choices of other members.
        </p>
      </>
    ),
  },
  {
    title: "6. Workout and Fitness Content",
    content: (
      <>
        <p>
          Rep Almanac allows members to create, save, track, and potentially
          share workout routines and fitness-related information.
        </p>
        <p>You must not:</p>
        <ul>
          <li>
            Deliberately publish dangerous or misleading exercise instructions.
          </li>
          <li>
            Present yourself as a licensed medical professional or certified
            trainer when you are not qualified to do so.
          </li>
          <li>Encourage members to disregard appropriate medical advice.</li>
          <li>
            Use fitness content to promote dangerous or intentionally harmful
            behaviour.
          </li>
          <li>
            Falsify workout records, achievements, or performance information to
            deceive other members.
          </li>
        </ul>
        <p>
          Fitness content shared by members represents their own views and
          experiences and is not necessarily reviewed or endorsed by Rep
          Almanac.
        </p>
      </>
    ),
  },
  {
    title: "7. Misuse of the Platform",
    content: (
      <>
        <p>You must not:</p>
        <ul>
          <li>
            Attempt to access Rep Almanac systems, accounts, or data without
            authorization.
          </li>
          <li>
            Probe, scan, or test system vulnerabilities without written
            permission.
          </li>
          <li>
            Interfere with the availability, performance, or security of the
            Service.
          </li>
          <li>Distribute malware, malicious scripts, or harmful software.</li>
          <li>
            Attempt to reverse engineer or exploit platform functionality except
            where permitted by law.
          </li>
          <li>
            Scrape, harvest, or collect member information without
            authorization.
          </li>
          <li>
            Use bots, scripts, or automated tools to abuse platform features.
          </li>
          <li>
            Attempt to circumvent payment, subscription, or access restrictions.
          </li>
          <li>
            Manipulate rankings, badges, statistics, or other platform systems.
          </li>
        </ul>
        <p>
          Unauthorized access attempts and security abuse may result in
          immediate account restrictions and further action where appropriate.
        </p>
      </>
    ),
  },
  {
    title: "8. Spam, Advertising, and Commercial Activity",
    content: (
      <>
        <p>
          Rep Almanac may restrict unsolicited commercial activity to maintain a
          useful and safe community.
        </p>
        <p>You must not:</p>
        <ul>
          <li>Send unsolicited promotional messages to members.</li>
          <li>
            Use profiles or social features primarily for spam or advertising.
          </li>
          <li>Promote scams, fraudulent products, or deceptive services.</li>
          <li>
            Use Rep Almanac to distribute referral links or promotional
            campaigns without authorization where required.
          </li>
        </ul>
        <p>
          Commercial partnerships, advertising, or promotional activities may
          require prior written permission from Rep Almanac.
        </p>
      </>
    ),
  },
  {
    title: "9. Reporting Violations",
    content: (
      <>
        <p>
          If you encounter content, accounts, or behaviour that violates this
          Policy, we encourage you to report it through any available reporting
          or support channel.
        </p>
        <p>
          Reports should include enough information for us to understand and
          investigate the concern.
        </p>
        <p>
          You must not knowingly submit false or malicious reports intended to
          harass or harm another member.
        </p>
        <p>
          We may investigate reports, request additional information, remove
          content, or restrict accounts when appropriate.
        </p>
      </>
    ),
  },
  {
    title: "10. Enforcement and Account Restrictions",
    content: (
      <>
        <p>
          Rep Almanac reserves the right to take appropriate action when this
          Policy is violated.
        </p>
        <p>
          Depending on the nature and severity of the violation, actions may
          include:
        </p>
        <ul>
          <li>Removing or restricting access to content.</li>
          <li>Issuing warnings.</li>
          <li>Temporarily restricting account functionality.</li>
          <li>Suspending accounts.</li>
          <li>Permanently terminating accounts.</li>
          <li>Restricting access to specific platform features.</li>
          <li>
            Reporting suspected unlawful activity to appropriate authorities
            where appropriate or legally required.
          </li>
        </ul>
        <p>
          Serious violations, including threats, fraud, unauthorized access, or
          attempts to compromise platform security, may result in immediate
          suspension or termination.
        </p>
        <p>
          Enforcement decisions may consider the severity, frequency, intent,
          and potential harm associated with the conduct.
        </p>
      </>
    ),
  },
  {
    title: "11. No Guarantee of Content Moderation",
    content: (
      <>
        <p>
          Rep Almanac does not guarantee that all user-generated content or
          behaviour will be reviewed, detected, or removed.
        </p>
        <p>
          We may use manual or automated processes to identify potential
          violations, but these processes may not identify every issue.
        </p>
        <p>
          Members are responsible for their own interactions and should use
          available privacy, blocking, and reporting features where appropriate.
        </p>
      </>
    ),
  },
  {
    title: "12. Relationship with Other Policies",
    content: (
      <>
        <p>
          This Policy supplements the Rep Almanac Terms of Service and Privacy
          Policy. It does not replace either document.
        </p>
        <p>
          If you violate this Policy, you may also be in violation of the Terms
          of Service.
        </p>
        <p>
          Your use of Rep Almanac remains subject to applicable laws and
          regulations.
        </p>
      </>
    ),
  },
  {
    title: "13. Changes to This Policy",
    content: (
      <p>
        We may update this Policy as Rep Almanac evolves. Updated versions will
        be published on this page with a revised "Last Updated" date. Where
        required by law, we will provide notice of material changes.
      </p>
    ),
  },
  {
    title: "14. Contact Information",
    content: (
      <>
        <p>For questions or concerns about this Policy, contact:</p>
        <p>
          <span className='font-semibold text-white'>Rep Almanac Support</span>
          <br />
          Email: syntrafit@gmail.com
          <br />
          Website: https://syntrafit.app
        </p>
      </>
    ),
  },
];

export default function AcceptableUsePage() {
  return (
    <main className='min-h-screen bg-[#070707] px-4 py-12 text-zinc-300 sm:px-6 lg:px-8'>
      <div className='mx-auto max-w-4xl'>
        <Link
          href='/'
          className='mb-8 inline-flex items-center gap-2 text-sm text-zinc-400 transition hover:text-white'
        >
          <span aria-hidden='true'>←</span>
          Back to Rep Almanac
        </Link>

        <header className='mb-10 border-b border-white/10 pb-8'>
          <p className='mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-lime-400'>
            Rep Almanac
          </p>
          <h1 className='text-3xl font-bold tracking-tight text-white sm:text-4xl'>
            Acceptable Use Policy
          </h1>
          <p className='mt-3 text-sm text-zinc-500'>
            Effective Date: December 26, 2026
          </p>
          <p className='mt-1 text-sm text-zinc-500'>
            Last Updated: December 26, 2026
          </p>
          <p className='mt-5 max-w-2xl text-sm leading-7 text-zinc-400'>
            Rep Almanac is built around fitness, progress, and community. This
            policy explains the behaviour expected of everyone using the
            platform.
          </p>
        </header>

        <div className='mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5'>
          <h2 className='mb-2 font-semibold text-white'>
            Community expectations
          </h2>
          <p className='text-sm leading-7 text-zinc-400'>
            Be respectful, protect other members' privacy, share fitness
            information responsibly, and do not misuse the platform or its
            features.
          </p>
        </div>

        <div className='space-y-8'>
          {sections.map((section) => (
            <section
              key={section.title}
              className='border-b border-white/[0.07] pb-8'
            >
              <h2 className='mb-4 text-lg font-semibold text-white sm:text-xl'>
                {section.title}
              </h2>
              <div className='space-y-4 text-sm leading-7 text-zinc-400 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2'>
                {section.content}
              </div>
            </section>
          ))}
        </div>

        <footer className='mt-10 border-t border-white/10 pt-6 text-center'>
          <p className='text-xs text-zinc-600'>
            © {new Date().getFullYear()} Rep Almanac. All rights reserved.
          </p>
          <div className='mt-3 flex flex-wrap justify-center gap-5 text-sm text-zinc-500'>
            <Link
              href='/terms'
              className='transition hover:text-white'
            >
              Terms of Service
            </Link>
            <Link
              href='/privacy'
              className='transition hover:text-white'
            >
              Privacy Policy
            </Link>
            <Link
              href='/'
              className='transition hover:text-white'
            >
              Home
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
