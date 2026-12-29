'use client'

import type { RealtimeChannel } from '@supabase/supabase-js'
import { flattenPresenceState, getSupabaseRealtimeClient } from '@/lib/supabase/realtime'

export type PeerMessage =
  | {
      type: 'MOVE'
      from: string
      to: string
      promotion?: string
      fen: string
      pgn: string
      whiteTime: number
      blackTime: number
    }
  | { type: 'RESIGN'; playerColor: 'white' | 'black'; fen?: string; pgn?: string }
  | { type: 'OFFER_DRAW'; playerColor: 'white' | 'black' }
  | { type: 'ACCEPT_DRAW'; fen?: string; pgn?: string }
  | { type: 'DECLINE_DRAW' }
  | { type: 'REMATCH_OFFER' }
  | { type: 'REMATCH_ACCEPT' }
  | { type: 'TIME_SYNC'; whiteTime: number; blackTime: number }
  | { type: 'CHAT'; sender: string; text: string }

export interface WebRTCPeerOptions {
  roomId: string
  role: 'host' | 'challenger'
  challengerName?: string
  onMessage: (msg: PeerMessage) => void
  onConnect: () => void
  onDisconnect: () => void
  onTaken: () => void
  onFinishedReload: () => void
  onState: (state: RoomState) => void
  onError?: (err: unknown) => void
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
  ],
}

export type RoomState = {
  draw?: string | null
  turn?: RTCIceServer
  active: boolean
  name: string
  other?: string
  sdp?: string
  pgn?: string
  elapsed: number
  white: number
  black: number
  finished?: boolean
  outcome?: 'checkmate' | 'draw'
  winner?: string
  archivedGameId?: string | number | null
}

type SignalBroadcast = {
  fromKey: string
  target?: string
  sdp?: string
  kind: 'offer' | 'answer' | 'reconnect'
}

type PresenceMember = {
  role: 'host' | 'challenger'
  key: string
}

export class WebRTCChessPeer {
  readonly key = crypto.randomUUID()
  private pc?: RTCPeerConnection
  private channel?: RTCDataChannel
  private rtChannel?: RealtimeChannel
  private rtReady = false
  private stopped = false
  private other?: string
  private opened = false
  private turn?: RTCIceServer
  private negotiating = false
  private revision = 0
  private joined = false
  private reconnect = false
  private started = 0
  private remoteSdp?: string
  private cachedState?: RoomState
  private needPoll = true
  private wakeup?: () => void
  private lastPollAt = 0

  constructor(private options: WebRTCPeerOptions) {}

  private wake(poll = false) {
    if (poll) this.needPoll = true
    const fn = this.wakeup
    this.wakeup = undefined
    fn?.()
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.wakeup = undefined
        resolve()
      }, ms)
      this.wakeup = () => {
        clearTimeout(timer)
        this.wakeup = undefined
        resolve()
      }
    })
  }

  private connectRealtime() {
    if (this.rtChannel || this.stopped) return
    const supabase = getSupabaseRealtimeClient()
    if (!supabase) return

    const channel = supabase.channel(`play:${this.options.roomId}`, {
      config: {
        broadcast: { self: false },
        presence: { key: this.key },
      },
    })
    this.rtChannel = channel

    channel
      .on('broadcast', { event: 'signal' }, ({ payload }) => {
        if (this.stopped || !payload || typeof payload !== 'object') return
        const msg = payload as Partial<SignalBroadcast>
        if (!msg.fromKey || msg.fromKey === this.key) return
        if (msg.kind === 'reconnect') {
          this.remoteSdp = undefined
          this.reset()
          this.reconnect = false
          this.wake(true)
          return
        }
        if (typeof msg.sdp === 'string' && msg.sdp.length <= 32000) {
          this.remoteSdp = msg.sdp
          this.wake(false)
        }
      })
      .on('broadcast', { event: 'peer_msg' }, ({ payload }) => {
        if (this.stopped || !payload || typeof payload !== 'object') return
        const msg = payload as { fromKey?: string; message?: PeerMessage }
        if (!msg.fromKey || msg.fromKey === this.key || !msg.message) return
        this.revision++
        this.options.onMessage(msg.message)
      })
      .on('broadcast', { event: 'room_wake' }, ({ payload }) => {
        if (this.stopped || !payload || typeof payload !== 'object') return
        const msg = payload as { fromKey?: string }
        if (!msg.fromKey || msg.fromKey === this.key) return
        this.wake(true)
      })
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'live_online_games',
          filter: `room_id=eq.${this.options.roomId}`,
        },
        ({ new: row }) => {
          if (this.stopped || !row || typeof row !== 'object') return
          const record = row as {
            status?: string
            winner?: string | null
            pgn?: string
            draw_offer?: string | null
            white_time_remaining?: number
            black_time_remaining?: number
            since_ms?: number | null
            white_name?: string
            black_name?: string
            host_id?: string | null
            challenger_id?: string | null
            host_sdp?: string | null
            challenger_sdp?: string | null
            host_target?: string | null
            challenger_target?: string | null
            host_color?: 'white' | 'black'
          }
          const host = this.options.role === 'host'
          const hostIsWhite = record.host_color !== 'black'
          const oppColor = host === hostIsWhite ? 'black' : 'white'
          const peerId = host ? record.challenger_id : record.host_id
          const myId = host ? record.host_id : record.challenger_id
          const peerTarget = host ? record.challenger_target : record.host_target
          const peerSdp = host ? record.challenger_sdp : record.host_sdp
          const active = record.status === 'active'
          const finished = Boolean(record.status && !['waiting', 'active'].includes(record.status))

          const nextState: RoomState = {
            draw: record.draw_offer ?? null,
            other: peerId ?? undefined,
            sdp: peerTarget && myId && peerTarget === myId ? (peerSdp ?? undefined) : undefined,
            name: (oppColor === 'white' ? record.white_name : record.black_name) || 'Opponent',
            active,
            pgn: record.pgn ?? '',
            white: record.white_time_remaining ?? 600,
            black: record.black_time_remaining ?? 600,
            elapsed:
              active && record.since_ms
                ? Math.max(0, Date.now() - Number(record.since_ms)) / 1000
                : 0,
            finished: finished || undefined,
            outcome:
              record.status === 'checkmate' || record.status === 'draw' ? record.status : undefined,
            winner: record.winner ?? undefined,
          }

          if (finished) {
            if (nextState.outcome && nextState.pgn && nextState.winner) {
              this.options.onState(nextState)
            } else {
              this.options.onFinishedReload()
            }
            return
          }

          this.cachedState = nextState
          if (this.other !== nextState.other) {
            this.remoteSdp = undefined
            this.reset()
            this.other = nextState.other
            this.reconnect = false
          }
          this.options.onState(nextState)
          if (nextState.sdp) {
            this.remoteSdp = nextState.sdp
            this.wake(false)
          } else if (nextState.other && !nextState.active) {
            this.wake(true)
          }
        },
      )
      .on('presence', { event: 'sync' }, () => {
        if (this.stopped) return
        const peers = flattenPresenceState<PresenceMember>(channel)
        const oppositeRole = this.options.role === 'host' ? 'challenger' : 'host'
        const hasOpposite = peers.some((p) => p.role === oppositeRole)
        if (hasOpposite && (!this.other || !this.cachedState?.active)) {
          this.wake(true)
        }
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          this.rtReady = true
          void channel.track({ role: this.options.role, key: this.key })
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          this.rtReady = false
        }
      })
  }

  async request(action: string, data: object = {}): Promise<RoomState> {
    if (action !== 'poll') this.revision++
    const res = await fetch('/api/play/' + this.options.roomId + '/signal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: this.options.role, key: this.key, action, ...data }),
      signal: AbortSignal.timeout(action === 'join' ? 60000 : 10000),
      keepalive: action === 'move',
    })
    if (res.status === 403 && !this.stopped) {
      this.destroy()
      this.options.onTaken()
    }
    if (!res.ok) throw Error('Room ' + res.status)
    const json: RoomState = await res.json()
    if (this.rtReady && this.rtChannel && ['start', 'draw', 'decline', 'reconnect'].includes(action)) {
      void this.rtChannel.send({
        type: 'broadcast',
        event: action === 'reconnect' ? 'signal' : 'room_wake',
        payload:
          action === 'reconnect'
            ? ({ fromKey: this.key, kind: 'reconnect' } satisfies SignalBroadcast)
            : { fromKey: this.key },
      })
    }
    return json
  }

  private async describe(pc: RTCPeerConnection, other: string) {
    await pc.setLocalDescription()
    if (pc.iceGatheringState !== 'complete')
      await new Promise<void>((done) => {
        const t = setTimeout(done, 2500)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(t)
            done()
          }
        }
      })
    if (this.stopped || pc !== this.pc) return
    const sdp = pc.localDescription?.sdp
    if (this.rtReady && this.rtChannel && sdp) {
      const sent = await this.rtChannel
        .send({
          type: 'broadcast',
          event: 'signal',
          payload: {
            fromKey: this.key,
            target: other,
            sdp,
            kind: this.options.role === 'host' ? 'offer' : 'answer',
          } satisfies SignalBroadcast,
        })
        .catch(() => 'error')
      if (sent === 'ok') return
    }
    await this.request('sdp', { other, sdp })
  }

  private attach(pc: RTCPeerConnection, ch: RTCDataChannel) {
    this.channel = ch
    ch.onopen = () => {
      if (pc !== this.pc) return
      this.opened = true
      this.options.onConnect()
    }
    ch.onmessage = (e) => {
      if (this.pc === pc) {
        this.revision++
        this.options.onMessage(JSON.parse(e.data))
      }
    }
    ch.onclose = () => {
      if (this.pc === pc) {
        this.reset()
        this.reconnect = true
      }
    }
  }

  private reset() {
    const old = this.pc
    this.pc = undefined
    this.channel = undefined
    old?.close()
    if (this.opened && !this.stopped) this.options.onDisconnect()
    this.opened = false
  }

  async start() {
    while (!this.stopped) {
      try {
        if (!this.joined) {
          const joined = await this.request('join')
          if (this.stopped) return
          if (joined.finished) {
            this.options.onFinishedReload()
            return
          }
          this.turn = joined.turn
          this.joined = true
          this.needPoll = true
          this.connectRealtime()
        }
        if (this.stopped) return
        const now = Date.now()
        const pollIntervalMs = !this.rtReady
          ? this.opened
            ? 1800
            : 650
          : this.cachedState?.active
            ? 25_000
            : 15_000

        let state: RoomState | undefined
        if (this.needPoll || !this.cachedState || now - this.lastPollAt >= pollIntervalMs) {
          this.needPoll = false
          const version = this.revision
          const polled = await this.request('poll')
          this.lastPollAt = Date.now()
          if (this.stopped) return
          if (polled.finished) {
            if (polled.outcome && polled.pgn && polled.winner) this.options.onState(polled)
            else this.options.onFinishedReload()
            return
          }
          if (version !== this.revision) continue
          this.cachedState = polled
          if (this.other !== polled.other) {
            this.remoteSdp = undefined
            this.reset()
            this.other = polled.other
            this.reconnect = false
          }
          if (polled.other && !polled.active) {
            await this.request('start')
            this.needPoll = true
            continue
          }
          this.options.onState(polled)
          state = polled
        } else {
          state = this.cachedState
        }

        if (
          state &&
          !this.negotiating &&
          !this.opened &&
          state.other &&
          typeof RTCPeerConnection !== 'undefined'
        ) {
          const effectiveState: RoomState =
            this.remoteSdp && !state.sdp ? { ...state, sdp: this.remoteSdp } : state
          this.negotiating = true
          void this.negotiate(effectiveState)
            .catch((err) => {
              this.reset()
              this.options.onError?.(err)
            })
            .finally(() => {
              this.negotiating = false
            })
        }
      } catch (err) {
        if (!this.stopped) this.options.onError?.(err)
      }
      const nextWaitMs = !this.rtReady
        ? this.opened
          ? 1800
          : 650
        : this.cachedState?.active
          ? 25_000
          : 15_000
      await this.sleep(nextWaitMs)
    }
  }

  // ICE gathering must never block the server board or clock.
  private async negotiate(state: RoomState) {
    if (this.reconnect) {
      await this.request('reconnect')
      this.remoteSdp = undefined
      this.reconnect = false
      return
    }
    const host = this.options.role === 'host'
    if (this.pc && !this.opened && Date.now() - this.started > 12000) {
      this.reset()
      this.reconnect = true
      return
    }
    if (state.other && !this.pc && (host || state.sdp)) {
      const pc = (this.pc = new RTCPeerConnection(
        this.turn ? { iceServers: [...RTC_CONFIG.iceServers!, this.turn] } : RTC_CONFIG,
      ))
      this.started = Date.now()
      pc.onconnectionstatechange = () => {
        if (pc === this.pc && ['failed', 'disconnected'].includes(pc.connectionState)) {
          this.reset()
          this.reconnect = true
        }
      }
      if (host) this.attach(pc, pc.createDataChannel('chess'))
      else {
        pc.ondatachannel = (e) => this.attach(pc, e.channel)
        await pc.setRemoteDescription({ type: 'offer', sdp: state.sdp })
      }
      await this.describe(pc, state.other)
    } else if (host && this.pc && state.sdp && !this.pc.remoteDescription) {
      await this.pc.setRemoteDescription({ type: 'answer', sdp: state.sdp })
    }
  }

  send(message: PeerMessage) {
    if (this.channel?.readyState === 'open') {
      this.channel.send(JSON.stringify(message))
      return
    }
    if (this.rtReady && this.rtChannel) {
      void this.rtChannel.send({
        type: 'broadcast',
        event: 'peer_msg',
        payload: { fromKey: this.key, message },
      })
    }
  }

  destroy() {
    this.stopped = true
    this.rtReady = false
    this.wake(false)
    this.reset()
    if (this.rtChannel) {
      const channel = this.rtChannel
      this.rtChannel = undefined
      const supabase = getSupabaseRealtimeClient()
      if (supabase) void supabase.removeChannel(channel)
    }
  }
}
