import { Response } from "express";

export function ok(res: Response, data: unknown) {
  return res.status(200).json({ data });
}

export function created(res: Response, data: unknown) {
  return res.status(201).json({ data });
}

export function noContent(res: Response) {
  return res.status(204).send();
}

export function badRequest(res: Response, message = "Bad request") {
  return res.status(400).json({ error: message });
}

export function unauthorized(res: Response, message = "Unauthorized") {
  return res.status(401).json({ error: message });
}

export function forbidden(res: Response, message = "Forbidden") {
  return res.status(403).json({ error: message });
}

export function notFound(res: Response, message = "Not found") {
  return res.status(404).json({ error: message });
}

export function paymentRequired(res: Response, message = "No credits remaining") {
  return res.status(402).json({ error: message });
}

export function serverError(res: Response, err: unknown) {
  console.error(err);
  const message = process.env.NODE_ENV === "production"
    ? "Something went wrong. Please try again."
    : (err instanceof Error ? err.message : "Internal server error");
  return res.status(500).json({ error: message });
}
