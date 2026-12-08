import type {
  ExtensionMessage,
  ImportDataMessage,
  SyncFinishedMessage
} from "../types"
import { refreshBanners } from "./banner-refresh"
import { importData } from "./import-data"
import { cancelSync } from "./sync-cancel"
import { startSync } from "./sync-job"
import { handleSyncFinished } from "./sync-lifecycle"

type Handler<K extends ExtensionMessage["type"]> = (
  message: Extract<ExtensionMessage, { type: K }>
) => Promise<unknown>

type HandlerMap = {
  [K in ExtensionMessage["type"]]: Handler<K>
}

const handlers: Partial<HandlerMap> = {
  START_SYNC: () => startSync(),
  CANCEL_SYNC: () => cancelSync(),
  REFRESH_BANNERS: () => refreshBanners(),
  IMPORT_DATA: (message: ImportDataMessage) => importData(message.text),
  SYNC_FINISHED: (message: SyncFinishedMessage) =>
    handleSyncFinished(message).then(() => ({ ok: true }))
}

export function handleMessage(
  message: ExtensionMessage
): Promise<unknown> | null {
  const handler = handlers[message.type] as unknown as
    ((typedMessage: ExtensionMessage) => Promise<unknown>) | undefined

  return handler ? handler(message) : null
}
