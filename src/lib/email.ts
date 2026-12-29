import { Resend } from 'resend';

// Initialize Resend only when needed (not during build)
let resendInstance: Resend | null = null;

function getResend(): Resend {
  if (!resendInstance) {
    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is not set');
    }
    resendInstance = new Resend(process.env.RESEND_API_KEY);
  }
  return resendInstance;
}

export async function sendLicenseEmail(
  email: string, 
  licenseKey: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const resend = getResend();
    
    // Use verified domain email
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Skrabble Keeper <noreply@mail.skrabblekeeper.com>';
    
    console.log('Sending license email to:', email);
    console.log('From:', fromEmail);
    
    const result = await resend.emails.send({
      from: fromEmail,
      to: email,
      subject: 'Your Skrabble Keeper Pro License Key 🎉',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f0e8; margin: 0; padding: 20px;">
          <div style="max-width: 500px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            
            <!-- Header -->
            <div style="background: #1e3a5f; padding: 30px; text-align: center;">
              <h1 style="color: #f5f0e8; margin: 0; font-size: 24px;">Skrabble Keeper Pro</h1>
              <p style="color: #f5f0e8; opacity: 0.8; margin: 10px 0 0 0;">Thank you for your purchase!</p>
            </div>
            
            <!-- Content -->
            <div style="padding: 30px;">
              <p style="color: #1e3a5f; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Your Pro license key is ready. Enter this key in the app to unlock all Pro features.
              </p>
              
              <!-- License Key Box -->
              <div style="background: #f5f0e8; border: 2px dashed #1e3a5f; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
                <p style="color: #1e3a5f; font-size: 12px; margin: 0 0 10px 0; text-transform: uppercase; letter-spacing: 1px;">Your License Key</p>
                <p style="color: #1e3a5f; font-size: 24px; font-weight: bold; margin: 0; font-family: monospace; letter-spacing: 2px;">
                  ${licenseKey}
                </p>
              </div>
              
              <p style="color: #1e3a5f; font-size: 14px; line-height: 1.6; margin: 20px 0 0 0;">
                <strong>How to activate:</strong><br>
                1. Open Skrabble Keeper<br>
                2. Click "Keeper Pro"<br>
                3. Enter your license key<br>
                4. Enjoy Pro features!
              </p>
              
              <!-- Pro Features -->
              <div style="background: #f5f0e8; border-radius: 8px; padding: 15px; margin: 20px 0;">
                <p style="color: #1e3a5f; font-size: 14px; font-weight: bold; margin: 0 0 10px 0;">Pro Features Included:</p>
                <ul style="color: #1e3a5f; font-size: 13px; margin: 0; padding-left: 20px; line-height: 1.8;">
                  <li>Dictionary validation</li>
                  <li>Game history & stats</li>
                  <li>Word lookup</li>
                  <li>Multi-lingual support</li>
                  <li>Turn timer</li>
                </ul>
              </div>
              
              <p style="color: #1e3a5f; opacity: 0.6; font-size: 12px; margin: 20px 0 0 0;">
                Keep this email safe - you'll need this key if you switch devices.
              </p>
            </div>
            
            <!-- Footer -->
            <div style="background: #f5f0e8; padding: 20px; text-align: center;">
              <p style="color: #1e3a5f; opacity: 0.6; font-size: 12px; margin: 0;">
                Questions? Reply to this email.<br>
                © ${new Date().getFullYear()} Skrabble Keeper
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
    });
    
    console.log('Email send result:', result);

    // Resend returns errors instead of throwing
    if (result.error) {
      return { success: false, error: result.error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Failed to send email:', error);
    // Log more details about the error
    if (error instanceof Error) {
      console.error('Error name:', error.name);
      console.error('Error message:', error.message);
      console.error('Error stack:', error.stack);
    }
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Failed to send email' 
    };
  }
}

// Plain notification to the site owner (ADMIN_EMAIL). Never throws, so it is
// safe to call from error paths.
export async function sendAdminEmail(
  subject: string,
  lines: string[]
): Promise<{ success: boolean; error?: string }> {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail) {
    console.warn('ADMIN_EMAIL is not set, skipping admin email:', subject);
    return { success: false, error: 'ADMIN_EMAIL is not set' };
  }

  try {
    const resend = getResend();
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Skrabble Keeper <noreply@mail.skrabblekeeper.com>';
    const escape = (text: string) =>
      text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

    const result = await resend.emails.send({
      from: fromEmail,
      to: adminEmail,
      subject: `[Skrabble Keeper] ${subject}`,
      text: lines.join('\n'),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e3a5f; font-size: 14px; line-height: 1.6;">
          ${lines.map((line) => `<p style="margin: 0 0 8px 0;">${escape(line) || '&nbsp;'}</p>`).join('')}
        </div>
      `,
    });

    if (result.error) {
      console.error('Failed to send admin email:', result.error);
      return { success: false, error: result.error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Failed to send admin email:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send email',
    };
  }
}

export interface Sale {
  source: string;
  email: string | null; // the app stores do not share the buyer's email
  reference: string;
  amount?: string;
  test?: boolean;
}

// Tell the owner about a new Pro license. Never throws (see sendAdminEmail).
export function sendSaleAlert(sale: Sale) {
  return sendAdminEmail(sale.test ? 'TEST Pro sale' : 'New Pro sale', [
    `Buyer: ${sale.email ?? 'not shared by the app store'}`,
    ...(sale.amount ? [`Amount: ${sale.amount}`] : []),
    `Bought through: ${sale.source}`,
    `Date: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`,
    `Reference: ${sale.reference}`,
  ]);
}

/** Sends a rendered game summary. Never throws, and never logs who it was for. */
export async function sendGameSummaryEmail(
  to: string,
  message: { subject: string; html: string; text: string }
): Promise<{ success: boolean }> {
  try {
    const from = process.env.RESEND_FROM_EMAIL || 'Skrabble Keeper <noreply@mail.skrabblekeeper.com>';
    const { error } = await getResend().emails.send({ from, to, ...message });
    if (error) console.error('Failed to send game summary:', error.name);
    return { success: !error };
  } catch (error) {
    console.error('Failed to send game summary:', error instanceof Error ? error.name : 'unknown error');
    return { success: false };
  }
}
