# Assistant conversation review — 2 December 2026

Status: local improvements verified; the complete overhaul acceptance checklist remains open. No commit or push.

## Audit and implemented changes

Karpathy Guidelines and UI/UX Pro Max were read. The UX search was narrowed to AI loading feedback after the initial query returned mostly unrelated results. Existing readable controls, AI identification, typing feedback, branding and booking buttons were retained. No new dashboard design was introduced.

Confirmed root causes: Gemini extracted intent but did not normally generate answers; only booking fields, not recent dialogue, reached the model; FAQ matching relied on English token overlap; diagnostic data was absent from the knowledge bridge; informational interruptions could replace booking intent; four intake questions were allowed; exact duplicate questions were not blocked; provider failures misleadingly asked for more information or blamed clinic scheduling.

The existing Gemini integration now produces schema-validated conversational answers from a fresh, clinic-scoped snapshot of active doctors, services and approved FAQs, including diagnostic descriptions, minor-unit prices, preparation, samples, referral requirements and report timing. Missing qualifications, experience, policies and facilities remain missing; no credentials or invented profile fields were added. Existing tools are reused, not duplicated. Knowledge is bounded to 50 doctors, 50 services and 80 FAQ entries with bounded text. Catalog changes are fetched each turn.

Recent dialogue is bounded to 12 turns of 1,200 characters and held in the existing authenticated session cache. State retains the selected doctor, service and date through informational interruptions and language changes. The current question is answered without displaying unnecessary booking actions. Exact catalog selections, emergency messages, medical boundaries, booking status and financial transitions remain deterministic. Ordinary booking guidance can be rephrased by Gemini without changing backend actions; this optional request has a 3-second timeout and retains original guidance on failure. Informational turns combine classification and generation in one request. No automatic provider retries or randomized sentence banks were introduced; generation temperature remains unchanged.

Common credential formats, long numeric identifiers and email addresses are scrubbed before model extraction and bounded-history storage. This is NOT full patient de-identification. Never enter actual patient information in the free-tier demonstration.

Intake questions now require backend-recorded briefing consent, stop at three across languages, suppress exact duplicates and respect decline/skip. Facts remain exact patient excerpts. The current consent UI is still in secure booking; a dedicated conversational consent journey is not implemented. The first-question instruction is “What brought you here?” only when the concern was not already supplied. This instruction is not a guarantee of clinical appropriateness.

The existing confirmed-booking and durable-consent checks still govern summary persistence. Briefing display now additionally requires an explicit clinical briefing access grant; ordinary clinic administration access alone is insufficient. No automatic grants are created, including for OWNER. Existing summaries remain stored and are omitted from appointment-detail responses for ungranted accounts.

## Additive migration and administration handoff

`clinical_briefing_access(admin_id PRIMARY KEY REFERENCES admins(id), clinic_id REFERENCES clinics(id), granted_at)` is created additively during database initialization. No records are deleted or rewritten. The appointment-detail contract already permits omitted `patientBriefing`; no required response field or public request shape changed.

An authorized database operator must review the individual staff member's clinical role and clinic before inserting an access grant for that admin ID and matching clinic ID. Remove that row to revoke access. Do not grant every administrator access by default. There is no new public grant-management endpoint. Separate assigned-doctor accounts and finer appointment-level clinical permissions remain unimplemented. Jay should show “No authorized summary available” when the optional field is absent; do not interpret omission as absence of a stored summary. Nandan should retain the authenticated clinic/session boundary and must not send `intakeConsented` from the browser: it is server-derived.

## Research for three question areas

Sources reviewed:

- [NCBI Clinical Methods — The Medical Interview](https://www.ncbi.nlm.nih.gov/sites/books/NBK349/?report=reader): start from the patient's presenting concern and understand its chronology and characteristics.
- [NCBI — SOAP Notes](https://www.ncbi.nlm.nih.gov/books/NBK482263/): distinguish subjective patient reports from assessment; onset and duration describe the history of the concern.
- [SAEM — Documentation of ED Encounters](https://www.saem.org/about-saem/academies-interest-groups-affiliates2/cdem/for-students/online-education/m3-curriculum/documentation/documentation-of-ed-encounters): presenting complaint and chronological history include timing, characteristics and aggravating factors.

Selected areas: (1) the patient's own reason for visiting, (2) when it began and how long it has lasted, (3) patient-reported characteristics, functional impact or triggers they want the doctor to know. These support a short handoff without applying a diagnostic framework. Ask only missing information, one question at a time; three is a ceiling. A qualified clinician must review the final intake before clinical deployment. No examination, diagnostic interpretation, treatment, recommended investigations or clinical risk score is supported.

Emergency handling remains a conservative safeguard, not validated triage. Clause-level negation and explicitly historical English descriptions no longer automatically trigger the same keyword alarm; a separate current warning sign still triggers urgent guidance. English, Kannada and Hindi examples are tested. This does not establish comprehensive multilingual clinical sensitivity or specificity.

## Actual provider evidence

The minimal request succeeded with the configured model default `gemini-3.5-flash-lite`; no key was displayed. Actual Gemini requests used fictional catalogs and no booking mutations. These are real model calls with controlled backend knowledge, not live clinic availability or real patient tests.

Two repeated runs tested greeting, doctor enquiry and opening-hours enquiry five times each. Latest run: greetings varied; doctor wording was largely identical; fact wording for hours often stayed identical. That is recorded rather than presented as universal variation. The latest repeated run recorded HTTP 503 and HTTP 429. Failed requests are not successful variation samples. No unbounded retries were used. Provider-error wording now identifies temporary assistant unavailability and preserves booking choices.

A subsequent five-turn live sequence completed without provider errors: consultation with Dr Rao tomorrow morning → qualifications interruption → resume booking → Kannada hours enquiry → Hindi CBC-price enquiry. Doctor and date remained unchanged. The model acknowledged that qualifications were absent instead of inventing degrees. Kannada and Hindi replies used their selected scripts. Fixture availability intentionally returned no slots; no appointment was created.

Before: ordinary answers came from fixed templates; FAQ retrieval could miss direct questions; there was no recent transcript. After example: “What are her qualifications?” → “Dr Rao specializes in Dentistry. Her specific qualifications are not listed in our verified records.” The same doctor and date remained selected. The repeated identical no-slot response is retained as clear factual guidance, not fabricated variety.

Sanitized fictional transcripts and test logs are in the Git-ignored `data/phase9-integration/` directory: `assistant-live-evidence.json`, `assistant-live-final.json`, `assistant-live-continuity.json`, `assistant-overhaul-tests.log`. No real patient records, secrets or payment information are in those transcripts.

## Remaining acceptance and deployment limitations

- Unpaid Gemini terms prohibit submitting sensitive/personal information, describe potential human review and restrict clinical-practice use: [Google Gemini API terms](https://aistudio.google.com/docs/terms). Real patient intake/AI-generated clinical briefings are not approved for this configuration. No billing was enabled to bypass this restriction.
- Generated prose is not a deterministic guarantee of factuality or medical safety. Clinical review and broader adversarial evaluation remain required.
- No new model-generated structured clinical summary has been introduced. Existing exact-excerpt, consented summary storage remains; it avoids hallucinated facts. Structured summary fields, timestamps in every requested dashboard location and an assigned-doctor authorization model remain open.
- Browser-based complete booking and all requested conversational scenarios have not been re-exercised in this change. Automated fixture tests cover the existing booking/payment flow; no actual payments, refunds, emails or Calendar writes were performed.
- No new chat-side diagnostic mutation tool was added; existing diagnostic catalog/cart/secure booking is retained.
- Session dialogue remains memory-resident with the existing 24-hour expiry and is lost on server restart; durable bookings and outbox records are unaffected.
- Semantic duplicate questions across languages are instructed through context; only exact normalized duplicate text and the three-question ceiling are deterministically enforced.
- Free-tier 429/503 availability remains a demonstrated limitation. Do not claim production readiness or that every acceptance condition is complete.

No paid service or billing change was made; no transaction was executed. Provider-account billing status was not independently audited.

## Verification result and files changed in this review

Final verification: root TypeScript build passed; widget TypeScript/Vite production build passed; 84 integration tests and 28 AI-agent tests passed (112 total, zero failures); ordinary `git diff --check` passed. Existing tests were retained. Two briefing-read tests now explicitly grant clinical permission before retaining their existing positive summary assertions; ungranted access and revocation are also checked. The prior four-question assertion was updated to the newly requested three-question requirement. Eight AI-agent regression tests and one file-backed permission persistence test were added.

Files touched for this review (other dirty files predate it): `apps/api/src/db.ts`, `server.ts`, `tools.ts`; `packages/ai-agent/src/agent.ts`, `gemini-intent-extractor.ts`, `types.ts`, `schemas.ts`, `locales.ts`, `safety.ts`, new `model-text.ts`; `packages/ai-agent/test/agent.test.mjs`; `tests/integration/booking.test.ts`; `docs/API_CONTRACT.md`, `docs/openapi.yaml`, and this report. No frontend component was redesigned in this review. The latest code has not been restarted into the previously running demo process or independently exercised through the browser; production compilation is not a browser integration pass.

## Romanized Kannada follow-up

Added Kannada-in-Latin-script understanding and matching reply style to the existing Gemini extraction and booking-language prompts. Current patient wording is now included when phrasing booking guidance; short follow-ups can retain the established style from bounded history. Ordinary English remains English, and verified doctor/service names are preserved. No public API fields or frontend language codes changed; the UI-selected language remains the fallback metadata. Speech synthesis still uses the selected UI locale, so automatic pronunciation of Romanized replies is not verified.

Actual Gemini checks with fictional input and recorded fixture consent: `Nange Jora bartide` produced `Eshtu dina inda jora ide nimge?`; `3 dina inda` was understood as duration and did not repeat the duration question. A Romanized clinic-hours enquiry produced mixed Kannada/English in Latin letters after instruction refinement; an ordinary English enquiry stayed English. This verifies the examples, not every dialect or transliteration. Native-speaker wording review remains advisable. Without recorded consent, symptom follow-ups remain disabled.

Three regression tests cover prompt instructions, latest-message propagation without losing doctor selection, and representative Romanized emergency phrases. Final TypeScript build passed; 84 integration + 31 agent tests passed (115 total); diff check passed. Evidence is Git-ignored under `data/phase9-integration/romanized-kannada-*.json` and `romanized-kannada-tests.log`. No commit/push or running-service restart was performed.
