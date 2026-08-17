import type { ReportReason, SourceType } from './database.types'

export const TERMS_STORAGE_KEY = 'bargain-bay:terms-accepted:v1'

export const SOURCE_TYPES: {
  value: SourceType
  label: string
  short: string
  emoji: string
}[] = [
  { value: 'online', label: 'Online', short: 'Online', emoji: '🛒' },
  { value: 'carboot', label: 'Car Boot Sale', short: 'Car Boot', emoji: '🚗' },
  { value: 'marketplace', label: 'Facebook Marketplace', short: 'Marketplace', emoji: '📱' },
  { value: 'instore', label: 'In Store', short: 'In Store', emoji: '🏬' },
  { value: 'other', label: 'Other', short: 'Other', emoji: '✨' },
]

export function sourceMeta(value: SourceType) {
  return SOURCE_TYPES.find((s) => s.value === value) ?? SOURCE_TYPES[4]
}

export type SortKey = 'hot' | 'new' | 'expiring' | 'discussed'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'hot', label: 'Hot' },
  { value: 'new', label: 'Newest' },
  { value: 'expiring', label: 'Expiring Soon' },
  { value: 'discussed', label: 'Most Discussed' },
]

export const REPORT_REASONS: { value: ReportReason; label: string; hint: string }[] = [
  { value: 'spam', label: 'Spam or self promotion', hint: 'Repeated posts, referral links, advertising.' },
  { value: 'offensive', label: 'Offensive or inappropriate', hint: 'Adult, violent, hateful or abusive content.' },
  { value: 'scam', label: 'Scam or fake discount', hint: 'Misleading pricing, counterfeit or illegal goods.' },
  { value: 'other', label: 'Something else', hint: 'Anything that breaks the community guidelines.' },
]

/**
 * The short rules shown in the first-visit modal. The full policy lives on
 * /terms and /guidelines.
 */
export const COMMUNITY_RULES: { title: string; body: string }[] = [
  {
    title: 'Family friendly only',
    body: 'No offensive, adult, violent or discriminatory content. Anyone should be able to scroll this site with their kids nearby.',
  },
  {
    title: 'No scams or fake discounts',
    body: 'No made-up "was" prices, no misleading pricing and nothing designed to trick other members.',
  },
  {
    title: 'Nothing stolen, counterfeit or illegal',
    body: 'Car boot and Marketplace finds are welcome, but knock-offs, stolen goods and illegal items are not.',
  },
  {
    title: 'No spam or excessive self promotion',
    body: 'Share bargains, not adverts. Referral links and repeat posting of your own shop will be removed.',
  },
  {
    title: 'Be respectful in comments',
    body: 'Disagree with the deal, never the person. No harassment, no abuse, no pile-ons.',
  },
  {
    title: 'Genuine bargains only',
    body: 'Post things you would genuinely tell a mate about. If it is not actually a saving, it does not belong here.',
  },
]
