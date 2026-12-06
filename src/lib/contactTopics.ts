/** İletişim konuları dil bağımsız anahtarlarla saklanır; etiketler sözlükten gelir. */
export const contactTopics = ["general", "quote", "project", "order", "partnership"] as const;
export type ContactTopic = (typeof contactTopics)[number];
export const isContactTopic = (v: unknown): v is ContactTopic => typeof v === "string" && (contactTopics as readonly string[]).includes(v);
