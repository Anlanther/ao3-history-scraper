type PopupHeaderProps = {
  username: string | null
}

export function PopupHeader({ username }: PopupHeaderProps) {
  return (
    <header className="popup__header">
      <div className="popup__mark" aria-hidden="true">
        AO3
      </div>
      <div>
        <h1 className="popup__title">History Scraper</h1>
        <p className="popup__account">
          {username ? `@${username}` : "No AO3 account connected yet"}
        </p>
      </div>
    </header>
  )
}
