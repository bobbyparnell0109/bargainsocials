import { Link } from 'react-router-dom'
import { useTerms } from '@/context/TermsContext'
import { PolicyLayout, PolicySection } from './policy-shared'

export function TermsPage() {
  const { accepted, open } = useTerms()

  return (
    <PolicyLayout
      title="Terms & Conditions"
      intro="These terms cover your use of Bargain Bay. By using the site, creating an account, posting a bargain or leaving a comment, you agree to them."
      updated="17 August 2026"
      footer={
        !accepted && (
          <button type="button" className="btn-primary" onClick={open}>
            Read and accept the guidelines
          </button>
        )
      }
    >
      <PolicySection title="1. Who we are">
        <p>
          Bargain Bay is a community website where members of the public in the UK share deals
          and discounts they have found — online, in store, at car boot sales and on
          Facebook Marketplace. We host the discussion; we do not sell anything ourselves.
        </p>
      </PolicySection>

      <PolicySection title="2. Your account">
        <p>
          You must be 16 or over to create an account. You are responsible for keeping your
          password safe and for everything posted from your account. Give us accurate
          information when you sign up, and do not impersonate anyone else.
        </p>
        <p>
          You must tick “I agree” when you create your account. We record the date and time of
          that acceptance against your profile. Until you have accepted, you cannot submit a
          post or a comment.
        </p>
      </PolicySection>

      <PolicySection title="3. What you may post">
        <p>
          Everything you post must follow our{' '}
          <Link to="/guidelines" className="font-semibold text-bay-700 underline">
            Community Guidelines
          </Link>
          . In short: this is a family friendly site, the bargains must be genuine, and the
          goods must be legal.
        </p>
        <p>
          You keep ownership of what you post. By posting, you give us a non-exclusive,
          royalty-free licence to display, store and distribute that content on Bargain Bay,
          and you confirm you have the right to share it — including any photographs.
        </p>
      </PolicySection>

      <PolicySection title="4. Deals are posted by members, not by us">
        <p>
          Prices, availability and the accuracy of any listing are the responsibility of the
          member who posted them and of the retailer. We do not check every deal. Always
          confirm the price and the terms with the seller before you buy.
        </p>
        <p>
          We are not a party to any transaction between you and a retailer or a private
          seller, and we cannot help with refunds, faulty goods or delivery problems.
        </p>
      </PolicySection>

      <PolicySection title="5. Moderation and removal">
        <p>
          We may remove any post or comment, and suspend or delete any account, where we
          reasonably believe our guidelines have been broken. Members can report content using
          the report button, which sends the item to our moderation queue.
        </p>
        <p>
          We aim to be proportionate: a first minor breach usually means the post is removed.
          Scams, illegal goods and abuse of other members result in the account being removed.
        </p>
      </PolicySection>

      <PolicySection title="6. Voting and reputation">
        <p>
          Each member gets one vote per bargain, which you can change or withdraw at any time.
          Reputation points are the sum of the votes your posts have received. Manipulating
          votes — with multiple accounts, or by asking others to vote in a coordinated way —
          is not allowed.
        </p>
      </PolicySection>

      <PolicySection title="7. Your data">
        <p>
          We store your email address, your username, anything you post and the timestamp of
          your acceptance of these terms. Authentication and storage are provided by Supabase.
          You can ask us to delete your account and your content at any time.
        </p>
      </PolicySection>

      <PolicySection title="8. Liability">
        <p>
          Bargain Bay is provided “as is”. To the extent permitted by law, we are not liable
          for any loss arising from a deal you found here, from content posted by other
          members, or from the site being unavailable. Nothing in these terms limits liability
          that cannot be limited by law.
        </p>
      </PolicySection>

      <PolicySection title="9. Changes">
        <p>
          We may update these terms. If we make a material change we will ask you to accept
          the updated version the next time you visit.
        </p>
      </PolicySection>
    </PolicyLayout>
  )
}
