function searchable(value) {
  return value.normalize("NFKC").toLocaleLowerCase();
}

export function filterPosts(posts, { q = "", category = "", tag = "" } = {}) {
  const terms = searchable(q).trim().split(/\s+/).filter(Boolean);
  return posts.filter((post) => {
    if (category && post.category !== category) return false;
    if (tag && !post.tags.includes(tag)) return false;
    const text = searchable([post.title, post.excerpt, post.category, ...post.tags].join(" "));
    return terms.every((term) => text.includes(term));
  });
}

export function getPostFacets(posts) {
  const categories = new Map();
  const tags = new Map();
  for (const post of posts) {
    categories.set(post.category, (categories.get(post.category) ?? 0) + 1);
    for (const tag of new Set(post.tags)) tags.set(tag, (tags.get(tag) ?? 0) + 1);
  }
  const entries = (map) => [...map].map(([name, count]) => ({ name, count }));
  return { categories: entries(categories), tags: entries(tags).sort((a, b) => a.name.localeCompare(b.name, "zh-CN")) };
}

export function postFilterHref(filters) {
  const params = new URLSearchParams();
  for (const key of ["category", "tag", "q"]) {
    if (filters[key]) params.set(key, filters[key]);
  }
  if (filters.view === "index") params.set("view", "index");
  return params.size ? `/?${params}` : "/";
}
