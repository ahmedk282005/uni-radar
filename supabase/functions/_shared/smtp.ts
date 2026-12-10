// Sends one plain-text email over SMTP with TLS (port 465) and a username + app password,
// e.g. the Gmail account the sign-in emails already use. A few lines of SMTP instead of a
// library: we only ever send short notes to our own mailbox, and the app has no new dependency.
type Mail = { from: string; to: string; subject: string; text: string };
type Server = { host: string; port: number; user: string; password: string };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function base64(text: string): string {
  const bytes = encoder.encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

// Builds the message: UTF-8 subject and body (German names), body in base64 lines so no line
// starts with a dot or runs too long.
export function buildMessage(mail: Mail, date: Date): string {
  const body = base64(mail.text).replace(/.{1,76}/g, "$&\r\n");
  return [
    `From: Campus Radar <${mail.from}>`,
    `To: ${mail.to}`,
    `Subject: =?UTF-8?B?${base64(mail.subject)}?=`,
    `Date: ${date.toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
    "",
    body,
  ].join("\r\n");
}

export async function sendMail(server: Server, mail: Mail): Promise<void> {
  const conn = await Deno.connectTls({ hostname: server.host, port: server.port });
  let buffer = "";

  // Reads one reply (all its lines) and checks its code.
  async function expect(code: string): Promise<void> {
    const chunk = new Uint8Array(4096);
    for (;;) {
      const lines = buffer.split("\r\n");
      const last = lines.findIndex((line) => /^\d{3} /.test(line));
      if (last !== -1) {
        const line = lines[last];
        buffer = lines.slice(last + 1).join("\r\n");
        if (!line.startsWith(code)) {
          throw new Error(`SMTP: expected ${code}, got ${line.slice(0, 80)}`);
        }
        return;
      }
      const read = await conn.read(chunk);
      if (read === null) {
        throw new Error("SMTP: connection closed");
      }
      buffer += decoder.decode(chunk.subarray(0, read));
    }
  }

  async function send(line: string): Promise<void> {
    await conn.write(encoder.encode(`${line}\r\n`));
  }

  try {
    await expect("220");
    await send("EHLO campus-radar");
    await expect("250");
    await send(`AUTH PLAIN ${base64(`\u0000${server.user}\u0000${server.password}`)}`);
    await expect("235");
    await send(`MAIL FROM:<${mail.from}>`);
    await expect("250");
    await send(`RCPT TO:<${mail.to}>`);
    await expect("250");
    await send("DATA");
    await expect("354");
    await send(`${buildMessage(mail, new Date())}\r\n.`);
    await expect("250");
    await send("QUIT");
  } finally {
    conn.close();
  }
}
