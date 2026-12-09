"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  SupportThread,
  SupportMessage,
  subscribeToAllSupportThreads,
  subscribeToThreadMessages,
  sendStaffSupportReply,
  markThreadReadByStaff,
} from "@/lib/firebase/messaging";
import { MessageSquare, Send, Loader2, User, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface CustomerMessagesInboxProps {
  staffUid: string;
  staffName: string;
  onUnreadCountChange?: (count: number) => void;
}

export default function CustomerMessagesInbox({
  staffUid,
  staffName,
  onUnreadCountChange,
}: CustomerMessagesInboxProps) {
  const [threads, setThreads] = useState<SupportThread[]>([]);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const unsub = subscribeToAllSupportThreads((items) => {
      setThreads(items);
      const totalUnread = items.reduce((sum, t) => sum + (t.unreadByStaff || 0), 0);
      onUnreadCountChange?.(totalUnread);
      if (!selectedThreadId && items.length > 0) {
        setSelectedThreadId(items[0].id);
      }
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedThreadId) {
      setMessages([]);
      return;
    }
    markThreadReadByStaff(selectedThreadId);
    const unsub = subscribeToThreadMessages(selectedThreadId, (msgs) => {
      setMessages(msgs);
      markThreadReadByStaff(selectedThreadId);
    });
    return () => unsub();
  }, [selectedThreadId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const selectedThread = threads.find((t) => t.id === selectedThreadId) || null;

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThread || !replyText.trim()) return;
    try {
      setSending(true);
      await sendStaffSupportReply({
        threadId: selectedThread.id,
        senderUid: staffUid,
        senderName: staffName,
        text: replyText.trim(),
      });
      setReplyText("");
    } catch (err: any) {
      toast.error(err?.message || "Failed to send reply.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-3 min-h-[480px]">
      {/* Thread List */}
      <div className="border-b lg:border-b-0 lg:border-r border-slate-200 divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
        <div className="p-4 bg-slate-50/70 border-b border-slate-200">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
            Customer Conversations ({threads.length})
          </h3>
        </div>

        {threads.length === 0 ? (
          <div className="p-8 text-center text-slate-400 text-xs">
            No customer messages yet. Messages sent from customer accounts appear here in real time.
          </div>
        ) : (
          threads.map((t) => {
            const isSelected = t.id === selectedThreadId;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedThreadId(t.id)}
                className={`w-full text-left p-4 transition-colors cursor-pointer ${
                  isSelected ? "bg-orange-50/70" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                      <User size={14} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {t.customerName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">{t.customerEmail}</p>
                    </div>
                  </div>
                  {t.unreadByStaff > 0 && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-orange-600 text-white shrink-0">
                      {t.unreadByStaff}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 truncate mt-2">
                  {t.lastSenderRole === "staff" ? "You: " : ""}
                  {t.lastMessage}
                </p>
              </button>
            );
          })
        )}
      </div>

      {/* Active Conversation */}
      <div className="lg:col-span-2 flex flex-col justify-between">
        {selectedThread ? (
          <>
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{selectedThread.customerName}</h3>
                <p className="text-xs text-slate-500 flex items-center gap-1">
                  <Mail size={12} />
                  {selectedThread.customerEmail}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                Updated {new Date(selectedThread.updatedAt).toLocaleString()}
              </span>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[360px] bg-slate-50/40">
              {messages.map((m) => {
                const isStaffMsg = m.senderRole === "staff";
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isStaffMsg ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                        isStaffMsg
                          ? "bg-[#0C1B6D] text-white rounded-br-sm"
                          : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                      }`}
                    >
                      <p className="font-bold text-[10px] opacity-75 mb-0.5">
                        {isStaffMsg ? `${m.senderName} (Staff)` : selectedThread.customerName}
                      </p>
                      <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1 px-1">
                      {new Date(m.createdAt).toLocaleString()}
                    </span>
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            <form
              onSubmit={handleSendReply}
              className="p-3.5 border-t border-slate-200 bg-white flex gap-2"
            >
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${selectedThread.customerName}...`}
                className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm outline-none focus:border-orange-500"
              />
              <Button
                type="submit"
                disabled={sending || !replyText.trim()}
                className="h-10 px-4 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
              >
                {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                <span>Reply</span>
              </Button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-slate-400">
            <MessageSquare className="w-10 h-10 mb-2 opacity-40" />
            <p className="text-xs font-medium text-slate-500">
              Select a customer conversation on the left to view and reply.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
