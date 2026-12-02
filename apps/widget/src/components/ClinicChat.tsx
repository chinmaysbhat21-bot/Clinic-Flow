import { useWidgetLanguage, translateNode } from '../services/i18n'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { ArrowUp, Check, FlaskConical, Stethoscope, LoaderCircle, MessageCircle, Mic, Square, Volume2, X } from 'lucide-react'
import { ApiError, clinicApi, type ChatAction, type ChatLanguage, type PatientContext } from '../services/api'
import './ClinicChat.css'
import { finalSpeechResult, waitForVoice, type RecognitionResultEvent } from '../services/speech'

type ChatMessage = { id: number; role: 'assistant' | 'visitor'; text: string; actions?: ChatAction[] }

const copy: Record<ChatLanguage, { title: string; online: string; welcome: string; placeholder: string; send: string; language: string; booking: string; thinking: string; unavailable: string; setup: string; retry: string; handoff: string; confirmed: string; transaction: string; bookingHint: string; close: string; confirmedBadge: string; keyboardHint: string }> = {
  en: { title: 'Clinic assistant', online: 'Here to help', welcome: 'Welcome. I’m your clinic appointment assistant. How may I assist you today?', placeholder: 'Type your message…', send: 'Send message', language: 'Language', booking: 'Continue to secure booking', thinking: 'Preparing a reply…', unavailable: 'Your message could not be sent. Please try again, or continue with secure booking.', setup: 'The chat assistant is not configured yet. You can still use the secure booking page.', retry: 'Try again', handoff: 'For help from the clinic team, contact:', bookingHint: 'Choose a service, doctor and time in secure booking.', close: 'Close chat', confirmedBadge: 'Verified by the clinic', keyboardHint: 'Enter to send · Shift+Enter for a new line', confirmed: 'Booking reference:', transaction: 'For verification and payment, continue in the secure booking flow.' },
  kn: { title: 'ಕ್ಲಿನಿಕ್ ಸಹಾಯಕ', online: 'ಸಹಾಯಕ್ಕೆ ಸಿದ್ಧ', welcome: 'ನಮಸ್ಕಾರ! ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಕಾಯ್ದಿರಿಸಲು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. ಯಾವ ವಿಚಾರವಾಗಿ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಲು ಬಯಸುತ್ತೀರಿ?', placeholder: 'ನಿಮ್ಮ ಸಂದೇಶವನ್ನು ಬರೆಯಿರಿ…', send: 'ಸಂದೇಶ ಕಳುಹಿಸಿ', language: 'ಭಾಷೆ', booking: 'ಸುರಕ್ಷಿತ ಬುಕಿಂಗ್ ಮುಂದುವರಿಸಿ', thinking: 'ಉತ್ತರ ಸಿದ್ಧಪಡಿಸಲಾಗುತ್ತಿದೆ…', unavailable: 'ಸಂದೇಶ ಕಳುಹಿಸಲಾಗಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.', setup: 'ಚಾಟ್ ಸಹಾಯಕ ಇನ್ನೂ ಸಿದ್ಧವಾಗಿಲ್ಲ. ಸುರಕ್ಷಿತ ಬುಕಿಂಗ್ ಪುಟವನ್ನು ಬಳಸಬಹುದು.', retry: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ', handoff: 'ಕ್ಲಿನಿಕ್ ತಂಡದ ಸಹಾಯಕ್ಕಾಗಿ ಸಂಪರ್ಕಿಸಿ:', bookingHint: 'ಸುರಕ್ಷಿತ ಬುಕಿಂಗ್‌ನಲ್ಲಿ ಸೇವೆ, ವೈದ್ಯರು ಮತ್ತು ಸಮಯವನ್ನು ಆಯ್ಕೆಮಾಡಿ.', close: 'ಚಾಟ್ ಮುಚ್ಚಿ', confirmedBadge: 'ಕ್ಲಿನಿಕ್ ದೃಢೀಕರಿಸಿದೆ', keyboardHint: 'ಕಳುಹಿಸಲು Enter · ಹೊಸ ಸಾಲಿಗೆ Shift+Enter', confirmed: 'ಬುಕಿಂಗ್ ಉಲ್ಲೇಖ:', transaction: 'ಪರಿಶೀಲನೆ ಮತ್ತು ಪಾವತಿಗಾಗಿ ಸುರಕ್ಷಿತ ಬುಕಿಂಗ್ ಮುಂದುವರಿಸಿ.' },
  hi: { title: 'क्लिनिक सहायक', online: 'मदद के लिए उपलब्ध', welcome: 'नमस्ते! मैं अपॉइंटमेंट बुक करने में आपकी मदद कर सकता हूँ। आप किस बारे में डॉक्टर से मिलना चाहते हैं?', placeholder: 'अपना संदेश लिखें…', send: 'संदेश भेजें', language: 'भाषा', booking: 'सुरक्षित बुकिंग जारी रखें', thinking: 'जवाब तैयार हो रहा है…', unavailable: 'संदेश नहीं भेजा जा सका। कृपया फिर कोशिश करें।', setup: 'चैट सहायक अभी सेट अप नहीं है। आप सुरक्षित बुकिंग पेज का इस्तेमाल कर सकते हैं।', retry: 'फिर कोशिश करें', handoff: 'क्लिनिक टीम से मदद के लिए संपर्क करें:', bookingHint: 'सुरक्षित बुकिंग में सेवा, डॉक्टर और समय चुनें।', close: 'चैट बंद करें', confirmedBadge: 'क्लिनिक द्वारा सत्यापित', keyboardHint: 'भेजने के लिए Enter · नई लाइन के लिए Shift+Enter', confirmed: 'बुकिंग संदर्भ:', transaction: 'सत्यापन और भुगतान के लिए सुरक्षित बुकिंग जारी रखें।' },
}

function friendlyError(error: unknown, language: ChatLanguage) {
  if (error instanceof ApiError && error.code === 'AI_MODULE_NOT_CONNECTED') return copy[language].setup
  return copy[language].unavailable
}

const visitIntake = {
  en: ['What problem would you like to tell your doctor about?', 'When did it start?', 'Has it changed, or is it affecting your daily activities?'],
  kn: ['ಯಾವ ಸಮಸ್ಯೆಯ ಬಗ್ಗೆ ವೈದ್ಯರಿಗೆ ತಿಳಿಸಲು ಬಯಸುತ್ತೀರಿ?', 'ಇದು ಯಾವಾಗ ಪ್ರಾರಂಭವಾಯಿತು?', 'ಇದು ಬದಲಾಗಿದೆಯೇ ಅಥವಾ ನಿಮ್ಮ ದಿನನಿತ್ಯದ ಚಟುವಟಿಕೆಗಳ ಮೇಲೆ ಪರಿಣಾಮ ಬೀರುತ್ತಿದೆಯೇ?'],
  hi: ['आप डॉक्टर को किस परेशानी के बारे में बताना चाहते हैं?', 'यह कब शुरू हुई?', 'क्या इसमें बदलाव आया है या इससे आपके रोज़मर्रा के काम प्रभावित हो रहे हैं?'],
}
type LocalRecognition = {
  lang: string
  processLocally: boolean
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  abort: () => void
}
type SpeechPackOptions = { langs: string[]; processLocally: true }
type RecognitionConstructor = {
  new (): LocalRecognition
  available?: (options: SpeechPackOptions) => Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>
  install?: (options: SpeechPackOptions) => Promise<boolean>
}
const speechWindow = window as Window & {
  SpeechRecognition?: RecognitionConstructor
  webkitSpeechRecognition?: RecognitionConstructor
}
const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
const voiceCopy = {
  en: { speak: 'Speak and send', stop: 'Stop listening', read: 'Read reply aloud', unavailable: 'On-device voice is unavailable for this language or microphone. You can still type.' },
  kn: { speak: 'ಮಾತನಾಡಿ ಮತ್ತು ಕಳುಹಿಸಿ', stop: 'ಆಲಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಿ', read: 'ಉತ್ತರವನ್ನು ಓದಿ', unavailable: 'ಈ ಭಾಷೆ ಅಥವಾ ಮೈಕ್ರೊಫೋನ್‌ಗೆ ಸಾಧನದಲ್ಲಿನ ಧ್ವನಿ ಲಭ್ಯವಿಲ್ಲ. ನೀವು ಟೈಪ್ ಮಾಡಬಹುದು.' },
  hi: { speak: 'बोलें और भेजें', stop: 'सुनना बंद करें', read: 'जवाब सुनें', unavailable: 'इस भाषा या माइक्रोफ़ोन के लिए डिवाइस पर आवाज़ उपलब्ध नहीं है। आप टाइप कर सकते हैं।' },
}
const locales = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN' }

function slotTime(start: string, timezone?: string, language: ChatLanguage = 'en') {
  return new Intl.DateTimeFormat(locales[language], { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: timezone }).format(new Date(start))
}

function slotLink(bookingUrl: string, action: Extract<ChatAction, { type: 'SELECT_SLOT' }>, start: string) {
  const url = new URL(bookingUrl, window.location.href)
  if (action.booking) {
    const { doctorId, serviceId, date } = action.booking
    for (const [key, value] of Object.entries({ doctorId, serviceId, date, start })) url.searchParams.set(key, value)
  }
  return url.href
}

function slotDate(start: string, timezone: string | undefined, language: ChatLanguage) {
  return new Intl.DateTimeFormat(locales[language], { weekday: 'long', day: 'numeric', month: 'long', timeZone: timezone }).format(new Date(start))
}

function timeKey(value: string) {
  return value.toLowerCase().replace(/[०-९೦-೯]/g, (digit) => String((digit.charCodeAt(0) & 15) - 6)).replace(/[\s.]/g, '').replace(/:00(?=am|pm)/, '')
}

function actionText(action: ChatAction, language: ChatLanguage): string | null {
  const words = copy[language]
  if (action.type === 'HANDOFF') return `${words.handoff} ${action.contact}`
  if (action.type === 'CONFIRMED') return `${words.confirmed} ${action.reference}`
  if (action.type === 'SELECT_SLOT') return null
  if (action.type === 'VERIFY_OTP' || action.type === 'PAY') return words.transaction
  return null
}

export default function ClinicChat({ clinicId = 'lotus', bookingUrl = '/embed.html?clinicId=lotus&mode=page', embedded = false }: { clinicId?: string; bookingUrl?: string; embedded?: boolean }) {
  const [hasDiagnostics, setHasDiagnostics] = useState(false)
  const [clinicIdentity,setClinicIdentity]=useState<{name:string;contact:string}|null>(null)
  useEffect(() => {
    let active=true
    getSession().then(async context=>{const [tests,config]=await Promise.all([clinicApi.getDiagnostics(context),clinicApi.getClinic(clinicId,context)]);if(active){setHasDiagnostics(tests.length>0);setClinicIdentity({name:config.name,contact:config.handoff})}}).catch(()=>{})
    return ()=>{active=false}
  },[clinicId])
  const [open, setOpen] = useState(false)
  const {language,setLanguage} = useWidgetLanguage()
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 0, role: 'assistant', text: copy.en.welcome }])
  const [draft, setDraft] = useState('')
  const [intake, setIntake] = useState<{ language: ChatLanguage; answers: string[] } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const session = useRef<Promise<PatientContext> | null>(null)
  const latestInput = useRef<HTMLTextAreaElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const messageList = useRef<HTMLDivElement>(null)
  const messageId = useRef(1)
  const sending = useRef(false)
  const recognition = useRef<LocalRecognition | null>(null)
  const voiceTurn = useRef(0)
  const [listening, setListening] = useState(false)
  const [voiceError, setVoiceError] = useState('')
  const [speechPack, setSpeechPack] = useState<string | null>(null)
  const [voiceBusy, setVoiceBusy] = useState(false)
  const [onlineVoice, setOnlineVoice] = useState(false)
  const [voiceSettingsOpen, setVoiceSettingsOpen] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const utterance = useRef<SpeechSynthesisUtterance | null>(null)
  const voice = voiceCopy[language]
  const latestReply = messages.findLast((message) => message.role === 'assistant' && message.id !== 0)

  useEffect(() => {
    if (!open && !embedded || intake) recognition.current?.abort()
    return () => {
      voiceTurn.current++
      recognition.current?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [open, embedded, intake])

  async function startVoice() {
    if (recognition.current) {
      voiceTurn.current++
      recognition.current.abort()
      return
    }
    if (!Recognition) { setVoiceError('Voice input is not supported in this browser. Open this page in Google Chrome or Microsoft Edge and check voice availability.'); return }
    if (intake || loading || voiceBusy) return
    setVoiceError('')
    setSpeaking(false)
    window.speechSynthesis?.cancel()
    const speech = new Recognition()
    if (!onlineVoice && !('processLocally' in speech)) {
      setVoiceSettingsOpen(true)
      setVoiceError('On-device speech recognition is unavailable here. To use browser voice, enable Allow online voice below, then press the microphone again. Audio may be processed by your browser’s speech provider.')
      return
    }
    const attempt = ++voiceTurn.current
    setSpeechPack(null)
    let speechLocale = locales[language]
    if (!onlineVoice && Recognition.available) {
      setVoiceBusy(true)
      try {
        const candidates = language === 'en' ? [speechLocale, 'en-US', 'en-GB'] : [speechLocale]
        let downloadable: string | null = null
        let installed: string | null = null
        for (const locale of candidates) {
          const availability = await Recognition.available({ langs: [locale], processLocally: true })
          if (attempt !== voiceTurn.current) return
          if (availability === 'available') { installed = locale; break }
          if (availability === 'downloadable') downloadable ??= locale
        }
        if (!installed) {
          if (Recognition.install) setSpeechPack(downloadable)
          setVoiceSettingsOpen(true)
          setVoiceError(downloadable ? 'Download the speech pack for on-device voice, or explicitly allow online voice below.' : 'No on-device recognition pack is available for this language. You can allow online voice below and try the microphone again.')
          return
        }
        speechLocale = installed
      } catch {
        if (attempt === voiceTurn.current) { setVoiceSettingsOpen(true); setVoiceError('The browser blocked on-device recognition. You can explicitly allow online voice below, or open chat directly and try on-device voice again.') }
        return
      } finally {
        setVoiceBusy(false)
      }
    }
    if (attempt !== voiceTurn.current) return
    speech.lang = speechLocale
    if ('processLocally' in speech) speech.processLocally = !onlineVoice
    speech.continuous = false
    speech.interimResults = false
    speech.onresult = finalSpeechResult((transcript) => {
      if (attempt !== voiceTurn.current) return
      speech.abort()
      void send(transcript, true, ++voiceTurn.current)
    })
    speech.onerror = ({ error }) => {
      if (error === 'aborted') return
      setVoiceError(error === 'not-allowed' || error === 'audio-capture'
        ? 'Check microphone permissions and your input device, then try again.'
        : error === 'no-speech' ? 'No speech was detected. Try speaking closer to the microphone.'
        : error === 'network' ? 'The browser’s speech service could not be reached. Check your connection or try a browser with speech recognition support.'
        : error === 'language-not-supported' ? 'Speech recognition is not available for the selected language in this browser. Select another supported language or type your message.'
        : error === 'service-not-allowed' ? 'This browser has blocked its speech recognition service. Open chat in a supported browser and allow microphone access.' : voice.unavailable)
    }
    speech.onend = () => {
      if (recognition.current === speech) { recognition.current = null; setListening(false) }
    }
    recognition.current = speech
    setListening(true)
    try {
      speech.start()
    } catch {
      speech.onend()
      setVoiceError(voice.unavailable)
    }
  }

  async function installSpeechPack() {
    if (!speechPack || !Recognition?.install || voiceBusy) return
    const attempt = ++voiceTurn.current
    setVoiceBusy(true)
    try {
      const installed = await Recognition.install({ langs: [speechPack], processLocally: true })
      if (attempt !== voiceTurn.current) return
      if (installed) setSpeechPack(null)
      setVoiceError(installed ? 'Speech pack installed. Click the microphone to speak.' : 'The speech pack could not be installed. Try again or type your message.')
    } catch {
      if (attempt === voiceTurn.current) setVoiceError('The speech pack could not be installed. Try opening the chat directly.')
    } finally {
      setVoiceBusy(false)
    }
  }

  async function speakReply(text: string, replyLanguage: ChatLanguage, expectedTurn = voiceTurn.current) {
    const synthesis = window.speechSynthesis
    if (!synthesis) { setVoiceError('Spoken replies are not supported in this browser.'); return }
    synthesis.cancel()
    const selectedVoice = await waitForVoice(synthesis, replyLanguage, onlineVoice)
    if (expectedTurn !== voiceTurn.current) return
    if (!selectedVoice) {
      setVoiceSettingsOpen(true)
      setVoiceError('No '+({en:'English',kn:'Kannada',hi:'Hindi'}[replyLanguage])+' playback voice is available'+(!onlineVoice?' on this device. Install a matching system voice, or allow online voice below.':'. Install a matching system voice or try another browser.'))
      return
    }
    const spoken = new SpeechSynthesisUtterance(text)
    utterance.current = spoken
    spoken.voice = selectedVoice
    spoken.lang = selectedVoice.lang
    spoken.onstart = () => setSpeaking(true)
    spoken.onend = () => { if(utterance.current===spoken){utterance.current=null;setSpeaking(false)} }
    spoken.onerror = event => {
      if(utterance.current===spoken){utterance.current=null;setSpeaking(false)}
      if(event.error==='canceled'||event.error==='interrupted')return
      setVoiceError(event.error==='not-allowed'?'The browser blocked automatic playback. Press Read reply aloud to hear the response.':'The browser could not play this reply. Check your audio output and installed voices.')
    }
    setVoiceError('')
    synthesis.resume()
    synthesis.speak(spoken)
  }
  const words = copy[language]

  useEffect(() => {
    if (open) latestInput.current?.focus()
  }, [open])
  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        launcher.current?.focus()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])
  useEffect(() => {
    messageList.current?.scrollTo({ top: messageList.current.scrollHeight, behavior: 'smooth' })
  }, [messages, loading, error])

  async function getSession() {
    if (!session.current) {
      session.current = clinicApi.createSession(clinicId).then(({ clinicId: id, sessionId }) => ({ clinicId: id, sessionId })).catch((reason) => {
        session.current = null
        throw reason
      })
    }
    return session.current
  }

  async function send(text: string, addVisitor: boolean, spokenTurn?: number, selectedDoctorId?: string) {
    const message = text.trim()
    if (!message || loading || sending.current) return
    if (intake && intake.answers.length < 3) {
      const answers = [...intake.answers, message.slice(0, 450)]
      const completion = { en: 'Continue to secure booking. You can share these answers with the clinic after confirmation.', kn: 'ಸುರಕ್ಷಿತ ಬುಕಿಂಗ್ ಮುಂದುವರಿಸಿ. ದೃಢೀಕರಣದ ನಂತರ ಉತ್ತರಗಳನ್ನು ಕ್ಲಿನಿಕ್‌ಗೆ ಹಂಚಬಹುದು.', hi: 'सुरक्षित बुकिंग जारी रखें। पुष्टि के बाद आप ये उत्तर क्लिनिक से साझा कर सकते हैं।' }
      setIntake({ ...intake, answers })
      setDraft('')
      setMessages((current) => [...current,
        { id: messageId.current++, role: 'visitor', text: answers[answers.length - 1] },
        { id: messageId.current++, role: 'assistant', text: visitIntake[intake.language][answers.length] ?? completion[intake.language] },
      ])
      return
    }
    const replyLanguage = /\p{Script=Kannada}/u.test(message) ? 'kn' : /\p{Script=Devanagari}/u.test(message) ? 'hi' : language
    if (replyLanguage !== language) setLanguage(replyLanguage)
    const latest = messages.findLast((item) => item.role === 'assistant' && item.actions)
    const offered = latest?.actions?.find((action) => action.type === 'SELECT_SLOT')
    if (offered?.type === 'SELECT_SLOT') {
      const slot = offered.slots.find(({ start }) => [slotTime(start, offered.booking?.timezone), slotTime(start, offered.booking?.timezone, replyLanguage)].some((label) => timeKey(label) === timeKey(message)))
      if (slot) {
        window.location.assign(slotLink(bookingUrl, offered, slot.start))
        return
      }
    }
    if (addVisitor) setMessages((current) => [...current, { id: messageId.current++, role: 'visitor', text: message }])
    setDraft('')
    setError('')
    sending.current = true
    setLoading(true)
    try {
      const context = await getSession()
      const reply = await clinicApi.sendChatMessage(context, message, replyLanguage, undefined, selectedDoctorId)
      const actionMessages = (reply.actions ?? []).map((action) => actionText(action, reply.language ?? replyLanguage)).filter((value): value is string => Boolean(value))
      setMessages((current) => [...current, { id: messageId.current++, role: 'assistant', text: reply.message, actions: reply.actions }])
      if (spokenTurn !== undefined && spokenTurn === voiceTurn.current) void speakReply([reply.message, ...actionMessages].join(" "), reply.language ?? replyLanguage, spokenTurn)
      if (actionMessages.length) setMessages((current) => [...current, ...actionMessages.map((text) => ({ id: messageId.current++, role: 'assistant' as const, text }))])
    } catch (reason) {
      const bookingRequest = /^(?:appointments?|book(?: an? appointment)?|booking|ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್|ಬುಕಿಂಗ್|अपॉइंटमेंट|बुकिंग)[.!?]?$/iu.test(message)
      if (embedded && bookingRequest && reason instanceof ApiError && reason.code === 'AI_MODULE_NOT_CONNECTED') {
        setMessages((current) => [...current, { id: messageId.current++, role: 'assistant', text: copy[replyLanguage].transaction }])
      } else {
        setError(friendlyError(reason, replyLanguage))
      }
    } finally {
      sending.current = false
      setLoading(false)
      latestInput.current?.focus()
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void send(draft, true)
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      void send(draft, true)
    }
  }

  return translateNode(<div lang={language} className={embedded ? "clinic-chat-widget clinic-chat-embedded" : "clinic-chat-widget"}>
    {(open || embedded) && <section className="clinic-chat-panel" role="dialog" aria-modal="false" lang={language} aria-labelledby="clinic-chat-title">
      <header className="clinic-chat-header">
        <img src="/clinicflow-logo.png" alt="" className="clinic-chat-logo" />
        <div className="clinic-chat-heading"><strong id="clinic-chat-title">{clinicIdentity?.name || words.title}</strong><span>AI appointment assistant</span></div>
        <label className="clinic-chat-language"><span className="sr-only">{words.language}</span><select disabled={loading || listening || voiceBusy} value={language} onChange={(event) => { setLanguage(event.target.value as ChatLanguage); setSpeechPack(null); setVoiceError('') }} aria-label={words.language}><option value="en">English</option><option value="kn">ಕನ್ನಡ</option><option value="hi">हिन्दी</option></select></label>
      {!embedded && <button className="clinic-chat-close" type="button" onClick={() => { setOpen(false); launcher.current?.focus() }} aria-label={words.close}><X size={22} /></button>}
      </header>
      <div className="clinic-chat-messages" ref={messageList} aria-live="polite" aria-relevant="additions text">
        {messages.map((message) => <article data-no-translate={message.id !== 0} className={`clinic-chat-message ${message.role}${message.id === 0 ? ' is-intro' : ''}`} key={message.id}>
          <p>{message.id === 0 ? hasDiagnostics ? ({en:'Welcome. I can help you arrange a doctor consultation or diagnostic tests. Which service would you prefer?',kn:'ನಮಸ್ಕಾರ! ವೈದ್ಯರ ಸಮಾಲೋಚನೆ ಅಥವಾ ಪರೀಕ್ಷಾ ಸೇವೆ ಬೇಕೇ? ಕೆಳಗೆ ಸೇವೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.',hi:'नमस्ते! क्या आप डॉक्टर से परामर्श चाहते हैं या जाँच सेवाएँ? नीचे सेवा चुनें।'}[language]) : words.welcome : message.text}</p>
          {message.id === 0 && hasDiagnostics && <div className="chat-service-options"><a href={bookingUrl}><Stethoscope size={19} aria-hidden="true"/>{language === 'kn' ? 'ವೈದ್ಯರ ಸಮಾಲೋಚನೆ' : language === 'hi' ? 'डॉक्टर से परामर्श' : 'Doctor Consultation'}</a><a target="_blank" rel="noopener noreferrer" href={'/embed.html?'+new URLSearchParams({clinicId,mode:'diagnostics'})}><FlaskConical size={19} aria-hidden="true"/>{language === 'kn' ? 'ರೋಗನಿರ್ಣಯ ಪರೀಕ್ಷೆಗಳು' : language === 'hi' ? 'जाँच सेवाएँ' : 'Diagnostic Services'}</a></div>}
          {message.actions?.map(action => action.type === 'SHOW_DOCTORS' && <div className="chat-doctors" key={action.type}>
            {action.doctors.map(doctor => <button type="button" key={doctor.id}
              disabled={loading || message.id !== messages.findLast(item => item.role === 'assistant' && item.actions)?.id}
              onClick={() => void send(doctor.name, true, undefined, doctor.id)}>
              <span className="doctor-initials" aria-hidden="true">{doctor.name.replace(/^Dr[. ]*/i,'').split(' ').map(part=>part[0]).slice(0,2).join('')}</span>
              <span><strong>{doctor.name}</strong>{doctor.specialization && <small>{doctor.specialization}</small>}</span><span aria-hidden="true">›</span>
            </button>)}
          </div>)}

          {message.actions?.map((action) => action.type === 'SELECT_SLOT' && action.slots.length > 0 && <div key={action.type}>
            <p>{slotDate(action.slots[0].start, action.booking?.timezone, language)}</p>
            <ul>
            {action.slots.map(({ start }) => <li key={start}><a href={slotLink(bookingUrl, action, start)}>{slotTime(start, action.booking?.timezone, language)}</a></li>)}
          </ul></div>)}
          {message.role === 'assistant' && message.actions?.some((action) => action.type === 'CONFIRMED') && <span className="clinic-chat-confirmed"><Check size={16} /> {words.confirmedBadge}</span>}
        </article>)}
        {loading && <div className="clinic-chat-message assistant clinic-chat-loading"><LoaderCircle size={18} className="clinic-chat-spinner" /><span>{words.thinking}</span></div>}
        {error && <div className="clinic-chat-error" role="alert"><p>{error}</p><button type="button" onClick={() => void send(messages.filter((item) => item.role === 'visitor').at(-1)?.text ?? '', false)}>{words.retry}</button></div>}
      </div>
      {clinicIdentity?.contact && !/^\+?91?0+$/.test(clinicIdentity.contact.replace(/[\s-]/g,'')) && <div className="clinic-chat-help"><span>Contact Clinic</span><span data-no-translate>{clinicIdentity.contact}</span></div>}
      <form className="clinic-chat-compose" onSubmit={submit}>
        <label className="sr-only" htmlFor="clinic-chat-input">{words.placeholder}</label>
        <textarea id="clinic-chat-input" ref={latestInput} rows={1} maxLength={intake && intake.answers.length < 3 ? 450 : 4000} placeholder={words.placeholder} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onInputKeyDown} disabled={loading || listening || intake?.answers.length === 3} />
        <button type="submit" aria-label={words.send} disabled={loading || listening || intake?.answers.length === 3 || !draft.trim()}><ArrowUp size={22} /><span className="sr-only">{words.send}</span></button>
      </form>
      {!intake && <div className="clinic-chat-voice">
        <details className="clinic-chat-voice-settings" open={voiceSettingsOpen} onToggle={(event)=>setVoiceSettingsOpen(event.currentTarget.open)}><summary>{language === 'kn' ? 'ಧ್ವನಿ ಗೌಪ್ಯತೆ' : language === 'hi' ? 'वॉइस गोपनीयता' : 'Voice privacy'}</summary><label><input type="checkbox" checked={onlineVoice} disabled={listening || loading || voiceBusy} onChange={(event) => { setOnlineVoice(event.target.checked); setVoiceError(''); setSpeechPack(null) }} /> Allow online voice. Audio and spoken replies may be processed by your browser's speech provider.</label></details>
        {<button type="button" onClick={startVoice} disabled={loading || voiceBusy} aria-pressed={listening} aria-label={listening ? voice.stop : voice.speak} title={listening ? voice.stop : voice.speak}>{listening ? <Square size={18} aria-hidden="true" /> : <Mic size={18} aria-hidden="true" />}<span>{listening ? voice.stop : voice.speak}</span></button>}
        {'speechSynthesis' in window && <button type="button" disabled={!latestReply || listening || loading} onClick={() => { if(speaking){voiceTurn.current++;window.speechSynthesis.cancel();setSpeaking(false)}else if(latestReply)void speakReply(latestReply.text,language) }} aria-label={speaking?'Stop spoken reply':voice.read} title={speaking?'Stop spoken reply':voice.read}>{speaking?<Square size={18} aria-hidden="true"/>:<Volume2 size={18} aria-hidden="true"/>}<span>{speaking?'Stop spoken reply':voice.read}</span></button>}
        {listening && <span role="status">Listening… speak now. Your message will be sent when you finish.</span>}
        {speechPack && <button type="button" onClick={installSpeechPack} disabled={voiceBusy}>Download speech pack</button>}
        {voiceError && <span role="status">{voiceError}{embedded && <>{' '}<a href={window.location.href} target="_blank" rel="noopener noreferrer">Open chat directly</a></>}</span>}
      </div>}
      <p className="clinic-chat-hint">{words.keyboardHint}</p>
    </section>}
    {!embedded && <button ref={launcher} className={`clinic-chat-launcher${open ? ' is-open' : ''}`} type="button" aria-expanded={open} aria-haspopup="dialog" aria-label={open ? 'Close clinic chat' : 'Open clinic chat'} onClick={() => setOpen((value) => !value)}>
      {open ? <X size={25} /> : <><MessageCircle size={23} /><span>Ask the clinic</span></>}
    </button>}
  </div>,language)
}
