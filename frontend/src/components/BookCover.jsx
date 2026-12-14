import { useState, useEffect } from "react";
import { API_BASE_URL } from "../api";
import "./BookCover.css";
import iconBookmark from "../assets/icons/icon_bookmark.png";

const CATEGORY_CLASS = {
  "Self-Help": "self-help",
  Fiction: "fiction",
  Science: "science",
  History: "history",
  Technology: "technology",
  Business: "business",
  General: "general",
};

const SIZE_CLASS = {
  sm: "sm",
  md: "md",
  lg: "lg",
};

export default function BookCover({
  title,
  coverImage,
  category,
  size = "md",
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverImage]);

  const displayTitle = title?.trim() || "Tanpa Judul";
  const sizeClass = SIZE_CLASS[size] || SIZE_CLASS.md;

  if (coverImage && !imgFailed) {
    const imageSrc = coverImage.startsWith("http")
      ? coverImage
      : `${API_BASE_URL}${coverImage}`;

    return (
      <div className={`book-cover book-cover--${sizeClass} book-cover--image`}>
        <img
          className="book-cover__image"
          src={imageSrc}
          alt={displayTitle}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  const categoryClass = CATEGORY_CLASS[category] || CATEGORY_CLASS.General;

  return (
    <div
      className={`book-cover book-cover--${sizeClass} book-cover--${categoryClass}`}
      role="img"
      aria-label={`Sampul buku ${displayTitle}`}>
      <span className="book-cover__title">{displayTitle}</span>
      <span className="book-cover__bookmark" aria-hidden="true">
        <img src={iconBookmark} alt="Logo Bookmark" />
      </span>
    </div>
  );
}
