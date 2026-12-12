// Account mail: password reset and address verification.
// Only Resend's HTTPS API is used, so the Mac service opens no SMTP port.
// Without LOOPUFF_RESEND_API_KEY and LOOPUFF_MAIL_FROM mail stays off and the
// account page hides both features.

export const mailLocales = ['zh', 'zh-Hant', 'en', 'de', 'es', 'fr', 'vi', 'ru', 'uk', 'ar', 'ja', 'ko'];

const texts = {
  zh: {
    name: '环灵',
    resetSubject: '重置你的环灵密码',
    resetBody: '有人请求重置这个邮箱对应的环灵账号密码。打开下面的链接设置新密码，链接 1 小时内有效，只能使用一次：',
    verifySubject: '验证你的环灵邮箱',
    verifyBody: '打开下面的链接，确认这个邮箱属于你的环灵账号。链接 24 小时内有效：',
    ignore: '如果不是你本人操作，忽略这封邮件即可，账号不会有任何变化。',
  },
  'zh-Hant': {
    name: '環靈',
    resetSubject: '重設你的環靈密碼',
    resetBody: '有人請求重設這個信箱對應的環靈帳號密碼。開啟下面的連結設定新密碼，連結 1 小時內有效，只能使用一次：',
    verifySubject: '驗證你的環靈信箱',
    verifyBody: '開啟下面的連結，確認這個信箱屬於你的環靈帳號。連結 24 小時內有效：',
    ignore: '如果不是你本人操作，忽略這封郵件即可，帳號不會有任何變化。',
  },
  en: {
    name: 'Loopuff',
    resetSubject: 'Reset your Loopuff password',
    resetBody: 'Someone asked to reset the password of the Loopuff account for this email address. Open the link below to choose a new password. It works once and expires in 1 hour:',
    verifySubject: 'Verify your Loopuff email',
    verifyBody: 'Open the link below to confirm that this email address belongs to your Loopuff account. It expires in 24 hours:',
    ignore: 'If this was not you, ignore this email. Nothing about your account will change.',
  },
  de: {
    name: 'Loopuff',
    resetSubject: 'Loopuff-Passwort zurücksetzen',
    resetBody: 'Für das Loopuff-Konto mit dieser E-Mail-Adresse wurde ein neues Passwort angefordert. Öffne den folgenden Link, um ein neues Passwort festzulegen. Er funktioniert einmal und gilt 1 Stunde:',
    verifySubject: 'Loopuff-E-Mail-Adresse bestätigen',
    verifyBody: 'Öffne den folgenden Link, um zu bestätigen, dass diese E-Mail-Adresse zu deinem Loopuff-Konto gehört. Er gilt 24 Stunden:',
    ignore: 'Wenn du das nicht warst, ignoriere diese E-Mail. An deinem Konto ändert sich nichts.',
  },
  es: {
    name: 'Loopuff',
    resetSubject: 'Restablece tu contraseña de Loopuff',
    resetBody: 'Alguien pidió restablecer la contraseña de la cuenta de Loopuff de este correo. Abre el enlace para elegir una contraseña nueva. Funciona una sola vez y caduca en 1 hora:',
    verifySubject: 'Verifica tu correo de Loopuff',
    verifyBody: 'Abre el enlace para confirmar que este correo pertenece a tu cuenta de Loopuff. Caduca en 24 horas:',
    ignore: 'Si no fuiste tú, ignora este correo. Tu cuenta no cambiará.',
  },
  fr: {
    name: 'Loopuff',
    resetSubject: 'Réinitialiser ton mot de passe Loopuff',
    resetBody: 'Quelqu’un a demandé à réinitialiser le mot de passe du compte Loopuff lié à cette adresse. Ouvre le lien ci-dessous pour choisir un nouveau mot de passe. Il ne sert qu’une fois et expire dans 1 heure :',
    verifySubject: 'Vérifier ton adresse Loopuff',
    verifyBody: 'Ouvre le lien ci-dessous pour confirmer que cette adresse appartient à ton compte Loopuff. Il expire dans 24 heures :',
    ignore: 'Si ce n’était pas toi, ignore ce message. Ton compte ne changera pas.',
  },
  vi: {
    name: 'Loopuff',
    resetSubject: 'Đặt lại mật khẩu Loopuff',
    resetBody: 'Có người yêu cầu đặt lại mật khẩu tài khoản Loopuff của email này. Mở liên kết dưới đây để đặt mật khẩu mới. Liên kết chỉ dùng được một lần và hết hạn sau 1 giờ:',
    verifySubject: 'Xác minh email Loopuff',
    verifyBody: 'Mở liên kết dưới đây để xác nhận email này thuộc tài khoản Loopuff của bạn. Liên kết hết hạn sau 24 giờ:',
    ignore: 'Nếu không phải bạn, hãy bỏ qua email này. Tài khoản của bạn sẽ không thay đổi.',
  },
  ru: {
    name: 'Loopuff',
    resetSubject: 'Сброс пароля Loopuff',
    resetBody: 'Кто-то запросил сброс пароля для аккаунта Loopuff с этим адресом. Откройте ссылку ниже, чтобы задать новый пароль. Она действует один раз и истекает через 1 час:',
    verifySubject: 'Подтвердите почту Loopuff',
    verifyBody: 'Откройте ссылку ниже, чтобы подтвердить, что этот адрес принадлежит вашему аккаунту Loopuff. Она истекает через 24 часа:',
    ignore: 'Если это были не вы, просто проигнорируйте письмо. С аккаунтом ничего не произойдёт.',
  },
  uk: {
    name: 'Loopuff',
    resetSubject: 'Скидання пароля Loopuff',
    resetBody: 'Хтось попросив скинути пароль облікового запису Loopuff із цією адресою. Відкрийте посилання нижче, щоб задати новий пароль. Воно діє один раз і спливає через 1 годину:',
    verifySubject: 'Підтвердьте пошту Loopuff',
    verifyBody: 'Відкрийте посилання нижче, щоб підтвердити, що ця адреса належить вашому обліковому запису Loopuff. Воно спливає через 24 години:',
    ignore: 'Якщо це були не ви, просто проігноруйте лист. З обліковим записом нічого не станеться.',
  },
  ar: {
    name: 'Loopuff',
    resetSubject: 'إعادة تعيين كلمة مرور Loopuff',
    resetBody: 'طلب أحدهم إعادة تعيين كلمة مرور حساب Loopuff المرتبط بهذا البريد. افتح الرابط أدناه لاختيار كلمة مرور جديدة. يعمل مرة واحدة وتنتهي صلاحيته بعد ساعة واحدة:',
    verifySubject: 'تأكيد بريدك في Loopuff',
    verifyBody: 'افتح الرابط أدناه لتأكيد أن هذا البريد يخص حسابك في Loopuff. تنتهي صلاحيته بعد 24 ساعة:',
    ignore: 'إذا لم تكن أنت من طلب ذلك، فتجاهل هذه الرسالة. لن يتغير شيء في حسابك.',
  },
  ja: {
    name: 'Loopuff',
    resetSubject: 'Loopuff のパスワード再設定',
    resetBody: 'このメールアドレスの Loopuff アカウントでパスワード再設定が求められました。下のリンクを開いて新しいパスワードを設定してください。リンクは 1 回だけ使え、1 時間で期限切れになります：',
    verifySubject: 'Loopuff のメールアドレス確認',
    verifyBody: '下のリンクを開いて、このメールアドレスがあなたの Loopuff アカウントのものであることを確認してください。24 時間で期限切れになります：',
    ignore: '心当たりがない場合は、このメールを無視してください。アカウントは変わりません。',
  },
  ko: {
    name: 'Loopuff',
    resetSubject: 'Loopuff 비밀번호 재설정',
    resetBody: '이 이메일의 Loopuff 계정 비밀번호 재설정이 요청되었습니다. 아래 링크를 열어 새 비밀번호를 정하세요. 링크는 한 번만 쓸 수 있고 1시간 뒤 만료됩니다:',
    verifySubject: 'Loopuff 이메일 인증',
    verifyBody: '아래 링크를 열어 이 이메일이 내 Loopuff 계정의 것인지 확인하세요. 24시간 뒤 만료됩니다:',
    ignore: '본인이 요청하지 않았다면 이 메일을 무시하세요. 계정에는 아무 변화가 없습니다.',
  },
};

export function mailLocale(value) {
  return mailLocales.includes(value) ? value : 'en';
}

const escapeHTML = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function accountMail(kind, locale, url) {
  const t = texts[mailLocale(locale)];
  const subject = kind === 'reset' ? t.resetSubject : t.verifySubject;
  const body = kind === 'reset' ? t.resetBody : t.verifyBody;
  const dir = locale === 'ar' ? 'rtl' : 'ltr';
  const text = `${body}\n\n${url}\n\n${t.ignore}\n\n— ${t.name}`;
  const html = `<!doctype html><html lang="${escapeHTML(mailLocale(locale))}" dir="${dir}"><body style="font-family:system-ui,sans-serif;line-height:1.6;color:#10161c">`
    + `<p>${escapeHTML(body)}</p><p dir="ltr"><a href="${escapeHTML(url)}">${escapeHTML(url)}</a></p>`
    + `<p style="color:#55606b">${escapeHTML(t.ignore)}</p><p>— ${escapeHTML(t.name)}</p></body></html>`;
  return { subject, text, html };
}

// Returns null when mail is not configured.
export function createResendMailer({ apiKey, from, fetchImpl = fetch } = {}) {
  if (typeof apiKey !== 'string' || !apiKey.trim() || typeof from !== 'string' || !from.trim()) return null;
  return async ({ to, subject, text, html }) => {
    const response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: `Bearer ${apiKey.trim()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: from.trim(), to: [to], subject, text, html }),
    });
    if (!response.ok) throw Object.assign(new Error('MAIL_FAILED'), { code: 'MAIL_FAILED', status: response.status });
  };
}
