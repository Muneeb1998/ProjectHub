export type MailKind = 'verify' | 'reset';

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char]!,
  );

/** Inline styles and table layout support common email clients without scripts. */
export function renderAccountEmail(kind: MailKind, language: string, link: string) {
  const de = language !== 'en';
  const verify = kind === 'verify';
  const title = verify
    ? de
      ? 'Bestätige deine E-Mail-Adresse'
      : 'Verify your email address'
    : de
      ? 'Setze dein Passwort zurück'
      : 'Reset your password';
  const eyebrow = verify
    ? de
      ? 'WILLKOMMEN BEI PROJECTHUB'
      : 'WELCOME TO PROJECTHUB'
    : de
      ? 'DEIN PROJECTHUB-KONTO'
      : 'YOUR PROJECTHUB ACCOUNT';
  const body = verify
    ? de
      ? 'Schön, dass du dabei bist. Ein Klick genügt, um deine E-Mail-Adresse zu bestätigen und den ersten Schritt zu deinem Arbeitsbereich zu machen.'
      : 'Good to have you here. Confirm your email address with one click and take the first step toward your workspace.'
    : de
      ? 'Du hast ein neues Passwort angefordert. Klicke auf die Schaltfläche, um ein neues, sicheres Passwort für dein Konto festzulegen.'
      : 'You requested a password reset. Use the button below to choose a new, secure password for your account.';
  const action = verify
    ? de
      ? 'E-Mail bestätigen'
      : 'Verify email'
    : de
      ? 'Neues Passwort festlegen'
      : 'Reset password';
  const expiry = verify
    ? de
      ? 'Dieser Link ist 24 Stunden gültig und kann einmal verwendet werden.'
      : 'This link is valid for 24 hours and can be used once.'
    : de
      ? 'Dieser Link ist eine Stunde gültig und kann einmal verwendet werden.'
      : 'This link is valid for one hour and can be used once.';
  const fallback = de
    ? 'Die Schaltfläche funktioniert nicht? Kopiere diesen Link in deinen Browser:'
    : 'Button not working? Copy this link into your browser:';
  const ignore = de
    ? 'Wenn du diese Anfrage nicht gestellt hast, kannst du diese E-Mail ignorieren.'
    : 'If you did not request this, you can safely ignore this email.';
  const footer = de
    ? 'Projekte. Menschen. Gemeinsam vorankommen.'
    : 'Projects. People. Moving forward together.';
  const url = escapeHtml(link);
  return {
    subject: `ProjectHub — ${title}`,
    text: `${title}\n\n${body}\n\n${action}:\n${link}\n\n${expiry}\n\n${ignore}\n\nProjectHub — ${footer}`,
    html: `<!doctype html>
<html lang="${de ? 'de' : 'en'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f3f3f8;color:#24242e;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${title}. ${expiry}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f3f8;"><tr><td align="center" style="padding:44px 16px;">
<table role="presentation" width="560" cellspacing="0" cellpadding="0" style="width:100%;max-width:560px;">
<tr><td style="padding:0 6px 26px;font-size:25px;letter-spacing:-1px;font-weight:bold;color:#24242e;"><span style="color:#6851d6;">▥</span>&nbsp; Project<span style="font-weight:normal;">Hub</span><span style="color:#6851d6;">.</span></td></tr>
<tr><td style="background:#fff;border:1px solid #e6e5ee;border-radius:16px;overflow:hidden;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td style="height:5px;background:#6851d6;border-radius:16px 16px 0 0;"></td></tr>
<tr><td style="padding:36px 32px 32px;">
<p style="margin:0 0 20px;font-size:10px;font-weight:bold;letter-spacing:1.6px;color:#6851d6;">${eyebrow}</p>
<h1 style="margin:0 0 18px;font-size:28px;line-height:1.25;letter-spacing:-.7px;color:#24242e;">${title}</h1>
<p style="margin:0 0 28px;font-size:15px;line-height:1.8;color:#70707e;">${body}</p>
<table role="presentation" cellspacing="0" cellpadding="0"><tr><td bgcolor="#6851d6" style="border-radius:8px;"><a href="${url}" style="display:inline-block;padding:15px 25px;border:1px solid #6851d6;border-radius:8px;background:#6851d6;font-size:14px;font-weight:bold;text-decoration:none;color:#ffffff;">${action}&nbsp; →</a></td></tr></table>
<p style="margin:18px 0 28px;font-size:12px;line-height:1.7;color:#888896;">${expiry}</p>
<div style="height:1px;background:#ecebf2;margin:0 0 22px;"></div>
<p style="margin:0 0 10px;font-size:12px;line-height:1.7;color:#888896;">${fallback}</p>
<p style="margin:0;font-size:11px;line-height:1.8;word-break:break-all;overflow-wrap:anywhere;"><a href="${url}" style="color:#6851d6;text-decoration:underline;">${url}</a></p>
</td></tr></table></td></tr>
<tr><td style="padding:23px 10px 0;"><p style="margin:0 0 16px;font-size:11px;line-height:1.8;color:#8b8b98;text-align:center;">${ignore}</p><p style="margin:0;font-size:10px;color:#a0a0ad;text-align:center;">ProjectHub &nbsp;·&nbsp; ${footer}</p></td></tr>
</table></td></tr></table></body></html>`,
  };
}
