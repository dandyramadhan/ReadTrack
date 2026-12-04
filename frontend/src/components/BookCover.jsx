import { API_BASE_URL } from '../api'
import './BookCover.css'

const CATEGORY_CLASS = {
  'Self-Help': 'self-help',
  Fiction: 'fiction',
  History: 'history',
  Technology: 'technology',
  General: 'general',
}

const SIZE_CLASS = {
  sm: 'sm',
  md: 'md',
  lg: 'lg',
}

export default function BookCover({ title, coverImage, category, size = 'md' }) {
  const displayTitle = title?.trim() || 'Tanpa Judul'
  const sizeClass = SIZE_CLASS[size] || SIZE_CLASS.md

  if (coverImage) {
    return (
      <div className={`book-cover book-cover--${sizeClass} book-cover--image`}>
        <img
          className="book-cover__image"
          src={`${API_BASE_URL}${coverImage}`}
          alt={displayTitle}
          loading="lazy"
        />
      </div>
    )
  }

  const categoryClass = CATEGORY_CLASS[category] || CATEGORY_CLASS.General

  return (
    <div
      className={`book-cover book-cover--${sizeClass} book-cover--${categoryClass}`}
      role="img"
      aria-label={`Sampul buku ${displayTitle}`}
    >
      <span className="book-cover__title">{displayTitle}</span>
      <span className="book-cover__bookmark" aria-hidden="true">
        <svg viewBox="0 0 24 24" focusable="false">
          <path
            d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z"
            fill="currentColor"
          />
        </svg>
      </span>
    </div>
  )
}
