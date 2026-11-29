import { useEffect } from 'react';

const PATRONES_SCRIPT_MALICIOSO: RegExp[] = [
  /<\s*\/?\s*(script|iframe|object|embed|svg|img|style|link|meta|form|input|body|html|head|base|applet)\b/i,
  /<\s*\/?\s*[a-zA-Z][^>]*>/,
  /(javascript|vbscript)\s*:/i,
  /data\s*:\s*text\/html/i,
  /\bon[a-z]{2,20}\s*=/i,
  /\b(eval|settimeout|setinterval|alert|prompt|confirm)\s*\(/i,
  /\bdocument\s*\.\s*(cookie|write|domain|location)\b/i,
  /\bwindow\s*\.\s*location\b/i,
  /\$\{[^}]*\}/,
  /(--|\/\*|\*\/)/,
  /\bunion\s+(all\s+)?select\b/i,
  /\b(drop|alter|truncate|delete)\s+(table|database|from)\b/i,
  /'\s*(or|and)\s*['\d]+\s*=\s*['\d]+/i,
];

export function contieneScriptMalicioso(texto: string): boolean {
  if (!texto) {
    return false;
  }
  return PATRONES_SCRIPT_MALICIOSO.some((patron) => patron.test(texto));
}

export function filtrarEntradaSinScript(nuevoValor: string, valorAnterior: string): string {
  if (contieneScriptMalicioso(nuevoValor)) {
    return valorAnterior;
  }
  return nuevoValor;
}

export function AntiScriptGlobalGuard() {
  useEffect(() => {
    const bloquearSiEsMalicioso = (texto: string, event: Event) => {
      if (contieneScriptMalicioso(texto)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };

    const manejarPaste = (event: ClipboardEvent) => {
      const texto = event.clipboardData?.getData('text/plain') ?? event.clipboardData?.getData('text') ?? '';
      bloquearSiEsMalicioso(texto, event);
    };

    const manejarDrop = (event: DragEvent) => {
      const texto = event.dataTransfer?.getData('text/plain') ?? event.dataTransfer?.getData('text') ?? '';
      bloquearSiEsMalicioso(texto, event);
    };

    document.addEventListener('paste', manejarPaste, true);
    document.addEventListener('drop', manejarDrop, true);
    return () => {
      document.removeEventListener('paste', manejarPaste, true);
      document.removeEventListener('drop', manejarDrop, true);
    };
  }, []);

  return null;
}
