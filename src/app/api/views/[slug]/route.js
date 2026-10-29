import { createViewsHandlers } from "@/lib/views";

export const { GET, POST } = createViewsHandlers({ article: true });
