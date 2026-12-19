/** Per-page title and share-card tags. */
export function pageHead(title: string, description: string) {
  const full = title === "Maktaba" ? "Maktaba — Modern library management" : `${title} · Maktaba`;
  return {
    meta: [
      { title: full },
      { name: "description", content: description },
      { property: "og:title", content: full },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
