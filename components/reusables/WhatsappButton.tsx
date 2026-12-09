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
  const positionRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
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
          const maxX = Math.max(12, window.innerWidth - 72);
          const maxY = Math.max(12, window.innerHeight - 72);
          const clamped = {
            x: Math.min(Math.max(12, parsed.x), maxX),
            y: Math.min(Math.max(12, parsed.y), maxY),
          };
          positionRef.current = clamped;
          setPosition(clamped);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Global window pointer move/up listeners so holding and dragging works reliably anywhere on screen
  useEffect(() => {
    const handleMove = (clientX: number, clientY: number) => {
      if (!dragRef.current.active) return;
      const dx = clientX - dragRef.current.startX;
      const dy = clientY - dragRef.current.startY;
      if (!dragRef.current.moved && Math.hypot(dx, dy) > 5) {
        dragRef.current.moved = true;
        setIsDragging(true);
      }
      if (dragRef.current.moved) {
        const elWidth = containerRef.current?.offsetWidth || 60;
        const elHeight = containerRef.current?.offsetHeight || 56;
        const maxX = Math.max(12, window.innerWidth - elWidth - 12);
        const maxY = Math.max(12, window.innerHeight - elHeight - 12);
        const nextPos = {
          x: Math.min(Math.max(12, dragRef.current.origX + dx), maxX),
          y: Math.min(Math.max(12, dragRef.current.origY + dy), maxY),
        };
        positionRef.current = nextPos;
        setPosition(nextPos);
      }
    };

    const handleEnd = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      setIsDragging(false);

      if (dragRef.current.moved && positionRef.current) {
        try {
          localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(positionRef.current));
        } catch {}
        // Reset moved flag after click event phase completes
        setTimeout(() => {
          dragRef.current.moved = false;
        }, 50);
      }
    };

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current.active && e.touches[0]) {
        handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", handleEnd);
    window.addEventListener("touchcancel", handleEnd);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", handleEnd);
      window.removeEventListener("touchcancel", handleEnd);
    };
  }, []);

  const startDrag = (clientX: number, clientY: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: clientX,
      startY: clientY,
      origX: rect.left,
      origY: rect.top,
    };
  };

  const toggleCollapsed = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, String(next));
    } catch {}
  };

  const handleActionClick = (e: React.MouseEvent) => {
    if (dragRef.current.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  return (
    <div
      ref={containerRef}
      draggable={false}
      onDragStart={(e) => e.preventDefault()}
      onMouseDown={(e) => {
        if (e.button === 0) {
          e.preventDefault();
          startDrag(e.clientX, e.clientY);
        }
      }}
      onTouchStart={(e) => {
        if (e.touches[0]) {
          startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      style={{
        ...(position
          ? { left: `${position.x}px`, top: `${position.y}px` }
          : { right: "24px", bottom: "24px" }),
        touchAction: "none",
      }}
      className={`fixed z-50 flex items-center select-none ${
        isDragging ? "cursor-grabbing scale-105" : "cursor-grab"
      }`}
    >
      {collapsed ? (
        <div className="relative group flex items-center">
          <a
            href={companyData.chatLink}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            onClick={handleActionClick}
            style={{ backgroundColor: whatsappGreen }}
            className="w-12 h-12 rounded-full text-white flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
            aria-label="Chat with us on WhatsApp"
            title="Hold & drag to move • Click to chat on WhatsApp"
          >
            <FaWhatsapp size={24} className="text-white" />
          </a>
          <button
            type="button"
            onClick={toggleCollapsed}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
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
            className="text-white/75 hover:text-white cursor-grab active:cursor-grabbing flex items-center"
            title="Hold & drag to move anywhere on screen"
          >
            <GripVertical size={15} />
          </span>

          <a
            href={companyData.chatLink}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            onDragStart={(e) => e.preventDefault()}
            onClick={handleActionClick}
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
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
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
