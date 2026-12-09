# Clube da Lucha

Comunidade e fidelidade da **Nachoman** (www.clubedalucha.com.br). Duas frentes:

- **Coleção:** paper toys, máscaras, adesivos e o ringue Nacho Box vêm nas embalagens. Cada peça tem um QR (o mesmo em todas as unidades daquela peça). Escaneou → ganha a insígnia na hora. Completar coleções libera conquistas, cuja recompensa virtual é aprovada por um moderador. Ranking da semana, da campanha (3 meses) e geral.
- **Pontos por compra:** o atendente lança a compra pelo CPF ou código do sócio (R$ 1 = 1 ponto); o cliente troca pontos por prêmios e mostra o código no caixa.

Fluxo e decisões: [quadro do fluxo](https://claude.ai/artifact/DCUbqYzWQcrUNaFWat3ut4).

## Regras que o sistema garante

- Um registro por **conta + peça** (índice único no banco, vale mesmo com dois envios simultâneos).
- Conquista disponível **uma única vez** por conta (índice único).
- Ranking conta insígnias de peça; desempate por conquistas completas e depois por quem chegou primeiro. Insígnia de conquista não soma.
- No ranking público aparecem só apelido, foto e insígnias. O membro pode sair do ranking e excluir a conta.
- Menor de 18 anos precisa do nome e aceite de um responsável. Promoções só com aceite separado.
- Toda ação da equipe vai para o registro de ações.

## Rodar localmente

```bash
npm install
cp .env.example .env          # troque SESSION_SECRET, ADMIN_EMAIL e ADMIN_PASSWORD
docker compose up -d          # sobe o Postgres (porta 5433), dados guardados num volume do Docker
npm run db:migrate            # cria as tabelas
npm run db:seed               # coleções, 33 peças, conquistas, campanha, lojas, prêmios e o primeiro admin
npm run dev                   # http://localhost:3000
```

- Cliente: http://localhost:3000 → **Entrar no clube**. Sem `RESEND_API_KEY`, o link de entrada aparece no terminal e num botão na tela (só em desenvolvimento).
- Equipe: http://localhost:3000/admin com o e-mail e a senha do `.env`.
- Simular o QR de uma peça: abra `http://localhost:3000/p/<CÓDIGO>` (o código aparece em Admin → Coleções e peças).

## Configurações (.env)

| Variável | Para quê |
|---|---|
| `DATABASE_URL` | Banco do app. Desenvolvimento: o Postgres do `docker-compose.yml`. Produção: Supabase → Connect → **Transaction pooler** (porta 6543). |
| `DIRECT_URL` | Só para as migrations. Supabase → **Session pooler** ou **Direct connection** (porta 5432). Vazio no desenvolvimento. |
| `APP_URL` | Endereço público. Vai dentro dos QR codes e dos links por e-mail. **Defina o domínio final antes de imprimir os QR.** |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Login com Google (opcional). Redirecionamento: `{APP_URL}/auth/google/callback`. Sem isso, o botão some. |
| `RESEND_API_KEY` / `MAIL_FROM` | Envio de e-mails. Sem chave, os e-mails aparecem no terminal. |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` / `CLOUDINARY_FOLDER` | Upload de imagens. Cada tipo numa pasta: `{FOLDER}/perfis` (fotos de perfil) e `{FOLDER}/insignias` (imagens das peças). Sem as chaves, as imagens ficam em `storage/uploads` (só para desenvolvimento). |

## Papéis da equipe

Administrador: tudo · Moderador: recompensas e membros · Atendente: caixa.

## Para produção

- Banco: criar o projeto no Supabase, colocar `DATABASE_URL` e `DIRECT_URL` e rodar `npx prisma migrate deploy` (cria as tabelas) e, uma vez, `npm run db:seed`.
- Preencher as chaves do Cloudinary (sem elas as fotos ficam no disco do servidor).
- O limite de tentativas é em memória; com vários servidores, usar Redis.
- Regulamento e política de privacidade (`/regulamento`) são provisórios: validar com o jurídico.
