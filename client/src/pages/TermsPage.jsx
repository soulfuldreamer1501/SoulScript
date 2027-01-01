import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export default function TermsPage() {
  const lastUpdated = 'January 1, 2027';

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink transition-colors mb-8"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>

      <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10 shadow-card space-y-8 animate-fade-up">
        <header className="space-y-3 border-b border-line pb-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
            <ShieldCheck className="h-3.5 w-3.5" />
            Terms &amp; Conditions
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-ink">
            SoulScript Terms of Service
          </h1>
          <p className="text-xs text-muted">Last updated: {lastUpdated}</p>
        </header>

        <div className="space-y-6 text-sm leading-relaxed text-ink/90">
          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">1. Acceptance of Terms</h2>
            <p className="text-muted">
              By creating an account, accessing, or using the SoulScript website or Android app,
              you agree to these Terms &amp; Conditions. If you do not agree, please do not use the
              service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">2. Your Account</h2>
            <p className="text-muted">
              You are responsible for keeping your account credentials secure and for activity
              carried out under your username. You must provide accurate information and choose a
              respectful username that does not impersonate others.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">3. Your Stories &amp; Voice Notes</h2>
            <p className="text-muted">
              You retain ownership of the original stories, comments, profile details, and voice
              notes you create on SoulScript. By publishing content publicly, you grant SoulScript
              a non-exclusive license to host, store, display, and play that content to other users
              as part of the platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">4. Community Guidelines</h2>
            <p className="text-muted">
              SoulScript is a safe space for thoughtful storytelling. You agree not to post content
              that is unlawful, abusive, hateful, sexually explicit, harassing, spam, or that
              infringes someone else&apos;s copyright or privacy. We may remove content or suspend
              accounts that violate these guidelines.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">5. Privacy &amp; Permissions</h2>
            <p className="text-muted">
              We only request device permissions when needed for features you choose to use—such as
              microphone access for recording a voice note and notification access for activity
              alerts and optional daily writing prompts. You can revoke permissions anytime in your
              device or browser settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">6. AI Writing Tools</h2>
            <p className="text-muted">
              SoulScript offers optional grammar-checking and text-enhancement tools. Suggestions
              are provided as assistance only—you are responsible for reviewing and approving any
              content before publishing.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">7. Availability &amp; Deletion</h2>
            <p className="text-muted">
              We strive to keep SoulScript reliable, but the service is provided &ldquo;as is&rdquo;
              without warranties of uninterrupted availability. You can delete your stories, voice
              notes, or your entire account at any time from your profile settings.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-display text-xl font-semibold text-ink">8. Changes to These Terms</h2>
            <p className="text-muted">
              We may update these Terms from time to time as SoulScript grows. Continued use of the
              app or website after updates means you accept the revised Terms.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
