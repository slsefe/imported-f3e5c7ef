"use client";

import { useState, type FormEvent } from "react";
import { uiStringsFor } from "../../lib/ui-strings";
import { track } from "../../lib/track";

/**
 * The contact form every site carries: a message and a reply email, posted to
 * the site's own Worker (/api/_site/contact), which stores it in the site's
 * D1 database. The status line is the contract's live region — it says
 * whether the message was stored, in the site's own words.
 */
export default function ContactForm({
  language = "zh",
  path = "/",
  // Only /contact/ presents the contact-message tool surface (data-capability):
  // the tool's acceptance samples are metered server-side against one visitor
  // cookie, so the tool is sampled once, on its own page. Other pages embed the
  // same working form — example included — without the tool-surface contract.
  toolSurface = true,
}: {
  language?: string;
  path?: string;
  toolSurface?: boolean;
}) {
  const t = uiStringsFor(language);
  const [status, setStatus] = useState("");
  // The tool surface's state machine: idle → working → success | error.
  const [phase, setPhase] = useState<"idle" | "working" | "success" | "error">("idle");
  // The example this tool offers (D16-2): a real, complete correction message,
  // written by the site itself and credited on the control that fills it.
  const [email, setEmail] = useState("reader@example.com");
  const [message, setMessage] = useState("SAA 第 12 题解析里 VPC 的说法似乎有误");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const startedAt = performance.now();
    setPhase("working");
    setStatus(t.contactSending);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
          path,
        }),
      });
      if (res.ok) {
        setPhase("success");
        setStatus(t.contactOk);
        track("tool_job", { outcome: "success", ms: Math.round(performance.now() - startedAt) });
        // Keep the visitor's text in the fields (no form.reset()): what they
        // sent stays visible beside the status line, and sending again — the
        // metered allowance gives each visitor 6 messages per rolling UTC day —
        // re-submits the still-valid fields instead of being blocked by the
        // required-attribute validation on emptied inputs.
      } else {
        // The server's own words (the metered cap's friendly message, e.g.
        // 今天留言次数已用完，请明天再来) are the tool's error output; the
        // generic fallback only covers responses that carry no message.
        let serverMessage = "";
        try {
          const data = await res.json();
          if (typeof data?.message === "string" && data.message) serverMessage = data.message;
        } catch {
          // a non-JSON error body keeps the generic fallback
        }
        setPhase("error");
        setStatus(serverMessage || t.contactFail);
        const reason = res.status === 429 ? "daily_cap_reached" : "send_failed";
        track("task_error", { reason });
        track("tool_job", { outcome: "error", reason, ms: Math.round(performance.now() - startedAt) });
      }
    } catch {
      setPhase("error");
      setStatus(t.contactFail);
      track("task_error", { reason: "network_error" });
      track("tool_job", { outcome: "error", reason: "network_error", ms: Math.round(performance.now() - startedAt) });
    } finally {
      // A failed send must not overwrite an already-recorded success.
      setPhase((current) => (current === "working" ? "error" : current));
    }
  }

  return (
    <form
      className="contact-form"
      data-shipsite-contact
      {...(toolSurface ? { "data-capability": "contact-message", "data-operation": "tool-spec" } : {})}
      data-state={phase}
      onSubmit={onSubmit}
    >
      <div className="form-field">
        <label className="field-label" htmlFor="contact-email">{t.contactEmail}</label>
        <input
          className="field-input"
          id="contact-email"
          type="email"
          name="email"
          data-tool-input="email"
          required
          autoComplete="email"
          placeholder={t.contactEmailPlaceholder}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div className="form-field">
        <label className="field-label" htmlFor="contact-message">{t.contactMessage}</label>
        <textarea
          className="field-input"
          id="contact-message"
          name="message"
          rows={6}
          data-tool-input="message"
          required
          placeholder={t.contactMessagePlaceholder}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />
      </div>
      <div className="capability-actions">
        <button
          className="btn-primary primary"
          type="submit"
          data-jtbd-action="发送留言"
          disabled={phase === "working"}
          onClick={(event) => {
            // The browser blocks an invalid submit before onSubmit runs, so a
            // stale success line from an earlier send would sit next to the
            // native "this field is empty" bubbles. Clear it here.
            const form = event.currentTarget.form;
            if (form && !form.checkValidity()) {
              setStatus("");
              setPhase("idle");
            }
          }}
        >
          {phase === "working" ? t.contactSending : t.contactSend}
        </button>
        <button
          type="button"
          className="quiet-link"
          data-shipsite-example
          onClick={() => {
            setEmail("reader@example.com");
            setMessage("SAA 第 12 题解析里 VPC 的说法似乎有误");
            setStatus("");
            setPhase("idle");
          }}
        >
          {t.contactExample}
        </button>
        {/* 示例素材的许可署名（D16-2 / P18）：本站编写、公有领域 CC0 1.0，
            链接指向许可原文，允许商用与改编。 */}
        <a
          className="quiet-link"
          data-shipsite-example-credit
          href="https://creativecommons.org/publicdomain/zero/1.0/"
        >
          示例留言文本许可：CC0 1.0（公有领域，允许商用与改编）· 由本站编写
        </a>
        <p
          className="form-status"
          data-shipsite-status
          data-contact-status
          data-tool-output=""
          role="status"
          aria-live="polite"
        >{status}</p>
      </div>
    </form>
  );
}
