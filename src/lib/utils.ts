import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function copyToClipboard(
  text: string,
  onSuccess?: () => void,
  onError?: (err: unknown) => void
): Promise<boolean> {
  if (typeof window === "undefined") {
    onError?.(new Error("Entorno sin navegador"));
    return false;
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      onSuccess?.();
      return true;
    }
  } catch (err) {
    // Intenta fallback abajo
    if (typeof document === "undefined") {
      onError?.(err);
      return false;
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    if (ok) {
      onSuccess?.();
      return true;
    }
    onError?.(new Error("No se pudo copiar al portapapeles"));
    return false;
  } catch (err) {
    onError?.(err);
    return false;
  }
}
