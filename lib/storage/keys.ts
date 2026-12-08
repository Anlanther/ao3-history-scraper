export const META_KEY = "ao3hs:meta:v1"
export const WORK_KEY_PREFIX = "ao3hs:account:v1:"

export function accountWorkPrefix(username: string): string {
  return `${WORK_KEY_PREFIX}${encodeURIComponent(username)}:work:`
}

export function workStorageKey(username: string, workId: string): string {
  return `${accountWorkPrefix(username)}${workId}`
}

export function isWorkKeyForUsername(key: string, username: string): boolean {
  return key.startsWith(accountWorkPrefix(username))
}
