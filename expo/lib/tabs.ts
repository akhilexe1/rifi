export const tabItems = [
  {
    name: "index",
    title: "Home",
    sf: { default: "house", selected: "house.fill" },
    md: { default: "home", selected: "home" },
    web: "home",
  },
  {
    name: "explore",
    title: "Explore",
    sf: { default: "magnifyingglass", selected: "magnifyingglass" },
    md: { default: "search", selected: "search" },
    web: "search",
  },
  {
    name: "create",
    title: "Create",
    sf: { default: "plus.circle", selected: "plus.circle.fill" },
    md: { default: "add_circle", selected: "add_circle" },
    web: "add_circle",
  },
  {
    name: "journeys",
    title: "Journeys",
    sf: { default: "ticket", selected: "ticket.fill" },
    md: { default: "confirmation_number", selected: "confirmation_number" },
    web: "confirmation_number",
  },
  {
    name: "profile",
    title: "Profile",
    sf: { default: "person.crop.circle", selected: "person.crop.circle.fill" },
    md: { default: "account_circle", selected: "account_circle" },
    web: "account_circle",
  },
] as const;

export const tabAccent = "#6c151e";