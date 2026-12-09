import type { Notice as NoticeType } from "./popup-types"

type NoticeProps = {
  notice: NoticeType
}

export function Notice({ notice }: NoticeProps) {
  return (
    <p
      className={`notice ${notice.tone === "error" ? "notice--error" : ""}`}
      role="status"
    >
      {notice.text}
    </p>
  )
}
