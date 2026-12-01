/**
 * Backend Handler for Stephen Gyan Bimpong's Portfolio
 * Handles: Form Submissions, Paystack Verification, and Email Notifications
 *
 * SETUP (Apps Script editor → Project Settings → Script Properties):
 *   PAYSTACK_SECRET_KEY = sk_live_...   (must be the LIVE secret key, matching the pk_live_ key in main.js)
 * Never paste the secret key into this file: it is committed to a public repository.
 * After editing, publish with Deploy → Manage deployments → Edit → New version (keeps the same /exec URL).
 */

const CONFIG = {
  SPREADSHEET_ID: '1VjAEn55aYmWr0U-i1JM1tjTts50D6m1Qyrhwrqd-uoY',
  ADMIN_EMAIL: 'mrgyan@veritrack.cloud',
  CURRENCY: 'GHS',
  // Source of truth for prices (GHS). Must match the packages offered on /coaching.
  PRICES: {
    'Foundations Program': 1500,
    'Career Accelerator Program': 4500,
    'Tech Leadership': 10000
  },
  ENGAGEMENT_TYPES: ['Website', 'Enterprise Web App', 'Mobile Solution', 'System Architecture', 'Automation', 'Consultation'],
  FORM_TYPES: ['contact', 'payment', 'engagement'],
  // Anti-abuse limits for confirmation emails sent to submitted addresses
  USER_EMAIL_COOLDOWN_SECONDS: 600, // one confirmation per address per 10 minutes
  USER_EMAILS_PER_HOUR: 30
};

function getSecretKey() {
  var key = PropertiesService.getScriptProperties().getProperty('PAYSTACK_SECRET_KEY');
  if (!key) throw new Error('Server is not configured for payments (missing PAYSTACK_SECRET_KEY).');
  return key;
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonOut({ result: 'error', error: 'Server busy, please try again.' });
  }

  var data = {};
  try {
    data = sanitize(e && e.parameter ? e.parameter : {});

    // Honeypot: real visitors never fill the hidden "website" field
    if (data.website) {
      return jsonOut({ result: 'success' });
    }

    validate(data);

    data.paymentAmount = 0;
    data.paymentStatus = 'Pending/None';

    if (data.formType === 'payment') {
      if (!data.reference) throw new Error('Missing payment reference.');
      if (isReferenceUsed(data.reference)) throw new Error('This payment reference has already been used.');

      var payment = verifyPaystack(data.reference);
      var expected = CONFIG.PRICES[data.package];
      if (!payment.verified) {
        throw new Error('Payment verification failed' + (payment.reason ? ': ' + payment.reason : '.'));
      }
      if (payment.currency !== CONFIG.CURRENCY || payment.amount < expected) {
        throw new Error('Amount paid (' + payment.currency + ' ' + payment.amount + ') does not match the price of ' +
          data.package + ' (' + CONFIG.CURRENCY + ' ' + expected + ').');
      }
      data.paymentStatus = 'Paid';
      data.paymentAmount = payment.amount;
    }

    saveToSheet(data);
    if (data.formType === 'payment') markReferenceUsed(data.reference);

    // The submission is saved; email problems (e.g. Gmail quota) should not turn it into an error
    try { sendAdminEmail(data); } catch (mailErr) { console.error('Admin email failed: ' + mailErr); }
    try { if (mayEmailUser(data.email)) sendUserEmail(data); } catch (mailErr) { console.error('User email failed: ' + mailErr); }

    return jsonOut({ result: 'success' });

  } catch (err) {
    // A failed paid registration means a customer may have been charged: always alert the admin
    if (data && data.reference) {
      try { sendAdminAlert(data, err); } catch (alertErr) { console.error('Alert failed: ' + alertErr); }
    }
    return jsonOut({ result: 'error', error: err.message || String(err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Input handling ---------- */

var FIELD_LIMITS = {
  formType: 20, name: 120, email: 200, company: 150, phone: 40, subject: 100, message: 5000, goals: 2000,
  package: 100, projectType: 100, budget: 50, timeline: 50, description: 5000, reference: 100, website: 200
};

function sanitize(params) {
  var out = {};
  Object.keys(FIELD_LIMITS).forEach(function (key) {
    if (params[key] !== undefined && params[key] !== null) {
      out[key] = String(params[key]).trim().slice(0, FIELD_LIMITS[key]);
    }
  });
  return out;
}

function validate(data) {
  if (CONFIG.FORM_TYPES.indexOf(data.formType) === -1) throw new Error('Unknown form type.');
  if (!data.name) throw new Error('Name is required.');
  if (!data.email || !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(data.email)) throw new Error('A valid email is required.');
  if (data.formType === 'payment' && !CONFIG.PRICES.hasOwnProperty(data.package)) throw new Error('Unknown package.');
  if (data.formType === 'engagement' && CONFIG.ENGAGEMENT_TYPES.indexOf(data.projectType) === -1) throw new Error('Unknown engagement type.');
  if (data.reference && !/^[A-Za-z0-9_\-.=]+$/.test(data.reference)) throw new Error('Invalid payment reference.');
}

function esc(value) {
  return String(value === undefined || value === null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Stop spreadsheet formula injection (cells starting with = + - @)
function cell(value) {
  var s = String(value === undefined || value === null ? '' : value);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/* ---------- Payments ---------- */

function verifyPaystack(ref) {
  try {
    var response = UrlFetchApp.fetch('https://api.paystack.co/transaction/verify/' + encodeURIComponent(ref), {
      method: 'get',
      headers: { Authorization: 'Bearer ' + getSecretKey() },
      muteHttpExceptions: true
    });
    var json = JSON.parse(response.getContentText());
    if (!json.status || !json.data) {
      return { verified: false, reason: json.message || ('HTTP ' + response.getResponseCode()) };
    }
    return {
      verified: json.data.status === 'success',
      reason: json.data.status !== 'success' ? 'status ' + json.data.status : '',
      amount: json.data.amount / 100,
      currency: json.data.currency
    };
  } catch (e) {
    return { verified: false, reason: e.message };
  }
}

function isReferenceUsed(ref) {
  return PropertiesService.getScriptProperties().getProperty('ref:' + ref) !== null;
}

function markReferenceUsed(ref) {
  PropertiesService.getScriptProperties().setProperty('ref:' + ref, new Date().toISOString());
}

/* ---------- Storage ---------- */

function saveToSheet(data) {
  var ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  var sheet;
  var timestamp = new Date();

  if (data.formType === 'engagement') {
    sheet = ss.getSheetByName('Engagements');
    if (!sheet) {
      sheet = ss.insertSheet('Engagements');
      sheet.appendRow(['Timestamp', 'Name', 'Email', 'Engagement Type', 'Budget', 'Timeline', 'Scope', 'Company']);
    }
    sheet.appendRow([timestamp, cell(data.name), cell(data.email), cell(data.projectType),
      cell(data.budget), cell(data.timeline), cell(data.description), cell(data.company || '')]);
  } else {
    sheet = ss.getSheetByName('Submissions') || ss.getSheets()[0];
    sheet.appendRow([
      timestamp,
      cell(data.name),
      cell(data.email),
      cell(data.phone || ''),
      cell(data.package || data.subject || ''),
      cell(data.goals || data.message || ''),
      data.paymentStatus,
      data.paymentAmount || 0,
      cell(data.reference || ''),
      cell(data.company || '')
    ]);
  }
}

/* ---------- Email ---------- */

// Limits how often the public form can make Gmail send to an arbitrary address
function mayEmailUser(email) {
  var cache = CacheService.getScriptCache();
  var key = 'mail:' + email.toLowerCase();
  if (cache.get(key)) return false;

  var hourKey = 'mailcount:' + Utilities.formatDate(new Date(), 'UTC', 'yyyyMMddHH');
  var count = Number(cache.get(hourKey) || 0);
  if (count >= CONFIG.USER_EMAILS_PER_HOUR) return false;

  cache.put(key, '1', CONFIG.USER_EMAIL_COOLDOWN_SECONDS);
  cache.put(hourKey, String(count + 1), 3600);
  return true;
}

function sendUserEmail(data) {
  var subject;
  var contentHtml;

  if (data.formType === 'engagement') {
    subject = 'Project Initiation Received: Executive Engagement';
    contentHtml = `
            <h2 style="color:#0f0f11; font-size:22px; margin-top:0;">Hello ${esc(data.name)},</h2>
            <p style="color:#475569; font-size:16px; line-height:1.6;">
                I have received your project brief regarding <strong>${esc(data.projectType)}</strong>.
                Thank you for considering me as your technical partner.
            </p>
            <p style="color:#475569; font-size:16px; line-height:1.6;">
                I am currently reviewing your requirements (Budget: ${esc(data.budget)}, Timeline: ${esc(data.timeline)}).
                If the scope aligns with my current capacity and expertise, I will reach out within 48 hours to schedule a preliminary strategy session.
            </p>
        `;
  } else if (data.formType === 'payment') {
    subject = 'Registration Confirmed: ' + data.package;
    contentHtml = `
            <h2 style="color:#0f0f11; font-size:22px; margin-top:0;">Hello ${esc(data.name)},</h2>
            <p style="color:#475569; font-size:16px; line-height:1.6;">
                Thank you for your registration. This email confirms your place on the <strong>${esc(data.package)}</strong>.
            </p>
            <div style="background-color:#eff6ff; border-left:4px solid #3b82f6; padding:15px; margin:25px 0;">
                <p style="margin:0; color:#1e40af; font-weight:bold;">PAYMENT VERIFIED</p>
                <p style="margin:5px 0 0; color:#3b82f6;">Amount: ${esc(CONFIG.CURRENCY)} ${esc(data.paymentAmount)}</p>
                <p style="margin:0; color:#64748b; font-size:12px;">Ref: ${esc(data.reference)}</p>
            </div>
            <p style="color:#475569; font-size:16px; line-height:1.6;">
                I review every application personally. You will receive a follow-up email shortly.
            </p>
        `;
  } else {
    subject = 'Message Received: ' + (data.subject || 'Contact Inquiry');
    contentHtml = `
            <h2 style="color:#0f0f11; font-size:22px; margin-top:0;">Hello ${esc(data.name)},</h2>
            <p style="color:#475569; font-size:16px; line-height:1.6;">
                Thank you for getting in touch. I have received your message about <strong>${esc(data.subject || 'your inquiry')}</strong>
                and will reply personally as soon as I can.
            </p>
        `;
  }

  var htmlBody = `
    <!DOCTYPE html>
    <html>
    <body style="margin:0; padding:0; background-color:#f4f4f5; font-family:Helvetica, Arial, sans-serif;">
        <div style="max-width:600px; margin:0 auto; background-color:#ffffff; box-shadow:0 4px 12px rgba(0,0,0,0.05);">
            <div style="background-color:#0f0f11; padding:30px 40px; text-align:center; border-bottom: 3px solid #3b82f6;">
                <h1 style="color:#ffffff; margin:0; font-size:20px; letter-spacing:1px;">STEPHEN GYAN BIMPONG</h1>
                <p style="color:#94a3b8; margin:5px 0 0; font-size:12px; letter-spacing:2px; text-transform:uppercase;">Systems Architect</p>
            </div>
            <div style="padding:40px;">
                ${contentHtml}
                <p style="color:#475569; font-size:16px; margin-top:30px;">
                    Best regards,<br><strong>Stephen Gyan Bimpong</strong>
                </p>
            </div>
        </div>
    </body>
    </html>
    `;

  GmailApp.sendEmail(data.email, subject, 'Thank you for your submission.', {
    htmlBody: htmlBody,
    name: 'Stephen Gyan Bimpong'
  });
}

function sendAdminEmail(data) {
  var subject;
  var rows;

  if (data.formType === 'engagement') {
    subject = 'NEW LEAD: ' + data.projectType + ' (' + data.budget + ')';
    rows = [['Name', data.name], ['Company', data.company || ''], ['Email', data.email], ['Type', data.projectType],
      ['Budget', data.budget], ['Timeline', data.timeline], ['Scope', data.description]];
  } else {
    subject = 'New Submission: ' + (data.package || data.subject || 'Contact Form');
    rows = [['Name', data.name], ['Company', data.company || ''], ['Email', data.email], ['Phone', data.phone || 'N/A'],
      ['Item', data.package || data.subject], ['Message', data.goals || data.message],
      ['Payment', data.paymentStatus + ' (' + data.paymentAmount + ')'], ['Reference', data.reference || '']];
  }

  var tableRows = rows.map(function (r) {
    return '<tr><td><strong>' + esc(r[0]) + '</strong></td><td style="white-space:pre-wrap;">' + esc(r[1]) + '</td></tr>';
  }).join('');

  GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, subject, 'New submission received.', {
    htmlBody: '<h2>New Submission</h2><table border="1" cellpadding="10" style="border-collapse:collapse; width:100%;">' + tableRows + '</table>',
    replyTo: data.email
  });
}

// Sent when a submission carrying a payment reference fails, so no paying customer is lost
function sendAdminAlert(data, err) {
  var rows = [['Error', err.message || String(err)], ['Name', data.name], ['Email', data.email],
    ['Phone', data.phone], ['Package', data.package], ['Reference', data.reference]];
  var tableRows = rows.map(function (r) {
    return '<tr><td><strong>' + esc(r[0]) + '</strong></td><td>' + esc(r[1]) + '</td></tr>';
  }).join('');
  GmailApp.sendEmail(CONFIG.ADMIN_EMAIL, 'ACTION NEEDED: payment registration failed (' + data.reference + ')',
    'A paid registration could not be completed.', {
      htmlBody: '<h2>Paid registration failed</h2><p>Check this reference in the Paystack dashboard and follow up with the customer.</p>' +
        '<table border="1" cellpadding="10" style="border-collapse:collapse; width:100%;">' + tableRows + '</table>'
    });
}
