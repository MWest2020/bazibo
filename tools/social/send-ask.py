#!/usr/bin/env python3
"""Send one approval mail, as `npm run insta -- ask --json` prints it, to Mark by SMTP.

For the timers that ask without a coding session (tools/social/recap-round.sh). Reads the JSON on
stdin ({post, to, subject, attachments: [{path, name, content_type}], text, html}) and sends it with
the login in ~/.config/bazibo-social/smtp.env (or SMTP_ENV), mode 0600:

    SMTP_HOST=smtp.soverin.net
    SMTP_PORT=465
    SMTP_USER=...
    SMTP_PASS=...
    MAIL_FROM=Bazibo-ronde <mark@westerweel.work>
    MAIL_REPLY_TO=markwesterweel@gmail.com

Reply-To is where the coding session reads Mark's answers, so his "akkoord" lands where the round
looks. The recipient is only ever the queue's approval_to. Prints the Message-ID. It never prints
the password. docs/how-to/social.md, "The Sunday recap".
"""
import json
import mimetypes
import os
import smtplib
import ssl
import stat
import sys
from email.message import EmailMessage
from email.utils import make_msgid, formatdate

ALLOWED_TO = {"mark@westerweel.work"}


def load_env(path):
    st = os.stat(path)
    if st.st_mode & (stat.S_IRWXG | stat.S_IRWXO):
        sys.exit(f"{path} can be read by others: chmod 600 it")
    env = {}
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                env[k.strip()] = v.strip()
    for k in ("SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_FROM"):
        if not env.get(k):
            sys.exit(f"{path}: {k} is missing")
    return env


def build(mail, env):
    if not mail.get("post"):
        sys.exit("no mail to send: " + str(mail.get("reason", "")))
    to = mail.get("to")
    if to not in ALLOWED_TO:
        sys.exit(f"refused: the approval mail goes to Mark only, not {to!r}")
    msg = EmailMessage()
    msg["From"] = env["MAIL_FROM"]
    msg["To"] = to
    if env.get("MAIL_REPLY_TO"):
        msg["Reply-To"] = env["MAIL_REPLY_TO"]
    msg["Subject"] = mail["subject"]
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=env["MAIL_FROM"].rsplit("@", 1)[-1].strip("> "))
    msg["X-Bazibo-Ask"] = mail["post"]
    msg.set_content(mail["text"])
    if mail.get("html"):
        msg.add_alternative(mail["html"], subtype="html")
    total = 0
    for a in mail.get("attachments", []):
        with open(a["path"], "rb") as f:
            data = f.read()
        total += len(data)
        ctype = a.get("content_type") or mimetypes.guess_type(a["path"])[0] or "application/octet-stream"
        main, sub = ctype.split("/", 1)
        msg.add_attachment(data, maintype=main, subtype=sub, filename=a.get("name") or os.path.basename(a["path"]))
    if total > 20 * 1024 * 1024:
        sys.exit(f"attachments are {total // 1024 // 1024} MB: too large for one mail")
    return msg


def main():
    mail = json.load(sys.stdin)
    env = load_env(os.environ.get("SMTP_ENV") or os.path.expanduser("~/.config/bazibo-social/smtp.env"))
    msg = build(mail, env)
    if os.environ.get("SEND_ASK_DRY_RUN") == "1":
        print(msg["Message-ID"], "(dry run, not sent)")
        return
    port = int(env["SMTP_PORT"])
    ctx = ssl.create_default_context()
    try:
        if port == 465:
            with smtplib.SMTP_SSL(env["SMTP_HOST"], port, context=ctx, timeout=60) as s:
                s.login(env["SMTP_USER"], env["SMTP_PASS"])
                s.send_message(msg)
        else:
            with smtplib.SMTP(env["SMTP_HOST"], port, timeout=60) as s:
                s.starttls(context=ctx)
                s.login(env["SMTP_USER"], env["SMTP_PASS"])
                s.send_message(msg)
    except (smtplib.SMTPException, OSError) as e:
        sys.exit(f"sending failed: {type(e).__name__}: {str(e).replace(env['SMTP_PASS'], '***')}")
    print(msg["Message-ID"])


if __name__ == "__main__":
    main()
