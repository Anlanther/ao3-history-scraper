import { parseImportFile } from "../import"
import { getMeta, importWorks, updateMeta } from "../storage"
import { nowIso } from "../time"
import type { ImportResponse } from "../types"
import { makeError } from "./errors"

export async function importData(text: string): Promise<ImportResponse> {
  let file

  try {
    file = parseImportFile(JSON.parse(text))
  } catch (caught) {
    return {
      ok: false,
      error: makeError(
        "PARSE_ERROR",
        caught instanceof Error ? caught.message : String(caught)
      )
    }
  }

  const meta = await getMeta()
  const account = meta.activeUsername ?? file.account

  if (!account) {
    return {
      ok: false,
      error: makeError(
        "NOT_LOGGED_IN",
        "The file does not name an AO3 account. Sync once first, or import an export that includes the account field."
      )
    }
  }

  try {
    const imported = await importWorks(account, file.works, nowIso())

    await updateMeta((current) => ({
      ...current,
      activeUsername: current.activeUsername ?? account,
      lastSyncedAt: file.lastSyncedAt ?? current.lastSyncedAt
    }))

    return { ok: true, imported, account }
  } catch (caught) {
    return {
      ok: false,
      error: makeError(
        "STORAGE_ERROR",
        caught instanceof Error ? caught.message : String(caught)
      )
    }
  }
}
