import argparse
import os
import smtplib
from email.message import EmailMessage
from pathlib import Path


def send_email(subject: str, body_file: str, to_email: str | None = None) -> None:
    smtp_user = os.environ.get("DIGEST_SMTP_USER")
    smtp_pass = os.environ.get("DIGEST_SMTP_APP_PASSWORD")
    recipient = to_email or os.environ.get("DIGEST_TO_EMAIL") or smtp_user

    if not smtp_user or not smtp_pass:
        raise SystemExit(
            "Missing DIGEST_SMTP_USER or DIGEST_SMTP_APP_PASSWORD environment variables."
        )

    body_path = Path(body_file)
    if not body_path.exists():
        raise SystemExit(f"Body file not found: {body_file}")

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = smtp_user
    msg["To"] = recipient
    msg.set_content(body_path.read_text(encoding="utf-8"))

    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as smtp:
        smtp.login(smtp_user, smtp_pass)
        smtp.send_message(msg)

    print(f"Email sent to {recipient} with subject: {subject}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Send daily startup digest email.")
    parser.add_argument("--subject", required=True, help="Email subject line")
    parser.add_argument("--body-file", required=True, help="Path to markdown/text body")
    parser.add_argument("--to", default=None, help="Optional override recipient email")
    args = parser.parse_args()

    send_email(args.subject, args.body_file, args.to)