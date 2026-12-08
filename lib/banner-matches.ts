export const WORK_BANNER_MATCHES = ["https://archiveofourown.org/works/*"]

export const LISTING_BANNER_MATCHES = [
  "https://archiveofourown.org/works",
  "https://archiveofourown.org/tags/*",
  "https://archiveofourown.org/users/*/works",
  "https://archiveofourown.org/users/*/bookmarks",
  "https://archiveofourown.org/collections/*/works",
  "https://archiveofourown.org/series/*"
]

export const BANNER_MATCHES = [
  ...WORK_BANNER_MATCHES,
  ...LISTING_BANNER_MATCHES
]
