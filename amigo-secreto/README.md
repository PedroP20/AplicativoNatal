# Amigo Secreto de Natal

Site do amigo secreto da família, publicado no Vercel.

- `/` lista de desejos de todos (sem e-mails).
- `/admin` área do organizador, protegida por senha: participantes, presentes, sorteio único e reenvio de e-mails.
- `/presente/<código>` página pessoal de cada participante: toque no presente para ver quem tirou.

## Como o sorteio funciona
A lista é embaralhada com `crypto.randomInt` e cada pessoa tira a próxima da fila (um único ciclo). Assim todos tiram exatamente uma pessoa, todos são tirados uma única vez e ninguém tira a si mesmo. O servidor confere isso antes de mandar qualquer e-mail, e uma trava no armazenamento impede um segundo sorteio.

Nem a área do organizador mostra os pares. Cada e-mail leva só um link pessoal e aleatório; o nome sorteado nunca vai no e-mail.

## Dados
Ficam num Vercel Blob privado, fora do código (este repositório é público). Nada de e-mails ou senhas aqui.

## Variáveis de ambiente (Vercel)
| Nome | Para quê |
|---|---|
| `ADMIN_PASSWORD` | senha da área do organizador |
| `GMAIL_USER` | Gmail que envia os e-mails |
| `GMAIL_APP_PASSWORD` | senha de app do Google (myaccount.google.com/apppasswords) |
| `SEED_PARTICIPANTS` | lista inicial de participantes em JSON, usada só na primeira vez |
| `BLOB_READ_WRITE_TOKEN` | criada automaticamente ao conectar o Blob |

`gerar-gif.py` gera a animação `public/presente.gif` usada no e-mail.
