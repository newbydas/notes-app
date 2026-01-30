export interface Note {
  id: string;
  text: string;
  version: number;
  created_at: string;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const api = {
  async fetchNotes(sinceVersion: number): Promise<Note[]> {
    const res = await fetch(`/api/notes?since_version=${sinceVersion}`);
    if (res.status === 304) return [];
    if (!res.ok) throw new Error("Failed to fetch catch-up notes");
    return res.json();
  },

  async createNote(text: string, ikey: string, attempt = 0): Promise<Note> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": ikey,
        },
        body: JSON.stringify({ text }),
        signal: controller.signal,
      });

      if (res.ok) return await res.json();

      const contentType = res.headers.get("content-type");
      let errorMessage = "An error occurred";

      if (contentType && contentType.includes("application/json")) {
        const errorData = await res.json();
        errorMessage = errorData.message || errorData.error || errorMessage;
      } else {
        if (res.status === 429)
          errorMessage = "Rate limit exceeded. Please wait a minute.";
        if (res.status >= 500)
          errorMessage = "Server is currently unavailable.";
      }

      throw new Error(errorMessage);
    } catch (err: unknown) {
      const isRetryable =
        err instanceof Error &&
        (err.name === "AbortError" || err.message === "Server error");

      if (attempt < 3 && isRetryable) {
        const delay = Math.pow(2, attempt) * 1000;
        console.warn(`Retrying request (Attempt ${attempt + 1}) in ${delay}ms`);
        await sleep(delay);
        return this.createNote(text, ikey, attempt + 1);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  },
};
