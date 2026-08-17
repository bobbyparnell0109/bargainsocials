import { Link } from 'react-router-dom'
import { useTerms } from '@/context/TermsContext'
import { PolicyLayout, PolicySection } from './policy-shared'

export function GuidelinesPage() {
  const { accepted, open } = useTerms()

  return (
    <PolicyLayout
      title="Community Guidelines"
      intro="Bargain Bay is a family friendly community. These are the rules everyone agrees to, written plainly so there is no confusion about what is and is not allowed."
      updated="17 August 2026"
      footer={
        !accepted && (
          <button type="button" className="btn-primary" onClick={open}>
            Accept and continue
          </button>
        )
      }
    >
      <PolicySection title="Keep it family friendly">
        <p>
          Assume a child is looking over someone&apos;s shoulder while they scroll. That means
          no adult or sexual content, no graphic violence, no gore, and nothing designed to
          shock.
        </p>
        <p>
          Discriminatory content is never allowed. Anything targeting people because of race,
          religion, nationality, sex, gender identity, sexual orientation, disability or age
          will be removed and the account suspended.
        </p>
      </PolicySection>

      <PolicySection title="No scams, fake discounts or misleading pricing">
        <p>
          The “was” price must be a price the item was genuinely sold at recently — not an
          inflated RRP chosen to make the saving look bigger. Do not invent discount
          percentages.
        </p>
        <p>
          No phishing links, no “too good to be true” listings designed to collect card
          details, and no deliberately misleading titles. If a deal needs a code, a minimum
          spend or a membership, say so in the description.
        </p>
      </PolicySection>

      <PolicySection title="Nothing stolen, counterfeit or illegal">
        <p>
          Car boot and Marketplace finds are welcome — that is half the fun. What is not
          welcome: goods you know or suspect to be stolen, counterfeit or replica branded
          items, and anything that cannot legally be sold to the public.
        </p>
        <p>
          That includes weapons, prescription medicines, tobacco and vapes sold privately,
          alcohol sold without a licence, live animals, and anything age-restricted being
          offered without checks.
        </p>
      </PolicySection>

      <PolicySection title="No spam or excessive self promotion">
        <p>
          Do not post the same bargain more than once, and do not post a stream of deals from
          one retailer to farm reputation. No affiliate or referral links — if we find a
          tracking link in a post it gets removed.
        </p>
        <p>
          Selling your own stock is not what this site is for. An occasional post about
          something you are personally selling is fine; a shop front is not.
        </p>
      </PolicySection>

      <PolicySection title="Be respectful in the comments">
        <p>
          Criticise the deal, never the person. No harassment, no name calling, no pile-ons,
          no unsolicited private contact with other members, and no posting anyone&apos;s
          personal details.
        </p>
        <p>
          Disagreement is welcome and useful — “I saw this £10 cheaper at Home Bargains” helps
          everyone. Being rude about someone&apos;s find does not.
        </p>
      </PolicySection>

      <PolicySection title="Genuine bargains only">
        <p>
          Post things you would actually tell a friend about. A full-price item is not a
          bargain, and neither is a 2% reduction on something nobody wants. If there is no
          real saving, it does not belong in the feed.
        </p>
        <p>
          Add an end date if the deal is time limited, and mark it clearly if stock is very
          local — “three left in the Sheffield store” saves people a wasted trip.
        </p>
      </PolicySection>

      <PolicySection title="Reporting and enforcement">
        <p>
          Every post and comment has a report button. Choose a reason — spam, offensive, scam
          or something else — and our moderators will review it. Reports are private; the
          person you report is not told who reported them.
        </p>
        <p>
          Moderators can remove posts and comments and suspend accounts. Serious breaches —
          scams, illegal goods, abuse — mean an immediate ban. Read the{' '}
          <Link to="/terms" className="font-semibold text-bay-700 underline">
            Terms &amp; Conditions
          </Link>{' '}
          for the full detail.
        </p>
      </PolicySection>
    </PolicyLayout>
  )
}
