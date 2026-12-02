import { z } from 'zod';
export const BookingStatus = z.enum(['AVAILABLE','HELD','OTP_VERIFIED','PAYMENT_PENDING','PAYMENT_VERIFIED','CONFIRMATION_PENDING','CONFIRMED','EXPIRED','CANCELLED','PAYMENT_FAILED','REFUND_PENDING','REFUNDED']);
export const PaymentStatus = z.enum(['CREATED','VERIFIED','FAILED','REFUND_PENDING','REFUNDED']);
export const AdminRole = z.enum(['OWNER','MANAGER','STAFF']);
export type AdminRoleType = z.infer<typeof AdminRole>;
export const language = z.enum(['en','kn','hi']);
export const slotQuery = z.object({doctorId:z.string().min(1),serviceId:z.string().min(1),date:z.iso.date()});
export const holdRequest = slotQuery.omit({date:true}).extend({start:z.iso.datetime()});
export const consentRequest = z.object({booking:z.literal(true),briefing:z.boolean().default(false)});
export const phoneRequest = z.object({holdId:z.string(),phone:z.string().regex(/^\+[1-9]\d{7,14}$/)});
export const otpRequest = phoneRequest.extend({patientName:z.string().trim().min(1).max(100).optional(),code:z.string().regex(/^\d{6}$/)});
export const holdIdRequest = z.object({holdId:z.string()});
export const paymentVerifyRequest = z.object({holdId:z.string(),razorpay_order_id:z.string(),razorpay_payment_id:z.string(),razorpay_signature:z.string()});
const intakeAnswer=z.string().trim().min(1).max(450);
export const briefingRequest = z.union([
 z.object({patientReportedSummary:z.string().min(1).max(2000)}).strict(),
 z.object({concern:intakeAnswer,onset:intakeAnswer,impact:intakeAnswer}).strict(),
]);
export const ChatAction = z.discriminatedUnion('type',[
 z.object({type:z.literal('SHOW_DOCTORS'),doctors:z.array(z.object({id:z.string(),name:z.string(),specialization:z.string().optional()}))}),
 z.object({type:z.literal('SELECT_SLOT'),booking:z.object({doctorId:z.string(),serviceId:z.string(),date:z.string(),timezone:z.string()}).optional(),slots:z.array(z.object({start:z.string(),end:z.string()}))}),
 z.object({type:z.literal('VERIFY_OTP'),holdId:z.string()}),
 z.object({type:z.literal('PAY'),holdId:z.string(),orderId:z.string(),amount:z.number().int(),currency:z.literal('INR'),keyId:z.string()}),
 z.object({type:z.literal('CONFIRMED'),bookingId:z.string(),reference:z.string()}),
 z.object({type:z.literal('HANDOFF'),contact:z.string()})]);
export type BookingState=z.infer<typeof BookingStatus>;
export const patientAppointmentConfirmation=z.object({
 id:z.string(),reference:z.string(),doctor_id:z.string(),service_id:z.string(),
 start:z.iso.datetime(),end:z.iso.datetime(),state:BookingStatus,
 fee:z.number().int().nullable(),duration:z.number().int().nullable(),
});
export const adminAppointmentDetail=patientAppointmentConfirmation.extend({patientName:z.string().optional(),patientBriefing:z.string().optional()});
export type AdminAppointmentDetail=z.infer<typeof adminAppointmentDetail>;
export type ApiResponse<T>={ok:true;data:T;requestId:string}|{ok:false;error:{code:string;message:string};requestId:string};
export type Slot={start:string;end:string};
export interface BookingAdapter {
 lookupBooking?(id:string):Promise<{id:string;doctorId:string;start:string;end:string;state:string}|null>;
 confirmationLookupId?(holdId:string):string;
 getSlots(input:{doctorId:string;start:string;end:string}):Promise<Slot[]>;
 holdSlot(input:{id:string;doctorId:string;start:string;end:string;expiresAt:string}):Promise<string>;
 findOrCreatePatient(input:{id:string;phone:string}):Promise<string>;
 confirmBooking(input:{id:string;doctorId:string;start:string;end:string;patientId:string}):Promise<string>;
 rescheduleBooking(id:string,input:Slot & {doctorId:string}):Promise<void>;
 cancelBooking(id:string):Promise<void>;
}
export const toolArguments={getClinic:z.object({}),getDoctors:z.object({}),getServices:z.object({}),getSlots:slotQuery,holdSlot:holdRequest,getBooking:z.object({bookingId:z.string()}),cancelBooking:z.object({bookingId:z.string()}),rescheduleBooking:z.object({bookingId:z.string(),holdId:z.string()}),getFAQs:z.object({}),handoff:z.object({})};
export type ToolName=keyof typeof toolArguments;
export interface TrustedToolContext {clinicId:string;sessionId:string}
