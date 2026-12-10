function BlogPhotoPlaceholder({ label, image, featured = false }) {
  if (image) {
    return (
      <img
        src={image}
        alt={label}
        loading="lazy"
        className={`w-full rounded-xl object-cover ${featured ? 'aspect-[16/8] min-h-44' : 'aspect-[4/3]'}`}
      />
    )
  }

  return (
    <div
      role="img"
      aria-label={`Photo placeholder: ${label}`}
      className={`flex items-center justify-center rounded-xl border border-dashed border-[#d9c6af] bg-[#f4ece2] text-xs font-medium text-[#9b8067] ${
        featured ? 'aspect-[16/8] min-h-44' : 'aspect-[4/3]'
      }`}
    >
      Photo placeholder
    </div>
  )
}

export default BlogPhotoPlaceholder
