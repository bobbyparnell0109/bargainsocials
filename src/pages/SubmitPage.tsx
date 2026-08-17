import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { POST_IMAGE_BUCKET, supabase } from '@/lib/supabase'
import { useAuth } from '@/context/AuthContext'
import { useTerms } from '@/context/TermsContext'
import { useCategories } from '@/hooks/useCategories'
import { SOURCE_TYPES } from '@/lib/constants'
import { calculateDiscount, classNames, formatPrice, parsePrice } from '@/lib/format'
import { DiscountBadge } from '@/components/Badges'
import { Spinner } from '@/components/ui/Feedback'
import { CloseIcon, ImageIcon } from '@/components/ui/Icons'
import type { SourceType } from '@/lib/database.types'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export function SubmitPage() {
  const { user, profile } = useAuth()
  const { accepted, requireAcceptance } = useTerms()
  const { categories } = useCategories()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [price, setPrice] = useState('')
  const [originalPrice, setOriginalPrice] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [sourceType, setSourceType] = useState<SourceType>('online')
  const [sourceUrl, setSourceUrl] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const discount = useMemo(
    () => calculateDiscount(parsePrice(price), parsePrice(originalPrice)),
    [price, originalPrice],
  )

  const saving = formatPrice(
    (() => {
      const now = parsePrice(price)
      const was = parsePrice(originalPrice)
      if (now === null || was === null || was <= now) return null
      return Math.round((was - now) * 100) / 100
    })(),
  )

  function handleImageChange(file: File | null) {
    if (!file) {
      setImageFile(null)
      setImagePreview(null)
      return
    }

    if (!file.type.startsWith('image/')) {
      setError('That file is not an image.')
      return
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError('Images need to be under 5 MB.')
      return
    }

    setError(null)
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  async function uploadImage(file: File, userId: string): Promise<string> {
    const extension = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
    // Storage policies only allow writes inside a folder named after the user.
    const path = `${userId}/${crypto.randomUUID()}.${extension}`

    const { error: uploadError } = await supabase.storage
      .from(POST_IMAGE_BUCKET)
      .upload(path, file, { cacheControl: '3600', upsert: false })

    if (uploadError) throw uploadError

    const { data } = supabase.storage.from(POST_IMAGE_BUCKET).getPublicUrl(path)
    return data.publicUrl
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (!user) {
      navigate('/login')
      return
    }

    // Terms gate — the RLS policy enforces this too, this is the friendly half.
    if (!requireAcceptance()) return

    const trimmedTitle = title.trim()
    const trimmedDescription = description.trim()

    if (trimmedTitle.length < 6) {
      setError('Give your bargain a title of at least 6 characters.')
      return
    }
    if (trimmedDescription.length < 10) {
      setError('Add a short description so people know what the deal is.')
      return
    }

    const parsedPrice = parsePrice(price)
    const parsedOriginal = parsePrice(originalPrice)

    if (price.trim() && parsedPrice === null) {
      setError('That price does not look right.')
      return
    }
    if (originalPrice.trim() && parsedOriginal === null) {
      setError('That original price does not look right.')
      return
    }
    if (parsedPrice !== null && parsedOriginal !== null && parsedOriginal < parsedPrice) {
      setError('The original price should be higher than the bargain price.')
      return
    }

    let normalisedUrl: string | null = null
    if (sourceUrl.trim()) {
      try {
        const parsed = new URL(
          sourceUrl.trim().startsWith('http') ? sourceUrl.trim() : `https://${sourceUrl.trim()}`,
        )
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error('bad')
        normalisedUrl = parsed.toString()
      } catch {
        setError('That link does not look like a valid web address.')
        return
      }
    }

    setSubmitting(true)
    setError(null)

    try {
      let imageUrl: string | null = null
      if (imageFile) imageUrl = await uploadImage(imageFile, user.id)

      const { data, error: insertError } = await supabase
        .from('posts')
        .insert({
          user_id: user.id,
          title: trimmedTitle,
          description: trimmedDescription,
          price: parsedPrice,
          original_price: parsedOriginal,
          source_type: sourceType,
          source_url: normalisedUrl,
          image_url: imageUrl,
          category_id: categoryId || null,
          expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
        })
        .select('id')
        .single()

      if (insertError) throw insertError

      navigate(`/post/${data.id}`)
    } catch (caught) {
      console.error('Failed to post bargain', caught)
      setError(
        caught instanceof Error
          ? `We could not post that: ${caught.message}`
          : 'We could not post that. Please try again.',
      )
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink-950">Post a bargain</h1>
        <p className="mt-0.5 text-sm text-ink-500">
          Share something genuinely good. Fake discounts get removed.
        </p>
      </div>

      {!accepted && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p className="font-bold">Accept the community guidelines first</p>
          <p className="mt-0.5">
            You need to agree to the rules before posting.{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => requireAcceptance()}
            >
              Read and accept them
            </button>
            .
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card flex flex-col gap-5 p-4 sm:p-5">
        <div>
          <label className="label" htmlFor="title">
            Title
          </label>
          <input
            id="title"
            className="input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={140}
            placeholder="e.g. Ninja Air Fryer 5.2L — £79 at Argos (was £149)"
            required
          />
          <p className="form-hint">{title.length}/140 — say what it is and where.</p>
        </div>

        <div>
          <label className="label" htmlFor="description">
            Description
          </label>
          <textarea
            id="description"
            className="input min-h-[110px] resize-y"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={4000}
            placeholder="What is the deal, who is it good for, and is there a catch? Include the store, any code needed, and how long it lasts."
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="price">
              Price
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400">
                £
              </span>
              <input
                id="price"
                className="input pl-7"
                inputMode="decimal"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="79.00"
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="original-price">
              Original price
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400">
                £
              </span>
              <input
                id="original-price"
                className="input pl-7"
                inputMode="decimal"
                value={originalPrice}
                onChange={(event) => setOriginalPrice(event.target.value)}
                placeholder="149.00"
              />
            </div>
          </div>
        </div>

        {discount !== null && discount > 0 && (
          <div className="flex items-center gap-3 rounded-xl bg-bay-50 px-4 py-3">
            <DiscountBadge percent={discount} />
            <p className="text-sm font-semibold text-bay-900">
              That is a saving of {saving}. Nice one.
            </p>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="category">
              Category
            </label>
            <select
              id="category"
              className="input"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Choose a category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="source-type">
              Where did you find it?
            </label>
            <select
              id="source-type"
              className="input"
              value={sourceType}
              onChange={(event) => setSourceType(event.target.value as SourceType)}
            >
              {SOURCE_TYPES.map((source) => (
                <option key={source.value} value={source.value}>
                  {source.emoji} {source.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="source-url">
            Link <span className="font-normal text-ink-400">(optional)</span>
          </label>
          <input
            id="source-url"
            className="input"
            value={sourceUrl}
            onChange={(event) => setSourceUrl(event.target.value)}
            placeholder="https://www.argos.co.uk/..."
          />
          <p className="form-hint">No referral or affiliate links, please.</p>
        </div>

        <div>
          <label className="label" htmlFor="expires-at">
            Ends on <span className="font-normal text-ink-400">(optional)</span>
          </label>
          <input
            id="expires-at"
            type="datetime-local"
            className="input"
            value={expiresAt}
            onChange={(event) => setExpiresAt(event.target.value)}
          />
          <p className="form-hint">Adding an end date puts your deal in “Expiring Soon”.</p>
        </div>

        <div>
          <span className="label">
            Photo <span className="font-normal text-ink-400">(optional)</span>
          </span>

          {imagePreview ? (
            <div className="relative inline-block">
              <img
                src={imagePreview}
                alt="Selected preview"
                className="h-40 w-40 rounded-xl object-cover ring-1 ring-ink-200"
              />
              <button
                type="button"
                onClick={() => {
                  handleImageChange(null)
                  if (fileInputRef.current) fileInputRef.current.value = ''
                }}
                className="absolute -right-2 -top-2 rounded-full bg-ink-950 p-1.5 text-white shadow-sm"
                aria-label="Remove image"
              >
                <CloseIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <label
              className={classNames(
                'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl',
                'border-2 border-dashed border-ink-200 px-4 py-8 text-center transition hover:border-bay-400 hover:bg-bay-50/40',
              )}
            >
              <ImageIcon className="h-7 w-7 text-ink-400" />
              <span className="text-sm font-semibold text-ink-700">Add a photo</span>
              <span className="text-xs text-ink-400">JPG, PNG, WEBP or GIF — up to 5 MB</span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) => handleImageChange(event.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>

        {error && <p className="form-error">{error}</p>}

        <div className="flex flex-col gap-3 border-t border-ink-100 pt-4 sm:flex-row-reverse">
          <button
            type="submit"
            className="btn-primary flex-1 py-3 text-base"
            disabled={submitting || !accepted}
          >
            {submitting && <Spinner className="h-5 w-5" />}
            {submitting ? 'Posting…' : 'Post bargain'}
          </button>
          <Link to="/" className="btn-secondary flex-1 py-3">
            Cancel
          </Link>
        </div>

        <p className="text-center text-xs text-ink-400">
          Posting as <span className="font-semibold text-ink-600">{profile?.username}</span>. By
          posting you confirm this is a genuine bargain and follows the{' '}
          <Link to="/guidelines" className="underline">
            community guidelines
          </Link>
          .
        </p>
      </form>
    </div>
  )
}
