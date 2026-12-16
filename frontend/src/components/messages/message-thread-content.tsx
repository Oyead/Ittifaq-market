"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { useAuth } from "@/components/auth/auth-provider";
import { ArrowRight } from "@/components/icons";
import { LoadingScreen } from "@/components/loading-screen";
import { MarketShell, PageIntro } from "@/components/market-shell";
import type { MarketGlyphName } from "@/components/ornaments";
import {
  Badge,
  Breadcrumbs,
  EmptyState,
  Medallion,
  PriceTag,
  StarRating,
  TrustStrip,
} from "@/components/ui";
import type { MarketTone } from "@/lib/marketplace";
import {
  announceActivityChanged,
  blockUser,
  formatMessageTime,
  getMessageThread,
  markThreadRead,
  replyToThread,
  reportConversation,
  sendConversationMessage,
  unblockUser,
  type MessageThread,
} from "@/lib/messages";
import { getAccessToken } from "@/lib/api";
import { playNewMessageSound } from "@/lib/sounds";

type DialogState =
  | { kind: "report"; reason: string; details: string }
  | { kind: "block" }
  | { kind: "unblock" }
  | null;

export function MessageThreadContent({ threadKey }: { threadKey: string }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const [thread, setThread] = useState<MessageThread | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<"report" | "block" | null>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const threadRef = useRef<MessageThread | null>(null);

  useEffect(() => {
    threadRef.current = thread;
  }, [thread]);

  useEffect(() => {
    if (ready && !user) router.replace("/login");
  }, [ready, user, router]);

  useEffect(() => {
    if (!ready || !user) return;
    let active = true;

    getMessageThread(threadKey)
      .then((next) => {
        if (!active) return;
        setThread(next);
        if (next && next.unread > 0) {
          markThreadRead(next.key)
            .then(() => announceActivityChanged())
            .catch(() => {
              // The thread still opens; the unread badge will reconcile later.
            });
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Could not load this conversation.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [ready, user, threadKey]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [thread?.messages.length]);

  useEffect(() => {
    if (!ready || !user || (!thread?.conversation_id && !thread?.key)) return;
    const conversationId = thread?.conversation_id ?? (/^\d+$/.test(thread?.key ?? "") ? Number(thread?.key) : null);
    if (!conversationId) return;

    let closed = false;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    let socket: WebSocket | null = null;

    const connect = () => {
      if (closed) return;
      const token = getAccessToken();
      if (!token) {
        retryTimer = setTimeout(connect, 1000);
        return;
      }

      const apiBase = process.env.NEXT_PUBLIC_API_BASE ?? "/api/v1";
      const origin = /^https?:\/\//.test(apiBase)
        ? apiBase.replace(/\/api\/v1\/?$/, "")
        : window.location.origin;
      const wsUrl = new URL("/ws/chat/", origin);
      wsUrl.protocol = wsUrl.protocol === "https:" ? "wss:" : "ws:";
      wsUrl.searchParams.set("token", token);
      const ws = new WebSocket(wsUrl);
      socket = ws;
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data as string) as {
            type?: string;
            conversation_id?: number;
            message?: {
              message_id: number;
              conversation_id?: number;
              sender: number | null;
              sender_name: string | null;
              body?: string;
              type?: string;
              created_at: string;
            };
          };
          if (data.type !== "message.created" || data.conversation_id !== conversationId || !data.message) return;
          const currentThread = threadRef.current;
          if (!currentThread) return;
          const incoming = {
            inquiry_id: data.message.message_id,
            message_id: data.message.message_id,
            conversation_id: data.message.conversation_id ?? conversationId,
            listing: currentThread.listing.listing_id,
            listing_id: currentThread.listing.listing_id,
            listing_title: currentThread.listing.title,
            listing_slug: currentThread.listing.slug,
            sender: data.message.sender,
            sender_name: data.message.sender_name,
            recipient: user.user_id,
            recipient_name: user.user_name,
            message: data.message.body ?? "",
            type: data.message.type ?? "text",
            read_at: null,
            created_at: data.message.created_at,
          };
          setThread((current) => {
            if (!current) return current;
            if (current.messages.some((m) => (m.message_id ?? m.inquiry_id) === incoming.message_id)) return current;
            return {
              ...current,
              messages: [...current.messages, incoming],
              last_message: incoming.message,
              last_at: incoming.created_at,
            };
          });
          if (incoming.sender !== user.user_id) {
            playNewMessageSound();
            markThreadRead(String(conversationId)).then(() => announceActivityChanged()).catch(() => {});
          }
        } catch {
          // ignore malformed WS payloads
        }
      };

      ws.onclose = () => {
        if (wsRef.current === ws) wsRef.current = null;
        if (!closed) retryTimer = setTimeout(connect, 1500);
      };
    };

    connect();

    return () => {
      closed = true;
      if (retryTimer) clearTimeout(retryTimer);
      if (socket && (socket.readyState === WebSocket.OPEN || socket.readyState === WebSocket.CONNECTING)) {
        socket.close();
      }
      if (wsRef.current === socket) wsRef.current = null;
    };
  }, [ready, user, thread?.conversation_id, thread?.key]);

  async function submitReply() {
    const message = reply.trim();
    if (!message || !thread || sending) return;

    setSending(true);
    setError(null);
    setActionNote(null);
    try {
      const conversationId = thread.conversation_id ?? (/^\d+$/.test(thread.key) ? Number(thread.key) : null);
      const lastMessage = thread.messages[thread.messages.length - 1];
      const created = conversationId
        ? await sendConversationMessage(conversationId, message)
        : lastMessage
          ? await replyToThread(lastMessage.message_id ?? lastMessage.inquiry_id, message)
          : null;
      if (!created) throw new Error("Conversation is not ready yet.");

      setThread((current) => {
        if (!current) return current;
        const id = created.message_id ?? created.inquiry_id;
        if (current.messages.some((m) => (m.message_id ?? m.inquiry_id) === id)) return current;
        return {
          ...current,
          messages: [...current.messages, created],
          last_message: created.message,
          last_at: created.created_at,
        };
      });
      setReply("");
      announceActivityChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your message.");
    } finally {
      setSending(false);
    }
  }

  async function handleReply(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await submitReply();
  }

  function openReportDialog() {
    if (!thread) return;
    const conversationId = thread.conversation_id ?? (/^\d+$/.test(thread.key) ? Number(thread.key) : null);
    if (!conversationId) {
      setError("This conversation cannot be reported yet.");
      return;
    }
    setError(null);
    setDialog({ kind: "report", reason: "spam", details: "" });
  }

  function openBlockDialog() {
    if (!thread) return;
    if (!thread.other_user.user_id) {
      setError("Could not identify this user.");
      return;
    }
    setError(null);
    setDialog({ kind: "block" });
  }

  function openUnblockDialog() {
    if (!thread) return;
    if (!thread.other_user.user_id) {
      setError("Could not identify this user.");
      return;
    }
    setError(null);
    setDialog({ kind: "unblock" });
  }

  async function submitReport() {
    if (!thread || !dialog || dialog.kind !== "report") return;
    const conversationId = thread.conversation_id ?? (/^\d+$/.test(thread.key) ? Number(thread.key) : null);
    if (!conversationId) return;
    const reason = dialog.reason.trim();
    if (!reason) return;
    setActionBusy("report");
    setError(null);
    setActionNote(null);
    try {
      await reportConversation(conversationId, reason.toLowerCase(), dialog.details.trim());
      setDialog(null);
      setActionNote("Report submitted. Our team can review this conversation.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setActionBusy(null);
    }
  }

  async function confirmBlock() {
    if (!thread || !dialog || dialog.kind !== "block") return;
    const otherUserId = thread.other_user.user_id;
    if (!otherUserId) return;
    setActionBusy("block");
    setError(null);
    setActionNote(null);
    try {
      await blockUser(otherUserId);
      announceActivityChanged();
      setDialog(null);
      router.push("/messages");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not block user.");
    } finally {
      setActionBusy(null);
    }
  }

  async function confirmUnblock() {
    if (!thread || !dialog || dialog.kind !== "unblock") return;
    const otherUserId = thread.other_user.user_id;
    if (!otherUserId) return;
    setActionBusy("block");
    setError(null);
    setActionNote(null);
    try {
      await unblockUser(otherUserId);
      setThread((current) =>
        current ? { ...current, is_blocked: false, blocked_by_me: false, blocked_me: false } : current,
      );
      announceActivityChanged();
      setDialog(null);
      setActionNote("User unblocked. You can message each other again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not unblock user.");
    } finally {
      setActionBusy(null);
    }
  }

  if (!ready || !user || loading) {
    return (
      <MarketShell>
        <LoadingScreen message="Opening the conversation..." />
      </MarketShell>
    );
  }

  if (!thread) {
    return (
      <MarketShell>
        <div className="page-measure py-16">
          <EmptyState
            action={
              <Link className="btn-primary" href="/messages">
                Back to messages
              </Link>
            }
            body={error ?? "This conversation may have been removed, or the link is no longer valid."}
            title="Conversation not found."
          />
        </div>
      </MarketShell>
    );
  }

  const seller = thread.other_user;
  const listing = thread.listing;
  const glyph = (listing.glyph || "home") as MarketGlyphName;
  const tone = (listing.tone || "clay") as MarketTone;
  const blockedByMe = Boolean(thread.blocked_by_me);
  const blockedByOther = Boolean(thread.blocked_me);
  const isBlocked = Boolean(thread.is_blocked || blockedByMe || blockedByOther);

  return (
    <MarketShell>
      <PageIntro
        actions={
          <Link className="btn-secondary" href="/messages">
            All messages
          </Link>
        }
        compact
        description={`About ${listing.title}${listing.condition_label ? ` · ${listing.condition_label}` : ""}`}
        eyebrow="Saved conversation"
        title={seller.shop}
      >
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Messages", href: "/messages" },
            { label: seller.shop },
          ]}
        />
      </PageIntro>

      <div className="page-measure pb-16">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="overflow-hidden rounded-2xl border border-border bg-cream/85 shadow-soft">
            <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border bg-sand/35 p-4 sm:p-5">
              <div className="flex items-center gap-3">
                <Medallion
                  className="h-14 w-12"
                  glyph={glyph}
                  patternId={`thread-header-${thread.key}`}
                  tone={tone}
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl leading-tight text-ink">
                      {seller.shop}
                    </h2>
                    {seller.is_verified ? <Badge tone="teal">Verified</Badge> : null}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
                    <StarRating rating={Number(seller.rating_avg || 0).toFixed(1)} />
                    <span>· {seller.rating_count} reviews</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  className="btn-ghost border border-border !px-3 !py-2 text-xs"
                  disabled={actionBusy !== null}
                  onClick={openReportDialog}
                  type="button"
                >
                  Report
                </button>
                <button
                  className={`btn-ghost border border-border !px-3 !py-2 text-xs ${blockedByMe ? "text-teal-deep" : "text-ruby"}`}
                  disabled={actionBusy !== null || (isBlocked && !blockedByMe)}
                  onClick={blockedByMe ? openUnblockDialog : openBlockDialog}
                  type="button"
                >
                  {blockedByMe ? "Unblock" : "Block"}
                </button>
                <Link
                  className="btn-ghost border border-border !px-4 !py-2 text-sm"
                  href={`/seller/${seller.slug}`}
                >
                  Visit stall
                </Link>
              </div>
            </header>

            <div className="space-y-4 p-4 sm:p-6">
              <div className="mx-auto max-w-md rounded-xl border border-gold/25 bg-gold/10 px-4 py-2 text-center text-xs font-semibold text-ink-soft">
                Conversation started about {listing.title}
              </div>
              {thread.messages.map((message) => {
                const mine = message.sender === user.user_id;
                return (
                  <div
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    key={message.message_id ?? message.inquiry_id}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 shadow-sm ${
                        mine
                          ? "rounded-br-md bg-brand text-parchment"
                          : "rounded-bl-md border border-border bg-sand/45 text-ink"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{message.message}</p>
                      <p
                        className={`mt-1 text-[0.65rem] ${
                          mine ? "text-cream/60" : "text-ink-soft/60"
                        }`}
                      >
                        {formatMessageTime(message.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              className="border-t border-border bg-sand/25 p-3 sm:p-4"
              onSubmit={handleReply}
            >
              <label className="sr-only" htmlFor="message">
                Write a message
              </label>
              <div className={`flex items-end gap-2 rounded-2xl border border-border bg-cream/90 p-2 shadow-sm ${isBlocked ? "opacity-70" : "focus-within:border-gold/60"}`}>
                <textarea
                  className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm leading-6 text-ink outline-none placeholder:text-ink-soft/70 disabled:cursor-not-allowed"
                  disabled={isBlocked}
                  id="message"
                  onChange={(event) => setReply(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      void submitReply();
                    }
                  }}
                  placeholder={isBlocked ? "Messaging is unavailable for this conversation" : "Type a message"}
                  rows={1}
                  value={reply}
                />
                <button
                  aria-label="Send message"
                  className="btn-primary !h-10 !shrink-0 !px-4 !py-0 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  disabled={sending || !reply.trim() || isBlocked}
                  type="submit"
                >
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
              {isBlocked ? (
                <p className="mt-2 px-1 text-xs font-semibold text-ruby">
                  {blockedByMe
                    ? `You blocked ${seller.shop}. Unblock them to send messages again.`
                    : "You can’t reply to this conversation."}
                </p>
              ) : (
                <p className="mt-2 px-1 text-[0.7rem] text-ink-soft">
                  Enter to send · Shift+Enter for a new line
                </p>
              )}
              {actionNote ? (
                <p className="mt-2 px-1 text-xs font-semibold text-teal">{actionNote}</p>
              ) : null}
              {error ? (
                <p className="mt-2 px-1 text-xs font-semibold text-ruby">{error}</p>
              ) : null}
            </form>
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="arch-card-sm border border-border bg-cream/85 p-5 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
                About this find
              </p>
              <Link className="mt-3 flex gap-4" href={`/listing/${listing.slug}`}>
                <Medallion
                  className="h-20 w-16"
                  glyph={glyph}
                  patternId={`thread-listing-${listing.listing_id}`}
                  tone={tone}
                />
                <div className="min-w-0">
                  <h3 className="font-display text-2xl leading-tight text-ink">
                    {listing.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-soft">{listing.location}</p>
                  <PriceTag className="mt-2">
                    {Number(listing.price).toLocaleString("en-EG", {
                      style: "currency",
                      currency: "EGP",
                      maximumFractionDigits: 0,
                    })}
                  </PriceTag>
                </div>
              </Link>
              <Link className="btn-secondary mt-4 w-full" href={`/checkout?listing=${listing.slug}`}>
                Buy this find
              </Link>
            </div>

            <div className="rounded-2xl border border-gold/25 bg-gold/10 p-5 text-sm leading-6 text-ink-soft">
              <p className="font-bold text-ink">Stay protected</p>
              <p className="mt-1">
                Pay inside Ittifaq so the order and conversation stay linked. If a seller
                asks you to move the deal elsewhere, pause and report it.
              </p>
              <Link
                className="mt-3 inline-flex items-center gap-1.5 font-bold text-brand"
                href="/trust-safety"
              >
                Safety guide <ArrowRight />
              </Link>
            </div>

            <div className="rounded-2xl border border-border bg-cream/70 p-5">
              <TrustStrip items={["Saved thread", "Verified seller", "Report concern"]} />
            </div>
          </aside>
        </div>
      </div>

      {dialog ? (
        <div
          aria-labelledby="message-dialog-title"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/35 px-4 py-6"
          onClick={() => {
            if (actionBusy === null) setDialog(null);
          }}
          role="dialog"
        >
          <div
            className="w-full max-w-md rounded-[1.5rem] border border-line bg-cream p-6 shadow-card"
            onClick={(event) => event.stopPropagation()}
          >
            {dialog.kind === "report" ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-copper-deep">Report conversation</p>
                  <h2 className="font-display text-2xl font-semibold text-charcoal" id="message-dialog-title">
                    Tell us what’s wrong
                  </h2>
                  <p className="text-sm leading-6 text-ink-soft">
                    Your report goes to the Ittifaq team for review. The other person won’t be notified.
                  </p>
                </div>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-semibold text-charcoal">Reason</span>
                  <select
                    className="input-market"
                    onChange={(event) =>
                      setDialog((current) =>
                        current?.kind === "report" ? { ...current, reason: event.target.value } : current,
                      )
                    }
                    value={dialog.reason}
                  >
                    <option value="spam">Spam</option>
                    <option value="scam">Scam or fraud</option>
                    <option value="abuse">Abusive behavior</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label className="flex flex-col gap-2">
                  <span className="text-sm font-semibold text-charcoal">Details <span className="font-normal text-ink-soft">(optional)</span></span>
                  <textarea
                    className="input-market min-h-28 resize-y"
                    maxLength={500}
                    onChange={(event) =>
                      setDialog((current) =>
                        current?.kind === "report" ? { ...current, details: event.target.value } : current,
                      )
                    }
                    placeholder="Add any details that will help us review this."
                    value={dialog.details}
                  />
                </label>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    className="btn-ghost"
                    disabled={actionBusy !== null}
                    onClick={() => setDialog(null)}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="btn-primary"
                    disabled={actionBusy !== null}
                    onClick={submitReport}
                    type="button"
                  >
                    {actionBusy === "report" ? "Submitting..." : "Submit report"}
                  </button>
                </div>
              </div>
            ) : dialog.kind === "block" ? (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-copper-deep">Block user</p>
                  <h2 className="font-display text-2xl font-semibold text-charcoal" id="message-dialog-title">
                    Block {thread?.other_user.shop}?
                  </h2>
                  <p className="text-sm leading-6 text-ink-soft">
                    You won’t be able to message each other. You can unblock them later from this conversation.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    className="btn-ghost"
                    disabled={actionBusy !== null}
                    onClick={() => setDialog(null)}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="btn-danger"
                    disabled={actionBusy !== null}
                    onClick={confirmBlock}
                    type="button"
                  >
                    {actionBusy === "block" ? "Blocking..." : "Block user"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <p className="text-[0.68rem] font-bold uppercase tracking-[0.18em] text-copper-deep">Unblock user</p>
                  <h2 className="font-display text-2xl font-semibold text-charcoal" id="message-dialog-title">
                    Unblock {thread?.other_user.shop}?
                  </h2>
                  <p className="text-sm leading-6 text-ink-soft">
                    You’ll be able to message each other again.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  <button
                    className="btn-ghost"
                    disabled={actionBusy !== null}
                    onClick={() => setDialog(null)}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="btn-primary"
                    disabled={actionBusy !== null}
                    onClick={confirmUnblock}
                    type="button"
                  >
                    {actionBusy === "block" ? "Unblocking..." : "Unblock user"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </MarketShell>
  );
}
