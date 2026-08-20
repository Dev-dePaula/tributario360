import { MailMessage } from '../mail.service';

export function buildPasswordResetEmail(params: { to: string; name: string; resetUrl: string }): MailMessage {
  return {
    to: params.to,
    subject: 'Redefinição de senha — Tributário360',
    text: `Olá, ${params.name}.\n\nRecebemos uma solicitação para redefinir sua senha no Tributário360. Use o link abaixo para criar uma nova senha:\n\n${params.resetUrl}\n\nEste link expira em 1 hora. Se você não solicitou essa alteração, ignore este e-mail — sua senha atual continua válida.`,
    html: `
      <p>Olá, ${params.name}.</p>
      <p>Recebemos uma solicitação para redefinir sua senha no Tributário360. Use o link abaixo para criar uma nova senha:</p>
      <p><a href="${params.resetUrl}">Redefinir senha</a></p>
      <p>Este link expira em 1 hora. Se você não solicitou essa alteração, ignore este e-mail — sua senha atual continua válida.</p>
    `.trim(),
  };
}
