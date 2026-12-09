"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  SupportMessage,
  subscribeToThreadMessages,
  sendCustomerSupportMessage,
  markThreadReadByCustomer,
} from "@/lib/firebase/messaging";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface CustomerSupportChatProps {
  customerUid: string;
  customerName: string;
  customerEmail: string;
}

export default function CustomerSupportChat({
  customerUid,
  customerName,
  customerEmail,
}: CustomerSupportChatProps) {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!customerUid) return;
    markThreadReadByCustomer(customerUid);
    const unsub = subscribeToThreadMessages(customerUid, (msgs) => {
      setMessages(msgs);
      markThreadReadByCustomer(customerUid);
    });
    return () => unsub();
  }, [customerUid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    try {
      setSending(true);
      await sendCustomerSupportMessage({
        customerUid,
        customerName,
        customerEmail,
        text: trimmed,
      });
      setInput("");
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      id="messages"
      className="bg-white rounded-xl border border-slate-200 p-5 sm:p-7 shadow-sm space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-[#0C1B6D]/10 text-[#0C1B6D] flex items-center justify-center">
            <MessageSquare size={18} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Message OSVID Admin &amp; Support
            </h2>
            <p className="text-xs text-slate-500">
              Send inquiries, order follow-ups, or support messages directly to our team
            </p>
          </div>
        </div>
      </div>

      <div className="border border-slate-200 rounded-xl bg-slate-50/70 p-4 h-72 overflow-y-auto space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
            <MessageSquare className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-xs font-medium text-slate-500">
              No messages yet. Start a conversation with our Customer Relations team below.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isCustomer = m.senderRole === "customer";
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isCustomer ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                    isCustomer
                      ? "bg-[#0C1B6D] text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                  }`}
                >
                  <p className="font-bold text-[10px] opacity-75 mb-0.5">
                    {isCustomer ? "You" : `${m.senderName} (Support)`}
                  </p>
                  <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                </div>
                <span className="text-[10px] text-slate-400 mt-1 px-1">
                  {new Date(m.createdAt).toLocaleString()}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type your message to Admin / Customer Relations..."
          className="flex-1 h-10 px-3.5 rounded-xl border border-slate-300 text-xs sm:text-sm outline-none focus:border-[#0C1B6D] bg-white"
        />
        <Button
          type="submit"
          disabled={sending || !input.trim()}
          className="h-10 px-4 bg-[#0C1B6D] hover:bg-[#091557] text-white rounded-xl text-xs font-bold gap-1.5 cursor-pointer"
        >
          {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          <span>Send</span>
        </Button>
      </form>
    </div>
  );
}
