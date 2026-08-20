import { MailMessage } from '../mail.service';

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super administrador',
  ADMIN_TENANT: 'Administrador',
  CONTADOR: 'Contador',
  EMPRESARIO: 'Empresário',
  FISCAL: 'Fiscal',
  OPERADOR: 'Operador',
};

export function buildInviteEmail(params: {
  to: string;
  tenantName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
}): MailMessage {
  const roleLabel = ROLE_LABELS[params.role] || params.role;

  return {
    to: params.to,
    subject: `Você foi convidado para o ambiente ${params.tenantName} no Tributário360`,
    text: `${params.inviterName} convidou você para participar do ambiente "${params.tenantName}" no Tributário360, com o perfil de ${roleLabel}.\n\nAceite o convite pelo link: ${params.acceptUrl}\n\nEste convite expira em 7 dias. Se você não esperava este e-mail, pode ignorá-lo.`,
    html: `
      <p>${params.inviterName} convidou você para participar do ambiente <strong>${params.tenantName}</strong> no Tributário360, com o perfil de <strong>${roleLabel}</strong>.</p>
      <p><a href="${params.acceptUrl}">Aceitar convite</a></p>
      <p>Este convite expira em 7 dias. Se você não esperava este e-mail, pode ignorá-lo.</p>
    `.trim(),
  };
}
