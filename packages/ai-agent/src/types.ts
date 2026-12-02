export type Language = "en" | "kn" | "hi";

export type Intent =
  | "book_appointment"
  | "search_doctors"
  | "search_services"
  | "availability"
  | "booking_status"
  | "cancel_booking"
  | "reschedule_booking"
  | "faq"
  | "human"
  | "medical_advice"
  | "other";

export type TimePreference = "morning" | "afternoon" | "evening" | "any";

export interface ExtractedIntent {
  intent: Intent;
  service: string | null;
  doctor: string | null;
  specialization: string | null;
  preferredDate: string | null;
  timePreference: TimePreference | null;
  bookingId: string | null;
  faqTopic: string | null;
  patientReportedConcern: string | null;
  followUpQuestion?: string | null;
  conversationalAnswer?: string | null;
}

export interface AgentState {
  intent: Intent | null;
  serviceId: string | null;
  serviceName: string | null;
  doctorId: string | null;
  doctorName: string | null;
  preferredDate: string | null;
  timePreference: TimePreference | null;
  bookingId: string | null;
  availableSlots: Slot[];
  userMessageCount: number;
  symptomQuestionCount?: number;
  reportedFacts?: string[];
  recentTurns?: { role: "user" | "assistant"; text: string }[];
  lastTurnIntent?: Intent;
  askedIntakeQuestions?: string[];
}

export interface Slot {
  start: string;
  end: string;
}

export interface ChatRequest {
  /** Server-derived consent only; never accept this flag from the public request body. */
  intakeConsented?: boolean;
  selectedDoctorId?: string;
  message: string;
  language: Language;
}

export type ChatAction =
  | { type: "SHOW_DOCTORS"; doctors: Doctor[] }
  | { type: "SELECT_SLOT"; slots: Slot[]; booking?: { doctorId: string; serviceId: string; date: string; timezone: string } }
  | { type: "VERIFY_OTP"; holdId: string }
  | { type: "PAY"; holdId: string; orderId: string; amount: number; currency: "INR"; keyId: string }
  | { type: "CONFIRMED"; bookingId: string; reference: string }
  | { type: "HANDOFF"; contact: string };

export interface ChatResponse {
  message: string;
  language: Language;
  actions: ChatAction[];
  state: AgentState;
  /** Per-turn only; never serialize or persist this without backend-recorded consent and a confirmed booking. */
  briefingCandidate?: string;
}

export interface ToolContext {
  clinicId: string;
  sessionId: string;
}

export interface IntentExtractionContext extends Pick<AgentState, "intent" | "serviceName" | "doctorName" | "preferredDate" | "timePreference"> {
  intakeConsented?: boolean;
  recentTurns?: AgentState["recentTurns"];
  verifiedKnowledge?: { doctors: Doctor[]; services: Service[]; faqs: FAQ[] };
  /** Verified clinic catalog names; used only to resolve multilingual follow-up selections. */
  symptomQuestionCount?: number;
  reportedFacts?: string[];
  doctorOptions?: string[];
  serviceOptions?: string[];
}

export interface Doctor {
  id: string;
  name: string;
  specialization?: string;
  serviceIds?: string[];
}

export interface Service {
  id: string;
  name: string;
  duration?: number;
  fee?: number;
}

export interface ClinicInfo {
  id: string;
  name: string;
  timezone?: string;
  contact?: string;
  emergencyInstructions?: string;
}

export interface FAQ {
  question: string;
  answer: string;
}

export type ToolName =
  | "getClinic"
  | "getDoctors"
  | "getServices"
  | "getSlots"
  | "getFAQs"
  | "getBooking"
  | "handoff";

export interface AgentTools {
  executeTool(name: ToolName, input: Record<string, unknown>, context: ToolContext): Promise<unknown>;
}

export interface IntentExtractor {
  readonly groundedConversation?: boolean;
  phraseBookingGuidance?(guidance: string, language: Language, context: IntentExtractionContext): Promise<string>;
  extract(message: string, language: Language, currentDate: string, context?: IntentExtractionContext): Promise<ExtractedIntent>;
  translateFaq?(answer: string, language: Language): Promise<string>;
}

export interface AgentConfig {
  now?: () => Date;
  timezone?: string;
  maxSlots?: number;
  /** Receives a sanitized failure category without provider messages or request content. */
  onExtractionFailure?: (diagnostic: ExtractionFailureDiagnostic) => void;
}

export interface ExtractionFailureDiagnostic {
  stage: "context_preparation" | "intent_extraction";
  kind: "invalid_output" | "timeout" | "provider_error" | "unexpected_error";
  status?: number;
}
