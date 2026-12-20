import { Link } from 'react-router-dom';

function Privacy() {
  return (
    <div className="container legal-page">
      <Link to="/" className="legal-back">← Back to Leaderboard</Link>
      <article className="legal-card">
        <p className="legal-kicker">ApexDial · Legal</p>
        <h1>Privacy Policy</h1>
        <p className="legal-updated">Last updated: December 20, 2026</p>

        <section>
          <h2>1. What We Collect</h2>
          <p>
            You can browse the ApexDial watch leaderboard, search, filter, and take the
            horology quiz without creating an account. If you choose to sign in (via email
            or Google Sign-In) to vote, submit watches, or write reviews, we collect only:
          </p>
          <ul>
            <li>Your email address and chosen username (for account identification).</li>
            <li>If you use Google Sign-In, basic profile info returned by Google (<code>email</code>, <code>profile</code>, and <code>openid</code>).</li>
            <li>Content you submit: upvotes/downvotes, watch entries, reviews, and uploaded wristshot images.</li>
          </ul>
        </section>

        <section>
          <h2>2. How We Use Your Data</h2>
          <p>We use this information solely to operate ApexDial:</p>
          <ul>
            <li>Authenticate your session and let you cast one vote per watch.</li>
            <li>Display your public username alongside watches, reviews, and photos you submit.</li>
            <li>Prevent abuse and enforce basic rate limits.</li>
          </ul>
          <p>
            We do not sell your personal information, serve targeted ads, or share your
            Google account data with third parties for marketing.
          </p>
        </section>

        <section>
          <h2>3. Cookies & Storage</h2>
          <p>
            ApexDial uses an essential HTTP-only session cookie to keep you signed in.
            Uploaded wristshot images are stored in Cloudflare R2 object storage, and
            application data is stored in PostgreSQL (Neon).
          </p>
        </section>

        <section>
          <h2>4. Google API Services User Data</h2>
          <p>
            ApexDial&apos;s use of information received from Google APIs adheres to the Google
            API Services User Data Policy, including the Limited Use requirements. We only
            request the minimum scopes needed to sign you in (<code>openid</code>,{' '}
            <code>email</code>, and <code>profile</code>).
          </p>
        </section>

        <section>
          <h2>5. Your Choices & Deletion</h2>
          <p>
            You may stop using ApexDial at any time. To request deletion of your account
            and associated personal data, email us at{' '}
            <a href="mailto:apexdial1@gmail.com">apexdial1@gmail.com</a>.
          </p>
        </section>

        <section>
          <h2>6. Contact</h2>
          <p>
            Questions about this Privacy Policy? Contact{' '}
            <a href="mailto:apexdial1@gmail.com">apexdial1@gmail.com</a>. See also our{' '}
            <Link to="/terms">Terms of Service</Link>.
          </p>
        </section>
      </article>
    </div>
  );
}

export default Privacy;
