import { Link } from 'react-router-dom';

function Terms() {
  return (
    <div className="container legal-page">
      <Link to="/" className="legal-back">← Back to Leaderboard</Link>
      <article className="legal-card">
        <p className="legal-kicker">ApexDial · Legal</p>
        <h1>Terms of Service</h1>
        <p className="legal-updated">Last updated: December 20, 2026</p>

        <section>
          <h2>1. Using ApexDial</h2>
          <p>
            ApexDial is a community-curated horology leaderboard and discussion space.
            By accessing or using <a href="https://apexdial.com">apexdial.com</a>, you
            agree to these terms.
          </p>
        </section>

        <section>
          <h2>2. Accounts & Votes</h2>
          <p>
            You are responsible for maintaining the security of your account. Please do
            not create duplicate accounts to manipulate watch rankings, spam submissions,
            or abuse the platform. We may remove abusive accounts or entries.
          </p>
        </section>

        <section>
          <h2>3. User-Submitted Content & Photos</h2>
          <p>
            By submitting watch details, reviews, or wristshot photographs, you confirm
            that you own the photo or have permission to share it, and you grant ApexDial
            a non-exclusive, royalty-free license to host and display that content on the
            platform. Do not upload copyrighted product press photos without permission.
          </p>
          <p>
            Seed catalog photographs remain attributed to their respective Wikimedia
            Commons authors and Creative Commons licenses.
          </p>
        </section>

        <section>
          <h2>4. Availability & Disclaimer</h2>
          <p>
            ApexDial is provided &ldquo;as is&rdquo; without warranties of any kind.
            Watch specifications, prices, and community rankings are informational only.
          </p>
        </section>

        <section>
          <h2>5. Contact</h2>
          <p>
            For takedown requests, copyright questions, or general inquiries, email{' '}
            <a href="mailto:apexdial1@gmail.com">apexdial1@gmail.com</a>. Read our{' '}
            <Link to="/privacy">Privacy Policy</Link>.
          </p>
        </section>
      </article>
    </div>
  );
}

export default Terms;
