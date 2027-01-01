import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/Button'
import { useDocumentMeta } from '../lib/meta'

export function Privacy() {
  useDocumentMeta({ title: 'Privacy', description: 'What dontbe.online stores, and what it does not.' })

  return (
    <div className="container-page py-10 md:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="label mb-3 text-ink/45">Small print</p>
        <h1 className="font-display text-[clamp(2.4rem,6vw,4rem)] leading-[0.95] font-medium tracking-[-0.04em]">
          Privacy, briefly.
        </h1>
        <p className="mt-4 text-sm leading-6 text-ink/55">
          Last updated: December 2026. This is the MVP policy, written to be read.
        </p>

        <div className="prose-editorial mt-8 space-y-8">
          <section>
            <h2 className="font-display text-xl">What we store</h2>
            <p>
              Your email address, username, display name, optional bio and avatar,
              the activities you complete, the points you earn, and the photo you
              submit as proof. We also keep a session token so you stay signed in.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Where it lives</h2>
            <p>
              In production, accounts and data are stored in Supabase (PostgreSQL and
              Storage). In the demo build, everything stays in your own browser using
              local storage and IndexedDB. Nothing in the demo build is uploaded
              anywhere.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Your photos</h2>
            <p>
              Completion photos are taken through the device camera and stored in a
              private bucket. They appear on your profile while it is public, and on
              any completion page you share. You can make a single completion private
              from its own page; the link then stops working for everyone else. Photos
              are re-encoded in the browser before upload, which removes location
              metadata.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Public and private</h2>
            <p>
              Profiles are public by default. You can turn your profile off in
              settings, which hides your profile page and your completions from other
              people. Individual completions can also be made private from their own
              page. A private profile does not delete your data.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Cookies and analytics</h2>
            <p>
              We use local storage for your session. Production may use privacy-friendly
              page analytics without advertising cookies. We do not sell data, and
              there is no ad network here.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Deleting your data</h2>
            <p>
              Self-serve account deletion is not part of the MVP. Email{' '}
              <a href="mailto:hello@dontbe.online" className="underline underline-offset-4">
                hello@dontbe.online
              </a>{' '}
              from the address on your account and we will remove your profile,
              completions and photos.
            </p>
          </section>
        </div>

        <Link to="/" className={`${buttonStyles('outline', 'sm')} mt-10`}>
          Back to the site
        </Link>
      </div>
    </div>
  )
}

export function Terms() {
  useDocumentMeta({ title: 'Terms', description: 'The rules for using dontbe.online.' })

  return (
    <div className="container-page py-10 md:py-16">
      <div className="mx-auto max-w-2xl">
        <p className="label mb-3 text-ink/45">Small print</p>
        <h1 className="font-display text-[clamp(2.4rem,6vw,4rem)] leading-[0.95] font-medium tracking-[-0.04em]">
          Terms, honestly.
        </h1>
        <p className="mt-4 text-sm leading-6 text-ink/55">
          Last updated: December 2026. The short version: go outside, be careful, be
          decent.
        </p>

        <div className="prose-editorial mt-8 space-y-8">
          <section>
            <h2 className="font-display text-xl">Do things at your own risk</h2>
            <p>
              dontbe.online suggests activities. It does not supervise them. You are
              responsible for your own safety, your fitness, the weather, local laws
              and the people around you. Do not trespass, break anything, or do
              anything you are not capable of doing safely.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Points are not money</h2>
            <p>
              Points are a record of things you did. They have no cash value, cannot
              be transferred, and can be corrected if something goes wrong. One
              completion per user per activity in the MVP.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Your content</h2>
            <p>
              You keep ownership of your photos and words. By submitting a completion,
              you give us permission to store the photo and show it on your profile or
              a share link, according to your privacy settings.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">Be a person</h2>
            <p>
              Do not upload other people’s photos, impersonate someone, or use the site
              to harass anyone. Do not try to game the points system. We can remove
              content or accounts that make the place worse.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl">No promises</h2>
            <p>
              The site is provided as-is. It may be unavailable, lose a photo, or
              change. Do not rely on it as a backup for anything important.
            </p>
          </section>
        </div>

        <Link to="/" className={`${buttonStyles('outline', 'sm')} mt-10`}>
          Back to the site
        </Link>
      </div>
    </div>
  )
}
