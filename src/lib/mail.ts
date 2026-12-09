import "server-only";

type Mail = { to: string; subject: string; html: string; text: string };

/** Envia pelo Resend quando há chave; sem chave, mostra no terminal (desenvolvimento). */
export async function sendMail(mail: Mail) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log(`\n✉️  [e-mail] para ${mail.to}\n   ${mail.subject}\n   ${mail.text.replace(/\n/g, "\n   ")}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: mail.to, subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) console.error("Falha ao enviar e-mail:", res.status, await res.text());
}

const APP = () => process.env.APP_URL ?? "http://localhost:3000";

function layout(title: string, body: string) {
  return `<div style="font-family:Arial,sans-serif;background:#f3e9d2;padding:24px"><div style="max-width:480px;margin:auto;background:#fbf5e6;border-radius:16px;padding:28px;color:#1f3d2b">
<p style="color:#9e3b3b;font-weight:bold;margin:0 0 12px">CLUBE DA LUCHA</p><h1 style="font-size:22px;margin:0 0 12px">${title}</h1>${body}
<p style="font-size:12px;color:#7a7060;margin-top:28px">Você recebeu este e-mail porque tem uma conta no Clube da Lucha da Nachoman.</p></div></div>`;
}

function button(href: string, label: string) {
  return `<p><a href="${href}" style="display:inline-block;background:#9e3b3b;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:bold">${label}</a></p>`;
}

export const mails = {
  loginLink: (to: string, url: string) =>
    sendMail({
      to,
      subject: "Seu link para entrar no Clube da Lucha",
      text: `Toque no link para entrar (vale por 20 minutos):\n${url}\n\nSe não foi você, ignore este e-mail.`,
      html: layout("Seu link de entrada", `<p>Toque no botão para entrar. O link vale por 20 minutos e só funciona uma vez.</p>${button(url, "Entrar no clube")}<p style="font-size:13px">Se não foi você, ignore este e-mail.</p>`),
    }),
  welcome: (to: string, nickname: string) =>
    sendMail({
      to,
      subject: `Bem-vindo ao Clube da Lucha, ${nickname}!`,
      text: `Seu cadastro está confirmado. Escaneie o QR das peças da Nachoman para montar sua coleção: ${APP()}/app`,
      html: layout(`Bem-vindo, ${nickname}!`, `<p>Seu cadastro está confirmado. Escaneie o QR das peças que vêm nas embalagens da Nachoman para ganhar insígnias e montar sua coleção.</p>${button(`${APP()}/app`, "Ver minha coleção")}`),
    }),
  badge: (to: string, nickname: string, itemName: string) =>
    sendMail({
      to,
      subject: `Nova insígnia: ${itemName}`,
      text: `Parabéns, ${nickname}! Você ganhou a insígnia ${itemName}. Veja sua coleção: ${APP()}/app/colecao`,
      html: layout("Insígnia conquistada!", `<p>Parabéns, ${nickname}! A peça <b>${itemName}</b> foi registrada e a insígnia já está no seu perfil.</p>${button(`${APP()}/app/colecao`, "Ver minha coleção")}`),
    }),
  achievement: (to: string, nickname: string, name: string) =>
    sendMail({
      to,
      subject: `Conquista desbloqueada: ${name}`,
      text: `Você completou ${name}! Peça sua recompensa no app: ${APP()}/app/colecao`,
      html: layout(`Conquista: ${name}`, `<p>${nickname}, você completou a conquista <b>${name}</b>! Peça sua recompensa no app.</p>${button(`${APP()}/app/colecao`, "Pedir recompensa")}`),
    }),
  rewardDelivered: (to: string, nickname: string, name: string) =>
    sendMail({
      to,
      subject: `Recompensa aprovada: ${name}`,
      text: `${nickname}, sua recompensa da conquista ${name} foi aprovada. A insígnia especial já está no seu perfil.`,
      html: layout("Recompensa aprovada!", `<p>${nickname}, sua recompensa da conquista <b>${name}</b> foi aprovada. A insígnia especial já está no seu perfil.</p>${button(`${APP()}/app/perfil`, "Ver meu perfil")}`),
    }),
  rewardCanceled: (to: string, nickname: string, name: string, reason: string) =>
    sendMail({
      to,
      subject: `Sobre sua recompensa: ${name}`,
      text: `${nickname}, seu pedido da recompensa ${name} não foi aprovado. Motivo: ${reason}`,
      html: layout("Pedido não aprovado", `<p>${nickname}, seu pedido da recompensa <b>${name}</b> não foi aprovado.</p><p><b>Motivo:</b> ${reason}</p>`),
    }),
};
