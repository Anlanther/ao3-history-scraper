export type DetectedAccount = {
  username: string | null
  challenge: boolean
  loginForm: boolean
}

export async function detectAccount(tabId: number): Promise<DetectedAccount> {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => {
      const link = document.querySelector<HTMLAnchorElement>(
        "#greeting a[href*='/users/']"
      )
      const href = link?.getAttribute("href") ?? ""
      const match = href.match(/\/users\/([^/?#]+)/)
      const text = `${document.title} ${
        document.body?.innerText.slice(0, 500) ?? ""
      }`
      const challenge = /just a moment|checking your browser|cf-chl/i.test(text)
      const loginForm = Boolean(
        document.querySelector(
          "form[action*='/users/login'], #login form, form[action='/users/login']"
        )
      )

      let username: string | null = null

      if (match?.[1]) {
        try {
          username = decodeURIComponent(match[1])
        } catch {
          username = match[1]
        }
      }

      return { username, challenge, loginForm }
    }
  })

  return (
    results[0]?.result ?? {
      username: null,
      challenge: false,
      loginForm: false
    }
  )
}
