/**
 * Tell Bing (and the other IndexNow engines: Yandex, Seznam, Naver) which
 * pages exist, without a Bing Webmaster account. Bing's index is what ChatGPT
 * search, Copilot and DuckDuckGo read, and in November 2026 it held about ten
 * of our pages and no show pages.
 *
 *   npm run seo:indexnow              # dry run: prints what would be sent
 *   npm run seo:indexnow -- --submit  # sends every URL in the live sitemap
 *   npm run seo:indexnow -- --submit /shows/fast-lane /blog/some-article
 *
 * How it works: IndexNow trusts a submission when the key in the request is
 * also served by the site at `keyLocation`. The key is public by design; it is
 * the file public/<key>.txt. Run this after a deploy that adds or changes
 * pages. Submitting the same URL again is harmless, but the engines ask you
 * not to resend URLs that have not changed more than about once a day.
 *
 * No env, no database: it reads the public sitemap.
 */

export const INDEXNOW_KEY = '15ed18662e3c376728c5cc39926b534d'
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow'
const SITE = 'https://brightdesigns.band'

/** Every <loc> in a sitemap XML document. */
export function sitemapUrls(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1])
}

/** The request body IndexNow expects. Only URLs on our own host are kept. */
export function indexNowBody(urls: string[], site: string = SITE) {
  const host = new URL(site).host
  const urlList = [...new Set(urls)].filter((url) => {
    try {
      return new URL(url).host === host
    } catch {
      return false
    }
  })
  return { host, key: INDEXNOW_KEY, keyLocation: `${site}/${INDEXNOW_KEY}.txt`, urlList }
}

async function main() {
  const args = process.argv.slice(2)
  const submit = args.includes('--submit')
  const paths = args.filter((a) => !a.startsWith('--'))

  const urls =
    paths.length > 0
      ? paths.map((p) => (p.startsWith('http') ? p : `${SITE}${p.startsWith('/') ? '' : '/'}${p}`))
      : sitemapUrls(await (await fetch(`${SITE}/sitemap.xml`)).text())
  const body = indexNowBody(urls)

  console.log(`${body.urlList.length} URLs on ${body.host}`)
  if (!submit) {
    for (const url of body.urlList.slice(0, 10)) console.log(`  ${url}`)
    if (body.urlList.length > 10) console.log(`  … and ${body.urlList.length - 10} more`)
    console.log('Dry run. Add --submit to send them.')
    return
  }

  const keyCheck = await fetch(body.keyLocation)
  if (!keyCheck.ok || (await keyCheck.text()).trim() !== INDEXNOW_KEY) {
    throw new Error(`The key file is not live at ${body.keyLocation}. Deploy first, then run this again.`)
  }

  const res = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  })
  // 200 and 202 both mean accepted (202: key validation still pending).
  if (res.status !== 200 && res.status !== 202) {
    throw new Error(`IndexNow answered ${res.status}: ${await res.text()}`)
  }
  console.log(`Sent. IndexNow answered ${res.status}.`)
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exit(1)
  })
}
