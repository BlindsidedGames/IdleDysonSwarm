import { readFileSync } from 'node:fs'
import { createIntl } from 'react-intl'
import { recentPatchNotes } from '../src/ui/gameplay/wiki/messages'
import { PRODUCTION_LOCALES } from '../src/ui/i18n/localeRegistry'

const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))
const version = read('hosts/native-release.json').marketingVersion
const latest = recentPatchNotes[0]
const prefix = 'wiki.patch-notes.version-' + version.replaceAll('.', '-')
if (latest?.heading.id !== prefix || !latest.sections.length || latest.sections.some(section => !section.bullets.length)) {
  throw new Error(`Add Version ${version} and its changes first in recentPatchNotes in the Wiki before release.`)
}

const entries = [
  latest.heading,
  ...latest.sections.flatMap(({ heading, bullets }) => heading ? [heading, ...bullets] : bullets),
]

for (const locale of PRODUCTION_LOCALES) {
  const root = 'src/ui/i18n/catalogs'
  const translations = locale === 'en' ? null : read(`${root}/translations/${locale}.json`)
  const messages = read(`${root}/compiled/${locale}.json`)
  const intl = createIntl({ locale, messages })
  for (const entry of entries) {
    const { id } = entry
    const copy = translations === null ? entry.defaultMessage : translations[id]
    const heading = id === prefix
    if (!copy?.trim() || (heading ? !copy.includes(version) : !id.startsWith(prefix + '.')) ||
        !messages[id] || intl.formatMessage({ id }) !== copy) {
      throw new Error(`Check ${locale} Wiki patch note ${id} for ${version} and run npm run i18n:check.`)
    }
  }
}
console.log(`Wiki patch notes verified for ${version} in ${PRODUCTION_LOCALES.length} languages.`)
