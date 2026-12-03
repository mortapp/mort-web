import 'server-only'
import { randomBytes } from 'node:crypto'

type ZoomMeetingInput = {
  hostUserId: string
  startTime: string
}

type ZoomMeeting = {
  id: string
  joinUrl: string
  startTime: string
}

type ZoomTokenResponse = {
  access_token?: string
  expires_in?: number
}

type ZoomMeetingResponse = {
  id?: number | string
  join_url?: string
  start_time?: string
}

let cachedToken: { value: string; expiresAt: number } | undefined

function credentials() {
  const { ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET } = process.env
  if (!ZOOM_ACCOUNT_ID || !ZOOM_CLIENT_ID || !ZOOM_CLIENT_SECRET) {
    throw new Error('zoom_not_configured')
  }
  return { accountId: ZOOM_ACCOUNT_ID, clientId: ZOOM_CLIENT_ID, clientSecret: ZOOM_CLIENT_SECRET }
}

async function accessToken(fetcher: typeof fetch = fetch): Promise<string> {
  const now = Date.now()
  if (cachedToken && cachedToken.expiresAt > now + 60_000) return cachedToken.value

  const { accountId, clientId, clientSecret } = credentials()
  const authorization = Buffer.from(`${clientId}:${clientSecret}`).toString('base64')
  const response = await fetcher('https://zoom.us/oauth/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${authorization}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ grant_type: 'account_credentials', account_id: accountId }),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`zoom_token_failed_${response.status}`)

  const body = await response.json() as ZoomTokenResponse
  if (!body.access_token || typeof body.expires_in !== 'number') throw new Error('zoom_token_response_invalid')
  cachedToken = { value: body.access_token, expiresAt: now + body.expires_in * 1000 }
  return body.access_token
}

function newPasscode() {
  return randomBytes(8).toString('base64url').replace(/[^a-zA-Z0-9]/g, '').slice(0, 10)
}

/** Create a dedicated, scheduled MORT teen interview. The join URL is sensitive. */
export async function createZoomInterviewMeeting(
  input: ZoomMeetingInput,
  fetcher: typeof fetch = fetch,
): Promise<ZoomMeeting> {
  if (!input.hostUserId || input.hostUserId.length > 255) throw new Error('zoom_host_required')
  const start = new Date(input.startTime)
  if (!Number.isFinite(start.getTime())) throw new Error('zoom_start_time_invalid')

  const token = await accessToken(fetcher)
  const response = await fetcher(`https://api.zoom.us/v2/users/${encodeURIComponent(input.hostUserId)}/meetings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      topic: 'MORT Teen Interview',
      type: 2,
      start_time: start.toISOString(),
      duration: 10,
      timezone: 'America/Los_Angeles',
      password: newPasscode(),
      settings: {
        waiting_room: true,
        join_before_host: false,
        mute_upon_entry: true,
        auto_recording: 'none',
      },
    }),
    cache: 'no-store',
  })
  if (!response.ok) throw new Error(`zoom_meeting_create_failed_${response.status}`)

  const meeting = await response.json() as ZoomMeetingResponse
  if (!meeting.id || !meeting.join_url || !meeting.start_time) throw new Error('zoom_meeting_response_invalid')

  return {
    id: String(meeting.id),
    joinUrl: meeting.join_url,
    startTime: meeting.start_time,
  }
}
