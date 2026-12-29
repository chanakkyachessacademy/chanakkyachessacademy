import { getPortal } from '@/lib/portal'
import { fulfillRazorpayMembership } from '@/lib/razorpay-membership'
import { getPayload } from "payload";
import config from "@payload-config";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { academyConfig } from "@/config/academy.config";

import { qaMailCaptureEnabled } from '@/utilities/qaMailCapture'
import Razorpay from 'razorpay'
import { plans, sessionPricings } from '@/lib/plans'
import { privateBookingConflict } from '@/lib/academy/schedule'
import { withBookingLock } from '@/lib/academy/booking-lock'

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingData,
    } = await req.json();

    if (![razorpay_order_id, razorpay_payment_id].every((value) => typeof value === 'string' && /^[a-zA-Z0-9_]+$/.test(value)) ||
        typeof razorpay_signature !== 'string' || !/^[0-9a-f]{64}$/i.test(razorpay_signature)) {
      return NextResponse.json({ error: 'Invalid payment verification request' }, { status: 400 })
    }

    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET!)
      .update(body.toString())
      .digest("hex");

    const isSignatureValid = crypto.timingSafeEqual(Buffer.from(expectedSignature, 'hex'), Buffer.from(razorpay_signature, 'hex'));

    if (isSignatureValid) {
      const user = await getCurrentUser();
      if (!user) {
        return NextResponse.json({ error: "User not authenticated" }, { status: 401 });
      }

      if (getPortal(user) !== 'student') return NextResponse.json({ error: 'A student account is required.' }, { status: 403 })

      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID!,
        key_secret: process.env.RAZORPAY_KEY_SECRET!,
      })
      const [order, payment] = await Promise.all([
        razorpay.orders.fetch(razorpay_order_id),
        razorpay.payments.fetch(razorpay_payment_id),
      ])
      const notes = order.notes
      const planName = typeof notes?.planName === 'string' ? notes.planName : ''
      const billingCycle = notes?.billingCycle === 'monthly' ? 'monthly' : 'yearly'
      const sessionPricing = notes?.bookingType === 'session'
        ? sessionPricings.find((item) => item.id === notes?.sessionType)
        : undefined
      const plan = notes?.bookingType === 'subscription' ? plans.find((item) => item.id === planName) : undefined
      const price = sessionPricing?.price ?? (billingCycle === 'monthly' ? plan?.monthlyPrice : plan?.yearlyPrice)
      if (!price || notes?.userId !== user.id || payment.order_id !== order.id ||
          payment.status !== 'captured' || payment.currency !== 'INR' || Number(payment.amount) !== price * 100 ||
          Boolean(bookingData) !== Boolean(sessionPricing)) {
        return NextResponse.json({ error: 'Payment does not match the order' }, { status: 400 })
      }

      const payload = await getPayload({ config });
      if (plan) {
        await fulfillRazorpayMembership(payload, {
          paymentId: razorpay_payment_id, orderId: order.id, userId: user.id, planId: plan.id,
          cycle: billingCycle, paise: Number(payment.amount), createdAtSeconds: Number(payment.created_at),
        })
        return NextResponse.json({ success: true, message: 'Payment verified successfully' })
      }
      const previousPayment = await payload.find({
        collection: 'payments',
        where: { paymentId: { equals: razorpay_payment_id }, status: { equals: 'successful' } },
        limit: 1,
      })
      if (previousPayment.totalDocs) {
        return NextResponse.json({ error: 'Payment has already been processed' }, { status: 409 })
      }

      // Handle 1-on-1 Private Session Booking
      if (sessionPricing) {
        const {
          coachId,
          scheduledAt,
          studentGoals,
          pgnForReview,
        } = bookingData;
        const { durationMins, id: sessionType, price: amount } = sessionPricing;

        if (typeof coachId !== 'string' || typeof scheduledAt !== 'string' || !Number.isFinite(Date.parse(scheduledAt))) {
          return NextResponse.json({ error: 'Invalid scheduling details' }, { status: 400 })
        }
        if (notes?.coachId && (notes.coachId !== coachId || notes.scheduledAt !== new Date(scheduledAt).toISOString())) {
          return NextResponse.json({ error: 'Booking time does not match its order.' }, { status: 400 })
        }

        // Retrieve coach's personal Google Meet link (only if it has a specific meeting room path)
        let meetLink = '';
        if (coachId) {
          try {
            const coachUser = await payload.findByID({
              collection: 'users',
              id: coachId,
            });
            if (!coachUser.roles.some((role) => role === 'coach' || role === 'admin')) {
              return NextResponse.json({ error: 'Invalid coach' }, { status: 400 })
            }
            const rawLink = coachUser.personalMeetLink?.trim() || '';
            if (/^https:\/\/meet\.google\.com\/[a-zA-Z0-9-]+$/.test(rawLink)) {
              meetLink = rawLink;
            }
          } catch (e) {
            console.warn('Could not fetch coach user for meet link:', e);
          }
        }

        const session = await withBookingLock(payload, coachId, user.id, async () => {
          if (await privateBookingConflict(payload, coachId, user.id, scheduledAt, durationMins)) return null
          return payload.create({
          collection: 'one-on-one-sessions',
          data: {
            student: user.id,
            coach: coachId,
            scheduledAt,
            durationMins: durationMins || 60,
            sessionType: sessionType || 'personalized_coaching',
            studentGoals: studentGoals || '',
            pgnForReview: pgnForReview || '',
            meetLink,
            status: 'confirmed',
            amount: amount,
            razorpayOrderId: razorpay_order_id,
            razorpayPaymentId: razorpay_payment_id,
          },
          })
        });
        if (!session) {
          return NextResponse.json({ error: 'That slot is now occupied. Contact the academy to reconcile this payment.' }, { status: 409 })
        }

        const dateStr = scheduledAt ? new Date(scheduledAt).toLocaleString('en-IN', {
          dateStyle: 'medium',
          timeStyle: 'short',
          timeZone: 'Asia/Kolkata',
        }) : 'Scheduled Date';

        // Create in-app notifications
        try {

          const studentNotification = meetLink
            ? `Your 1-on-1 session is confirmed for ${dateStr} IST. Meet Link: ${meetLink}`
            : `Your 1-on-1 session is confirmed for ${dateStr} IST. Dedicated Google Meet link will be provided prior to class.`;

          await payload.create({
            collection: 'notifications',
            data: {
              user: user.id,
              type: 'payment',
              message: studentNotification,
              link: '/dashboard',
            },
          });

          if (coachId) {
            await payload.create({
              collection: 'notifications',
              data: {
                user: coachId,
                type: 'general',
                message: `New 1-on-1 booked: ${user.name || user.email} for ${dateStr} IST. Focus: ${studentGoals || sessionType}`,
                link: '/coach',
              },
            });
          }

          // Tier 1 Critical Email: Send booking receipt & session details to student
          if ((process.env.RESEND_API_KEY || qaMailCaptureEnabled()) && user.email) {
            try {
              const meetSectionHtml = meetLink
                ? `<p style="margin: 0;"><strong>Google Meet URL:</strong> <a href="${meetLink}" style="color: #2563eb; font-weight: bold;" target="_blank">${meetLink}</a></p>`
                : `<p style="margin: 0; color: #4b5563;"><strong>Google Meet Link:</strong> Your coach will prepare your custom curriculum and share your dedicated meeting link before class starts via email and your Student Dashboard.</p>`;

              await payload.sendEmail({
                to: user.email,
                subject: `Confirmed: 1-on-1 Chess Coaching with ${academyConfig.coach.name}`,
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #1f2937; line-height: 1.6;">
                    <h2 style="color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 8px;">1-on-1 Chess Session Confirmed!</h2>
                    <p>Dear ${user.name || 'Student'},</p>
                    <p>Your private session booking with ${academyConfig.coach.name} at ${academyConfig.name} is confirmed.</p>
                    <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
                      <p style="margin: 0 0 8px;"><strong>Date & Time:</strong> ${dateStr} IST</p>
                      <p style="margin: 0 0 8px;"><strong>Duration:</strong> ${durationMins || 60} minutes</p>
                      <p style="margin: 0 0 8px;"><strong>Amount Paid:</strong> ₹${amount || 0}</p>
                      ${studentGoals ? `<p style="margin: 0 0 8px;"><strong>Topic / Focus:</strong> ${studentGoals}</p>` : ''}
                      ${meetSectionHtml}
                    </div>
                    <p>Please make sure you are ready 5 minutes prior to the scheduled time. Have your questions, training goals, or recent games ready.</p>
                    <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
                    <p style="color: #6b7280; font-size: 13px; margin: 0;">${academyConfig.name}</p>
                  </div>
                `,
              });
            } catch (emailErr) {
              console.warn('Failed to send session confirmation email:', emailErr);
            }
          }
        } catch (notifErr) {
          console.warn('Notification creation error:', notifErr);
        }

        // Log successful 1-on-1 session payment in Payments collection
        try {
          await payload.create({
            collection: 'payments',
            data: {
              user: user.id,
              amount: amount || 0,
              currency: 'INR',
              status: 'successful',
              gateway: 'razorpay',
              bookingType: 'session',
              planName: `1-on-1 Session (${sessionType || 'Coaching'})`,
              billingCycle: 'one_time',
              orderId: razorpay_order_id,
              paymentId: razorpay_payment_id,
              notes: `1-on-1 Session confirmed for ${dateStr} IST`,
              metadata: {
                sessionId: session.id,
                meetLink,
                bookingData,
              },
            },
            overrideAccess: true,
          });
        } catch (payLogErr) {
          console.warn('Could not log session payment to Payments collection:', payLogErr);
        }

        return NextResponse.json({
          success: true,
          message: '1-on-1 session booked and confirmed successfully!',
          sessionId: session.id,
          meetLink,
        });
      }

      return NextResponse.json({ error: 'Unsupported order' }, { status: 400 })
    } else {
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }
  } catch (err) {
    console.error("Verification error:", err);
    return NextResponse.json({ error: "Failed to verify payment" }, { status: 500 });
  }
}
