import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how Rep Almanac collects, uses, stores and protects your personal information.",
  alternates: {
    canonical: "/privacy",
  },
};

const sections = [
  {
    title: "1. Who We Are",
    content: (
      <>
        <p>
          This Privacy Policy explains how Rep Almanac collects, uses, stores,
          shares, retains, and destroys personal information when you use our
          website, applications, and related services (the “Services”).
        </p>
        <p>
          Rep Almanac is operated by [Insert legal business or operator name]
          (Rep Almanac,” “we,” “us,” or “our”).
        </p>
        <p>
          We are committed to handling personal information responsibly and
          protecting it against unauthorized access, use, disclosure,
          alteration, and destruction.
        </p>
      </>
    ),
  },
  {
    title: "2. Information We Collect",
    content: (
      <>
        <p>
          We collect information that you provide directly, information
          generated through your use of Rep Almanac, and certain technical
          information necessary to operate and secure the Services.
        </p>
        <h3>Account and identity information</h3>
        <ul>
          <li>Email address and authentication information.</li>
          <li>Username, display name, and profile information.</li>
          <li>Profile photographs and uploaded images.</li>
          <li>Account preferences and privacy settings.</li>
          <li>Account creation, login, and account status information.</li>
        </ul>
        <h3>Fitness and workout information</h3>
        <ul>
          <li>Workouts created, selected, started, and completed.</li>
          <li>
            Exercises, sets, repetitions, weights, duration, and distance.
          </li>
          <li>Workout history, personal records, and performance history.</li>
          <li>
            Training goals, experience levels, equipment, and preferences.
          </li>
          <li>
            Body measurements and other fitness information you choose to enter.
          </li>
        </ul>
        <h3>Social and community information</h3>
        <ul>
          <li>Followers, following relationships, and follow requests.</li>
          <li>Profile visibility and other social settings.</li>
          <li>Notifications and interactions with other members.</li>
          <li>
            Content and information you choose to make visible to other members.
          </li>
        </ul>
        <h3>Subscription and transaction information</h3>
        <ul>
          <li>Subscription status, plan, and billing-related records.</li>
          <li>Payment transaction references and payment status.</li>
          <li>
            Subscription dates, renewals, cancellations, and related records.
          </li>
        </ul>
        <p>
          Payment card details are processed by our payment provider, Stripe,
          rather than being stored directly by Rep Almanac, unless expressly
          stated otherwise.
        </p>
        <h3>Verification information</h3>
        <p>
          If identity or profile verification features are offered, a
          verification provider may collect information such as government
          identification documents, photographs, or selfies. Depending on the
          integration, Rep Almanac may receive verification results, status,
          reference identifiers, or other information required to administer the
          feature. The provider's own privacy policy also applies to information
          it collects directly.
        </p>
        <h3>Technical and usage information</h3>
        <ul>
          <li>IP address and general connection information.</li>
          <li>Browser, device, and operating system information.</li>
          <li>Access times, diagnostic information, and error logs.</li>
          <li>
            Security events and information used to detect abuse or unauthorized
            access.
          </li>
          <li>
            Essential cookies or similar technologies used for authentication
            and service functionality.
          </li>
        </ul>
        <p>
          The exact technical information collected can depend on your device,
          browser, settings, and the services enabled within Rep Almanac.
        </p>
      </>
    ),
  },
  {
    title: "3. How We Use Information",
    content: (
      <>
        <p>
          We use personal information for legitimate purposes connected with
          operating and improving Rep Almanac, including:
        </p>
        <ul>
          <li>Creating and maintaining user accounts.</li>
          <li>Authenticating users and protecting account access.</li>
          <li>
            Recording workouts, progress, measurements, and personal records.
          </li>
          <li>
            Generating workout suggestions based on goals and previous
            performance.
          </li>
          <li>Providing workout history, statistics, and fitness features.</li>
          <li>
            Operating profiles, followers, follow requests, and notifications.
          </li>
          <li>Managing subscriptions, payments, and account entitlements.</li>
          <li>
            Administering verification features and badges, where available.
          </li>
          <li>Responding to support requests and user inquiries.</li>
          <li>
            Detecting fraud, abuse, security incidents, and violations of our
            policies.
          </li>
          <li>Maintaining, troubleshooting, and improving the Services.</li>
          <li>Meeting legal, regulatory, and record-keeping obligations.</li>
        </ul>
        <p>
          We do not sell personal information to advertisers. We do not use
          private fitness or account information for unrelated purposes without
          an appropriate legal basis or consent where required.
        </p>
      </>
    ),
  },
  {
    title: "4. Workout Data and Automated Recommendations",
    content: (
      <>
        <p>
          Rep Almanac may use your workout history, performance records,
          training goals, experience level, and preferences to suggest workouts
          and support your fitness progress.
        </p>
        <p>
          These recommendations are generated to provide fitness guidance and
          are not medical advice, medical assessments, or a substitute for
          professional instruction.
        </p>
        <p>
          Your workout and performance information is used to provide the
          features you choose to use. We do not represent that workout data is
          anonymous merely because it is used by an automated recommendation
          feature.
        </p>
      </>
    ),
  },
  {
    title: "5. How Information Is Stored",
    content: (
      <>
        <p>
          Rep Almanac uses third-party infrastructure providers to operate the
          Services. These providers may process or store information on our
          behalf.
        </p>
        <h3>Supabase</h3>
        <p>
          We use Supabase for application services that may include user
          authentication, database storage, and profile image or file storage.
          Account information, fitness records, social information, and other
          application data may be stored in these systems.
        </p>
        <h3>Vercel</h3>
        <p>
          We use Vercel to host and deliver the Rep Almanac application. Hosting
          and infrastructure services may process technical information,
          connection data, diagnostic information, and server logs.
        </p>
        <h3>Stripe</h3>
        <p>
          We use Stripe to process payments and subscriptions. Payment
          information is handled in accordance with Stripe's security practices
          and privacy policy. Rep Almanac may receive and retain transaction
          references, subscription status, billing events, and other information
          needed to administer your account.
        </p>
        <h3>Other service providers</h3>
        <p>
          We may use additional providers for services such as identity
          verification, email delivery, security, monitoring, or other
          application functions. The providers used may change as Rep Almanac
          develops.
        </p>
        <p>
          Our providers may process information in Canada or other countries. As
          a result, information may be subject to the laws of the jurisdictions
          where the providers or their infrastructure operate. We do not
          guarantee that all information is stored exclusively in Canada.
        </p>
        <p>
          We take reasonable steps to select service providers that offer
          appropriate safeguards and to limit their access to information
          required to provide their services.
        </p>
      </>
    ),
  },
  {
    title: "6. Data Security and Protection",
    content: (
      <>
        <p>
          We use reasonable administrative, technical, and organizational
          safeguards designed to protect personal information against loss,
          theft, unauthorized access, disclosure, copying, modification, and
          destruction.
        </p>
        <p>
          Depending on the information and system involved, safeguards may
          include:
        </p>
        <ul>
          <li>Authentication and account access controls.</li>
          <li>Database and storage permissions.</li>
          <li>Encrypted connections where supported.</li>
          <li>Restricted administrative access.</li>
          <li>Security monitoring and diagnostic logging.</li>
          <li>Third-party infrastructure and payment security controls.</li>
        </ul>
        <p>
          No website, application, database, storage system, or internet
          transmission can be guaranteed to be completely secure. We cannot
          guarantee that unauthorized access, cyberattacks, data loss, or
          security incidents will never occur.
        </p>
        <p>
          If a privacy breach occurs, we will assess and respond to it in
          accordance with applicable legal requirements, including required
          notifications to affected individuals and regulators where applicable.
        </p>
      </>
    ),
  },
  {
    title: "7. Data Retention",
    content: (
      <>
        <p>
          We retain personal information only for as long as reasonably
          necessary to fulfil the purposes for which it was collected, operate
          the Services, resolve disputes, enforce our agreements, and meet
          applicable legal or regulatory obligations.
        </p>
        <p>Retention depends on the type of information and why it is held:</p>
        <ul>
          <li>
            <strong>Account information:</strong> Generally retained while your
            account remains active and for a reasonable period afterward where
            required for account administration, security, or legal obligations.
          </li>
          <li>
            <strong>Workout and fitness records:</strong> Retained while
            associated with your account so that workout history, progress, and
            recommendation features can function. These records are deleted or
            de-identified when no longer required, subject to applicable
            exceptions.
          </li>
          <li>
            <strong>Social information:</strong> Retained as necessary to
            operate profiles, relationships, requests, and notifications. Some
            records may remain temporarily in backups or be retained where
            required to address abuse, disputes, or security concerns.
          </li>
          <li>
            <strong>Payment and subscription records:</strong> Retained as
            necessary to administer subscriptions, resolve payment disputes,
            prevent fraud, and meet financial or legal record-keeping
            requirements. Stripe may separately retain information under its own
            retention practices.
          </li>
          <li>
            <strong>Security and diagnostic logs:</strong> Retained for a
            limited period appropriate to security, troubleshooting, and
            operational needs, unless longer retention is necessary to
            investigate an incident or meet a legal obligation.
          </li>
          <li>
            <strong>Support and legal records:</strong> Retained as necessary to
            respond to requests, document decisions, resolve disputes, and meet
            legal requirements.
          </li>
        </ul>
        <p>
          We periodically assess whether stored information is still required.
          When it is no longer needed, we take reasonable steps to securely
          delete it, destroy it, or irreversibly de-identify it.
        </p>
      </>
    ),
  },
  {
    title: "8. Account Closure and Data Destruction",
    content: (
      <>
        <p>
          You may request the closure of your Rep Almanac account and the
          deletion of personal information associated with it by contacting us
          using the contact information below.
        </p>
        <p>
          We may need to verify your identity before processing a deletion
          request to prevent unauthorized access or deletion.
        </p>
        <p>
          When an account deletion request is approved, we will take reasonable
          steps to:
        </p>
        <ul>
          <li>Deactivate or close the account.</li>
          <li>Delete or de-identify personal profile information.</li>
          <li>
            Delete associated workout history and body measurements where
            applicable.
          </li>
          <li>
            Remove or de-identify social information associated with the account
            where reasonably possible.
          </li>
          <li>
            Delete profile images and other user-uploaded content stored on our
            systems.
          </li>
          <li>
            Terminate or update associated subscription access as appropriate.
          </li>
          <li>
            Instruct relevant service providers to delete information where we
            control that process and deletion is available.
          </li>
        </ul>
        <p>
          Deletion from active systems may not immediately remove every copy of
          information. Information may remain temporarily in encrypted or
          access-restricted backups until those backups are overwritten or
          expire through the provider's normal backup lifecycle.
        </p>
        <p>
          We do not use backups as an ordinary source of active user
          information. Where information is restored from a backup, we will take
          reasonable steps to reapply applicable deletion requests.
        </p>
        <p>
          Certain information may need to be retained after account closure
          where required by law, necessary for tax or financial records, needed
          to resolve disputes, required to prevent fraud or abuse, or necessary
          to establish, exercise, or defend legal claims. Where retention is
          required, we will limit access and use to those purposes and delete
          the information when it is no longer needed.
        </p>
        <p>
          Deleting your Rep Almanac account does not automatically delete
          information independently held by third-party providers, such as
          Stripe or an identity verification provider. You may need to contact
          those providers directly for requests relating to information they
          control.
        </p>
      </>
    ),
  },
  {
    title: "9. Sharing and Disclosure of Information",
    content: (
      <>
        <p>
          We do not sell or rent your personal information. We may share
          information in the following circumstances:
        </p>
        <h3>Service providers</h3>
        <p>
          We share information with providers that help us operate Rep Almanac,
          including hosting, database, authentication, payment processing,
          storage, security, and verification providers. They may process
          information only as necessary to provide their services or as
          otherwise permitted by law.
        </p>
        <h3>Other Rep Almanac members</h3>
        <p>
          Information you choose to make public or share through social features
          may be visible to other members. Your profile privacy settings affect
          what other members can see. Information shared publicly may be copied,
          saved, or redistributed by others.
        </p>
        <h3>Legal and safety requirements</h3>
        <p>
          We may disclose information when reasonably necessary to comply with
          applicable law, respond to valid legal requests, protect individuals,
          investigate suspected fraud or abuse, enforce our agreements, or
          protect Rep Almanac and its users.
        </p>
        <h3>Business changes</h3>
        <p>
          If Rep Almanac is involved in a merger, acquisition, financing,
          restructuring, or sale of assets, personal information may be
          transferred as part of that transaction, subject to appropriate
          confidentiality and legal protections.
        </p>
      </>
    ),
  },
  {
    title: "10. Cookies and Similar Technologies",
    content: (
      <>
        <p>
          Rep Almanac and its infrastructure providers may use cookies or
          similar technologies that are necessary to authenticate users,
          maintain sessions, protect accounts, remember settings, and support
          essential application functionality.
        </p>
        <p>
          Your browser may allow you to block or delete cookies. However,
          disabling essential cookies may prevent some parts of Rep Almanac from
          working correctly.
        </p>
        <p>
          If additional analytics or advertising technologies are introduced,
          this policy will be updated to describe the information collected, the
          purposes, and any applicable choices or consent mechanisms.
        </p>
      </>
    ),
  },
  {
    title: "11. Your Privacy Rights",
    content: (
      <>
        <p>Depending on applicable privacy laws, you may have the right to:</p>
        <ul>
          <li>Request access to personal information we hold about you.</li>
          <li>Request correction of inaccurate or incomplete information.</li>
          <li>
            Withdraw consent where our processing relies on consent, subject to
            legal or contractual restrictions.
          </li>
          <li>
            Request deletion of personal information, subject to lawful
            retention requirements.
          </li>
          <li>
            Ask questions or raise concerns about how your information is
            handled.
          </li>
        </ul>
        <p>
          To make a request, contact us using the information below. We may ask
          for information needed to verify your identity and locate the relevant
          records. We will respond within the time required by applicable law.
        </p>
        <p>
          Some requests may be limited where the law permits or requires us to
          retain certain information.
        </p>
      </>
    ),
  },
  {
    title: "12. Children's Privacy",
    content: (
      <>
        <p>
          Rep Almanac is not intended to be used by individuals who are not
          legally permitted to use the Services under applicable law. We do not
          knowingly collect personal information from children in circumstances
          where parental or guardian consent is legally required and has not
          been obtained.
        </p>
        <p>
          If you believe a child has provided personal information to us
          improperly, please contact us so that we can review the matter and
          take appropriate action.
        </p>
      </>
    ),
  },
  {
    title: "13. Third-Party Services and Websites",
    content: (
      <>
        <p>
          Rep Almanac may link to or integrate with third-party services. Those
          services operate under their own terms and privacy policies. We are
          not responsible for the privacy, security, or data handling practices
          of independent third parties.
        </p>
        <p>
          We encourage you to review the privacy policies of any third-party
          service you use through Rep Almanac, including payment and
          verification providers.
        </p>
      </>
    ),
  },
  {
    title: "14. Changes to This Policy",
    content: (
      <>
        <p>
          We may update this Privacy Policy as Rep Almanac changes, new features
          are introduced, service providers change, or legal requirements
          evolve.
        </p>
        <p>
          The updated version will be published on this page with a revised
          “Last Updated” date. Where required by law, we will provide additional
          notice or obtain consent before making material changes to how
          personal information is used.
        </p>
      </>
    ),
  },
  {
    title: "15. Contact Us",
    content: (
      <>
        <p>
          If you have questions, concerns, or requests relating to this Privacy
          Policy or your personal information, contact:
        </p>
        <p>
          <strong>Rep Almanac Privacy Contact</strong>
          <br />
          Email: syntrafit@gmail.com
          <br />
          Operator: Rep Almanac
          <br />
          Location: Ontario, Canada
        </p>
      </>
    ),
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className='min-h-screen bg-[#070707] px-5 py-12 text-white sm:px-8'>
      <div className='mx-auto max-w-4xl'>
        <Link
          href='/'
          className='mb-10 inline-flex items-center text-sm text-white/50 transition hover:text-white'
        >
          ← Back to Rep Almanac
        </Link>

        <header className='mb-12 border-b border-white/10 pb-8'>
          <p className='mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-[#8B5CF6]'>
            Rep Almanac
          </p>
          <h1 className='text-4xl font-bold tracking-tight sm:text-5xl'>
            Privacy Policy
          </h1>
          <p className='mt-4 text-sm text-white/50'>
            Effective Date: December 26, 2026
          </p>
          <p className='mt-1 text-sm text-white/50'>
            Last Updated: December 26, 2026
          </p>
          <p className='mt-6 max-w-3xl leading-7 text-white/70'>
            Your privacy matters. This policy explains what information Rep
            Almanac collects, how we use it, where it is stored, when it may be
            shared, how long it is retained, and how it is deleted.
          </p>
        </header>

        <div className='space-y-10'>
          {sections.map((section) => (
            <section
              key={section.title}
              className='border-b border-white/10 pb-9 last:border-0'
            >
              <h2 className='mb-5 text-xl font-semibold tracking-tight text-white sm:text-2xl'>
                {section.title}
              </h2>
              <div className='space-y-4 text-[15px] leading-7 text-white/70 [&_h3]:pt-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-white [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:font-semibold [&_strong]:text-white [&_ul]:space-y-2'>
                {section.content}
              </div>
            </section>
          ))}
        </div>

        <footer className='mt-12 border-t border-white/10 pt-8'>
          <div className='flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/50'>
            <Link
              href='/terms'
              className='transition hover:text-white'
            >
              Terms of Service
            </Link>
            <Link
              href='/acceptable-use'
              className='transition hover:text-white'
            >
              Acceptable Use Policy
            </Link>
            <Link
              href='/'
              className='transition hover:text-white'
            >
              Home
            </Link>
          </div>
          <p className='mt-6 text-xs text-white/30'>
            © {new Date().getFullYear()} Rep Almanac. All rights reserved.
          </p>
        </footer>
      </div>
    </main>
  );
}
