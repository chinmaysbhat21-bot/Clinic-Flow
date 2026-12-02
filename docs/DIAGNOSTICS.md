# Diagnostic booking implementation status

Clinic-scoped diagnostic resources and tests use additive SQLite tables initialized by openDb. Existing records are preserved. No test or resource is seeded automatically. The local Lotus Clinic catalog contains explicitly fictional demonstration tests and prices.

## API and booking flow

Patient session headers are required for GET /api/diagnostics/tests, /categories and /resources. The test list supports search and category. Administrator bearer authentication is required for GET/POST /api/admin/diagnostics/tests and /resources, and GET /categories.

A bookable, non-referral test shows **Add to cart**. The top-right Cart button opens the selected tests, removal controls and summed INR total. Cart IDs are saved in browser session storage for returning to edit the selection. Book sample collection slot creates a server-validated combined test selection, then opens the existing booking page with clinicId, cartId and resourceId. The page loads resource/date availability, records consent, reserves an atomic hold, collects patient name and phone, verifies OTP, and then opens the existing payment step. Appointment confirmation requires backend payment verification. Diagnostic bookings skip consultation symptom questions.

Compatibility: existing availability and reservation requests keep doctorId and serviceId. For a diagnostic booking these contain the diagnostic resource ID and test ID respectively. No synthetic doctor is created. Fee and duration come from the clinic test record, and the existing hold snapshots the price. Existing hold, OTP, payment, confirmation and reconciliation state transitions remain authoritative. No transaction spans a provider request.

## Current scope and safety limits

This implementation supports only single-capacity diagnostic resources on clinics using the mock scheduling adapter. Google-backed diagnostic scheduling and capacities above one fail closed with DIAGNOSTIC_RESOURCE_UNSUPPORTED. Referral-required, inactive or non-bookable tests fail closed with DIAGNOSTIC_APPROVAL_REQUIRED. Patient-specific referral authorization is not implemented; do not turn off a real test referral requirement to bypass it.

Existing overlap checks cover active holds and appointments using the resource ID across different tests. Cancellation and rescheduling provider behavior has not been separately verified for diagnostics. Full diagnostic admin management, resource-aware historical display, multilingual catalog text and real provider diagnostic scheduling remain follow-up work.

## Verification

The integration regression uses controlled OTP/payment/provider fixtures to verify authoritative pricing, overlap rejection, confirmation idempotency, and absence of synthetic doctor records. Browser verification covers the catalog Book slots link and actual local availability list. No new real or Test Mode payment was executed for this change.

## Combined collection contract

Patient-authenticated POST /api/diagnostics/carts accepts only {testIds: string[]} with 1–10 distinct IDs. Prices are never accepted from the client. All tests must be active, bookable, non-referral and belong to the same clinic and resource. The collection duration conservatively sums each test duration (maximum 240 minutes); the total sums integer minor-unit fees. Mixed resources are rejected for separate bookings.

The response uses the standard envelope and includes id, name, fee, duration, resourceId, bookable, referralRequired and items [{id,name,fee}]. GET /api/diagnostics/carts/:id retrieves and revalidates a quote. The additive diagnostic_carts table stores immutable test/price snapshots without patient data. Identical current selections reuse a deterministic ID; changes to prices, durations or resource assignments reject stale quotes before reservation. Existing holds retain their original fee snapshots.

For cart booking, serviceId is the cart ID and doctorId is the collection resource ID. One atomic hold reserves the entire collection window, followed by the existing OTP, payment and confirmation flow. There is one appointment and payment, with the cart row retaining test line items. This adds endpoints without changing existing consultation request shapes. Jay and Nandan should use the returned fee and IDs, never compute a payable amount independently.

Verification: the file-backed regression covers totals, tampered prices, duplicates, restricted/missing tests, resource mismatch, clinic isolation, stale quotes, reopen persistence, overlap protection, OTP, fixture payment and duplicate confirmation. Browser verification added CBC (₹400) and Thyroid Profile (₹600), displayed ₹1,000, and opened 30-minute collection slots. No provider payment was executed.

## Expanded demonstration catalog

The explicit seed utility adds 11 blood-test services (CBC, fasting glucose, thyroid profile, HbA1c, lipid profile, liver function panel, creatinine, vitamin B12, vitamin D, ferritin and CRP). Card descriptions explain what each test measures; they do not interpret patient results. Descriptions are paraphrased from [MedlinePlus medical tests](https://medlineplus.gov/lab-tests/) and [thyroid tests](https://medlineplus.gov/thyroidtests.html). Each catalog entry retains its source URL in the seed data.

Run only against the fictional demonstration database:

    node --import tsx apps/api/src/seed-demo-diagnostics.ts --database data/phase9-integration/email-demo.sqlite --clinic lotus

The command requires an explicit database and clinic, rejects production mode and non-mock scheduling clinics, preserves existing record IDs, prices and referral/bookability flags, and creates no patients or bookings. It replaces only the original placeholder descriptions and preserves clinic-authored descriptions. Existing database initialization does not populate the catalog automatically. New prices and 15-minute collection durations are demonstration values; report turnaround is not promised. Clinic approval is required before using this demo catalog in a real service.
