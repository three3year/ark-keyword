import { join } from 'node:path'

export const ROOT = join(import.meta.dirname, '..')
export const REVIEW_DIR = join(ROOT, 'review')
export const INDEX_FILE = join(ROOT, 'public', 'data', 'index.json')
export const OPERATORS_DIR = join(ROOT, 'public', 'data', 'operators')
export const OVERRIDES_FILE = join(ROOT, 'data', 'effect-overrides.json')
