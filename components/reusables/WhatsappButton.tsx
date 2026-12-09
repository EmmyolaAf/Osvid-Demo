"use client";

import React, { useEffect, useRef, useState } from "react";
import companyData from "@/data/company";
import { FaWhatsapp } from "react-icons/fa";
import { ChevronRight, GripVertical, MessageCircle } from "lucide-react";

const POS_STORAGE_KEY = "osvid_whatsapp_widget_pos_v1";
const COLLAPSE_STORAGE_KEY = "osvid_whatsapp_widget_collapsed_v1";

export default function WhatsAppButton() {
  const whatsappGreen = "#5b8004";
  const [collapsed, setCollapsed] = useState(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
    active: boolean;
  }>({
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
    moved: false,
    active: false,
  });

  // Restore saved collapsed state & position
  useEffect(() => {
    try {
      const savedCollapsed = localStorage.getItem(COLLAPSE_STORAGE_KEY);
      if (savedCollapsed === "true") setCollapsed(true);

      const savedPos = localStorage.getItem(POS_STORAGE_KEY);
      if (savedPos) {
        const parsed = JSON.parse(savedPos);
        if (typeof parsed?.x === "number" && typeof parsed?.y === "number") {
          const maxX = Math.max(16, window.innerWidth - 72);
          const maxY = Math.max(16, window.innerHeight - 72);
          setPosition({
            x: Math.min(Math.max(12, parsed.x), maxX),
            y: Math.min(Math.max(12, parsed.y), maxY),
          });
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleCollapsed = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
    } catch {}
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    // Only primary mouse button or touch
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
      moved: false,
      active: true,
    };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    if (!dragStateRef.current.moved && Math.hypot(dx, dy) > 6) {
      dragStateRef.current.moved = true;
      setIsDragging(true);
    }
    if (dragStateRef.current.moved) {
      const elWidth = containerRef.current?.offsetWidth || 60;
      const elHeight = containerRef.current?.offsetHeight || 56;
      const maxX = Math.max(12, window.innerWidth - elWidth - 12);
      const maxY = Math.max(12, window.innerHeight - elHeight - 12);
      const nextX = Math.min(Math.max(12, dragStateRef.current.origX + dx), maxX);
      const nextY = Math.min(Math.max(12, dragStateRef.current.origY + dy), maxY);
      setPosition({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.active) return;
    const wasMoved = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    setIsDragging(false);

    if (wasMoved && position) {
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(position));
      } catch {}
    }
  };

  const handleLinkClick = (e: React.MouseEvent) => {
    if (dragStateRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      dragStateRef.current.moved = false;
    }
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        ...(position
          ? { left: `${position.x}px`, top: `${position.y}px` }
          : { right: "24px", bottom: "24px" }),
        touchAction: "none",
      }}
      className={`fixed z-50 flex items-center select-none ${
        isDragging ? "cursor-grabbing scale-105" : "cursor-grab"
      } transition-transform duration-150`}
    >
      {collapsed ? (
        <div className="relative group flex items-center">
          <a
            href={companyData.chatLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleLinkClick}
            style={{ backgroundColor: whatsappGreen }}
            className="w-12 h-12 rounded-full text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
            aria-label="Chat with us on WhatsApp"
            title="Drag to move • Click to chat on WhatsApp"
          >
            <FaWhatsapp size={24} className="text-white" />
          </a>
          <button
            type="button"
            onClick={toggleCollapsed}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Expand WhatsApp button"
            title="Expand"
            className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:bg-slate-700 cursor-pointer"
          >
            <MessageCircle size={10} />
          </button>
        </div>
      ) : (
        <div
          style={{ backgroundColor: whatsappGreen }}
          className="text-white rounded-full py-2.5 pl-3 pr-2.5 flex items-center gap-2 shadow-lg"
        >
          <span
            className="text-white/70 hover:text-white cursor-grab active:cursor-grabbing hidden sm:flex items-center"
            title="Drag to move anywhere on screen"
          >
            <GripVertical size={15} />
          </span>

          <a
            href={companyData.chatLink}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleLinkClick}
            className="flex items-center gap-2 pr-1"
            aria-label="Chat with us on WhatsApp"
          >
            <FaWhatsapp size={22} className="text-white shrink-0" />
            <span className="hidden sm:inline text-xs md:text-sm font-semibold whitespace-nowrap">
              Chat with Us
            </span>
          </a>

          <button
            type="button"
            onClick={toggleCollapsed}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="Collapse WhatsApp button"
            title="Collapse to icon"
            className="w-6 h-6 rounded-full bg-black/20 hover:bg-black/35 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
