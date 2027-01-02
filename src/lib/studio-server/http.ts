import { NextResponse } from "next/server";

/** Generic, leak-free messages: raw provider/DB errors are never forwarded. */
export const ERROR_MESSAGES = {
  invalidRequest: "Solicitud no válida.",
  notAuthorized: "No autorizado.",
  notConfigured: "Servicio no configurado.",
  draftNotConfigured: "Servicio de borrador no configurado.",
  conflict: "El borrador cambió en otro lugar. Vuelve a cargarlo antes de guardar.",
  invalidDraft: "Datos del borrador no válidos.",
  draftLoadFailed: "No se pudo cargar el borrador.",
  draftSaveFailed: "No se pudo guardar el borrador.",
  credentials: "Credenciales no válidas.",
  signupFailed: "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.",
  signoutFailed: "No se pudo cerrar la sesión.",
  internal: "No se pudo completar la solicitud.",
} as const;

/** JSON response that must never be cached by browsers or intermediaries. */
export function jsonNoStore(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function errorResponse(message: string, status: number): NextResponse {
  return jsonNoStore({ error: message }, status);
}
