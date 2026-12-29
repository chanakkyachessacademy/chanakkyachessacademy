import { NextResponse } from 'next/server'
import { academyConfig } from '@/config/academy.config'

export const dynamic = 'force-dynamic'

// Escape HTML tag openers before embedding serialized values in a script element.
const scriptValue = (value: string) => JSON.stringify(value).replace(/</g, '\\u003c')

/**
 * Dedicated standalone Razorpay checkout handler.
 * Provides a top-level window checkout to bypass in-app browser and iframe sandboxing
 * restrictions that trigger "This browser is not supported. Try another browser."
 * Reference: breakoutex-ai-backend/src/endpoints/razorpay/checkout.ts
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const orderId = searchParams.get('orderId')
  const amountPaise = searchParams.get('amount')
  const name = searchParams.get('name') || academyConfig.name
  const description = searchParams.get('description') || 'Secure Payment'
  const prefillName = searchParams.get('prefillName') || ''
  const prefillEmail = searchParams.get('prefillEmail') || ''
  const prefillContact = searchParams.get('prefillContact') || ''
  const bookingData = searchParams.get('bookingData') || ''
  const planName = searchParams.get('planName') || ''
  const billingCycle = searchParams.get('billingCycle') || 'yearly'

  if (!orderId || !amountPaise) {
    return new Response(
      `<!DOCTYPE html>
      <html>
        <head><title>Invalid Payment Request</title><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
        <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0f172a; color: #fff; margin:0;">
          <div style="text-align: center; padding: 24px;">
            <h2>Invalid or Expired Payment Link</h2>
            <p style="color: #94a3b8;">Missing order identification or amount.</p>
            <a href="/" style="display: inline-block; margin-top: 16px; padding: 10px 20px; background: #eab308; color: #000; text-decoration: none; border-radius: 8px; font-weight: bold;">Return Home</a>
          </div>
        </body>
      </html>`,
      {
        status: 400,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
      }
    )
  }

  const razorpayKey = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || ''

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Secure Payment — ${academyConfig.name}</title>
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
    <style>
      :root {
        --primary: #eab308;
        --primary-hover: #ca8a04;
        --bg: #090d16;
        --card: #111827;
        --card-border: rgba(234, 179, 8, 0.15);
        --text: #f8fafc;
        --text-dim: #94a3b8;
      }
      * { box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        margin: 0;
        background-color: var(--bg);
        background-image: radial-gradient(circle at 50% 20%, rgba(234, 179, 8, 0.08), transparent 60%);
        color: var(--text);
        padding: 16px;
      }
      .card {
        background: var(--card);
        border: 1px solid var(--card-border);
        border-radius: 20px;
        padding: 32px 28px;
        max-width: 440px;
        width: 100%;
        text-align: center;
        box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.6);
      }
      .spinner {
        width: 48px;
        height: 48px;
        border: 3px solid rgba(234, 179, 8, 0.15);
        border-top: 3px solid var(--primary);
        border-radius: 50%;
        animation: spin 0.9s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        margin: 0 auto 20px;
      }
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      h1 {
        font-size: 20px;
        font-weight: 700;
        margin: 0 0 8px;
        color: var(--text);
      }
      p {
        font-size: 13px;
        color: var(--text-dim);
        line-height: 1.5;
        margin: 0 0 24px;
      }
      .amount-badge {
        display: inline-block;
        background: rgba(234, 179, 8, 0.1);
        border: 1px solid rgba(234, 179, 8, 0.25);
        color: var(--primary);
        padding: 6px 14px;
        border-radius: 9999px;
        font-weight: 700;
        font-size: 14px;
        margin-bottom: 20px;
        font-family: monospace;
      }
      .btn {
        display: block;
        width: 100%;
        background: var(--primary);
        color: #000;
        border: none;
        padding: 12px 20px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s;
        text-decoration: none;
      }
      .btn:hover {
        background: var(--primary-hover);
        transform: translateY(-1px);
      }
      .btn-secondary {
        background: transparent;
        color: var(--text-dim);
        border: 1px solid rgba(255, 255, 255, 0.1);
        margin-top: 10px;
      }
      .btn-secondary:hover {
        background: rgba(255, 255, 255, 0.05);
        color: var(--text);
      }
      .trust {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        font-size: 11px;
        color: #64748b;
        margin-top: 20px;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="spinner"></div>
      <div class="amount-badge">₹${(Number(amountPaise) / 100).toFixed(0)}</div>
      <h1 id="gateway-status" role="status">Launching Payment Gateway…</h1>
      <p id="gateway-help">Please wait while we connect to Razorpay. If the payment window does not open automatically, click the button below.</p>
      
      <button id="pay-btn" class="btn">Open Payment Window</button>
      <a href="/dashboard" class="btn btn-secondary">Cancel & Return to Dashboard</a>

      <div class="trust">
        <span>🔒 256-Bit SSL Secured • Razorpay Certified</span>
      </div>
    </div>

    <script>
      (function() {
        const orderId = ${scriptValue(orderId)};
        const amount = ${scriptValue(amountPaise)};
        const razorpayKey = ${scriptValue(razorpayKey)};
        const bookingDataRaw = ${scriptValue(bookingData)};
        const planName = ${scriptValue(planName)};
        const billingCycle = ${scriptValue(billingCycle)};

        let bookingPayload = null;
        if (bookingDataRaw) {
          try {
            bookingPayload = JSON.parse(bookingDataRaw);
          } catch(e) {
            console.error('Failed to parse bookingData', e);
          }
        }

        const options = {
          key: razorpayKey,
          amount: amount,
          currency: 'INR',
          name: ${scriptValue(name)},
          description: ${scriptValue(description)},
          order_id: orderId,
          prefill: {
            name: ${scriptValue(prefillName)},
            email: ${scriptValue(prefillEmail)},
            contact: ${scriptValue(prefillContact)}
          },
          theme: {
            color: '#eab308'
          },
          retry: {
            enabled: true,
            max_count: 3
          },
          modal: {
            ondismiss: function() {
              document.getElementById('gateway-status').textContent = 'Payment cancelled';
              document.getElementById('gateway-help').textContent = 'You can reopen checkout or return to your dashboard.';
            },
            escape: true,
            backdropclose: false
          },
          handler: function(response) {
            // Post verification to server
            fetch('/routes/verify-razorpay-payment', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                bookingData: bookingPayload,
                planName: planName,
                billingCycle: billingCycle
              })
            })
            .then(function(res) { return res.json(); })
            .then(function(data) {
              if (data.success) {
                if (bookingPayload) {
                  window.location.href = '/dashboard/book-session/confirmation?sessionId=' + encodeURIComponent(data.sessionId || '');
                } else {
                  window.location.href = '/dashboard?payment=success';
                }
              } else {
                alert('Payment verification issue: ' + (data.error || 'Please contact support'));
                window.location.href = '/dashboard';
              }
            })
            .catch(function(err) {
              console.error(err);
              alert('Error verifying payment. If amount was deducted, your session will be confirmed shortly.');
              window.location.href = '/dashboard';
            });
          }
        };

        function startPayment() {
          if (typeof Razorpay === 'undefined') {
            alert('Payment library is still loading. Please try again in 2 seconds.');
            return;
          }
          try {
            const rzp = new Razorpay(options);
            rzp.on('payment.failed', function(resp) {
              alert(resp.error && resp.error.description ? resp.error.description : 'Payment cancelled or failed');
            });
            rzp.open();
          } catch(e) {
            console.error('Razorpay open error', e);
            alert('Could not open payment window: ' + e.message);
          }
        }

        document.getElementById('pay-btn').onclick = startPayment;

        window.onload = function() {
          setTimeout(startPayment, 400);
        };
      })();
    </script>
  </body>
</html>`

  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer',
    },
  })
}
