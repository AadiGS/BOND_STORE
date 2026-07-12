/* THIS FILE IS GENERATED FOR PAYLOAD ROUTES — DO NOT MODIFY DIRECTLY */
import config from '@payload-config'
import {
  REST_DELETE,
  REST_GET,
  REST_OPTIONS,
  REST_PATCH,
  REST_POST,
  REST_PUT,
} from '@payloadcms/next/routes'

const getHandler = REST_GET(config)

export const GET = getHandler
export const POST = REST_POST(config)
export const DELETE = REST_DELETE(config)
export const PATCH = REST_PATCH(config)
export const PUT = REST_PUT(config)
export const OPTIONS = REST_OPTIONS(config)

/**
 * @payloadcms/next (this version) doesn't ship a REST_HEAD handler, and
 * Next.js does NOT auto-synthesize HEAD from GET for dynamic Route Handlers
 * like this one -- confirmed in production: GET /api/media/file/<name>
 * returns 200 with the image, but HEAD on the exact same URL returned 404.
 * That breaks anything that does a HEAD existence-check before fetching
 * (some crawlers/monitors do this for images like the favicon), even though
 * a normal GET/browser fetch works fine.
 *
 * Delegating the original HEAD request straight to getHandler still 404s --
 * Payload's REST_GET dispatcher branches on `request.method` internally, so
 * it rejects anything whose method isn't literally "GET" even when invoked
 * via the GET export. Rebuilding a real GET request (same URL/headers) works
 * around that; the response body is then dropped per HTTP HEAD semantics.
 */
export const HEAD = async (
  request: Request,
  args: { params: Promise<{ slug?: string[] }> },
): Promise<Response> => {
  const getRequest = new Request(request.url, {
    method: 'GET',
    headers: request.headers,
  })
  const res = await getHandler(getRequest, args)
  return new Response(null, { status: res.status, headers: res.headers })
}
