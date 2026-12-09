export type PendingAction = "start" | "cancel" | "refresh" | "import" | null

export type Notice = {
  tone: "info" | "error"
  text: string
}
