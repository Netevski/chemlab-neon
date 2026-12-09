type SfxName = 'click' | 'ok' | 'error' | 'coin' | 'correct'

let audioContext: AudioContext | null = null

function context(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    const Ctor = window.AudioContext
    if (!Ctor) return null
    audioContext = new Ctor()
  }
  if (audioContext.state === 'suspended') void audioContext.resume()
  return audioContext
}

interface ToneOptions {
  frequency: number
  duration?: number
  delay?: number
  type?: OscillatorType
  gain?: number
  slideTo?: number
}

function tone(ctx: AudioContext, options: ToneOptions): void {
  const {
    frequency,
    duration = 0.08,
    delay = 0,
    type = 'sine',
    gain = 0.035,
    slideTo,
  } = options
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const volume = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (slideTo) {
    oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration)
  }
  volume.gain.setValueAtTime(0.0001, start)
  volume.gain.exponentialRampToValueAtTime(gain, start + 0.012)
  volume.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(volume)
  volume.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

export function playSfx(name: SfxName, enabled: boolean): void {
  if (!enabled) return
  const ctx = context()
  if (!ctx) return
  try {
    switch (name) {
      case 'click':
        tone(ctx, { frequency: 520, duration: 0.045, type: 'triangle', gain: 0.02 })
        break
      case 'ok':
        tone(ctx, { frequency: 440, duration: 0.09, type: 'sine', gain: 0.03 })
        tone(ctx, { frequency: 660, duration: 0.11, delay: 0.08, type: 'sine', gain: 0.03 })
        break
      case 'coin':
        tone(ctx, { frequency: 880, duration: 0.06, type: 'triangle', gain: 0.025 })
        tone(ctx, { frequency: 1318, duration: 0.08, delay: 0.05, type: 'triangle', gain: 0.022 })
        break
      case 'correct':
        tone(ctx, { frequency: 523, duration: 0.08, type: 'triangle', gain: 0.03 })
        tone(ctx, { frequency: 659, duration: 0.08, delay: 0.07, type: 'triangle', gain: 0.03 })
        tone(ctx, { frequency: 784, duration: 0.12, delay: 0.14, type: 'triangle', gain: 0.03 })
        break
      case 'error':
        tone(ctx, { frequency: 180, duration: 0.16, type: 'sawtooth', gain: 0.02, slideTo: 110 })
        break
    }
  } catch {
    // Звук — необязательное украшение, ошибки Web Audio игнорируем.
  }
}
