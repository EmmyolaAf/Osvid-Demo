"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { getSiteContent, saveSiteContent } from "@/lib/firebase/content";
import { SiteContent, DEFAULT_SITE_CONTENT, ElementStyleOverride } from "@/types/content";
import {
  Edit3,
  Check,
  X,
  Sparkles,
  Save,
  RotateCcw,
  Sliders,
  Eye,
  MousePointer,
  Palette,
  Type,
  CornerDownLeft,
  Loader2,
  AlertTriangle,
  ExternalLink,
  ChevronRight,
  Maximize2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import Link from "next/link";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { applyElementOverridesToDOM } from "./SiteContentApplier";
import {
  sanitizeRichTextHtml,
  stripHtmlTagsSimple,
  OSVID_BRAND_COLORS,
} from "@/lib/sanitize-rich-text";

interface SelectedElementData {
  id: string;
  name: string;
  domElement: HTMLElement;
  heroSlideIndex?: number;
  text: string;
  originalText?: string;
  selector?: string;
  textColor: string;
  backgroundColor: string;
  borderRadius: string;
  fontSize: string;
  fontWeight: string;
}

function getElementSelector(el: HTMLElement): string {
  if (el.id) return `#${el.id}`;
  const path: string[] = [];
  let current: HTMLElement | null = el;
  while (current && current !== document.body && current.nodeType === Node.ELEMENT_NODE) {
    let selector = current.tagName.toLowerCase();
    if (current.id) {
      selector += `#${current.id}`;
      path.unshift(selector);
      break;
    }
    const parent: HTMLElement | null = current.parentElement;
    if (parent) {
      const siblings = Array.from(parent.children).filter((c) => c.tagName === current?.tagName);
      if (siblings.length > 1) {
        const index = siblings.indexOf(current) + 1;
        selector += `:nth-of-type(${index})`;
      }
    }
    path.unshift(selector);
    current = parent;
  }
  return path.join(" > ");
}

function VisualEditorToolbarInner() {
  const { user, userProfile, role } = useAuth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSelectMode, setIsSelectMode] = useState(true);
  const [selectedElement, setSelectedElement] = useState<SelectedElementData | null>(null);
  const [hoveredElement, setHoveredElement] = useState<{ id: string; name: string; rect: DOMRect } | null>(null);

  // Inspector form states
  const [editText, setEditText] = useState("");
  const [editHtml, setEditHtml] = useState("");
  const [editTextColor, setEditTextColor] = useState("");
  const [customTextHex, setCustomTextHex] = useState("#F76001");
  const [editBgColor, setEditBgColor] = useState("");
  const [customBgHex, setCustomBgHex] = useState("#0D1A6B");
  const [editBorderRadius, setEditBorderRadius] = useState("");
  const [editFontSize, setEditFontSize] = useState("");
  const [editFontWeight, setEditFontWeight] = useState("");
  const [hasTextSelection, setHasTextSelection] = useState(false);

  const richEditorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  // Pending unsaved overrides
  const [pendingOverrides, setPendingOverrides] = useState<Record<string, ElementStyleOverride>>({});
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const canEdit =
    role === "admin" ||
    role === "super_admin" ||
    Boolean(userProfile?.permissions?.canManageWebsite);

  // Automatically activate when ?editMode=true is present in query parameters
  useEffect(() => {
    if (searchParams.get("editMode") === "true") {
      setIsEditMode(true);
      setIsSelectMode(true);
    }
  }, [searchParams]);

  // Pause hero slideshow whenever edit mode is active (select mode, editing, or saving);
  // resume only when switched to Preview mode or exiting Visual Editor after save completes.
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (isEditMode) {
      document.body.setAttribute("data-visual-editing", "true");
    } else {
      document.body.removeAttribute("data-visual-editing");
    }
    const shouldPauseHero =
      isEditMode &&
      (isSelectMode ||
        selectedElement !== null ||
        isConfirmModalOpen ||
        saving ||
        Object.keys(pendingOverrides).length > 0);

    if (shouldPauseHero) {
      document.body.setAttribute("data-visual-editing-paused", "true");
    } else {
      document.body.removeAttribute("data-visual-editing-paused");
    }

    window.dispatchEvent(
      new CustomEvent("osvid_hero_editor_state", {
        detail: { paused: shouldPauseHero, editMode: isEditMode },
      })
    );

    return () => {
      document.body.removeAttribute("data-visual-editing");
      document.body.removeAttribute("data-visual-editing-paused");
      window.dispatchEvent(
        new CustomEvent("osvid_hero_editor_state", {
          detail: { paused: false, editMode: false },
        })
      );
    };
  }, [isEditMode, isSelectMode, selectedElement, isConfirmModalOpen, saving, pendingOverrides]);

  // Load site content and apply saved element overrides on page load
  useEffect(() => {
    async function load() {
      const data = await getSiteContent();
      setSiteContent(data);
      applySavedStylesToDOM(data.elements || {});
    }
    load();

    const handleUpdate = (e: any) => {
      if (e.detail) {
        setSiteContent(e.detail);
        applySavedStylesToDOM(e.detail.elements || {});
      }
    };
    window.addEventListener("osvid_content_updated", handleUpdate);
    return () => window.removeEventListener("osvid_content_updated", handleUpdate);
  }, [pathname]);

  // Apply styles saved in codebase to matching DOM elements
  const applySavedStylesToDOM = (elements: Record<string, ElementStyleOverride>) => {
    applyElementOverridesToDOM(elements);
  };

  // Hover and selection interaction
  useEffect(() => {
    if (!isEditMode || !isSelectMode || isConfirmModalOpen) {
      setHoveredElement(null);
      return;
    }

    const isExcluded = (target: HTMLElement | null) => {
      if (!target) return true;
      if (isConfirmModalOpen) return true;
      if (
        target.closest("#osvid-visual-builder-root") ||
        target.closest("[role='dialog']") ||
        target.closest("[role='alertdialog']") ||
        target.closest("[data-no-edit]") ||
        target.closest("[data-radix-portal]") ||
        target.closest(".hero-pagination")
      ) {
        return true;
      }
      return false;
    };

    const handleMouseOver = (e: MouseEvent) => {
      const rawTarget = e.target as HTMLElement;
      if (isExcluded(rawTarget)) return;

      const editableAncestor = rawTarget.closest("[data-editable-id]") as HTMLElement | null;
      const target = editableAncestor && !isExcluded(editableAncestor) ? editableAncestor : rawTarget;

      // Check if target is a relevant text/button/card element
      const isCandidate =
        target.hasAttribute("data-editable-id") ||
        ["BUTTON", "A", "H1", "H2", "H3", "H4", "P", "SPAN"].includes(target.tagName);

      if (isCandidate) {
        const id =
          target.getAttribute("data-editable-id") ||
          `elem_${target.tagName.toLowerCase()}_${target.innerText?.slice(0, 15).replace(/\s+/g, "_") || "item"}`;
        const name =
          target.getAttribute("data-editable-name") ||
          `${target.tagName.toLowerCase()} (${target.innerText?.slice(0, 20) || "block"})`;

        const rect = target.getBoundingClientRect();
        setHoveredElement({ id, name, rect });
        target.style.outline = "2px dashed #ea580c";
        target.style.outlineOffset = "2px";
        target.style.cursor = "pointer";
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const rawTarget = e.target as HTMLElement;
      if (isExcluded(rawTarget)) return;
      const editableAncestor = rawTarget.closest("[data-editable-id]") as HTMLElement | null;
      const target = editableAncestor && !isExcluded(editableAncestor) ? editableAncestor : rawTarget;
      target.style.outline = "";
      target.style.outlineOffset = "";
      setHoveredElement(null);
    };

    const handleClick = (e: MouseEvent) => {
      const rawTarget = e.target as HTMLElement;
      if (isExcluded(rawTarget)) return;

      const editableAncestor = rawTarget.closest("[data-editable-id]") as HTMLElement | null;
      const target = editableAncestor && !isExcluded(editableAncestor) ? editableAncestor : rawTarget;

      const isCandidate =
        target.hasAttribute("data-editable-id") ||
        ["BUTTON", "A", "H1", "H2", "H3", "H4", "P", "SPAN"].includes(target.tagName);

      if (isCandidate) {
        e.preventDefault();
        e.stopPropagation();

        const id =
          target.getAttribute("data-editable-id") ||
          `elem_${target.tagName.toLowerCase()}_${target.innerText?.slice(0, 15).replace(/\s+/g, "_") || "item"}`;
        const name =
          target.getAttribute("data-editable-name") ||
          `${target.tagName} element ("${target.innerText?.slice(0, 25) || "item"}")`;

        // Ensure the element in DOM carries the data-editable-id immediately
        if (!target.getAttribute("data-editable-id")) {
          target.setAttribute("data-editable-id", id);
        }

        const slideAttr =
          target.getAttribute("data-hero-slide-index") ??
          target.closest("[data-hero-slide-index]")?.getAttribute("data-hero-slide-index");
        const heroSlideIndex =
          slideAttr !== null && slideAttr !== undefined && slideAttr !== ""
            ? Number(slideAttr)
            : undefined;

        const selector = getElementSelector(target);
        const originalText = target.innerText?.trim() || "";
        const computed = window.getComputedStyle(target);

        // Populate inspector state
        setSelectedElement({
          id,
          name,
          domElement: target,
          heroSlideIndex,
          text: target.innerText || "",
          originalText,
          selector,
          textColor: target.style.color || computed.color || "#000000",
          backgroundColor: target.style.backgroundColor || computed.backgroundColor || "transparent",
          borderRadius: target.style.borderRadius || computed.borderRadius || "0px",
          fontSize: target.style.fontSize || computed.fontSize || "16px",
          fontWeight: target.style.fontWeight || computed.fontWeight || "400",
        });

        const textNode =
          (target.querySelector("[data-editable-text='true']") as HTMLElement | null) || target;
        const savedOverride = siteContent.elements?.[id];
        const initialHtml =
          savedOverride?.html ||
          sanitizeRichTextHtml(textNode.innerHTML || "") ||
          target.innerText ||
          "";
        const initialText = target.innerText || "";

        setEditText(initialText);
        setEditHtml(initialHtml);
        const resolvedTextColor = target.style.color || computed.color || "";
        const resolvedBgColor = target.style.backgroundColor || computed.backgroundColor || "";
        setEditTextColor(resolvedTextColor);
        if (resolvedTextColor.startsWith("#")) setCustomTextHex(resolvedTextColor);
        setEditBgColor(resolvedBgColor);
        if (resolvedBgColor.startsWith("#")) setCustomBgHex(resolvedBgColor);
        setEditBorderRadius(target.style.borderRadius || computed.borderRadius || "0px");
        setEditFontSize(target.style.fontSize || computed.fontSize || "16px");
        setEditFontWeight(target.style.fontWeight || computed.fontWeight || "400");
        savedRangeRef.current = null;
        setHasTextSelection(false);
      }
    };

    document.addEventListener("mouseover", handleMouseOver);
    document.addEventListener("mouseout", handleMouseOut);
    document.addEventListener("click", handleClick, true);

    return () => {
      document.removeEventListener("mouseover", handleMouseOver);
      document.removeEventListener("mouseout", handleMouseOut);
      document.removeEventListener("click", handleClick, true);
    };
  }, [isEditMode, isSelectMode, isConfirmModalOpen]);

  // Sync rich editor DOM only when switching selected element
  useEffect(() => {
    if (richEditorRef.current && selectedElement) {
      richEditorRef.current.innerHTML = editHtml || editText || "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedElement?.id]);

  // Realtime live updates when inspector form changes
  const updateSelectedDOM = (updates: Partial<ElementStyleOverride>) => {
    if (!selectedElement || !selectedElement.domElement) return;

    const el = selectedElement.domElement;
    const isHeroElement = selectedElement.id.startsWith("hero-");

    // Track pending overrides
    const nextOverride: ElementStyleOverride = {
      selector: selectedElement.selector || getElementSelector(el),
      originalText: selectedElement.originalText || selectedElement.text,
      tagName: el.tagName,
      page: pathname,
      ...(pendingOverrides[selectedElement.id] || {}),
      ...updates,
    };

    const nextPending = {
      ...pendingOverrides,
      [selectedElement.id]: nextOverride,
    };
    setPendingOverrides(nextPending);

    if (isHeroElement) {
      // For React-rendered hero slides, update via osvid_content_updated event
      // instead of mutating React-managed child DOM nodes directly.
      const previewContent: SiteContent = {
        ...siteContent,
        elements: {
          ...(siteContent.elements || {}),
          ...nextPending,
        },
      };
      window.dispatchEvent(new CustomEvent("osvid_content_updated", { detail: previewContent }));
      return;
    }

    const isSafeLeaf =
      el.childElementCount === 0 || el.getAttribute("data-osvid-rich") === "true";

    if (isSafeLeaf) {
      if (updates.html !== undefined) {
        const cleanHtml = sanitizeRichTextHtml(updates.html);
        el.setAttribute("data-osvid-rich", "true");
        el.innerHTML = cleanHtml;
      } else if (updates.text !== undefined) {
        el.innerText = updates.text;
      }
    }
    if (updates.textColor !== undefined) el.style.color = updates.textColor;
    if (updates.backgroundColor !== undefined) el.style.backgroundColor = updates.backgroundColor;
    if (updates.borderRadius !== undefined) el.style.borderRadius = updates.borderRadius;
    if (updates.fontSize !== undefined) el.style.fontSize = updates.fontSize;
    if (updates.fontWeight !== undefined) el.style.fontWeight = updates.fontWeight;
  };

  const captureRichSelection = () => {
    if (typeof window === "undefined" || !richEditorRef.current) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && richEditorRef.current.contains(sel.anchorNode)) {
      const range = sel.getRangeAt(0);
      if (!range.collapsed) {
        savedRangeRef.current = range.cloneRange();
        setHasTextSelection(true);
        return;
      }
    }
    savedRangeRef.current = null;
    setHasTextSelection(false);
  };

  const applyColorToSelectionOrBlock = (rawColor: string) => {
    const color = rawColor.trim();
    if (!color) return;

    if (
      savedRangeRef.current &&
      !savedRangeRef.current.collapsed &&
      richEditorRef.current
    ) {
      const range = savedRangeRef.current;
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);

      const span = document.createElement("span");
      span.style.color = color;
      const fragment = range.extractContents();
      span.appendChild(fragment);
      range.insertNode(span);

      const cleanHtml = sanitizeRichTextHtml(richEditorRef.current.innerHTML);
      const plainText = stripHtmlTagsSimple(cleanHtml);
      richEditorRef.current.innerHTML = cleanHtml;
      setEditHtml(cleanHtml);
      setEditText(plainText);
      updateSelectedDOM({ html: cleanHtml, text: plainText });

      savedRangeRef.current = null;
      setHasTextSelection(false);
      sel?.removeAllRanges();
      toast.success(`Applied ${color} to highlighted text`);
      return;
    }

    setEditTextColor(color);
    if (color.startsWith("#")) setCustomTextHex(color);
    updateSelectedDOM({ textColor: color });
  };

  const clearPartialTextColors = () => {
    if (!richEditorRef.current) return;
    const plain = stripHtmlTagsSimple(richEditorRef.current.innerHTML);
    richEditorRef.current.innerText = plain;
    setEditHtml(plain);
    setEditText(plain);
    savedRangeRef.current = null;
    setHasTextSelection(false);
    updateSelectedDOM({ html: "", text: plain });
  };

  if (!canEdit || !user || !isEditMode) {
    return null;
  }

  // Handle Save directly to codebase with per-slide integrity check & automatic revert on mismatch
  const handleConfirmSave = async () => {
    const previousSiteContent = siteContent;
    const previousElements: Record<string, ElementStyleOverride> = {
      ...(siteContent.elements || {}),
    };
    const pendingSnapshot = { ...pendingOverrides };

    const allHeroKeys = [
      "hero-badge",
      "hero-heading",
      "hero-caption",
      "hero-primary-btn",
      "hero-slide-1-badge",
      "hero-slide-1-heading",
      "hero-slide-1-caption",
      "hero-slide-1-primary-btn",
      "hero-slide-2-badge",
      "hero-slide-2-heading",
      "hero-slide-2-caption",
      "hero-slide-2-primary-btn",
    ];

    try {
      setSaving(true);

      // Pre-save guard: if a hero slide element is currently selected, verify its ID belongs to that exact slide
      if (selectedElement && selectedElement.heroSlideIndex !== undefined) {
        const expectedPrefix =
          selectedElement.heroSlideIndex === 0
            ? "hero-"
            : `hero-slide-${selectedElement.heroSlideIndex}-`;
        const isSlide0KeyOnWrongSlide =
          selectedElement.heroSlideIndex > 0 &&
          ["hero-badge", "hero-heading", "hero-caption", "hero-primary-btn"].includes(selectedElement.id);
        if (isSlide0KeyOnWrongSlide || !selectedElement.id.startsWith(expectedPrefix)) {
          throw new Error(
            `Slide mismatch detected for "${selectedElement.id}" on Slide ${selectedElement.heroSlideIndex + 1}. Edit was reverted.`
          );
        }
      }

      const updatedElements = {
        ...previousElements,
        ...pendingSnapshot,
      };

      const actorName = userProfile?.displayName || user.email || "Admin";
      await saveSiteContent(
        { elements: updatedElements },
        actorName,
        pendingSnapshot,
        pathname,
        `Visual styling & content update on ${pathname} (${Object.keys(pendingSnapshot).length} element(s))`
      );

      // Post-save verification: confirm every edited key saved accurately and no unrelated hero slide changed
      const verified = await getSiteContent();
      const verifiedElements = verified.elements || {};

      let mismatchDetected = false;
      for (const [id, expected] of Object.entries(pendingSnapshot)) {
        const actual = verifiedElements[id];
        if (!actual) {
          mismatchDetected = true;
          break;
        }
        if (expected.text !== undefined && actual.text !== expected.text) {
          mismatchDetected = true;
          break;
        }
        if (expected.html !== undefined && (actual.html || "") !== expected.html) {
          mismatchDetected = true;
          break;
        }
      }

      if (!mismatchDetected) {
        for (const heroKey of allHeroKeys) {
          if (pendingSnapshot[heroKey]) continue;
          const prevVal = previousElements[heroKey]?.text;
          const nextVal = verifiedElements[heroKey]?.text;
          if (prevVal !== nextVal) {
            mismatchDetected = true;
            break;
          }
        }
      }

      if (mismatchDetected) {
        // Revert database and DOM back to previous state
        await saveSiteContent(
          { elements: previousElements },
          actorName,
          {},
          pathname,
          `Auto-reverted mismatched hero slide update on ${pathname}`
        );
        setSiteContent(previousSiteContent);
        applySavedStylesToDOM(previousElements);
        window.dispatchEvent(new CustomEvent("osvid_content_updated", { detail: previousSiteContent }));
        setPendingOverrides({});
        setIsConfirmModalOpen(false);
        setSelectedElement(null);
        toast.error(
          "Save verification failed: the change did not land on the edited slide, so it was reverted."
        );
        return;
      }

      toast.success("Website content saved to codebase! Live for all visitors.");
      setPendingOverrides({});
      setIsConfirmModalOpen(false);
      setSelectedElement(null);
    } catch (err: any) {
      console.error("Save to codebase error:", err);
      setSiteContent(previousSiteContent);
      applySavedStylesToDOM(previousElements);
      window.dispatchEvent(new CustomEvent("osvid_content_updated", { detail: previousSiteContent }));
      toast.error(err.message || "Failed to save to codebase — reverted to previous state.");
    } finally {
      setSaving(false);
    }
  };

  const pendingCount = Object.keys(pendingOverrides).length;

  return (
    <div id="osvid-visual-builder-root" className="pointer-events-auto">
      {/* ============================================================ */}
      {/* TOP FLOATING VISUAL BUILDER WORKSPACE BAR */}
      {/* ============================================================ */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[99999] bg-slate-900/95 backdrop-blur-md text-white border border-white/20 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-3 sm:gap-4 max-w-[96vw] overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-black uppercase tracking-wider text-orange-400">
              Visual Builder
            </span>
            <span className="text-[11px] text-slate-400 hidden md:inline">
              Page: <strong className="text-white">{pathname}</strong>
            </span>
          </div>

          <div className="h-4 w-px bg-white/20 shrink-0" />

          {/* Mode Switch: Select Elements vs Live Preview */}
          <div className="flex items-center bg-slate-800/80 p-0.5 rounded-xl border border-white/10 shrink-0 text-xs font-semibold">
            <button
              onClick={() => setIsSelectMode(true)}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-colors ${
                isSelectMode
                  ? "bg-orange-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <MousePointer size={13} />
              <span>Click to Edit</span>
            </button>
            <button
              onClick={() => {
                setIsSelectMode(false);
                setSelectedElement(null);
              }}
              className={`px-3 py-1 rounded-lg flex items-center gap-1.5 transition-colors ${
                !isSelectMode
                  ? "bg-orange-600 text-white shadow-sm"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Eye size={13} />
              <span>Preview</span>
            </button>
          </div>

          <div className="h-4 w-px bg-white/20 shrink-0" />

          {/* Save to Codebase Button */}
          <Button
            size="sm"
            onClick={() => setIsConfirmModalOpen(true)}
            disabled={pendingCount === 0}
            className={`h-8 px-3 rounded-lg font-semibold text-xs gap-1.5 shrink-0 transition-colors cursor-pointer ${
              pendingCount > 0
                ? "bg-orange-600 hover:bg-orange-700 text-white shadow-sm"
                : "bg-slate-800 text-slate-400 hover:bg-slate-700"
            }`}
          >
            <Save size={13} />
            <span>Save to Codebase</span>
            {pendingCount > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-white text-orange-600 text-[10px] font-bold">
                {pendingCount}
              </span>
            )}
          </Button>

          {/* Exit / Done button */}
          <button
            onClick={() => {
              setIsEditMode(false);
              setSelectedElement(null);
            }}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            title="Exit Visual Editor"
          >
            <X size={16} />
          </button>
        </div>

      {/* ============================================================ */}
      {/* FLOATING HOVER ELEMENT TOOLTIP */}
      {/* ============================================================ */}
      {isEditMode && isSelectMode && hoveredElement && !selectedElement && (
        <div
          style={{
            top: `${Math.max(10, hoveredElement.rect.top - 28 + window.scrollY)}px`,
            left: `${Math.max(10, hoveredElement.rect.left + window.scrollX)}px`,
          }}
          className="fixed z-[99998] pointer-events-none bg-orange-600 text-white text-[11px] font-bold px-2 py-0.5 rounded shadow-lg flex items-center gap-1.5 animate-in fade-in duration-150"
        >
          <MousePointer size={10} />
          <span>Click to Edit: {hoveredElement.name}</span>
        </div>
      )}

      {/* ============================================================ */}
      {/* DOCKED / FLOATING VISUAL ELEMENT INSPECTOR */}
      {/* ============================================================ */}
      {isEditMode && selectedElement && (
        <aside className="fixed top-20 right-2 sm:right-4 z-[99999] w-88 max-w-[calc(100vw-1rem)] sm:max-w-[92vw] bg-white border border-slate-200 rounded-xl shadow-2xl p-4 sm:p-5 text-slate-800 animate-in slide-in-from-right duration-200 flex flex-col gap-4 max-h-[85vh] overflow-y-auto no-scrollbar">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
                <Sliders size={14} />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-900 truncate">Element Properties</h4>
                <p className="text-[10px] text-slate-400 font-mono truncate">{selectedElement.id}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedElement(null)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            >
              <X size={16} />
            </button>
          </div>

          {/* Rich Text Content Field (supports highlighting partial text for color) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <Label className="text-[11px] font-bold uppercase text-slate-600">
                Text in it
              </Label>
              {editHtml.includes("<span") && (
                <button
                  type="button"
                  onClick={clearPartialTextColors}
                  className="text-[10px] font-semibold text-orange-600 hover:text-orange-700 underline cursor-pointer"
                >
                  Reset Partial Colors
                </button>
              )}
            </div>
            <div
              ref={richEditorRef}
              contentEditable
              suppressContentEditableWarning
              onInput={(e) => {
                const cleanHtml = sanitizeRichTextHtml(e.currentTarget.innerHTML);
                const plainText = stripHtmlTagsSimple(cleanHtml);
                setEditHtml(cleanHtml);
                setEditText(plainText);
                updateSelectedDOM({ html: cleanHtml, text: plainText });
              }}
              onMouseUp={captureRichSelection}
              onKeyUp={captureRichSelection}
              onSelect={captureRichSelection}
              className="w-full min-h-[76px] max-h-[150px] overflow-y-auto text-xs p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500 bg-slate-50/70 whitespace-pre-wrap break-words"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Highlight any words above and pick a color below to color only those words.
            </p>
          </div>

          {/* Roundness / Border Radius */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="text-[11px] font-bold uppercase text-slate-600">
                Roundness ({editBorderRadius})
              </Label>
            </div>
            <div className="grid grid-cols-5 gap-1 mb-2 text-[10px] font-bold">
              {[
                { label: "Sharp", value: "0px" },
                { label: "6px", value: "6px" },
                { label: "12px", value: "12px" },
                { label: "20px", value: "20px" },
                { label: "Pill", value: "9999px" },
              ].map((opt) => (
                <button
                  key={opt.label}
                  type="button"
                  onClick={() => {
                    setEditBorderRadius(opt.value);
                    updateSelectedDOM({ borderRadius: opt.value });
                  }}
                  className={`py-1.5 rounded-lg border text-center transition-all ${
                    editBorderRadius === opt.value
                      ? "bg-orange-600 text-white border-orange-600"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <input
              type="range"
              min="0"
              max="50"
              value={parseInt(editBorderRadius) || 0}
              onChange={(e) => {
                const val = `${e.target.value}px`;
                setEditBorderRadius(val);
                updateSelectedDOM({ borderRadius: val });
              }}
              className="w-full accent-orange-600"
            />
          </div>

          {/* Text Color (Brand Colors + Color Wheel + Hex Code, applies to Highlighted Text or Whole Block) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label className="text-[11px] font-bold uppercase text-slate-600">
                Text Color
              </Label>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  hasTextSelection
                    ? "bg-orange-100 text-orange-700"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {hasTextSelection ? "Highlighted Text" : "Whole Block"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {OSVID_BRAND_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyColorToSelectionOrBlock(c.value)}
                  style={{ backgroundColor: c.value }}
                  className={`w-6 h-6 rounded-full border border-slate-300 shadow-xs transition-transform cursor-pointer ${
                    editTextColor.toLowerCase() === c.value.toLowerCase() && !hasTextSelection
                      ? "scale-115 ring-2 ring-orange-500"
                      : "hover:scale-110"
                  }`}
                  title={c.label}
                />
              ))}
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(customTextHex) ? customTextHex : "#F76001"}
                onMouseDown={(e) => e.preventDefault()}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setCustomTextHex(val);
                  applyColorToSelectionOrBlock(val);
                }}
                className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer p-0.5 ml-auto"
                title="Color Wheel"
              />
            </div>

            {/* Typeable Hex Code Input */}
            <div className="flex items-center gap-1.5">
              <Input
                value={customTextHex}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomTextHex(val);
                  if (/^#[0-9a-fA-F]{6}$/.test(val.trim()) && !hasTextSelection) {
                    setEditTextColor(val.trim());
                    updateSelectedDOM({ textColor: val.trim() });
                  }
                }}
                placeholder="#F76001"
                className="h-7 text-xs font-mono uppercase px-2 rounded-lg border-slate-200"
              />
              <Button
                type="button"
                size="sm"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  const clean = customTextHex.trim().startsWith("#")
                    ? customTextHex.trim()
                    : `#${customTextHex.trim()}`;
                  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) {
                    setCustomTextHex(clean.toUpperCase());
                    applyColorToSelectionOrBlock(clean);
                  } else {
                    toast.error("Enter a valid hex color code like #F76001 or #0D1A6B.");
                  }
                }}
                className="h-7 px-2.5 text-[11px] font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-lg shrink-0 cursor-pointer"
              >
                Apply
              </Button>
            </div>
          </div>

          {/* Background Color */}
          <div>
            <Label className="text-[11px] font-bold uppercase text-slate-600 mb-1.5 block">
              Background Color
            </Label>
            <div className="flex flex-wrap items-center gap-1.5 mb-2">
              {[
                { label: "Transparent", value: "transparent" },
                { label: "Osvid Brand Orange", value: "#F76001" },
                { label: "Osvid Brand Navy", value: "#0D1A6B" },
                { label: "Dark Slate", value: "#0f172a" },
                { label: "Pure White", value: "#ffffff" },
                { label: "Glass", value: "rgba(255, 255, 255, 0.1)" },
              ].map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => {
                    setEditBgColor(c.value);
                    if (c.value.startsWith("#")) setCustomBgHex(c.value);
                    updateSelectedDOM({ backgroundColor: c.value });
                  }}
                  className={`w-6 h-6 rounded-full border border-slate-300 shadow-xs flex items-center justify-center text-[8px] font-bold transition-transform cursor-pointer ${
                    editBgColor.toLowerCase() === c.value.toLowerCase()
                      ? "scale-115 ring-2 ring-orange-500"
                      : "hover:scale-110"
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                >
                  {c.value === "transparent" && "∅"}
                </button>
              ))}
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(customBgHex) ? customBgHex : "#0D1A6B"}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setCustomBgHex(val);
                  setEditBgColor(val);
                  updateSelectedDOM({ backgroundColor: val });
                }}
                className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer p-0.5 ml-auto"
                title="Custom Background Color Wheel"
              />
            </div>
            <div className="flex items-center gap-1.5">
              <Input
                value={customBgHex}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomBgHex(val);
                  if (/^#[0-9a-fA-F]{6}$/.test(val.trim())) {
                    setEditBgColor(val.trim());
                    updateSelectedDOM({ backgroundColor: val.trim() });
                  }
                }}
                placeholder="#0D1A6B"
                className="h-7 text-xs font-mono uppercase px-2 rounded-lg border-slate-200"
              />
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const clean = customBgHex.trim().startsWith("#")
                    ? customBgHex.trim()
                    : `#${customBgHex.trim()}`;
                  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(clean)) {
                    setCustomBgHex(clean.toUpperCase());
                    setEditBgColor(clean);
                    updateSelectedDOM({ backgroundColor: clean });
                  } else {
                    toast.error("Enter a valid hex color code like #0D1A6B.");
                  }
                }}
                className="h-7 px-2.5 text-[11px] font-bold bg-slate-800 hover:bg-slate-900 text-white rounded-lg shrink-0 cursor-pointer"
              >
                Apply
              </Button>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <Button
              size="sm"
              onClick={() => setSelectedElement(null)}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl h-8 cursor-pointer"
            >
              <Check size={14} className="mr-1" /> Done with Element
            </Button>
          </div>
        </aside>
      )}

      {/* ============================================================ */}
      {/* SAVE TO CODEBASE CONFIRMATION MODAL WITH 1-WEEK WARNING */}
      {/* ============================================================ */}
      <Dialog open={isConfirmModalOpen} onOpenChange={setIsConfirmModalOpen}>
        <DialogContent data-no-edit="true" className="max-w-lg rounded-xl p-6 sm:p-8 bg-white border border-slate-200 text-slate-800">
          <DialogHeader>
            <div className="w-12 h-12 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-3">
              <Save size={24} />
            </div>
            <DialogTitle className="text-xl font-black text-slate-900">
              Save Changes Directly to Codebase
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-1">
              Confirm persisting your front-end edits into the repository codebase file (<code className="text-orange-600 font-mono">data/site-content.json</code>).
            </DialogDescription>
          </DialogHeader>

          {/* 1-Week Retention Policy Warning Banner */}
          <div className="my-4 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
            <div className="flex items-center gap-2 font-black text-xs text-amber-800 uppercase tracking-wider">
              <AlertTriangle size={16} className="text-amber-600 shrink-0" />
              <span>1-Week Change Log Retention Policy</span>
            </div>
            <p className="text-xs text-amber-900 leading-relaxed font-medium">
              These changes will be written directly to the application codebase and immediately reflected for <strong>every user visiting the website</strong>.
            </p>
            <p className="text-xs text-amber-800 font-semibold leading-relaxed">
              ⚠️ A rollback change log will be kept for a <strong>maximum of 1 week (7 days)</strong>. After that 1 week, the log will be automatically deleted, meaning you will <strong>not</strong> be able to revert back to past content.
            </p>
          </div>

          {/* Pending Modifications Summary */}
          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Modified Elements ({pendingCount})
            </p>
            {Object.entries(pendingOverrides).map(([id, override]) => (
              <div key={id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex flex-col gap-1">
                <span className="font-mono font-bold text-slate-800 truncate">{id}</span>
                <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
                  {override.text !== undefined && (
                    <span>Text: &ldquo;{override.text.slice(0, 30)}&rdquo;</span>
                  )}
                  {override.borderRadius !== undefined && (
                    <span>Roundness: {override.borderRadius}</span>
                  )}
                  {override.textColor !== undefined && (
                    <span>Color: {override.textColor}</span>
                  )}
                  {override.backgroundColor !== undefined && (
                    <span>Bg: {override.backgroundColor}</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <DialogFooter className="mt-6 flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setIsConfirmModalOpen(false)}
              className="rounded-xl text-xs font-semibold h-10 border-slate-200"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmSave}
              disabled={saving}
              className="rounded-lg text-xs font-semibold h-9 px-4 bg-orange-600 hover:bg-orange-700 text-white shadow-sm cursor-pointer transition-colors"
            >
              {saving ? <Loader2 size={16} className="animate-spin mr-1.5" /> : <Save size={16} className="mr-1.5" />}
              <span>Confirm &amp; Write to Codebase</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function VisualEditorToolbar() {
  return (
    <React.Suspense fallback={null}>
      <VisualEditorToolbarInner />
    </React.Suspense>
  );
}

