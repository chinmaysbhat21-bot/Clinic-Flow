# Jay’s widget and dashboard contract

Use the [notification contract](NOTIFICATION_SETUP.md) for patient opt-in and clinic delivery status. Console simulation does not indicate patient delivery.

Use the [refund contract](REFUND_SETUP.md) for patient and clinic refund status. A cancellation can succeed with a refund still pending.

Set the API origin to `http://127.0.0.1:4000`. Add the exact frontend origin to ALLOWED_ORIGINS. Use [OpenAPI](openapi.yaml) for body and response schemas and [booking-flow.http](examples/booking-flow.http) for examples. Integration against BLOCKED routes is for isolated fictional fixtures only.

| Screen | Call and expected result | UI behavior and next action |
|---|---|---|
| Open widget | POST /api/sessions {clinicId}; receive sessionId, clinicId, expiresAt | Show loading, then store session for this clinic. Add X-Clinic-Id and X-Session-Id to subsequent patient requests. On 401 prompt recovery; a new session cannot access former bookings. Never log session credentials. |
| Clinic selection | GET /api/clinics/{id}/config and sibling doctors/services | Render branding, supported languages and choices. Provide empty and retry states. The catalog does not expose doctor-service assignments; handle INVALID_SELECTION. |
| Chat | POST /api/chat with message and language; patient session headers required | Render the backend message and validated actions. A configured Gemini provider is required; 501 means the provider is not configured. Keep secure booking available on errors. |
| Times | GET /api/slots with doctorId, serviceId, date | Show loading, empty and available options distinctly. Localize UTC to clinic time. Refresh if selection conflicts. |
| Consent and hold | POST /api/consent with booking:true and optional briefing; POST /api/holds with doctorId/serviceId/start | Separate briefing opt-in. Countdown uses expires_at (epoch ms). Disable checkout after expiry. Use DELETE to cancel eligible holds and refresh availability. |
| OTP | POST /api/otp/send {holdId,phone}; POST /api/otp/verify adds code | Use a labeled six-digit string field. Announce errors. Disable resend for 60 seconds; expiry is 180 seconds or earlier hold expiry. Use the private console code from the [local OTP setup](OTP_RAZORPAY_TEST_MODE.md). |
| Checkout | POST /api/payments/order {holdId}; use keyId, orderId, amount, currency | Open Razorpay Test Mode checkout. Forward its signed fields and holdId to /api/payments/verify. Never trust frontend success alone. |
| Payment result | Verification returns PAYMENT_VERIFIED or VERIFIED for captured, REFUND_PENDING for late payment | Continue to confirm only on verified. For uncertain outcomes show pending/support; never start a second payment automatically. |
| Confirmation | POST /api/bookings/confirm {holdId} | Display reference only on CONFIRMED. For 503 CONFIRMATION_PENDING preserve hold ID and use controlled same-ID retry. Download ICS through authenticated fetch, not an unauthenticated link. |
| Manage | GET /api/bookings/{id}; POST cancel or reschedule with replacement holdId | Require explicit confirmation. Show cancellation and refund pending separately. On RESCHEDULE_PENDING show original booking and escalate for reconciliation. |
| Admin login | POST /api/admin/login {email,password} | Store token securely for one-hour expiry. Apply Bearer header. On 401 prompt sign-in. |
| Dashboard | GET /api/admin/overview and /api/admin/appointments?state=CONFIRMED&search=AH- | Poll slowly while visible, back off on 429, cancel stale queries. Show reference, doctor, service, time and state. The admin list returns only the documented dashboard fields. Concurrent booking actions still need safeguards. |
| Admin edits | Use config, doctors, services and blocks routes in OpenAPI | Show validation errors and refresh after mutations. Send active explicitly when patching services. Admin reschedule submits doctorId, serviceId and start, not a holdId. |

Use native buttons and labels, logical keyboard order, visible focus, readable text, and live announcements for meaningful status changes. Avoid announcing each countdown tick. Preserve an actionable step when text wraps or zoom changes. Localize all labels and errors in the main experience for English, Kannada and Hindi. No separate elderly mode.

## Local widget API configuration

The widget requires `apps/widget/.env.local` with `VITE_API_BASE_URL=http://127.0.0.1:4000` (see its `.env.example`). This local file is Git-ignored. Vite must reload its environment after this file is created or changed. A running backend alone is insufficient: without the API origin, widget requests cannot be sent. Never place provider secrets in any `VITE_` variable.

## Patient widget visual styling

The shared widget-theme.css presentation layer styles chat, secure booking, diagnostics and cart using warm-neutral surfaces and charcoal controls. It uses consistent font weights, labelled controls, visible focus, reduced-motion rules and responsive layouts. Voice privacy disclosure uses a native details element; online voice remains opt-in. Cart price remains inside the cart view. API requests, consent, OTP, payment and confirmation logic are unchanged.

## Voice support and verification

Voice input uses the browser Web Speech API. On-device recognition is attempted only when available; otherwise the widget opens Voice privacy and asks for explicit online-voice consent. It never silently sends audio to a remote provider. Microphone permission, a supported recognition service and an installed/available language are still required. English, Kannada and Hindi recognition depend on browser and language support; automatic detection across arbitrary spoken languages is not guaranteed.

A final recognition result sends one message. The assistant attempts to read the response automatically in its reply language. Playback waits for voiceschanged when voices load asynchronously and prefers an Indian-locale voice. Remote playback voices also require online consent. Missing voices, permission errors and recognition-service failures are reported separately. Automatic playback may be blocked by the browser; Read reply aloud remains available and becomes a stop control during playback. Opening voice privacy does not itself grant consent or microphone permission.

Deterministic speech tests use controlled recognition events and voice lists. They do not prove physical microphone capture, remote speech service availability, or audible output. Live acceptance requires a person to grant microphone permission, say a short non-sensitive booking request, confirm one message is sent, and hear the reply. No payment is required. See [SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) and [voiceschanged](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis/voiceschanged_event).

## Shared widget language

Chat, secure booking, diagnostics and cart share an English/Kannada/Hindi preference in browser local storage under clinicflow:language. This stores a language code only. The optional lang URL parameter can choose the initial language. Each screen has a language control; document lang and date/currency formatters follow the selected language. The existing chat language field and notification-preference language field receive the selection. No new API contract or provider call was introduced.

The translations module contains curated widget labels, payment/consent messages, voice errors, and the eleven demonstration test names, descriptions and preparation instructions. UI placeholders, counts and monetary strings are substituted without changing underlying values. Patient messages and backend conversation replies retain their original text; the backend receives the selected reply language. Clinic names, doctor names, references, IDs and unknown clinic-authored content remain unchanged. Category options keep their original API values even when the visible label is translated. Search includes both original and translated catalog names and categories.

Unknown content falls back to its original language; this is not an arbitrary-content machine translation service. Clinical terminology and translations should receive clinic/native-speaker review before production use. Browser-owned date-picker controls, browser microphone dialogs and Razorpay-hosted checkout are controlled by their providers. Voice capture and playback still depend on browser/language support and installed voices; multilingual UI verification does not prove audible speech.

Verification: five regression tests cover complete translation keys, placeholder consistency, exact amounts/counts, unknown-data preservation, eleven diagnostic descriptions/preparation texts and safe language selection. Browser checks verified Kannada chat-to-booking navigation, Hindi cart totals and consent, localized dates and a Hindi backend reply. No email, payment, refund or Calendar write was executed.

## Senior-friendly patient widget review — 2026-12-02

Status: targeted accessibility improvements implemented; final acceptance remains open. This is not a WCAG certification or a claim that an older adult can use the product independently without user testing. Branch: feature/phase9-integration. No commit or push performed. Actual expenditure: INR 0.

Skills used: C:/Clinic Flow/.agents/skills/ui-ux-pro-max/SKILL.md and karpathy-guidelines/SKILL.md. Read the complete skill instructions across this and preceding turns, quick-reference and professional rules. Ran design-system research for healthcare accessible minimal (recorded in the ignored verification directory) and the React keyboard-focus search. Preserved the existing charcoal/warm-neutral palette and logo rather than adopting a new generated palette.

Problems found and corrected: 11–13px supporting text; icon-only voice actions; small touch targets; diagnostic filter overflow at 360px; colour-only slot selection; unclear AI identity; no explicit change-phone action; no way to dismiss post-confirmation questions. Text is now generally 16px for messages/forms/actions and 14px for supporting information, with 48px important targets and 54px primary actions. Language controls and long translated text wrap. Voice actions have visible labels. The header uses the actual clinic name and identifies the assistant as AI without a human online indicator. Configured contact text is shown only when available and not the known zero-number demo placeholder. Selected slots have a checkmark plus aria-pressed. OTP change-phone clears the code, preserves entered patient details and keeps the resend cooldown; its wait state is announced. Optional post-confirmation questions may be skipped.

Files changed for this review: apps/widget/src/widget-theme.css, components/ClinicChat.tsx, Embed.tsx and services/translations.ts, plus this guide. No API, database migration, payment provider or AI medical guardrail changes. No separate age mode or required accessibility toggle. Existing native dialog/close behavior remains.

Evidence: Git-ignored data/phase9-integration/senior-review/ contains screenshot PNGs and viewport-audit.json, language-layout-audit.json and keyboard-audit.json. After-fix screenshots cover chat, booking service selection and diagnostics at 320/390/1440px; Kannada/Hindi at 320/1440px; doctor selection, time selection and keyboard focus. Before views exist in prior conversation screenshots; an independent full before-screenshot set was not captured for this review.

Actual browser checks: 18 responsive combinations (three screens at 320,360,390,768,1024,1440) with no final document/panel horizontal overflow and no unnamed buttons found by the targeted DOM check. Twelve Kannada/Hindi screen/width combinations had no detected horizontal overflow. Keyboard Tab traversal reached doctor consultation, diagnostics, secure booking, composer, privacy and microphone. Actual configured doctor selection, backend availability, selected-slot pressed state and back navigation preserved the doctor choice. No slot was reserved in these checks. Browser-owned control labels may remain in the browser language.

Contrast: existing secondary text #625f56 is 6.38:1 on white and 5.90:1 on #f7f6f2. These are targeted text-pair calculations, not a complete audit of all component states. Focus outlines and reduced motion rules are present. No automated axe audit or full screen-reader audit was run.

Validation: TypeScript build and widget production build passed; full suite 83 integration tests plus 20 AI-agent tests passed (103 total, zero failures). Existing controlled fixtures cover OTP, payment verification, duplicate protection and confirmation. No new actual Razorpay checkout, refund, email or Google Calendar write was performed. UI changes after the suite were presentation-only and passed the final widget build/diff check.

Open acceptance items: actual browser 200% zoom could not be verified through the available controls (the attempted zoom shortcut did not change the page viewport); real mobile keyboard behavior, screen-reader review, physical voice capture/playback, medically reviewed translations, and real senior-user sessions remain unverified. A fresh browser booking through OTP, actual Razorpay checkout and confirmation was not performed; fixture coverage must not be described as provider verification. The brief's dedicated minimize control and broader appointment-management/confirmation actions have not been added. Do not show unsupported actions, invent contact details, or perform new financial operations to fill these gaps without the appropriate workflow/authorization. These open items prevent declaring every acceptance criterion complete.
