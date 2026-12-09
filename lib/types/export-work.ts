import type { StoredWork } from "./stored-work"

export type ExportWork = Omit<StoredWork, "lastSeenJobId" | "schemaVersion">
